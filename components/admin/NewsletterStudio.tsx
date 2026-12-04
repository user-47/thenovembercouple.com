"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Section, TextArea, TextField } from "@/components/admin/controls";
import { LibraryDialog } from "@/components/admin/PhotoPicker";
import { download } from "@/components/admin/Workspace";
import { draftProblems, emptyDraft, type NewsletterDraft } from "@/lib/newsletter";
import { library } from "@/lib/studio/library";

type Status = "draft" | "sending" | "sent";
interface Row {
  id: string;
  subject: string;
  preheader: string | null;
  body: string;
  image: string | null;
  image_alt: string | null;
  button_label: string | null;
  button_url: string | null;
  status: Status;
  sent_count: number;
  created_at: string;
  updated_at: string;
  sent_at: string | null;
}
interface Subscriber {
  id: string;
  email: string;
  confirmed: boolean;
  newsletter_opt_in: boolean;
  unsubscribed_at: string | null;
  confirmed_at: string | null;
  created_at: string;
}

const toDraft = (r: Row): NewsletterDraft => ({
  subject: r.subject,
  preheader: r.preheader ?? "",
  body: r.body,
  image: r.image,
  imageAlt: r.image_alt ?? "",
  buttonLabel: r.button_label ?? "",
  buttonUrl: r.button_url ?? "",
});

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" }) : "");

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error ?? `Request failed (${res.status})`), { setup: Boolean(json.setup) });
  return json as T;
}

const BODY_HINT = "## for a heading · - for bullets · **bold** · [link text](https://…)";

