import type { WebsiteContent } from "@/lib/types";
import { CanvasRenderer } from "./canvas-renderer";

type Props = {
  site: WebsiteContent;
  compact?: boolean;
};

export function SitePreview({ site, compact = false }: Props) {
  if (site.canvas) {
    if (compact) {
      return (
        <div className="h-[472px] w-[242px] overflow-hidden rounded-md bg-white shadow-[0_24px_60px_rgba(20,20,20,0.18)]">
          <div className="origin-top-left scale-[0.62]">
            <CanvasRenderer device="mobile" fitToViewport={false} site={site} />
          </div>
        </div>
      );
    }

    return (
      <div className="grid min-h-screen place-items-center overflow-hidden px-3 py-4 sm:px-6">
        <CanvasRenderer site={site} />
      </div>
    );
  }

  return (
    <article
      className={`mini-preview overflow-hidden rounded-md border border-black/10 ${compact ? "text-[8px]" : ""}`}
      style={
        {
          "--site-bg": site.theme.background,
          "--site-text": site.theme.text,
          "--site-accent": site.theme.accent,
          "--site-muted": site.theme.muted,
        } as React.CSSProperties
      }
    >
      <section className={`${compact ? "p-4" : "p-8 sm:p-12"}`}>
        <div className="mb-8 flex items-center justify-between gap-6">
          <span className="font-mono uppercase tracking-[0.28em] accent">
            {site.templateId.replace("-", " ")}
          </span>
          <span className="h-px flex-1 bg-current opacity-15" />
          <span className="font-mono uppercase tracking-[0.18em] muted-copy">
            {site.isPublished ? "Published" : "Draft"}
          </span>
        </div>
        <div className="grid gap-8 md:grid-cols-[1.05fr_0.95fr] md:items-center">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] accent">
              {site.sections[0]?.eyebrow}
            </p>
            <h1
              className={`${compact ? "text-2xl" : "text-5xl sm:text-7xl"} max-w-[11ch] font-semibold leading-[0.92] tracking-normal`}
            >
              {site.title}
            </h1>
            <p
              className={`${compact ? "mt-3 text-xs" : "mt-6 text-lg"} max-w-xl leading-7 muted-copy`}
            >
              {site.sections[0]?.body}
            </p>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-black/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={site.heroImage}
              alt=""
              className="h-full w-full object-cover mix-blend-multiply"
            />
            <div className="absolute inset-4 border border-white/40" />
          </div>
        </div>
      </section>
      {site.sections.slice(1).map((section, index) => (
        <section
          key={section.id}
          className={`border-t border-current/10 ${compact ? "p-4" : "p-8 sm:p-12"}`}
        >
          <div className="grid gap-6 md:grid-cols-[0.6fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] accent">
                {section.eyebrow}
              </p>
              <h2 className={`${compact ? "mt-2 text-lg" : "mt-3 text-3xl"} font-semibold`}>
                {section.title}
              </h2>
            </div>
            <div>
              <p className={`${compact ? "text-xs" : "text-base"} leading-7 muted-copy`}>
                {section.body}
              </p>
              {Boolean(section.items?.length) && (
                <div className="mt-5 grid gap-2">
                  {section.items?.map((item) => (
                    <div
                      className="flex items-center justify-between border-b border-current/10 py-2"
                      key={item}
                    >
                      <span>{item}</span>
                      <span className="font-mono text-xs opacity-50">
                        {(index + 1).toString().padStart(2, "0")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      ))}
    </article>
  );
}
