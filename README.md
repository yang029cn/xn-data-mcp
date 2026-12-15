# xn-data-mcp

一个只读 MCP Server，把已有的公开结构化数据暴露给 Claude、Cursor、Windsurf、Cherry Studio、Claude Code 等 AI 客户端。

它不是网站、不是聊天机器人，也不调用大模型。它只做一件事：**让 AI 拿到可信、结构化、带来源的硬数据，而不是编数字**。

## 能力

9 个工具：

| 工具 | 作用 |
|---|---|
| `list_datasets` | 查看当前数据集与记录数 |
| `get_central_bank_rate` | BIS 央行政策利率、排名、近 12 期历史 |
| `get_tax_brackets` | 26 国联邦个人所得税税级 |
| `get_mortgage_rate` | 44 国典型房贷利率与贷款条件 |
| `get_gdp` | 世界银行人均 GDP（ISO-2 自动映射 ISO-3） |
| `fx_convert` | 历史汇率换算（62 天缓存） |
| `get_weather_history` | 城市逐日历史天气 |
| `get_cost_of_living` | 城市生活成本估算 |
| `get_region_desc` | 中国行政区划描述（需单独导出） |

每个返回都带：

```json
{
  "ok": true,
  "tool": "...",
  "tier": "free",
  "data": { "...": "..." },
  "meta": {
    "queriedAt": "2026-12-14T...",
    "source": "...",
    "sourceUrl": "...",
    "extractedAt": "..."
  }
}
```

## 安装

```bash
npm install -g xn-data-mcp
```

包内自带约 1.1 MB 数据快照，安装后无需额外下载数据。

### HTTP / 远程部署

除本地 stdio 外，项目也提供无状态 Streamable HTTP 入口：

```bash
npm run build
npm run start:http
```

默认监听 `0.0.0.0:3000`，可用 `PORT` / `HOST` 覆盖：

- MCP endpoint：`POST /mcp`
- Health check：`GET /health`

`mcpize.yaml` 已按该入口配置，用于 MCPize 托管部署。

MCPize 托管入口 `https://xn-data-mcp.mcpize.run` 已启用订阅门禁：Free 100 次/天、Pro 5,000 次/月（$9/mo）。通过该入口调用需要 MCPize 账号签发的 API key；自己按上面命令运行的 HTTP 服务默认无鉴权。

## 接入 AI 客户端

### Claude Desktop

编辑 `claude_desktop_config.json`：

```json
{
  "mcpServers": {
    "xn-data": {
      "command": "npx",
      "args": ["-y", "xn-data-mcp-server"],
      "env": {
        "XN_LICENSE_KEY": ""
      }
    }
  }
}
```

重启 Claude Desktop 后，工具列表里应出现 9 个 `xn-data` 工具。

### Cursor / Windsurf

在 MCP 配置中加入同样的 `xn-data-mcp-server` 命令即可。

### Cherry Studio

选择 stdio 类型，命令填 `npx`，参数填 `-y xn-data-mcp-server`。

### 本地源码运行

```bash
npm install
npm run build
node dist/server.js
```

## CLI

CLI 用于快速调试，不需要 MCP 客户端：

```bash
xn data tools
xn data list
xn data rate US
xn data weather 北京 2026-01-01
xn data tax US 2025
xn data mortgage 美国
xn data gdp DE
xn data fx 100 USD CNY 2026-06-01
xn data col London
xn data region 110101
```

源码目录里用：

```bash
npm run cli -- rate US
```

## 数据目录

默认查找顺序：

1. 环境变量 `TOOL_DATA_DIR` / `TOOL_SRC_DATA_DIR`
2. 当前工作区的 `../tool/data` 与 `../tool/src/data`
3. 当前工作区的 `tool/data`
4. 模块路径上溯 5 层的 `tool/data`
5. npm 包内 `data/` 快照

如果你有自己的数据副本：

```bash
export TOOL_DATA_DIR=/path/to/data
export TOOL_SRC_DATA_DIR=/path/to/data
```

## 数据来源与新鲜度

| 数据集 | 来源 | 新鲜度 |
|---|---|---|
| 央行利率 | BIS WS_CBPOL | 提取于 2026-08-21 |
| 人均 GDP | World Bank | 2024 |
| 税级 | 各国税务机关公开数据 | 2025 税年 |
| 房贷利率 | Tool site 典型值 | 静态 |
| 汇率 | 本地日缓存 | 截至 2026-06 |
| 天气 | Open-Meteo 本地缓存 | 2024、2026 样本 |
| 生活成本 | Tool site 估算 | 静态，`estimated` 字段会透出 |
| 地区描述 | YZNCMS 导出 | 可选 |

所有结果都是快照，不是实时数据。工具返回里始终带 `meta.source` 和可用的 `extractedAt`。

## 地区描述导出

`get_region_desc` 读取 `data/region-descriptions.json`。本机已从 YZNCMS 导出 61,820 条（约 111 MB）：

```bash
php -d memory_limit=1G scripts/export-region-desc.php
```

可用 `DB_HOST` / `DB_NAME` / `DB_USER` / `DB_PASS` 覆盖数据库连接，见 `.env.example`。

导出格式：

```json
{
  "110101": {
    "name": "东城区",
    "content": "...",
    "source": "YZNCMS tool_city",
    "level": "city"
  }
}
```

该 111 MB 文件**不会进入 npm 包**；未导出时 `get_region_desc` 返回结构化提示，不伪造内容。

## 额度与许可

- Free：每自然日 100 次调用，本地文件 `~/.xn-data-mcp/usage.json` 计数。
- Pro：设置任意非空 `XN_LICENSE_KEY` 即不限次数（MVP 荣誉制，正式由平台验签）。
- 定价见 [PRICING.md](./PRICING.md)。
- 企业定制连接器见 PRICING.md 中的联系方式。

## 开发

```bash
npm install
npm run dev      # stdio MCP server
npm run cli      # CLI
npm run smoke    # 冒烟测试
npm run build    # 类型检查 + 打包
```

项目结构：

```text
src/data-source.ts  数据定位与文件缓存
src/quota.ts        免费额度与 license
src/tools.ts        9 个工具定义
src/server.ts       MCP stdio server
src/cli.ts          CLI
scripts/smoke.ts    冒烟测试
data/               包内数据快照
```

## License

MIT
