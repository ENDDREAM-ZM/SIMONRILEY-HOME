# SIMONRILEY-HOME

simonriley.xyz 全部站点文件的合集仓库（由原 `simonriley.xyz` 与 `exceedlms` 两个仓库合并而来）。

## 目录

| 目录 | 站点 | Cloudflare Worker |
| --- | --- | --- |
| `simonriley.xyz/` | 主站 · 资源导航 | `simonriley-home` |
| `exceedlms.simonriley.xyz/` | Gemini 考试练习（单文件 `index.html`） | `simonriley-exceedlms` |
| `parsetool.simonriley.xyz/` | 视频解析（Parsetool） | `simonriley-parsetool` |
| `workers/parsetool-api.js` | 解析 API 代理 Worker | `parsetool-api` |
| `deploy/*.toml` | 三个站点的 wrangler 部署配置（静态资源 + 自定义域） | — |

## 线上地址

- https://simonriley.xyz/ （www 同）→ Worker `simonriley-home`（静态资源）
- https://exceedlms.simonriley.xyz/ → Worker `simonriley-exceedlms`（静态资源）
- https://parsetool.simonriley.xyz/ → Worker `simonriley-parsetool`（静态资源，SPA 回退）
- https://parsetool-api.simonriley.xyz/ → Worker `parsetool-api`（Worker 路由 `parsetool-api.simonriley.xyz/*`）

## Cloudflare 配置（zone: simonriley.xyz，与 enddream.cv 同一套）

### 部署方式（2026-12-30 从 Cloudflare Pages 改成 Worker 自定义域，同 enddream.cv）

- Worker 自定义域（DNS 自动生成 `AAAA 100::`，已代理）：`simonriley.xyz`、`www.simonriley.xyz`、`exceedlms.simonriley.xyz`、`parsetool.simonriley.xyz`
- `parsetool-api` 仍是 Worker 路由，DNS：`parsetool-api` CNAME → `simonriley.xyz`（已代理）
- 旧 Pages 项目（`simonriley` / `exceedlms` / `parsetool`）已删除（旧 UI 一并清掉，只保留 Worker 这一套）
- 邮箱：Cloudflare Email Routing 保持不变（MX / SPF / DKIM）

### WAF / 限速 / 区域设置

- 自定义规则 1（block）：拦截漏洞扫描与常见探测路径（`../`、`/wp-admin`、`/.env`、`/.git`、`/config.json` 等）
- 自定义规则 2（block）：拦截脚本请求与采集爬虫（curl/、python-requests、Go-http-client、scrapy、Java/、AhrefsBot、SemrushBot、Bytespider 等 UA）
- 自定义规则 3（managed_challenge）：所有（子）域名境外访问人机验证
  `ip.geoip.country ne "CN"`，排除 `parsetool-api.simonriley.xyz`、路径 `/admin`、`/avatar`（国内 IP 不受影响）
- 限速：单 IP 每 10 秒 > 40 次请求 → 拦截 10 秒
- 免费托管规则入口已建、保持禁用（同 enddream.cv）
- 区域设置对齐 enddream.cv：security_level essentially_off、browser_check off、min_tls_version 1.2、TLS 1.3 zrt、0-RTT on、强制 HTTPS、early_hints、email_obfuscation off、server_side_exclude off、security_header 同款

## parsetool-api Worker 接口

- `POST /api/parse`：加密解析代理（visitor cookie + 转发 api.snapwc.com），失败自动重试一次
- `GET /api/dl?url=<外链>&ref=<来源页 origin>`：下载/图片代理，把解析返回的外链经 Cloudflare 边缘转发
  （国内直连 googlevideo 等外链会被墙，且 YouTube 链接绑定解析出口 IP；支持 Range 断点续传）
- `GET /api/health`

## 更新

改完文件后在仓库根目录部署对应的 Worker 即可：

```bash
wrangler deploy -c deploy/simonriley-home.toml
wrangler deploy -c deploy/simonriley-exceedlms.toml
wrangler deploy -c deploy/simonriley-parsetool.toml
```

`workers/parsetool-api.js` 通过 Cloudflare API 单独部署到 Worker `parsetool-api`。
