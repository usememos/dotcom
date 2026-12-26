/**
 * The homepage hero's entrance plays once per browser session. The flag lives in `sessionStorage`,
 * so a new visit sees the entrance again while reloads and return trips do not.
 */
export const HERO_INTRO_STORAGE_KEY = "memos:hero-intro";

/** Set on `<html>` once the entrance has been seen; `home-hero.module.css` reads it. */
export const HERO_INTRO_SEEN_ATTRIBUTE = "data-hero-intro";

/**
 * Runs in `<head>` while the document is parsed, so a returning visitor's hero is already settled
 * on first paint. A check after hydration would let the entrance start and then cut it off.
 */
export const HERO_INTRO_SCRIPT = `try{if(sessionStorage.getItem(${JSON.stringify(HERO_INTRO_STORAGE_KEY)}))document.documentElement.setAttribute(${JSON.stringify(HERO_INTRO_SEEN_ATTRIBUTE)},"seen")}catch{}`;
