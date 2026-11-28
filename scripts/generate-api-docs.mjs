import fs from "node:fs";
import path from "node:path";
import { generateFiles } from "fumadocs-openapi";
import { createOpenAPI } from "fumadocs-openapi/server";
import apiDocsVersionManifest from "../src/features/docs/lib/api-docs-versions.json" with { type: "json" };

const OUTPUT_DIR = "./content/docs/api";
const SPEC_DIR = "./openapi";
const apiDocsVersions = apiDocsVersionManifest.filter((version) => !version.archived);
const DEMO_SERVER = `servers:
  - url: https://demo.usememos.com
    description: Demo Server
`;
const INSTANCE_SERVER = `servers:
  - url: '{instanceUrl}'
    description: Your Memos instance
    variables:
      instanceUrl:
        default: https://your-memos-instance.com
        description: Enter the full URL of an instance running an unreleased build from main
`;

const SERVICE_ENTRY_PAGES = {
  activityservice: "GetActivity",
  aiservice: "Transcribe",
  attachmentservice: "CreateAttachment",
  authservice: "SignIn",
  identityproviderservice: "CreateIdentityProvider",
  instanceservice: "GetInstanceProfile",
  memoservice: "CreateMemo",
  memoviewservice: "CreateMemoView",
  shortcutservice: "CreateShortcut",
  spaceservice: "CreateSpace",
  userservice: "CreateUser",
};

const SERVICE_TITLES = {
  activityservice: "Activity Service",
  aiservice: "AI Service",
  attachmentservice: "Attachment Service",
  authservice: "Auth Service",
  identityproviderservice: "Identity Provider Service",
  instanceservice: "Instance Service",
  memoservice: "Memo Service",
  memoviewservice: "View Service",
  shortcutservice: "Shortcut Service",
  spaceservice: "Space Service",
  userservice: "User Service",
};

function getOpenAPIUrl(version) {
  return `https://raw.githubusercontent.com/usememos/memos/${version.sourceRef}/proto/gen/openapi.yaml`;
}

function getLocalSpecPath(version) {
  return `${SPEC_DIR}/${version.slug}.yaml`;
}

function getVersionOutputDir(version) {
  return path.join(OUTPUT_DIR, version.slug);
}

