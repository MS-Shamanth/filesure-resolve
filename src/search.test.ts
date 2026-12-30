import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { audit } from "../filesure-audit.mjs";
import { parse, search, type Filters } from "./search";
const db = parse(readFileSync("companies.csv", "utf8"));
const ids = (q: string, f?: Filters) =>
  search(db, q, f).hits.map((h) => h.row.company_number);
const first = "U16488TG1997PTC100685",
  second = "U98736TG2000PTC157129";
describe("directory", () => {
  it("passes the original audit", () => {
    const report = audit(
      db.map((x) => x.row),
      ids,
    );
    console.table(report.summary);
    expect(report.failures.slice(0, 5)).toEqual([]);
  });
  it("keeps distinct records", () => {
    expect(
      ids("Manthna Logistcs Pvt Ltd", { state: "Telangana", status: "Active" }),
    ).toEqual([first, second]);
    expect(ids("Indrayani Healthcare Private Limited").slice(0, 4)).toEqual([
      "U76948MH1992PTC107398",
      "U85430KL1987PTC142059",
      "U24017WB2005PTC127948",
      "U28050GJ2000PTC178227",
    ]);
  });
  it("distinguishes agreement from uncertain or conflicting input", () => {
    const name = "Harbourly Trading Pvt Ltd ";
    expect(search(db, name + second).message).toContain("former name match");
    expect(ids(name + first)).toEqual([first, second]);
    expect(search(db, "Harbourly " + first).message).toContain(
      "could not be confirmed",
    );
    expect(search(db, first + " " + name, { state: "Delhi" }).total).toBe(2);
    expect(search(db, name + first.slice(0, -1) + "6").hits[0].reason).toBe(
      "Possible number",
    );
  });
  it("handles fresh inputs", () => {
    expect(ids("Quillno Agro India Pvt Ltd")).toEqual([
      "U63545DL2023PTC158499",
      "U91543WB1991PTC100411",
    ]);
    expect(ids("Quillno Agro India Pvt Ltd", { state: "West Bengal" })).toEqual(
      ["U91543WB1991PTC100411"],
    );
    expect(ids("Quillon Aerospace Pvt Ltd")).toEqual([]);
    expect(ids("...")).toEqual([]);
    expect(ids("157129")).toEqual([second]);
    expect(ids("U16488TG1997PTC10068")).toContain(first);
    expect(() => parse("name,company_number")).toThrow();
  });
});
it("separates pasted numbers and avoids accidental confirmation", () => {
  expect(search(db, first + " " + second).hits).toHaveLength(0);
  expect(search(db, "CIN: " + first).warning).toBe(false);
  expect(
    search(db, "Harbourly Trading Pvt Ltd CIN: " + first).conflict,
  ).toEqual({
    name: "Harbourly Trading Pvt Ltd",
    number: first,
    other: second,
    count: 1,
  });
  expect(search(db, "Manthan Logistics Pvt Ldt " + first).message).toContain(
    "could not be confirmed",
  );
  expect(ids("Manthan Logistix")).toContain(first);
  expect(ids("Logistix")).toEqual([]);
});
