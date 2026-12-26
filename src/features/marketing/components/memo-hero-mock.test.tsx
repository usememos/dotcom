import { readFileSync } from "node:fs";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHomeCalendar, HOME_MEMOS, HOME_TAGS, memoTags } from "@/features/marketing/data/home-memos";
import { lockupArtwork } from "@/shared/ui/memos-lockup-artwork";
import { MemoHeroCalendar } from "./memo-hero-calendar";
import { MemoHeroContent } from "./memo-hero-content";
import { MemoHeroMock } from "./memo-hero-mock";

vi.mock("@/shared/ui/carbon-ad-card", () => ({
  CarbonAdCard: () => <aside data-testid="carbon-ad" />,
}));

describe("official Hero preview styles", () => {
  const css = readFileSync("src/features/marketing/components/home-hero.module.css", "utf8");

  it("leaves room for the sticky header above a linked memo", () => {
    expect(css).toMatch(/\.memoFeed > article\s*\{[^}]*scroll-margin-top: 4rem;/);
  });

  it("keeps the timeline's quiet text readable in both themes", () => {
    const tokens = (rule: string) =>
      Object.fromEntries(
        [...rule.matchAll(/--mock-([\w-]+): #([0-9a-f]{3}|[0-9a-f]{6});/g)].map((match) => [
          match[1],
          // Expand shorthand such as #fff.
          `#${match[2].length === 3 ? [...match[2]].map((digit) => digit + digit).join("") : match[2]}`,
        ]),
      );
    const luminance = (hex: string) =>
      [1, 3, 5]
        .map((index) => Number.parseInt(hex.slice(index, index + 2), 16) / 255)
        .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
        .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
    const contrast = (a: string, b: string) =>
      (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);
    const light = tokens(css.match(/^\.mock \{([^}]+)\}/m)?.[1] ?? "");
    const dark = tokens(css.match(/^\[class~="dark"\] \.mock \{([^}]+)\}/m)?.[1] ?? "");
    for (const theme of [light, dark]) {
      // WCAG AA for small text: dates, completed tasks, reference links and their labels on a memo.
      for (const token of ["muted", "completed", "reference", "reference-label"]) {
        expect(contrast(theme[token], theme.card), token).toBeGreaterThanOrEqual(4.5);
      }
      // Reaction counts sit on the pill's fill, not on the memo.
      expect(contrast(theme["reaction-ink"], theme.selected)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("scales the whole preview so its smallest text is 12px, with 44px links on touch screens", () => {
    // Unconditional: phones get the same scale as desktop.
    expect(css).toMatch(/^\.heroPicture \{\s*zoom: 1\.2727;\s*\}/m);
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*\.mock a\.memoLink,\s*\.mock a\.memoReference \{[^}]*min-height: 35px;/);
    expect(css).toMatch(/\[data-hero-intro="seen"\] \.copy,\s*\[data-hero-intro="seen"\] \.mock \{\s*animation: none;/);
  });

  it("shows the sidebar and its grid column at the same preview width", () => {
    render(<MemoHeroMock />);
    const preview = screen.getByTestId("memo-hero-mock");
    const sidebar = preview.querySelector("aside");
    expect(preview).toHaveClass("@container");
    expect(sidebar).toHaveClass("hidden", "@xl:flex");
    expect(sidebar?.parentElement?.className).toContain("@xl:grid-cols-");
  });

  it("scopes both official palettes to the Hero rather than other reconstructions", () => {
    const light = css.match(/^\.mock \{([^}]+)\}/m)?.[1] ?? "";
    const dark = css.match(/^\[class~="dark"\] \.mock \{([^}]+)\}/m)?.[1] ?? "";
    for (const [rule, colors] of [
      [light, { canvas: "#faf9f6", sidebar: "#f6f5f1", tag: "#e7edf4", save: "#98acc0", weekday: "#969794", "tag-count": "#91958d" }],
      [dark, { canvas: "#1d1f23", sidebar: "#16191c", tag: "#2d3a48", save: "#406082", weekday: "#a2a5a9", "tag-count": "#9da6ad" }],
    ] as const) {
      for (const [token, color] of Object.entries(colors)) expect(rule).toContain(`--mock-${token}: ${color};`);
    }
    const tags = css.match(/^\.mock \.memoTag \{([^}]+)\}/m)?.[1] ?? "";
    expect(tags).toContain("border: 0;");
    expect(tags).toContain("background: var(--mock-tag);");
    expect(tags).toContain("font-size: inherit;");
  });
});

