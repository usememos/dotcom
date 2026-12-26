import { FEATURED_SPONSORS } from "@/shared/data/sponsors";
import { cn } from "@/shared/lib/utils";
import { CarbonAdCard } from "@/shared/ui/carbon-ad-card";

export function MemoHeroSponsors() {
  return (
    <>
      <ul aria-label="Memos sponsors" className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        {FEATURED_SPONSORS.map((sponsor) => {
          // A fixed height plus the file's own dimensions reserves the logo's box before it loads.
          const logoClassName = "h-4 w-auto max-w-20 object-contain";
          const size = { width: sponsor.logoWidth, height: sponsor.logoHeight };

          return (
            <li key={sponsor.name}>
              <a
                href={sponsor.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                aria-label={sponsor.name}
                className="flex min-h-6 items-center rounded-sm pointer-coarse:min-h-[35px] transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mock-accent)]"
              >
                <img
                  src={sponsor.logo}
                  alt=""
                  {...size}
                  loading="lazy"
                  decoding="async"
                  className={cn(logoClassName, sponsor.logoDark && "dark:hidden")}
                />
                {sponsor.logoDark ? (
                  <img
                    src={sponsor.logoDark}
                    alt=""
                    {...size}
                    loading="lazy"
                    decoding="async"
                    className={cn(logoClassName, "hidden dark:block")}
                  />
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>

      <div className="mt-2">
        <CarbonAdCard variant="memo" />
      </div>
    </>
  );
}
