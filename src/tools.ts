import fs from "node:fs";
import path from "node:path";
import {
  dataPath,
  getDataDirs,
  listDirs,
  packageDataPath,
  listJsonFiles,
  srcDataPath,
  tryReadJson,
} from "./data-source.js";
import { isPro } from "./quota.js";

export interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

type Args = Record<string, unknown>;

interface ToolDef {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  handler: (args: Args) => Promise<ToolResult>;
}

function asString(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined || value === null) return "";
  return String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function ok(tool: string, data: unknown, extraMeta: Record<string, unknown> = {}): ToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            ok: true,
            tool,
            tier: isPro() ? "pro" : "free",
            data,
            meta: { queriedAt: new Date().toISOString(), ...extraMeta },
          },
          null,
          2,
        ),
      },
    ],
  };
}

function fail(tool: string, error: string, hint?: string): ToolResult {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({ ok: false, tool, error, ...(hint ? { hint } : {}) }, null, 2),
      },
    ],
  };
}

const CITY_ALIAS: Record<string, string> = {
  "北京": "beijing",
  beijing: "beijing",
  "巴黎": "paris",
  paris: "paris",
  "上海": "shanghai",
  shanghai: "shanghai",
  "广州": "guangzhou",
  guangzhou: "guangzhou",
  "深圳": "shenzhen",
  shenzhen: "shenzhen",
  "纽约": "new-york",
  "new york": "new-york",
  "new-york": "new-york",
  "伦敦": "london",
  london: "london",
  "东京": "tokyo",
  tokyo: "tokyo",
};

function normalizeCity(input: unknown): string {
  const raw = asString(input).trim().toLowerCase();
  return CITY_ALIAS[raw] ?? raw.replace(/\s+/g, "-");
}

interface BisCountry {
  code: string;
  name: string;
  slug: string;
  latest: { period: string; rate: number };
  change: number;
  history: Array<{ ym: string; rate: number }>;
}

interface BisData {
  meta: Record<string, unknown>;
  countries: BisCountry[];
}

interface TaxDoc {
  country?: string;
  country_code?: string;
  currency?: string;
  tax_year?: number;
  filing_status?: string;
  source?: string;
  notes?: string;
  brackets?: Array<{ min: number; max: number | null; rate: number }>;
}

const weatherTool: ToolDef = {
  name: "get_weather_history",
  description:
    "Get one day of historical weather from the local Open-Meteo cache. City can be an English slug or a Chinese alias such as 北京/巴黎. Date must be YYYY-MM-DD.",
  inputSchema: {
    type: "object",
    properties: {
      city: { type: "string", description: "City slug, e.g. beijing, paris, 北京" },
      date: { type: "string", description: "Date in YYYY-MM-DD format" },
    },
    required: ["city", "date"],
  },
  async handler(args) {
    const city = normalizeCity(args.city);
    const date = asString(args.date);
    if (!city) return fail("get_weather_history", "city is required");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return fail("get_weather_history", "Invalid date format", "Use YYYY-MM-DD, e.g. 2026-01-01");
    }

    const year = date.slice(0, 4);
    const cacheFile = dataPath("weather-history", city, `${year}.json`);
    let payload = tryReadJson<{ cachedAt?: number; days?: Array<Record<string, unknown>> }>(cacheFile);

    if (!payload) {
      const alt = listDirs(dataPath("weather-history")).find(
        (dir) => dir.toLowerCase() === city || normalizeCity(dir) === city,
      );
      if (alt) {
        payload = tryReadJson<{ cachedAt?: number; days?: Array<Record<string, unknown>> }>(
          dataPath("weather-history", alt, `${year}.json`),
        );
      }
    }

    if (!payload) {
      const available = listDirs(dataPath("weather-history"));
      return fail(
        "get_weather_history",
        `No weather cache for city "${city}" in ${year}`,
        `Available cached cities: ${available.join(", ") || "none"}`,
      );
    }

    const day = payload.days?.find((item) => item.date === date);
    if (!day) {
      return fail("get_weather_history", `No weather record for ${city} on ${date}`);
    }

    return ok(
      "get_weather_history",
      { city, ...day },
      {
        source: "Open-Meteo local cache",
        sourceUrl: "https://open-meteo.com/",
        cachedAt: payload.cachedAt ? new Date(payload.cachedAt).toISOString() : null,
        cacheFile,
      },
    );
  },
};

