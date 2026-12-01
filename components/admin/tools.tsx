"use client";

import { DateField, ListField, Range, Section, Segmented, TextArea, TextField, Toggle } from "@/components/admin/controls";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { ToolLayout, Workspace, useDraft } from "@/components/admin/Workspace";
import type { Photo, Theme } from "@/lib/studio/draw";
import { PLATFORM_LINE, SKILL_LINE, giveawayDefaults, giveawayFormats, renderGiveaway } from "@/lib/studio/templates/giveaway";
import { VARIANT_EYEBROW, questionDefaults, questionFormats, renderQuestion, type QuestionVariant } from "@/lib/studio/templates/question";
import { renderThumbnail, thumbnailDefaults, thumbnailFormats } from "@/lib/studio/templates/thumbnail";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Dragging right moves the photo right, which means a smaller focal x. */
const nudge = (p: Photo | null, dx: number, dy: number): Photo | null => (p ? { ...p, x: clamp(p.x - dx * 1.6), y: clamp(p.y - dy * 1.6) } : p);

const themes: { value: Theme; label: string }[] = [
  { value: "photo", label: "Photo" },
  { value: "espresso", label: "Espresso" },
  { value: "ivory", label: "Ivory" },
];

export function ThumbnailStudio() {
  const { draft: d, update, reset } = useDraft("thumbnail", thumbnailDefaults, (d, src) => ({ ...d, photo: { src, x: 0.5, y: 0.5, zoom: 1 } }));
  return (
    <ToolLayout
      title="Thumbnail studio"
      intro="One design, re-cropped for YouTube, Instagram, Stories and Pinterest. Keep titles to 3–5 words."
      onReset={reset}
      controls={
        <>
          <Section title="Photo">
            <PhotoPicker label="Background photo" value={d.photo} onChange={(photo) => update({ photo })} />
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
            <Toggle label="TNC emblem" checked={d.emblem} onChange={(emblem) => update({ emblem })} />
          </Section>
        </>
      }
      workspace={
        <Workspace
          tool="thumbnail"
          name={d.title}
          formats={thumbnailFormats}
          render={(ctx, f, a) => renderThumbnail(ctx, f, d, a)}
          photos={[d.photo?.src]}
          onDrag={(dx, dy) => update((s) => ({ photo: nudge(s.photo, dx, dy) }))}
          deps={d}
        />
      }
    />
  );
}

export function GiveawayStudio() {
  const { draft: d, update, reset } = useDraft("giveaway", giveawayDefaults, (d, src) => ({ ...d, theme: "photo" as Theme, photo: { src, x: 0.5, y: 0.5, zoom: 1 } }));
  return (
    <ToolLayout
      title="Giveaway cards"
      intro="Everything a fair, compliant giveaway post needs. Only name a partner if the partnership is real."
      onReset={reset}
      controls={
        <>
          <Section title="Look">
            <Segmented label="Background" value={d.theme} onChange={(theme) => update({ theme })} options={themes} />
            {d.theme === "photo" && <PhotoPicker label="Background photo" value={d.photo} onChange={(photo) => update({ photo })} />}
          </Section>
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
          <p className="px-1 text-[0.72rem] leading-relaxed text-stone">
            Not legal advice. Contest rules differ by province (Quebec has extra requirements); check the full rules with a lawyer before your first giveaway.
          </p>
        </>
      }
      workspace={
        <Workspace
          tool="giveaway"
          name={d.prize}
          formats={giveawayFormats}
          render={(ctx, f, a) => renderGiveaway(ctx, f, d, a)}
          photos={[d.theme === "photo" ? d.photo?.src : undefined]}
          onDrag={d.theme === "photo" ? (dx, dy) => update((s) => ({ photo: nudge(s.photo, dx, dy) })) : undefined}
          deps={d}
        />
      }
    />
  );
}

export function QuestionStudio() {
  const { draft: d, update, reset } = useDraft("question", questionDefaults, (d, src) => ({ ...d, theme: "photo" as Theme, photo: { src, x: 0.5, y: 0.5, zoom: 1 } }));
  const setVariant = (variant: QuestionVariant) => update({ variant, eyebrow: VARIANT_EYEBROW[variant] });
  return (
    <ToolLayout
      title="Question cards"
      intro="Ask-us-anything prompts, this-or-that, polls, and answer slides for a Q&A carousel."
      onReset={reset}
      controls={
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
            <Segmented label="Background" value={d.theme} onChange={(theme) => update({ theme })} options={themes} />
            {d.theme === "photo" && <PhotoPicker label="Background photo" value={d.photo} onChange={(photo) => update({ photo })} />}
          </Section>
          <Section title="Words">
            <TextField label={d.variant === "answer" ? "Label" : "Headline"} value={d.eyebrow} onChange={(eyebrow) => update({ eyebrow })} max={28} />
            <TextArea label="Question" value={d.question} onChange={(question) => update({ question })} rows={2} hint={d.variant === "thisorthat" ? "optional" : undefined} />
            {d.variant === "answer" && (
              <>
                <TextArea label="Our answer" value={d.answer} onChange={(answer) => update({ answer })} rows={6} />
                <TextField label="Slide number" value={d.slide} onChange={(slide) => update({ slide })} placeholder="e.g. 2/6" max={6} hint="optional" />
              </>
            )}
            {d.variant === "poll" && <ListField label="Option" items={d.options} onChange={(options) => update({ options })} max={4} />}
            {d.variant === "thisorthat" && (
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Option A" value={d.options[0] ?? ""} onChange={(v) => update({ options: [v, d.options[1] ?? ""] })} max={24} />
                <TextField label="Option B" value={d.options[1] ?? ""} onChange={(v) => update({ options: [d.options[0] ?? "", v] })} max={24} />
              </div>
            )}
            <TextField label="Footer" value={d.footer} onChange={(footer) => update({ footer })} />
          </Section>
          {d.variant === "thisorthat" && (
            <Section title="Option photos">
              <PhotoPicker label="Option A" value={d.photoA} onChange={(photoA) => update({ photoA })} allowNone />
              <PhotoPicker label="Option B" value={d.photoB} onChange={(photoB) => update({ photoB })} allowNone />
            </Section>
          )}
        </>
      }
      workspace={
        <Workspace
          tool="question"
          name={d.question || d.eyebrow}
          formats={questionFormats}
          render={(ctx, f, a) => renderQuestion(ctx, f, d, a)}
          photos={[d.theme === "photo" ? d.photo?.src : undefined, ...(d.variant === "thisorthat" ? [d.photoA?.src, d.photoB?.src] : [])]}
          onDrag={d.theme === "photo" ? (dx, dy) => update((s) => ({ photo: nudge(s.photo, dx, dy) })) : undefined}
          deps={d}
        />
      }
    />
  );
}
