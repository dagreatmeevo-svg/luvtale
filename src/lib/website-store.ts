"use client";

import { FREE_LIMITS, makeSlug } from "./templates";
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
  const nextSite = {
    ...site,
    slug: makeSlug(site.slug || site.title),
    updatedAt: now,
  };

  const supabase = createClient();
  const user = await getCurrentUser();

  if (!supabase || !user) {
    const sites = readLocalSites();
    const existingIndex = sites.findIndex((item) => item.id === nextSite.id);
    const nextSites =
      existingIndex >= 0
        ? sites.map((item) => (item.id === nextSite.id ? nextSite : item))
        : [nextSite, ...sites];
    writeLocalSites(nextSites);
    return nextSite;
  }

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
  if (site.plan === "free") {
    const sites = await listWebsites();
    const publishedOtherSite = sites.find(
      (item) => item.isPublished && item.id !== site.id,
    );

    if (publishedOtherSite) {
      throw new Error(
        `Free plan allows ${FREE_LIMITS.maxPublishedSites} published website. Unpublish another site or switch to the $3 plan.`,
      );
    }
  }

  return saveWebsite({ ...site, isPublished: true });
}

export async function uploadImage(file: File, siteId: string) {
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

  const extension = file.name.split(".").pop() ?? "png";
  const path = `${user.id}/${siteId}/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from("luvtale-assets").upload(path, file, {
    cacheControl: "3600",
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
