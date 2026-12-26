import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeroIntroMarker } from "@/features/marketing/components/hero-intro-marker";
import styles from "@/features/marketing/components/home-hero.module.css";
import { MemoHeroMock } from "@/features/marketing/components/memo-hero-mock";
import { LATEST_SUPPORTED_VERSION } from "@/shared/memos/supported-versions";

interface HeroSectionProps {
  /** Defaults to the release the `latest` API reference documents, so the label follows version rotation. */
  version?: string;
  title: ReactNode;
}

const LABEL_CLASS =
  "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap sm:px-3 sm:text-[0.8125rem]";
const FACT_CLASS = `${LABEL_CLASS} bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300`;

/** Two plain facts, then the release as the one tinted, clickable label. */
function HeroLabels({ version }: { version: string }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
      <li className={FACT_CLASS}>Open source</li>
      <li className={FACT_CLASS}>Self-hosted</li>
      <li>
        <Link
          href={`/changelog/${version.replace(/\./g, "-")}`}
          prefetch={false}
          // The pseudo-element extends the 28px label to a 44px touch target without changing the row's height.
          className={`${LABEL_CLASS} group relative bg-brand-50 text-brand-700 transition-colors after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 dark:bg-brand-300/15 dark:text-brand-300 dark:hover:bg-brand-300/25 dark:focus-visible:outline-brand-300`}
        >
          <span>
            Release <span className="tabular-nums">{version.startsWith("0.") ? `v${version}` : version}</span>
          </span>
          <ArrowRightIcon
            aria-hidden="true"
            className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
          />
        </Link>
      </li>
    </ul>
  );
}

export function HeroSection({ version = LATEST_SUPPORTED_VERSION, title }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-white dark:bg-zinc-950">
      <HeroIntroMarker />
      <div className="site-container pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className={`${styles.copy} flex flex-col items-center text-center`}>
          <HeroLabels version={version} />

          {/* 8vw keeps the headline on two even lines from 320px up; a larger size forces a short middle line. */}
          <h1 className="mt-5 text-balance font-serif text-[clamp(1.5rem,8vw,4.5rem)] leading-none font-semibold tracking-[-0.04em] text-zinc-950 lg:mt-6 dark:text-zinc-50">
            {title}
          </h1>
        </div>

        {/* The gap and the width cap sit outside the scaled element so they are not scaled with it. */}
        <div className="mx-auto mt-10 max-w-[60rem] lg:mt-12">
          <div className={styles.heroPicture}>
            <MemoHeroMock />
          </div>
        </div>
      </div>
    </section>
  );
}
