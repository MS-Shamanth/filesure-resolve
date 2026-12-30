import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parse, search, type Company } from "./search";

const db = parse(readFileSync("companies.csv", "utf8"));
// Exercise fields and positions not mutated by the supplied audit.
const probes: Record<string, (row: Company) => string> = {
  "CIN on invoice": (r) => r.name + " (CIN: " + r.company_number + ")",
  "Transposed abbreviation": (r) => r.name.replace(/Limited$/, "Ldt"),
  "Two omissions in long sector": (r) =>
    r.name.replace(
      /^(\w+ )([a-z])([a-z])([a-z])([a-z])([a-z]{4,})/i,
      "$1$2$4$6",
    ),
  "Wrong industry": (r) => r.name.split(" ")[0] + " Aerospace Private Limited",
};
it("checks extra cases against the source records", () => {
  const report: Record<string, { passed: number; total: number }> = {};
  for (const [label, make] of Object.entries(probes)) {
    const stats = (report[label] = { passed: 0, total: 0 });
    for (const { row } of db) {
      const q = make(row);
      if (q === row.name) continue;
      stats.total++;
      const result = search(db, q);
      if (
        label === "Wrong industry"
          ? result.hits.length === 0
          : label === "CIN on invoice"
            ? !result.warning &&
              result.hits.length === 1 &&
              result.hits[0].row === row
            : result.hits.slice(0, 5).some((h) => h.row === row)
      )
        stats.passed++;
    }
  }
  console.table(report);
  for (const [label, s] of Object.entries(report))
    expect(s.passed, label).toBe(s.total);
}, 15000);
import { resultsPage } from "./results";
it("shows every same-profile pair in comparison without losing other results", () => {
  const seen = new Set();
  for (const { row } of db) {
    const twins = db.filter(
      (t) =>
        t.row.name === row.name &&
        t.row.state === row.state &&
        t.row.status === row.status,
    );
    if (twins.length !== 2) continue;
    const { hits } = search(db, row.name, {
      state: row.state,
      status: row.status,
    });
    const { pair, group, rows } = resultsPage(hits, "Relevance", 0, true);
    expect(pair, row.name).toBe(true);
    expect(group.map((h) => h.row)).toContain(row);
    expect(group.length + rows.length).toBe(hits.length);
    seen.add(row.company_number);
  }
  expect(seen.size).toBe(16);
});
