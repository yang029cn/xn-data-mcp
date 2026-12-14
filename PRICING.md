# 定价与销售材料

## 一句话卖点

> 让 Claude / Cursor / Cherry Studio 直接查到央行利率、税率、房贷、GDP、汇率和天气历史，而不是让 AI 编数字。

## 套餐

| 套餐 | 价格 | 内容 |
|---|---:|---|
| Free | 免费 | 9 个工具全部可用，100 次/日，社区支持 |
| Pro 月付 | $9/月 | 无限调用，更新优先通知，结果导出 |
| Pro 年付 | $79/年 | 同 Pro 月付，省 $29 |
| LTD 早鸟 | $149 一次 | 永久 Pro，所有未来数据更新 |
| 企业定制 | $5,000–20,000/单 | 私有数据源接入、飞书/钉钉/CMS Connector、SLA、私有部署 |

## 为什么值这个价

1. **零推理成本**：工具只查本地结构化数据，不烧 Token，响应稳定。
2. **带来源和日期**：每个结果都告诉用户数据来自哪里、什么时候提取的。
3. **覆盖 8 类高频硬数据**：利率、税级、房贷、GDP、汇率、天气、物价、行政区划。
4. **装在 AI 里用**：用户不用打开网站，在 Claude/Cursor 里直接问。
5. **持续更新**：数据快照按 90 天轮换，Pro 用户优先拿到新版本。

## 收款渠道

### 主渠道：MCPize

- 平台代收，80% 分成给开发者。
- 支持订阅、按量计费、x402 按次计费。
- 自动处理 Stripe、鉴权、配额。
- 上架地址：MCPize 控制台 → New Server → 上传 `server.ts` 或 GitHub 仓库。

### 备用渠道：Lemon Squeezy / Stripe

- 卖 license key，用户填入 `XN_LICENSE_KEY`。
- 适合 LTD 和企业定制。
- 不依赖任何单一平台。

## 上架目录清单

按顺序提交：

1. **MCPize** — 变现主渠道
2. **Glama Registry** — 注册量 135,000+，流量最大
3. **mcp.so** — 开发者常用目录
4. **GitHub** — README 即落地页
5. **Product Hunt** — 曝光节点，可选

## 准备素材

- 300 字英文简介
- 9 个工具的表格截图
- 30 秒演示：Claude Desktop 里问「美国现在利率多少」并记录返回
- 数据来源与更新频率说明
- 一张定价图

## 目录简介模板

```text
xn-data-mcp is a read-only MCP server that gives AI assistants access to
structured public datasets: BIS central bank policy rates, tax brackets,
mortgage rates, World Bank GDP per capita, historical FX, weather history
and cost-of-living estimates. Every result includes source and extraction
date. No API key required for the free tier.
```

## 社区发布模板

### 英文（X / Reddit / Indie Hackers）

```text
I packaged my public datasets into an MCP server.

9 tools, zero model calls, every result has a source and extraction date:
- central bank rates (BIS, 49 countries)
- tax brackets (26 countries)
- mortgage rates (44 countries)
- GDP per capita (World Bank)
- FX, weather history, cost of living

Works in Claude Desktop / Cursor / Cherry Studio.
Free tier: 100 calls/day.

Repo: <your-github-url>
```

### 中文（V2EX / 少数派 / 知乎）

```text
把自己的公开数据做成了 MCP Server，AI 终于不用瞎编数字了。

9 个工具：央行利率、税级、房贷、GDP、汇率、天气、物价……
每个结果都带来源和更新日期，不调用大模型，零 Token 成本。
Claude Desktop / Cursor / Cherry Studio 都能接，免费 100 次/天。
```

## 首笔成交路径

1. 上架 MCPize，配置 Free + Pro $9/月。
2. GitHub README 放 `LTD $149` 早鸟按钮。
3. 发 30 条真回答：每条回答里解决一个具体问题，最后才附仓库链接。
4. 找 10 个种子用户，免费换反馈。
5. 拿到第一个 Pro/LTD 后，把成交截图和反馈更新到 README。
6. 在 README 留企业定制邮箱，承接高客单 connector 项目。

## FAQ

**Q：和通用搜索 MCP 有什么区别？**  
A：不抓网页，返回的是已经清洗、结构化、带来源和更新日期的数据快照。结果可复现。

**Q：需要 API key 吗？**  
A：免费额度不需要。Pro 用 `XN_LICENSE_KEY`。

**Q：数据是最新的吗？**  
A：不是实时。每个工具返回自己的提取时间，当前 BIS 利率提取于 2026-08-21，汇率缓存截至 2026-06。

**Q：能接入我自己的数据吗？**  
A：可以，企业定制支持私有数据源接入和飞书/钉钉/CMS Connector。

**Q：为什么不做一个网站？**  
A：用户已经在 Claude/Cursor 里工作。把工具送进去，比让用户再开一个网站更省他的时间，也更省你的获客成本。
