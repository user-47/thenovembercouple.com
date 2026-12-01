"use client";

import { useId, useState } from "react";

/** Email sign-up. `onDark` gives the white pill field and champagne gloss button used on dark panels. */
export function NewsletterForm({ tone = "light" }: { tone?: "light" | "onDark" }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const id = useId();
  const dark = tone === "onDark";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("loading");
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), website: form.get("website") }),
    }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (res?.ok) {
      setState("done");
      setMessage("Almost there. Check your inbox to confirm.");
    } else {
      setState("error");
      setMessage(json?.error ?? "Something went wrong. Please try again.");
    }
  }

  if (state === "done")
    return (
      <p role="status" className={`mt-6 text-sm ${dark ? "text-champagne" : "text-espresso"}`}>
        {message}
      </p>
    );

  return (
    <>
      <form onSubmit={onSubmit} className={`mt-6 flex gap-3 ${dark ? "flex-col sm:flex-row" : ""}`}>
        <label className="sr-only" htmlFor={id}>
          Email
        </label>
        <input id={id} name="email" type="email" required placeholder="Your email address" className={dark ? "field-pill" : "field"} />
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <button className={`btn ${dark ? "btn-gloss min-h-12 px-8" : "btn-primary btn-sm"}`} disabled={state === "loading"}>
          {state === "loading" ? "…" : dark ? "Count me in" : "Join"}
        </button>
      </form>
      {state === "error" && (
        <p role="alert" className={`mt-3 text-xs ${dark ? "text-champagne" : "text-alert"}`}>
          {message}
        </p>
      )}
    </>
  );
}
