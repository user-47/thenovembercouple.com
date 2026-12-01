"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Range } from "@/components/admin/controls";
import type { Photo } from "@/lib/studio/draw";
import { library } from "@/lib/studio/library";

/** Choose a photo from the library or upload one, then fine-tune zoom and position. */
export function PhotoPicker({ label, value, onChange, allowNone = false }: { label: string; value: Photo | null; onChange: (p: Photo | null) => void; allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    onChange({ src: URL.createObjectURL(file), x: 0.5, y: 0.5, zoom: 1 });
    e.target.value = "";
  }

  return (
    <div className="space-y-3">
      <p className="text-[0.8rem] font-medium text-ink/80">{label}</p>
      <div className="flex items-center gap-3">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-taupe/60 ring-1 ring-white">
          {value && (
            // eslint-disable-next-line @next/next/no-img-element -- may be a local upload (blob: URL)
            <img src={value.src} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>
            Library
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => fileRef.current?.click()}>
            Upload
          </button>
          {allowNone && value && (
            <button type="button" className="text-[0.78rem] text-stone underline underline-offset-4" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
        </div>
      </div>
      {value && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Range label="Zoom" value={value.zoom} min={1} max={2.5} step={0.01} onChange={(zoom) => onChange({ ...value, zoom })} format={(v) => `${v.toFixed(2)}×`} />
          <Range label="Left ↔ right" value={value.x} min={0} max={1} step={0.01} onChange={(x) => onChange({ ...value, x })} format={(v) => `${Math.round(v * 100)}%`} />
          <Range label="Up ↕ down" value={value.y} min={0} max={1} step={0.01} onChange={(y) => onChange({ ...value, y })} format={(v) => `${Math.round(v * 100)}%`} />
        </div>
      )}
      {open && (
        <LibraryDialog
          onClose={() => setOpen(false)}
          onPick={(src) => {
            onChange({ src, x: 0.5, y: 0.5, zoom: 1 });
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function LibraryDialog({ onClose, onPick }: { onClose: () => void; onPick: (src: string) => void }) {
  const [shape, setShape] = useState<"all" | "landscape" | "portrait">("all");
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const photos = library.filter((p) => shape === "all" || (shape === "landscape" ? p.width > p.height : p.height >= p.width));

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto max-h-[86vh] w-[min(960px,94vw)] overflow-hidden rounded-3xl bg-linen p-0 text-ink shadow-2xl backdrop:bg-espresso/60 backdrop:backdrop-blur-sm">
      <div className="flex items-center justify-between gap-4 border-b border-rule px-6 py-4">
        <p className="display text-xl">Photo library</p>
        <div className="flex items-center gap-2">
          {(["all", "landscape", "portrait"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setShape(s)} className={`rounded-full px-3 py-1 text-[0.78rem] capitalize ${shape === s ? "bg-ink text-linen" : "text-ink/70 hover:bg-taupe/50"}`}>
              {s}
            </button>
          ))}
          <button type="button" onClick={onClose} className="ml-2 grid h-9 w-9 place-items-center rounded-full hover:bg-taupe/50" aria-label="Close">
            ×
          </button>
        </div>
      </div>
      <ul className="grid max-h-[70vh] grid-cols-3 gap-2 overflow-y-auto p-4 sm:grid-cols-4 md:grid-cols-6">
        {photos.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p.src)} className="group relative block aspect-square w-full overflow-hidden rounded-xl ring-champagne focus-visible:ring-4">
              <Image src={p.src} alt={p.alt || p.id} fill sizes="160px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
