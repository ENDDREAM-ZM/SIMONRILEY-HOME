# SIMONRILEY-HOME

simonriley.xyz 全部站点文件的合集仓库（由原 `simonriley.xyz` 与 `exceedlms` 两个仓库合并而来）。

## 目录

| 目录 | 站点 | Cloudflare Pages 项目 |
| --- | --- | --- |
| `simonriley.xyz/` | 主站 · 资源导航 | `simonriley` |
| `exceedlms.simonriley.xyz/` | Gemini 考试练习（单文件 `index.html`） | `exceedlms` |
| `parsetool.simonriley.xyz/` | 视频解析（Parsetool） | `parsetool` |
| `workers/parsetool-api.js` | 解析 API 代理 Worker | Worker `parsetool-api` |

## 线上地址

- https://simonriley.xyz/ （www 同）→ Pages 项目 `simonriley`
- https://exceedlms.simonriley.xyz/ → Pages 项目 `exceedlms`
- https://parsetool.simonriley.xyz/ → Pages 项目 `parsetool`
- https://parsetool-api.simonriley.xyz/ → Worker `parsetool-api`（路由 `parsetool-api.simonriley.xyz/*`）

## Cloudflare 配置（zone: simonriley.xyz）

- DNS：`simonriley.xyz`、`www` CNAME → `simonriley.pages.dev`（已代理）
- `exceedlms` CNAME → `exceedlms.pages.dev`（已代理）
- `parsetool` CNAME → `parsetool.pages.dev`（已代理）
- `parsetool-api` CNAME → `simonriley.xyz`（已代理，走 Worker 路由）
- 原 apex 301 重定向规则（simonriley.xyz → exceedlms）已删除
- 邮箱：Cloudflare Email Routing 保持不变（MX / SPF / DKIM）

## 更新

改完文件后重新部署对应的 Pages 项目即可，例如：

```bash
wrangler pages deploy simonriley.xyz --project-name=simonriley
wrangler pages deploy exceedlms.simonriley.xyz --project-name=exceedlms
wrangler pages deploy parsetool.simonriley.xyz --project-name=parsetool
```
