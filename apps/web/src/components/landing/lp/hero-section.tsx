import { ArrowRightIcon, BadgeCheckIcon, SearchIcon } from "lucide-react";
import Link from "next/link";

import type { LpCopy } from "@/lib/landing/lp-copy";
import { LP_ANCHORS } from "@/lib/landing/lp-data";

import { FigureCaption, StatPill } from "./atoms";

export function HeroSection({ copy }: { copy: LpCopy["hero"] }) {
  return (
    <section id={LP_ANCHORS.hero} className="lp-hero" aria-labelledby="lp-hero-title">
      <div className="lp-container">
        <div className="lp-hero__grid">
          <div>
            <div className="lp-hero__badge">
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF5B00] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF5B00]" />
              </span>
              <span>{copy.badge}</span>
            </div>
            <h1 id="lp-hero-title" className="lp-display lp-h1">
              {copy.title}
            </h1>
            <p className="lp-hero__lede">{copy.lede}</p>
            <form
              action="/portal"
              method="get"
              role="search"
              aria-label="Search your road or project"
              className="mt-5 flex flex-col sm:flex-row gap-2 max-w-xl"
            >
              <label htmlFor="lp-hero-search" className="sr-only">
                Search your road or project
              </label>
              <input
                id="lp-hero-search"
                name="q"
                type="search"
                placeholder="Search your road or project (e.g. Galle Road, Baseline)..."
                className="min-h-11 flex-1 rounded-lg border border-border bg-surface px-3.5 text-sm text-text placeholder:text-text-muted focus:outline-2 focus:outline-offset-2 focus:outline-ring"
              />
              <button
                type="submit"
                className="lp-btn lp-btn--primary min-h-11 shrink-0"
              >
                <SearchIcon aria-hidden="true" width={18} height={18} />
                <span>Search</span>
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Quick tasks">
              <Link
                href="/portal/map"
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text hover:bg-surface-muted"
              >
                Find roadworks near me
              </Link>
              <Link
                href="/portal/report"
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text hover:bg-surface-muted"
              >
                Report a problem
              </Link>
              <Link
                href="/portal/track"
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text hover:bg-surface-muted"
              >
                Track my request
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 text-sm font-medium text-text hover:bg-surface-muted"
              >
                Contact helpdesk
              </Link>
            </div>
            <div className="lp-hero__actions">
              <Link href={`#${LP_ANCHORS.capabilities}`} className="lp-btn lp-btn--primary">
                {copy.ctaPrimary}
                <ArrowRightIcon aria-hidden="true" width={18} height={18} />
              </Link>
              <Link href="/projects" className="lp-btn lp-btn--secondary">
                <SearchIcon aria-hidden="true" width={18} height={18} />
                {copy.ctaSecondary}
              </Link>
            </div>
            <div className="lp-hero__stats" role="group" aria-label="Key infrastructure metrics">
              {copy.stats.map((stat, idx) => (
                <StatPill key={stat.value} {...stat} accent={idx === 2} />
              ))}
            </div>
          </div>
          <div className="lp-hero__figwrap">
            <div className="lp-hero__frame">
              <FigureCaption
                hero
                priority
                src="/landing/lp/hero-coordination.jpg"
                alt={copy.imageAlt}
                sizes="(min-width: 1280px) 660px, (min-width: 1024px) 52vw, 100vw"
                label={copy.figLabel}
                title={copy.figTitle}
                caption={copy.figCaption}
                chip={copy.figChip}
                dot="var(--lp-success)"
              />
            </div>
            <div className="lp-hero__calibrated">
              <div className="lp-hero__calibrated-icon">
                <BadgeCheckIcon aria-hidden="true" width={20} height={20} />
              </div>
              <div>
                <strong>{copy.calibratedTitle}</strong>
                <span>{copy.calibratedNote}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

