# @local/dsh-server-files

DSH web 界面的服务器文件管理器（Host + Client 插件）。安装到 `web` profile 后，左侧栏出现「文件管理」，主区域打开文件管理页面。

- 读取：整机，排除敏感路径（见 `docs/DETAIL.md`）
- 写入：`~/dsh-work`、`~/.dsh-qqbot/workspace`（默认路径由 `os.homedir()` 解析，不写死家目录或用户名）
- 传输：浏览器 ↔ DSH web 服务，流式上传 / 下载；沿用现有登录 Cookie 与 Caddy 认证
- 不新增端口，不实现 FTP/SFTP 协议

## 安装（web profile）

```bash
cd ~/.dsh/profiles/web
dsh plugin --profile web add ~/dsh-work/dsh-server-files
```

然后把 `@local/dsh-server-files` 加入该 profile `package.json` 的 `dsh.profile.bundles`，HMR 会自动重载（不需要重启 dsh）。

也可以从 Web 界面的 **Plugins → Add plugin** 安装本地目录。

## 结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host：`/server-files` 认证路由（list / read / raw / download / mkdir / touch / rename / copy / delete / upload / write） |
| `client.js` | Client：左侧栏入口 + 主区域页面（React，无构建步骤） |
| `cordis.patch.yml` | Bundle patch，插入 `server-files` 行 |
| `locale/*.json` | 插件市场标题 / 描述 / 详情 |
| `docs/DETAIL.md` | 插件详情页正文 |
| `icon.svg` | 插件图标 |

## 配置

默认路径基于启动时的用户家目录（`os.homedir()`）：读取排除 `~/.ssh`、`~/.dsh`、`~/ops`、系统目录等，写入根目录为 `~/dsh-work` 与 `~/.dsh-qqbot/workspace`，首次打开会进入第一个可写根目录。写入根目录需事先存在，例如 `mkdir -p ~/dsh-work ~/.dsh-qqbot/workspace`。

范围与上限是 `index.js` 顶部常量：`WRITE_ROOTS`、`DENY_DIRS`、`DENY_FILES`、`DENY_PATTERNS`，以及 `MAX_TEXT_BYTES` / `MAX_WRITE_BYTES` / `MAX_UPLOAD_BYTES`。修改后通过重新加载插件行生效（HMR）。

## 安全说明

- 所有路由 `auth: 'required'`，只接受已通过 DSH 认证的浏览器会话；公网入口仍由 Caddy basic auth 保护。
- 写入路径先解析真实路径（`realpath`）再校验白名单，拒绝借符号链接逃逸；删除写入根目录本身被拒绝。
- 本插件以 root 身份运行 dsh，删除类操作只做界面二次确认，没有回收站。

## 已知限制

- 新建 / 改名 / 复制 / 移动使用浏览器原生 `prompt`，删除与覆盖使用原生 `confirm`；未接入 DSH 组件库的对话框（插件不导入 Harness Client 包）。
- 没有搜索、分页与整目录打包下载；超大目录（如 `~/.npm`）一次列出全部条目，首次加载偏慢。
- 预览遮罩做了 role/aria-live/progressbar 与 Esc 关闭，但没有焦点陷阱。
