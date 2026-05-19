"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { Nav } from "@/components/nav";
import { listWebsites, signOut } from "@/lib/website-store";
import type { WebsiteContent } from "@/lib/types";

export function DashboardClient() {
  const [sites, setSites] = useState<WebsiteContent[]>([]);
  const [status, setStatus] = useState("Loading sites...");

  useEffect(() => {
    listWebsites()
      .then((items) => {
        setSites(items);
        setStatus(items.length ? "" : "No sites yet. Choose a template to create the first one.");
      })
      .catch((error) => setStatus(error instanceof Error ? error.message : "Could not load sites."));
  }, []);

  return (
    <>
      <Nav />
      <main className="container-shell py-10">
        <div className="flex flex-col justify-between gap-5 border-b border-line pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--rose)]">
              Dashboard
            </p>
            <h1 className="mt-4 text-5xl font-semibold">Your Luvtales.</h1>
            <p className="mt-4 max-w-2xl leading-7 text-muted">
              Saved websites appear here from Supabase when logged in, or local
              storage while credentials are not configured.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
              href="/gallery"
            >
              <Plus size={16} />
              New site
            </Link>
            <button
              className="h-11 rounded-sm border border-line bg-white/70 px-4 text-sm"
              onClick={() => void signOut()}
              type="button"
            >
              Sign out
            </button>
          </div>
        </div>

        {status && <p className="mt-8 rounded-sm border border-line bg-white/70 p-4 text-muted">{status}</p>}

        <div className="mt-8 grid gap-4">
          {sites.map((site) => (
            <article
              className="glass-panel flex flex-col justify-between gap-5 rounded-md p-5 md:flex-row md:items-center"
              key={site.id}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold">{site.title}</h2>
                  <span className="rounded-sm border border-line px-2 py-1 text-xs text-muted">
                    {site.isPublished ? "Published" : "Draft"}
                  </span>
                  <span className="rounded-sm border border-line px-2 py-1 text-xs text-muted">
                    {site.plan}
                  </span>
                </div>
                <p className="mt-2 font-mono text-sm text-muted">/site/{site.slug}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  className="inline-flex h-10 items-center rounded-sm border border-line bg-white/70 px-4 text-sm"
                  href={`/editor?id=${site.id}`}
                >
                  Edit
                </Link>
                {site.isPublished && (
                  <Link
                    className="inline-flex h-10 items-center gap-2 rounded-sm bg-[#141414] px-4 text-sm text-[#f5f2ec]"
                    href={`/site/${site.slug}`}
                  >
                    View
                    <ExternalLink size={15} />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