function ensureDirectory(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Replaces the placeholder metadata emitted by protoc-gen-openapi with the
 * exact release (or `main`) the snapshot was taken from. Calendar versions make
 * no compatibility promise within a month, so no series wildcard is used.
 */
function enrichOpenAPISpec(text, version) {
  const infoBlock = /^info:\n {4}title:.*\n {4}version:.*\n/m;
  const replacement = `info:\n    title: "Memos API"\n    version: ${JSON.stringify(version.snapshotVersion)}\n    x-memos-source-version: ${JSON.stringify(version.snapshotVersion)}\n`;
  const enriched = text.replace(infoBlock, replacement);

  if (enriched === text) {
    throw new Error(`Could not locate the OpenAPI info block for ${version.slug}`);
  }

  // Normalize product prose without changing MemoView API identifiers or
  // historical snapshots. API pages also render these schema descriptions.
  return version.isLatest || version.unreleased
    ? enriched.replace(/\b(?:saved )?memo views?\b/gi, (term) => (term.toLowerCase().endsWith("s") ? "Views" : "View"))
    : enriched;
}

/**
 * Downloads the OpenAPI spec and appends server configuration
 */
async function downloadOpenAPISpec(version) {
  const url = getOpenAPIUrl(version);
  const localPath = getLocalSpecPath(version);
  ensureDirectory(path.dirname(localPath));

  try {
    console.log(`Downloading OpenAPI spec for ${version.slug} from ${url}...`);
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const text = enrichOpenAPISpec(await res.text(), version);
    fs.writeFileSync(localPath, `${text}\n${version.unreleased ? INSTANCE_SERVER : DEMO_SERVER}`);
    console.log(`Saved OpenAPI spec to ${localPath}`);
  } catch (error) {
    // A transient network failure (e.g. raw.githubusercontent.com unreachable
    // during a Cloudflare deploy) must not break the build. prepareSpecDirectory()
    // deliberately leaves the committed openapi/*.yaml in place, so fall back to
    // it when the fetch fails; only hard-fail if there is no committed copy.
    if (fs.existsSync(localPath)) {
      console.warn(`⚠ Could not fetch ${version.slug} (${error.message}); using committed ${localPath}`);
      return;
    }
    throw new Error(`Failed to fetch OpenAPI spec for ${version.slug} and no committed fallback exists at ${localPath}: ${error.message}`);
  }
}

/**
 * Prepares the OpenAPI snapshot directory.
 *
 * Snapshots for retired documentation versions remain committed for
 * reproducibility, even though only published versions generate MDX pages.
 */
function prepareSpecDirectory() {
  fs.rmSync("./openapi.yaml", { force: true });
  ensureDirectory(SPEC_DIR);
}

/**
 * Cleans generated docs output
 */
function cleanOutputDirectory() {
  fs.rmSync(OUTPUT_DIR, { recursive: true, force: true });
  ensureDirectory(OUTPUT_DIR);
}

/**
 * Formats a service directory name into a human-readable title
 * @param {string} dir - Directory name (e.g., "activityservice")
 * @returns {string} Formatted title (e.g., "Activity Service")
 */
function formatServiceTitle(dir) {
  return SERVICE_TITLES[dir] ?? dir.replace(/service$/i, " Service").replace(/^[a-z]/, (c) => c.toUpperCase());
}

/**
 * Creates a regex to match service name prefixes in filenames
 * @param {string} serviceName - Service directory name
 * @returns {RegExp} Regex pattern to match prefixes
 */
function createPrefixRegex(serviceName) {
  const escaped = serviceName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped}[-_.]?`, "i");
}

/**
 * Processes MDX files: updates titles, removes 'full: true', and renames files
 * @param {string} dir - Service directory name
 * @param {string} dirPath - Full path to service directory
 */
function processMDXFiles(dir, dirPath) {
  const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".mdx"));
  const prefixRegex = createPrefixRegex(dir);

  for (const file of files) {
    const filePath = path.join(dirPath, file);

    // Update file content
    let content = fs.readFileSync(filePath, "utf-8");
    content = content
      .replace(/^title: .*? Service_ (.*)$/m, "title: $1")
      .replace(/^(title: .*)\bMemo Views?\b/gm, (title) => title.replace(/Memo (Views?)/, "$1"))
      .replace(/\nfull: true\n/, "\n");
    fs.writeFileSync(filePath, content);

    // Rename file to remove service prefix
    const newFile = file.replace(prefixRegex, "");
    if (newFile !== file) {
      const newPath = path.join(dirPath, newFile);
      if (fs.existsSync(newPath)) {
        console.warn(`Skipping rename, target exists: ${newPath}`);
      } else {
        fs.renameSync(filePath, newPath);
        console.log(`Renamed ${file} -> ${newFile} in ${dir}`);
      }
    }
  }
}

/**
 * Generates meta.json for a service directory
 * @param {string} dir - Service directory name
 * @param {string} dirPath - Full path to service directory
 */
function generateServiceMeta(dir, dirPath) {
  const title = formatServiceTitle(dir);
  const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".mdx"));
  const pages = files.map((f) => f.replace(/\.mdx$/, ""));

  const metaPath = path.join(dirPath, "meta.json");
  fs.writeFileSync(metaPath, JSON.stringify({ title, pages }, null, 2));
  console.log(`Generated meta.json for ${dir}`);
}

/**
 * Resolves the preferred landing page for each service card
 * @param {string} dir - Service directory name
 * @param {string[]} pages - List of page names inside the service directory
 * @returns {string} Entry page name
 */
function getServiceEntryPage(dir, pages) {
  return SERVICE_ENTRY_PAGES[dir] && pages.includes(SERVICE_ENTRY_PAGES[dir]) ? SERVICE_ENTRY_PAGES[dir] : pages[0];
}

/**
 * Generates the version overview page
 * @param {{ slug: string, label: string, sourceRef: string, apiBasePath: string, unreleased?: boolean }} version - API docs version
 * @param {string[]} serviceDirs - List of service directory names
 */
function generateVersionIndex(version, serviceDirs) {
  const apiBasePath = version.apiBasePath;
  const cards = serviceDirs
    .map((dir) => {
      const dirPath = path.join(getVersionOutputDir(version), dir);
      const pages = fs
        .readdirSync(dirPath)
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => file.replace(/\.mdx$/, ""))
        .sort();
      const entryPage = getServiceEntryPage(dir, pages);

      return `  <Card title="${formatServiceTitle(dir)}" href="/docs/api/${version.slug}/${dir}/${entryPage}" />`;
    })
    .join("\n");

  const versionNote = version.unreleased
    ? "This reference tracks the unreleased API schema on the `main` branch. It can change before the next release and may not match any published version of Memos."
    : `This reference documents the API of Memos \`${version.snapshotVersion}\`, generated from the OpenAPI schema at the \`${version.sourceRef.replace(/^refs\/tags\//, "")}\` tag. The API can change in any release, including patch releases, so check the [changelog](/changelog) if your instance runs a different version.`;

  const content = `---
title: API Reference
description: Memos API Reference (${version.label})
---

## Overview

${versionNote}

## Base URL

The API is served at the \`${apiBasePath}\` path of your Memos instance.

\`\`\`bash
https://your-memos-instance.com${apiBasePath}
\`\`\`

For example, if your instance is hosted at \`https://memos.example.com\`, the API base URL would be:

\`\`\`bash
https://memos.example.com${apiBasePath}
\`\`\`

## Authentication

The Memos API uses Bearer Token authentication. You can obtain an access token by creating one in your account settings.

Include the token in the \`Authorization\` header of your requests:

\`\`\`bash
Authorization: Bearer <YOUR_ACCESS_TOKEN>
\`\`\`

## Pagination

List operations support pagination using \`pageSize\` and \`pageToken\` parameters.

- \`pageSize\`: The maximum number of resources to return.
- \`pageToken\`: A token received from a previous list response to retrieve the next page.

## Filtering

Some list operations support filtering via the \`filter\` parameter. The filter syntax follows the [Google AIP-160](https://google.aip.dev/160) standard.

Example: \`row_status == "NORMAL"\`

## Field Masks

Update operations often require an \`updateMask\` parameter to specify which fields to update. This prevents accidental overwrites of other fields.

Example: \`updateMask=content,visibility\`

## Response Format

All responses are returned in JSON format. Errors are returned with a standard status object:

\`\`\`json
{
  "code": 3,
  "message": "Invalid argument",
  "details": []
}
\`\`\`

## Example

Here is an example of how to list memos:

\`\`\`bash
curl -X GET "https://your-memos-instance.com${apiBasePath}/memos?pageSize=10" \\
  -H "Authorization: Bearer <YOUR_ACCESS_TOKEN>"
\`\`\`

## Services

<Cards>
${cards}
</Cards>
`;

  fs.writeFileSync(path.join(getVersionOutputDir(version), "index.mdx"), content);
  console.log(`Generated API overview for ${version.slug}`);
}

