"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Nav } from "@/components/nav";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function AuthClient() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const configured = isSupabaseConfigured();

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
              disabled={!email || loading || !configured}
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
