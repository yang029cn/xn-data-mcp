# 方案一执行文档：`xn-data-mcp`（MCP + CLI + Skill 三件套）

> 目标：把 `d:/word/www/tool` 已有的结构化数据，封装成 AI Agent 可直接调用的 MCP Server，并配套 CLI 与 SKILL.md，走「目录收录 + 80% 分成 + 企业定制」路线变现。产品本身不是网站，用户不需要访问新站点。

---

## 1. 结论与边界

### 1.1 做什么

一个名为 `xn-data-mcp` 的 MCP Server（stdio 传输），对外暴露数据查询工具；配套一个 CLI 方便调试和 Agent 探索；再配一份 `SKILL.md` 告诉 Agent 什么时候该调用哪个工具。

### 1.2 不做什么

- 不做通用天气 MCP、通用搜索 MCP、通用爬虫 MCP——这些已经过剩。
- 不做网站产品，只写文档页/定价页。
- 不做大模型推理，只做确定性数据查询，零 Token 成本。
- 不承诺「被某个模型引用」，只交付可调用、可核验的数据工具。

### 1.3 为什么是它

- 你已有别人没有的数据：BIS 央行利率、世界银行 GDP、26 国税级、44 国房贷、城市物价、汇率历史、天气历史。
- MCP 是 2026 年最顺风的形态：Claude Desktop / Cursor / Windsurf / Cherry Studio / Claude Code 都能接。
- MCPize 提供 80% 分成、Stripe 代收、订阅/按量计费；开发成本极低。
- 你不需要获客建站，开源 + 目录 + 开发者社区就是渠道。

---

## 2. 人群与需求

| 人群 | 画像 | 高频任务 | 付费理由 |
|---|---|---|---|
| AI 编程用户 | 用 Claude Code / Cursor / Windsurf | 写代码、做研究时需要真实利率/税率/GDP | 不想让 AI 编造数据 |
| SEO / 内容创作者 | 你的现有用户群 | 写「各国利率/税率/房贷」文章 | 要带来源、带更新日期的硬数据 |
| 出海 / 跨境团队 | 小团队、工作室 | 多国市场对比、成本测算 | 省去人工查数 |
| 小企业 IT | 想把内部系统接进 AI | 飞书/钉钉/CMS 数据查询 | 定制连接器，项目制付费 |

核心痛点一句话：**AI 能推理，但拿不到可信、结构化、带来源的数据。**

---

## 3. 产品定义

### 3.1 工具清单

| # | 工具名 | 入参 | 输出 | 数据源 |
|---|---|---|---|---|
| 1 | `get_weather_history` | `city`, `date` | 当日最高/最低/均温、降水、天气码、风速、日出日落 | `data/weather-history/{city}/{YYYY}.json` |
| 2 | `get_central_bank_rate` | `country` | 最新政策利率、变动、近 12 期历史、来源 | `data/bis-rates-data.json` |
| 3 | `get_tax_brackets` | `country`, `year?` | 税级数组、税年、来源、注意事项 | `data/tax-brackets/{CODE}.json` |
| 4 | `get_mortgage_rate` | `country` | 基准利率、利差、首套利率、期限、贷款区间 | `src/data/mortgage-countries.json` |
| 5 | `get_gdp` | `country`, `year?` | 人均 GDP、年份，可返回多条记录 | `data/wb-gdp-per-capita.json` |
| 6 | `get_region_desc` | `code` | 地区描述、名称、来源；未导出时给出导出指引 | 可选 `data/region-descriptions.json` |
| 7 | `fx_convert` | `amount`, `from`, `to`, `date?` | 换算结果、所用汇率、日期、时间戳 | `data/fx-cache/{date}.json` |
| 8 | `get_cost_of_living` | `city` | 房租、水电、餐饮、交通、总计等 | `src/data/col-cities.json` |
| +1 | `list_datasets` | 无 | 所有数据集清单、记录数、路径 | 全部 |

### 3.2 统一返回格式

所有工具返回文本内容是 JSON 字符串：

```json
{
  "ok": true,
  "tool": "get_central_bank_rate",
  "tier": "free",
  "data": { "...": "..." },
  "meta": {
    "source": "BIS WS_CBPOL",
    "sourceUrl": "https://www.bis.org/statistics/cbpol.htm",
    "extractedAt": "2026-08-21",
    "queriedAt": "2026-12-14T..."
  }
}
```

失败时：

```json
{ "ok": false, "tool": "...", "error": "...", "hint": "..." }
```

### 3.3 免费额度

- 未设置 `XN_LICENSE_KEY`：每自然日 100 次调用，按 `~/.xn-data-mcp/usage.json` 统计。
- 设置任意非空 `XN_LICENSE_KEY`：视为 Pro，不限次数（MVP 荣誉制；正式收费由 MCPize/Stripe 验签）。
- 超限返回升级提示，不硬崩。

