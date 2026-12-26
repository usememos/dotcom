"use client";

import { useEffect } from "react";
import { HERO_INTRO_SEEN_ATTRIBUTE, HERO_INTRO_STORAGE_KEY } from "@/shared/lib/hero-intro";

/** Longer than the entrance (800ms with its delay), so marking the document never cuts it short. */
const ENTRANCE_SETTLED_MS = 1000;

/**
 * Records that the hero's entrance has played. The stored flag covers the next page load; the
 * attribute covers returning to the homepage in the same tab, where no page load happens.
 */
export function HeroIntroMarker() {
  useEffect(() => {
    try {
      sessionStorage.setItem(HERO_INTRO_STORAGE_KEY, "1");
    } catch {
      // Storage can be unavailable (private mode, blocked cookies); the entrance then simply replays.
    }
    const timer = setTimeout(() => document.documentElement.setAttribute(HERO_INTRO_SEEN_ATTRIBUTE, "seen"), ENTRANCE_SETTLED_MS);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
