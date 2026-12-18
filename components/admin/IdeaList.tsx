"use client";

import { useEffect, useRef, useState } from "react";
import { inputCls } from "@/components/admin/controls";
import { pillars } from "@/content/pillars";

/** One idea in either list. Suggestions come with a summary, pillar and format; our own may be just a line. */
interface ListIdea {
  id: string;
  title: string;
  summary?: string;
  pillar?: string;
  format?: string;
  createdAt: string;
  /** Sent to the generator at least once. */
  used?: boolean;
}

const SUGGESTED_STORE = "tnc-studio:idea-suggestions";
const MINE_STORE = "tnc-studio:my-ideas";
const MAX_SUGGESTED = 40;
const MAX_MINE = 200;

const PILLAR_TITLE = Object.fromEntries(pillars.map((p) => [p.slug, p.title])) as Record<string, string>;
const FORMAT_LABEL: Record<string, string> = {
  carousel: "Carousel",
  reel: "Reel",
  story: "Story",
};

function load(key: string): ListIdea[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as ListIdea[];
  } catch {}
  return [];
}

function save(key: string, list: ListIdea[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

/** The text an idea puts in the generator's idea box. */
const asIdeaText = (i: ListIdea) => (i.summary ? `${i.title}\n${i.summary}` : i.title);

/**
 * Two lists above the generator: ideas the engine suggests (5 at a time) and our own, typed in.
 * "Use" puts an idea into the generator. Both lists live in this browser, like saved packs.
 */
export function IdeaList({ onUse, existing }: { onUse: (text: string) => void; existing: string[] }) {
  const [suggested, setSuggested] = useState<ListIdea[]>([]);
  const [mine, setMine] = useState<ListIdea[]>([]);
  const [draft, setDraft] = useState("");
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [chars, setChars] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setSuggested(load(SUGGESTED_STORE));
    setMine(load(MINE_STORE));
  }, []);

  const updateSuggested = (next: ListIdea[]) => {
    setSuggested(next);
    save(SUGGESTED_STORE, next.slice(0, MAX_SUGGESTED));
  };
  const updateMine = (next: ListIdea[]) => {
    setMine(next);
    save(MINE_STORE, next.slice(0, MAX_MINE));
  };

  async function suggest() {
    setError("");
    setBusy(true);
    setChars(0);
    abort.current = new AbortController();
    try {
      const avoid = [...suggested.map((i) => i.title), ...mine.map((i) => i.title), ...existing].slice(0, 80);
      const res = await fetch("/api/admin/ideas/suggest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ focus: focus || undefined, avoid }),
        signal: abort.current.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let ideas: Omit<ListIdea, "id" | "createdAt">[] | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const msg = JSON.parse(line);
          if (msg.type === "progress") setChars(msg.chars);
          else if (msg.type === "done") ideas = msg.ideas;
          else if (msg.type === "error") throw new Error(msg.message);
        }
      }
      if (!ideas) throw new Error("The connection closed before the ideas arrived. Try again.");
      const now = new Date().toISOString();
      updateSuggested([
        ...ideas.map((i) => ({
          ...i,
          id: crypto.randomUUID(),
          createdAt: now,
        })),
        ...suggested,
      ]);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  function addMine() {
    const text = draft.trim();
    if (!text) return;
    updateMine([
      {
        id: crypto.randomUUID(),
        title: text,
        createdAt: new Date().toISOString(),
      },
      ...mine,
    ]);
    setDraft("");
  }

  function use(i: ListIdea, list: "suggested" | "mine") {
    onUse(asIdeaText(i));
    const mark = (l: ListIdea[]) => l.map((x) => (x.id === i.id ? { ...x, used: true } : x));
    if (list === "suggested") updateSuggested(mark(suggested));
    else updateMine(mark(mine));
  }

  async function copy(i: ListIdea) {
    try {
      await navigator.clipboard.writeText(asIdeaText(i));
      setCopied(i.id);
      setTimeout(() => setCopied(""), 1600);
    } catch {}
  }

  /** Move a suggestion into our own list. */
  function keep(i: ListIdea) {
    updateMine([{ ...i, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...mine]);
    updateSuggested(suggested.filter((x) => x.id !== i.id));
  }

  return (
    <section aria-labelledby="idea-list-title" className="rounded-2xl border border-white/80 bg-white/60 p-5 shadow-card">
      <h2 id="idea-list-title" className="eyebrow text-[0.62rem] text-bronze">
        Idea list
      </h2>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {/* Suggested */}
        <div className="min-w-0 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[0.95rem] font-semibold text-ink">Suggested for us</h3>
            {suggested.length > 0 && !busy && (
              <button
                type="button"
                className="text-[0.72rem] text-stone underline underline-offset-4 hover:text-ink"
                onClick={() => window.confirm("Clear all suggested ideas? Ideas you kept in My ideas stay.") && updateSuggested([])}
              >
                Clear
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 space-y-1">
              <span className="block text-[0.75rem] font-medium text-ink/80">Focus (optional)</span>
              <input
                className={inputCls}
                value={focus}
                maxLength={300}
                placeholder="Christmas break in Calgary, Japan recap…"
                onChange={(e) => setFocus(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !busy && suggest()}
              />
            </label>
            {busy ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => abort.current?.abort()}>
                Cancel
              </button>
            ) : (
              <button type="button" className="btn btn-gloss btn-sm" onClick={suggest}>
                Suggest 5 ideas
              </button>
            )}
          </div>
          <p className="text-[0.72rem] text-stone" aria-live="polite">
            {busy
              ? chars
                ? `Writing… ${chars.toLocaleString()} characters so far.`
                : "Thinking of ideas. This usually takes 15–40 seconds."
              : "New ideas skip anything already in these lists or saved below."}
          </p>
          {error && (
            <p className="text-[0.82rem] text-alert" role="alert">
              {error}
            </p>
          )}
          <ul className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {suggested.length === 0 && !busy && <li className="rounded-xl bg-white/70 px-4 py-3 text-[0.85rem] text-stone ring-1 ring-white">No suggestions yet. Press “Suggest 5 ideas”.</li>}
            {suggested.map((i) => (
              <IdeaRow
                key={i.id}
                idea={i}
                copied={copied === i.id}
                onUse={() => use(i, "suggested")}
                onCopy={() => copy(i)}
                onKeep={() => keep(i)}
                onRemove={() => updateSuggested(suggested.filter((x) => x.id !== i.id))}
              />
            ))}
          </ul>
        </div>

        {/* Ours */}
        <div className="min-w-0 space-y-3">
          <h3 className="text-[0.95rem] font-semibold text-ink">My ideas</h3>
          <div className="space-y-2">
            <label htmlFor="my-idea" className="sr-only">
              New idea
            </label>
            <textarea
              id="my-idea"
              rows={2}
              className={`${inputCls} resize-y leading-relaxed`}
              value={draft}
              placeholder="Type an idea. Ctrl+Enter to add."
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  addMine();
                }
              }}
            />
            <button type="button" className="btn btn-outline btn-sm" disabled={!draft.trim()} onClick={addMine}>
              Add idea
            </button>
          </div>
          <ul className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
            {mine.length === 0 && <li className="rounded-xl bg-white/70 px-4 py-3 text-[0.85rem] text-stone ring-1 ring-white">Nothing here yet. Add your own, or keep a suggestion.</li>}
            {mine.map((i) => (
              <IdeaRow
                key={i.id}
                idea={i}
                copied={copied === i.id}
                onUse={() => use(i, "mine")}
                onCopy={() => copy(i)}
                onRemove={() => window.confirm("Delete this idea?") && updateMine(mine.filter((x) => x.id !== i.id))}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function IdeaRow({ idea: i, copied, onUse, onCopy, onKeep, onRemove }: { idea: ListIdea; copied: boolean; onUse: () => void; onCopy: () => void; onKeep?: () => void; onRemove: () => void }) {
  const tags = [i.pillar && PILLAR_TITLE[i.pillar], i.format && FORMAT_LABEL[i.format]].filter(Boolean);
  return (
    <li className="rounded-xl bg-white/80 px-4 py-3 ring-1 ring-white">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-line text-[0.88rem] font-medium text-ink">{i.title}</p>
          {i.summary && <p className="mt-0.5 text-[0.8rem] leading-snug text-ink/75">{i.summary}</p>}
          {(tags.length > 0 || i.used) && (
            <p className="mt-1.5 flex flex-wrap gap-1.5 text-[0.66rem] font-medium uppercase tracking-wide">
              {tags.map((t) => (
                <span key={t} className="rounded-full bg-linen px-2 py-0.5 text-bronze">
                  {t}
                </span>
              ))}
              {i.used && <span className="rounded-full bg-ink px-2 py-0.5 text-linen">Used</span>}
            </p>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem]">
        <button type="button" className="font-semibold text-bronze underline underline-offset-4 hover:text-ink" onClick={onUse}>
          Use in generator
        </button>
        <button type="button" className="text-stone underline underline-offset-4 hover:text-ink" onClick={onCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
        {onKeep && (
          <button type="button" className="text-stone underline underline-offset-4 hover:text-ink" onClick={onKeep}>
            Keep in My ideas
          </button>
        )}
        <button type="button" className="ml-auto text-stone hover:text-alert" onClick={onRemove} aria-label={`Remove “${i.title}”`}>
          {onKeep ? "Dismiss" : "Delete"}
        </button>
      </div>
    </li>
  );
}
