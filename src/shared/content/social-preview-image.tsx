import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ContentSocialPreview } from "@/shared/content/social-preview";
import { SOCIAL_PREVIEW_IMAGE_SIZE } from "@/shared/content/social-preview";
import type { SocialPreviewArtwork, SocialPreviewLayout } from "@/shared/content/social-preview-artwork";
import { pickSocialPreviewArtwork } from "@/shared/content/social-preview-artwork";
import { MemosLockup } from "@/shared/ui/memos-lockup";

type SocialPreviewCopy = Pick<ContentSocialPreview, "title" | "description" | "imageDescription"> &
  Partial<Pick<ContentSocialPreview, "section" | "url">>;

interface RenderedArtwork {
  src: string;
  layout: SocialPreviewLayout;
}

const PAPER = "#f3ecde";
const INK = "#25363e";
const MUTED = "#52636b";

// The artworks are transparent and drawn for the paper color, which stays in code.
// Keep PNG output for social crawlers and load all assets locally at build time.
const artworkSources = new Map<string, Promise<string>>();
function loadArtwork(id: string): Promise<string> {
  let source = artworkSources.get(id);
  if (!source) {
    source = readFile(join(process.cwd(), "src/shared/content/social-preview-artwork", `${id}.png`)).then(
      (buffer) => `data:image/png;base64,${buffer.toString("base64")}`,
    );
    artworkSources.set(id, source);
  }
  return source;
}
const fontDefinitions = [
  {
    name: "Liberation Serif",
    weight: 400,
    file: "liberation-serif-regular.ttf",
  },
] as const;
// A local, licensed TTF makes every static preview independent of font services.
const fontsPromise = Promise.all(
  fontDefinitions.map(async (font) => {
    const buffer = await readFile(join(process.cwd(), "src/shared/content/fonts", font.file));
    return {
      name: font.name,
      data: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer,
      weight: font.weight,
      style: "normal" as const,
    };
  }),
);

function truncateText(value: string, maxLength: number): string {
  const normalized = value
    .trim()
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n+/g, "\n");
  if (normalized.length <= maxLength) return normalized;
  const excerpt = normalized.slice(0, maxLength - 1);
  const lastSpace = excerpt.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.65 ? excerpt.slice(0, lastSpace) : excerpt).replace(/[\s,;:—–-]+$/, "")}…`;
}

export function SocialPreviewImage({ preview, artwork }: { preview: SocialPreviewCopy; artwork: RenderedArtwork }) {
  const title = truncateText(preview.title, 100);
  const panel = artwork.layout === "panel";
  // Band cards have less height above the horizon, so they step down to the smallest size sooner.
  const titleSize = title.length > (panel ? 80 : 70) ? 52 : title.length > 55 ? 62 : 76;
  const imageDescription = preview.section === "Blog" || preview.section === "Changelog" ? preview.imageDescription?.trim() : undefined;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: PAPER,
        fontFamily: "Liberation Serif",
        color: INK,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <img src={artwork.src} alt="" width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
      {/* Panel cards sign at the lower left, on the artwork's ground line; band cards keep the lockup above the title. */}
      <div style={{ display: "flex", position: "absolute", left: 62, top: panel ? 508 : 46 }}>
        <MemosLockup height={64} label="" style={{ color: INK }} />
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: panel ? 50 : 148,
          left: 72,
          // Band artwork leaves more room beside the text and less below it, so its titles run
          // wider: four lines at 62px and a two-line summary must clear the horizon.
          width: panel ? 650 : 680,
          height: panel ? 450 : 368,
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Panel text rests slightly above the middle of the open paper; band text hangs from the top. */}
        {panel ? <div style={{ display: "flex", flexGrow: 45 }} /> : null}
        <div
          style={{
            display: "block",
            width: panel ? (titleSize === 62 ? 600 : 650) : 680,
            fontSize: titleSize,
            lineHeight: 1.06,
            fontWeight: 400,
            flexShrink: 0,
            letterSpacing: titleSize === 52 ? -1.5 : -2.15,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            // Satori balances against the full text. A line clamp would make it
            // treat truncated layouts as fitting and shrink long titles too far.
            textWrap: "balance",
          }}
        >
          {title}
        </div>
        {imageDescription ? (
          <div
            style={{
              display: "block",
              width: 620,
              marginTop: 20,
              fontSize: 34,
              lineHeight: 1.2,
              flexShrink: 0,
              color: MUTED,
              textWrap: "balance",
            }}
          >
            {imageDescription}
          </div>
        ) : null}
        {panel ? <div style={{ display: "flex", flexGrow: 55 }} /> : null}
      </div>
    </div>
  );
}

export async function createSocialPreviewImage(
  preview: SocialPreviewCopy,
  // A page keeps its artwork between builds; cards without a URL fall back to their title.
  { id, layout }: SocialPreviewArtwork = pickSocialPreviewArtwork(preview.url ?? preview.title),
) {
  const [src, fonts] = await Promise.all([loadArtwork(id), fontsPromise]);
  return new ImageResponse(<SocialPreviewImage preview={preview} artwork={{ src, layout }} />, { ...SOCIAL_PREVIEW_IMAGE_SIZE, fonts });
}
