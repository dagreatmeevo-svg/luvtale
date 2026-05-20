"use client";

import { makeSlug } from "./templates";
import type { Plan, WebsiteContent } from "./types";
import { createClient, isSupabaseConfigured } from "./supabase/client";

const SITE_KEY = "luvtale.websites";
const PLAN_KEY = "luvtale.demoPlan";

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
      reader.onload = () => resolve(String(reader.result));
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
  return data.publicUrl;
}

export async function signOut() {
  const supabase = createClient();
  await supabase?.auth.signOut();
}