const rateTool: ToolDef = {
  name: "get_central_bank_rate",
  description:
    "Get the latest central bank policy rate for a country from the BIS WS_CBPOL dataset, plus recent history and a rate rank.",
  inputSchema: {
    type: "object",
    properties: {
      country: { type: "string", description: "ISO code, slug or country name, e.g. US, united-states, Japan" },
    },
    required: ["country"],
  },
  async handler(args) {
    const data = tryReadJson<BisData>(dataPath("bis-rates-data.json"));
    if (!data) return fail("get_central_bank_rate", "BIS dataset not found", "Check TOOL_DATA_DIR");

    const key = asString(args.country).trim().toLowerCase();
    if (!key) return fail("get_central_bank_rate", "country is required");

    const found =
      data.countries.find(
        (item) =>
          item.code.toLowerCase() === key ||
          item.slug.toLowerCase() === key ||
          item.name.toLowerCase() === key,
      ) ?? data.countries.find((item) => item.name.toLowerCase().includes(key));

    if (!found) return fail("get_central_bank_rate", `Unknown country: ${asString(args.country)}`);

    const ranked = [...data.countries].sort((a, b) => b.latest.rate - a.latest.rate);
    const rank = ranked.findIndex((item) => item.code === found.code) + 1;

    return ok(
      "get_central_bank_rate",
      {
        code: found.code,
        name: found.name,
        slug: found.slug,
        latest: found.latest,
        change: found.change,
        rank,
        totalCountries: data.countries.length,
        recentHistory: found.history.slice(-12),
      },
      {
        source: data.meta.source ?? "BIS WS_CBPOL",
        sourceUrl: data.meta.url ?? "https://www.bis.org/statistics/cbpol.htm",
        extractedAt: data.meta.extracted ?? null,
      },
    );
  },
};

const taxTool: ToolDef = {
  name: "get_tax_brackets",
  description:
    "Get federal income tax brackets for a country. Input an ISO-2 code or country name. Federal tax only; local taxes are not included.",
  inputSchema: {
    type: "object",
    properties: {
      country: { type: "string", description: "ISO-2 code or country name, e.g. US, United States, 日本" },
      year: { type: "number", description: "Optional tax year filter" },
    },
    required: ["country"],
  },
  async handler(args) {
    const key = asString(args.country).trim().toLowerCase();
    if (!key) return fail("get_tax_brackets", "country is required");

    const dir = dataPath("tax-brackets");
    const files = listJsonFiles(dir).filter((file) => file !== "_index.json");
    let chosen: string | null = /^[a-z]{2}$/.test(key) ? `${key.toUpperCase()}.json` : null;

    if (!chosen || !fs.existsSync(path.join(dir, chosen))) {
      for (const file of files) {
        const doc = tryReadJson<TaxDoc>(path.join(dir, file));
        if (!doc) continue;
        const code = doc.country_code?.toLowerCase() ?? "";
        const name = doc.country?.toLowerCase() ?? "";
        if (code === key || name === key || name.includes(key)) {
          chosen = file;
          break;
        }
      }
    }

    if (!chosen || !fs.existsSync(path.join(dir, chosen))) {
      return fail(
        "get_tax_brackets",
        `No tax brackets for "${asString(args.country)}"`,
        `Available: ${files.map((file) => file.replace(/\.json$/, "")).join(", ")}`,
      );
    }

    const doc = tryReadJson<TaxDoc>(path.join(dir, chosen));
    if (!doc) return fail("get_tax_brackets", `Failed to parse ${chosen}`);

    const year = args.year === undefined ? undefined : asNumber(args.year);
    const warning =
      year !== undefined && doc.tax_year !== undefined && doc.tax_year !== year
        ? `Requested year ${year}, dataset year is ${doc.tax_year}`
        : undefined;

    return ok(
      "get_tax_brackets",
      {
        country: doc.country,
        countryCode: doc.country_code,
        currency: doc.currency,
        taxYear: doc.tax_year,
        filingStatus: doc.filing_status,
        brackets: doc.brackets ?? [],
        notes: doc.notes ?? "",
        ...(warning ? { warning } : {}),
      },
      { source: doc.source ?? "Local tax dataset", sourceUrl: doc.source ?? null, datasetFile: chosen },
    );
  },
};

