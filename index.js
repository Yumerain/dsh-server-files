/**
 * Host half of the server file manager bundle.
 *
 * Registers an authenticated `/server-files` HTTP surface on the DSH web
 * server. Reads are allowed anywhere on this machine except the sensitive
 * paths below; writes are confined to the two writable roots below.
 *
 * Dependency-free on purpose: only Node builtins are imported, because the
 * bundle is installed into the profile and cannot resolve DSH packages.
 */
import { createReadStream, createWriteStream, realpathSync } from 'node:fs'
import {
  cp,
  copyFile,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'

export const name = 'server-files'

/** Absolute route prefix owned by this plugin. */
const PREFIX = '/server-files'

/** Largest text page returned to the editor. */
const MAX_TEXT_BYTES = 512 * 1024
/** Largest JSON request body. */
const MAX_JSON_BYTES = 1024 * 1024
/** Largest text file accepted by the write endpoint. */
const MAX_WRITE_BYTES = 4 * 1024 * 1024
/** Largest single upload accepted. */
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 * 1024

/** Home directory at startup; all default paths are derived from it. */
const HOME = (() => {
  const home = resolve(homedir())
  try {
    // Scope checks compare against realpath() results, so canonicalize too.
    return realpathSync(home)
  } catch {
    return home
  }
})()
const homePath = (...segments) => join(HOME, ...segments)

/** Directories the manager never exposes for reading. */
const DENY_DIRS = [
  homePath('.ssh'),
  homePath('.dsh'),
  homePath('ops'),
  '/etc',
  '/proc',
  '/sys',
  '/dev',
  '/boot',
]
/** Individual files the manager never exposes for reading. */
const DENY_FILES = [homePath('README.md'), homePath('dnf_start.txt')]

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

/** File names inside one otherwise readable directory. */
const DENY_PATTERNS = [
  new RegExp(`^${escapeRegExp(homePath('.dsh-qqbot', 'model-prefs.json'))}$`, 'u'),
  new RegExp(`^${escapeRegExp(homePath('.dsh-qqbot'))}/members-[^/]*\\.json$`, 'u'),
]

/** Roots that accept writes (create, edit, rename, move, copy, delete). */
const WRITE_ROOTS = [
  homePath('dsh-work'),
  homePath('.dsh-qqbot', 'workspace'),
]

/** Directory the client opens first when it has no previously visited path. */
const DEFAULT_DIRECTORY = WRITE_ROOTS[0]

/** MIME types served inline by the preview route. */
const IMAGE_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
}

const TEXT_TYPES = {
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
  '.sh': 'text/x-shellscript; charset=utf-8',
  '.log': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ini': 'text/plain; charset=utf-8',
  '.conf': 'text/plain; charset=utf-8',
  '.toml': 'text/plain; charset=utf-8',
}

class FileManagerError extends Error {
  constructor(status, code, detail) {
    super(detail === undefined ? code : `${code}: ${detail}`)
    this.status = status
    this.code = code
    this.detail = detail
  }
}

/** Register the authenticated routes while the web server is available. */
export function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(
      () =>
        webCtx.webServer.register({
          kind: 'prefix',
          path: PREFIX,
          auth: 'required',
          handler: (req, res) => {
            route(req, res).catch((error) => fail(res, error))
          },
        }),
      'server-files: routes',
    )
  })
}

/* ------------------------------------------------------------------ scopes */

function deniedPath(absolute) {
  if (DENY_FILES.includes(absolute)) return true
  if (DENY_PATTERNS.some((pattern) => pattern.test(absolute))) return true
  return DENY_DIRS.some(
    (dir) => absolute === dir || absolute.startsWith(`${dir}/`),
  )
}

function insideWriteRoot(absolute) {
  return WRITE_ROOTS.some(
    (root) => absolute === root || absolute.startsWith(`${root}/`),
  )
}

/**
 * Resolve a request path to its canonical spelling. A path that does not
 * exist yet resolves against the real parent, so creation targets keep their
 * own name while parent symlinks are still followed for the scope check.
 */
async function canonicalPath(input) {
  const absolute = resolve(input)
  try {
    return await realpath(absolute)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
    let parent
    try {
      parent = await realpath(dirname(absolute))
    } catch {
      parent = dirname(absolute)
    }
    return join(parent, basename(absolute))
  }
}

