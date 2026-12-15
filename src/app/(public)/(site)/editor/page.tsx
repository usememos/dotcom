import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import { EditorInstallCommand } from "@/features/marketing/components/editor-install-command";
import { EditorPlayground } from "@/features/marketing/components/editor-playground";
import { CodeFrame, PreservedSourceFigure, ShortcutLedger, SizeComparison } from "@/features/marketing/components/editor-showcase";
import styles from "@/features/marketing/components/editor-showcase.module.css";
import {
  EDITOR_ARCHITECTURE_DOC_URL,
  EDITOR_COMPARISON_MEASURED_ON,
  EDITOR_GITHUB_URL,
  EDITOR_LICENSE_URL,
  EDITOR_NPM_URL,
  EDITOR_PACKAGE_NAME,
  EDITOR_REACT_SNIPPET,
  EDITOR_README_URL,
  EDITOR_SIZE_MEASURED_ON,
  EDITOR_SYNTAX_DOC_URL,
  EDITOR_THEME_SNIPPET,
  EDITOR_VANILLA_SNIPPET,
  EDITOR_VERSION,
} from "@/features/marketing/data/editor";
import {
  absoluteUrl,
  BASE_URL,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildMarketingMetadata,
  type FaqItem,
  SITE_NAME,
} from "@/shared/lib/seo";
import { JsonLdScript } from "@/shared/ui/json-ld-script";

// The raw-Markdown voice of this page. Scoped to the route through a CSS variable.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-editor-mono",
});

const PAGE_TITLE = "Memos Editor - A Block Editor for Markdown";
const PAGE_DESCRIPTION =
  "Try the open-source Markdown editor inside Memos. Edit blocks or highlighted source, resize images, and see the Markdown your app would save.";
const OG_IMAGE_URL = `${BASE_URL}/og/editor/image.png`;

const baseMetadata = buildMarketingMetadata({ title: PAGE_TITLE, description: PAGE_DESCRIPTION, path: "/editor" });

export const metadata: Metadata = {
  ...baseMetadata,
  keywords: ["markdown editor", "block editor", "react markdown editor", "commonmark", "gfm", "wysiwyg markdown", "open source editor"],
  openGraph: {
    ...baseMetadata.openGraph,
    images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: `${PAGE_TITLE} - ${SITE_NAME}` }],
  },
  twitter: {
    ...baseMetadata.twitter,
    images: [OG_IMAGE_URL],
  },
};

const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { href: "/", name: "Home" },
  { href: "/editor", name: "Editor" },
]);

const sourceCodeJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: EDITOR_PACKAGE_NAME,
  alternateName: "Memos Editor",
  description:
    "A block editor for Markdown with zero runtime dependencies, for React or any web app. CommonMark and GFM in, the same Markdown out.",
  url: absoluteUrl("/editor"),
  codeRepository: EDITOR_GITHUB_URL,
  programmingLanguage: "TypeScript",
  runtimePlatform: "Web browser",
  version: EDITOR_VERSION,
  license: EDITOR_LICENSE_URL,
  downloadUrl: EDITOR_NPM_URL,
  keywords: "markdown editor, block editor, react, commonmark, gfm",
  isPartOf: { "@type": "SoftwareApplication", name: SITE_NAME, url: BASE_URL },
  author: { "@type": "Organization", name: SITE_NAME, url: BASE_URL },
};

const HERO_LINKS = [
  { label: "GitHub", href: EDITOR_GITHUB_URL },
  { label: "npm", href: EDITOR_NPM_URL },
  { label: "README", href: EDITOR_README_URL },
] as const;

const PRINCIPLES = [
  {
    title: "One document, two ways to edit",
    description: "Switch between blocks and Markdown source without losing your undo history. Your app stores a Markdown string.",
  },
  {
    title: "Familiar syntax",
    description: "A callout saves as a GitHub alert. A collapsible section saves as a <details> element with its title in <summary>.",
  },
  {
    title: "Unsupported structures stay editable",
    description: "If a nested quote is too complex for the block editor, you can edit its Markdown directly alongside the other blocks.",
  },
] as const;

