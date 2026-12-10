"use client";

import { useEffect, useState } from "react";
import { site } from "@/content/site";

const decode = (encoded: string) => atob(encoded).split("").reverse().join("");

/**
 * Renders the contact email as a mailto link, but only after the page loads in the browser.
 * The server HTML holds a placeholder, so scrapers reading the page source never see the address.
 */
export function ProtectedEmail({ className, placeholder = "Loading email…" }: { className?: string; placeholder?: string }) {
  const [email, setEmail] = useState<string | null>(null);
  useEffect(() => setEmail(decode(site.contactEmailEncoded)), []);

  if (!email) return <span className={className}>{placeholder}</span>;
  return (
    <a href={`mailto:${email}`} className={className}>
      {email}
    </a>
  );
}
