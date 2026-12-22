"use client";
import { useEffect, useState } from "react";
import {
  Send,
  Download,
  RotateCcw,
  Inbox,
  FilePenLine,
  Eye,
  TriangleAlert,
  Search,
  ArrowUpDown,
  ShieldCheck,
  CornerUpRight,
  Check,
  ChevronRight,
  ChevronLeft,
  CalendarDays,
  SlidersHorizontal,
  Mail,
  Link2,
  X,
  LockKeyhole,
} from "lucide-react";
import data from "../output/processed-inbox.json";
import { redact } from "../lib/pipeline";
const { rows } = data;
type Row = (typeof rows)[number];
type Review = {
  team: string;
  category: string;
  draft: string;
  decision: string;
};
const key = "inboxpilot-v1-" + data.exportedAt;
const tiles = [
  { name: "All", label: "Total messages", Icon: Inbox },
  { name: "Draft", label: "Drafts ready", Icon: FilePenLine },
  { name: "Review", label: "Needs review", Icon: Eye },
  { name: "Escalate", label: "Escalations", Icon: TriangleAlert },
];
const labels: Record<string, string> = {
  Draft: "Draft ready",
  Review: "Needs review",
  Escalate: "Escalation",
  Other: "Other",
};
const ranks = ["Critical", "High", "Normal"];
const time = (r: Row) => r.received.slice(11, 16);
const date = new Date(data.exportedAt).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const unique = (field: "team" | "category") =>
  Array.from(new Set(rows.map((r) => r[field]))).sort();