/** Each feature with the keystroke or Markdown that triggers it. */
const BLOCK_FEATURES = [
  {
    specimen: "/table",
    title: "Slash menu",
    description:
      "Type / to insert a table, list, or code block. Headings, tables, and code blocks remain editable inside quotes and callouts.",
  },
  {
    specimen: "⌘B  ⌘I  ⌘K",
    title: "Formatting and links",
    description:
      "Select text to open the toolbar. Paste a URL over the selection to make it a link, or use the link card to change the address.",
  },
  {
    specimen: "![alt](url)",
    title: "Images",
    description:
      "Type or paste the URL and close the parenthesis. Select the image to edit its alt text or resize it. Place it in its own paragraph to align it.",
  },
  {
    specimen: "Esc",
    title: "Block selection",
    description: "Press Escape to select a block. Extend the selection to copy, duplicate, delete, or change several blocks together.",
  },
  {
    specimen: "#work  @ada  :wave",
    title: "Autocomplete",
    description: "Find tags, people, and emoji in both modes. Your app supplies the suggestions and decides what each choice inserts.",
  },
  {
    specimen: "Blocks ⇄ Source",
    title: "Source mode",
    description:
      "Edit highlighted Markdown directly. Formatting shortcuts wrap text in markers, Enter continues lists, and pasted HTML becomes Markdown.",
  },
] as const;

const EXTENSION_POINTS = [
  {
    title: "Math and footnotes",
    description: "Supply a renderer for math formulas. Enable footnotes to collect definitions at the end in read-only mode.",
  },
  {
    title: "Tags and mentions",
    description: "Define what counts as a tag or mention, how it looks, and what happens when someone clicks it.",
  },
  {
    title: "File uploads",
    description: "Connect fileHandler() to your upload code for pasted or dropped files. The playground uses image URLs only.",
  },
  {
    title: "Raw HTML",
    description: "HTML appears as source by default. Your app can provide a sanitizeHtml hook to control what gets rendered.",
  },
  { title: "Custom views", description: "Render a Mermaid code block as a diagram or a bare link as a preview card." },
  {
    title: "Syntax tree",
    description:
      "Use parseAst() and visit() to find tasks, links, or images in Markdown without mounting an editor. Source ranges point back to the original text.",
  },
] as const;

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Is this the editor Memos uses?",
    answer:
      "Yes. Memos pins @usememos/editor as a dependency and uses it to write memos. The package is maintained in the usememos/editor repository and published to npm, so any web app can use the same editor.",
  },
  {
    question: "Does it need React?",
    answer:
      "No. The core is plain TypeScript with zero runtime dependencies and works in any web app. @usememos/editor/react is a thin wrapper with a MarkdownEditor component and a useEditor hook for apps that use React 18 or later.",
  },
  {
    question: "Which Markdown does it read and write?",
    answer:
      "The parser supports CommonMark 0.31.2 and GitHub Flavored Markdown (GFM) tables, task lists, strikethrough, and autolinks. With GFM autolinks disabled, it matches the reference HTML for all 652 CommonMark examples. The playground treats single line breaks as hard breaks and turns off underlined headings.",
  },
  {
    question: "What happens to Markdown the editor cannot represent?",
    answer:
      "The editor keeps it as an editable block of source text. Loading and saving without edits returns the original Markdown byte for byte.",
  },
  {
    question: "How large is it?",
    answer: `On ${EDITOR_SIZE_MEASURED_ON}, the project measured the core at 91.8 KB minified and gzipped. The React wrapper added 1.3 KB and the stylesheet 5.8 KB. The optional emoji list loads when the popup first opens.`,
  },
  {
    question: "How is it versioned?",
    answer:
      "Releases use calendar versions. Any release can include breaking changes. The install command above pins the version used in this playground.",
  },
  {
    question: "Is the editor open source?",
    answer:
      "Yes. Like Memos itself, the editor is MIT-licensed. The code, the Markdown syntax specification, and the architecture notes are on GitHub.",
  },
] as const;

