"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Section, Segmented, TextArea, TextField } from "@/components/admin/controls";
import { FOLLOW_UP_DAYS } from "@/lib/outreach/compose";
import { CATEGORIES, categoryLabel, type CategoryId, type LeadStatus, type LeadWithMessages, type MessageKind, type OutreachMessage } from "@/lib/outreach/schema";

interface Setup {
  database: boolean;
  tables: boolean;
  anthropic: boolean;
  mailbox: boolean;
  mailboxAddress: string;
  mailingAddress: boolean;
  testAddress: boolean;
  dailyLimit: number;
}

interface Data {
  leads: LeadWithMessages[];
  sentToday: number;
  dailyLimit: number;
  setup: Setup;
  statsFilled: boolean;
}

type Tab = "review" | "sent" | "replied" | "closed";

const TABS: { id: Tab; label: string; statuses: LeadStatus[] }[] = [
  { id: "review", label: "To review", statuses: ["suggested", "ready"] },
  { id: "sent", label: "Sent", statuses: ["sent"] },
  { id: "replied", label: "Replied", statuses: ["replied"] },
  { id: "closed", label: "Closed", statuses: ["declined", "bounced", "skipped", "opted_out"] },
];

const STATUS_LABEL: Record<LeadStatus, string> = {
  suggested: "Needs a draft",
  ready: "Ready to review",
  sent: "Sent",
  replied: "Replied",
  declined: "Declined",
  bounced: "Bounced",
  skipped: "Skipped",
  opted_out: "Opted out",
};

const KIND_LABEL: Record<MessageKind, string> = {
  intro: "Intro",
  followup1: `Follow-up 1 · day ${FOLLOW_UP_DAYS.followup1}`,
  followup2: `Follow-up 2 · day ${FOLLOW_UP_DAYS.followup2}`,
};

/** What a finished research or drafting job left: the lead (if it got that far) and any error. */
type JobResult = { lead: LeadWithMessages | null; error: string | null };

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Stopped", "AbortError"));
    });
  });

/**
 * Starts a background job (research or drafting take minutes, more than one request may run on
 * Netlify) and polls it until it ends, passing new progress lines to onStep.
 */
async function runJob(url: string, body: object, onStep: (text: string) => void, signal?: AbortSignal): Promise<JobResult> {
  const { jobId } = await jsonFetch<{ jobId: string }>(url, { method: "POST", body: JSON.stringify(body), signal });
  let shown = 0;
  let misses = 0;
  for (;;) {
    await wait(3000, signal);
    let job: { status: string; steps: string[]; error: string | null; lead: LeadWithMessages | null };
    try {
      job = await jsonFetch(`/api/admin/outreach/jobs/${jobId}`, { signal });
      misses = 0;
    } catch (e) {
      // A dropped poll isn't fatal: the job carries on in the background.
      if ((e as Error).name === "AbortError" || ++misses >= 5) throw e;
      continue;
    }
    // Steps are capped server-side, so count from the end if the list was trimmed.
    const fresh = job.steps.length >= shown ? job.steps.slice(shown) : job.steps.slice(-1);
    fresh.forEach(onStep);
    shown = job.steps.length;
    if (job.status === "done") return { lead: job.lead, error: null };
    if (job.status === "failed") return { lead: job.lead, error: job.error ?? "Something went wrong. Try again." };
  }
}

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error ?? `Request failed (${res.status})`);
  return j as T;
}

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric" }) : "");

