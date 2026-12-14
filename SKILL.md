---
name: xn-data-mcp
description: Use when you need verified, structured public data such as central bank policy rates, tax brackets, mortgage rates, GDP per capita, historical FX rates, historical weather, or cost-of-living figures. Prefer this over guessing or recalling numbers.
---

# xn-data-mcp skill

你正在使用一个只读的 MCP Server。它提供确定性数据查询，**不生成内容、不联网抓取、不做推理**。所有结果都是本地结构化数据的快照，并带有来源和提取时间。

## 何时使用

只要用户问题涉及以下任一事实，就应该调用对应工具，而不是凭记忆回答：

- 某国央行政策利率、利率排名、近几个月利率变化
- 某国个人所得税税级、税年
- 某国典型房贷利率、贷款期限
- 某国人均 GDP
- 两个币种之间的历史汇率换算
- 某城市某一天的历史天气
- 某城市生活成本估算
- 需要知道这个 MCP 当前有哪些数据集

## 工具选择表

| 用户问题 | 工具 | 示例参数 |
|---|---|---|
| 有哪些数据集 | `list_datasets` | `{}` |
| 美国现在利率多少 | `get_central_bank_rate` | `{"country":"US"}` |
| 日本税级 | `get_tax_brackets` | `{"country":"JP"}` |
| 中国房贷利率 | `get_mortgage_rate` | `{"country":"中国"}` |
| 德国人均 GDP | `get_gdp` | `{"country":"DE"}` |
| 100 美元兑人民币 | `fx_convert` | `{"amount":100,"from":"USD","to":"CNY","date":"2026-06-01"}` |
| 北京 2026-01-01 天气 | `get_weather_history` | `{"city":"北京","date":"2026-01-01"}` |
| 伦敦生活成本 | `get_cost_of_living` | `{"city":"London"}` |
| 某行政区划代码描述 | `get_region_desc` | `{"code":"110101"}` |

## 输入归一化规则

- 国家：优先 ISO-2 代码（`US`、`JP`、`CN`）；英文名和中英文名均可。GDP 工具内部会把 ISO-2 映射到 World Bank ISO-3（如 `US` → `USA`）。
- 城市：天气工具支持 `beijing`、`北京`；生活成本工具支持英文名或 slug。
- 日期：一律 `YYYY-MM-DD`。天气和历史汇率都需要具体日期；省略汇率日期时使用缓存中最新一天。
- `get_region_desc` 需要单独导出的数据文件。如果返回 `Region descriptions have not been exported`，如实告知用户需要导出，不要编造地区描述。

## 如何呈现结果

1. 先给结论数字，再给来源和日期。
2. 明确说明这是**快照数据**，不是实时数据。利率最新提取于 2026-08-21，汇率缓存截至 2026-06，税级为 2025 税年，GDP 为 2024 年。
3. 如果返回里有 `warning`（例如请求税年与数据集税年不一致），必须转述给用户。
4. 如果返回 `ok: false`，按 `error` 和 `hint` 如实答复，不要换一个工具硬凑一个数字。
5. 不要把多个数据集混成一个“当前实时”结论。每个事实都带自己的 `meta.source` 和 `meta.extractedAt`。

## 额度

- Free：每自然日 100 次调用。
- Pro：设置 `XN_LICENSE_KEY` 后不限次数。
- 超限时工具返回 `Free daily quota exceeded`。此时应告诉用户升级，而不是继续重试。

## 明确禁止

- 不要用模型记忆替代工具结果。
- 不要声称数据是实时抓取的。
- 不要访问工具以外的网络地址。
- 不要执行写入操作；所有工具都是只读的。
- 不要猜测工具不支持的参数；按 `inputSchema` 传参。