// Calendar arithmetic uses local calendar days, including month/year rollovers.
describe("homepage calendar", () => {
  it.each([
    [2026, 8, 13, "September 2026", 35],
    [2026, 7, 23, "August 2026", 42],
    [2028, 1, 29, "February 2028", 35],
    [2027, 0, 1, "January 2027", 42],
  ])("lays out %s/%s/%s in whole Sunday-start weeks", (year, month, day, label, length) => {
    const calendar = buildHomeCalendar(new Date(Number(year), Number(month), Number(day)));
    expect(calendar.label).toBe(label);
    expect(calendar.days).toHaveLength(length);
    expect(new Date(`${calendar.days[0].key}T12:00:00`).getDay()).toBe(0);
    expect(calendar.days.filter((item) => item.today)).toHaveLength(1);
    expect(calendar.days.find((item) => item.today)?.label).toBe(day);
    for (const item of calendar.days) {
      if (item.count > 0) {
        expect(item.outside).toBe(false);
        expect(item.key <= (calendar.days.find((cell) => cell.today)?.key ?? "")).toBe(true);
      }
    }
  });

  it("counts only this month's example memos across a year boundary", () => {
    const calendar = buildHomeCalendar(new Date(2027, 0, 2));
    expect(calendar.days.reduce((total, day) => total + day.count, 0)).toBe(3);
  });

  afterEach(() => vi.useRealTimers());

  it("uses the computer's local date and advances at midnight", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 8, 30, 23, 59, 59));
    const { container, unmount } = render(<MemoHeroCalendar />);
    expect(screen.getByText("September 2026")).toBeInTheDocument();
    expect(container.querySelector('[aria-current="date"]')).toHaveAttribute("data-date", "2026-09-30");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("October 2026")).toBeInTheDocument();
    expect(container.querySelector('[aria-current="date"]')).toHaveAttribute("data-date", "2026-10-01");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("homepage example memos", () => {
  it("uses the official uniform lockup and the empty editor's subdued Save state", () => {
    const { container } = render(<MemoHeroMock />);
    const sidebar = container.querySelector("aside");
    const lockup = sidebar?.querySelector("svg");
    expect(lockup).toHaveAttribute("viewBox", lockupArtwork.viewBox);
    expect(lockup?.querySelectorAll("path")[1]).toHaveAttribute("d", lockupArtwork.wordmark.d);
    expect(sidebar).toHaveAttribute("aria-hidden", "true");
    expect(sidebar).not.toHaveTextContent("Steven");
    expect(sidebar?.querySelector(".lucide-chevrons-up-down")).not.toBeNull();
    expect(sidebar?.querySelector(".lucide-library + .lucide-chevron-down")).not.toBeNull();
    const save = screen.getByRole("button", { name: "Save", hidden: true });
    expect(save).toBeDisabled();
    expect(save.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.queryByText("Ctrl↵")).not.toBeInTheDocument();
  });

  it("draws the product's sidebar, with nothing in it clickable", () => {
    const { container } = render(<MemoHeroMock />);
    const sidebar = container.querySelector("aside") as HTMLElement;
    expect(within(sidebar).getByText("Timeline")).toBeInTheDocument();
    expect(within(sidebar).queryByText("Home")).toBeNull();
    // Calendar and Map sit beside the Timeline scope, with Search at the far edge.
    for (const icon of ["calendar-days", "map", "search"]) expect(sidebar.querySelector(`.lucide-${icon}`)).not.toBeNull();
    const views = within(sidebar).getByText("Views").closest("section") as HTMLElement;
    expect(within(views).getByText("Unfinished tasks")).toBeInTheDocument();
    expect(views.querySelector(".lucide-list-todo")).not.toBeNull();
    const tags = within(sidebar).getByText("Tags").closest("section") as HTMLElement;
    // Each section heading carries the product's menu.
    for (const section of [views, tags]) expect(section.firstElementChild?.querySelector(".lucide-ellipsis")).not.toBeNull();
    // Every tag is listed, and a nested tag is split into its parent and its own name.
    expect(tags.querySelectorAll(".lucide-hash")).toHaveLength(HOME_TAGS.length);
    const nested = within(tags).getByText("til").parentElement as HTMLElement;
    expect(nested).toHaveTextContent("dev/til");
    expect(sidebar.querySelector('[class*="opacity-"]')).toBeNull();
    // The sidebar is a picture of the product: no links, buttons or focus stops.
    expect(sidebar.querySelectorAll("a, button, [role='button'], [tabindex]")).toHaveLength(0);
    // Compose and per-memo menus stay out of the Hero.
    for (const icon of ["square-pen", "paperclip", "ellipsis-vertical"]) {
      expect(container.querySelector(`.lucide-${icon}`)).toBeNull();
    }
  });

  it("shows neutral filled task checks while preserving accessible task states", () => {
    render(<MemoHeroMock />);
    const noodles = screen.getAllByRole("article")[1];
    const tasks = within(noodles).getAllByRole("listitem");
    expect(tasks[0].querySelector('[data-checked="true"] svg')).not.toBeNull();
    expect(tasks[2].querySelector('[data-checked="false"] svg')).toBeNull();
    expect(within(tasks[0]).getByText("Completed:")).toBeInTheDocument();
    expect(within(tasks[2]).getByText("To do:")).toBeInTheDocument();
  });

  it("keeps priority order chronological and references resolvable", () => {
    expect(HOME_MEMOS.map((memo) => memo.daysAgo)).toEqual([...HOME_MEMOS.map((memo) => memo.daysAgo)].sort((a, b) => a - b));
    for (const memo of HOME_MEMOS) {
      expect(memo.daysAgo).toBeGreaterThanOrEqual(0);
      for (const target of memo.referencing ?? []) expect(HOME_MEMOS.some((candidate) => candidate.id === target.id)).toBe(true);
    }
  });

  it("shows memos as the product stores them: no title field, with tags typed inline", () => {
    render(<MemoHeroMock />);
    const articles = screen.getAllByRole("article");
    for (const [index, article] of articles.entries()) {
      // Memos have no title field; an optional Markdown heading renders as memo text, not a card title.
      expect(within(article).queryByRole("heading")).toBeNull();
      const tags = memoTags(HOME_MEMOS[index]);
      const text = article.querySelector(`#home-memo-${HOME_MEMOS[index].id}-label`);
      expect(text).not.toBeNull();
      for (const tag of tags) expect(within(text as HTMLElement).getByText(`#${tag}`)).toBeInTheDocument();
    }
    expect(HOME_MEMOS.filter((memo) => memo.kind === "note").every((memo) => memoTags(memo).length > 0)).toBe(true);
  });

  it("derives parent and nested tag counts from the actual examples", () => {
    for (const item of HOME_TAGS) {
      expect(item.count).toBe(
        HOME_MEMOS.filter((memo) => memoTags(memo).some((tag) => tag === item.tag || tag.startsWith(`${item.tag}/`))).length,
      );
      expect(item.count).toBeGreaterThan(0);
    }
    expect(HOME_TAGS.find((item) => item.tag === "dev")?.count).toBe(3);
    expect(HOME_TAGS.find((item) => item.tag === "dev/til")?.count).toBe(2);
    expect(HOME_TAGS[0].tag).toBe("dev");
  });

  it("exposes the scrollable examples to keyboard and screen-reader users", () => {
    render(<MemoHeroMock />);
    const feed = screen.getByRole("region", { name: "Example memos — scroll to explore" });
    expect(feed).toHaveAttribute("tabindex", "0");
    expect(feed.closest('[aria-hidden="true"]')).toBeNull();
    expect(feed).toContainElement(screen.getByText("Any thoughts…"));
    expect(feed).toContainElement(screen.getByTestId("memo-feed"));
    expect(screen.getAllByRole("article")).toHaveLength(HOME_MEMOS.length);
    // Referencing rows jump to the linked memo inside the same timeline.
    for (const reference of screen.getAllByRole("link", { name: /The sync rewrite is out|Compare one file across branches/ })) {
      expect(document.querySelector(reference.getAttribute("href") ?? "")).not.toBeNull();
    }
    const noodles = screen.getAllByRole("article")[1];
    expect(within(noodles).getByText("Spring onions")).toBeInTheDocument();
    expect(noodles.querySelector("img")).toBeNull();
  });

  it("renders sponsorship in timeline order with the same metadata and one Carbon slot", () => {
    render(<MemoHeroMock />);
    const articles = screen.getAllByRole("article");
    const index = HOME_MEMOS.findIndex((memo) => memo.kind === "sponsors");
    const sponsor = screen.getByRole("article", { name: HOME_MEMOS[index].text });
    expect(articles[index]).toBe(sponsor);
    expect(sponsor).toHaveAttribute("id", `home-memo-${HOME_MEMOS[index].id}`);
    expect(within(sponsor).getByText("3 days ago")).toBeInTheDocument();
    expect(within(sponsor).queryByText("#memos/sponsors")).not.toBeInTheDocument();
    expect(articles[index + 1]).toHaveAttribute("id", `home-memo-${HOME_MEMOS[index + 1].id}`);
    expect(screen.getAllByTestId("carbon-ad")).toHaveLength(1);
    // Each logo carries its file's dimensions, so the memo does not shift when it loads.
    for (const logo of sponsor.querySelectorAll("img")) {
      expect(Number(logo.getAttribute("width"))).toBeGreaterThan(0);
      expect(Number(logo.getAttribute("height"))).toBeGreaterThan(0);
    }
    expect(HOME_TAGS.some((item) => item.tag === "memos/sponsors")).toBe(false);
    const calendar = buildHomeCalendar(new Date(2026, 8, 15));
    // The sponsor memo shares its day with the git memo, three days back.
    expect(calendar.days.find((day) => day.key === "2026-09-12")?.count).toBe(2);
    expect(calendar.days.find((day) => day.key === "2026-09-15")?.count).toBe(2);
  });
});

