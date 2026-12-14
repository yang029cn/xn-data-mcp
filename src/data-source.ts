import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jsonCache = new Map<string, unknown>();

export interface DataDirs {
  data: string;
  src: string;
}

function candidateDirs(): DataDirs[] {
  const dirs: DataDirs[] = [];

  const envData = process.env.TOOL_DATA_DIR?.trim();
  const envSrc = process.env.TOOL_SRC_DATA_DIR?.trim();
  if (envData || envSrc) {
    dirs.push({
      data: envData ? path.resolve(envData) : path.resolve(envSrc as string, "..", "data"),
      src: envSrc ? path.resolve(envSrc) : path.resolve(envData as string, "..", "src", "data"),
    });
  }

  const cwd = process.cwd();
  dirs.push({
    data: path.resolve(cwd, "..", "tool", "data"),
    src: path.resolve(cwd, "..", "tool", "src", "data"),
  });
  dirs.push({
    data: path.resolve(cwd, "tool", "data"),
    src: path.resolve(cwd, "tool", "src", "data"),
  });

  let walker = __dirname;
  for (let i = 0; i < 5; i += 1) {
    walker = path.resolve(walker, "..");
    dirs.push({
      data: path.resolve(walker, "tool", "data"),
      src: path.resolve(walker, "tool", "src", "data"),
    });
  }

  // 发布到 npm 后的包内快照（dist -> package root）
  const packageRoot = path.resolve(__dirname, "..");
  dirs.push({
    data: path.resolve(packageRoot, "data"),
    src: path.resolve(packageRoot, "data"),
  });

  return dirs;
}

let resolved: DataDirs | null = null;

export function getDataDirs(): DataDirs {
  if (resolved) return resolved;
  const candidates = candidateDirs();
  for (const candidate of candidates) {
    const hasBis = fs.existsSync(path.join(candidate.data, "bis-rates-data.json"));
    const hasMortgage = fs.existsSync(path.join(candidate.src, "mortgage-countries.json"));
    const hasGdp = fs.existsSync(path.join(candidate.data, "wb-gdp-per-capita.json"));
    if (hasBis || hasMortgage || hasGdp) {
      resolved = candidate;
      return candidate;
    }
  }
  resolved = candidates[0] ?? { data: path.resolve("data"), src: path.resolve("src/data") };
  return resolved;
}

export function dataPath(...parts: string[]): string {
  return path.join(getDataDirs().data, ...parts);
}

export function packageDataPath(...parts: string[]): string {
  return path.resolve(__dirname, "..", "data", ...parts);
}

export function srcDataPath(...parts: string[]): string {
  const candidate = path.join(getDataDirs().src, ...parts);
  if (fs.existsSync(candidate)) return candidate;

  // 包内快照把 src/data 与 data 合并到同一目录，发布后可以直接命中。
  const fallback = path.join(getDataDirs().data, ...parts);
  if (fs.existsSync(fallback)) return fallback;
  return candidate;
}

export function readJson<T = unknown>(file: string): T {
  const key = path.resolve(file);
  const cached = jsonCache.get(key);
  if (cached !== undefined) return cached as T;
  const raw = fs.readFileSync(key, "utf8");
  const value = JSON.parse(raw) as T;
  jsonCache.set(key, value);
  return value;
}

export function tryReadJson<T = unknown>(file: string): T | null {
  try {
    return readJson<T>(file);
  } catch {
    return null;
  }
}

export function listJsonFiles(dir: string): string[] {
  try {
    return fs.readdirSync(dir).filter((name) => name.endsWith(".json"));
  } catch {
    return [];
  }
}

export function listDirs(dir: string): string[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

export function clearCache(): void {
  jsonCache.clear();
  resolved = null;
}
