"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Image as ImageIcon,
  LayoutPanelLeft,
  Plus,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { Nav } from "@/components/nav";
import { SitePreview } from "@/components/site-preview";
import {
  canUseTemplate,
  createWebsiteFromTemplate,
  FREE_LIMITS,
  getTemplate,
  THEMES,
} from "@/lib/templates";
import {
  findWebsite,
  getStoredPlan,
  publishWebsite,
  saveWebsite,
  setStoredPlan,
  uploadImage,
} from "@/lib/website-store";
import type { Plan, SiteSection, SiteTheme, TemplateId, WebsiteContent } from "@/lib/types";

type ActivePanel = "content" | "design" | "sections" | "publish";

const newSection = (): SiteSection => ({
  id: crypto.randomUUID(),
  kind: "note",
  eyebrow: "New section",
  title: "Section title",
  body: "Write a focused paragraph for this part of the page.",
  imageUrl: "/images/luvtale-template-collage.png",
  items: ["First detail", "Second detail"],
});

export function EditorClient() {
  const params = useSearchParams();
  const [site, setSite] = useState<WebsiteContent | null>(null);
  const [plan, setPlan] = useState<Plan>(() => getStoredPlan());
  const [activePanel, setActivePanel] = useState<ActivePanel>("content");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = params.get("id");
    const templateId = (params.get("template") as TemplateId | null) ?? "blank";
    const storedPlan = getStoredPlan();

    if (id) {
      findWebsite(id).then((existing) => {
        if (existing) {
          setSite(existing);
          setPlan(existing.plan);
        } else {
          setStatus("Site was not found. A new draft was created.");
          setSite(createWebsiteFromTemplate("blank", storedPlan));
        }
      });
      return;
    }

    if (!canUseTemplate(templateId, storedPlan)) {
      const frame = window.requestAnimationFrame(() => {
        setStatus("That template is locked on Free. Switch to the $3 plan to continue.");
        setSite(createWebsiteFromTemplate("blank", storedPlan));
      });
      return () => window.cancelAnimationFrame(frame);
    }

    const frame = window.requestAnimationFrame(() => {
      setSite(createWebsiteFromTemplate(getTemplate(templateId).id, storedPlan));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [params]);

  const template = useMemo(() => getTemplate(site?.templateId), [site?.templateId]);

  function updateSite(patch: Partial<WebsiteContent>) {
    setSite((current) => (current ? { ...current, ...patch } : current));
  }

  function updatePlan(nextPlan: Plan) {
    setPlan(nextPlan);
    setStoredPlan(nextPlan);
    updateSite({ plan: nextPlan });
  }

  function updateTheme(theme: SiteTheme) {
    updateSite({ theme });
  }

  function updateSection(sectionId: string, patch: Partial<SiteSection>) {
    setSite((current) =>
      current
        ? {
            ...current,
            sections: current.sections.map((section) =>
              section.id === sectionId ? { ...section, ...patch } : section,
            ),
          }
        : current,
    );
  }

  function updateItem(sectionId: string, index: number, value: string) {
    setSite((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        sections: current.sections.map((section) => {
          if (section.id !== sectionId) {
            return section;
          }

          const items = [...(section.items ?? [])];
          items[index] = value;
          return { ...section, items };
        }),
      };
    });
  }

  function addSection() {
    if (!site) {
      return;
    }

    if (site.plan === "free" && site.sections.length >= FREE_LIMITS.maxSections) {
      setStatus(`Free sites can use up to ${FREE_LIMITS.maxSections} sections.`);
      return;
    }

    updateSite({ sections: [...site.sections, newSection()] });
  }

  function removeSection(sectionId: string) {
    if (!site || site.sections.length <= 1) {
      return;
    }

    updateSite({ sections: site.sections.filter((section) => section.id !== sectionId) });
  }

  async function onUploadHero(file: File | null) {
    if (!file || !site) {
      return;
    }

    setBusy(true);
    try {
      const imageUrl = await uploadImage(file, site.id);
      updateSite({ heroImage: imageUrl });
      setStatus("Image updated.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (!site) {
      return;
    }

    setBusy(true);
    setStatus("");
    try {
      const saved = await saveWebsite(site);
      setSite(saved);
      setStatus("Saved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!site) {
      return;
    }

    setBusy(true);
    setStatus("");
    try {
      const published = await publishWebsite(site);
      setSite(published);
      setStatus(`Published at /site/${published.slug}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publish failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!site) {
    return (
      <>
        <Nav />
        <main className="grid min-h-[calc(100vh-64px)] place-items-center text-muted">
          Loading editor...
        </main>
      </>
    );
  }

  const availableThemes = site.plan === "free" ? THEMES.slice(0, FREE_LIMITS.colorThemes) : THEMES;

  return (
    <>
      <Nav />
      <main className="flex min-h-[calc(100vh-64px)] flex-col bg-[#ebe7dd]">
        <div className="border-b border-line bg-background/85 px-4 py-3 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <LayoutPanelLeft size={18} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{site.title}</p>
                <p className="font-mono text-xs text-muted">
                  {template.name} template / {site.plan} plan
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-grid grid-cols-2 rounded-sm border border-line bg-white p-1 text-xs">
                {(["free", "paid"] as Plan[]).map((item) => (
                  <button
                    className={`h-8 rounded-sm px-3 ${plan === item ? "bg-[#141414] text-[#f5f2ec]" : "text-muted"}`}
                    key={item}
                    onClick={() => updatePlan(item)}
                    type="button"
                  >
                    {item === "free" ? "Free" : "$3"}
                  </button>
                ))}
              </div>
              <button
                className="inline-flex h-9 items-center gap-2 rounded-sm border border-line bg-white px-3 text-sm"
                disabled={busy}
                onClick={handleSave}
                type="button"
              >
                <Save size={15} />
                Save
              </button>
              <button
                className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#141414] px-3 text-sm text-[#f5f2ec] disabled:opacity-50"
                disabled={busy}
                onClick={handlePublish}
                type="button"
              >
                <Send size={15} />
                Publish site
              </button>
              {site.isPublished && (
                <Link
                  className="inline-flex h-9 items-center gap-2 rounded-sm border border-line bg-white px-3 text-sm"
                  href={`/site/${site.slug}`}
                >
                  View
                  <ArrowUpRight size={15} />
                </Link>
              )}
            </div>
          </div>
          {status && <p className="mt-3 rounded-sm bg-white px-3 py-2 text-sm text-muted">{status}</p>}
        </div>

        <div className="grid flex-1 lg:grid-cols-[360px_1fr]">
          <aside className="border-r border-line bg-background/90">
            <div className="grid grid-cols-4 border-b border-line text-xs">
              {(["content", "design", "sections", "publish"] as ActivePanel[]).map((panel) => (
                <button
                  className={`h-11 capitalize ${activePanel === panel ? "bg-[#141414] text-[#f5f2ec]" : "text-muted"}`}
                  key={panel}
                  onClick={() => setActivePanel(panel)}
                  type="button"
                >
                  {panel}
                </button>
              ))}
            </div>

            <div className="max-h-[calc(100vh-170px)] overflow-y-auto p-4">
              {activePanel === "content" && (
                <div className="grid gap-4">
                  <Field label="Title">
                    <input
                      className="h-11 w-full rounded-sm border border-line bg-white px-3"
                      onChange={(event) => updateSite({ title: event.target.value })}
                      value={site.title}
                    />
                  </Field>
                  <Field label="Slug">
                    <input
                      className="h-11 w-full rounded-sm border border-line bg-white px-3 font-mono text-sm"
                      onChange={(event) => updateSite({ slug: event.target.value })}
                      value={site.slug}
                    />
                  </Field>
                  <Field label="Hero image">
                    <label className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-sm border border-line bg-white text-sm">
                      <ImageIcon size={15} />
                      Upload image
                      <input
                        accept="image/*"
                        className="hidden"
                        onChange={(event) => void onUploadHero(event.target.files?.[0] ?? null)}
                        type="file"
                      />
                    </label>
                  </Field>
                  {site.sections.map((section) => (
                    <div className="rounded-md border border-line bg-white/70 p-3" key={section.id}>
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                          {section.kind}
                        </p>
                        <button
                          aria-label="Remove section"
                          className="grid size-8 place-items-center rounded-sm hover:bg-black/5"
                          onClick={() => removeSection(section.id)}
                          type="button"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <Field label="Eyebrow">
                        <input
                          className="h-10 w-full rounded-sm border border-line bg-white px-3 text-sm"
                          onChange={(event) =>
                            updateSection(section.id, { eyebrow: event.target.value })
                          }
                          value={section.eyebrow}
                        />
                      </Field>
                      <Field label="Heading">
                        <input
                          className="h-10 w-full rounded-sm border border-line bg-white px-3 text-sm"
                          onChange={(event) =>
                            updateSection(section.id, { title: event.target.value })
                          }
                          value={section.title}
                        />
                      </Field>
                      <Field label="Body">
                        <textarea
                          className="min-h-24 w-full resize-y rounded-sm border border-line bg-white p-3 text-sm leading-6"
                          onChange={(event) =>
                            updateSection(section.id, { body: event.target.value })
                          }
                          value={section.body}
                        />
                      </Field>
                    </div>
                  ))}
                </div>
              )}

              {activePanel === "design" && (
                <div className="grid gap-4">
                  <div>
                    <p className="text-sm font-semibold">Color themes</p>
                    <p className="mt-1 text-sm text-muted">
                      Free includes {FREE_LIMITS.colorThemes} themes. Paid unlocks all styles.
                    </p>
                  </div>
                  {availableThemes.map((theme) => (
                    <button
                      className={`rounded-md border p-3 text-left ${theme.name === site.theme.name ? "border-foreground" : "border-line"} bg-white`}
                      key={theme.name}
                      onClick={() => updateTheme(theme)}
                      type="button"
                    >
                      <div className="mb-3 flex gap-2">
                        {[theme.background, theme.text, theme.accent, theme.muted].map((color) => (
                          <span
                            className="size-7 rounded-sm border border-black/10"
                            key={color}
                            style={{ background: color }}
                          />
                        ))}
                      </div>
                      <p className="font-medium">{theme.name}</p>
                    </button>
                  ))}
                </div>
              )}

              {activePanel === "sections" && (
                <div className="grid gap-4">
                  <button
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
                    onClick={addSection}
                    type="button"
                  >
                    <Plus size={16} />
                    Add section
                  </button>
                  {site.plan === "free" && (
                    <p className="rounded-sm border border-line bg-white/70 p-3 text-sm text-muted">
                      Free sites can use {FREE_LIMITS.maxSections} sections. Switch to $3 for
                      more.
                    </p>
                  )}
                  {site.sections.map((section, sectionIndex) => (
                    <div className="rounded-md border border-line bg-white/70 p-3" key={section.id}>
                      <p className="font-medium">
                        {sectionIndex + 1}. {section.title}
                      </p>
                      <div className="mt-3 grid gap-2">
                        {(section.items ?? []).map((item, itemIndex) => (
                          <input
                            className="h-9 rounded-sm border border-line bg-white px-3 text-sm"
                            key={`${section.id}-${itemIndex}`}
                            onChange={(event) =>
                              updateItem(section.id, itemIndex, event.target.value)
                            }
                            value={item}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activePanel === "publish" && (
                <div className="grid gap-4">
                  <div className="rounded-md border border-line bg-white/70 p-4">
                    <p className="text-sm font-semibold">Publish route</p>
                    <p className="mt-2 font-mono text-sm text-muted">/site/{site.slug}</p>
                  </div>
                  <button
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
                    disabled={busy}
                    onClick={handlePublish}
                    type="button"
                  >
                    <Send size={16} />
                    Publish changes
                  </button>
                  <p className="text-sm leading-6 text-muted">
                    Free users can publish one site. Saved draft and published
                    page data go to Supabase when configured, with local demo
                    storage as the fallback.
                  </p>
                </div>
              )}
            </div>
          </aside>

          <section className="overflow-auto p-4 sm:p-8">
            <div className="mx-auto max-w-5xl">
              <div className="mb-3 flex items-center justify-between text-xs text-muted">
                <span>Live preview</span>
                <span>Desktop canvas</span>
              </div>
              <div className="premium-shadow rounded-md bg-white p-2">
                <SitePreview site={site} />
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}