const mortgageTool: ToolDef = {
  name: "get_mortgage_rate",
  description:
    "Get typical mortgage rates, loan terms and loan range for a country (44-country dataset, includes Chinese names).",
  inputSchema: {
    type: "object",
    properties: {
      country: { type: "string", description: "ISO-2 code, English name or Chinese name, e.g. US, 美国" },
    },
    required: ["country"],
  },
  async handler(args) {
    const data = tryReadJson<Array<Record<string, unknown>>>(srcDataPath("mortgage-countries.json"));
    if (!data) return fail("get_mortgage_rate", "Mortgage dataset not found", "Check TOOL_SRC_DATA_DIR");

    const key = asString(args.country).trim().toLowerCase();
    if (!key) return fail("get_mortgage_rate", "country is required");

    const found =
      data.find((item) => String(item.code ?? "").toLowerCase() === key) ??
      data.find((item) => String(item.name ?? "").toLowerCase() === key) ??
      data.find((item) => String(item.nameZh ?? "").toLowerCase() === key) ??
      data.find((item) => String(item.name ?? "").toLowerCase().includes(key));

    if (!found) return fail("get_mortgage_rate", `Unknown country: ${asString(args.country)}`);

    return ok("get_mortgage_rate", found, {
      source: "Tool site mortgage dataset (typical values)",
      sourceUrl: "https://www.toolrevo.com/mortgage-calculator",
      datasetFile: "mortgage-countries.json",
    });
  },
};

const WB_CODE_ALIAS: Record<string, string> = {
  us: "usa", cn: "chn", gb: "gbr", jp: "jpn", de: "deu", fr: "fra",
  in: "ind", br: "bra", ca: "can", au: "aus", kr: "kor", ru: "rus",
  it: "ita", es: "esp", nl: "nld", sg: "sgp", ch: "che", se: "swe",
  no: "nor", dk: "dnk", fi: "fin", ie: "irl", nz: "nzl", za: "zaf",
  mx: "mex", tr: "tur", id: "idn", my: "mys", th: "tha", vn: "vnm",
};

const gdpTool: ToolDef = {
  name: "get_gdp",
  description: "Get GDP per capita records for a country from the World Bank dataset. Optionally filter by year.",
  inputSchema: {
    type: "object",
    properties: {
      country: { type: "string", description: "ISO code or country name, e.g. US, Japan, 日本" },
      year: { type: "string", description: "Optional year, e.g. 2024" },
    },
    required: ["country"],
  },
  async handler(args) {
    const data = tryReadJson<Array<{ code: string; name: string; value: number; date: string }>>(
      dataPath("wb-gdp-per-capita.json"),
    );
    if (!data) return fail("get_gdp", "GDP dataset not found", "Check TOOL_DATA_DIR");

    const key = asString(args.country).trim().toLowerCase();
    if (!key) return fail("get_gdp", "country is required");

    const codeKey = WB_CODE_ALIAS[key] ?? key;
    const exact = data.filter(
      (item) => item.code.toLowerCase() === codeKey || item.name.toLowerCase() === key,
    );
    const matched = exact.length
      ? exact
      : data.filter((item) => item.name.toLowerCase().includes(key));
    if (matched.length === 0) return fail("get_gdp", `Unknown country: ${asString(args.country)}`);

    const year = asString(args.year).trim();
    const records = year ? matched.filter((item) => item.date === year) : matched;
    if (records.length === 0) {
      return fail("get_gdp", `No GDP record for ${asString(args.country)} in ${year}`);
    }

    const latest = [...matched].sort((a, b) => b.date.localeCompare(a.date))[0];
    return ok("get_gdp", { country: codeKey, year: year || null, records, latest }, {
      source: "World Bank GDP per capita",
      sourceUrl: "https://data.worldbank.org/indicator/NY.GDP.PCAP.CD",
    });
  },
};

