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
export type Filters = Partial<Pick<Company, "state" | "status">> & {
  saved?: ReadonlySet<string>;
};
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
// Once a distinctive word agrees exactly, allow a second edit in one long word.
// A single generic term such as "private" must never unlock the wider search.
function withinTwo(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next.push(
        Math.min(
          prev[j] + 1,
          next[j - 1] + 1,
          prev[j - 1] + Number(a[i - 1] !== b[j - 1]),
        ),
      );
    }
    if (Math.min(...next) > 2) return false;
    prev = next;
  }
  return prev[b.length] <= 2;
}
function match(q: ReturnType<typeof key>, field: ReturnType<typeof key>) {
  if (q.full === field.full) return { score: 0, typo: false };
  const remaining = [...field.words];
  const anchored = q.words.some(
    (w) =>
      w.length >= 4 &&
      !["india", "private", "limited"].includes(w) &&
      remaining.includes(w),
  );
  let relaxed = false;
  let typo = false,
    prefixes = 0;
  for (const word of q.words) {
    let i = remaining.indexOf(word);
    if (i === -1) {
      i = remaining.findIndex((w) => w.startsWith(word));
      if (i !== -1) prefixes++;
      else {
        i = remaining.findIndex(
          (w) =>
            (word.length >= 4 && w.length >= 4 && near(word, w)) ||
            (anchored && w === "limited" && ["ldt", "tld"].includes(word)) ||
            (anchored && w === "private" && ["ptv", "vpt"].includes(word)),
        );
        if (i === -1 && anchored && !relaxed && word.length >= 6) {
          i = remaining.findIndex((w) => w.length >= 8 && withinTwo(word, w));
          relaxed = i !== -1;
        }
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
      (relaxed ? 80 : typo ? 60 : 10) +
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
  numberMatch?: boolean;
  former?: boolean;
  typo?: boolean;
};
// Join only the structural groups of a CIN. Joining arbitrary tokens can
// consume a word from the company name or silently merge two identifiers.
export function parseQuery(input: string) {
  const clean = normalize(input)
    .replace(
      /\b([ul]) ?(\d{5}) ?([a-z]{2}) ?(\d{4}) ?([a-z]{3}) ?(\d{6})\b/g,
      "$1$2$3$4$5$6",
    )
    .replace(/\b(?:cin|company number)\s+(?=[a-z0-9]*\d)/g, "")
    .trim();
  const tokens = clean
    .split(" ")
    .filter((t) => t.length >= 20 && t.length <= 22 && /\d/.test(t));
  const token = tokens[0];
  const number = (
    token || (/\d/.test(clean) ? clean.replaceAll(" ", "") : "")
  ).toUpperCase();
  const name = token ? clean.replace(token, "").trim() : number ? "" : clean;
  return { name, number, multiple: tokens.length > 1 };
}

export function search(index: Index, input: string, filters: Filters = {}) {
  const hits: Hit[] = [];
  let conflict: {
    number: string;
    name: string;
    other: string;
    count: number;
  } | null = null;
  let message = "",
    warning = false;
  const raw = input.trim();
  const done = () => {
    hits.sort(
      (a, b) =>
        a.score - b.score ||
        a.row.company_number.localeCompare(b.row.company_number),
    );
    // Establish conflicts against the entire directory, even in Saved.
    const scoped = filters.saved
      ? hits.filter((h) => filters.saved!.has(h.row.company_number))
      : hits;
    const unique = scoped.length === 1 ? scoped[0].row : null;
    const visible = scoped.filter(
      ({ row }) =>
        (!filters.state || row.state === filters.state) &&
        (!filters.status || row.status === filters.status),
    );
    return {
      hits: visible,
      total: scoped.length,
      outsideSaved: hits.length - scoped.length,
      message,
      warning,
      unique,
      conflict,
    };
  };
  if (input.length > limit) return done();
  if (!raw) {
    for (const { row } of index) hits.push({ row, score: 0, reason: "" });
    return done();
  }
  const { name, number, multiple } = parseQuery(raw);
  if (!name && !number) return done();
  if (multiple) {
    warning = true;
    message = "Enter one company number at a time.";
    return done();
  }
  if (number) {
    const exact = index.find((item) => item.row.company_number === number);
    if (exact) {
      hits.push({
        row: exact.row,
        score: 0,
        reason: "Number match",
        numberMatch: true,
      });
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
          if (hits.length > 1) {
            const other = hits[1];
            conflict = {
              number,
              name: other.former ? other.row.old_name : other.row.name,
              other: other.row.company_number,
              count: hits.length - 1,
            };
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
          hits.push({
            row,
            score: 0,
            reason: "Possible number",
            numberMatch: true,
          });
        else if (number.length < 20 && id.includes(number))
          hits.push({
            row,
            score: 1,
            reason: "Partial number",
            numberMatch: true,
          });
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
  const q = key(name);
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
