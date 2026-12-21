# Lim Tools 个人工作区

一个工作区由一个账号管理。朋友通过单个项目的邀请链接加入。Clerk 管理登录，Go API 按项目校验访问权限。

## 接入自己的 Clerk 应用

1. 在 [Clerk Dashboard](https://dashboard.clerk.com/) 选择一个应用，启用需要的登录方式。将 [Publishable Key](https://clerk.com/docs/react/getting-started/quickstart) 填入 `frontend/.env.local` 的 `VITE_CLERK_PUBLISHABLE_KEY`，示例见 [.env.example](.env.example)。浏览器会收到所有 `VITE_` 配置，请勿填写 Secret Key。
2. 通过 Clerk 管理后台创建或找到自己的用户，记下 `user_` 开头的 ID。也可以先启动前端并注册，完成后端配置前无法进入工作区。
3. 按[后端启动指南](../backend/README.md)设置同一应用的 JWT 公钥、签发地址、前端来源和所有者 ID，确认数据库后执行迁移并启动 API。
4. 在根目录运行 `npm --prefix frontend run dev`，使用与后端 `APP_ORIGIN` 完全一致的地址打开页面。默认用 `http://localhost:5173`。主机名、协议、端口都要匹配。改动前端环境变量后重新启动 Vite 或重新构建。

项目邀请与 Clerk 账号注册分开管理。允许注册时，新账号没有任何项目权限。若还想限制谁能创建账号，可在 Clerk 选择 [Invite-only](https://clerk.com/docs/guides/secure/restricting-access)，先通过 [Clerk 的用户邀请](https://clerk.com/docs/guides/users/inviting)让朋友获得账号，再发送项目邀请链接。平台不会自动发送邮件。

## 使用与权限

| 操作 | 所有者 | 只读朋友 | 可编辑朋友 |
| --- | --- | --- | --- |
| 查看项目、星标和最近访问 | 全部项目 | 已加入项目 | 已加入项目 |
| 重命名 | 可以 | 不可以 | 已加入项目 |
| 新建、删除、分享和调整权限 | 可以 | 不可以 | 不可以 |

- `/projects` 支持列表、网格、本页搜索和游标分页，按 ID 升序显示。修改和删除会校验版本。项目名在整个工作区唯一。
- `/projects/:id` 可查看版本和时间。普通「复制链接」仅复制项目地址，接收人仍须已有访问权限。
- 「分享项目」为每位朋友生成一条 7 天内可领取一次的链接。**链接不绑定邮箱，首位登录并确认的朋友获得权限。** 请私下发送。关闭面板后无法再次取回完整链接，可先撤销再重新生成。已加入的朋友保留权限，直到所有者移除或删除项目。
- `/join` 在加载登录服务之前清除地址片段中的邀请凭证，暂存在当前标签页。若浏览器禁用会话存储，登录跳转后可能需要重新打开原链接。
- `/starred` 和 `/recent` 按账号在浏览器中记录项目 ID，最近访问保留 10 条。切换数据库时建议清除站点记录，避免同一 ID 指向不同项目。

## 验证与构建

在 `frontend/` 下执行以下命令。

```bash
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
PLAYWRIGHT_PRODUCTION=1 npm run test:e2e
```

浏览器测试自动启动并清理隔离测试环境，使用本地模拟的 Clerk 会话调用真实 Go API。最后一条在临时目录中构建并预览测试版本。正常的 `npm run build` 输出至 `dist/`，不包含测试会话服务。Linux 上的 Chromium 还需要相应的系统依赖。

开发代理默认把 `/api` 转发至 `http://127.0.0.1:8080`，启动 Vite 前可以指定 `REACT_DEMO_API_TARGET`。生产部署时用 HTTPS 提供前端，同源转发 `/api/` 至 Go 服务，其他前端路径回退至 `index.html`。请保留 Authorization 请求头，避免缓存 API 或记录凭证与请求体。