const regionTool: ToolDef = {
  name: "get_region_desc",
  description:
    "Get a Chinese administrative region description by code. Requires an exported region-descriptions.json; returns export guidance when absent.",
  inputSchema: {
    type: "object",
    properties: {
      code: { type: "string", description: "Region code, e.g. 110101" },
    },
    required: ["code"],
  },
  async handler(args) {
    const code = asString(args.code).trim();
    if (!code) return fail("get_region_desc", "code is required");

    const doc =
      tryReadJson<Record<string, unknown>>(dataPath("region-descriptions.json")) ??
      tryReadJson<Record<string, unknown>>(srcDataPath("region-descriptions.json")) ??
      tryReadJson<Record<string, unknown>>(packageDataPath("region-descriptions.json"));

    if (!doc) {
      return fail(
        "get_region_desc",
        "Region descriptions have not been exported",
        "Export YZNCMS tool_town/tool_area/tool_city content into data/region-descriptions.json as { code: { name, content, source } }",
      );
    }

    const direct = doc[code];
    const byName = Object.entries(doc).find(([, value]) => {
      if (!value || typeof value !== "object") return false;
      return String((value as Record<string, unknown>).name ?? "") === code;
    })?.[1];
    const entry = direct ?? byName;

    if (!entry) return fail("get_region_desc", `No region description for code "${code}"`);

    return ok("get_region_desc", { code, ...(entry as Record<string, unknown>) }, {
      source: "YZNCMS region description export",
      sourceUrl: null,
      datasetFile: "region-descriptions.json",
    });
  },
};

const fxTool: ToolDef = {
  name: "fx_convert",
  description:
    "Convert an amount between currencies using a historical daily FX cache. Rates are USD-based. If date is omitted, the latest cached day is used.",
  inputSchema: {
    type: "object",
    properties: {
      amount: { type: "number", description: "Amount to convert" },
      from: { type: "string", description: "Source currency code, e.g. USD" },
      to: { type: "string", description: "Target currency code, e.g. CNY" },
      date: { type: "string", description: "Optional cache date in YYYY-MM-DD format" },
    },
    required: ["amount", "from", "to"],
  },
  async handler(args) {
    const amount = asNumber(args.amount, Number.NaN);
    if (!Number.isFinite(amount)) return fail("fx_convert", "amount must be a number");

    const from = asString(args.from).trim().toUpperCase();
    const to = asString(args.to).trim().toUpperCase();
    if (!from || !to) return fail("fx_convert", "from and to are required");

    const dir = dataPath("fx-cache");
    const date = asString(args.date).trim();
    const files = listJsonFiles(dir).filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file)).sort().reverse();
    const chosen = date ? `${date}.json` : files[0];
    if (!chosen) return fail("fx_convert", "No FX cache available", "Check TOOL_DATA_DIR/fx-cache");

    const payload = tryReadJson<{ timestamp?: number; rates?: Record<string, number> }>(path.join(dir, chosen));
    if (!payload?.rates) return fail("fx_convert", `Failed to read FX cache ${chosen}`);

    const fromRate = payload.rates[from];
    const toRate = payload.rates[to];
    if (!fromRate || !toRate) {
      return fail(
        "fx_convert",
        `Missing FX rate for ${from} or ${to}`,
        `Available codes include: ${Object.keys(payload.rates).slice(0, 20).join(", ")}...`,
      );
    }

    const usdAmount = amount / fromRate;
    const result = usdAmount * toRate;

    return ok(
      "fx_convert",
      {
        amount,
        from,
        to,
        result: Number(result.toFixed(6)),
        rate: Number((result / amount).toFixed(8)),
        inverseRate: Number((amount / result).toFixed(8)),
      },
      {
        source: "Local FX cache (USD-based)",
        sourceUrl: "https://open.er-api.com/",
        date: chosen.replace(/\.json$/, ""),
        timestamp: payload.timestamp ? new Date(payload.timestamp).toISOString() : null,
      },
    );
  },
};

