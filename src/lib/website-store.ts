"use client";

import { makeSlug } from "./templates";
import type { Plan, WebsiteContent } from "./types";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const SITE_KEY = "luvtale.websites";
const PLAN_KEY = "luvtale.demoPlan";
const MEDIA_KEY = "luvtale.mediaAssets";

export type MediaAsset = {
  id: string;
  url: string;
  name: string;
  siteId?: string;
  createdAt: string;
};

type WebsiteRow = {
  id: string;
  user_id: string | null;
  template_id: string;
  title: string;
  slug: string;
  plan: Plan;
  content: WebsiteContent;
  image_refs: string[] | null;
  is_published: boolean;
  updated_at: string;
};

function readLocalSites() {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(SITE_KEY);
  return raw ? (JSON.parse(raw) as WebsiteContent[]) : [];
}

function writeLocalSites(sites: WebsiteContent[]) {
  window.localStorage.setItem(SITE_KEY, JSON.stringify(sites));
}

function readLocalMedia() {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(MEDIA_KEY);
  return raw ? (JSON.parse(raw) as MediaAsset[]) : [];
}

function writeLocalMedia(assets: MediaAsset[]) {
  window.localStorage.setItem(MEDIA_KEY, JSON.stringify(assets.slice(0, 120)));
}

function rememberLocalMedia(asset: MediaAsset) {
  if (typeof window === "undefined") {
    return;
  }

  const existing = readLocalMedia().filter((item) => item.url !== asset.url);
  writeLocalMedia([asset, ...existing]);
}

