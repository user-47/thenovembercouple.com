"use client";

import { DateField, ListField, Range, Section, Segmented, TextArea, TextField, Toggle } from "@/components/admin/controls";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { CHIP_SIZE, LOGO_SIZE, NUDGE_MAX, TEXT_SIZE, type LogoLayout, type LogoPlace, type Photo, type TextAlign, type TextLayout, type TextPosition, type Theme } from "@/lib/studio/draw";
import { FONT_SETS, type FontId } from "@/lib/studio/fonts";
import { PLATFORM_LINE, SKILL_LINE, type GiveawayDraft } from "@/lib/studio/templates/giveaway";
import { VARIANT_EYEBROW, type QuestionDraft, type QuestionVariant } from "@/lib/studio/templates/question";
import type { EndDraft, PhotoDraft, TextDraft } from "@/lib/studio/templates/slides";
import type { ThumbnailDraft } from "@/lib/studio/templates/thumbnail";

/** The editing panels for each design, shared by the single-card tools and the carousel builder. */

type Editor<T> = { d: T; update: (patch: Partial<T>) => void };
/**
 * When `theme` is set (inside a carousel), it applies and the per-card theme control is hidden.
 * `ownBackground`: the slide chose its own background, so an empty photo isn't filled in from the carousel.
 */
type Themed = { theme?: Theme; ownBackground?: boolean };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Dragging right moves the photo right, which means a smaller focal x. */
export const nudge = (p: Photo | null, dx: number, dy: number): Photo | null => (p ? { ...p, x: clamp(p.x - dx * 1.6), y: clamp(p.y - dy * 1.6) } : p);