const colTool: ToolDef = {
  name: "get_cost_of_living",
  description: "Get estimated monthly cost of living for a city, including rent, utilities, groceries and transport.",
  inputSchema: {
    type: "object",
    properties: {
      city: { type: "string", description: "City name or slug, e.g. London, london, 北京" },
    },
    required: ["city"],
  },
  async handler(args) {
    const data = tryReadJson<Array<Record<string, unknown>>>(srcDataPath("col-cities.json"));
    if (!data) return fail("get_cost_of_living", "Cost-of-living dataset not found", "Check TOOL_SRC_DATA_DIR");

    const key = asString(args.city).trim().toLowerCase();
    if (!key) return fail("get_cost_of_living", "city is required");

    const found =
      data.find((item) => String(item.name ?? "").toLowerCase() === key) ??
      data.find((item) => String(item.slug ?? "").toLowerCase() === key) ??
      data.find((item) => String(item.name ?? "").toLowerCase().includes(key));

    if (!found) return fail("get_cost_of_living", `Unknown city: ${asString(args.city)}`);

    return ok("get_cost_of_living", found, {
      source: "Tool site cost-of-living dataset",
      sourceUrl: "https://www.toolrevo.com/cost-of-living-calculator",
      datasetFile: "col-cities.json",
      note: found.estimated ? "This city record is an estimate." : null,
    });
  },
};

const listTool: ToolDef = {
  name: "list_datasets",
  description: "List all loaded datasets, record counts and resolved data directories. Useful for debugging and discovery.",
  inputSchema: {
    type: "object",
    properties: {},
  },
  async handler() {
    const bis = tryReadJson<BisData>(dataPath("bis-rates-data.json"));
    const gdp = tryReadJson<unknown[]>(dataPath("wb-gdp-per-capita.json"));
    const mortgage = tryReadJson<unknown[]>(srcDataPath("mortgage-countries.json"));
    const col = tryReadJson<unknown[]>(srcDataPath("col-cities.json"));
    const fxFiles = listJsonFiles(dataPath("fx-cache")).filter((file) => /^\d{4}-\d{2}-\d{2}\.json$/.test(file));
    const taxFiles = listJsonFiles(dataPath("tax-brackets")).filter((file) => file !== "_index.json");
    const weatherCities = listDirs(dataPath("weather-history"));
    const hasRegion = Boolean(
      fs.existsSync(dataPath("region-descriptions.json")) ||
      fs.existsSync(srcDataPath("region-descriptions.json")) ||
      fs.existsSync(packageDataPath("region-descriptions.json")),
    );

    const datasets = [
      { name: "bis-policy-rates", count: bis?.countries.length ?? 0, path: dataPath("bis-rates-data.json") },
      { name: "world-bank-gdp-per-capita", count: gdp?.length ?? 0, path: dataPath("wb-gdp-per-capita.json") },
      { name: "tax-brackets", count: taxFiles.length, path: dataPath("tax-brackets") },
      { name: "mortgage-countries", count: mortgage?.length ?? 0, path: srcDataPath("mortgage-countries.json") },
      { name: "cost-of-living-cities", count: col?.length ?? 0, path: srcDataPath("col-cities.json") },
      { name: "fx-cache-days", count: fxFiles.length, path: dataPath("fx-cache") },
      { name: "weather-history-cities", count: weatherCities.length, path: dataPath("weather-history") },
      { name: "region-descriptions", count: hasRegion ? 1 : 0, path: dataPath("region-descriptions.json") },
    ];

    return ok("list_datasets", { dataDirs: getDataDirs(), datasets }, {
      source: "Local dataset inventory",
    });
  },
};

export const TOOLS: ToolDef[] = [
  listTool,
  weatherTool,
  rateTool,
  taxTool,
  mortgageTool,
  gdpTool,
  regionTool,
  fxTool,
  colTool,
];

export function getTool(name: string): ToolDef | undefined {
  return TOOLS.find((tool) => tool.name === name);
}
