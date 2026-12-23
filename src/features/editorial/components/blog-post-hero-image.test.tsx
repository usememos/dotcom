import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BlogPostHeroImage } from "./blog-post-hero-image";

describe("BlogPostHeroImage", () => {
  it("links the uncropped preview to the original without loading both images", () => {
    render(<BlogPostHeroImage alt="Contributor mosaic" src="/cover.jpg" fullSrc="/original.jpg" />);

    const link = screen.getByRole("link", { name: /open full-size image/i });
    expect(link).toHaveAttribute("href", "/original.jpg");
    const preview = screen.getByRole("img");
    expect(link).toContainElement(preview);
    expect(preview).toHaveAttribute("src", "/cover.jpg");
    expect(preview).not.toHaveClass("object-cover");
  });

  it("keeps ordinary covers unlinked", () => {
    render(<BlogPostHeroImage alt="Article cover" src="/cover.jpg" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Article cover" })).toHaveClass("object-cover");
  });
});
