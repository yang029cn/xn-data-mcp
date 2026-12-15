# xn-data-mcp 上线清单

> 目标：把 `xn-data-mcp` 从本地可运行，推进到 npm 可安装、目录可收录、定价可收款。

---

## 1. 当前状态

已完成：

- [x] 9 个 MCP 工具
- [x] CLI
- [x] 包内数据快照
- [x] SKILL.md / README.md / PRICING.md / PLAN.md
- [x] LICENSE
- [x] 本地地区描述导出（61,820 条，111 MB，不进 npm 包）
- [x] `npm run verify`（build + smoke）
- [x] MCP stdio 端到端调用验证

未完成（需要你的账号/决策）：

- [x] GitHub 用户名 `yang029cn` 已写入 `package.json`
- [x] `npm login --registry=https://registry.npmjs.org`
- [x] `npm publish --registry=https://registry.npmjs.org`（`0.1.0`、`0.1.1` 已发布；`latest=0.1.1`）
- [x] `0.1.1` 已包含官方 Registry 要求的 `mcpName`
- [x] GitHub 仓库创建与 push（main + `v0.1.0` tag）
- [x] 官方 MCP Registry 发布：`io.github.yang029cn/xn-data-mcp@0.1.1`（active / isLatest）
- [x] Glama Registry 已提交、认领并保存 Admin 简介：`https://glama.ai/mcp/servers/yang029cn/xn-data-mcp`
- [x] mcpservers.org 免费提交完成（等待审核，最长 2 周）
- [x] mcp.so / MCP Market：当前仅付费通道，已跳过
- [x] MCPize 已部署上线：`https://xn-data-mcp.mcpize.run`
- [x] MCPize Marketplace：`https://mcpize.com/mcp/xn-data-mcp`
- [x] 首次上传可能包含的 npm token 已撤销
- [x] MCPize SEO/logo/分类/标签已补齐，公开页已显示 Free 100 calls/day 与 Pro $9/mo
- [ ] Stripe Connect：按钮错误跳转，已提交 MCPize 支持反馈，等待回复

---

## 2. 发布前 5 分钟

### 2.1 确认仓库元数据

`package.json` 已写入 GitHub 用户名 `yang029cn`：

```json
"repository": { "url": "git+https://github.com/yang029cn/xn-data-mcp.git" },
"homepage": "https://github.com/yang029cn/xn-data-mcp#readme",
"bugs": { "url": "https://github.com/yang029cn/xn-data-mcp/issues" }
```

如仓库地址变化，改这三处即可。

### 2.2 登录 npm

当前 registry 是 npmmirror，发布必须显式指定官方源：

```bash
cd /d/word/www/ai
npm login --registry=https://registry.npmjs.org
npm whoami --registry=https://registry.npmjs.org
```

npm 官方规则：**发布包必须满足以下二选一**：

1. 账号开启 2FA；或
2. 使用勾选了 `Bypass two-factor authentication` 的 granular access token。

如果 `npm publish` 报 `E403 ... Two-factor authentication ... required`，按下面选一条路。

### 路线 A（最省事，不需要验证器 App）：granular token

1. 登录 https://www.npmjs.com → 头像 → Access Tokens → Generate New Token → **Granular Access Token**
2. Packages 权限选 **Read and write (publish and stage)**；首次发布新包选 **All packages**
3. **Organizations 权限必须选 `No access`**。如果停在 `Read and write` 却没选组织，生成时会报 `You must select at least one organization if granting organization permissions to this token.`
4. 勾选 **Bypass two-factor authentication**
5. Allowed IP ranges 留空；Expiration 选 7 天即可
6. 点 **Generate token**，立刻复制 token 后写入项目 `.npmrc`：

```bash
cd /d/word/www/ai
npm config set //registry.npmjs.org/:_authToken=YOUR_TOKEN --location=project
npm publish --registry=https://registry.npmjs.org
```

`.npmrc` 已加入 `.gitignore`，不会被提交。

### 路线 B（已开启 2FA）：取当前第二次验证

如果你账号已经开了 2FA，第二次验证可能来自：

- 电脑弹窗：Windows Hello / 指纹 / 人脸 / 安全密钥（npm 目前也支持 WebAuthn）
- 手机验证器 App：Microsoft Authenticator、Google Authenticator、Authy、1Password、Bitwarden 等
- npm 账号页面里的 recovery code（**不建议用于发布**：用 recovery code 登录会触发 72 小时安全冻结，期间不能发布）