describe("homepage content scrollbar", () => {
  afterEach(() => vi.useRealTimers());

  it("appears on scroll and hides on scrollend", () => {
    vi.useFakeTimers();
    const { unmount } = render(<MemoHeroContent>Example content</MemoHeroContent>);
    const content = screen.getByTestId("memo-content");
    expect(content).toHaveAttribute("data-scrolling", "false");
    fireEvent.scroll(content);
    expect(content).toHaveAttribute("data-scrolling", "true");
    // No debounce timer is armed when the browser reports scroll end itself.
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(2000));
    expect(content).toHaveAttribute("data-scrolling", "true");
    fireEvent(content, new Event("scrollend", { bubbles: true }));
    expect(content).toHaveAttribute("data-scrolling", "false");
    unmount();
  });

  it("falls back to a debounce timer when scrollend is unsupported", () => {
    vi.useFakeTimers();
    // Unsupported browsers have no `onscrollend` property at all (reads as undefined).
    const original = Object.getOwnPropertyDescriptor(window, "onscrollend");
    Object.defineProperty(window, "onscrollend", { value: undefined, configurable: true });
    const { unmount } = render(<MemoHeroContent>Example content</MemoHeroContent>);
    const content = screen.getByTestId("memo-content");
    expect(content).toHaveAttribute("data-scrolling", "false");
    fireEvent.mouseEnter(content);
    expect(content).toHaveAttribute("data-scrolling", "false");
    fireEvent.scroll(content);
    expect(content).toHaveAttribute("data-scrolling", "true");
    act(() => vi.advanceTimersByTime(500));
    fireEvent.scroll(content);
    act(() => vi.advanceTimersByTime(500));
    expect(content).toHaveAttribute("data-scrolling", "true");
    act(() => vi.advanceTimersByTime(200));
    expect(content).toHaveAttribute("data-scrolling", "false");
    fireEvent.scroll(content);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    if (original) {
      Object.defineProperty(window, "onscrollend", original);
    } else {
      delete (window as { onscrollend?: unknown }).onscrollend;
    }
  });
});
