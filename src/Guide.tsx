import { useState } from "react";
import {
  Building2,
  FileSearch,
  Layers,
  History,
  Hash,
  CircleCheck,
  CircleAlert,
  Search,
  ListFilter,
} from "lucide-react";
import logo from "./mark.svg";
import { scenarios, type Example } from "./examples";
import { parseQuery, search, type parse, type Hit } from "./search";
import { NumberChange } from "./Records";
import "./guide.css";

const icons = [FileSearch, Layers, History, Hash, Building2];
type Directory = ReturnType<typeof parse>;
function outcome(hits: Hit[], message: string) {
  if (message) return message;
  if (hits.length === 1)
    return hits[0].former
      ? "The former name leads to one current registration."
      : "One registration found.";
  const same = hits.filter((h) => h.row.name === hits[0]?.row.name);
  if (same.length === hits.length)
    return "Both companies share a name, state and status.";
  const former = hits.filter((h) => h.former).length;
  if (former)
    return (
      hits.filter((h) => h.reason === "Exact name").length +
      " current and " +
      former +
      " former names match exactly. Other results are related names."
    );
  return (
    same.length +
    " registrations share the leading name. Check the state before choosing."
  );
}
function Evidence({ hit, query }: { hit: Hit; query: string }) {
  const { row, former, reason } = hit;
  return (
    <li>
      <div>
        <strong>{row.name}</strong>
        <p>
          {row.state} · {row.status} · Incorporated{" "}
          {row.incorporated.slice(0, 4)}
        </p>
        {row.old_name && (
          <p className={former ? "matched" : ""}>Formerly {row.old_name}</p>
        )}
        {reason === "Possible number" && (
          <NumberChange query={query} id={row.company_number} />
        )}
      </div>
      <div>
        <span>{reason}</span>
        <code>
          {row.company_number.slice(0, -6)}
          <b>{row.company_number.slice(-6)}</b>
        </code>
      </div>
    </li>
  );
}
export default function Guide({
  index,
  initial,
}: {
  index: Directory;
  initial?: Example;
}) {
  const [choice, setChoice] = useState(initial ?? scenarios[0].choices[0]);
  const current = scenarios.find((s) => s.choices.includes(choice))!;
  const { input, state, status } = choice;
  const { name, number } = parseQuery(input);
  const { hits, total, warning, message } = search(index, input, {
    state,
    status,
  });
  function select(item: Example) {
    setChoice(item);
    history.replaceState(null, "", "?review&case=" + item.id);
  }
  return (
    <>
      <header className="guide-head">
        <div className="wrap">
          <a className="brand" href="./">
            <img src={logo} alt="" />
            FileSure
          </a>
          <a href="./" className="link">
            Company search
          </a>
        </div>
      </header>
      <main className="guide">
        <div className="wrap">
          <h1>How search works</h1>
          <p>
            Change one detail and see what happens across {index.length}{" "}
            fictional companies.
          </p>
          <nav aria-label="Search examples">
            {scenarios.map((s, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={s.title}
                  aria-pressed={current === s}
                  onClick={() => select(s.choices[0])}
                >
                  <Icon size={18} />
                  {s.title}
                </button>
              );
            })}
          </nav>
          <section className="experiment">
            <div className="scenario">
              <h2>{current.question}</h2>
              <p>{current.description}</p>
              <div className="variants" role="group" aria-label="Choose input">
                {current.choices.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => select(item)}
                    aria-pressed={choice === item}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="sample">
                <Search size={19} />
                <span>{input}</span>
              </div>
              <div className="parsed">
                {name && (
                  <div>
                    <span>Normalized name</span>
                    <b>{name}</b>
                  </div>
                )}
                {number && (
                  <div>
                    <span>Company number</span>
                    <code>{number}</code>
                  </div>
                )}
                {state && (
                  <div>
                    <span>Filters</span>
                    <b>
                      {state}
                      {status ? " · " + status : ""}
                    </b>
                  </div>
                )}
              </div>
            </div>
            <div className="outcome" aria-live="polite" aria-atomic="true">
              <div
                className={warning ? "notice feedback warn" : "notice feedback"}
              >
                {warning ? <CircleAlert /> : <CircleCheck />}
                <strong>{outcome(hits, message)}</strong>
              </div>
              <div className="summary">
                <h3>
                  {hits.length} {hits.length === 1 ? "result" : "results"}
                </h3>
                {state && (
                  <span>
                    <ListFilter size={16} />
                    {total - hits.length} hidden by filters
                  </span>
                )}
                <a href={"?case=" + choice.id} className="link">
                  Open in search
                </a>
              </div>
              <ol>
                {hits.map((h) => (
                  <Evidence key={h.row.company_number} hit={h} query={input} />
                ))}
              </ol>
            </div>
          </section>
          <p className="end">
            These examples use the same search rules as the directory. A match
            refers only to this sample.
          </p>
        </div>
      </main>
    </>
  );
}
