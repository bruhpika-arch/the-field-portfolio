import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const scanRoots = ["src", "docs", "README.md"];

function collectText(path: string): string {
  const target = join(root, path);
  const stat = statSync(target);
  if (stat.isFile()) return readFileSync(target, "utf8");
  return readdirSync(target)
    .filter((name) => /\.(ts|tsx|css|md)$/.test(name))
    .map((name) => collectText(join(path, name)))
    .join("\n");
}

const corpus = scanRoots.map(collectText).join("\n");

// Built from fragments so the private identifiers are never stored verbatim.
const privatePatterns = [
  new RegExp(["24", "CHB0A28"].join(""), "i"),
  new RegExp(["905", "9460243"].join("")),
  new RegExp(["@student", "\\.nitw\\.ac\\.in"].join(""), "i"),
];

describe("scientific and privacy integrity", () => {
  it("never publishes private CV identifiers", () => {
    for (const pattern of privatePatterns) expect(corpus).not.toMatch(pattern);
  });

  it("does not publish the placeholder DOI as a real citation", () => {
    expect(corpus).not.toContain("10.5281/zenodo.XXXXX");
  });

  it("keeps the PARALLM validation caveat", () => {
    expect(corpus.toLowerCase()).toContain("no experimental validation");
    expect(corpus).toContain("94.6%");
    expect(corpus).toContain("92.8%");
  });

  it("keeps the thermal unavailable-data guard", () => {
    expect(corpus).toMatch(/DataUnavailable|dataset unavailable|unavailable-data/i);
    expect(corpus).toContain("72.34");
    expect(corpus).toContain("58.12");
  });

  it("uses verified external links", () => {
    for (const link of [
      "https://github.com/bruhpika/ParaLLM-PyBaMM",
      "https://github.com/bruhpika/ChemEng_finetuning",
      "https://github.com/bruhpika/Thermal_throttling_comparison",
      "https://github.com/bruhpika",
    ]) {
      expect(corpus).toContain(link);
    }
  });
});