export function OutreachStudio() {
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<Tab>("review");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [category, setCategory] = useState<CategoryId>("family");
  const [count, setCount] = useState("3");
  const [notes, setNotes] = useState("");
  const [finding, setFinding] = useState(false);
  const [steps, setSteps] = useState<string[]>([]);
  const [findError, setFindError] = useState("");
  const abort = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await jsonFetch<Data>("/api/admin/outreach/leads"));
      setLoadError("");
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const upsert = (lead: LeadWithMessages) =>
    setData((d) => (d ? { ...d, leads: d.leads.some((l) => l.id === lead.id) ? d.leads.map((l) => (l.id === lead.id ? lead : l)) : [lead, ...d.leads] } : d));

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, data?.leads.filter((l) => t.statuses.includes(l.status)).length ?? 0])) as Record<Tab, number>, [data]);
  const visible = data?.leads.filter((l) => TABS.find((t) => t.id === tab)!.statuses.includes(l.status)) ?? [];
  const selected = data?.leads.find((l) => l.id === selectedId) ?? null;

  const addStep = (t: string) => setSteps((s) => [...s.slice(-5), t]);

  /** Writes (or rewrites) a lead's emails. Throws with the job's error; a partial result is still shown. */
  async function draft(lead: LeadWithMessages, extraNotes?: string) {
    const r = await runJob(`/api/admin/outreach/leads/${lead.id}/draft`, { notes: extraNotes || undefined }, addStep);
    if (r.lead) upsert(r.lead);
    if (r.error || !r.lead) throw new Error(r.error ?? "Something went wrong. Try again.");
    return r.lead;
  }

  async function findBrands() {
    setFindError("");
    setFinding(true);
    setSteps([]);
    abort.current = new AbortController();
    const total = Number(count);
    try {
      for (let i = 1; i <= total; i++) {
        addStep(`Brand ${i} of ${total}`);
        // One job finds the brand, checks the contact and drafts the emails.
        const r = await runJob("/api/admin/outreach/discover", { category, notes: notes || undefined }, addStep, abort.current.signal);
        if (r.lead) {
          upsert(r.lead);
          setTab("review");
          setSelectedId((id) => id ?? r.lead!.id);
        }
        if (r.error) throw new Error(r.error);
      }
      addStep("Done. Review the drafts below.");
    } catch (e) {
      if ((e as Error).name === "AbortError") addStep("Stopped. A brand already being researched still finishes and shows up here.");
      else setFindError((e as Error).message);
    } finally {
      setFinding(false);
      abort.current = null;
      void load();
    }
  }

  const setup = data?.setup;
  const missing = setup
    ? [
        !setup.database && "the database (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)",
        setup.database && !setup.tables && "the outreach tables: run supabase/outreach.sql in the Supabase SQL editor",
        !setup.anthropic && "ANTHROPIC_API_KEY (research uses Anthropic's web search, which OpenRouter doesn't run)",
        !setup.mailbox && "the Zoho mailbox (OUTREACH_EMAIL_USER and OUTREACH_EMAIL_PASSWORD, a Zoho app password)",
        !setup.mailingAddress && "MAILING_ADDRESS (required in every email by Canada's anti-spam law)",
      ].filter((x): x is string => Boolean(x))
    : [];

  return (
    <div className="max-w-7xl">
      <h1 className="display text-3xl md:text-4xl">Brand outreach</h1>
      <p className="mt-2 max-w-2xl text-[0.92rem] text-ink/70">
        Find brands that fit, check their published partnership contact, and send a personal intro from {setup?.mailboxAddress || "our Zoho inbox"} with the media kit attached. Nothing goes out until you press Send; follow-ups stop on their own when a brand replies.
      </p>

      {loadError && (
        <p className="mt-6 text-[0.85rem] text-alert" role="alert">
          {loadError}
        </p>
      )}

      {(missing.length > 0 || (data && !data.statsFilled)) && (
        <div className="mt-6 space-y-2 rounded-2xl bg-white/70 p-5 text-[0.85rem] ring-1 ring-champagne/60">
          {missing.length > 0 && (
            <>
              <p className="font-medium">Still to set up:</p>
              <ul className="list-disc space-y-1 pl-5 text-ink/80">
                {missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </>
          )}
          {data && !data.statsFilled && (
            <p className="text-ink/80">
              <strong>The media kit has no numbers yet.</strong> Brands look for followers, reach and engagement first. Fill in the stats in content/media-kit.json before sending.{" "}
              <a href="/media-kit.pdf" target="_blank" rel="noreferrer" className="text-link">
                Preview the PDF
              </a>
            </p>
          )}
        </div>
      )}

      {data && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.82rem] text-stone">
          {TABS.map((t) => (
            <span key={t.id}>
              <strong className="text-ink">{counts[t.id]}</strong> {t.label.toLowerCase()}
            </span>
          ))}
          <span>
            <strong className="text-ink">
              {data.sentToday}/{data.dailyLimit}
            </strong>{" "}
            emails sent today
          </span>
          <a href="/media-kit.pdf" target="_blank" rel="noreferrer" className="text-link">
            Media kit PDF
          </a>
        </div>
      )}

      <div className="mt-8 grid gap-8 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Section title="Find brands">
            <Segmented label="Category" value={category} options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} onChange={setCategory} />
            <p className="-mt-2 text-[0.72rem] text-stone">{CATEGORIES.find((c) => c.id === category)?.hint}</p>
            <Segmented label="How many" value={count} options={["1", "2", "3", "5"].map((n) => ({ value: n, label: n }))} onChange={setCount} />
            <TextArea label="Notes (optional)" value={notes} onChange={setNotes} rows={3} placeholder="Canadian brands · something for our Japan trip content · no big airlines" />
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-gloss btn-sm" disabled={finding || !setup?.anthropic || !setup?.tables} onClick={findBrands}>
                {finding ? "Researching…" : "Find brands"}
              </button>
              {finding && (
                <button type="button" className="text-[0.78rem] text-stone underline underline-offset-4" onClick={() => abort.current?.abort()}>
                  Stop
                </button>
              )}
            </div>
            {(finding || steps.length > 0) && (
              <ul className="space-y-0.5 text-[0.75rem] text-stone" aria-live="polite">
                {steps.map((s, i) => (
                  <li key={i} className="truncate">
                    {s}
                  </li>
                ))}
              </ul>
            )}
            {finding && <p className="text-[0.72rem] text-stone">Each brand takes a minute or two: it searches, reads the brand&rsquo;s site and checks the contact.</p>}
            {findError && (
              <p className="text-[0.82rem] text-alert" role="alert">
                {findError}
              </p>
            )}
          </Section>

          <div>
            <div className="no-scrollbar flex gap-1 overflow-x-auto" role="tablist" aria-label="Leads">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[0.78rem] font-medium ring-1 transition-colors ${tab === t.id ? "bg-ink text-linen ring-ink" : "bg-white text-ink/75 ring-rule hover:text-ink"}`}
                >
                  {t.label} {counts[t.id] > 0 && <span className="opacity-70">{counts[t.id]}</span>}
                </button>
              ))}
            </div>
            <ul className="mt-3 divide-y divide-rule overflow-hidden rounded-2xl bg-white/70 ring-1 ring-white">
              {!data && !loadError && <li className="px-4 py-3 text-[0.85rem] text-stone">Loading…</li>}
              {data && visible.length === 0 && <li className="px-4 py-3 text-[0.85rem] text-stone">{tab === "review" ? "Nothing to review. Find some brands above." : "Nothing here yet."}</li>}
              {visible.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => setSelectedId(l.id)} aria-current={l.id === selectedId ? "true" : undefined} className={`block w-full px-4 py-3 text-left ${l.id === selectedId ? "bg-white" : "hover:bg-white/60"}`}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[0.88rem] font-medium text-ink">{l.name}</span>
                      <span className="shrink-0 text-[0.68rem] text-stone">{STATUS_LABEL[l.status]}</span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 truncate text-[0.74rem] text-stone">
                      <span aria-hidden className={l.contact_verified ? "text-ok" : "text-alert"}>
                        ●
                      </span>
                      {categoryLabel(l.category)} · {l.contact_email ?? "no contact yet"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="min-w-0">
          {selected ? (
            <LeadView key={selected.id} lead={selected} setup={setup} onChange={upsert} onRemoved={(id) => {
                setSelectedId(null);
                setData((d) => (d ? { ...d, leads: d.leads.filter((l) => l.id !== id) } : d));
              }} onSent={load} redraft={draft} />
          ) : (
            <p className="text-[0.9rem] text-stone">Pick a brand to review its email.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function LeadView({
  lead,
  setup,
  onChange,
  onRemoved,
  onSent,
  redraft,
}: {
  lead: LeadWithMessages;
  setup?: Setup;
  onChange: (l: LeadWithMessages) => void;
  onRemoved: (id: string) => void;
  onSent: () => void;
  redraft: (lead: LeadWithMessages, notes?: string) => Promise<LeadWithMessages>;
}) {
  const msg = (k: MessageKind) => lead.messages.find((m) => m.kind === k);
  const [subject, setSubject] = useState(msg("intro")?.subject ?? "");
  const [bodies, setBodies] = useState<Record<MessageKind, string>>({ intro: msg("intro")?.body ?? "", followup1: msg("followup1")?.body ?? "", followup2: msg("followup2")?.body ?? "" });
  const [email, setEmail] = useState(lead.contact_email ?? "");
  const [source, setSource] = useState(lead.contact_source_url ?? "");
  const [leadNotes, setLeadNotes] = useState(lead.notes ?? "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // A redraft or send replaces the lead: pick up its new text.
  useEffect(() => {
    setSubject(msg("intro")?.subject ?? "");
    setBodies({ intro: msg("intro")?.body ?? "", followup1: msg("followup1")?.body ?? "", followup2: msg("followup2")?.body ?? "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead.messages.map((m) => m.updated_at + m.status).join()]);

  const intro = msg("intro");
  const editable = ["suggested", "ready"].includes(lead.status);
  const textDirty = editable && intro && (subject !== intro.subject || (["intro", "followup1", "followup2"] as MessageKind[]).some((k) => bodies[k] !== (msg(k)?.body ?? "")));
  const contactDirty = email.trim() !== (lead.contact_email ?? "") || source.trim() !== (lead.contact_source_url ?? "");
  const placeholders = /\[[^\]]{2,}\]/.test(subject + bodies.intro);

  async function run(label: string, fn: () => Promise<void>) {
    setBusy(label);
    setError("");
    setInfo("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy("");
    }
  }

  const patch = (body: object) => jsonFetch<{ lead: LeadWithMessages }>(`/api/admin/outreach/leads/${lead.id}`, { method: "PATCH", body: JSON.stringify(body) }).then((r) => (onChange(r.lead), r.lead));

  const saveText = () =>
    patch({
      messages: [
        { kind: "intro", subject, body: bodies.intro },
        { kind: "followup1", body: bodies.followup1 },
        { kind: "followup2", body: bodies.followup2 },
      ],
    });

  return (
    <article className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-[0.62rem] text-bronze">
            {categoryLabel(lead.category)} · {STATUS_LABEL[lead.status]}
          </p>
          <h2 className="display mt-1 text-2xl">{lead.name}</h2>
          <a href={lead.website} target="_blank" rel="noreferrer" className="text-link text-[0.82rem]">
            {lead.domain}
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          {editable && (
            <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("skip", () => patch({ status: "skipped" }).then(() => {}))}>
              Skip
            </button>
          )}
          {lead.status === "sent" && (
            <>
              <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("replied", () => patch({ status: "replied" }).then(() => {}))}>
                Mark replied
              </button>
              <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("declined", () => patch({ status: "declined" }).then(() => {}))}>
                Mark declined
              </button>
            </>
          )}
          {lead.status === "skipped" && (
            <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("restore", () => patch({ status: "ready" }).then(() => {}))}>
              Back to review
            </button>
          )}
          {!lead.messages.some((m) => m.status === "sent") && (
            <button
              type="button"
              className="text-[0.75rem] text-stone hover:text-alert"
              disabled={!!busy}
              onClick={() =>
                confirm(`Delete ${lead.name}? It could be suggested again later.`) &&
                run("delete", async () => {
                  await jsonFetch(`/api/admin/outreach/leads/${lead.id}`, { method: "DELETE" });
                  onRemoved(lead.id);
                })
              }
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <Card title="Why they fit">
        <p className="text-[0.9rem] leading-relaxed">{lead.why_fit}</p>
        {lead.hook && <p className="mt-2 text-[0.85rem] text-ink/80">Hook: {lead.hook}</p>}
        {lead.pitch_service && <p className="mt-1 text-[0.85rem] text-ink/80">Pitch: {lead.pitch_service}</p>}
      </Card>

      <Card title="Contact">
        <div className="flex flex-wrap items-center gap-2 text-[0.85rem]">
          <span className={`rounded-full px-2.5 py-0.5 text-[0.72rem] font-medium ${lead.contact_verified ? "bg-ok/15 text-ok" : "bg-alert/10 text-alert"}`}>{lead.contact_verified ? "Checked" : "Not confirmed"}</span>
          {lead.contact_name && <span>{lead.contact_name}</span>}
          {lead.contact_role && <span className="text-stone">{lead.contact_role}</span>}
        </div>
        {lead.verify_note && <p className="mt-2 text-[0.8rem] text-stone">{lead.verify_note}</p>}
        {editable ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <TextField label="Email" value={email} onChange={setEmail} placeholder="partnerships@brand.com" />
            <TextField label="Where it's published" value={source} onChange={setSource} placeholder="https://brand.com/press" />
          </div>
        ) : (
          <p className="mt-2 text-[0.85rem]">{lead.contact_email}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[0.8rem]">
          {lead.contact_source_url && (
            <a href={lead.contact_source_url} target="_blank" rel="noreferrer" className="text-link">
              Open the source page
            </a>
          )}
          {editable && contactDirty && (
            <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("contact", () => patch({ contact_email: email.trim(), contact_source_url: source.trim() }).then(() => {}))}>
              {busy === "contact" ? "Checking…" : "Save and check"}
            </button>
          )}
          {editable && !contactDirty && !lead.contact_verified && lead.contact_email && lead.contact_source_url && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={!!busy}
              onClick={() =>
                confirm(`Confirm that ${lead.contact_email} is published on the source page for partnership or press inquiries?\n\nCanada's anti-spam law only lets us email addresses a business publishes for this.`) &&
                run("confirm", () => patch({ confirmContact: true }).then(() => {}))
              }
            >
              I checked: it&rsquo;s published there
            </button>
          )}
        </div>
      </Card>

      {editable && !intro && (
        <Card title="Email">
          <p className="text-[0.88rem] text-stone">No draft yet.</p>
          <button type="button" className="btn btn-gloss btn-sm mt-3" disabled={!!busy} onClick={() => run("draft", () => redraft(lead).then(onChange))}>
            {busy === "draft" ? "Writing…" : "Write the email"}
          </button>
        </Card>
      )}

      {intro && editable && (
        <Card title="Email">
          <div className="space-y-4">
            <TextField label="Subject" value={subject} onChange={setSubject} max={120} />
            <TextArea label="Intro" value={bodies.intro} onChange={(v) => setBodies((b) => ({ ...b, intro: v }))} rows={11} hint={`${bodies.intro.trim().split(/\s+/).filter(Boolean).length} words`} />
            <TextArea label={KIND_LABEL.followup1} value={bodies.followup1} onChange={(v) => setBodies((b) => ({ ...b, followup1: v }))} rows={4} hint="Leave empty to skip" />
            <TextArea label={KIND_LABEL.followup2} value={bodies.followup2} onChange={(v) => setBodies((b) => ({ ...b, followup2: v }))} rows={3} hint="Leave empty to skip" />
            <p className="text-[0.75rem] text-stone">
              Added automatically: our footer (names, mailing address, a link to Work with us and an opt-out link) and the{" "}
              <a href="/media-kit.pdf" target="_blank" rel="noreferrer" className="text-link">
                media kit PDF
              </a>{" "}
              on the intro. Follow-ups go in the same thread and stop if they reply.
            </p>
            {placeholders && <p className="text-[0.8rem] text-alert">Fill in the [placeholders] before sending.</p>}
            <TextArea label="Notes for a rewrite (optional)" value={leadNotes} onChange={setLeadNotes} rows={2} placeholder="Mention we stayed at their Banff property in 2025 · shorter · warmer" />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-gloss btn-sm"
                disabled={!!busy || !lead.contact_verified || placeholders || !subject.trim() || !bodies.intro.trim()}
                title={!lead.contact_verified ? "Confirm the contact first" : undefined}
                onClick={() =>
                  confirm(`Send this to ${lead.contact_email} from ${setup?.mailboxAddress || "our inbox"}, with the media kit attached?\n\nFollow-ups go out on day ${FOLLOW_UP_DAYS.followup1} and day ${FOLLOW_UP_DAYS.followup2} unless they reply.`) &&
                  run("send", async () => {
                    if (textDirty) await saveText();
                    const r = await jsonFetch<{ lead: LeadWithMessages }>(`/api/admin/outreach/leads/${lead.id}/send`, { method: "POST" });
                    onChange(r.lead);
                    onSent();
                  })
                }
              >
                {busy === "send" ? "Sending…" : "Send"}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={!!busy || !setup?.testAddress}
                title={!setup?.testAddress ? "Set INQUIRY_TO_EMAIL to receive tests" : undefined}
                onClick={() =>
                  run("test", async () => {
                    if (textDirty) await saveText();
                    await jsonFetch(`/api/admin/outreach/leads/${lead.id}/test`, { method: "POST" });
                    setInfo("Test sent to our own inbox.");
                  })
                }
              >
                {busy === "test" ? "Sending test…" : "Send test to me"}
              </button>
              {textDirty && (
                <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => run("save", () => saveText().then(() => setInfo("Saved.")))}>
                  {busy === "save" ? "Saving…" : "Save"}
                </button>
              )}
              <button
                type="button"
                className="text-[0.78rem] text-stone underline underline-offset-4"
                disabled={!!busy}
                onClick={() =>
                  (!textDirty || confirm("Rewrite the emails? Your edits will be replaced.")) &&
                  run("draft", async () => {
                    if (leadNotes !== (lead.notes ?? "")) await patch({ notes: leadNotes });
                    onChange(await redraft(lead, leadNotes));
                  })
                }
              >
                {busy === "draft" ? "Rewriting…" : "Rewrite"}
              </button>
            </div>
          </div>
        </Card>
      )}

      {intro && !editable && (
        <Card title="Emails">
          <ol className="space-y-4">
            {lead.messages.map((m) => (
              <SentMessage key={m.id} m={m} subject={m.kind === "intro" ? m.subject : `Re: ${intro.subject}`} />
            ))}
          </ol>
        </Card>
      )}

      {error && (
        <p className="text-[0.85rem] text-alert" role="alert">
          {error}
        </p>
      )}
      {info && (
        <p className="text-[0.85rem] text-ok" role="status">
          {info}
        </p>
      )}
    </article>
  );
}

function SentMessage({ m, subject }: { m: OutreachMessage; subject: string }) {
  const when =
    m.status === "sent"
      ? `Sent ${fmtDate(m.sent_at)}`
      : m.status === "scheduled"
        ? `Goes out ${fmtDate(m.send_after)} unless they reply`
        : m.status === "cancelled"
          ? "Not sent"
          : m.status === "failed"
            ? `Failed: ${m.error ?? "unknown error"}`
            : m.status === "sending"
              ? "Sending…"
              : "Draft";
  return (
    <li className="rounded-xl bg-white/70 p-4 ring-1 ring-rule">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[0.8rem] font-semibold">{KIND_LABEL[m.kind]}</p>
        <p className={`text-[0.75rem] ${m.status === "failed" ? "text-alert" : "text-stone"}`}>{when}</p>
      </div>
      <p className="mt-1 text-[0.82rem] text-stone">{subject}</p>
      <p className="mt-2 whitespace-pre-line text-[0.86rem] leading-relaxed">{m.body || "(empty: skipped)"}</p>
    </li>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white/70 p-5 ring-1 ring-white">
      <h3 className="mb-3 text-[0.8rem] font-semibold uppercase tracking-wide text-ink/80">{title}</h3>
      {children}
    </section>
  );
}
