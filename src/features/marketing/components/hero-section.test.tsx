import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LATEST_SUPPORTED_VERSION } from "@/shared/memos/supported-versions";
import { HeroSection } from "./hero-section";

describe("HeroSection", () => {
  it("centers the labels and headline above the product preview on a plain canvas", () => {
    const { container } = render(<HeroSection title="Test headline" />);

    const heading = screen.getByRole("heading", { name: "Test headline" });
    expect(heading).toBeInTheDocument();
    expect(heading.parentElement).toHaveClass("items-center", "text-center");
    // Scale the brand headline with the viewport without preventing text wrapping.
    expect(heading.className).toMatch(/text-\[clamp\(/);
    expect(heading).toHaveClass("text-balance");
    expect(heading.className).not.toMatch(/whitespace-nowrap|text-nowrap/);

    // The hero carries no description and no action: the release label is its only link.
    const copy = heading.parentElement as HTMLElement;
    expect(within(copy).getAllByRole("link")).toHaveLength(1);
    expect(within(copy).getByRole("link")).toHaveAccessibleName(`Release ${LATEST_SUPPORTED_VERSION}`);
    expect(copy.querySelector("p")).toBeNull();

    expect(screen.getByRole("region", { name: "Example memos — scroll to explore" })).toBeInTheDocument();
    expect(container.querySelector('[class*="radial-gradient"]')).toBeNull();
  });

  it("labels the two facts and links the release that the latest API reference documents", () => {
    render(<HeroSection title="Test headline" />);

    const labels = screen.getAllByRole("list")[0];
    expect(
      within(labels)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Open source", "Self-hosted", `Release ${LATEST_SUPPORTED_VERSION}`]);
    // Only the release is a link; the facts are plain labels.
    expect(within(labels).getAllByRole("link")).toHaveLength(1);
    expect(within(labels).getByRole("link", { name: `Release ${LATEST_SUPPORTED_VERSION}` })).toHaveAttribute(
      "href",
      `/changelog/${LATEST_SUPPORTED_VERSION.replace(/\./g, "-")}`,
    );
  });

  it("preserves the prefix and changelog link for historical releases", () => {
    render(<HeroSection version="0.31.0" title="Test headline" />);

    expect(screen.getByRole("link", { name: "Release v0.31.0" })).toHaveAttribute("href", "/changelog/0-31-0");
  });
});
