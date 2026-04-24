# Images2 Pro Admin

最小 React + Ant Design 管理端外壳，独立于 `backend` 与 `miniapp`。

## 已包含

- Vite + React + TypeScript 基础工程
- `ConfigProvider` + `Layout` + `Menu` 管理端壳
- `axios` client 与统一 `Authorization: Bearer <token>` 注入
- 路由表集中声明，使用 `componentPath` 指向未来页面文件的占位路径
- 登录、会话恢复、受保护路由校验、退出登录调用后端接口
- 配置页、分类页、图片类型页和运营列表页骨架

## 鉴权约定

- `POST /admin/login` 获取 access token，受保护页面进入时通过 `/admin/me` 校验会话
- `POST /admin/logout` 退出当前服务端会话，前端同时清理本地缓存
- 允许持久化 access token，当前使用 `localStorage`
- 不要把密码、refresh secret、第三方密钥等敏感信息写入 `localStorage`
- 更敏感的密钥应停留在服务端，或仅在前端运行时内存中短暂存在

## 目录

```text
admin/
  src/
    api/
    layouts/
    router/
    styles/
    types/
```

## 启动

```bash
cd admin
npm install
npm run dev
```

默认开发端口为 `5174`，接口基地址可通过 `VITE_API_BASE_URL` 覆盖，默认值为 `/admin`。
