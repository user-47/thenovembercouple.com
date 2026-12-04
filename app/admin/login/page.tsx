import Image from "next/image";
import { Emblem } from "@/components/brand/Emblem";

export const metadata = { title: "Sign in" };

const MESSAGES: Record<string, string> = {
  invalid: "That username and password don't match.",
  locked: "Too many attempts. Wait 15 minutes and try again.",
  setup: "The studio isn't set up yet: add ADMIN_USERS and ADMIN_SESSION_SECRET to the environment (see README).",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; signedout?: string }> }) {
  const { error, next, signedout } = await searchParams;
  return (
    <main id="main" className="relative isolate grid min-h-screen place-items-center overflow-hidden px-5 py-16">
      <Image src="/images/library/img-1472.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-espresso/70" />
      <div className="glass-dark w-full max-w-sm rounded-sheet p-8 text-white">
        <div className="flex flex-col items-center text-center">
          <Emblem size={84} tone="light" priority />
          <h1 className="display mt-5 text-2xl">TNC Studio</h1>
          <p className="mt-1 text-sm text-white/70">Private. Sign in to continue.</p>
        </div>
        {signedout && !error && (
          <p role="status" className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-sm text-white/90">
            You&rsquo;re signed out.
          </p>
        )}
        {error && MESSAGES[error] && (
          <p role="alert" className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-sm text-champagne">
            {MESSAGES[error]}
          </p>
        )}
        <form method="post" action="/api/admin/login" className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next ?? "/admin"} />
          <label className="block space-y-1.5">
            <span className="text-[0.8rem] text-white/80">Username</span>
            <input name="username" autoComplete="username" required autoCapitalize="none" spellCheck={false} className="field-pill" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[0.8rem] text-white/80">Password</span>
            <input name="password" type="password" autoComplete="current-password" required className="field-pill" />
          </label>
          <button className="btn btn-gloss btn-lg mt-2 w-full">Sign in</button>
        </form>
      </div>
    </main>
  );
}
