import { getTool } from "../src/tools.js";

type Args = Record<string, unknown>;

const cases: Array<{ name: string; args: Args }> = [
  { name: "list_datasets", args: {} },
  { name: "get_weather_history", args: { city: "北京", date: "2026-01-01" } },
  { name: "get_central_bank_rate", args: { country: "US" } },
  { name: "get_tax_brackets", args: { country: "US" } },
  { name: "get_mortgage_rate", args: { country: "美国" } },
  { name: "get_gdp", args: { country: "US" } },
  { name: "get_region_desc", args: { code: "110101" } },
  { name: "fx_convert", args: { amount: 100, from: "USD", to: "CNY", date: "2026-06-01" } },
  { name: "get_cost_of_living", args: { city: "London" } },
];

let failures = 0;

for (const testCase of cases) {
  const tool = getTool(testCase.name);
  if (!tool) {
    console.log(`FAIL ${testCase.name}: tool not found`);
    failures += 1;
    continue;
  }

  let parsed: Record<string, unknown> = {};
  try {
    const result = await tool.handler(testCase.args);
    parsed = JSON.parse(result.content[0]?.text ?? "{}") as Record<string, unknown>;
  } catch (error) {
    console.log(`FAIL ${testCase.name}: ${error instanceof Error ? error.message : String(error)}`);
    failures += 1;
    continue;
  }

  const gracefulRegionMiss =
    testCase.name === "get_region_desc" &&
    parsed.ok === false &&
    String(parsed.error ?? "").includes("not been exported");
  const passed = parsed.ok === true || gracefulRegionMiss;
  const detail =
    parsed.ok === true
      ? JSON.stringify(parsed.data).slice(0, 90)
      : String(parsed.error ?? "unknown error");

  console.log(`${passed ? "PASS" : "FAIL"} ${testCase.name}: ${detail}`);
  if (!passed) failures += 1;
}

if (failures > 0) {
  console.error(`\n${failures} smoke test(s) failed.`);
  process.exitCode = 1;
} else {
  console.log("\nAll smoke tests passed.");
}
