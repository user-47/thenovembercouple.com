import data from "@/content/library.json";

export interface LibraryPhoto {
  id: string;
  src: string;
  width: number;
  height: number;
  takenAt?: string;
  alt: string;
  tags: string[];
}

/** The photo library (public/images/library), managed with `npm run photos:import`. */
export const library = data as LibraryPhoto[];
