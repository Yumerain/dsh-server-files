window.__ModuleLoader__.load({
  id: '@local/dsh-server-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React

    const NS = 'server-files'
    const API = '/server-files/api'
    const IMAGE_EXTENSIONS = [
      '.png',
      '.jpg',
      '.jpeg',
      '.gif',
      '.webp',
      '.avif',
      '.bmp',
      '.ico',
      '.svg',
    ]

    const zh = {
      panel: '文件管理',
      title: '服务器文件管理',
      back: '返回会话',
      refresh: '刷新',
      showHidden: '显示隐藏文件',
      hideHidden: '隐藏隐藏文件',
      upload: '上传',
      newFolder: '新建文件夹',
      newFile: '新建文件',
      up: '上级',
      name: '名称',
      size: '大小',
      mtime: '修改时间',
      mode: '权限',
      actions: '操作',
      download: '下载',
      edit: '编辑',
      rename: '改名',
      copy: '复制',
      move: '移动',
      del: '删除',
      save: '保存',
      saving: '保存中…',
      cancel: '取消',
      close: '关闭',
      readOnly: '只读',
      loading: '加载中…',
      empty: '（空目录）',
      folderPrompt: '新文件夹名称',
      filePrompt: '新文件名称',
      renamePrompt: '新名称',
      targetPrompt: '目标绝对路径',
      confirmDelete: '确定删除 {name}？此操作不可撤销。',
      confirmOverwrite: '{name} 已存在，覆盖？',
      deleted: '已删除 {name}',
      created: '已创建 {name}',
      renamed: '已重命名 {name}',
      copied: '已复制 {name}',
      moved: '已移动 {name}',
      saved: '已保存',
      uploading: '上传中',
      uploaded: '已上传 {name}',
      binary: '二进制文件，无法按文本预览',
      textTooLarge: '文件过大（{size}），请直接下载',
      canceledUpload: '已取消 {name}',
      canceled: '已取消',
      discardEdits: '放弃未保存的修改？',
      readOnlyHint: '只读目录：可浏览、下载，或复制到可写工作区',
      readOnlyDrop: '该目录不在写入范围，不能上传',
      link: '链接',
      hint: '可拖入文件上传到当前目录',
      root: '根目录',
      err_forbidden_read: '该路径不允许读取',
      err_forbidden_write: '该路径不允许写入（仅工作区可写）',
      err_not_found: '路径不存在',
      err_exists: '目标已存在',
      err_bad_request: '请求参数无效',
      err_bad_name: '文件名无效',
      err_body_too_large: '内容过大',
      err_upload_too_large: '文件超过 4 GB 上限',
      err_bad_json: '请求格式错误',
      err_not_a_directory: '不是目录',
      err_not_a_file: '不是文件',
      err_unsupported_preview: '该类型不支持预览',
      err_unsupported_kind: '该文件类型不支持此操作',
      err_protected_root: '不能删除写入根目录本身',
      err_internal: '服务器内部错误',
      err_unauthorized: '会话已过期，请刷新页面重新登录',
    }

    const en = {
      panel: 'Files',
      title: 'Server files',
      back: 'Back to chat',
      refresh: 'Refresh',
      showHidden: 'Show hidden',
      hideHidden: 'Hide hidden',
      upload: 'Upload',
      newFolder: 'New folder',
      newFile: 'New file',
      up: 'Up',
      name: 'Name',
      size: 'Size',
      mtime: 'Modified',
      mode: 'Mode',
      actions: 'Actions',
      download: 'Download',
      edit: 'Edit',
      rename: 'Rename',
      copy: 'Copy',
      move: 'Move',
      del: 'Delete',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      close: 'Close',
      readOnly: 'Read-only',
      loading: 'Loading…',
      empty: '(empty directory)',
      folderPrompt: 'New folder name',
      filePrompt: 'New file name',
      renamePrompt: 'New name',
      targetPrompt: 'Target absolute path',
      confirmDelete: 'Delete {name}? This cannot be undone.',
      confirmOverwrite: '{name} already exists. Overwrite?',
      deleted: 'Deleted {name}',
      created: 'Created {name}',
      renamed: 'Renamed {name}',
      copied: 'Copied {name}',
      moved: 'Moved {name}',
      saved: 'Saved',
      uploading: 'Uploading',
      uploaded: 'Uploaded {name}',
      binary: 'Binary file: no text preview',
      textTooLarge: 'File too large ({size}); download it instead',
      canceledUpload: 'Canceled {name}',
      canceled: 'Canceled',
      discardEdits: 'Discard unsaved changes?',
      readOnlyHint: 'Read-only directory: browse, download, or copy into a writable workspace',
      readOnlyDrop: 'This directory is outside the write scope',
      link: 'link',
      hint: 'Drop files here to upload into this directory',
      root: 'Root',
      err_forbidden_read: 'This path is not readable',
      err_forbidden_write: 'This path is not writable (workspace only)',
      err_not_found: 'Path not found',
      err_exists: 'Target already exists',
      err_bad_request: 'Invalid request',
      err_bad_name: 'Invalid file name',
      err_body_too_large: 'Content too large',
      err_upload_too_large: 'File exceeds the 4 GB limit',
      err_bad_json: 'Malformed request body',
      err_not_a_directory: 'Not a directory',
      err_not_a_file: 'Not a file',
      err_unsupported_preview: 'Preview not supported for this type',
      err_unsupported_kind: 'This file type does not support that operation',
      err_protected_root: 'The writable root itself cannot be deleted',
      err_internal: 'Internal server error',
      err_unauthorized: 'Session expired. Reload the page to sign in again.',
    }

    /* ------------------------------------------------------------- helpers */

    function translate(t, key, params) {
      const text = t(key)
      if (typeof text !== 'string') return key
      if (!params) return text
      return text.replace(/\{([^}]+)\}/gu, (match, name) =>
        params[name] === undefined ? match : String(params[name]),
      )
    }

    function formatSize(value) {
      if (value === null || value === undefined) return '—'
      if (value < 1024) return `${value} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let size = value / 1024
      let unit = 0
      while (size >= 1024 && unit < units.length - 1) {
        size /= 1024
        unit += 1
      }
      return `${size < 10 ? size.toFixed(1) : Math.round(size)} ${units[unit]}`
    }

    function formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return '—'
      const pad = (number) => String(number).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    }

    function extensionOf(name) {
      const dot = name.lastIndexOf('.')
      return dot <= 0 ? '' : name.slice(dot).toLowerCase()
    }

    function parentOf(path) {
      if (path === '/') return null
      const trimmed = path.replace(/\/+$/u, '')
      const index = trimmed.lastIndexOf('/')
      return index <= 0 ? '/' : trimmed.slice(0, index)
    }

    function baseName(path) {
      const trimmed = path.replace(/\/+$/u, '')
      const index = trimmed.lastIndexOf('/')
      return index < 0 ? trimmed : trimmed.slice(index + 1)
    }

    function readSavedDirectory() {
      try {
        const saved = window.localStorage.getItem('server-files.cwd')
        if (typeof saved === 'string' && saved.startsWith('/')) return saved
      } catch {
        // storage may be unavailable
      }
      return null
    }

    function rememberDirectory(path) {
      try {
        window.localStorage.setItem('server-files.cwd', path)
      } catch {
        // non-fatal
      }
    }

    /** A single path segment, not an absolute path or traversal. */
    function validName(name) {
      return (
        typeof name === 'string' &&
        name.length > 0 &&
        name !== '.' &&
        name !== '..' &&
        !name.includes('/') &&
        !name.includes('\0')
      )
    }

    class ApiError extends Error {
      constructor(code, message) {
        super(message || code)
        this.code = code || 'internal'
      }
    }

    function messageFor(error, t) {
      if (error instanceof ApiError || (error && error.code)) {
        const key = `err_${String(error.code).replace(/-/gu, '_')}`
        const text = translate(t, key, null)
        if (text !== key) return text
      }
      return (error && error.message) || translate(t, 'err_internal', null)
    }

    async function request(path, options) {
      const response = await fetch(API + path, {
        credentials: 'same-origin',
        ...options,
      })
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (!response.ok) {
        throw new ApiError(
          (payload && payload.error) || (response.status === 401 ? 'unauthorized' : 'internal'),
          (payload && payload.message) || `HTTP ${response.status}`,
        )
      }
      return payload
    }

    function query(path, params) {
      const search = new URLSearchParams(params)
      return `${path}?${search.toString()}`
    }

    /** Absolute URL for navigations, downloads, and image previews. */
    function apiURL(path, params) {
      return API + query(path, params)
    }

    function errorFromXhr(xhr) {
      try {
        const payload = JSON.parse(xhr.responseText)
        return new ApiError(payload && payload.error, payload && payload.message)
      } catch {
        return new ApiError('internal', `HTTP ${xhr.status}`)
      }
    }

    function uploadBytes(file, dir, overwrite, onProgress, onStart) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open(
          'POST',
          apiURL('/upload', { dir, name: file.name, ...(overwrite ? { overwrite: '1' } : {}) }),
        )
        xhr.withCredentials = true
        xhr.upload.addEventListener('progress', (event) => {
          onProgress(event.loaded, event.total)
        })
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve()
            return
          }
          reject(errorFromXhr(xhr))
        })
        xhr.addEventListener('error', () => reject(new Error('network error')))
        xhr.addEventListener('abort', () => reject(new Error('aborted')))
        if (onStart) onStart(xhr)
        xhr.send(file)
      })
    }

    /* --------------------------------------------------------------- glyphs */

    function Glyph(props) {
      const { kind, size = 16 } = props
      const stroke = 'var(--dsw-alias-label-secondary)'
      const common = {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        'aria-hidden': true,
        style: { flex: 'none', display: 'block' },
      }
      if (kind === 'dir') {
        return h(
          'svg',
          { ...common, style: { ...common.style, color: 'var(--dsw-alias-brand-primary)' } },
          h('path', {
            d: 'M1.5 4.5h4l1.3 1.6h6.7v7.4h-12z',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 1.2,
            'stroke-linejoin': 'round',
          }),
        )
      }
      if (kind === 'link') {
        return h(
          'svg',
          common,
          h('path', {
            d: 'M6.5 9.5l3-3M5 12H3.5a2.5 2.5 0 010-5H5m6-2h1.5a2.5 2.5 0 010 5H11',
            fill: 'none',
            stroke,
            'stroke-width': 1.2,
            'stroke-linecap': 'round',
          }),
        )
      }
      return h(
        'svg',
        common,
        h('path', {
          d: 'M3.5 1.5h6l3 3v10h-9z',
          fill: 'none',
          stroke,
          'stroke-width': 1.2,
          'stroke-linejoin': 'round',
        }),
        h('path', {
          d: 'M9.5 1.5v3h3',
          fill: 'none',
          stroke,
          'stroke-width': 1.2,
        }),
      )
    }

    function PanelIcon(props) {
      const size = props.size || 16
      const active = props.active
      const color = active
        ? 'var(--dsw-alias-brand-primary)'
        : 'var(--dsw-alias-label-secondary)'
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          'aria-hidden': true,
          style: { display: 'block', color },
        },
        h('path', {
          d: 'M3 6.5h7l2 2.5h9v10H3z',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linejoin': 'round',
        }),
        h('path', {
          d: 'M12 12.5v4m0-4l-1.8 1.8m1.8-1.8l1.8 1.8',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.6,
          'stroke-linecap': 'round',
        }),
      )
    }

    /* ---------------------------------------------------------------- styles */

    const S = {
      page: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        alignSelf: 'stretch',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        font: '13px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif',
      },
      header: {
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '12px 16px 10px',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      titleRow: { display: 'flex', alignItems: 'center', gap: 10 },
      title: { fontSize: 15, fontWeight: 600 },
      toolbar: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      spacer: { flex: 1 },
      crumbRow: {
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        flexWrap: 'wrap',
        fontSize: 12,
        color: 'var(--dsw-alias-label-secondary)',
      },
      crumb: {
        background: 'none',
        border: 'none',
        padding: '2px 4px',
        borderRadius: 4,
        color: 'var(--dsw-alias-label-secondary)',
        cursor: 'pointer',
        font: 'inherit',
        maxWidth: 220,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      crumbLast: { color: 'var(--dsw-alias-label-primary)', fontWeight: 600 },
      button: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 10px',
        borderRadius: 6,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-primary)',
        font: 'inherit',
        fontSize: 12,
        cursor: 'pointer',
      },
      buttonDisabled: { opacity: 0.5, cursor: 'not-allowed' },
      primary: {
        border: '1px solid var(--dsw-alias-brand-primary)',
        color: 'var(--dsw-alias-brand-primary)',
      },
      badge: {
        fontSize: 11,
        padding: '1px 6px',
        borderRadius: 999,
        border: '1px solid var(--dsw-alias-state-warn-primary)',
        color: 'var(--dsw-alias-state-warn-primary)',
      },
      body: { flex: 1, minHeight: 0, overflow: 'auto' },
      rowGrid: '26px minmax(0,1fr) 92px 138px 56px minmax(0,auto)',
      tableHead: {
        display: 'grid',
        gridTemplateColumns: '26px minmax(0,1fr) 92px 138px 56px minmax(0,auto)',
        gap: 8,
        padding: '6px 16px',
        fontSize: 11,
        letterSpacing: '0.02em',
        color: 'var(--dsw-alias-label-secondary)',
        position: 'sticky',
        top: 0,
        background: 'var(--dsw-alias-bg-base)',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
        zIndex: 1,
      },
      row: {
        display: 'grid',
        gridTemplateColumns: '26px minmax(0,1fr) 92px 138px 56px minmax(0,auto)',
        gap: 8,
        alignItems: 'center',
        padding: '4px 16px',
        borderBottom: '1px solid var(--dsw-alias-border-l1)',
        minHeight: 30,
      },
      rowHover: { background: 'var(--dsw-alias-bg-layer-1)' },
      nameButton: {
        background: 'none',
        border: 'none',
        padding: '2px 0',
        color: 'inherit',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      secondary: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 },
      actionRow: { display: 'flex', gap: 2, justifyContent: 'flex-end', flexWrap: 'wrap' },
      smallButton: {
        background: 'none',
        border: 'none',
        color: 'var(--dsw-alias-label-secondary)',
        font: 'inherit',
        fontSize: 12,
        cursor: 'pointer',
        padding: '2px 4px',
        borderRadius: 4,
      },
      smallDanger: { color: 'var(--dsw-alias-state-error-primary)' },
      banner: {
        margin: '8px 16px 0',
        padding: '6px 10px',
        borderRadius: 6,
        fontSize: 12,
      },
      errorBanner: {
        margin: '8px 16px 0',
        padding: '6px 10px',
        borderRadius: 6,
        fontSize: 12,
        border: '1px solid var(--dsw-alias-state-error-primary)',
        color: 'var(--dsw-alias-state-error-primary)',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      hint: { padding: '8px 16px', fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
      footer: {
        borderTop: '1px solid var(--dsw-alias-border-l1)',
        padding: '6px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        maxHeight: 140,
        overflow: 'auto',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      uploadRow: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 },
      progressTrack: {
        width: 120,
        height: 4,
        borderRadius: 999,
        background: 'var(--dsw-alias-border-l1)',
        overflow: 'hidden',
      },
      progressFill: { height: '100%', background: 'var(--dsw-alias-brand-primary)' },
      overlay: {
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        padding: 24,
      },
      card: {
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        width: 'min(920px, 100%)',
        maxHeight: '85vh',
        padding: 16,
        borderRadius: 10,
        background: 'var(--dsw-alias-bg-overlay)',
        border: '1px solid var(--dsw-alias-border-l2)',
        boxShadow: '0 16px 48px rgba(0,0,0,0.35)',
      },
      cardTitleRow: { display: 'flex', alignItems: 'center', gap: 8 },
      cardTitle: { fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      editor: {
        width: '100%',
        minHeight: 320,
        maxHeight: '60vh',
        boxSizing: 'border-box',
        padding: 10,
        borderRadius: 6,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        font: '12px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace',
        resize: 'vertical',
      },
      image: { maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', display: 'block', margin: '0 auto' },
      dropHint: {
        position: 'fixed',
        inset: 12,
        border: '2px dashed var(--dsw-alias-brand-primary)',
        borderRadius: 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.35)',
        color: 'var(--dsw-alias-label-primary)',
        fontSize: 14,
        zIndex: 70,
        pointerEvents: 'none',
      },
    }

    function Button(props) {
      const { label, onClick, disabled, primary, title } = props
      return h(
        'button',
        {
          type: 'button',
          title: title || label,
          onClick,
          disabled,
          style: {
            ...S.button,
            ...(primary ? S.primary : null),
            ...(disabled ? S.buttonDisabled : null),
          },
        },
        label,
      )
    }

    function SmallAction(props) {
      const { label, onClick, danger } = props
      return h(
        'button',
        {
          type: 'button',
          onClick,
          style: { ...S.smallButton, ...(danger ? S.smallDanger : null) },
        },
        label,
      )
    }

    /* ------------------------------------------------------------- component */

    function FileManagerPage(props) {
      const t = props.t || ((key) => key)
      const close = props.close
      const [savedAtMount] = useState(readSavedDirectory)
      const [cwd, setCwd] = useState(() => savedAtMount || '/')
      const [ready, setReady] = useState(Boolean(savedAtMount))
      const [listing, setListing] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [warn, setWarn] = useState('')
      const [showHidden, setShowHidden] = useState(false)
      const [preview, setPreview] = useState(null)
      const [uploads, setUploads] = useState([])
      const [dragging, setDragging] = useState(false)
      const [hovered, setHovered] = useState(null)
      const sequence = useRef(0)
      const previewSequence = useRef(0)
      const cwdRef = useRef(cwd)
      cwdRef.current = cwd
      const dragDepth = useRef(0)
      const fileInput = useRef(null)
      const activeUploads = useRef(new Map())

      const notify = useCallback((text) => {
        setNotice(text)
        setError('')
        setWarn('')
      }, [])

      const warnOf = useCallback((text) => {
        setWarn(text)
        setError('')
        setNotice('')
      }, [])

      const fail = useCallback((cause) => {
        setError(messageFor(cause, t))
        setWarn('')
      }, [t])

      useEffect(() => {
        let cancelled = false
        request('/meta')
          .then((data) => {
            if (cancelled) return
            if (!savedAtMount) {
              const initial =
                (data && (data.defaultDirectory || data.home)) ||
                (data && data.writeRoots && data.writeRoots[0]) ||
                '/'
              rememberDirectory(initial)
              setCwd(initial)
            }
            setReady(true)
          })
          .catch(() => {
            if (cancelled) return
            if (!savedAtMount) setCwd('/')
            setReady(true)
          })
        return () => {
          cancelled = true
        }
      }, [savedAtMount, t])

      useEffect(() => {
        if (!notice) return
        const timer = setTimeout(() => setNotice(''), 4000)
        return () => clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        if (!warn) return
        const timer = setTimeout(() => setWarn(''), 5000)
        return () => clearTimeout(timer)
      }, [warn])

      const load = useCallback(
        async (target) => {
          const current = ++sequence.current
          setLoading(true)
          setError('')
          try {
            const data = await request(query('/list', { path: target }))
            if (current !== sequence.current) return
            if (target !== cwdRef.current) return
            setListing(data)
            rememberDirectory(data.path)
            if (data.path !== cwdRef.current) setCwd(data.path)
          } catch (cause) {
            if (current !== sequence.current) return
            if (target !== cwdRef.current) return
            setListing(null)
            setError(messageFor(cause, t))
          } finally {
            if (current === sequence.current) setLoading(false)
          }
        },
        [t],
      )

      useEffect(() => {
        if (!ready) return
        void load(cwd)
      }, [cwd, load, ready])

      useEffect(() => {
        if (!preview) return undefined
        const onKeyDown = (event) => {
          if (event.key === 'Escape') requestClosePreview()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [preview])

      useEffect(
        () => () => {
          for (const xhr of activeUploads.current.values()) xhr.abort()
          activeUploads.current.clear()
        },
        [],
      )

      const entries = (listing && listing.entries) || []
      const visible = showHidden ? entries : entries.filter((entry) => !entry.name.startsWith('.'))
      const writable = Boolean(listing && listing.writable)
      const crumbs = []
      if (cwd === '/') {
        crumbs.push({ label: 'root', path: '/' })
      } else {
        crumbs.push({ label: 'root', path: '/' })
        const parts = cwd.split('/').filter(Boolean)
        parts.forEach((part, index) => {
          crumbs.push({
            label: part,
            path: '/' + parts.slice(0, index + 1).join('/'),
          })
        })
      }

      const go = useCallback((path) => {
        previewSequence.current += 1
        setPreview(null)
        setCwd(path)
      }, [])

      const withWrite = useCallback(
        async (operation, successText, reload = true) => {
          try {
            await operation()
            if (successText) notify(successText)
            if (reload) void load(cwd)
            return true
          } catch (cause) {
            fail(cause)
            return false
          }
        },
        [cwd, fail, load, notify],
      )

      const createDirectory = useCallback(() => {
        const name = window.prompt(t('folderPrompt'), '')
        if (name === null) return
        if (!validName(name)) {
          warnOf(t('err_bad_name'))
          return
        }
        void withWrite(
          () => request('/mkdir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: joinPath(cwd, name) }) }),
          translate(t, 'created', { name }),
        )
      }, [cwd, t, warnOf, withWrite])

      const createFile = useCallback(() => {
        const name = window.prompt(t('filePrompt'), '')
        if (name === null) return
        if (!validName(name)) {
          warnOf(t('err_bad_name'))
          return
        }
        void withWrite(
          () => request('/touch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: joinPath(cwd, name) }) }),
          translate(t, 'created', { name }),
        )
      }, [cwd, t, warnOf, withWrite])

      const renameEntry = useCallback(
        (entry) => {
          const name = window.prompt(t('renamePrompt'), entry.name)
          if (name === null || name === entry.name) return
          if (!validName(name)) {
            warnOf(t('err_bad_name'))
            return
          }
          void withWrite(
            () => request('/rename', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: entry.path, to: joinPath(parentOf(entry.path), name) }) }),
            translate(t, 'renamed', { name }),
          )
        },
        [t, warnOf, withWrite],
      )

      const copyEntry = useCallback(
        (entry) => {
          const roots = (listing && listing.writeRoots) || []
          const fallbackRoot = roots[0] || '/'
          const defaultTarget = entry.writable
            ? entry.path + '.copy'
            : joinPath(fallbackRoot, entry.name + '.copy')
          const target = window.prompt(t('targetPrompt'), defaultTarget)
          if (!target) return
          void withWrite(
            () => request('/copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: entry.path, to: target }) }),
            translate(t, 'copied', { name: entry.name }),
          )
        },
        [listing, t, withWrite],
      )

      const moveEntry = useCallback(
        (entry) => {
          const target = window.prompt(t('targetPrompt'), entry.path)
          if (!target || target === entry.path) return
          void withWrite(
            () => request('/rename', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: entry.path, to: target }) }),
            translate(t, 'moved', { name: entry.name }),
          )
        },
        [t, withWrite],
      )

      const deleteEntry = useCallback(
        (entry) => {
          if (!window.confirm(translate(t, 'confirmDelete', { name: entry.name }))) return
          void withWrite(
            () => request('/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: entry.path }) }),
            translate(t, 'deleted', { name: entry.name }),
          )
        },
        [t, withWrite],
      )

      const downloadEntry = useCallback((entry) => {
        const anchor = document.createElement('a')
        anchor.href = apiURL('/download', { path: entry.path })
        anchor.download = entry.name
        anchor.rel = 'noopener'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
      }, [])

      const openPreview = useCallback(
        async (entry) => {
          const current = ++previewSequence.current
          setError('')
          if (entry.kind === 'file' && IMAGE_EXTENSIONS.includes(extensionOf(entry.name))) {
            setPreview({ kind: 'image', path: entry.path, name: entry.name })
            return
          }
          try {
            const data = await request(query('/read', { path: entry.path }))
            if (current !== previewSequence.current) return
            if (data.binary) {
              warnOf(t('binary'))
              return
            }
            if (data.tooLarge) {
              warnOf(translate(t, 'textTooLarge', { size: formatSize(data.size) }))
              return
            }
            setPreview({
              kind: 'text',
              path: data.path,
              name: entry.name,
              text: data.text,
              writable: data.writable,
              dirty: false,
              saving: false,
            })
          } catch (cause) {
            if (current !== previewSequence.current) return
            fail(cause)
          }
        },
        [fail, t, warnOf],
      )

      const savePreview = useCallback(async () => {
        if (!preview || preview.kind !== 'text' || preview.saving) return
        setPreview((previous) => (previous ? { ...previous, saving: true } : previous))
        try {
          await request(query('/write', { path: preview.path }), {
            method: 'PUT',
            headers: { 'content-type': 'text/plain; charset=utf-8' },
            body: preview.text,
          })
          previewSequence.current += 1
          setPreview(null)
          notify(t('saved'))
          void load(cwd)
        } catch (cause) {
          setPreview((previous) => (previous ? { ...previous, saving: false } : previous))
          fail(cause)
        }
      }, [cwd, fail, load, notify, preview, t])

      const requestClosePreview = useCallback(() => {
        if (
          preview &&
          preview.kind === 'text' &&
          preview.dirty &&
          !preview.saving &&
          !window.confirm(t('discardEdits'))
        ) {
          return
        }
        previewSequence.current += 1
        setPreview(null)
      }, [preview, t])

      const updateUpload = useCallback((id, patch) => {
        setUploads((previous) => previous.map((item) => (item.id === id ? { ...item, ...patch } : item)))
      }, [])

      const runUpload = useCallback(
        async (item, directory) => {
          updateUpload(item.id, { status: 'uploading' })
          const progress = (loaded, total) => {
            updateUpload(item.id, { progress: total ? Math.min(100, Math.round((loaded / total) * 100)) : 0 })
          }
          const track = (xhr) => activeUploads.current.set(item.id, xhr)
          try {
            await uploadBytes(item.file, directory, false, progress, track)
            activeUploads.current.delete(item.id)
            updateUpload(item.id, { status: 'done', progress: 100 })
            notify(translate(t, 'uploaded', { name: item.name }))
            if (cwdRef.current === directory) void load(directory)
          } catch (cause) {
            activeUploads.current.delete(item.id)
            if (cause && cause.message === 'aborted') {
              updateUpload(item.id, { status: 'canceled' })
              notify(translate(t, 'canceledUpload', { name: item.name }))
              return
            }
            if (cause && cause.code === 'exists' && window.confirm(translate(t, 'confirmOverwrite', { name: item.name }))) {
              try {
                await uploadBytes(item.file, directory, true, progress, track)
                activeUploads.current.delete(item.id)
                updateUpload(item.id, { status: 'done', progress: 100 })
                notify(translate(t, 'uploaded', { name: item.name }))
                if (cwdRef.current === directory) void load(directory)
                return
              } catch (retryCause) {
                activeUploads.current.delete(item.id)
                updateUpload(item.id, { status: 'error', error: messageFor(retryCause, t) })
                return
              }
            }
            updateUpload(item.id, { status: 'error', error: messageFor(cause, t) })
          }
        },
        [load, notify, t, updateUpload],
      )

      const cancelUpload = useCallback(
        (item) => {
          const xhr = activeUploads.current.get(item.id)
          if (xhr) {
            xhr.abort()
            return
          }
          updateUpload(item.id, { status: 'canceled' })
        },
        [updateUpload],
      )

      const enqueue = useCallback(
        (fileList, directory) => {
          const files = Array.from(fileList || [])
          if (files.length === 0) return
          const items = files.map((file, index) => ({
            id: `${Date.now()}-${index}-${Math.random()}`,
            file,
            name: file.name,
            status: 'pending',
            progress: 0,
            error: '',
          }))
          setUploads((previous) => [...previous, ...items])
          for (const item of items) void runUpload(item, directory)
        },
        [runUpload],
      )

      const handleDrop = useCallback(
        (event) => {
          event.preventDefault()
          dragDepth.current = 0
          setDragging(false)
          if (!writable) {
            warnOf(t('readOnlyDrop'))
            return
          }
          enqueue(event.dataTransfer && event.dataTransfer.files, cwd)
        },
        [cwd, enqueue, t, warnOf, writable],
      )

      const handleDragEnter = useCallback((event) => {
        event.preventDefault()
        dragDepth.current += 1
        setDragging(true)
      }, [])

      const handleDragLeave = useCallback((event) => {
        event.preventDefault()
        dragDepth.current -= 1
        if (dragDepth.current <= 0) {
          dragDepth.current = 0
          setDragging(false)
        }
      }, [])

      /* ---------------------------------------------------------- rendering */

      const header = h(
        'header',
        { style: S.header },
        h(
          'div',
          { style: S.titleRow },
          h('span', { style: S.title }, t('title')),
          !writable && listing ? h('span', { style: S.badge }, t('readOnly')) : null,
          h('span', { style: S.spacer }),
          h(Button, { label: translate(t, 'back', null), onClick: () => close && close() }),
        ),
        h(
          'div',
          { style: S.toolbar },
          h(Button, { label: t('up'), disabled: cwd === '/', onClick: () => go(parentOf(cwd) || '/') }),
          h(Button, { label: t('refresh'), onClick: () => void load(cwd), disabled: loading }),
          h(Button, {
            label: showHidden ? t('hideHidden') : t('showHidden'),
            onClick: () => setShowHidden((value) => !value),
          }),
          h('span', { style: S.spacer }),
          ...((listing && listing.writeRoots) || []).map((root) =>
            h(Button, {
              key: root,
              label: baseName(root) || root,
              title: root,
              onClick: () => go(root),
            }),
          ),
          h(Button, {
            label: t('upload'),
            primary: true,
            disabled: !writable,
            onClick: () => fileInput.current && fileInput.current.click(),
          }),
          h(Button, { label: t('newFolder'), disabled: !writable, onClick: createDirectory }),
          h(Button, { label: t('newFile'), disabled: !writable, onClick: createFile }),
          h('input', {
            ref: fileInput,
            type: 'file',
            multiple: true,
            style: { display: 'none' },
            onChange: (event) => {
              enqueue(event.target.files, cwd)
              event.target.value = ''
            },
          }),
        ),
        h(
          'div',
          { style: S.crumbRow },
          crumbs.map((crumb, index) =>
            h(
              'span',
              { key: crumb.path, style: { display: 'inline-flex', alignItems: 'center', gap: 2 } },
              index > 0 ? h('span', { style: { opacity: 0.6 } }, '/') : null,
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => go(crumb.path),
                  style: { ...S.crumb, ...(index === crumbs.length - 1 ? S.crumbLast : null) },
                  title: crumb.path,
                },
                crumb.path === '/' ? t('root') : crumb.label,
              ),
            ),
          ),
          h(
            'span',
            { style: { marginLeft: 'auto', fontSize: 11, opacity: 0.7 } },
            writable ? t('hint') : t('readOnlyHint'),
          ),
        ),
      )

      const tableHead = h(
        'div',
        { role: 'row', style: S.tableHead },
        h('span', null, ''),
        h('span', null, t('name')),
        h('span', { style: { textAlign: 'right' } }, t('size')),
        h('span', null, t('mtime')),
        h('span', null, t('mode')),
        h('span', { style: { textAlign: 'right' } }, t('actions')),
      )

      const rows = visible.map((entry) => {
        const isHovered = hovered === entry.path
        return h(
          'div',
          {
            key: entry.path,
            style: { ...S.row, ...(isHovered ? S.rowHover : null) },
            onMouseEnter: () => setHovered(entry.path),
            onMouseLeave: () => setHovered(null),
            onDragOver: (event) => event.preventDefault(),
            onDrop: (event) => {
              if (entry.kind !== 'dir') return
              event.preventDefault()
              event.stopPropagation()
              dragDepth.current = 0
              setDragging(false)
              if (!entry.writable) {
                warnOf(t('readOnlyDrop'))
                return
              }
              enqueue(event.dataTransfer && event.dataTransfer.files, entry.path)
            },
          },
          h(Glyph, { kind: entry.kind }),
          h(
            'button',
            {
              type: 'button',
              style: S.nameButton,
              title: entry.path,
              onClick: () => (entry.kind === 'dir' ? go(entry.path) : void openPreview(entry)),
            },
            entry.name,
            entry.link ? h('span', { style: { ...S.secondary, marginLeft: 4 } }, t('link')) : null,
          ),
          h('span', { style: { ...S.secondary, textAlign: 'right' } }, entry.kind === 'dir' ? '—' : formatSize(entry.size)),
          h('span', { style: S.secondary }, formatTime(entry.mtime)),
          h('span', { style: S.secondary }, entry.mode || '—'),
          h(
            'div',
            { style: S.actionRow },
            entry.kind === 'file'
              ? h(SmallAction, { label: t('download'), onClick: () => downloadEntry(entry) })
              : null,
            entry.kind === 'file' && entry.writable
              ? h(SmallAction, { label: t('edit'), onClick: () => void openPreview(entry) })
              : null,
            entry.writable
              ? h(SmallAction, { label: t('rename'), onClick: () => renameEntry(entry) })
              : null,
            h(SmallAction, { label: t('copy'), onClick: () => copyEntry(entry) }),
            entry.writable
              ? h(SmallAction, { label: t('move'), onClick: () => moveEntry(entry) })
              : null,
            entry.writable
              ? h(SmallAction, { label: t('del'), danger: true, onClick: () => deleteEntry(entry) })
              : null,
          ),
        )
      })

      const body = h(
        'div',
        { role: 'table', style: S.body },
        loading && !listing
          ? h('div', { style: S.hint }, t('loading'))
          : null,
        loading && listing ? h('div', { style: S.hint }, t('loading')) : null,
        listing ? tableHead : null,
        rows,
        listing && visible.length === 0
          ? h('div', { style: S.hint }, t('empty'))
          : null,
      )

      const uploadFooter = uploads.length === 0
        ? null
        : h(
            'div',
            { style: S.footer },
            uploads.map((item) =>
              h(
                'div',
                { key: item.id, style: S.uploadRow },
                h('span', { style: { minWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, item.name),
                item.status === 'error'
                  ? h('span', { style: { color: 'var(--dsw-alias-state-error-primary)' } }, item.error)
                  : item.status === 'canceled'
                  ? h('span', { style: S.secondary }, t('canceled'))
                  : h(
                      'span',
                      { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                      h(
                        'span',
                        {
                          role: 'progressbar',
                          'aria-label': item.name,
                          'aria-valuemin': 0,
                          'aria-valuemax': 100,
                          'aria-valuenow': item.status === 'done' ? 100 : item.progress,
                          style: S.progressTrack,
                        },
                        h('span', { style: { ...S.progressFill, width: `${item.progress}%`, display: 'block' } }),
                      ),
                      h('span', { style: S.secondary }, item.status === 'done' ? '100%' : `${item.progress}%`),
                      h('span', { style: S.secondary }, item.status === 'done' ? '✓' : t('uploading')),
                      item.status === 'uploading'
                        ? h(SmallAction, { label: t('cancel'), onClick: () => cancelUpload(item) })
                        : null,
                    ),
              ),
            ),
          )

      const overlay = dragging
        ? h('div', { style: S.dropHint }, t('hint'))
        : null

      const previewLayer = preview
        ? h(
            'div',
            {
              style: S.overlay,
              role: 'dialog',
              'aria-modal': true,
              'aria-label': preview.name,
              onClick: (event) => {
                if (event.target === event.currentTarget) requestClosePreview()
              },
            },
            h(
              'div',
              { style: S.card },
              h(
                'div',
                { style: S.cardTitleRow },
                h(Glyph, { kind: 'file' }),
                h('span', { style: S.cardTitle, title: preview.path }, preview.name),
                h('span', { style: S.spacer }),
                preview.kind === 'text' && preview.writable
                  ? h(Button, {
                      label: preview.saving ? t('saving') : t('save'),
                      primary: true,
                      disabled: preview.saving,
                      onClick: () => void savePreview(),
                    })
                  : null,
                h(Button, { label: t('close'), onClick: () => requestClosePreview() }),
              ),
              preview.kind === 'image'
                ? h('img', { style: S.image, src: apiURL('/raw', { path: preview.path }), alt: preview.name })
                : preview.writable
                  ? h('textarea', {
                      style: S.editor,
                      value: preview.text,
                      spellCheck: false,
                      'aria-label': preview.name,
                      autoFocus: true,
                      onChange: (event) => setPreview((previous) => ({ ...previous, text: event.target.value, dirty: true })),
                    })
                  : h('pre', { style: { ...S.editor, overflow: 'auto', whiteSpace: 'pre-wrap' } }, preview.text),
            ),
          )
        : null

      return h(
        'div',
        {
          style: S.page,
          onDragEnter: handleDragEnter,
          onDragOver: (event) => event.preventDefault(),
          onDragLeave: handleDragLeave,
          onDrop: handleDrop,
        },
        header,
        notice
          ? h('div', { role: 'status', 'aria-live': 'polite', style: { ...S.banner, color: 'var(--dsw-alias-state-success-primary)', border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-1)' } }, notice)
          : null,
        warn
          ? h('div', { role: 'status', 'aria-live': 'polite', style: { ...S.banner, color: 'var(--dsw-alias-state-warn-primary)', border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-1)' } }, warn)
          : null,
        error ? h('div', { role: 'alert', style: S.errorBanner }, error) : null,
        body,
        uploadFooter,
        overlay,
        previewLayer,
      )
    }

    function joinPath(directory, name) {
      if (directory === '/') return '/' + name
      return directory.replace(/\/+$/u, '') + '/' + name
    }

    /* ------------------------------------------------------------- plugin */

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'server-files: dictionaries',
        )
        const t = ctx.locale.bind(NS)

        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.panellist', () =>
              ctx.slots.register(
                {
                  name: 'sidebar.panellist',
                  id: 'server-files',
                  order: 20,
                  locale: NS,
                  label: () => translate(t, 'panel', null),
                },
                PanelIcon,
              ),
            ),
          'server-files: panel entry',
        )

        ctx.effect(
          () =>
            ctx.slots.inject('main', () =>
              ctx.slots.register(
                {
                  name: 'main',
                  key: 'server-files',
                  locale: NS,
                  inject: () => ({
                    close: () => {
                      const layout = ctx.get('layout')
                      if (layout) layout.selectPanel(null)
                    },
                  }),
                },
                FileManagerPage,
              ),
            ),
          'server-files: page',
        )
      },
    }
  },
})