function uniqueLocalSlug(site: WebsiteContent, sites: WebsiteContent[]) {
  const base = makeSlug(site.slug || site.title);
  const taken = new Set(sites.filter((item) => item.id !== site.id).map((item) => item.slug));
  let candidate = base;
  let suffix = 2;

  while (taken.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

function isStoredAsset(value: string) {
  return value.startsWith("/") || value.startsWith("http");
}

function getCanvasImageRefs(site: WebsiteContent) {
  return (
    site.canvas?.pages.flatMap((page) => [
      ...(page.backgroundImage && isStoredAsset(page.backgroundImage) ? [page.backgroundImage] : []),
      ...page.elements.flatMap((element) => [
        ...(element.src && isStoredAsset(element.src) ? [element.src] : []),
        ...(element.items ?? []).filter(isStoredAsset),
      ]),
    ]) ?? []
  );
}

export function getStoredPlan(): Plan {
  if (typeof window === "undefined") {
    return "free";
  }

  return (window.localStorage.getItem(PLAN_KEY) as Plan | null) ?? "free";
}

export function setStoredPlan(plan: Plan) {
  window.localStorage.setItem(PLAN_KEY, plan);
}

export async function getCurrentUser() {
  const supabase = createClient();
  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function getAuthState() {
  const configured = isSupabaseConfigured();
  const user = await getCurrentUser();

  return {
    configured,
    user,
    mode: configured && user ? "supabase" : "local",
  };
}

export async function listWebsites() {
  const supabase = createClient();
  const user = await getCurrentUser();

  if (!supabase || !user) {
    return readLocalSites();
  }

  const { data, error } = await supabase
    .from("websites")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data as WebsiteRow[]).map((row) => row.content);
}

export async function findWebsite(id: string) {
  const sites = await listWebsites();
  return sites.find((site) => site.id === id) ?? null;
}

export async function findPublishedWebsite(slug: string) {
  const supabase = createClient();

  if (!supabase) {
    return readLocalSites().find((site) => site.slug === slug && site.isPublished) ?? null;
  }

  const { data, error } = await supabase
    .from("websites")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? ((data as WebsiteRow).content as WebsiteContent) : null;
}

export async function saveWebsite(site: WebsiteContent) {
  const now = new Date().toISOString();
  const localSites = readLocalSites();
  const nextSite = {
    ...site,
    slug: uniqueLocalSlug(site, localSites),
    updatedAt: now,
  };

  const supabase = createClient();
  const user = await getCurrentUser();

  if (!supabase || !user) {
    const existingIndex = localSites.findIndex((item) => item.id === nextSite.id);
    const nextSites =
      existingIndex >= 0
        ? localSites.map((item) => (item.id === nextSite.id ? nextSite : item))
        : [nextSite, ...localSites];
    writeLocalSites(nextSites);
    return nextSite;
  }

  const canvasImageRefs = getCanvasImageRefs(nextSite);

  const payload = {
    id: nextSite.id,
    user_id: user.id,
    template_id: nextSite.templateId,
    title: nextSite.title,
    slug: nextSite.slug,
    plan: nextSite.plan,
    content: nextSite,
    image_refs: [
      nextSite.heroImage,
      ...nextSite.sections.flatMap((section) => (section.imageUrl ? [section.imageUrl] : [])),
      ...canvasImageRefs,
    ],
    is_published: nextSite.isPublished,
    updated_at: now,
  };

  const { error } = await supabase.from("websites").upsert(payload, { onConflict: "id" });

  if (error) {
    throw error;
  }

  return nextSite;
}

export async function publishWebsite(site: WebsiteContent) {
  return saveWebsite({ ...site, isPublished: true });
}

export async function duplicateWebsite(siteId: string) {
  const existing = await findWebsite(siteId);
  if (!existing) {
    throw new Error("Site was not found.");
  }

  const duplicate: WebsiteContent = {
    ...existing,
    id: crypto.randomUUID(),
    title: `${existing.title} Copy`,
    slug: makeSlug(`${existing.slug}-copy`),
    isPublished: false,
    updatedAt: new Date().toISOString(),
    canvas: existing.canvas
      ? {
          ...existing.canvas,
          pages: existing.canvas.pages.map((page) => ({
            ...page,
            elements: page.elements.map((element) => ({
              ...element,
              items: element.items ? [...element.items] : undefined,
            })),
            deviceLayouts: page.deviceLayouts
              ? Object.fromEntries(
                  Object.entries(page.deviceLayouts).map(([device, layout]) => [
                    device,
                    layout
                      ? {
                          ...layout,
                          elements: layout.elements.map((element) => ({
                            ...element,
                            items: element.items ? [...element.items] : undefined,
                          })),
                        }
                      : layout,
                  ]),
                )
              : undefined,
          })),
        }
      : undefined,
    sections: existing.sections.map((section) => ({
      ...section,
      items: section.items ? [...section.items] : undefined,
    })),
  };

  return saveWebsite(duplicate);
}

export async function deleteWebsite(siteId: string) {
  const supabase = createClient();
  const user = await getCurrentUser();

  if (!supabase || !user) {
    writeLocalSites(readLocalSites().filter((site) => site.id !== siteId));
    return;
  }

  const { error } = await supabase.from("websites").delete().eq("id", siteId);
  if (error) {
    throw error;
  }
}

function mediaFromUrl(url: string, index = 0, siteId?: string): MediaAsset {
  const cleanUrl = url.split("?")[0];
  const name = decodeURIComponent(cleanUrl.split("/").pop() || `Image ${index + 1}`);

  return {
    id: `${siteId ?? "asset"}-${index}-${url.slice(-20)}`,
    url,
    name,
    siteId,
    createdAt: new Date().toISOString(),
  };
}

export async function listMediaAssets(siteId?: string) {
  const sites = await listWebsites();
  const refs = sites.flatMap((site) =>
    [
      site.heroImage,
      ...site.sections.flatMap((section) => (section.imageUrl ? [section.imageUrl] : [])),
      ...getCanvasImageRefs(site),
    ].filter(isStoredAsset).map((url, index) => mediaFromUrl(url, index, site.id)),
  );
  const local = readLocalMedia();
  const merged = [...local, ...refs];
  const unique = new Map<string, MediaAsset>();

  for (const asset of merged) {
    if (!siteId || asset.siteId === siteId || !asset.siteId) {
      unique.set(asset.url, asset);
    }
  }

  return [...unique.values()];
}

export async function uploadImage(file: File, siteId: string) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Images must be under 8 MB for the MVP uploader.");
  }

  const supabase = createClient();
  const user = await getCurrentUser();

  if (!supabase || !user || !isSupabaseConfigured()) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result);
        rememberLocalMedia({
          id: crypto.randomUUID(),
          url,
          name: file.name,
          siteId,
          createdAt: new Date().toISOString(),
        });
        resolve(url);
      };
      reader.onerror = () => reject(new Error("Could not read image file"));
      reader.readAsDataURL(file);
    });
  }

  const extension = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  const path = `${user.id}/${siteId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from("luvtale-assets").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: true,
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from("luvtale-assets").getPublicUrl(path);
  rememberLocalMedia({
    id: crypto.randomUUID(),
    url: data.publicUrl,
    name: file.name,
    siteId,
    createdAt: new Date().toISOString(),
  });
  return data.publicUrl;
}

export async function signOut() {
  const supabase = createClient();
  await supabase?.auth.signOut();
}