/**
 * Generates the version meta.json for API navigation
 * @param {{ slug: string, label: string }} version - API docs version
 * @param {string[]} serviceDirs - List of service directory names
 */
function generateVersionMeta(version, serviceDirs) {
  const metaContent = {
    title: version.label,
    pages: ["index", ...serviceDirs],
  };
  fs.writeFileSync(path.join(getVersionOutputDir(version), "meta.json"), JSON.stringify(metaContent, null, 2));
  console.log(`Generated meta.json for ${version.slug}`);
}

/**
 * Generates the root meta.json for API navigation
 */
function generateRootMeta() {
  const metaContent = {
    title: "API Reference",
    pages: apiDocsVersions.map((version) => version.slug),
  };
  fs.writeFileSync(path.join(OUTPUT_DIR, "meta.json"), JSON.stringify(metaContent, null, 2));
  console.log("Generated meta.json for API root");
}

/**
 * Generates docs for a single API version
 * @param {{ slug: string, label: string, sourceRef: string, snapshotVersion: string, unreleased?: boolean }} version - API docs version
 */
async function generateVersion(version) {
  const localSpecPath = getLocalSpecPath(version);
  const versionOutputDir = getVersionOutputDir(version);

  ensureDirectory(versionOutputDir);

  await generateFiles({
    input: createOpenAPI({
      input: [localSpecPath],
    }),
    output: versionOutputDir,
    per: "operation",
    groupBy: "tag",
  });

  const serviceDirs = fs
    .readdirSync(versionOutputDir)
    .filter((file) => fs.statSync(path.join(versionOutputDir, file)).isDirectory())
    .sort();

  for (const dir of serviceDirs) {
    const dirPath = path.join(versionOutputDir, dir);
    processMDXFiles(dir, dirPath);
    generateServiceMeta(dir, dirPath);
  }

  generateVersionIndex(version, serviceDirs);
  generateVersionMeta(version, serviceDirs);
}

/**
 * Main execution
 */
async function main() {
  prepareSpecDirectory();
  cleanOutputDirectory();

  for (const version of apiDocsVersions) {
    await downloadOpenAPISpec(version);
    await generateVersion(version);
  }

  generateRootMeta();
}

main().catch((error) => {
  console.error("Error generating OpenAPI documentation:", error);
  process.exit(1);
});