/** Font set buttons, each showing its own typeface. `allowDefault` adds "Default" (follow the carousel). */
export function FontPicker({ label, value, onChange, allowDefault = false }: { label: string; value: FontId | undefined; onChange: (v: FontId | undefined) => void; allowDefault?: boolean }) {
  const options: { id: FontId | undefined; label: string; hint: string; family?: string }[] = [
    ...(allowDefault ? [{ id: undefined, label: "Default", hint: "Same as the carousel" }] : []),
    ...FONT_SETS.map((f) => ({ id: f.id, label: f.label, hint: f.hint, family: `var(${f.display})` })),
  ];
  const current = allowDefault ? value : (value ?? "signature");
  return (
    <div className="space-y-1.5" role="radiogroup" aria-label={label}>
      <p className="text-[0.8rem] font-medium text-ink/80">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button
            key={o.id ?? "default"}
            type="button"
            role="radio"
            aria-checked={current === o.id}
            onClick={() => onChange(o.id)}
            className={`rounded-xl px-3 py-2 text-left ring-1 transition-shadow ${current === o.id ? "bg-white ring-2 ring-champagne" : "bg-white/60 ring-ink/15 hover:ring-champagne/70"}`}
          >
            <span className="block text-[1.05rem] font-semibold leading-tight text-ink" style={o.family ? { fontFamily: o.family } : undefined}>
              {o.label}
            </span>
            <span className="block text-[0.68rem] text-stone">{o.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const POSITIONS: { value: TextPosition; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "middle", label: "Middle" },
  { value: "bottom", label: "Bottom" },
];

/**
 * Typeface, size and placement of a design's text. Only the options a design supports are shown;
 * anything not set uses the design's own default, so untouched designs look exactly as before.
 */
export function TextLayoutSection({
  value,
  onChange,
  defaultPosition,
  defaultAlign = "left",
  positions = true,
  align = false,
  inCarousel = false,
  chip = false,
  note,
}: {
  value: TextLayout | undefined;
  onChange: (v: TextLayout) => void;
  defaultPosition: TextPosition;
  defaultAlign?: TextAlign;
  positions?: boolean;
  align?: boolean;
  inCarousel?: boolean;
  /** The design has a label chip with text in it, so show its size control. */
  chip?: boolean;
  note?: string;
}) {
  const v = value ?? {};
  const set = (p: Partial<TextLayout>) => onChange({ ...v, ...p });
  const nudge = v.nudge ?? 0;
  const changed = v.size !== undefined || v.position !== undefined || v.nudge !== undefined || v.align !== undefined || v.chip !== undefined;
  return (
    <Section title="Text style">
      <FontPicker label="Typeface" value={v.font} onChange={(font) => set({ font })} allowDefault={inCarousel} />
      <Range label="Text size" value={v.size ?? 1} min={TEXT_SIZE.min} max={TEXT_SIZE.max} step={0.05} onChange={(size) => set({ size })} format={(x) => `${Math.round(x * 100)}%`} />
      {chip && (
        <Range label="Label chip size" value={v.chip ?? 1} min={CHIP_SIZE.min} max={CHIP_SIZE.max} step={0.05} onChange={(c) => set({ chip: c })} format={(x) => `${Math.round(x * 100)}%`} />
      )}
      {positions && <Segmented label="Position" value={v.position ?? defaultPosition} onChange={(position) => set({ position })} options={POSITIONS} />}
      <Range
        label="Fine-tune up or down"
        value={nudge}
        min={-NUDGE_MAX}
        max={NUDGE_MAX}
        step={0.005}
        onChange={(n) => set({ nudge: Math.abs(n) < 0.004 ? 0 : n })}
        format={(x) => (Math.abs(x) < 0.004 ? "centred" : `${x < 0 ? "up" : "down"} ${Math.round(Math.abs(x) * 100)}%`)}
      />
      {align && (
        <Segmented
          label="Alignment"
          value={v.align ?? defaultAlign}
          onChange={(a) => set({ align: a })}
          options={[
            { value: "left", label: "Left" },
            { value: "center", label: "Centre" },
          ]}
        />
      )}
      {note && <p className="text-[0.72rem] text-stone">{note}</p>}
      {changed && (
        <button type="button" className="text-[0.78rem] text-stone underline underline-offset-4 hover:text-ink" onClick={() => onChange({ font: v.font })}>
          Reset size and position
        </button>
      )}
    </Section>
  );
}

const LOGO_SPOTS: { value: LogoPlace; label: string }[] = [
  { value: "top-left", label: "Top left" },
  { value: "top-center", label: "Top centre" },
  { value: "top-right", label: "Top right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "inline", label: "With the text" },
  { value: "bottom-right", label: "Bottom right" },
];

/**
 * The TNC emblem on a design: show or hide, size, and where it sits.
 * `show`/`onShow` are separate because some designs already keep their own on/off setting.
 */
export function LogoSection({
  value,
  onChange,
  show,
  onShow,
  defaultPlace,
  allowInline = false,
}: {
  value: LogoLayout | undefined;
  onChange: (v: LogoLayout) => void;
  show: boolean;
  onShow: (v: boolean) => void;
  defaultPlace: LogoPlace;
  allowInline?: boolean;
}) {
  const v = value ?? {};
  const place = v.place ?? defaultPlace;
  const spots = LOGO_SPOTS.filter((o) => allowInline || o.value !== "inline");
  return (
    <Section title="Logo">
      <Toggle label="Show the TNC logo" checked={show} onChange={onShow} />
      {show && (
        <>
          <Range label="Logo size" value={v.size ?? 1} min={LOGO_SIZE.min} max={LOGO_SIZE.max} step={0.05} onChange={(size) => onChange({ ...v, size })} format={(x) => `${Math.round(x * 100)}%`} />
          <div className="space-y-1.5" role="radiogroup" aria-label="Logo position">
            <p className="text-[0.8rem] font-medium text-ink/80">Position</p>
            <div className="grid grid-cols-3 gap-2">
              {spots.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={place === o.value}
                  onClick={() => onChange({ ...v, place: o.value })}
                  className={`rounded-xl px-2 py-2 text-[0.75rem] font-medium ring-1 transition-shadow ${place === o.value ? "bg-white text-ink ring-2 ring-champagne" : "bg-white/60 text-ink/80 ring-ink/15 hover:ring-champagne/70"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          {(v.size !== undefined || v.place !== undefined) && (
            <button type="button" className="text-[0.78rem] text-stone underline underline-offset-4 hover:text-ink" onClick={() => onChange({ show: v.show })}>
              Reset logo size and position
            </button>
          )}
        </>
      )}
    </Section>
  );
}

export const THEMES: { value: Theme; label: string }[] = [
  { value: "photo", label: "Photo" },
  { value: "espresso", label: "Espresso" },
  { value: "ivory", label: "Ivory" },
];

/** `inCarousel`: the typeface can follow the carousel's. */
export function ThumbnailEditor({ d, update, inCarousel = false }: Editor<ThumbnailDraft> & { inCarousel?: boolean }) {
  return (
    <>
      <Section title="Photo or video">
        <PhotoPicker label="Background photo or video" value={d.photo} onChange={(photo) => update({ photo })} />
      </Section>
      <Section title="Text">
        <TextField label="Label chip" value={d.eyebrow} onChange={(eyebrow) => update({ eyebrow })} placeholder="e.g. Japan" max={24} />
        <TextField label="Title" value={d.title} onChange={(title) => update({ title })} max={60} />
        <TextField label="Subtitle" value={d.subtitle} onChange={(subtitle) => update({ subtitle })} max={70} hint="optional" />
      </Section>
      <Section title="Layout">
        <Segmented
          label="Text position"
          value={d.layout}
          onChange={(layout) => update({ layout })}
          options={[
            { value: "left", label: "Left" },
            { value: "bottom", label: "Bottom" },
            { value: "split", label: "Split panel" },
          ]}
        />
        {d.layout === "split" && (
          <Segmented
            label="Panel colour"
            value={d.panel}
            onChange={(panel) => update({ panel })}
            options={[
              { value: "espresso", label: "Espresso" },
              { value: "ivory", label: "Ivory" },
            ]}
          />
        )}
        {d.layout !== "split" && <Range label="Shade behind text" value={d.shade} min={0.3} max={1} step={0.01} onChange={(shade) => update({ shade })} format={(v) => `${Math.round(v * 100)}%`} />}
        <Toggle label="Champagne accent line" checked={d.accent} onChange={(accent) => update({ accent })} />
      </Section>
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.emblem} onShow={(emblem) => update({ emblem })} defaultPlace="top-right" />
      <TextLayoutSection
        value={d.textLayout}
        onChange={(textLayout) => update({ textLayout })}
        defaultPosition={d.layout === "bottom" ? "bottom" : "middle"}
        positions={d.layout !== "split"}
        align={d.layout === "bottom"}
        inCarousel={inCarousel}
        chip={Boolean(d.eyebrow.trim())}
        note={d.layout === "split" ? "With the split panel, the text sits in the panel; size and fine-tune still apply." : d.layout === "left" ? "Alignment is available with the Bottom layout." : undefined}
      />
    </>
  );
}

function BackgroundSection({ d, update, theme, ownBackground = false }: Editor<{ theme: Theme; photo: Photo | null }> & Themed) {
  const t = theme ?? d.theme;
  if (theme && t !== "photo") return null;
  return (
    <Section title="Look">
      {!theme && <Segmented label="Background" value={d.theme} onChange={(v) => update({ theme: v })} options={THEMES} />}
      {t === "photo" && (
        <PhotoPicker
          label={!theme || ownBackground ? "Background photo or video" : "Background photo or video (leave empty to reuse the carousel's first photo)"}
          value={d.photo}
          onChange={(photo) => update({ photo })}
          allowNone={Boolean(theme) && !ownBackground}
        />
      )}
    </Section>
  );
}

export function GiveawayEditor({ d, update, theme, ownBackground }: Editor<GiveawayDraft> & Themed) {
  return (
    <>
      <BackgroundSection d={d} update={update} theme={theme} ownBackground={ownBackground} />
      <Section title="Prize">
        <TextField label="Headline" value={d.headline} onChange={(headline) => update({ headline })} max={20} />
        <TextField label="Prize" value={d.prize} onChange={(prize) => update({ prize })} max={70} />
        <TextArea label="Details" value={d.details} onChange={(details) => update({ details })} rows={2} hint="optional" />
      </Section>
      <Section title="How to enter">
        <ListField label="Step" items={d.steps} onChange={(steps) => update({ steps })} max={4} />
      </Section>
      <Section title="Dates & rules">
        <div className="grid grid-cols-2 gap-3">
          <DateField label="Ends" value={d.deadline} onChange={(deadline) => update({ deadline })} />
          <TextField label="Time" value={d.deadlineNote} onChange={(deadlineNote) => update({ deadlineNote })} />
        </div>
        <TextField label="Who can enter" value={d.eligibility} onChange={(eligibility) => update({ eligibility })} />
        <TextField label="Rules link" value={d.rules} onChange={(rules) => update({ rules })} />
        <Toggle label="Skill-testing question" hint={`Usually required for Canadian giveaways. Adds: “${SKILL_LINE}”`} checked={d.skillTesting} onChange={(skillTesting) => update({ skillTesting })} />
        <Toggle label="Instagram release line" hint={`Required by Instagram. Adds: “${PLATFORM_LINE}”`} checked={d.platformLine} onChange={(platformLine) => update({ platformLine })} />
      </Section>
      <Section title="Partnership">
        <TextField label="Partner name" value={d.partner} onChange={(partner) => update({ partner })} hint="only if real" />
        <Toggle label="Paid or gifted partnership (#ad)" checked={d.partnered} onChange={(partnered) => update({ partnered })} />
      </Section>
      <TextLayoutSection value={d.textLayout} onChange={(textLayout) => update({ textLayout })} defaultPosition="middle" inCarousel={Boolean(theme)} />
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.logo?.show ?? true} onShow={(show) => update({ logo: { ...d.logo, show } })} defaultPlace="inline" allowInline />
      <p className="px-1 text-[0.72rem] leading-relaxed text-stone">
        Not legal advice. Contest rules differ by province (Quebec has extra requirements); check the full rules with a lawyer before your first giveaway.
      </p>
    </>
  );
}

export function QuestionEditor({ d, update, theme, inCarousel = false }: Editor<QuestionDraft> & Themed & { inCarousel?: boolean }) {
  const setVariant = (variant: QuestionVariant) => update({ variant, eyebrow: VARIANT_EYEBROW[variant] });
  return (
    <>
      <Section title="Card type">
        <Segmented
          label="Type"
          value={d.variant}
          onChange={setVariant}
          options={[
            { value: "ask", label: "Ask us" },
            { value: "thisorthat", label: "This or that" },
            { value: "poll", label: "Poll" },
            { value: "answer", label: "Answer" },
          ]}
        />
        {!theme && <Segmented label="Background" value={d.theme} onChange={(v) => update({ theme: v })} options={THEMES} />}
        {(theme ?? d.theme) === "photo" && (
          <PhotoPicker label="Background photo or video" value={d.photo} onChange={(photo) => update({ photo })} />
        )}
      </Section>
      <Section title="Words">
        <TextField label={d.variant === "answer" ? "Label" : "Headline"} value={d.eyebrow} onChange={(eyebrow) => update({ eyebrow })} max={28} />
        <TextArea label="Question" value={d.question} onChange={(question) => update({ question })} rows={2} hint={d.variant === "thisorthat" ? "optional" : undefined} />
        {d.variant === "answer" && (
          <>
            <TextArea label="Our answer" value={d.answer} onChange={(answer) => update({ answer })} rows={6} />
            {!inCarousel && <TextField label="Slide number" value={d.slide} onChange={(slide) => update({ slide })} placeholder="e.g. 2/6" max={6} hint="optional" />}
          </>
        )}
        {d.variant === "poll" && <ListField label="Option" items={d.options} onChange={(options) => update({ options })} max={4} />}
        {d.variant === "thisorthat" && (
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Option A" value={d.options[0] ?? ""} onChange={(v) => update({ options: [v, d.options[1] ?? ""] })} max={24} />
            <TextField label="Option B" value={d.options[1] ?? ""} onChange={(v) => update({ options: [d.options[0] ?? "", v] })} max={24} />
          </div>
        )}
        {!inCarousel && <TextField label="Footer" value={d.footer} onChange={(footer) => update({ footer })} />}
      </Section>
      {d.variant === "thisorthat" && (
        <Section title="Option photos or videos">
          <PhotoPicker label="Option A" value={d.photoA} onChange={(photoA) => update({ photoA })} allowNone />
          <PhotoPicker label="Option B" value={d.photoB} onChange={(photoB) => update({ photoB })} allowNone />
          <p className="text-[0.72rem] text-stone">With videos in both, the background video (or Option A) sets the length and sound.</p>
        </Section>
      )}
      <TextLayoutSection value={d.textLayout} onChange={(textLayout) => update({ textLayout })} defaultPosition="middle" inCarousel={inCarousel} />
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.logo?.show ?? true} onShow={(show) => update({ logo: { ...d.logo, show } })} defaultPlace="bottom-left" />
    </>
  );
}

export function TextEditor({ d, update, theme, ownBackground }: Editor<TextDraft> & Themed) {
  return (
    <>
      <BackgroundSection d={d} update={update} theme={theme} ownBackground={ownBackground} />
      <Section title="Words">
        <TextField label="Label chip" value={d.eyebrow} onChange={(eyebrow) => update({ eyebrow })} placeholder="e.g. Tip 01" max={24} />
        <TextField label="Headline" value={d.heading} onChange={(heading) => update({ heading })} max={80} />
        <TextArea label="Text" value={d.body} onChange={(body) => update({ body })} rows={6} hint="start a line with - for a bullet" />
      </Section>
      <Section title="Photo or video in the slide">
        <PhotoPicker label="Optional photo or video above the text" value={d.inset} onChange={(inset) => update({ inset })} allowNone />
      </Section>
      <TextLayoutSection value={d.textLayout} onChange={(textLayout) => update({ textLayout })} defaultPosition="middle" align inCarousel={Boolean(theme)} chip={Boolean(d.eyebrow.trim())} />
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.logo?.show ?? false} onShow={(show) => update({ logo: { ...d.logo, show } })} defaultPlace="top-right" />
    </>
  );
}

export function PhotoSlideEditor({ d, update }: Editor<PhotoDraft>) {
  return (
    <>
      <Section title="Photo or video">
        <PhotoPicker label="Photo or video" value={d.photo} onChange={(photo) => update({ photo })} />
      </Section>
      <Section title="Words">
        <TextField label="Label chip" value={d.label} onChange={(label) => update({ label })} placeholder="e.g. Kyoto" max={30} hint="optional" />
        <TextArea label="Caption" value={d.caption} onChange={(caption) => update({ caption })} rows={2} hint="optional" />
      </Section>
      <TextLayoutSection value={d.textLayout} onChange={(textLayout) => update({ textLayout })} defaultPosition="bottom" align inCarousel chip={Boolean(d.label.trim())} />
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.emblem} onShow={(emblem) => update({ emblem })} defaultPlace="top-right" />
    </>
  );
}

export function EndEditor({ d, update, theme, ownBackground }: Editor<EndDraft> & Themed) {
  return (
    <>
      <BackgroundSection d={d} update={update} theme={theme} ownBackground={ownBackground} />
      <Section title="Words">
        <TextField label="Headline" value={d.headline} onChange={(headline) => update({ headline })} max={40} />
        <TextArea label="Message" value={d.body} onChange={(body) => update({ body })} rows={3} />
        <TextField label="Button" value={d.cta} onChange={(cta) => update({ cta })} max={32} hint="optional" />
      </Section>
      <TextLayoutSection value={d.textLayout} onChange={(textLayout) => update({ textLayout })} defaultPosition="middle" defaultAlign="center" align inCarousel={Boolean(theme)} />
      <LogoSection value={d.logo} onChange={(logo) => update({ logo })} show={d.logo?.show ?? true} onShow={(show) => update({ logo: { ...d.logo, show } })} defaultPlace="inline" allowInline />
    </>
  );
}
