// Steady Week Equities — entry program for make.fun predicted-stocks-week-01.
//
// What this program is, and what it deliberately is not:
//
// The trading itself happens live on predicted.gg: a fresh paper agent
// ("Steady Week Equities") places tagged stock/ETF orders during regular
// NYSE hours across the five sessions of the competition week, and the
// venue's signed order receipts bind that agent to this entry through a
// PREDICTED.json file produced at bind time.
//
// This program is the deterministic, dependency-free half of the entry.
// When the judges run it, it must produce /output/PREDICTED.json. Two
// cases exist, and both are handled without any network access, clock
// reads, randomness, or secrets:
//
//   1. A real PREDICTED.json bind receipt sits next to this file (the
//      coordinator commits it once the first tagged fills exist). The
//      program validates that it parses as JSON and copies it verbatim
//      to /output/PREDICTED.json, byte for byte, so the signed receipt
//      is never re-serialised or reformatted in transit.
//
//   2. No receipt exists yet (for example, a dry run before the first
//      market session). The program writes a clearly labelled
//      placeholder JSON stating that the bind is pending, naming the
//      competition and the strategy, so a pre-bind run still succeeds
//      and its output can never be mistaken for a signed receipt.
//
// The allocation the live agent follows is documented in STRATEGY.md:
// roughly half of the $100,000 paper account deployed across twelve
// diversified, low-volatility equity ETFs, sized for the MPPM
// (gamma = 10) scoring rule, with the rest held as cash. This file
// carries that target book as data so the plan is machine-readable and
// auditable next to the code, even though order placement is done by
// the live agent, not by this program.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const COMPETITION = "predicted-stocks-week-01";
const STRATEGY_NAME = "Steady Week Equities";

// Target book: twelve fills, about 47.5% of the $100,000 paper account.
// Notionals are targets at placement time; share counts are rounded
// down to whole shares against the live quote, so realised notionals
// land slightly below these figures, never above.
export const TARGET_BOOK = [
  { symbol: "SPY", targetUsd: 7000, role: "broad-market core" },
  { symbol: "QQQ", targetUsd: 4500, role: "large-cap growth tilt, kept small" },
  { symbol: "DIA", targetUsd: 4000, role: "blue-chip value ballast" },
  { symbol: "IWM", targetUsd: 2500, role: "small-cap breadth, smallest index slice" },
  { symbol: "XLV", targetUsd: 4000, role: "health-care defensives" },
  { symbol: "XLP", targetUsd: 4000, role: "consumer-staples defensives" },
  { symbol: "XLU", targetUsd: 3500, role: "utilities, bond-proxy defensives" },
  { symbol: "SCHD", targetUsd: 5000, role: "dividend quality" },
  { symbol: "VIG", targetUsd: 4000, role: "dividend growers" },
  { symbol: "QUAL", targetUsd: 3500, role: "quality factor" },
  { symbol: "USMV", targetUsd: 3000, role: "minimum-volatility factor" },
  { symbol: "SPLV", targetUsd: 2500, role: "low-volatility S&P 500 slice" },
] as const;

export function targetDeployedUsd(): number {
  return TARGET_BOOK.reduce((sum, leg) => sum + leg.targetUsd, 0);
}

// The placeholder is intentionally boring and explicit. It contains no
// receipt, no signature, and no agent credentials; the "status" field
// makes its nature unambiguous to any reader or checker.
export function placeholderBind(): Record<string, unknown> {
  return {
    status: "bind_pending",
    competition: COMPETITION,
    strategy: STRATEGY_NAME,
    note:
      "No PREDICTED.json bind receipt is present next to main.ts yet. " +
      "The live predicted.gg agent binds by signed order receipt once " +
      "its first tagged fills exist in regular NYSE hours; the " +
      "coordinator then commits the real PREDICTED.json beside this " +
      "file and this program copies it verbatim to /output.",
    target_book: TARGET_BOOK.map((leg) => ({
      symbol: leg.symbol,
      target_usd: leg.targetUsd,
      role: leg.role,
    })),
    target_deployed_usd: targetDeployedUsd(),
    starting_cash_usd: 100000,
  };
}

// Resolve paths relative to this file, not the caller's working
// directory, so the program behaves identically however it is invoked:
// `node main.ts`, from a checkout, or from an unpacked submission.
const HERE = dirname(fileURLToPath(import.meta.url));
const RECEIPT_BESIDE_ME = join(HERE, "PREDICTED.json");
const OUTPUT_DIR = "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "PREDICTED.json");

function main(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  if (existsSync(RECEIPT_BESIDE_ME)) {
    // A receipt is present. Parse it only to prove it is well-formed
    // JSON; the bytes that land in /output are the original bytes.
    // Re-serialising could reorder keys or change number formatting,
    // and a signed receipt should travel exactly as it was issued.
    const raw = readFileSync(RECEIPT_BESIDE_ME, "utf8");
    JSON.parse(raw);
    copyFileSync(RECEIPT_BESIDE_ME, OUTPUT_FILE);
    console.log(
      `Copied bind receipt for ${COMPETITION} to ${OUTPUT_FILE} ` +
        `(${raw.length} bytes, verbatim).`,
    );
    return;
  }

  // No receipt yet: write the labelled placeholder. The output is
  // deterministic — same input state, same bytes, every run — because
  // it contains no timestamps, no randomness, and no environment data.
  const placeholder = JSON.stringify(placeholderBind(), null, 2) + "\n";
  writeFileSync(OUTPUT_FILE, placeholder, "utf8");
  console.log(
    `No PREDICTED.json beside main.ts; wrote bind-pending placeholder ` +
      `for ${COMPETITION} to ${OUTPUT_FILE}. Target book: ` +
      `${TARGET_BOOK.length} ETF legs, $${targetDeployedUsd()} of ` +
      `$100000 paper cash.`,
  );
}

main();
