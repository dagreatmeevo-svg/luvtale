import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, LockKeyhole, Sparkles } from "lucide-react";
import { Nav } from "@/components/nav";
import { SitePreview } from "@/components/site-preview";
import { createWebsiteFromTemplate, templates } from "@/lib/templates";

const sample = createWebsiteFromTemplate("profilito", "paid");

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="container-shell grid min-h-[calc(100vh-64px)] gap-10 py-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-sm border border-line bg-white/60 px-3 py-2 text-sm text-muted">
              <Sparkles size={15} />
              Premium mini-sites from polished templates
            </div>
            <h1 className="text-5xl font-semibold leading-[0.96] tracking-normal text-foreground sm:text-7xl">
              Luvtale
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
              Build sharp one-page websites for personal notes, profiles,
              launches, and resumes. Pick a template, edit everything, publish a
              route, and share it without wrestling a blank page.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/gallery"
                className="focus-ring inline-flex h-12 items-center gap-2 rounded-sm bg-[#141414] px-5 text-sm font-medium text-[#f5f2ec]"
              >
                Start building
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/editor?template=blank"
                className="focus-ring inline-flex h-12 items-center rounded-sm border border-line bg-white/60 px-5 text-sm font-medium"
              >
                Open editor
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="premium-shadow overflow-hidden rounded-md border border-white/50 bg-black">
              <Image
                src="/images/luvtale-hero.png"
                alt="Generated premium Luvtale website examples"
                width={1400}
                height={1000}
                priority
                className="h-auto w-full"
              />
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-[#151515] py-16 text-[#fff8ec]">
          <div className="container-shell grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[#bd8b45]">
                Template system
              </p>
              <h2 className="mt-4 max-w-xl text-4xl font-semibold tracking-normal">
                Premium starting points without locking you into a rigid page.
              </h2>
              <p className="mt-5 max-w-xl leading-7 text-[#d6cbbf]">
                Templates cover Blank, Apology, Birthday, Confession, Love
                Letter, Profilito, and Resume. Free users get three templates;
                the $3 plan unlocks the full set and advanced editing.
              </p>
              <div className="mt-8 grid gap-3 text-sm">
                {templates.slice(0, 4).map((template) => (
                  <div
                    className="flex items-center justify-between border-b border-white/12 py-3"
                    key={template.id}
                  >
                    <span>{template.name}</span>
                    <span className="text-[#bd8b45]">
                      {template.free ? "Free" : "Paid"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="overflow-hidden rounded-md border border-white/12">
              <Image
                src="/images/luvtale-template-collage.png"
                alt="Generated collage of Luvtale template examples"
                width={1400}
                height={900}
                className="h-auto w-full"
              />
            </div>
          </div>
        </section>

        <section className="container-shell py-16">
          <div className="grid gap-10 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--rose)]">
                Editor preview
              </p>
              <h2 className="mt-4 text-4xl font-semibold">Fast edits, live output.</h2>
              <p className="mt-5 leading-7 text-muted">
                Edit text, images, colors, and page sections from one clean
                workspace. Save drafts and publish shareable routes inside the
                app.
              </p>
            </div>
            <div className="glass-panel rounded-md p-3">
              <SitePreview site={sample} compact />
            </div>
          </div>
        </section>

        <section id="pricing" className="border-t border-line py-16">
          <div className="container-shell">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--olive)]">
                Pricing
              </p>
              <h2 className="mt-4 text-4xl font-semibold">Simple limits for the MVP.</h2>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="glass-panel rounded-md p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-semibold">Free</h3>
                  <span className="font-mono text-sm">$0</span>
                </div>
                <ul className="mt-6 grid gap-3 text-sm text-muted">
                  {["3 templates only", "Limited edits and features", "One published website"].map(
                    (item) => (
                      <li className="flex items-center gap-2" key={item}>
                        <Check size={16} className="text-[var(--olive)]" />
                        {item}
                      </li>
                    ),
                  )}
                </ul>
              </div>
              <div className="rounded-md bg-[#141414] p-6 text-[#f5f2ec] premium-shadow">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-semibold">$3 Plan</h3>
                  <span className="font-mono text-sm">$3</span>
                </div>
                <ul className="mt-6 grid gap-3 text-sm text-[#f5f2ec]/75">
                  {["All templates unlocked", "More themes and sections", "Multiple published websites"].map(
                    (item) => (
                      <li className="flex items-center gap-2" key={item}>
                        <Check size={16} />
                        {item}
                      </li>
                    ),
                  )}
                </ul>
                <Link
                  href="/gallery?plan=paid"
                  className="mt-6 inline-flex h-11 items-center gap-2 rounded-sm bg-background px-4 text-sm font-medium text-foreground"
                >
                  Unlock gallery
                  <LockKeyhole size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
