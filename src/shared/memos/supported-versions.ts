/**
 * The three Memos API references published on the docs site, mirroring the
 * `pages` array in content/docs/api/meta.json: the newest release (`latest`),
 * the previous month's last release, then unreleased `main` (`next`). This
 * publication window is independent of the instance compatibility range below.
 */
export const SUPPORTED_DOC_VERSIONS = ["latest", "26-10", "next"] as const;

/**
 * The exact release documented by the `latest` API reference.
 * Calendar versions (`26.10.0`) sort after the old `0.x` line through
 * compareVersion, so compare whole versions rather than minor components.
 */
export const LATEST_SUPPORTED_VERSION = "26.11.3";

/** Oldest instance release covered by the account connection and stats adapters. */
export const MINIMUM_SUPPORTED_VERSION = "0.26.0";