const initial = (r: Row) => ({
  team: r.team,
  category: r.category,
  draft: r.draft || "",
  decision: "",
});
export default function Page() {
  const [reviews, setReviews] = useState<Record<string, Review>>({});
  const [filter, setFilter] = useState("All"),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("Priority");
  const [id, select] = useState(""),
    [mobile, setMobile] = useState(false),
    [options, showOptions] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      setReviews(JSON.parse(localStorage.getItem(key) || "{}"));
    } catch {
      setError(true);
    }
  }, []);
  function save(next: Record<string, Review>) {
    setReviews(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }
  const done = rows.filter((r) => reviews[r.id]?.decision).length;
  const visible = rows
    .filter(
      (r) =>
        (filter === "All" ||
          filter === r.action ||
          (filter === "Completed" && reviews[r.id]?.decision) ||
          (filter === "Pending" && !reviews[r.id]?.decision)) &&
        [
          r.subject,
          r.body,
          r.id,
          r.reference,
          r.category,
          r.team,
          reviews[r.id]?.category,
          reviews[r.id]?.team,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "Priority"
        ? ranks.indexOf(a.priority) - ranks.indexOf(b.priority)
        : sort === "Newest"
          ? b.received.localeCompare(a.received)
          : a.received.localeCompare(b.received),
    );
  const row = visible.find((r) => r.id === id) || visible[0];
  const index = visible.indexOf(row);
  const review = row && (reviews[row.id] || initial(row));
  function edit(patch: Partial<Review>) {
    save({ ...reviews, [row.id]: { ...review, ...patch } });
  }
  function choose(value: string) {
    setFilter(value);
    select("");
    setMobile(false);
    showOptions(false);
  }
  function open(value: string) {
    select(value);
    setMobile(true);
    showOptions(false);
    document.querySelector("article")?.scrollTo(0, 0);
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              ...data,
              rows: rows.map((r) => ({ ...r, review: reviews[r.id] || null })),
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "inboxpilot-review.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <header>
        <div className="wrap line">
          <strong className="logo">
            <i>
              <Send size={19} />
            </i>
            InboxPilot
          </strong>
          <span className="company">Kelvin Home Appliances</span>
          <span className="grow" />
          <span className="demo">Demo mode</span>
          <button
            title="Reset demo"
            aria-label="Reset demo"
            onClick={() => {
              if (confirm("Clear all local edits and decisions?")) {
                save({});
                choose("All");
                setQuery("");
                setSort("Priority");
              }
            }}
          >
            <RotateCcw />
          </button>
          <button className="border" onClick={download}>
            <Download /> Export<span className="wide"> results</span>
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="line title">
          <h1>Inbox overview</h1>
          <span className="grow" />
          <CalendarDays /> {date}
        </div>
        <section className="tiles">
          {tiles.map(({ name, label, Icon }) => {
            const entries = rows.filter(
              (r) => name === "All" || r.action === name,
            );
            return (
              <button
                key={name}
                className={name}
                aria-pressed={filter === name}
                onClick={() => choose(filter === name ? "All" : name)}
              >
                <i>
                  <Icon />
                </i>
                <div>
                  {label}
                  <b>{entries.length}</b>
                </div>
                <div
                  className="chart"
                  title="Messages per hour, 08:00–16:59 IST"
                >
                  {Array.from({ length: 9 }, (_, h) => {
                    const n = entries.filter(
                      (r) => Number(time(r).slice(0, 2)) === 8 + h,
                    ).length;
                    return (
                      <span
                        key={h}
                        title={String(h + 8) + ":00 · " + n + " messages"}
                        style={{ height: 3 + 9 * n, opacity: n ? 0.75 : 0.16 }}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}
        </section>
        {error && (
          <p>
            Browser storage unavailable. Export your changes before leaving.
          </p>
        )}
        <div className={"workspace " + (mobile ? "reading" : "")}>
          <aside>
            <div className="tools">
              <div className="line">
                <h2>
                  Messages <small>{visible.length}</small>
                </h2>
                <span className="grow" />
                <label className="sort">
                  <ArrowUpDown />
                  {sort}
                  <select
                    aria-label="Sort messages"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      select("");
                    }}
                  >
                    {["Priority", "Newest", "Oldest"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="line">
                <label className="search">
                  <Search />
                  <input
                    placeholder="Search messages or tickets"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      select("");
                    }}
                  />
                  {query && (
                    <button
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                    >
                      <X />
                    </button>
                  )}
                </label>
                <label className="sort border">
                  <SlidersHorizontal />
                  {filter !== "All" && filter}
                  <select
                    aria-label="Filter messages"
                    value={filter}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {[
                      "All",
                      ...Object.keys(labels),
                      "Pending",
                      "Completed",
                    ].map((v) => (
                      <option key={v} value={v}>
                        {labels[v] || v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="list">
              {visible.map((r) => (
                <button
                  key={r.id}
                  className={"item " + r.action}
                  aria-current={row === r}
                  onClick={() => open(r.id)}
                >
                  <div className="line">
                    <strong>{r.subject}</strong>
                    <time>{time(r)}</time>
                  </div>
                  <div className="preview">{r.body}</div>
                  <div className="line">
                    <span className="tag">
                      {reviews[r.id]?.decision ? "Completed" : labels[r.action]}
                    </span>
                    <span className="category">
                      {reviews[r.id]?.category || r.category}
                    </span>
                    {!!r.related.length && <Link2 />}
                  </div>
                </button>
              ))}
              {!row && <p className="empty">No matching messages.</p>}
            </div>
            <footer>
              {done} of {rows.length} reviewed{" "}
              <progress value={done} max={rows.length} />
            </footer>
          </aside>
          {row ? (
            <article key={row.id} className={row.action}>
              <div className="line nav">
                <button className="back" onClick={() => setMobile(false)}>
                  <ChevronLeft /> Inbox
                </button>
                <span className="tag">{labels[row.action]}</span>
                {row.priority !== "Normal" && (
                  <strong className="priority">{row.priority} priority</strong>
                )}
                <span className="grow" />
                {index + 1} of {visible.length}
                <button
                  aria-label="Previous"
                  disabled={!index}
                  onClick={() => open(visible[index - 1].id)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next"
                  disabled={index === visible.length - 1}
                  onClick={() => open(visible[index + 1].id)}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="content">
                <h2>{row.subject}</h2>
                <div className="metadata">
                  <Mail /> {row.id.toUpperCase()} · {date} at {time(row)} IST{" "}
                  {row.sensitive && (
                    <>
                      <LockKeyhole /> Redacted
                    </>
                  )}
                </div>
                <p>{row.body}</p>
                {!!row.related.length && (
                  <div className="line links">
                    Related by ticket{" "}
                    {row.related.map((v) => (
                      <button
                        key={v}
                        onClick={() => {
                          setQuery("");
                          choose("All");
                          open(v);
                        }}
                      >
                        {v.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
                {row.ticket && (
                  <div className="ticket">
                    {row.reference} · {row.ticket.product} ·{" "}
                    {row.ticket.status.replaceAll("_", " ")}{" "}
                    {row.ticket.visit_date} {row.ticket.slot}
                    <br />
                    Snapshot from {data.exportedAt.slice(11, 16)} IST
                  </div>
                )}
                <section className="analysis">
                  <div className="line">
                    <ShieldCheck />
                    <h3>Triage decision</h3>
                    <span className="grow" />
                    {!review.decision && (
                      <button onClick={() => showOptions(!options)}>
                        {options ? "Done" : "Edit routing"}
                      </button>
                    )}
                  </div>
                  <div className="fields">
                    {(["category", "team"] as const).map((field) => (
                      <label key={field}>
                        {field === "team" ? "Route to" : "Category"}
                        {options && !review.decision ? (
                          <select
                            value={review[field]}
                            onChange={(e) => edit({ [field]: e.target.value })}
                          >
                            {unique(field).map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </select>
                        ) : (
                          <b>{review[field]}</b>
                        )}
                      </label>
                    ))}
                  </div>
                  <p>{row.reason}</p>
                </section>
                {row.draft && (
                  <>
                    <h3>Suggested reply</h3>
                    <textarea
                      aria-label="Suggested reply"
                      disabled={!!review.decision}
                      value={review.draft}
                      onChange={(e) => edit({ draft: redact(e.target.value) })}
                    />
                  </>
                )}
                <div className="actions">
                  {review.decision ? (
                    <>
                      <strong>
                        <Check /> {review.decision}
                      </strong>
                      <button
                        className="border"
                        onClick={() => edit({ decision: "" })}
                      >
                        Reopen
                      </button>
                    </>
                  ) : (
                    <>
                      {row.draft && (
                        <button
                          className="border"
                          onClick={() => edit({ decision: "Held for review" })}
                        >
                          Hold for review
                        </button>
                      )}
                      <button
                        className="primary"
                        disabled={!!row.draft && !review.draft.trim()}
                        onClick={() => {
                          showOptions(false);
                          edit({
                            decision: row.draft
                              ? "Draft approved"
                              : "Routed to " + review.team,
                          });
                        }}
                      >
                        {row.draft ? <Check /> : <CornerUpRight />}
                        {row.draft
                          ? "Approve draft"
                          : "Route to " + review.team}
                      </button>
                    </>
                  )}
                </div>
                <div className="note">
                  Demo only · No emails sent or tickets changed
                </div>
              </div>
            </article>
          ) : (
            <article className="empty">
              <button
                onClick={() => {
                  choose("All");
                  setQuery("");
                }}
              >
                Show all messages
              </button>
            </article>
          )}
        </div>
      </main>
    </>
  );
}
