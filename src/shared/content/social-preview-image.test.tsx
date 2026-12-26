// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GET as getDefaultImage } from "@/app/og/home/image.png/route";
import { getDocsSocialPreview } from "@/features/docs/lib/social-preview";
import {
  getBlogIndexSocialPreview,
  getBlogSocialPreview,
  getChangelogIndexSocialPreview,
  getChangelogSocialPreview,
} from "@/features/editorial/lib/social-preview";
import { BRAND_DESCRIPTION, BRAND_HEADLINE } from "@/shared/lib/branding";
import { buildContentMetadata } from "./social-preview";
import { pickSocialPreviewArtwork, socialPreviewArtworks } from "./social-preview-artwork";
import { createSocialPreviewImage, SocialPreviewImage } from "./social-preview-image";

const description = BRAND_DESCRIPTION;
const artworkDir = "src/shared/content/social-preview-artwork";
const panel = { src: "panel.png", layout: "panel" } as const;
const band = { src: "band.png", layout: "band" } as const;

describe("social preview artwork", () => {
  it("keeps the default image's public cache policy", async () => {
    const response = await getDefaultImage();
    expect(response.headers.get("cache-control")).toBe("public,max-age=86400,stale-while-revalidate=604800");
    await response.arrayBuffer();
  });

  it("keeps the artwork series local, compact, and independent of the paper", async () => {
    const files = (await readdir(artworkDir)).filter((file) => file.endsWith(".png")).sort();
    expect(files).toEqual(socialPreviewArtworks.map((artwork) => `${artwork.id}.png`).sort());
    for (const file of files) {
      const png = await readFile(`${artworkDir}/${file}`);
      expect(png.byteLength).toBeLessThan(160_000);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      expect(png[25]).toBe(3); // Indexed color keeps generated cards under the size budget.
      expect(png.includes("tRNS")).toBe(true); // Transparent: the paper belongs to the renderer.
    }
  });

  it("names each artwork after the layout it uses", () => {
    for (const artwork of socialPreviewArtworks) {
      expect(artwork.id.startsWith(`${artwork.layout}-`)).toBe(true);
    }
    expect(new Set(socialPreviewArtworks.map((artwork) => artwork.layout))).toEqual(new Set(["panel", "band"]));
  });

  it("gives a page the same artwork on every build and spreads pages across the series", () => {
    const urls = Array.from({ length: 200 }, (_, index) => `https://usememos.com/changelog/0-${index}-0`);
    const picked = urls.map((url) => pickSocialPreviewArtwork(url).id);
    expect(picked).toEqual(urls.map((url) => pickSocialPreviewArtwork(url).id));
    expect(new Set(picked).size).toBe(socialPreviewArtworks.length);
  });

  it("uses the official outlined lockup on the paper palette", () => {
    const html = renderToStaticMarkup(
      <SocialPreviewImage preview={{ title: BRAND_HEADLINE, description, section: "Blog" }} artwork={panel} />,
    );
    expect(html).not.toContain(">Memos</span>");
    expect(html).toContain("font-family:Liberation Serif");
    expect(html.match(/font-weight:400/g)).toHaveLength(1);
    expect(html).toContain("font-size:76px");
    expect(html).toContain("background:#f3ecde");
    expect(html).toContain("color:#25363e");
    expect(html).not.toMatch(/#c0d9e3|#79a9c8/);
    expect(html).toContain('viewBox="0 0 625.4569 190.0000"');
    expect(html).toContain('height="64"');
    expect(html.match(/<img /g)).toHaveLength(1);
    expect(html.match(/<svg /g)).toHaveLength(1);
    expect(html).not.toMatch(/badge|Blog|text-shadow|gradient/);
  });

  it("places the lockup and text as each layout requires", () => {
    const preview = { title: BRAND_HEADLINE, description };
    const panelHtml = renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={panel} />);
    expect(panelHtml).toContain("left:62px;top:508px");
    expect(panelHtml).toContain("top:50px;left:72px;width:650px;height:450px");
    expect(panelHtml).toContain("flex-grow:45");
    expect(panelHtml).toContain("flex-grow:55");
    const bandHtml = renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={band} />);
    expect(bandHtml).toContain("left:62px;top:46px");
    expect(bandHtml).toContain("top:148px;left:72px;width:680px;height:368px");
    expect(bandHtml).not.toContain("flex-grow");
  });

  it("steps band titles down a size sooner so a summary clears the horizon", () => {
    const preview = { title: "A".repeat(75), description };
    expect(renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={panel} />)).toContain("font-size:62px");
    expect(renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={band} />)).toContain("font-size:52px");
    const real = { title: "Declarative Configuration: Plan and Apply Your Instance as Code", description };
    const bandHtml = renderToStaticMarkup(<SocialPreviewImage preview={real} artwork={band} />);
    expect(bandHtml).toContain("font-size:62px");
    expect(bandHtml).toContain("width:680px;font-size:62px");
  });

  it("bounds long copy and escapes content", () => {
    const html = renderToStaticMarkup(
      <SocialPreviewImage preview={{ title: "<script> ".repeat(30), description: "Description ".repeat(50) }} artwork={band} />,
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("…");
    expect(html).toContain("overflow:hidden");
    expect(html).toContain("word-break:break-word");
    expect(html).toContain("text-wrap:balance");
    expect(html).not.toContain("line-clamp");
    expect(html).not.toContain("undefined");
  });

  it("keeps descriptions in metadata without crowding the image", () => {
    const fullDescription = "Official Memos documentation — install and self-host with Docker, configure storage and authentication.";
    const preview = getDocsSocialPreview({
      url: "/docs",
      slugs: [],
      data: { title: "Documentation", description: fullDescription },
    });
    const html = renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={panel} />);
    expect(html).toContain("Documentation");
    expect(html).not.toContain("Install and configure Memos.");
    expect(html).not.toContain(fullDescription);
    const metadata = buildContentMetadata(preview);
    expect(metadata.openGraph?.description).toBe(fullDescription);
    expect(metadata.twitter?.description).toBe(fullDescription);
  });

  it.each([
    ["Blog", getBlogSocialPreview],
    ["Changelog", getChangelogSocialPreview],
  ] as const)("renders authored %s summaries without replacing the metadata description", (section, getPreview) => {
    const imageDescription = "Spaces, inline images, and Views.";
    const preview = getPreview({
      url: `/${section.toLowerCase()}/example`,
      slugs: ["example"],
      data: { title: "Release v0.31.0", description, image_description: imageDescription },
    });
    const html = renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={panel} />);
    expect(html).toContain(imageDescription);
    expect(html).not.toContain(description);
    expect(html).toContain("font-size:76px");
    expect(html).toContain("font-size:34px");
    expect(html).toContain("color:#52636b");
    const metadata = buildContentMetadata(preview);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
  });

  it("keeps indexes and articles without authored summaries title-only", () => {
    const previews = [
      getBlogIndexSocialPreview(),
      getChangelogIndexSocialPreview(),
      getBlogSocialPreview({ url: "/blog/example", slugs: ["example"], data: { title: "Example", description } }),
      getChangelogSocialPreview({ url: "/changelog/0-1-0", slugs: ["0-1-0"], data: { title: "Release v0.1.0" } }),
    ];
    for (const preview of previews) {
      const html = renderToStaticMarkup(<SocialPreviewImage preview={preview} artwork={panel} />);
      expect(preview.imageDescription).toBeUndefined();
      expect(html).not.toContain(preview.description);
      expect(html).not.toContain("font-size:34px");
    }
  });

  it("preserves explicit blog covers when an image summary is provided", () => {
    const preview = getBlogSocialPreview({
      url: "/blog/example",
      slugs: ["example"],
      data: { title: "Example", description, image_description: "A short summary.", feature_image: "/cover.png" },
    });
    expect(preview.imageSourceKind).toBe("explicit");
    expect(preview.imageUrl).toBe("https://usememos.com/cover.png");
  });

  it("escapes authored summaries and ignores whitespace-only copy", () => {
    const preview = { title: "Example", description, section: "Blog" as const };
    const html = renderToStaticMarkup(
      <SocialPreviewImage preview={{ ...preview, imageDescription: "<script>alert(1)</script>" }} artwork={panel} />,
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    const emptyHtml = renderToStaticMarkup(<SocialPreviewImage preview={{ ...preview, imageDescription: "  " }} artwork={panel} />);
    expect(emptyHtml).not.toContain("font-size:34px");
  });

  const titles = [
    "Blog",
    "Memos 0.31.0",
    "Choosing a Storage for Your Resource: Database, S3 or Local Storage?",
    "Deployment-managed configuration for your self-hosted Memos instance and connected applications",
    "A".repeat(120),
  ];
  it.each(socialPreviewArtworks.flatMap((artwork) => titles.map((title) => [artwork.id, title, artwork] as const)))(
    "renders a compact 1200 × 630 PNG on %s for %s",
    async (_id, title, artwork) => {
      const response = await createSocialPreviewImage(
        { title, description, section: "Blog", imageDescription: "How storage choices affect performance and backups." },
        artwork,
      );
      expect(response.headers.get("content-type")).toBe("image/png");
      const png = Buffer.from(await response.arrayBuffer());
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect(png.readUInt32BE(16)).toBe(1200);
      expect(png.readUInt32BE(20)).toBe(630);
      expect(png.byteLength).toBeLessThan(300_000);
    },
  );
});