---

## 4. 技术架构

```text
Claude/Cursor/Cherry Studio
        │ stdio (JSON-RPC)
        ▼
MCP Server  ── 共用 handlers ──► CLI
        │
        ▼
  License / Quota 层
        │
        ▼
  Data Source 层
   ├── TOOL_DATA_DIR 环境变量（可选）
   ├── ../tool/data（默认本地开发）
   └── 文件缓存 + 优雅降级
```

- 传输：`StdioServerTransport`，无需 HTTP、无需端口、无需备案。
- SDK：`@modelcontextprotocol/sdk` 低层 `Server` API，避免 `registerTool` 版本差异。
- Schema：手写 JSON Schema，不引入 zod。
- 运行时：Node.js 18+，ESM。
- 语言：TypeScript，用 `tsx` 直接跑，`tsup` 打包发布。

---

## 5. 数据资产映射

| 数据集 | 路径 | 规模 | 新鲜度 | 备注 |
|---|---|---|---|---|
| BIS 政策利率 | `data/bis-rates-data.json` | 49 地区 / 13,982 点 | 提取 2026-08-21 | `meta.source` 自带来源 |
| GDP 人均 | `data/wb-gdp-per-capita.json` | 1,453 条 | 2024 | 世界银行 |
| 税率 | `data/tax-brackets/*.json` | 26 国 | 2025 税年 | 联邦税，不含州税 |
| 房贷 | `src/data/mortgage-countries.json` | 44 国 | 静态典型值 | 含 `nameZh` |
| 物价 | `src/data/col-cities.json` | 数百城市 | 静态估算 | `estimated` 字段需透出 |
| 汇率 | `data/fx-cache/*.json` | 约 60 天 | 截至 2026-06 | 以 USD 为基准 |
| 天气历史 | `data/weather-history/{city}/{YYYY}.json` | 本地样本 beijing/paris | 2024、2026 | 按城市目录 |
| 地区描述 | 需从 YZNCMS 导出 | — | — | 可选，缺失时降级 |

数据目录优先级：

1. 环境变量 `TOOL_DATA_DIR` / `TOOL_SRC_DATA_DIR`
2. `./../tool/data` 与 `./../tool/src/data`（当前工作区结构）
3. 模块路径向上查找 `tool/data`

---

## 6. 开发排期

| 阶段 | 时间 | 交付物 | 验收标准 |
|---|---|---|---|
| P0 数据适配 | 0.5 天 | `src/data-source.ts` | 能读取全部 JSON，路径可配置 |
| P1 工具实现 | 1 天 | `src/tools.ts`，8+1 个工具 | 每个工具都有真实数据返回 |
| P2 MCP Server | 0.5 天 | `src/server.ts` | Claude Desktop 能列出并调用工具 |
| P3 CLI | 0.5 天 | `src/cli.ts` | 命令行能跑通全部工具 |
| P4 额度与打包 | 0.5 天 | quota + tsup 构建 | 100 次限制生效，dist 可运行 |
| P5 文档与销售材料 | 0.5 天 | `SKILL.md` / `README.md` / `PRICING.md` | 可直接提交目录 |
| P6 冒烟测试 | 0.5 天 | `scripts/smoke.ts` | 全部工具 PASS |
| P7 上架 | 1 天 | MCPize/Glama/mcp.so/GitHub | 目录页可见，可安装 |

总计约 4–5 个工作日；当前会话目标完成 P0–P6，P7 给出可直接执行的清单。

---

## 7. 代码结构

```text
d:/word/www/ai/
├── PLAN.md                 本执行文档
├── README.md               用户文档
├── SKILL.md                Agent 技能说明
├── PRICING.md              定价与销售材料
├── package.json
├── tsconfig.json
├── .env.example
├── src/
│   ├── data-source.ts      数据定位与读取
│   ├── tools.ts            工具定义与 handlers
│   ├── quota.ts            免费额度与 license
│   ├── server.ts           MCP stdio server
│   ├── cli.ts              CLI 入口
│   └── index.ts            库入口
├── scripts/
│   └── smoke.ts            冒烟测试
└── dist/                   构建产物（生成）
```

---

## 8. 质量与测试

1. `npm run build`：tsc 类型检查 + tsup 打包。
2. `npm run smoke`：逐个调用 9 个工具，断言 `ok === true` 且关键字段存在。
3. `npm run cli -- rate us`：CLI 冒烟。
4. 人工接入 Claude Desktop：配置 `command: npx`, `args: ["-y", "xn-data-mcp-server"]`，确认工具列表出现 9 个工具。
5. 额度测试：临时把 `usage.json` 计数改成 100，确认第 101 次返回升级提示。
6. 缺失数据测试：把 `TOOL_DATA_DIR` 指向空目录，确认返回结构化错误而非崩溃。

