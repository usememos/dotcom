// @vitest-environment node

import { describe, expect, it } from "vitest";
import nextConfig from "../../../../next.config.mjs";
import apiDocsVersionManifest from "./api-docs-versions.json";

describe("API documentation redirects", () => {
  it("routes retired canonical and legacy slugs to the upgrade guide before the version-less fallback", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const retiredSlugs = apiDocsVersionManifest
      .filter((version) => version.archived)
      .flatMap((version) => [version.slug, ...(version.legacySlugs ?? [])]);
    const retiredRules = redirects.filter(
      (rule) => rule.source.startsWith("/docs/api/:version") && rule.destination === "/docs/operations/upgrade",
    );
    const versionlessRuleIndex = redirects.findIndex((rule) => rule.source.startsWith("/docs/api/:segment"));

    expect(retiredRules).toHaveLength(2);
    expect(retiredRules.some((rule) => rule.source.endsWith("/:rest*"))).toBe(true);
    expect(retiredRules.some((rule) => !rule.source.endsWith("/:rest*"))).toBe(true);

    for (const slug of retiredSlugs) {
      expect(retiredRules.every((rule) => rule.source.includes(slug))).toBe(true);
    }

    for (const rule of retiredRules) {
      expect(rule.permanent).toBe(true);
      expect(redirects.indexOf(rule)).toBeLessThan(versionlessRuleIndex);
    }
  });

  it("temporarily routes the newest release's monthly slug to the latest reference", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    const newest = apiDocsVersionManifest.find((version) => version.isLatest);
    const versionlessRuleIndex = redirects.findIndex((rule) => rule.source.startsWith("/docs/api/:segment"));
    const seriesRules = redirects.filter((rule) => rule.source.startsWith(`/docs/api/${newest?.seriesSlug}`));

    expect(newest?.seriesSlug).toBeDefined();
    expect(apiDocsVersionManifest.some((version) => version.slug === newest?.seriesSlug)).toBe(false);
    expect(seriesRules.map((rule) => [rule.source, rule.destination])).toEqual([
      [`/docs/api/${newest?.seriesSlug}`, "/docs/api/latest"],
      [`/docs/api/${newest?.seriesSlug}/:rest*`, "/docs/api/latest/:rest*"],
    ]);

    for (const rule of seriesRules) {
      // The monthly slug becomes a real page once a newer month ships.
      expect(rule.permanent).toBe(false);
      expect(redirects.indexOf(rule)).toBeLessThan(versionlessRuleIndex);
    }
  });
});
