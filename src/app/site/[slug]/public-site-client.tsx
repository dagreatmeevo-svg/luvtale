"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShareTools } from "@/components/share-tools";
import { SitePreview } from "@/components/site-preview";
import { findPublishedWebsite } from "@/lib/website-store";
import type { WebsiteContent } from "@/lib/types";

export function PublicSiteClient({ slug }: { slug: string }) {
  const [site, setSite] = useState<WebsiteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));

  useEffect(() => {
    findPublishedWebsite(slug)
      .then(setSite)
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f5f2ec] p-6 text-center">
        <div className="w-full max-w-sm rounded-md border border-line bg-white/70 p-6 shadow-[0_24px_80px_rgba(20,20,20,0.08)]">
          <div className="mx-auto grid size-11 place-items-center rounded-sm bg-[#141414] text-[#f5f2ec]">
            L
          </div>
          <h1 className="mt-5 text-2xl font-semibold">Opening this Luvtale</h1>
          <div className="mt-5 grid gap-2">
            <span className="h-2 rounded-full bg-black/10" />
            <span className="mx-auto h-2 w-2/3 rounded-full bg-black/10" />
          </div>
        </div>
      </main>
    );
  }

  if (!site) {
    return (
      <main className="grid min-h-screen place-items-center p-8 text-center">
        <div>
          <h1 className="text-4xl font-semibold">This Luvtale is not published.</h1>
          <Link className="mt-5 inline-block text-[var(--rose)]" href="/gallery">
            Create one
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-white">
      <SitePreview site={site} />
      <footer className="border-t border-line bg-background px-6 py-6">
        <div className="mx-auto grid max-w-md gap-4">
          <ShareTools label="Share this Luvtale" url={`${origin}/site/${site.slug}`} />
          <p className="text-center text-xs text-muted">
            Built with <Link className="font-semibold text-foreground" href="/">Luvtale</Link>
          </p>
        </div>
      </footer>
    </main>
  );
}