async function requireReadPath(input) {
  const real = await canonicalPath(input)
  if (deniedPath(real)) throw new FileManagerError(403, 'forbidden-read')
  return real
}

async function requireWritePath(input) {
  const real = await canonicalPath(input)
  if (deniedPath(real)) throw new FileManagerError(403, 'forbidden-write')
  if (!insideWriteRoot(real)) throw new FileManagerError(403, 'forbidden-write')
  return real
}

/* ------------------------------------------------------------------- http */

function sendJson(res, status, body) {
  const data = Buffer.from(JSON.stringify(body))
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(data.length),
    'cache-control': 'no-store',
  })
  res.end(data)
}

function fail(res, error) {
  if (res.headersSent) {
    res.destroy()
    return
  }
  if (error instanceof FileManagerError) {
    sendJson(res, error.status, { error: error.code, message: error.message })
    return
  }
  const code = error?.code === 'ENOENT' ? 'not-found' : 'internal'
  const status = error?.code === 'ENOENT' ? 404 : 500
  sendJson(res, status, {
    error: code,
    message: error instanceof Error ? error.message : String(error),
  })
}

function requestPath(url) {
  const value = url.searchParams.get('path')
  if (typeof value !== 'string' || value.length === 0) {
    throw new FileManagerError(400, 'bad-request', 'missing path')
  }
  if (value.includes('\0')) {
    throw new FileManagerError(400, 'bad-request', 'nul byte')
  }
  return value
}

function readBody(req, limit) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > limit) {
        rejectBody(new FileManagerError(413, 'body-too-large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolveBody(Buffer.concat(chunks)))
    req.on('error', rejectBody)
  })
}

async function readJsonBody(req) {
  const buffer = await readBody(req, MAX_JSON_BYTES)
  if (buffer.length === 0) return {}
  try {
    return JSON.parse(buffer.toString('utf8'))
  } catch {
    throw new FileManagerError(400, 'bad-json')
  }
}

function bodyPath(body, key) {
  const value = body?.[key]
  if (typeof value !== 'string' || value.length === 0) {
    throw new FileManagerError(400, 'bad-request', `missing ${key}`)
  }
  if (value.includes('\0')) {
    throw new FileManagerError(400, 'bad-request', 'nul byte')
  }
  return value
}

