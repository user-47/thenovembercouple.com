"use client";

import { Children, useId, useRef, useState } from "react";

/**
 * Shows the first `initial` children and a button for the rest. Hidden items are still
 * rendered (just `hidden`), so they stay in the page for search engines and Ctrl+F after opening.
 */
export function ShowMore({
  children,
  initial,
  className = "",
  moreLabel,
  lessLabel = "Show fewer",
}: {
  children: React.ReactNode;
  initial: number;
  className?: string;
  moreLabel: string;
  lessLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);

  return (
    <>
      <div id={id} ref={ref} className={className}>
        {items.map((child, i) => (
          <div key={i} className={!open && i >= initial ? "hidden" : "contents"}>
            {child}
          </div>
        ))}
      </div>
      {items.length > initial && (
        <div className="mt-10 text-center">
          <button
            type="button"
            className="btn btn-ghost"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => {
              if (open) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              setOpen((v) => !v);
            }}
          >
            {open ? lessLabel : moreLabel}
          </button>
        </div>
      )}
    </>
  );
}
