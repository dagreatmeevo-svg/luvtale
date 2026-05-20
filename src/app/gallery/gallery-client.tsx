"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { Nav } from "@/components/nav";
import { SitePreview } from "@/components/site-preview";
import {
  canUseTemplate,
  createWebsiteFromTemplate,
  templates,
} from "@/lib/templates";
import { getStoredPlan, setStoredPlan } from "@/lib/website-store";
import type { Plan } from "@/lib/types";

export function GalleryClient() {
  const params = useSearchParams();
  const planFromUrl = useMemo<Plan | null>(
    () => (params.get("plan") === "paid" ? "paid" : null),
    [params],
  );
  const [plan, setPlan] = useState<Plan>(() => planFromUrl ?? "paid");

  useEffect(() => {
    const storedPlan = planFromUrl ?? getStoredPlan();
    if (storedPlan !== plan) {
      window.requestAnimationFrame(() => {
        setPlan(storedPlan);
        setStoredPlan(storedPlan);
      });
      return;
    }

    if (!planFromUrl || planFromUrl === plan) {
      setStoredPlan(plan);
      return;
    }

    window.requestAnimationFrame(() => {
      setPlan(planFromUrl);
      setStoredPlan(planFromUrl);
    });
  }, [plan, planFromUrl]);

  function updatePlan(nextPlan: Plan) {
    setPlan(nextPlan);
    setStoredPlan(nextPlan);
  }

  return (
    <>
      <Nav />
      <main className="container-shell py-10">
        <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--rose)]">
              Template gallery
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-normal sm:text-5xl">Choose a sharp start.</h1>
            <p className="mt-4 max-w-2xl leading-7 text-muted">
              Local creative testing is fully unlocked right now: every template opens in the
              upgraded canvas editor with drag, layers, reveals, uploads, and publishing.
            </p>
          </div>
          <div className="inline-grid grid-cols-2 rounded-sm border border-line bg-white/70 p-1 text-sm">
            {(["free", "paid"] as Plan[]).map((item) => (
              <button
                className={`h-10 rounded-sm px-4 ${plan === item ? "bg-[#141414] text-[#f5f2ec]" : "text-muted"}`}
                key={item}
                onClick={() => updatePlan(item)}
                type="button"
              >
                {item === "free" ? "Free" : "$3 paid"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => {
            const locked = !canUseTemplate(template.id, plan);
            const preview = createWebsiteFromTemplate(template.id, template.free ? "free" : plan);

            return (
              <article className="group overflow-hidden rounded-md border border-line bg-white/78 shadow-[0_22px_70px_rgba(20,20,20,0.08)] backdrop-blur transition hover:-translate-y-1 hover:shadow-[0_28px_90px_rgba(20,20,20,0.14)]" key={template.id}>
                <div className="flex justify-center bg-[radial-gradient(circle_at_20%_0%,rgba(168,63,82,0.12),transparent_32%),linear-gradient(180deg,#f8f3eb,#e8ddd2)] p-5">
                  <SitePreview site={preview} compact />
                </div>
                <div className="border-t border-line bg-white/72 p-5">
                  <div className="mb-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                        {template.category}
                      </p>
                      <h2 className="mt-1 text-2xl font-semibold">{template.name}</h2>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-xs ${
                        template.free
                          ? "border-[var(--olive)]/30 text-[var(--olive)]"
                          : "border-[var(--amber)]/40 text-[var(--amber)]"
                      }`}
                    >
                      {template.free ? <Check size={13} /> : <LockKeyhole size={13} />}
                      {template.free ? "Free" : "Paid"}
                    </span>
                  </div>
                  <p className="min-h-12 text-sm leading-6 text-muted">{template.description}</p>
                  {locked ? (
                    <Link
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
                      href="/gallery?plan=paid"
                    >
                      Unlock for $3
                      <LockKeyhole size={15} />
                    </Link>
                  ) : (
                    <Link
                      className="mt-5 inline-flex h-10 items-center gap-2 rounded-sm bg-[#141414] px-4 text-sm font-medium text-[#f5f2ec]"
                      href={`/editor?template=${template.id}`}
                    >
                      Use template
                      <ArrowRight size={15} />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}
