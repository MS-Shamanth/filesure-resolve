import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parse, search } from "./search";

const db = parse(readFileSync("companies.csv", "utf8"));
function format(id: string, separator = " ") {
  return [
    id.slice(0, 6),
    id.slice(6, 8),
    id.slice(8, 12),
    id.slice(12, 15),
    id.slice(15),
  ].join(separator);
}

// Derive expected identities from source rows, independently of the matching rules.
it("preserves identity and uncertainty on formatted invoice pastes", () => {
  const report: Record<string, { passed: number; total: number }> = {};
  const errors: string[] = [];
  function check(
    label: string,
    query: string,
    accept: (result: ReturnType<typeof search>) => boolean,
  ) {
    const stats = (report[label] ??= { passed: 0, total: 0 });
    stats.total++;
    const result = search(db, query);
    if (accept(result)) stats.passed++;
    else if (errors.length < 3)
      errors.push(
        [label, query, result.message, result.hits[0]?.row.company_number].join(
          " | ",
        ),
      );
  }
  for (const [i, { row }] of db.entries()) {
    const id = row.company_number;
    const cin = format(id);
    const name = row.name;
    const other = db[(i + 1) % db.length].row;
    const different =
      other.name.split(" ")[0] !== name.split(" ")[0] &&
      other.old_name.split(" ")[0] !== name.split(" ")[0];
    check(
      "Current name + spaced CIN",
      name + " (CIN: " + cin + ")",
      (r) =>
        !r.warning &&
        r.message.includes("registered name match") &&
        r.hits.length === 1 &&
        r.hits[0].row === row,
    );
    if (row.old_name)
      check(
        "Hyphenated CIN + former name",
        "CIN: " + format(id, "-") + " / " + row.old_name,
        (r) =>
          !r.warning &&
          r.message.includes("former name match") &&
          r.hits.length === 1 &&
          r.hits[0].row === row,
      );
    if (different)
      check(
        "Mismatched identities",
        name + " CIN: " + format(other.company_number),
        (r) =>
          r.warning &&
          r.conflict?.number === other.company_number &&
          r.hits[0]?.row === other &&
          r.hits.some((h) => h.row === row),
      );
    check(
      "Incomplete name",
      name.split(" ")[0] + " CIN: " + cin,
      (r) =>
        r.warning &&
        !r.conflict &&
        r.message.includes("could not be confirmed") &&
        r.hits.length === 1 &&
        r.hits[0].row === row,
    );
    const changed = id.slice(0, -1) + ((Number(id.at(-1)) + 1) % 10);
    if (!db.some((x) => x.row.company_number === changed))
      check(
        "One wrong digit",
        name + " CIN: " + format(changed),
        (r) =>
          r.warning &&
          !r.conflict &&
          r.hits[0]?.row === row &&
          r.hits[0].reason === "Possible number",
      );
    check(
      "Two numbers",
      cin + " / " + other.company_number,
      (r) =>
        r.warning &&
        r.message.includes("one company number") &&
        r.hits.length === 0,
    );
  }
  console.table(report);
  expect(errors).toEqual([]);
}, 15000);
