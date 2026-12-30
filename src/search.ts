import Papa from "papaparse";

export interface Company {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: string;
  paid_up_capital_inr: string;
}
export type Filters = Partial<Pick<Company, "state" | "status">>;
export const limit = 160;
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\bpvt\b/g, "private")
    .replace(/\bltd\b/g, "limited");
}
function key(name: string) {
  const full = normalize(name);
  return { full, words: full.split(" ") };
}
export function parse(csv: string) {
  const result = Papa.parse<Company>(csv, {
    header: true,
    skipEmptyLines: "greedy",
  });
  const ids = new Set<string>();
  if (result.errors.length || result.data.length !== 600)
    throw Error("Incomplete directory");
  return result.data.map((row) => {
    const id = row.company_number;
    if (
      !row.name ||
      !row.state ||
      !row.status ||
      typeof row.old_name !== "string" ||
      !/^[A-Z0-9]{21}$/.test(id) ||
      ids.has(id) ||
      !/^\d+$/.test(row.paid_up_capital_inr) ||
      !Number.isFinite(Date.parse(row.incorporated))
    )
      throw Error("Invalid record");
    ids.add(id);
    return {
      row,
      current: key(row.name),
      former: row.old_name ? key(row.old_name) : null,
    };
  });
}
type Index = ReturnType<typeof parse>;

// Compare the tails after the first mismatch, allowing one adjacent swap.
function near(a: string, b: string): boolean {
  if (a.length > b.length) return near(b, a);
  if (b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}
function match(q: ReturnType<typeof key>, field: ReturnType<typeof key>) {
  if (q.full === field.full) return { score: 0, typo: false };
  const remaining = [...field.words];
  let typo = false,
    prefixes = 0;
  for (const word of q.words) {
    let i = remaining.indexOf(word);
    if (i === -1) {
      i = remaining.findIndex((w) => w.startsWith(word));
      if (i !== -1) prefixes++;
      else {
        i = remaining.findIndex(
          (w) => word.length >= 4 && w.length >= 4 && near(word, w),
        );
        if (i === -1) {
          if (
            q.full.length >= 4 &&
            field.full.replaceAll(" ", "").includes(q.full.replaceAll(" ", ""))
          )
            return { score: 45, typo: false };
          return;
        }
        typo = true;
      }
    }
    remaining.splice(i, 1);
  }
  return {
    score:
      (typo ? 60 : 10) +
      remaining.length * 4 +
      prefixes * 2 +
      (field.full.startsWith(q.full) ? 0 : 1),
    typo,
  };
}
export type Hit = {
  row: Company;
  score: number;
  reason: string;
  former?: boolean;
  typo?: boolean;
};
export function search(index: Index, input: string, filters: Filters = {}) {
  const hits: Hit[] = [];
  let message = "",
    warning = false;
  const raw = input.trim();
  const done = () => {
    hits.sort(
      (a, b) =>
        a.score - b.score ||
        a.row.company_number.localeCompare(b.row.company_number),
    );
    const visible = hits.filter(
      ({ row }) =>
        (!filters.state || row.state === filters.state) &&
        (!filters.status || row.status === filters.status),
    );
    return { hits: visible, total: hits.length, message, warning };
  };
  if (input.length > limit) return done();
  if (!raw) {
    for (const { row } of index) hits.push({ row, score: 0, reason: "" });
    return done();
  }
  const clean = normalize(raw);
  if (!clean) return done();
  const numberToken = clean
    .split(" ")
    .find((t) => t.length >= 20 && t.length <= 22 && /\d/.test(t));
  const number = (
    numberToken || (/\d/.test(clean) ? clean.replaceAll(" ", "") : "")
  ).toUpperCase();
  const name = numberToken ? clean.replace(numberToken, "").trim() : "";
  if (number) {
    const exact = index.find((item) => item.row.company_number === number);
    if (exact) {
      hits.push({ row: exact.row, score: 0, reason: "Number match" });
      if (name) {
        if (exact.current.full === name || exact.former?.full === name) {
          const former = exact.current.full !== name;
          hits[0].former = former;
          message = former
            ? "Company number and former name match."
            : "Company number and registered name match.";
        } else {
          warning = true;
          for (const { row, current, former } of index) {
            const old = former?.full === name;
            if (current.full === name || old)
              hits.push({
                row,
                score: 1,
                reason: old ? "Former name match" : "Registered name match",
                former: old,
              });
          }
          message =
            hits.length > 1
              ? "The name and number point to different records."
              : "Number found. The name could not be confirmed.";
        }
      }
    } else {
      for (const { row, current, former } of index) {
        const id = row.company_number;
        if (number.length >= 20 && near(number, id))
          hits.push({ row, score: 0, reason: "Possible number" });
        else if (number.length < 20 && id.includes(number))
          hits.push({ row, score: 1, reason: "Partial number" });
        else if (name && (current.full === name || former?.full === name))
          hits.push({
            row,
            score: 2,
            reason:
              current.full === name
                ? "Registered name match"
                : "Former name match",
            former: former?.full === name,
          });
      }
      if (number.length >= 20) {
        message = "No exact number match. Check the letters and digits.";
        warning = true;
      }
    }
    return done();
  }
  const q = key(clean);
  for (const { row, current, former } of index) {
    const a = match(q, current),
      b = former && match(q, former);
    const old = !!b && (!a || b.score < a.score);
    const best = old ? b : a;
    if (!best) continue;
    const reason = old
      ? best.typo
        ? "Similar former name"
        : "Former name match"
      : best.typo
        ? "Possible spelling correction"
        : best.score === 0
          ? "Exact name"
          : "Name match";
    hits.push({
      row,
      reason,
      former: old,
      typo: best.typo,
      score: best.score + Number(old) * 0.5,
    });
  }
  return done();
}
