import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HERO_INTRO_SCRIPT, HERO_INTRO_SEEN_ATTRIBUTE, HERO_INTRO_STORAGE_KEY } from "@/shared/lib/hero-intro";
import { HeroIntroMarker } from "./hero-intro-marker";

describe("hero entrance, once per session", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    document.documentElement.removeAttribute(HERO_INTRO_SEEN_ATTRIBUTE);
  });
  afterEach(() => vi.useRealTimers());

  it("lets a first visit play the entrance, then marks it seen", () => {
    // StrictMode mounts, cleans up and mounts again, as development does.
    render(
      <StrictMode>
        <HeroIntroMarker />
      </StrictMode>,
    );
    expect(sessionStorage.getItem(HERO_INTRO_STORAGE_KEY)).toBe("1");
    // Marking the document while the entrance runs would cut it off.
    vi.advanceTimersByTime(900);
    expect(document.documentElement).not.toHaveAttribute(HERO_INTRO_SEEN_ATTRIBUTE);
    vi.advanceTimersByTime(200);
    expect(document.documentElement).toHaveAttribute(HERO_INTRO_SEEN_ATTRIBUTE, "seen");
  });

  it("leaves the document unmarked when the visitor leaves before the entrance ends", () => {
    const { unmount } = render(<HeroIntroMarker />);
    unmount();
    vi.advanceTimersByTime(2000);
    expect(document.documentElement).not.toHaveAttribute(HERO_INTRO_SEEN_ATTRIBUTE);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("settles the hero before first paint on a later page load", () => {
    // Runs the exact inline script the root layout ships.
    const run = new Function(HERO_INTRO_SCRIPT);
    run();
    expect(document.documentElement).not.toHaveAttribute(HERO_INTRO_SEEN_ATTRIBUTE);
    sessionStorage.setItem(HERO_INTRO_STORAGE_KEY, "1");
    run();
    expect(document.documentElement).toHaveAttribute(HERO_INTRO_SEEN_ATTRIBUTE, "seen");
  });
});
