"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, LogOut, Mail } from "lucide-react";
import { Nav } from "@/components/nav";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { signOut } from "@/lib/website-store";

export function AuthClient() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();
      if (!supabase) {
        setMessage("Supabase env vars are not configured yet. The MVP will run in local demo mode.");
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        throw error;
      }

      setMessage("Check your email for the login link.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send login link.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    setUserEmail(null);
    setMessage("Signed out.");
  }

  return (
    <>
      <Nav />
      <main className="container-shell grid min-h-[calc(100vh-64px)] place-items-center py-12">
        <section className="glass-panel w-full max-w-xl rounded-md p-6 sm:p-8">
          <div className="mb-8 grid size-12 place-items-center rounded-sm bg-[#141414] text-[#f5f2ec]">
            <Mail size={22} />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--rose)]">
            Login
          </p>
          <h1 className="mt-3 text-4xl font-semibold">Magic link access.</h1>
          <p className="mt-4 leading-7 text-muted">
            Supabase Auth is wired for email OTP. Without env vars, Luvtale
            stays usable in local demo mode so the editor can be tested now.
          </p>
          {userEmail && (
            <div className="mt-6 rounded-sm border border-line bg-white/70 p-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 size={16} />
                Signed in as {userEmail}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  className="inline-flex h-10 items-center rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
                  href="/dashboard"
                >
                  Open dashboard
                </Link>
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white px-4 text-sm"
                  onClick={() => void handleSignOut()}
                  type="button"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              </div>
            </div>
          )}
          <div className="mt-6 grid gap-3">
            <input
              className="focus-ring h-12 rounded-sm border border-line bg-white px-4"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              type="email"
              value={email}
            />
            <button
              className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-[#141414] px-5 text-sm font-medium text-[#f5f2ec] disabled:opacity-50"
              disabled={!email || loading || !configured || Boolean(userEmail)}
              onClick={signIn}
              type="button"
            >
              {loading ? "Sending..." : "Send login link"}
              <ArrowRight size={16} />
            </button>
            {!configured && (
              <Link className="text-sm font-medium text-[var(--rose)]" href="/dashboard">
                Continue in local demo mode
              </Link>
            )}
          </div>
          {message && (
            <p className="mt-5 rounded-sm border border-line bg-white/70 p-3 text-sm text-muted">
              {message}
            </p>
          )}
        </section>
      </main>
    </>
  );
}