const faqJsonLd = buildFaqJsonLd(FAQ_ITEMS);

export default function EditorPage() {
  return (
    <main className={`${plexMono.variable} ${styles.page} flex flex-1 flex-col overflow-hidden`}>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={sourceCodeJsonLd} />
      <JsonLdScript data={faqJsonLd} />

      <section className={`${styles.paper} pt-10 pb-16 sm:pt-12 lg:pt-16 lg:pb-24`}>
        <div className="site-container">
          <div className={styles.heroCopy}>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <span className={styles.spec} translate="no">
                {EDITOR_PACKAGE_NAME}@{EDITOR_VERSION}
              </span>
              <nav aria-label="Editor links" className="flex flex-wrap gap-x-5 text-sm">
                {HERO_LINKS.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>

            <h1 className={`${styles.heading} mt-10 text-[2.75rem] sm:text-6xl lg:mt-12 lg:text-7xl`}>
              <span className={styles.mark} aria-hidden="true">
                #
              </span>
              Blocks to write in.
              <br className="hidden sm:block" /> Markdown to keep.
            </h1>

            <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-[minmax(0,38rem)_minmax(0,24rem)] lg:items-end lg:justify-between lg:gap-16">
              <p className="min-w-0 max-w-[38rem] text-pretty text-base leading-7 sm:text-lg sm:leading-8">
                The open-source editor inside Memos works in any web app. Edit a block or switch to Source to write Markdown directly. The
                Markdown pane shows exactly what your app would save.
              </p>
              <div className="min-w-0">
                <EditorInstallCommand />
                <p className={`${styles.muted} mt-3 text-sm leading-6`}>
                  Works in React 18 and later, or without a framework. MIT licensed, with no runtime dependencies.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 sm:mt-14">
            <EditorPlayground />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 lg:py-24">
        <div className="site-container grid gap-12 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start lg:gap-20">
          <div>
            <h2 className={`${styles.heading} text-[2.5rem] sm:text-5xl`}>Only the edited block changes.</h2>
            <p className="mt-5 text-base leading-8">
              Edit one paragraph and the editor keeps the original Markdown for untouched blocks, down to the list markers and heading
              style.
            </p>
            <dl className="mt-10 grid gap-7">
              {PRINCIPLES.map((principle) => (
                <div key={principle.title}>
                  <dt className="text-base font-semibold tracking-tight">{principle.title}</dt>
                  <dd className={`${styles.muted} mt-2 text-sm leading-7`}>{principle.description}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:pt-2">
            <PreservedSourceFigure />
          </div>
        </div>
      </section>

      <section className={`${styles.paper} py-16 sm:py-20 lg:py-24`}>
        <div className="site-container">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-end lg:gap-20">
            <h2 className={`${styles.heading} text-[2.5rem] sm:text-5xl`}>Editing in both modes.</h2>
            <p className="max-w-2xl text-base leading-8 lg:justify-self-end">
              In Blocks, select text to format it or type a slash to insert a table. In Source, edit the Markdown directly. You can undo
              changes even after switching modes.
            </p>
          </div>
          <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {BLOCK_FEATURES.map((feature) => (
              <div key={feature.title}>
                <code className={styles.specimen} translate="no">
                  {feature.specimen}
                </code>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">{feature.title}</h3>
                <p className={`${styles.muted} mt-2 text-sm leading-7`}>{feature.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 grid gap-10 lg:mt-24 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20">
            <div>
              <h3 className={`${styles.heading} text-3xl sm:text-4xl`}>Shortcuts you already know.</h3>
              <p className={`${styles.muted} mt-4 text-sm leading-7`}>
                In Blocks, start a paragraph with a marker or wrap a word in formatting characters. Press Backspace immediately after a
                shortcut to restore what you typed.
              </p>
              <a
                href={EDITOR_SYNTAX_DOC_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.link} mt-6 inline-block text-sm`}
              >
                Read the syntax specification
              </a>
            </div>
            <div className="max-w-2xl">
              <ShortcutLedger />
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.ink} py-20 sm:py-24 lg:py-28`}>
        <div className="site-container grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-20">
          <div className="min-w-0">
            <h2 className={`${styles.heading} text-[2.5rem] text-white sm:text-5xl`}>One package. No dependencies.</h2>
            <p className="mt-5 max-w-xl text-base leading-8">
              The core is plain TypeScript with its own CommonMark parser, serializer, and icons inside, so it adds nothing else to your
              install. The React entry is a thin wrapper over the same editor.
            </p>
            <p className="mt-10 text-sm font-semibold text-white">
              Minified and gzipped, set up for Markdown with tables, task lists, and undo
            </p>
            <div className="mt-3">
              <SizeComparison />
            </div>
            <p className={`${styles.inkMuted} mt-4 max-w-xl text-xs leading-5`}>
              The editor project measured the core on {EDITOR_SIZE_MEASURED_ON} and the other packages on {EDITOR_COMPARISON_MEASURED_ON}.
              These historical measurements exclude React. The chart rounds to the nearest KB.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <a href={EDITOR_ARCHITECTURE_DOC_URL} target="_blank" rel="noopener noreferrer" className={styles.link}>
                Architecture notes
              </a>
              <a href={EDITOR_NPM_URL} target="_blank" rel="noopener noreferrer" className={styles.link}>
                Package on npm
              </a>
            </div>
          </div>
          <div className="grid gap-5">
            <CodeFrame title="React" code={EDITOR_REACT_SNIPPET} />
            <CodeFrame title="No framework" code={EDITOR_VANILLA_SNIPPET} />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 lg:py-24">
        <div className="site-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-20">
          <div className="min-w-0">
            <h2 className={`${styles.heading} text-[2.5rem] sm:text-5xl`}>Your theme, your syntax.</h2>
            <p className="mt-5 max-w-xl text-base leading-8">
              Set colors, fonts, and spacing with CSS variables or the theme option. The playground uses this site’s light and dark colors.
              Your app can also replace the editor’s labels and icons.
            </p>
            <CodeFrame title="theme.css" code={EDITOR_THEME_SNIPPET} className="mt-8 max-w-xl" />
          </div>
          <dl className="grid gap-7 sm:grid-cols-2 lg:grid-cols-1 lg:pt-2">
            {EXTENSION_POINTS.map((point) => (
              <div key={point.title}>
                <dt className="text-base font-semibold tracking-tight">{point.title}</dt>
                <dd className={`${styles.muted} mt-1.5 text-sm leading-7`}>{point.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${styles.paper} py-16 sm:py-20 lg:py-24`}>
        <div className="site-container grid gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className={`${styles.heading} max-w-[12ch] text-4xl`}>Before you add it.</h2>
            <a href={EDITOR_GITHUB_URL} target="_blank" rel="noopener noreferrer" className={`${styles.link} mt-6 inline-block text-sm`}>
              View the source on GitHub
            </a>
          </div>

          <dl>
            {FAQ_ITEMS.map((item) => (
              <div key={item.question} className="border-t border-[var(--ed-line)] py-8 first:border-t-0 first:pt-0 last:pb-0 lg:py-10">
                <dt className="text-base font-semibold tracking-tight sm:text-lg">{item.question}</dt>
                <dd className={`${styles.muted} mt-3 max-w-2xl text-sm leading-7 sm:text-[0.98rem]`}>{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
