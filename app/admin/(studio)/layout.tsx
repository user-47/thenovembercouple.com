import { cookies } from "next/headers";
import { StudioShell } from "@/components/admin/StudioShell";
import { MENU_COOKIE, menuState } from "@/lib/admin/menu";
import { SESSION_COOKIE, readSession } from "@/lib/admin/session";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const session = await readSession(jar.get(SESSION_COOKIE)?.value);
  return (
    <StudioShell
      user={session?.u ?? null}
      initial={{ editor: menuState(jar.get(MENU_COOKIE.editor)?.value), other: menuState(jar.get(MENU_COOKIE.other)?.value) }}
    >
      {children}
    </StudioShell>
  );
}
