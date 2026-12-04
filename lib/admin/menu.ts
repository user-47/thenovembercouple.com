/** The studio menu's collapsed/expanded preference (shared by the server layout and the client shell). */

export type MenuState = "open" | "closed";

/** One remembered choice for the design tools and one for everything else (cookies, so there's no flash on load). */
export const MENU_COOKIE = { editor: "tnc_menu_editor", other: "tnc_menu_other" } as const;

export const menuState = (v: string | undefined): MenuState | undefined => (v === "open" || v === "closed" ? v : undefined);

/** The design tools, where the menu starts collapsed to give the canvas room. */
const EDITORS = ["/admin/carousel", "/admin/thumbnails", "/admin/giveaway", "/admin/questions"];
export const isEditorPath = (p: string) => EDITORS.some((e) => p.startsWith(e));
