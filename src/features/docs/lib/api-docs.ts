import apiDocsVersionsData from "./api-docs-versions.json";

export interface ApiDocsVersion {
  slug: string;
  /** The exact release the snapshot was taken from, or "Unreleased" for `main`. */
  label: string;
  sourceRef: string;
  snapshotVersion: string;
  /** Release date of the snapshot tag (YYYY-MM-DD). Absent for `main`. */
  releasedAt?: string;
  /**
   * The monthly slug the newest release moves to once a newer month ships.
   * Until then it redirects (temporarily) to this version.
   */
  seriesSlug?: string;
  apiBasePath?: string;
  legacySlugs?: string[];
  /** The newest release: the default, indexed, and searchable reference. */
  isLatest?: boolean;
  /** Built from `main`; not recommended for integrations. */
  unreleased?: boolean;
  archived?: boolean;
}

const apiDocsVersionManifest = apiDocsVersionsData as ApiDocsVersion[];

/**
 * The three API references published on usememos.com, in selector order: the
 * newest release, the previous month's last release, then unreleased `main`.
 */
export const apiDocsVersions = apiDocsVersionManifest.filter((version) => !version.archived);

export const latestApiDocsVersion = apiDocsVersions.find((version) => version.isLatest)?.slug ?? apiDocsVersions[0]?.slug ?? "latest";

export function isApiDocsVersion(slug?: string): slug is string {
  return Boolean(slug && apiDocsVersions.some((version) => version.slug === slug));
}

/** Includes published versions and retained historical snapshot slugs. */
export function isKnownApiDocsVersion(slug?: string): slug is string {
  return Boolean(slug && apiDocsVersionManifest.some((version) => version.slug === slug));
}

export function getApiDocsVersionLabel(slug?: string): string {
  return apiDocsVersions.find((version) => version.slug === slug)?.label ?? slug ?? latestApiDocsVersion;
}

const releaseDateFormatter = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** One-line context for a version in the selector. */
export function getApiDocsVersionDescription(version: ApiDocsVersion): string {
  if (version.unreleased) {
    return "main branch · not yet released";
  }

  const releasedAt = version.releasedAt ? releaseDateFormatter.format(new Date(version.releasedAt)) : undefined;
  if (version.isLatest) {
    return releasedAt ? `Latest release · ${releasedAt}` : "Latest release";
  }

  return releasedAt ? `Released ${releasedAt}` : `Release ${version.label}`;
}

export function getApiDocsVersionPath(version: string, segments: string[] = []): string {
  const suffix = segments.length > 0 ? `/${segments.join("/")}` : "";
  return `/docs/api/${version}${suffix}`;
}

/**
 * Search should index the newest release's API reference without mixing
 * near-identical older or unreleased snapshots into every result set. Non-API
 * documentation and the versionless API landing path remain searchable.
 */
export function isSearchableDocsPath(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "docs" || segments[1] !== "api" || !isKnownApiDocsVersion(segments[2])) {
    return true;
  }

  return segments[2] === latestApiDocsVersion;
}
