import { useState, useMemo, useEffect, useRef, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Bookmark,
  CircleHelp,
  MapPin,
  ChevronDown,
  Search,
  X,
  ArrowDownUp,
  SearchX,
  TriangleAlert,
  Info,
  ChevronLeft,
  ChevronRight,
  ListFilter,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import logo from "./mark.svg";
import csv from "../companies.csv?raw";
import { parse, search, limit, type Company } from "./search";
import { Details, Table, Comparison } from "./Records";
import Skyline from "./Skyline";

const examples = [
  "Manthna Logistcs",
  "Everline Foods",
  "U16488TG1997PTC100685",
];
const conflict = "Harbourly Trading Pvt Ltd " + examples[2];
const tips = [
  [
    "Spelling mistakes",
    "Try a missing letter or two swapped letters.",
    examples[0],
  ],
  [
    "Former names",
    "Look up an old name to find the current registration.",
    examples[1],
  ],
  [
    "Company numbers",
    "Paste a CIN or search by its last few digits.",
    "157129",
  ],
  [
    "Check a name against a CIN",
    "Paste both to see whether they point to the same record.",
    conflict,
  ],
];
function Select({
  icon,
  label,
  options,
  value,
  change,
}: {
  icon: ReactNode;
  label: string;
  options: string[];
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label className="select">
      {icon}
      <span>{value || label}</span>
      <ChevronDown size={16} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o || label}
          </option>
        ))}
      </select>
    </label>
  );
}
function Modal({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label="FileSure information"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">
        <button autoFocus className="close" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
const pageSize = 12;
function App({ index }: { index: ReturnType<typeof parse> }) {
  const [input, setInput] = useState(""),
    [state, setState] = useState(""),
    [status, setStatus] = useState(""),
    [order, setOrder] = useState(""),
    [page, setPage] = useState(0);
  const [modal, setModal] = useState<Company | "tips" | null>(null);
  const [savedOnly, setOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const a = JSON.parse(localStorage.getItem("filesure.saved") || "[]");
      return index
        .filter((i) => Array.isArray(a) && a.includes(i.row.company_number))
        .map((i) => i.row.company_number);
    } catch {
      return [];
    }
  });
  const [temporary, setTemporary] = useState(false);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((x) => x !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem("filesure.saved", JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }
  const box = useRef<HTMLInputElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !modal &&
        document.activeElement !== box.current &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        e.preventDefault();
        box.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [modal]);
  const [compact, setCompact] = useState(window.innerWidth < 540);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 539px)");
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const q = input.trim(),
    tooLong = input.length > limit;
  function type(v: string) {
    setInput(v);
    setPage(0);
    setOrder("");
  }
  function clear() {
    setState("");
    setStatus("");
    setOnly(false);
    setPage(0);
  }
  function example(v: string) {
    setModal(null);
    clear();
    type(v);
    requestAnimationFrame(() => box.current?.focus());
  }
  function go(p: number) {
    setPage(p);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }
  const options = (field: "state" | "status") => [
    "",
    ...new Set(index.map((i) => i.row[field]).sort()),
  ];
  const { hits, total, message, warning } = useMemo(
    () =>
      search(
        savedOnly
          ? index.filter((i) => saved.includes(i.row.company_number))
          : index,
        input,
        { state, status },
      ),
    [index, savedOnly, saved, input, state, status],
  );
  const sort = order || (q ? "Relevance" : "Newest first");
  const sorted = [...hits];
  if (sort !== "Relevance")
    sorted.sort(({ row: a }, { row: b }) =>
      sort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : sort === "Highest capital"
          ? Number(b.paid_up_capital_inr) - Number(a.paid_up_capital_inr)
          : (sort === "Newest first" ? -1 : 1) *
            a.incorporated.localeCompare(b.incorporated),
    );
  const p = Math.max(0, Math.min(page, Math.ceil(hits.length / pageSize) - 1));
  const visible = sorted.slice(p * pageSize, (p + 1) * pageSize);
  const best = visible[0];
  const group =
    q && best && !message
      ? sorted.filter((h) => h.row.name === best.row.name)
      : [];
  const pair = group.length === 2 && group[1] === visible[1];
  const rows = pair ? visible.filter((h) => !group.includes(h)) : visible;
  const reset = (
    <button className="link" onClick={clear}>
      Clear filters
    </button>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <a href="./" className="brand">
            <img src={logo} alt="" />
            FileSure
          </a>
          <nav>
            <button
              aria-pressed={savedOnly}
              onClick={() => {
                clear();
                type("");
                setOnly(!savedOnly);
              }}
            >
              <Bookmark size={18} fill={savedOnly ? "currentColor" : "none"} />
              Saved{saved.length > 0 && " (" + saved.length + ")"}
            </button>
            <i />
            <button onClick={() => setModal("tips")}>
              <CircleHelp size={18} />
              Search tips
            </button>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero">
          <Skyline />
          <div className="wrap">
            <h1>
              <label htmlFor="query">Search companies</label>
            </h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                go(0);
              }}
            >
              <div className="field">
                <Search size={23} />
                <input
                  id="query"
                  ref={box}
                  value={input}
                  autoComplete="off"
                  placeholder={
                    compact
                      ? "Name, former name or CIN"
                      : "Company name, former name or company number"
                  }
                  onChange={(e) => type(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") type("");
                  }}
                />
                {input ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      type("");
                      box.current?.focus();
                    }}
                  >
                    <X size={19} />
                  </button>
                ) : (
                  <kbd>/</kbd>
                )}
              </div>
              <Select
                label="All states"
                value={state}
                options={options("state")}
                icon={<MapPin size={18} />}
                change={(x) => {
                  setState(x);
                  setPage(0);
                }}
              />
              <Select
                label="All statuses"
                value={status}
                options={options("status")}
                icon={<ListFilter size={19} />}
                change={(x) => {
                  setStatus(x);
                  setPage(0);
                }}
              />
              <button className="primary">Search</button>
            </form>
            <div className="examples">
              Try
              {examples.map((s) => (
                <button key={s} onClick={() => example(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap results">
          <div className="bar">
            <h2 tabIndex={-1} ref={heading} aria-live="polite">
              {savedOnly
                ? "Saved companies"
                : q || state || status
                  ? "Search results"
                  : "All companies"}{" "}
              <span>{hits.length}</span>
            </h2>
            {(state || status) && hits.length > 0 && reset}
            {!!hits.length && (
              <Select
                label="Sort by"
                value={sort}
                options={[
                  ...(q ? ["Relevance"] : []),
                  "Newest first",
                  "Oldest first",
                  "Name A–Z",
                  "Highest capital",
                ]}
                icon={<ArrowDownUp size={16} />}
                change={(v) => {
                  setOrder(v);
                  setPage(0);
                }}
              />
            )}
          </div>
          {temporary && (
            <p>Saved companies are available for this session only.</p>
          )}
          {message && (
            <div role="status" className={warning ? "notice warn" : "notice"}>
              {warning ? <TriangleAlert /> : <Info />}
              {message}{" "}
              {total > hits.length &&
                hits.length > 0 &&
                "Some matches are hidden by filters."}
            </div>
          )}
          {best?.typo && p === 0 && sort === "Relevance" && (
            <p className="notice">
              Did you mean{" "}
              <button
                className="link"
                onClick={() =>
                  type(best.former ? best.row.old_name : best.row.name)
                }
              >
                {best.former ? best.row.old_name : best.row.name}?
              </button>
            </p>
          )}
          {group.length > 2 && (
            <p className="notice">
              {group.length} companies share the name {best.row.name}.{" "}
              {[...new Set(group.map((h) => h.row.state))].sort().map((s) => (
                <button
                  className="link"
                  key={s}
                  onClick={() => {
                    setState(s);
                    setPage(0);
                  }}
                >
                  {s} ({group.filter((h) => h.row.state === s).length})
                </button>
              ))}
            </p>
          )}
          {pair && <Comparison hits={group} query={q} open={setModal} />}
          {!!rows.length && <Table hits={rows} query={q} open={setModal} />}
          {!best && (
            <div className="empty" role="status">
              <SearchX size={34} />
              {tooLong ? (
                <>
                  <h3>Search text is too long</h3>
                  <p>
                    Use up to {limit} characters. Try just the company name or
                    CIN.
                  </p>
                </>
              ) : total ? (
                <>
                  <h3>No companies match these filters</h3>
                  <p>
                    {total}{" "}
                    {total === 1 ? "company matches" : "companies match"}{" "}
                    without filters.
                  </p>
                  {reset}
                </>
              ) : savedOnly ? (
                <>
                  <h3>
                    {saved.length
                      ? "No saved companies match"
                      : "No saved companies yet"}
                  </h3>
                  <p>Open a company to save it on this device.</p>
                  <button className="link" onClick={clear}>
                    Browse all companies
                  </button>
                </>
              ) : (
                <>
                  <h3>No companies found</h3>
                  <p>
                    Try a shorter name, check the spelling or enter the last six
                    digits of the CIN.
                  </p>
                </>
              )}
              {input && (
                <button className="link" onClick={() => example("")}>
                  Clear search
                </button>
              )}
            </div>
          )}
          <footer>
            Sample data · {index.length} fictional companies
            {hits.length > pageSize && (
              <div>
                <button
                  aria-label="Previous page"
                  disabled={!p}
                  onClick={() => go(p - 1)}
                >
                  <ChevronLeft />
                </button>
                {p + 1} of {Math.ceil(hits.length / pageSize)}
                <button
                  aria-label="Next page"
                  disabled={(p + 1) * pageSize >= hits.length}
                  onClick={() => go(p + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </footer>
        </section>
      </main>
      {modal && (
        <Modal close={() => setModal(null)}>
          {modal === "tips" ? (
            <>
              <h2>Search tips</h2>
              <p>Press / to search or Esc to clear the field.</p>
              {tips.map(([title, text, s]) => (
                <section key={title}>
                  <b>{title}</b>
                  <p>{text}</p>
                  <button className="link" onClick={() => example(s)}>
                    {s}
                  </button>
                </section>
              ))}
            </>
          ) : (
            <Details
              row={modal}
              saved={saved.includes(modal.company_number)}
              toggle={() => toggle(modal.company_number)}
            />
          )}
        </Modal>
      )}
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
try {
  root.render(<App index={parse(csv)} />);
} catch {
  root.render(
    <main className="empty">
      <h2>Company data could not be loaded</h2>
      <button className="link" onClick={() => location.reload()}>
        Reload directory
      </button>
    </main>,
  );
}
