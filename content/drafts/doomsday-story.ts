import { endDefaults, textDefaults } from "@/lib/studio/templates/slides";
import { newId, type CarouselDraft } from "@/lib/studio/templates/carousel";

/**
 * "How to watch Doomsday": an 8-frame Story (Dec 2026).
 * Before posting: check the runtime and the ScreenX line (frame 7). Add Instagram's own
 * quiz sticker on frame 6 and a poll sticker on frame 8, in the empty space under the text.
 */
const tip = (eyebrow: string, heading: string, body: string) => ({
  id: newId(),
  kind: "text" as const,
  ownTheme: true,
  // Stories are read full screen on a phone, so the text runs bigger than on a carousel.
  d: { ...textDefaults, theme: "ivory" as const, eyebrow, heading, body, textLayout: { size: 1.55 } },
});

export function doomsdayStory(): Partial<CarouselDraft> {
  return {
    name: "How to watch Doomsday",
    format: "story",
    theme: "espresso",
    numbers: false,
    swipe: false,
    slides: [
      {
        id: newId(),
        kind: "end",
        d: { ...endDefaults, headline: "How to watch Doomsday", body: "5 rules. You’ll thank us.", cta: "Spoiler-free", textLayout: { size: 1.25 } },
      },
      tip("01 · Tickets", "Buy them\na year ago.", "Everywhere is basically sold out.\nThe 3 a.m. showing isn’t. Your call."),
      tip("02 · Seats", "Go VIP if you can.", "And order the expensive food.\nThe movie is almost 3 hours long."),
      tip("03 · Pack", "Bring tissues.", "To wipe your tears, not your mouth.\nYou’ll need them."),
      tip("04 · Bathroom", "Pee first.\nThen hold it.", "It’s gbas gbos / rogbodiyan (non-stop action) from start to finish."),
      {
        id: newId(),
        kind: "text",
        d: { ...textDefaults, theme: "espresso", eyebrow: "Quick quiz", heading: "Is there a post-credits scene?", body: "Take a guess 👇", textLayout: { position: "top", size: 1.55 } },
      },
      tip("05 · Credits", "You can leave\nwhen it ends.", "No post-credits scene.\nShocking, we know.\nUnless you’re in ScreenX: [what’s different there]."),
      {
        id: newId(),
        kind: "end",
        d: { ...endDefaults, headline: "You’re welcome.", body: "Seen it yet? Tell us 👇", cta: "", textLayout: { position: "top", size: 1.25 } },
      },
    ],
    active: 0,
  };
}
