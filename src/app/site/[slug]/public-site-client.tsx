"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SitePreview } from "@/components/site-preview";
import { findPublishedWebsite } from "@/lib/website-store";
import type { WebsiteContent } from "@/lib/types";

export function PublicSiteClient({ slug }: { slug: string }) {
  const [site, setSite] = useState<WebsiteContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    findPublishedWebsite(slug)
      .then(setSite)
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-muted">Loading Luvtale...</main>;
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
      <footer className="border-t border-line bg-background px-6 py-5 text-center text-xs text-muted">
        Built with <Link className="font-semibold text-foreground" href="/">Luvtale</Link>
      </footer>
    </main>
  );
}
