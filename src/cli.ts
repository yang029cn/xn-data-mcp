#!/usr/bin/env node
import { checkQuota } from "./quota.js";
import { getTool, TOOLS } from "./tools.js";

type Args = Record<string, unknown>;

function help(): void {
  console.log(`xn-data-mcp CLI

Usage:
  xn data list
  xn data tools
  xn data weather <city> <YYYY-MM-DD>
  xn data rate <country>
  xn data tax <country> [year]
  xn data mortgage <country>
  xn data gdp <country> [year]
  xn data region <code>
  xn data fx <amount> <from> <to> [date]
  xn data col <city>

Examples:
  xn data rate US
  xn data weather 北京 2026-01-01
  xn data fx 100 USD CNY 2026-06-01
`);
}

async function run(name: string, args: Args): Promise<void> {
  const tool = getTool(name);
  if (!tool) {
    console.error(`Unknown tool: ${name}`);
    process.exitCode = 1;
    return;
  }

  const quota = checkQuota();
  if (!quota.allowed) {
    console.error("Free daily quota exceeded. Set XN_LICENSE_KEY or see PRICING.md.");
    process.exitCode = 1;
    return;
  }

  const result = await tool.handler(args);
  process.stdout.write(`${result.content[0]?.text ?? ""}\n`);
  if (result.isError) process.exitCode = 1;
}

async function main(): Promise<void> {
  const [, , namespace, command, ...rest] = process.argv;

  if (namespace !== "data" || !command || command === "help" || command === "--help") {
    help();
    return;
  }

  if (command === "tools") {
    console.log(TOOLS.map((tool) => `${tool.name}\t${tool.description}`).join("\n"));
    return;
  }

  switch (command) {
    case "list":
      await run("list_datasets", {});
      return;
    case "weather":
      await run("get_weather_history", { city: rest[0], date: rest[1] });
      return;
    case "rate":
      await run("get_central_bank_rate", { country: rest[0] });
      return;
    case "tax":
      await run("get_tax_brackets", { country: rest[0], year: rest[1] ? Number(rest[1]) : undefined });
      return;
    case "mortgage":
      await run("get_mortgage_rate", { country: rest[0] });
      return;
    case "gdp":
      await run("get_gdp", { country: rest[0], year: rest[1] });
      return;
    case "region":
      await run("get_region_desc", { code: rest[0] });
      return;
    case "fx":
      await run("fx_convert", {
        amount: Number(rest[0]),
        from: rest[1],
        to: rest[2],
        date: rest[3],
      });
      return;
    case "col":
      await run("get_cost_of_living", { city: rest[0] });
      return;
    default:
      console.error(`Unknown command: ${command}`);
      help();
      process.exitCode = 1;
  }
}

await main();
