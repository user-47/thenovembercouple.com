import { cookies } from "next/headers";
import Link from "next/link";
import { Emblem } from "@/components/brand/Emblem";
import { StudioNav } from "@/components/admin/StudioNav";
import { SESSION_COOKIE, readSession } from "@/lib/admin/session";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  const signOut = (
    <form method="post" action="/api/admin/logout">
      <button className="text-[0.8rem] text-white/70 underline underline-offset-4 hover:text-white">Sign out</button>
    </form>
  );

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="bg-espresso text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:rounded-r-[2rem] lg:px-5 lg:py-8">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:flex-col lg:items-start lg:px-3 lg:py-0">
          <Link href="/admin" className="flex items-center gap-3">
            <Emblem size={52} tone="light" />
            <span className="display text-lg">Studio</span>
          </Link>
          <div className="lg:hidden">{signOut}</div>
        </div>
        <div className="px-3 pb-3 lg:mt-10 lg:px-0 lg:pb-0">
          <div className="lg:hidden">
            <StudioNav />
          </div>
          <div className="hidden lg:block">
            <StudioNav vertical />
          </div>
        </div>
        <div className="mt-auto hidden space-y-3 px-3 lg:block">
          <a href="/" target="_blank" rel="noopener noreferrer" className="block text-[0.8rem] text-white/70 hover:text-white">
            View site ↗
          </a>
          {session && <p className="text-[0.75rem] text-white/50">Signed in as {session.u}</p>}
          {signOut}
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        {children}
      </main>
    </div>
  );
}
