import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const FREE_DAILY_LIMIT = 100;

const stateDir = path.join(os.homedir(), ".xn-data-mcp");
const usageFile = path.join(stateDir, "usage.json");

interface UsageState {
  date: string;
  count: number;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadUsage(): UsageState {
  try {
    const raw = fs.readFileSync(usageFile, "utf8");
    const parsed = JSON.parse(raw) as Partial<UsageState>;
    if (parsed.date === today() && typeof parsed.count === "number") {
      return { date: parsed.date, count: parsed.count };
    }
  } catch {
    // 首次运行或文件损坏，重置即可。
  }
  return { date: today(), count: 0 };
}

function saveUsage(state: UsageState): void {
  try {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(usageFile, JSON.stringify(state), "utf8");
  } catch {
    // 额度统计失败不应阻断工具调用。
  }
}

export function isPro(): boolean {
  return Boolean(process.env.XN_LICENSE_KEY?.trim());
}

export interface QuotaCheck {
  allowed: boolean;
  tier: "free" | "pro";
  remaining: number | null;
}

export function checkQuota(): QuotaCheck {
  if (isPro()) return { allowed: true, tier: "pro", remaining: null };

  const state = loadUsage();
  if (state.count >= FREE_DAILY_LIMIT) {
    return { allowed: false, tier: "free", remaining: 0 };
  }

  state.count += 1;
  saveUsage(state);
  return { allowed: true, tier: "free", remaining: FREE_DAILY_LIMIT - state.count };
}
