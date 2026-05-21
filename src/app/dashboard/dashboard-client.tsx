"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, ExternalLink, Plus, Trash2, UserRound } from "lucide-react";
import { Nav } from "@/components/nav";
import { ShareTools } from "@/components/share-tools";
import {
  deleteWebsite,
  duplicateWebsite,
  getAuthState,
  listMediaAssets,
  listWebsites,
  signOut,
  type MediaAsset,
} from "@/lib/website-store";
import type { WebsiteContent } from "@/lib/types";

export function DashboardClient() {
  const [sites, setSites] = useState<WebsiteContent[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [account, setAccount] = useState<{ email?: string | null; mode: string; configured: boolean } | null>(null);
  const [status, setStatus] = useState("Loading sites...");
  const [busy, setBusy] = useState("");
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));

  function refreshDashboard(nextStatus = "") {
    Promise.all([listWebsites(), listMediaAssets(), getAuthState()])
      .then(([items, assets, auth]) => {
        setSites(items);
        setMedia(assets);
        setAccount({
          email: auth.user?.email,
          mode: auth.mode,
          configured: auth.configured,
        });
        setStatus(nextStatus || (items.length ? "" : "No sites yet. Choose a template to create the first one."));
      })
      .catch((error) => setStatus(error instanceof Error ? error.message : "Could not load dashboard."));
  }

  useEffect(() => {
    refreshDashboard();
  }, []);

  async function duplicateSite(siteId: string) {
    setBusy(siteId);
    try {
      await duplicateWebsite(siteId);
      refreshDashboard("Site duplicated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not duplicate site.");
    } finally {
      setBusy("");
    }
  }

  async function removeSite(siteId: string) {
    if (!window.confirm("Delete this Luvtale? This cannot be undone.")) {
      return;
    }

    setBusy(siteId);
    try {
      await deleteWebsite(siteId);
      refreshDashboard("Site deleted.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not delete site.");
    } finally {
      setBusy("");
    }
  }

  async function handleSignOut() {
    await signOut();
    refreshDashboard("Signed out. Local demo projects are still available in this browser.");
  }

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
              Manage saved sites, duplicate drafts, reuse uploaded media, and copy share links from one place.
            </p>
            {account && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-sm border border-line bg-white/70 px-3 py-2 text-sm text-muted">
                <UserRound size={15} />
                {account.email ? account.email : account.configured ? "Not signed in" : "Local demo mode"}
              </p>
            )}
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
              onClick={() => void handleSignOut()}
              type="button"
            >
              Sign out
            </button>
          </div>
        </div>

        {status && <p className="mt-8 rounded-sm border border-line bg-white/70 p-4 text-muted">{status}</p>}

        <section className="mt-8 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid min-w-0 gap-4">
            {sites.map((site) => {
              const shareUrl = `${origin}/site/${site.slug}`;
              return (
                <article
                  className="glass-panel grid min-w-0 gap-5 rounded-md p-5 xl:grid-cols-[minmax(0,1fr)_260px]"
                  key={site.id}
                >
                  <div className="min-w-0">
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
                    <p className="mt-2 text-xs text-muted">
                      Updated {new Date(site.updatedAt).toLocaleString()}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Link
                        className="inline-flex h-10 items-center rounded-sm border border-line bg-white/70 px-4 text-sm"
                        href={`/editor?id=${site.id}`}
                      >
                        Edit
                      </Link>
                      <button
                        className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white/70 px-4 text-sm"
                        disabled={busy === site.id}
                        onClick={() => void duplicateSite(site.id)}
                        type="button"
                      >
                        <Copy size={15} />
                        Duplicate
                      </button>
                      <button
                        className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white/70 px-4 text-sm text-[var(--rose)]"
                        disabled={busy === site.id}
                        onClick={() => void removeSite(site.id)}
                        type="button"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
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
                  </div>
                  {site.isPublished ? (
                    <ShareTools compact label="Share site" url={shareUrl} />
                  ) : (
                    <div className="rounded-md border border-dashed border-line bg-white/48 p-4 text-sm text-muted">
                      Publish this draft to unlock a live share link and QR code.
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <aside className="glass-panel h-fit min-w-0 rounded-md p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Media library</p>
            <h2 className="mt-2 text-2xl font-semibold">Recent uploads</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              These images are available inside the editor media panel for reuse.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {media.slice(0, 9).map((asset) => (
                <div className="aspect-square overflow-hidden rounded-sm border border-line bg-white" key={asset.url}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img alt="" className="h-full w-full object-cover" src={asset.url} />
                </div>
              ))}
            </div>
            {!media.length && (
              <p className="mt-4 rounded-sm border border-line bg-white/70 p-3 text-sm text-muted">
                Upload an image in the editor to build your reusable media library.
              </p>
            )}
          </aside>
        </section>
      </main>
    </>
  );
}