---

## 9. 上线与分发

### 9.1 目录（按顺序）

1. **MCPize**：主要变现渠道，80% 分成，支持订阅/按量/x402。
2. **Glama Registry**：注册量 135,000+，流量大。
3. **mcp.so**：约 21,000+ server，开发者常用。
4. **GitHub**：README 必须包含安装命令、工具表、示例调用、数据来源、更新日志。
5. **Product Hunt**：可选，作为曝光节点。

### 9.2 社区内容

- V2EX / 少数派：`「我把自己的公开数据做成了 MCP Server」`
- r/ClaudeAI / r/LocalLLaMA：`Free MCP server for central bank rates, tax brackets, mortgage rates...`
- X：`build in public`，发真实调用截图。
- 你的博客/CMS：写 1 篇 「How to use xn-data-mcp with Claude Desktop」，作为文档页而非产品页。

### 9.3 外链与引用

- 每个工具返回的 `meta.sourceUrl` 指向原始数据源，天然形成可信信号。
- 争取被 `mcp.so`、`Glama` 收录后，再中文 SEO 关键词 `MCP 数据服务器`、`央行利率 MCP`。

---

## 10. 商业模式与定价

| 层级 | 价格 | 内容 |
|---|---|---|
| Free | 免费 | 100 次/日，全部 9 个工具，社区支持 |
| Pro | $9/月 或 $79/年 | 无限调用、更新优先通知、导出结果 |
| LTD | $149 一次 | 永久 Pro，早期支持者 |
| 企业定制 | $5,000–20,000/单 | 私有数据源接入、飞书/钉钉/CMS Connector、SLA |

成本：零模型推理；只有文件读取与静态缓存。毛利率接近 100%，主要成本是维护和目录赞助位。

收款：优先 MCPize 代收（80% 分成）；独立站阶段用 Stripe/Lemon Squeezy 卖 license key。

---

## 11. 从开发到卖的完整流程

1. **完成实现**：P0–P6 全绿，README/SKILL/PRICING 齐备。
2. **本地 dogfooding**：自己用 Claude Desktop 接上，连续用 3 天，记录卡点。
3. **打包发布**：`npm run build`，`npm pack --dry-run` 检查文件，`npm publish`（或先 GitHub Release）。
4. **目录提交**：按 9.1 顺序提交，准备 300 字英文简介、5 张截图、1 段 30 秒演示。
5. **定价上线**：先在 GitHub 放 `PRICING.md`，MCPize 上配置 Free + Pro $9/月。
6. **内容冷启动**：发 3 篇技术文章，30 条社群真回答，目标 100 个安装。
7. **收第一笔钱**：LTD $149 早鸟，找 10 个种子用户；用反馈修文档。
8. **企业线索**：在 README 放 `enterprise@yourdomain` 邮箱，把定制 connector 作为高客单入口。
9. **扩数据**：按用户需求加数据集（签证、薪资、商品价格、Visa matrix），每一个都是新工具。

---

## 12. 风险与对策

| 风险 | 对策 |
|---|---|
| 通用 MCP 过剩 | 强调「你的公开数据」与带来源/更新日期，不做通用能力 |
| 数据过期 | 每个返回带 `extractedAt`；90 天轮换更新脚本 |
| 平台政策变化 | MCPize 80% 分成 + 自有 license 双轨，不绑定单一平台 |
| 用户不会装 MCP | SKILL.md + README 给 Claude Desktop / Cursor / Cherry Studio 三种配置片段 |
| 免费额度被绕 | 额度按本机文件统计，MVP 荣誉制；正式用平台验签 |
| 地区描述缺失 | 降级返回导出指引，不伪造数据 |

---

## 13. 里程碑与指标

- **M1（本周）**：9 个工具全部有真实数据返回；测试全绿。
- **M2（下周）**：GitHub 仓库公开，3 个目录收录，100 次安装。
- **M3（第 3–4 周）**：首个 Pro 订阅或 LTD 成交；10 个企业线索。
- **M4（第 2 个月）**：50 个付费用户 或 1 个企业定制单。

北极星指标：**周活跃调用次数**（比安装数更能说明工具真的被用）。

---

## 14. 当前实现状态

- [x] 数据资产盘点
- [x] 执行文档
- [x] MCP Server 与 CLI 实现（9 个工具，stdio，包内数据快照）
- [x] SKILL.md 与销售材料（README / PRICING / 目录文案）
- [x] 构建验证与冒烟测试（tsc、9 工具 smoke、CLI、MCP 端到端）
- [x] 地区描述导出（YZNCMS 61,820 条，本地可选，不进 npm 包）
- [x] LICENSE 与发布元数据（LAUNCH.md 上线清单）
- [ ] 上架（需你后续执行：npm login/publish、GitHub、MCPize / Glama / mcp.so）

状态会随实现推进更新。
