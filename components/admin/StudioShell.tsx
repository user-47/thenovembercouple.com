"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { Emblem } from "@/components/brand/Emblem";
import { Icon } from "@/components/admin/icons";
import { RailLabel, StudioNav } from "@/components/admin/StudioNav";
import { MENU_COOKIE, isEditorPath, type MenuState } from "@/lib/admin/menu";

const MenuContext = createContext({ collapsed: false });
/** Whether the studio menu is collapsed (desktop), so layouts can use the extra room. */
export const useStudioMenu = () => useContext(MenuContext);

export function StudioShell({
  initial,
  user,
  children,
}: {
  initial: { editor?: MenuState; other?: MenuState };
  user: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const editor = isEditorPath(pathname);
  const [prefs, setPrefs] = useState(initial);
  const state = (editor ? prefs.editor : prefs.other) ?? (editor ? "closed" : "open");
  const collapsed = state === "closed";

  function toggle() {
    const next: MenuState = collapsed ? "open" : "closed";
    const key = editor ? "editor" : "other";
    setPrefs((p) => ({ ...p, [key]: next }));
    document.cookie = `${MENU_COOKIE[key]}=${next}; path=/admin; max-age=31536000; samesite=lax`;
  }

  const signOut = (
    <form method="post" action="/api/admin/logout">
      <button className="text-[0.8rem] text-white/70 underline underline-offset-4 hover:text-white">Sign out</button>
    </form>
  );
  const railItem = "group relative flex h-11 w-11 items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white";

  return (
    <MenuContext.Provider value={{ collapsed }}>
      <div className={`lg:grid lg:min-h-screen lg:transition-[grid-template-columns] lg:duration-200 ${collapsed ? "lg:grid-cols-[84px_minmax(0,1fr)]" : "lg:grid-cols-[248px_minmax(0,1fr)]"}`}>
        <aside className={`bg-espresso text-white lg:sticky lg:top-0 lg:z-40 lg:flex lg:h-screen lg:flex-col lg:rounded-r-panel lg:py-8 ${collapsed ? "lg:items-center lg:px-0" : "lg:px-5"}`}>
          <div className={`flex items-center justify-between gap-4 px-5 py-4 lg:py-0 ${collapsed ? "lg:flex-col lg:px-0" : "lg:px-3"}`}>
            <Link href="/admin" className="flex items-center gap-3" aria-label={collapsed ? "Studio overview" : undefined}>
              <Emblem size={collapsed ? 44 : 52} tone="light" />
              <span className={`display text-lg ${collapsed ? "lg:hidden" : ""}`}>Studio</span>
            </Link>
            <div className="lg:hidden">{signOut}</div>
            <button
              type="button"
              onClick={toggle}
              aria-expanded={!collapsed}
              aria-label={collapsed ? undefined : "Collapse menu"}
              title={collapsed ? undefined : "Collapse menu"}
              className={`${railItem} hidden lg:flex ${collapsed ? "" : "-mr-2 h-9 w-9"}`}
            >
              <Icon name={collapsed ? "expand" : "collapse"} />
              {collapsed && <RailLabel collapsed>Expand menu</RailLabel>}
            </button>
          </div>
          <div className="px-3 pb-3 lg:mt-10 lg:px-0 lg:pb-0">
            <div className="lg:hidden">
              <StudioNav />
            </div>
            <div className="hidden lg:block">
              <StudioNav vertical collapsed={collapsed} />
            </div>
          </div>
          {collapsed ? (
            <div className="mt-auto hidden flex-col items-center gap-1 lg:flex">
              <a href="/" target="_blank" rel="noopener noreferrer" className={railItem}>
                <Icon name="external" />
                <RailLabel collapsed>View site (opens in a new tab)</RailLabel>
              </a>
              <form method="post" action="/api/admin/logout">
                <button className={railItem}>
                  <Icon name="signout" />
                  <RailLabel collapsed>{user ? `Sign out (${user})` : "Sign out"}</RailLabel>
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-auto hidden space-y-3 px-3 lg:block">
              <a href="/" target="_blank" rel="noopener noreferrer" className="block text-[0.8rem] text-white/70 hover:text-white">
                View site ↗
              </a>
              {user && <p className="text-[0.75rem] text-white/75">Signed in as {user}</p>}
              {signOut}
            </div>
          )}
        </aside>
        <main id="main" className={`min-w-0 px-5 py-8 sm:px-8 ${editor ? "lg:px-8 lg:py-6" : "lg:px-12 lg:py-12"}`}>
          {children}
        </main>
      </div>
    </MenuContext.Provider>
  );
}