拿到**验证器 App 当前的 6 位码**后立刻执行：

```bash
npm publish --registry=https://registry.npmjs.org --otp=123456
```

如果电脑弹出 Windows Hello / 安全密钥验证，直接按提示完成即可，不需要 `--otp`。

如果你从没设置过 2FA，那就没有验证器 App；走路线 A 最快。以后想长期安全工作，再去 npm 网页开启 2FA。

### 2.3 最终验证

```bash
cd /d/word/www/ai
npm run verify
npm pack --dry-run
```

确认 tarball 里**没有** `data/region-descriptions.json`（111 MB 不应进包）。

### 2.4 发布

```bash
npm publish --registry=https://registry.npmjs.org
```

`prepublishOnly` 会自动再跑一次 build + smoke。

---

## 3. GitHub 仓库

根目录 `.gitignore` 已排除 `local-file-ai/`、111 MB 地区描述文件、`dist/` 和 `node_modules/`，所以 `git add .` 只会提交方案一。

```bash
cd /d/word/www/ai
git init
git add .
git commit -m "feat: xn-data-mcp 0.1.0"
git remote add origin https://github.com/yang029cn/xn-data-mcp.git
git push -u origin main
git tag v0.1.0
git push origin v0.1.0
```

建议仓库描述：

```text
MCP server for verified public datasets: central bank rates, tax brackets, mortgage rates, GDP, FX, weather and cost of living.
```

Topics：

```text
mcp model-context-protocol ai-agent data central-bank tax mortgage gdp typescript
```

### GitHub Release Notes 草稿

```markdown
## xn-data-mcp v0.1.0

First public release.

9 tools:
- list_datasets
- get_weather_history
- get_central_bank_rate
- get_tax_brackets
- get_mortgage_rate
- get_gdp
- get_region_desc
- fx_convert
- get_cost_of_living

Install:
  npx -y xn-data-mcp-server

Free tier: 100 calls/day. No API key required.
All results include source and extraction date.

See README.md for Claude Desktop / Cursor / Cherry Studio configuration.
```

---

## 4. 目录提交

### 4.0 官方 MCP Registry（已完成）

- 网页：`https://registry.modelcontextprotocol.io/`（用于查询，不是提交表单）
- 提交位置：项目根目录 `server.json`
- 发布命令：`mcp-publisher publish`
- 已发布：`io.github.yang029cn/xn-data-mcp@0.1.1`
- 验证：`https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.yang029cn%2Fxn-data-mcp`

### 4.1 MCPize（已部署，公开资料完善，Stripe 待支持）

- Marketplace：`https://mcpize.com/mcp/xn-data-mcp`（实际 slug 以页面为准：`xn-data-mcp`）
- Gateway：`https://xn-data-mcp.mcpize.run`
- Manage：`https://mcpize.com/developer/servers/5062cbd2-fa29-4c02-b60b-4759bc8c59c0/manage`
- 文档：`https://docs.mcpize.com/doc/monetize-your-mcp-server`
- 本地实现：`src/http.ts` + `src/mcp-server.ts`；`mcpize.yaml` 使用 `node dist/http.js`
- 已验证：`npm run verify` 9/9 PASS；本地 `/mcp` 的 `initialize`、`tools/list`、`tools/call` 均通过
- 首次 `mcpize deploy` 失败（`546`，tarball 92.54 MB），根因是 111 MB 地区描述文件被打包且 `.npmrc` 默认未被排除
- 已修复：新增 `.mcpizeignore`，tarball 降到 176.81 KB，确认不含地区文件和 `.npmrc`
- npm token 已撤销
- 重新部署成功：Deployment complete，Gateway healthy，CLI 识别 9 tools / 0 resources / 0 prompts
- 定价已保存：Free 100 requests/daily；Pro 5,000 requests/monthly，$9/mo
- SEO 已手动保存：Title 44/60、Description 158/160；Logo 用 AI Generate；Category `Data & Analytics`；10 tags；Website/GitHub 填仓库地址
- 公开页已显示 `Free 100 calls/day` + `Pro 5,000 calls/mo $9/mo`；托管网关调用需 MCPize API key，自托管 HTTP 默认仍无鉴权
- Stripe Connect 入口异常：`Connect Stripe Account` 的目标链接是 `/developer/dashboard?tab=monetize`，不会打开 Stripe onboarding；已通过页面反馈提交证据，等待支持回复
- 环境：`XN_LICENSE_KEY`（Pro 用）
- LTD `$149` 继续放在 `PRICING.md` 和人工销售里
- 分成：平台 80%。