function disposition(name) {
  const fallback = name.replace(/[^\x20-\x7e]/gu, '_').replace(/"/gu, '_')
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

/* ------------------------------------------------------------------ routes */

async function route(req, res) {
  const url = new URL(req.url ?? '/', 'http://server-files.invalid')
  if (!url.pathname.startsWith(PREFIX)) {
    sendJson(res, 404, { error: 'not-found' })
    return
  }
  const path = url.pathname.slice(PREFIX.length) || '/'
  const method = req.method ?? 'GET'

  if (method === 'GET' || method === 'HEAD') {
    switch (path) {
      case '/api/meta':
        return sendJson(res, 200, {
          prefix: PREFIX,
          home: HOME,
          defaultDirectory: DEFAULT_DIRECTORY,
          writeRoots: [...WRITE_ROOTS],
          denyDirs: [...DENY_DIRS],
        })
      case '/api/list':
        return listDirectory(res, url)
      case '/api/read':
        return readTextFile(res, url)
      case '/api/raw':
        return readRaw(res, url)
      case '/api/download':
        return downloadFile(req, res, url)
      default:
        break
    }
  }

  if (method === 'POST') {
    switch (path) {
      case '/api/mkdir':
        return createDirectory(req, res)
      case '/api/touch':
        return createFile(req, res)
      case '/api/rename':
        return moveEntry(req, res)
      case '/api/copy':
        return copyEntry(req, res)
      case '/api/delete':
        return deleteEntry(req, res)
      case '/api/upload':
        return uploadFile(req, res, url)
      default:
        break
    }
  }

  if (method === 'PUT' && path === '/api/write') {
    return writeTextFile(req, res, url)
  }

  sendJson(res, 404, { error: 'not-found' })
}

async function listDirectory(res, url) {
  const realDir = await requireReadPath(requestPath(url))
  const stats = await stat(realDir)
  if (!stats.isDirectory()) {
    throw new FileManagerError(400, 'not-a-directory')
  }
  const dirents = await readdir(realDir, { withFileTypes: true })
  const entries = []
  for (const dirent of dirents) {
    const childPath = join(realDir, dirent.name)
    if (deniedPath(childPath)) continue
    let link = false
    let broken = false
    let childStats
    try {
      const lst = await lstat(childPath)
      link = lst.isSymbolicLink()
      childStats = link ? await stat(childPath) : lst
    } catch {
      broken = true
    }
    const kind = childStats
      ? childStats.isDirectory()
        ? 'dir'
        : 'file'
      : 'link'
    entries.push({
      name: dirent.name,
      path: childPath,
      kind,
      link,
      broken,
      size: childStats && !broken ? childStats.size : null,
      mtime: childStats && !broken ? childStats.mtimeMs : null,
      mode:
        childStats && !broken ? (childStats.mode & 0o777).toString(8) : null,
      writable:
        !link && !broken && !deniedPath(childPath) && insideWriteRoot(childPath),
    })
  }
  entries.sort((a, b) => {
    if (a.kind !== b.kind) {
      if (a.kind === 'dir') return -1
      if (b.kind === 'dir') return 1
    }
    return a.name.localeCompare(b.name)
  })
  sendJson(res, 200, {
    path: realDir,
    writable: insideWriteRoot(realDir) && !deniedPath(realDir),
    writeRoots: [...WRITE_ROOTS],
    entries,
  })
}

async function readTextFile(res, url) {
  const real = await requireReadPath(requestPath(url))
  const stats = await stat(real)
  if (!stats.isFile()) throw new FileManagerError(400, 'not-a-file')
  if (stats.size > MAX_TEXT_BYTES) {
    sendJson(res, 200, {
      path: real,
      size: stats.size,
      tooLarge: true,
      writable: canWrite(real),
    })
    return
  }
  const buffer = await readFile(real)
  const binary = buffer.includes(0)
  sendJson(res, 200, {
    path: real,
    size: buffer.length,
    text: binary ? null : buffer.toString('utf8'),
    binary,
    writable: canWrite(real),
  })
}

function canWrite(real) {
  return insideWriteRoot(real) && !deniedPath(real)
}

async function readRaw(res, url) {
  const real = await requireReadPath(requestPath(url))
  const stats = await stat(real)
  if (!stats.isFile()) throw new FileManagerError(400, 'not-a-file')
  const type = IMAGE_TYPES[extname(real).toLowerCase()]
  if (type === undefined) {
    throw new FileManagerError(415, 'unsupported-preview')
  }
  const headers = {
    'content-type': type,
    'content-length': String(stats.size),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  }
  if (type === 'image/svg+xml') {
    // An uploaded SVG must never run script under the DSH origin if opened directly.
    headers['content-security-policy'] = "default-src 'none'; sandbox"
  }
  res.writeHead(200, headers)
  createReadStream(real).pipe(res)
}

async function downloadFile(req, res, url) {
  const real = await requireReadPath(requestPath(url))
  const stats = await stat(real)
  if (!stats.isFile()) throw new FileManagerError(400, 'not-a-file')
  if (req.method === 'HEAD') {
    res.writeHead(200, {
      'content-type': TEXT_TYPES[extname(real).toLowerCase()] ?? 'application/octet-stream',
      'content-length': String(stats.size),
      'content-disposition': disposition(basename(real)),
      'cache-control': 'no-store',
    })
    res.end()
    return
  }
  res.writeHead(200, {
    'content-type':
      TEXT_TYPES[extname(real).toLowerCase()] ?? 'application/octet-stream',
    'content-length': String(stats.size),
    'content-disposition': disposition(basename(real)),
    'cache-control': 'no-store',
  })
  createReadStream(real).pipe(res)
}

async function createDirectory(req, res) {
  const body = await readJsonBody(req)
  const target = await requireWritePath(bodyPath(body, 'path'))
  const exists = await pathExists(target)
  if (exists) throw new FileManagerError(409, 'exists')
  await mkdir(target)
  sendJson(res, 200, { ok: true, path: target })
}

async function createFile(req, res) {
  const body = await readJsonBody(req)
  const target = await requireWritePath(bodyPath(body, 'path'))
  const exists = await pathExists(target)
  if (exists) throw new FileManagerError(409, 'exists')
  await writeFile(target, '', { flag: 'wx', mode: 0o644 })
  sendJson(res, 200, { ok: true, path: target })
}

async function moveEntry(req, res) {
  const body = await readJsonBody(req)
  const source = await requireWritePath(bodyPath(body, 'path'))
  const target = await requireWritePath(bodyPath(body, 'to'))
  if (source === '/' || target === '/') {
    throw new FileManagerError(403, 'forbidden-write')
  }
  await lstat(source)
  if (await pathExists(target)) throw new FileManagerError(409, 'exists')
  await rename(source, target)
  sendJson(res, 200, { ok: true, path: target })
}

async function copyEntry(req, res) {
  const body = await readJsonBody(req)
  const source = await requireReadPath(bodyPath(body, 'path'))
  const target = await requireWritePath(bodyPath(body, 'to'))
  if (await pathExists(target)) throw new FileManagerError(409, 'exists')
  const stats = await stat(source)
  if (stats.isDirectory()) {
    await cp(source, target, { recursive: true, errorOnExist: true, force: false })
  } else if (stats.isFile()) {
    await copyFile(source, target)
  } else {
    throw new FileManagerError(400, 'unsupported-kind')
  }
  sendJson(res, 200, { ok: true, path: target })
}

async function deleteEntry(req, res) {
  const body = await readJsonBody(req)
  const target = await requireWritePath(bodyPath(body, 'path'))
  if (WRITE_ROOTS.includes(target) || target === '/') {
    throw new FileManagerError(403, 'protected-root')
  }
  await lstat(target)
  await rm(target, { recursive: true, force: false })
  sendJson(res, 200, { ok: true })
}

async function uploadFile(req, res, url) {
  const dir = url.searchParams.get('dir')
  const rawName = url.searchParams.get('name')
  if (!dir || !rawName) throw new FileManagerError(400, 'bad-request')
  if (rawName.includes('\0') || rawName.includes('/') || rawName === '.' || rawName === '..') {
    throw new FileManagerError(400, 'bad-name')
  }
  const length = Number(req.headers['content-length'] ?? 0)
  if (Number.isFinite(length) && length > MAX_UPLOAD_BYTES) {
    throw new FileManagerError(413, 'upload-too-large')
  }
  const realDir = await requireWritePath(dir)
  const dirStats = await stat(realDir)
  if (!dirStats.isDirectory()) throw new FileManagerError(400, 'not-a-directory')
  const target = join(realDir, rawName)
  if (deniedPath(target)) throw new FileManagerError(403, 'forbidden-write')
  if (!insideWriteRoot(target)) throw new FileManagerError(403, 'forbidden-write')
  const targetStats = await statSafe(target)
  if (targetStats && targetStats.isDirectory()) {
    throw new FileManagerError(409, 'exists')
  }
  if (targetStats && url.searchParams.get('overwrite') !== '1') {
    throw new FileManagerError(409, 'exists')
  }
  const temp = join(
    realDir,
    `.server-files-upload-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  )
  try {
    await pipeline(req, createWriteStream(temp, { flags: 'wx', mode: 0o644 }))
    await rename(temp, target)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
  const stats = await stat(target)
  sendJson(res, 200, { ok: true, path: target, size: stats.size })
}

async function writeTextFile(req, res, url) {
  const real = await requireWritePath(requestPath(url))
  const stats = await lstat(real)
  if (stats.isSymbolicLink()) throw new FileManagerError(403, 'forbidden-write')
  if (!stats.isFile()) throw new FileManagerError(400, 'not-a-file')
  const body = await readBody(req, MAX_WRITE_BYTES)
  await writeFile(real, body)
  sendJson(res, 200, { ok: true, size: body.length })
}

async function statSafe(target) {
  try {
    return await lstat(target)
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined
    throw error
  }
}

async function pathExists(target) {
  try {
    await lstat(target)
    return true
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
}
