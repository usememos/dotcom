import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  apiDocsVersions,
  getApiDocsVersionDescription,
  getApiDocsVersionLabel,
  isApiDocsVersion,
  isKnownApiDocsVersion,
  isSearchableDocsPath,
  latestApiDocsVersion,
} from "./api-docs";

describe("apiDocsVersions", () => {
  it("exposes only the three published API references", () => {
    expect(apiDocsVersions).toHaveLength(3);
    expect(apiDocsVersions.map((version) => version.slug)).toEqual(["latest", "26-10", "next"]);
  });

  it("defaults to the newest release and lists unreleased main last", () => {
    const [newest, previous, unreleased] = apiDocsVersions;

    expect(latestApiDocsVersion).toBe("latest");
    expect(newest.isLatest).toBe(true);
    expect(newest.unreleased).toBeUndefined();
    expect(previous.isLatest).toBeUndefined();
    expect(unreleased.unreleased).toBe(true);
    expect(unreleased.sourceRef).toBe("main");
  });

  it("labels release snapshots with the exact tag they were generated from", () => {
    for (const version of apiDocsVersions.filter((entry) => !entry.unreleased)) {
      expect(version.label).toBe(version.snapshotVersion);
      expect(version.sourceRef).toBe(`refs/tags/${version.snapshotVersion}`);
      expect(version.label).not.toMatch(/\.x$/);
      expect(version.releasedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(getApiDocsVersionLabel(version.slug)).toBe(version.snapshotVersion);
    }
  });

  it("describes each version by release status and date", () => {
    expect(apiDocsVersions.map(getApiDocsVersionDescription)).toEqual([
      "Latest release · Nov 28, 2026",
      "Released Oct 31, 2026",
      "main branch · not yet released",
    ]);
  });

  it("does not treat archived snapshots as public routes", () => {
    expect(isApiDocsVersion("0-31")).toBe(false);
    expect(isKnownApiDocsVersion("0-31")).toBe(true);
    expect(isApiDocsVersion("0-29")).toBe(false);
    expect(isKnownApiDocsVersion("0-29")).toBe(true);
    expect(isApiDocsVersion("0-28")).toBe(false);
    expect(isKnownApiDocsVersion("0-28")).toBe(true);
  });

  it("uses each published snapshot's API path in the schema and overview", () => {
    for (const version of apiDocsVersions) {
      const schema = readFileSync(join(process.cwd(), "openapi", `${version.slug}.yaml`), "utf8");
      const overview = readFileSync(join(process.cwd(), "content/docs/api", version.slug, "index.mdx"), "utf8");
      const paths = [...schema.matchAll(/^ {4}(\/api\/[^\n]+):$/gm)].map((match) => match[1]);

      expect(paths.length).toBeGreaterThan(0);
      expect(paths.every((path) => path.startsWith(`${version.apiBasePath}/`))).toBe(true);
      expect(overview).toContain(`https://your-memos-instance.com${version.apiBasePath}`);
      expect(overview).toContain(`https://your-memos-instance.com${version.apiBasePath}/memos?pageSize=10`);
      expect(schema).toContain(version.unreleased ? "url: '{instanceUrl}'" : "url: https://demo.usememos.com");
      expect(schema).toContain(`version: "${version.snapshotVersion}"`);
    }
  });

  it("publishes the 26.11 attachment API without the removed reaction setting", () => {
    for (const slug of ["latest", "next"]) {
      const schema = readFileSync(join(process.cwd(), "openapi", `${slug}.yaml`), "utf8");

      expect(schema).toContain("replaceAttachment:");
      expect(schema).not.toContain("memoRelatedSetting:");
      expect(schema).not.toContain("InstanceSetting_MemoRelatedSetting:");
    }
  });
});

describe("isSearchableDocsPath", () => {
  it("keeps regular documentation and the API landing page searchable", () => {
    expect(isSearchableDocsPath("/docs/usage/writing-markdown")).toBe(true);
    expect(isSearchableDocsPath("/docs/api")).toBe(true);
  });

  it("keeps the newest release's API reference searchable", () => {
    expect(isSearchableDocsPath(`/docs/api/${latestApiDocsVersion}`)).toBe(true);
    expect(isSearchableDocsPath(`/docs/api/${latestApiDocsVersion}/memoservice/ListMemos`)).toBe(true);
  });

  it("excludes older and unreleased API snapshots", () => {
    expect(isSearchableDocsPath("/docs/api/next")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/next/memoservice/ListMemos")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/26-10/memoservice/ListMemos")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/0-31/memoservice/ListMemos")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/0-30")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/0-29/memoservice/ListMemos")).toBe(false);
    expect(isSearchableDocsPath("/docs/api/0-28/memoservice/ListMemos")).toBe(false);
  });
});
