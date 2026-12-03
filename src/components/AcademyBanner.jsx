import React from 'react';
import { ArrowUpRight, Compass, Clock } from 'lucide-react';
import siteLinks from '../data/site-links.json';

function hasValidUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export default function AcademyBanner() {
  const isPrimaryReady = hasValidUrl(siteLinks.primaryUrl);
  const links = Array.isArray(siteLinks.links) ? siteLinks.links : [];

  return (
    <section
      id="symbiosis-academy"
      className="mx-auto mt-12 max-w-[1520px] px-4 sm:px-6"
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#14161A]/90 p-6 sm:p-8">
        {/* Subtle warm ambient glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#C89B6E]/[0.06] blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Brand Identity */}
          <div className="max-w-xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C89B6E]/35 bg-[#C89B6E]/10 px-2.5 py-0.5 font-mono text-[10px] tracking-widest text-[#DFBA92] uppercase">
                <Compass className="h-3 w-3" />
                {siteLinks.brandSub || 'SYMBIOSIS ACADEMY'}
              </span>
              {!isPrimaryReady && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0B0C0E] px-2.5 py-0.5 text-[11px] text-[#A8A29E]">
                  <Clock className="h-3 w-3 text-[#C89B6E]" />
                  網站籌備中 · 預備連結區
                </span>
              )}
            </div>

            <h2 className="font-serif text-2xl font-semibold tracking-wide text-[#F5F5F4]">
              {siteLinks.brandName}
            </h2>

            <p className="text-xs leading-relaxed text-[#A8A29E] sm:text-sm">
              {siteLinks.tagline}
            </p>

            <div className="pt-1">
              {isPrimaryReady ? (
                <a
                  href={siteLinks.primaryUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C89B6E]/60 bg-[#C89B6E]/18 px-4 py-2 text-xs font-medium text-[#F5E4D0] transition hover:border-[#C89B6E] hover:bg-[#C89B6E]/28"
                >
                  <span>{siteLinks.primaryButtonLabel || '前往共生學堂官網'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-dashed border-white/15 bg-[#0B0C0E]/70 px-4 py-2 text-xs text-[#71717A]">
                  <span>{siteLinks.primaryButtonLabel || '前往共生學堂官網'}</span>
                  <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#A8A29E]">
                    Coming Soon
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: 3 Reserved Quick Link Cards */}
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
            {links.map((item) => {
              const ready = hasValidUrl(item.url);
              const cardContent = (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-serif text-sm font-medium text-[#F5F5F4] transition group-hover:text-[#F3DEC7]">
                      {item.label}
                    </span>
                    {ready ? (
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#C89B6E] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    ) : (
                      <span className="shrink-0 rounded border border-white/10 bg-[#14161A] px-1.5 py-0.5 font-mono text-[9px] text-[#71717A]">
                        預備中
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#71717A]">
                    {item.description}
                  </p>
                </>
              );

              if (ready) {
                return (
                  <a
                    key={item.id || item.label}
                    href={item.url.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#0B0C0E]/80 p-4 transition hover:-translate-y-0.5 hover:border-[#C89B6E]/55 hover:bg-[#111317]"
                  >
                    {cardContent}
                  </a>
                );
              }

              return (
                <div
                  key={item.id || item.label}
                  className="flex flex-col justify-between rounded-xl border border-dashed border-white/10 bg-[#0B0C0E]/50 p-4"
                >
                  {cardContent}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