简介：

```text
xn-data-mcp gives AI assistants direct access to verified public datasets: BIS central bank policy rates, 26-country tax brackets, 44-country mortgage rates, World Bank GDP, historical FX, weather history and cost-of-living estimates. Every result includes source and extraction date. No model calls, no API key for free tier.
```

### 4.2 Glama Registry（已认领）

- 目录页：`https://glama.ai/mcp/servers/yang029cn/xn-data-mcp`
- 已用 GitHub `yang029cn` 完成 **Check maintainer access**
- Admin 简介已保存；公开页可能仍短暂显示旧 README 简介，等同步即可
- `glama.json` 已加入仓库：`maintainers: ["yang029cn"]`
- 标签：`Finance`, `Open Data`, `Weather Services`

### 4.3 mcp.so（跳过：当前仅付费）

- 入口：`https://mcp.so/submit`
- 当前表单只显示 `$69` 一次性发布，没有免费通道，暂不付费提交。

### 4.4 MCP Market（跳过：当前仅付费）

- 入口：`https://mcpmarket.com/submit`
- 当前表单只显示 `$29` 加速发布，免费队列已不可见，暂不付费提交。

### 4.5 mcpservers.org（已免费提交，待审核）

- 入口：`https://mcpservers.org/submit`
- Server Name：`xn-data-mcp`
- Category：`Finance`
- Repository：`https://github.com/yang029cn/xn-data-mcp`
- Official MCP Registry Name：`io.github.yang029cn/xn-data-mcp`
- 免费方案 `$0`，审核最长 2 周，通过后邮件通知。

---

## 5. Product Hunt（可选曝光）

标题：

```text
xn-data-mcp
```

Tagline：

```text
Stop letting AI guess numbers. Give it verified data.
```

Description：

```text
A read-only MCP server that lets Claude, Cursor and Cherry Studio query central bank rates, tax brackets, mortgage rates, GDP, FX and weather history. Every answer includes a source and extraction date.
```

需要素材：

- 5 张截图：工具列表、利率返回、税级返回、汇率换算、Claude Desktop 配置
- 30 秒录屏：问“美国现在利率多少”，展示返回结果
- Maker comment：写“我把自己站点的数据做成了 MCP Server，AI 不用再编数字”

---

## 6. 社区冷启动文案

### 英文

```text
I packaged public datasets into an MCP server.

9 tools, zero model calls, every result has a source and extraction date:
- BIS central bank rates (49 countries)
- tax brackets (26 countries)
- mortgage rates (44 countries)
- World Bank GDP per capita
- FX, weather history, cost of living

Works in Claude Desktop / Cursor / Cherry Studio.
Free tier: 100 calls/day.

npm: xn-data-mcp
```

### 中文

```text
把自己的公开数据做成了 MCP Server，AI 终于不用瞎编数字了。

9 个工具：央行利率、税级、房贷、GDP、汇率、天气、物价……
每个结果都带来源和更新日期，不调用大模型，免费 100 次/天。
Claude Desktop / Cursor / Cherry Studio 都能接。
```

发 30–50 条真回答，再附仓库链接。优先 `r/ClaudeAI`、`r/LocalLLaMA`、V2EX、少数派、知乎。

---

## 7. 收款激活

1. MCPize 上 Pro $9/月已配置并公开显示；LTD $149 待 Stripe 解决后配置。
2. GitHub README 里把 `PRICING.md` 链接放到显眼位置。
3. 找 10 个种子用户，送 LTD 换反馈。
4. 拿到第一个付费用户后，把反馈截图更新到 README。
5. README 留企业定制邮箱，承接 $5,000–20,000 connector 项目。

---

## 8. 地区描述数据（重要）

`data/region-descriptions.json` 已从 YZNCMS 导出，61,820 条、111 MB。

- 本地运行可读到，用于 `get_region_desc`。
- **不会进入 npm 包**，因为体积太大。
- 如需重新导出：

```bash
cd /d/word/www/ai
php -d memory_limit=1G scripts/export-region-desc.php
```

可用环境变量覆盖数据库连接：`DB_HOST` / `DB_NAME` / `DB_USER` / `DB_PASS`。
