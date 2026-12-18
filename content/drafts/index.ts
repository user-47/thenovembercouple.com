import type { CarouselDraft } from "@/lib/studio/templates/carousel";
import { doomsdayStory } from "./doomsday-story";

/**
 * Ready-made drafts that open in the Carousel studio (Carousel tab → Ready-made drafts, or
 * /admin/carousel?draft=<id>). Add a file here for each post written outside the studio.
 */
export const DRAFTS: { id: string; label: string; build: () => Partial<CarouselDraft> }[] = [
  { id: "doomsday-story", label: "How to watch Doomsday (Story)", build: doomsdayStory },
];
