import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parse, search } from "./search";

const directory = parse(readFileSync("companies.csv", "utf8"));
// Independent reference for this English-language CSV. Punctuation separates words.
const canonical = (s: string) =>
  s
    .toUpperCase()
    .match(/[A-Z]+/g)
    ?.map((word) =>
      word === "PVT" ? "PRIVATE" : word === "LTD" ? "LIMITED" : word,
    )
    .join(" ") ?? "";
const core = (s: string) =>
  s
    .split(" ")
    .filter((word) => !["INDIA", "LIMITED", "PRIVATE"].includes(word))
    .join(" ");
const byName = new Map<string, Set<string>>();
for (const { row } of directory) {
  for (const s of [row.name, row.old_name].filter(Boolean)) {
    const key = canonical(s);
    if (!byName.has(key)) byName.set(key, new Set());
    byName.get(key)!.add(row.company_number);
  }
}

it("compares two name policies on the same set of confusable invoices", () => {
  let agreements = 0,
    disagreements = 0,
    ignoredWrong = 0,
    ignoredMissed = 0,
    fullWrong = 0,
    fullMissed = 0,
    unresolved = 0;
  for (const { row } of directory) {
    const id = row.company_number;
    const names = [row.name, row.old_name].filter(Boolean).map(canonical);
    const prefix = (s: string) => s.split(" ").slice(0, 2).join(" ");
    for (const [name, owners] of byName) {
      if (!names.some((n) => prefix(n) === prefix(name))) continue;
      const stripped = names.some((n) => core(n) === core(name));
      const expected = owners.has(id);
      const result = search(directory, name + " " + id);
      const accepted =
        !result.warning &&
        result.hits.length === 1 &&
        result.hits[0].row.company_number === id &&
        !!result.message;

      if (expected) {
        agreements++;
        if (!stripped) ignoredMissed++;
        if (!accepted) fullMissed++;
      } else {
        disagreements++;
        if (stripped) ignoredWrong++;
        if (accepted) fullWrong++;
        if (
          !result.conflict ||
          !result.hits.some((h) => owners.has(h.row.company_number))
        )
          unresolved++;
      }
    }
  }
  console.log({ agreements, disagreements, unresolved });
  console.table({
    "Strip qualifiers": {
      falseAgreement: ignoredWrong,
      missedAgreement: ignoredMissed,
    },
    "Directory search": {
      falseAgreement: fullWrong,
      missedAgreement: fullMissed,
    },
  });
  expect(ignoredWrong).toBeGreaterThan(0);
  expect(disagreements).toBeGreaterThan(0);
  expect(agreements).toBeGreaterThanOrEqual(directory.length);
  expect({ fullWrong, fullMissed, unresolved }).toEqual({
    fullWrong: 0,
    fullMissed: 0,
    unresolved: 0,
  });
});
