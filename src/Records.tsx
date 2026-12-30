import { useState, type ReactNode } from "react";
import {
  Zap,
  HeartPulse,
  CodeXml,
  Wheat,
  Leaf,
  Factory,
  Building2,
  Truck,
  Package,
  FlaskConical,
  Shirt,
  ChartNoAxesCombined,
  Copy,
  Check,
  ChevronRight,
  Bookmark,
  Columns2,
} from "lucide-react";
import { parseQuery, type Company, type Hit } from "./search";
const sectors: Record<string, [typeof Zap, string]> = {
  Electricals: [Zap, "blue"],
  Healthcare: [HeartPulse, "green"],
  Software: [CodeXml, "purple"],
  Foods: [Wheat, "orange"],
  Agro: [Leaf, "green"],
  Steels: [Factory, "slate"],
  Infra: [Building2, "blue"],
  Logistics: [Truck, "purple"],
  Packaging: [Package, "orange"],
  Chemicals: [FlaskConical, "purple"],
  Textiles: [Shirt, "pink"],
  Trading: [ChartNoAxesCombined, "blue"],
};
function Icon({ row }: { row: Company }) {
  const [Symbol, color] = sectors[row.name.split(" ")[1]] ?? [
    Building2,
    "blue",
  ];
  return (
    <span className={"icon " + color}>
      <Symbol size={21} />
    </span>
  );
}
export function highlight(value: string, query: string) {
  const words = query
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  if (!words.length) return value;
  return value
    .split(new RegExp("(" + words.join("|") + ")", "ig"))
    .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}
function Cin({ id, query = "" }: { id: string; query?: string }) {
  const [state, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      set("Copied");
    } catch {
      set("Select and copy manually");
    }
    setTimeout(() => set(""), 2200);
  }
  const exact = query.toUpperCase().includes(id);
  return (
    <span className="cin">
      <span>
        {highlight(id.slice(0, -6), exact ? id.slice(0, -6) : query)}
        <b>{highlight(id.slice(-6), exact ? id.slice(-6) : query)}</b>
      </span>
      <button
        title="Copy number"
        aria-label={"Copy number " + id}
        onClick={copy}
      >
        <Copy size={14} />
        {state && <span role="status">{state}</span>}
      </button>
    </span>
  );
}
// Only compare strings the search engine already classified as one edit apart.
export function NumberChange({ query, id }: { query: string; id: string }) {
  const entered = parseQuery(query).number;
  if (entered === id) return null;
  let start = 0;
  while (entered[start] === id[start]) start++;
  const sameSize = entered.length === id.length;
  const size = sameSize && entered[start + 1] !== id[start + 1] ? 2 : 1;
  const segment = (value: string, other: string) => {
    const end = start + (value.length < other.length ? 0 : size);
    return (
      <code>
        {value.slice(0, start)}
        <mark>{value.slice(start, end) || "–"}</mark>
        {value.slice(end)}
      </code>
    );
  };
  return (
    <div className="change">
      <span>Entered</span>
      {segment(entered, id)}
      <span>Possible</span>
      {segment(id, entered)}
    </div>
  );
}
function Status({ value }: { value: string }) {
  return <span className={"status " + value.split(" ")[0]}>{value}</span>;
}
const date = (row: Company) =>
  new Date(row.incorporated).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
const money = (row: Company) =>
  "₹" + Number(row.paid_up_capital_inr).toLocaleString("en-IN");
export function Facts({
  row,
  children,
}: {
  row: Company;
  children?: ReactNode;
}) {
  return (
    <dl>
      <dt>Incorporated</dt>
      <dd>{date(row)}</dd>
      <dt>Formerly</dt>
      <dd>{row.old_name || "No former name listed"}</dd>
      <dt>Paid-up capital</dt>
      <dd>{money(row)}</dd>
      <dt>Company number</dt>
      <dd>
        <Cin id={row.company_number} />
      </dd>
      {children}
    </dl>
  );
}
export function Details({
  row,
  saved,
  toggle,
}: {
  row: Company;
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <>
      <Icon row={row} />
      <h2>{row.name}</h2>
      <p>
        {row.state} &nbsp; <Status value={row.status} />
      </p>
      <Facts row={row} />
      <button className="primary" onClick={toggle}>
        {saved ? <Check /> : <Bookmark />}
        {saved ? "Remove from saved" : "Save company"}
      </button>
    </>
  );
}
type Props = { hits: Hit[]; open: (row: Company) => void; query: string };
export function Comparison({ hits, open, query }: Props) {
  const { name, state, status } = hits[0].row;
  const shared = hits.every(
    (h) => h.row.state === state && h.row.status === status,
  );
  const years = hits.map((h) => h.row.incorporated.slice(0, 4));
  return (
    <section className="comparison">
      <strong>
        <Columns2 size={18} />
        Compare two companies with the same name
      </strong>
      <h3>{highlight(name, query)}</h3>
      {shared && (
        <p>
          {state} &nbsp; <Status value={status} />
        </p>
      )}
      <div className="pair">
        {hits.map(({ row, reason }, i) => (
          <article key={row.company_number}>
            <button className="year" onClick={() => open(row)}>
              {years[0] === years[1]
                ? row.company_number.slice(-6)
                : years[i] + " company"}
              <ChevronRight size={17} />
            </button>
            {!shared && (
              <p>
                {row.state} &nbsp;
                <Status value={row.status} />
              </p>
            )}
            <small>{reason}</small>
            <Facts row={row} />
          </article>
        ))}
      </div>
    </section>
  );
}
export function Table({ hits, open, query }: Props) {
  return (
    <div className="table">
      <div className="grid head">
        <span>Company</span>
        <span>State</span>
        <span>Status</span>
        <span>Incorporated</span>
        <span>Paid-up capital</span>
      </div>
      {hits.map(({ row, reason, former, numberMatch }) => (
        <article className="grid record" key={row.company_number}>
          <div className="identity">
            <Icon row={row} />
            <div>
              <button className="name" onClick={() => open(row)}>
                {highlight(row.name, former || numberMatch ? "" : query)}
              </button>
              <Cin id={row.company_number} query={numberMatch ? query : ""} />
              {reason && <small>{reason}</small>}
              {reason === "Possible number" && (
                <NumberChange query={query} id={row.company_number} />
              )}
              {row.old_name && (former || query) && (
                <div className="old">
                  Formerly {highlight(row.old_name, former ? query : "")}
                </div>
              )}
            </div>
          </div>
          <span className="state">{row.state}</span>
          <Status value={row.status} />
          <span className="date">{date(row)}</span>
          <span className="money">{money(row)}</span>
          <ChevronRight className="arrow" size={18} />
        </article>
      ))}
    </div>
  );
}
