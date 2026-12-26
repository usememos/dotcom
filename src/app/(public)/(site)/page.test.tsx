import { readFile } from "node:fs/promises";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/marketing/components/hero-section", () => ({
  HeroSection: ({ title }: { title: ReactNode }) => (
    <section data-testid="hero-section">
      <h1>{title}</h1>
    </section>
  ),
}));

vi.mock("@/features/marketing/components/home-write-section", () => ({
  HomeWriteSection: () => <section data-testid="home-write" />,
}));

vi.mock("@/features/marketing/components/home-find-section", () => ({
  HomeFindSection: () => <section data-testid="home-find" />,
}));

vi.mock("@/features/marketing/components/home-own-section", () => ({
  HomeOwnSection: () => <section data-testid="home-own" />,
}));

vi.mock("@/features/marketing/components/home-faq-section", () => ({
  HomeFaqSection: () => <section data-testid="home-faq" />,
}));

import { BRAND_DESCRIPTION, BRAND_HEADLINE, BRAND_SEARCH_TITLE, BRAND_TITLE } from "@/shared/lib/branding";
import { DEFAULT_OG_IMAGE } from "@/shared/lib/seo";
import HomePage, { metadata } from "./page";

describe("HomePage", () => {
  it("shows the canonical headline, keeping the description for metadata", () => {
    render(<HomePage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: BRAND_HEADLINE })).toBeVisible();
    expect(screen.queryByText(BRAND_DESCRIPTION)).toBeNull();
    expect(metadata.description).toBe(BRAND_DESCRIPTION);
  });

  it("uses the search title for the page title and the headline for social titles", () => {
    expect(metadata.title).toEqual({ absolute: BRAND_SEARCH_TITLE });
    expect(metadata.openGraph?.title).toBe(BRAND_TITLE);
    expect(metadata.twitter?.title).toBe(BRAND_TITLE);
  });

  it("suggests a square search thumbnail while keeping wide social previews", async () => {
    const { container } = render(<HomePage />);
    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    const page = Array.from(scripts, (script) => JSON.parse(script.textContent ?? "{}")).find((entry) => entry["@type"] === "WebPage");

    expect(page).toMatchObject({
      url: "https://usememos.com/",
      primaryImageOfPage: "https://usememos.com/brand/previews/memos-stack.png",
    });
    const png = await readFile(`public${new URL(page.primaryImageOfPage).pathname}`);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 1200]);
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 })]);
    expect(metadata.twitter?.images).toEqual([DEFAULT_OG_IMAGE]);
  });

  it("emphasizes only everyday thoughts with the shared brand accent", () => {
    render(<HomePage />);

    const heading = screen.getByRole("heading", { level: 1, name: BRAND_HEADLINE });
    const accent = screen.getByText("everyday thoughts.", { selector: "span" });
    expect(heading.textContent).toBe(BRAND_HEADLINE);
    expect(heading).toContainElement(accent);
    expect(accent).toHaveClass("text-brand-600", "dark:text-brand-300");
    expect(accent).not.toHaveClass("block", "whitespace-nowrap");
    expect(heading.querySelectorAll("span")).toHaveLength(1);
  });

  it("tells the story in brand order: write, find, own, then answers", () => {
    render(<HomePage />);

    const hero = screen.getByTestId("hero-section");
    const order = ["home-write", "home-find", "home-own", "home-faq"].map((id) => screen.getByTestId(id));
    expect(hero.nextElementSibling).toBe(order[0]);
    for (let index = 1; index < order.length; index++) {
      expect(order[index - 1].nextElementSibling).toBe(order[index]);
    }
  });

  it("ends with the FAQ without a separate reference-links section", () => {
    render(<HomePage />);

    const faq = screen.getByTestId("home-faq");
    expect(screen.getByRole("main").lastElementChild).toBe(faq);
    expect(faq.nextElementSibling).toBeNull();
    expect(screen.queryByRole("heading", { name: "Further reading" })).not.toBeInTheDocument();
    expect(document.getElementById("start")).toBeNull();
  });
});