export function NewsletterStudio() {
  const [tab, setTab] = useState<"write" | "sent" | "subscribers">("write");
  const [rows, setRows] = useState<Row[]>([]);
  const [audience, setAudience] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [hasAddress, setHasAddress] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const [id, setId] = useState<string | null>(null);
  const [d, setD] = useState<NewsletterDraft>(emptyDraft);
  const [saveState, setSaveState] = useState<"" | "saving" | "saved" | "error">("");
  const [html, setHtml] = useState("");
  const [picking, setPicking] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState<"" | "test" | "send">("");
  const [progress, setProgress] = useState<{ sent: number; total: number } | null>(null);
  const dirty = useRef(false);

  const refresh = useCallback(async () => {
    const r = await api<{ newsletters: Row[]; audience: number; testTo: string; mailingAddress: boolean }>("/api/admin/newsletters");
    setRows(r.newsletters);
    setAudience(r.audience);
    setHasAddress(r.mailingAddress);
    setTestTo((t) => t || r.testTo);
    return r;
  }, []);

  // Open the most recent draft, if there is one.
  useEffect(() => {
    refresh()
      .then((r) => {
        const draft = r.newsletters.find((n) => n.status === "draft");
        if (draft) {
          setId(draft.id);
          setD(toDraft(draft));
        }
      })
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoaded(true));
  }, [refresh]);

  const edit = (patch: Partial<NewsletterDraft>) => {
    dirty.current = true;
    setD((cur) => ({ ...cur, ...patch }));
  };

  // Autosave a moment after typing stops.
  const save = useCallback(async (draft: NewsletterDraft, draftId: string | null) => {
    setSaveState("saving");
    try {
      const r = await api<{ id: string }>("/api/admin/newsletters", { method: "POST", body: JSON.stringify({ id: draftId, draft }) });
      setId(r.id);
      dirty.current = false;
      setSaveState("saved");
      return r.id;
    } catch (e) {
      setSaveState("error");
      setMsg({ kind: "error", text: (e as Error).message });
      return null;
    }
  }, []);
  useEffect(() => {
    if (!dirty.current || loadError) return;
    const t = setTimeout(() => save(d, id), 1200);
    return () => clearTimeout(t);
  }, [d, id, save, loadError]);

  // Live preview: the real email, rendered by the server.
  useEffect(() => {
    if (loadError) return;
    let cancelled = false;
    const t = setTimeout(() => {
      api<{ html: string }>("/api/admin/newsletters/preview", { method: "POST", body: JSON.stringify({ draft: d }) })
        .then((r) => !cancelled && setHtml(r.html))
        .catch(() => {});
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [d, loadError]);

  async function sendTest() {
    setBusy("test");
    setMsg(null);
    try {
      await api("/api/admin/newsletters/test", { method: "POST", body: JSON.stringify({ draft: d, to: testTo }) });
      setMsg({ kind: "ok", text: `Test sent to ${testTo}. Check the inbox (and spam).` });
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    } finally {
      setBusy("");
    }
  }

  /** Sends batch after batch until the server says it's done. Also resumes an interrupted send. */
  async function runSend(sendId: string, already: number, total: number) {
    setBusy("send");
    setMsg(null);
    setProgress({ sent: already, total });
    try {
      for (;;) {
        const r = await api<{ done: boolean; sent: number }>("/api/admin/newsletters/send", { method: "POST", body: JSON.stringify({ id: sendId }) });
        setProgress({ sent: r.sent, total: Math.max(total, r.sent) });
        if (r.done) {
          setMsg({ kind: "ok", text: `Sent to ${r.sent} subscriber${r.sent === 1 ? "" : "s"}.` });
          break;
        }
      }
      setId(null);
      setD(emptyDraft);
      setHtml("");
      dirty.current = false;
      setSaveState("");
      await refresh();
      setTab("sent");
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
      await refresh().catch(() => {});
    } finally {
      setBusy("");
      setProgress(null);
    }
  }

  async function sendAll() {
    const problems = draftProblems(d);
    if (problems.length) return setMsg({ kind: "error", text: problems.join(" ") });
    if (!window.confirm(`Send “${d.subject.trim()}” to ${audience} subscriber${audience === 1 ? "" : "s"}? This can't be undone.`)) return;
    const sendId = await save(d, id);
    if (sendId) await runSend(sendId, 0, audience);
  }

  function openRow(r: Row, copy: boolean) {
    setId(copy ? null : r.id);
    setD(toDraft(r));
    dirty.current = copy; // a copy saves as a new draft
    setMsg(null);
    setTab("write");
  }

  async function deleteDraft(r: Row) {
    if (!window.confirm(`Delete the draft “${r.subject || "Untitled"}”?`)) return;
    try {
      await api(`/api/admin/newsletters?id=${r.id}`, { method: "DELETE" });
      if (r.id === id) {
        setId(null);
        setD(emptyDraft);
      }
      await refresh();
    } catch (e) {
      setMsg({ kind: "error", text: (e as Error).message });
    }
  }

  const problems = draftProblems(d);
  const photo = d.image ? library.find((p) => p.src === d.image) : undefined;
  const tabs = [
    { id: "write" as const, label: "Write" },
    { id: "sent" as const, label: `Newsletters${rows.length ? ` (${rows.length})` : ""}` },
    { id: "subscribers" as const, label: "Subscribers" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-3xl md:text-4xl">Newsletter</h1>
          <p className="mt-2 max-w-xl text-[0.92rem] text-ink/70">
            Write it, send yourself a test, then send it to everyone who confirmed their subscription. Each email has a one-click unsubscribe.
          </p>
        </div>
        <p className="text-[0.85rem] text-ink/80">
          <span className="display text-2xl text-ink">{audience}</span> active subscriber{audience === 1 ? "" : "s"}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-1 rounded-full bg-white/70 p-1 ring-1 ring-white sm:inline-flex" role="tablist" aria-label="Newsletter">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-[0.82rem] font-medium transition-all ${tab === t.id ? "bg-ink text-linen shadow" : "text-ink/70 hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loadError && (
        <p className="mt-6 rounded-2xl bg-white/70 p-5 text-[0.9rem] text-alert ring-1 ring-white" role="alert">
          {loadError}
        </p>
      )}

      {tab === "write" && !loadError && loaded && (
        <div className="mt-8 grid gap-8 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="order-2 min-w-0 space-y-4 xl:order-1">
            <Section title="Inbox">
              <TextField label="Subject" value={d.subject} onChange={(subject) => edit({ subject })} max={90} />
              <TextField label="Preview text" value={d.preheader} onChange={(preheader) => edit({ preheader })} max={120} hint="shows after the subject" />
            </Section>
            <Section title="Email">
              <div className="space-y-2">
                <p className="text-[0.8rem] font-medium text-ink/80">Photo at the top</p>
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-taupe/60 ring-1 ring-white">
                    {d.image && <Image src={d.image} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPicking(true)}>
                    {d.image ? "Change" : "Choose from library"}
                  </button>
                  {d.image && (
                    <button type="button" className="text-[0.78rem] text-stone underline underline-offset-4" onClick={() => edit({ image: null, imageAlt: "" })}>
                      Remove
                    </button>
                  )}
                </div>
                {d.image && (
                  <TextField label="Photo description" value={d.imageAlt} onChange={(imageAlt) => edit({ imageAlt })} placeholder={photo?.alt || "What the photo shows"} hint="for screen readers" />
                )}
              </div>
              <TextArea label="Message" value={d.body} onChange={(body) => edit({ body })} rows={14} hint={BODY_HINT} placeholder={"Hi friends,\n\nWrite your update here.\n\n## A heading\n- A bullet\n- Another one"} />
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Button" value={d.buttonLabel} onChange={(buttonLabel) => edit({ buttonLabel })} placeholder="e.g. Plan your trip" max={30} />
                <TextField label="Button link" value={d.buttonUrl} onChange={(buttonUrl) => edit({ buttonUrl })} placeholder="https://thenovembercouple.com/…" />
              </div>
            </Section>
            <p className="px-1 text-[0.75rem] text-stone" aria-live="polite">
              {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Draft saved." : saveState === "error" ? "Couldn't save the draft." : id ? "Draft saved." : "Your draft saves as you type."}
            </p>
          </div>

          <div className="order-1 min-w-0 space-y-4 xl:sticky xl:top-6 xl:order-2 xl:self-start">
            <div className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-black/5">
              <div className="border-b border-rule px-5 py-3">
                <p className="truncate text-[0.88rem] font-semibold text-ink">{d.subject || "Your subject line"}</p>
                <p className="truncate text-[0.78rem] text-stone">{d.preheader || "Preview text shows here"}</p>
              </div>
              <iframe title="Email preview" srcDoc={html} sandbox="" className="block h-[min(70svh,820px)] w-full bg-linen" />
            </div>

            <div className="space-y-3 rounded-2xl bg-white/60 p-4 ring-1 ring-white">
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[14rem] flex-1 space-y-1.5">
                  <span className="block text-[0.8rem] font-medium text-ink/80">Send a test to</span>
                  <input
                    type="email"
                    value={testTo}
                    onChange={(e) => setTestTo(e.target.value)}
                    className="w-full rounded-xl border border-rule bg-white px-3.5 py-2 text-[0.9rem] text-ink outline-none focus:border-champagne"
                  />
                </label>
                <button type="button" className="btn btn-outline btn-sm" disabled={Boolean(busy)} onClick={sendTest}>
                  {busy === "test" ? "Sending…" : "Send test"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-3">
                <button type="button" className="btn btn-gloss btn-sm" disabled={Boolean(busy) || audience === 0 || !hasAddress || problems.length > 0} onClick={sendAll}>
                  {busy === "send" ? "Sending…" : `Send to ${audience} subscriber${audience === 1 ? "" : "s"}`}
                </button>
                {!hasAddress ? (
                  <span className="text-[0.75rem] text-ink/80">Set the MAILING_ADDRESS environment variable (in Netlify) before sending to the list. Canada&rsquo;s anti-spam law requires one. Tests still work.</span>
                ) : audience === 0 ? (
                  <span className="text-[0.75rem] text-stone">Nobody has confirmed a subscription yet.</span>
                ) : problems.length > 0 ? (
                  <span className="text-[0.75rem] text-stone">{problems.join(" ")}</span>
                ) : null}
              </div>
              {progress && (
                <div className="space-y-1" aria-live="polite">
                  <div className="h-1.5 overflow-hidden rounded-full bg-taupe/60">
                    <div className="h-full rounded-full bg-champagne-lo transition-[width]" style={{ width: `${Math.round((progress.sent / Math.max(1, progress.total)) * 100)}%` }} />
                  </div>
                  <p className="text-[0.72rem] text-stone">
                    Sent {progress.sent} of {progress.total}. Keep this tab open.
                  </p>
                </div>
              )}
              {msg && (
                <p className={`text-[0.8rem] ${msg.kind === "error" ? "text-alert" : "text-ok"}`} role={msg.kind === "error" ? "alert" : "status"}>
                  {msg.text}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "sent" && !loadError && (
        <div className="mt-8 space-y-3">
          {rows.length === 0 && <p className="text-[0.9rem] text-stone">Nothing here yet. Drafts and sent newsletters show up here.</p>}
          {msg && tab === "sent" && <p className={`text-[0.8rem] ${msg.kind === "error" ? "text-alert" : "text-ok"}`}>{msg.text}</p>}
          <ul className="divide-y divide-rule overflow-hidden rounded-2xl bg-white/70 ring-1 ring-white">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{r.subject || "Untitled draft"}</p>
                  <p className="text-[0.78rem] text-stone">
                    {r.status === "sent"
                      ? `Sent ${date(r.sent_at)} to ${r.sent_count}`
                      : r.status === "sending"
                        ? `Sending stopped after ${r.sent_count}`
                        : `Draft, edited ${date(r.updated_at)}`}
                  </p>
                </div>
                {r.status === "draft" && (
                  <>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => openRow(r, false)}>
                      Open
                    </button>
                    <button type="button" className="text-[0.78rem] text-alert underline underline-offset-4" onClick={() => deleteDraft(r)}>
                      Delete
                    </button>
                  </>
                )}
                {r.status === "sending" && (
                  <button type="button" className="btn btn-gloss btn-sm" disabled={Boolean(busy)} onClick={() => runSend(r.id, r.sent_count, audience + r.sent_count)}>
                    {busy === "send" ? "Sending…" : "Resume sending"}
                  </button>
                )}
                {r.status !== "draft" && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => openRow(r, true)}>
                    Copy to a new draft
                  </button>
                )}
              </li>
            ))}
          </ul>
          {progress && (
            <p className="text-[0.75rem] text-stone" aria-live="polite">
              Sent {progress.sent} of {progress.total}. Keep this tab open.
            </p>
          )}
        </div>
      )}

      {tab === "subscribers" && <Subscribers />}

      {picking && (
        <LibraryDialog
          onClose={() => setPicking(false)}
          onPick={(src) => {
            edit({ image: src, imageAlt: library.find((p) => p.src === src)?.alt ?? "" });
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

const statusOf = (s: Subscriber) =>
  s.unsubscribed_at ? "Unsubscribed" : !s.confirmed ? "Waiting to confirm" : s.newsletter_opt_in ? "Active" : "Trip planner only";

function Subscribers() {
  const [list, setList] = useState<Subscriber[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "Active" | "Waiting to confirm" | "Unsubscribed" | "Trip planner only">("all");

  useEffect(() => {
    api<{ subscribers: Subscriber[] }>("/api/admin/subscribers")
      .then((r) => setList(r.subscribers))
      .catch((e: Error) => setError(e.message));
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { Active: 0, "Waiting to confirm": 0, Unsubscribed: 0, "Trip planner only": 0 };
    for (const s of list ?? []) c[statusOf(s)]++;
    return c;
  }, [list]);

  const shown = (list ?? []).filter((s) => (filter === "all" || statusOf(s) === filter) && s.email.includes(q.trim().toLowerCase()));

  function exportCsv() {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [
      ["email", "status", "joined", "confirmed"].join(","),
      ...shown.map((s) => [cell(s.email), cell(statusOf(s)), s.created_at.slice(0, 10), s.confirmed_at?.slice(0, 10) ?? ""].join(",")),
    ];
    download(new Blob([lines.join("\n")], { type: "text/csv" }), `tnc-subscribers-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  if (error) return <p className="mt-6 text-[0.9rem] text-alert">{error}</p>;
  if (!list) return <p className="mt-6 text-[0.9rem] text-stone">Loading…</p>;

  return (
    <div className="mt-8 space-y-5">
      <ul className="grid gap-3 sm:grid-cols-4">
        {(["Active", "Waiting to confirm", "Unsubscribed", "Trip planner only"] as const).map((k) => (
          <li key={k}>
            <button
              type="button"
              onClick={() => setFilter(filter === k ? "all" : k)}
              aria-pressed={filter === k}
              className={`w-full rounded-2xl bg-white/70 p-4 text-left ring-1 transition-shadow ${filter === k ? "ring-2 ring-champagne" : "ring-white hover:ring-champagne/60"}`}
            >
              <span className="display block text-3xl text-ink">{counts[k]}</span>
              <span className="text-[0.8rem] text-ink/80">{k}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-[0.75rem] text-stone">
        Only <strong className="font-medium text-ink/85">Active</strong> subscribers get the newsletter. &ldquo;Trip planner only&rdquo; saved a trip for reminders but didn&rsquo;t sign up for the newsletter.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by email"
          aria-label="Search subscribers by email"
          className="min-w-[14rem] flex-1 rounded-xl border border-rule bg-white px-3.5 py-2 text-[0.9rem] text-ink outline-none focus:border-champagne"
        />
        <button type="button" className="btn btn-outline btn-sm" onClick={exportCsv} disabled={shown.length === 0}>
          Export {shown.length} as CSV
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="text-[0.9rem] text-stone">{list.length === 0 ? "No subscribers yet." : "No one matches."}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white/70 ring-1 ring-white">
          <table className="w-full text-left text-[0.85rem]">
            <thead className="text-[0.72rem] uppercase tracking-wider text-stone">
              <tr>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {shown.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 text-ink">{s.email}</td>
                  <td className="px-5 py-3 text-ink/80">{statusOf(s)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-ink/80">{date(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
