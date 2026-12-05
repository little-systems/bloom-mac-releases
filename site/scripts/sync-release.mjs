// Writes src/data/release.json from a published Bloom for Mac release on GitHub.
//
//   node scripts/sync-release.mjs            latest release
//   node scripts/sync-release.mjs v1.2.1     a specific tag
//   node scripts/sync-release.mjs --check    exit 1 if release.json differs from the latest release
//
// It reads the release's own files, so the site shows exactly what was published: version, build and minimum
// macOS from the signed appcast, checksums from SHA256SUMS, sizes and links from the release assets, and the
// changes from the release notes. Set GITHUB_TOKEN to avoid the API's anonymous rate limit (Actions does).
import fs from "node:fs";
import path from "node:path";

const siteRoot = path.resolve(import.meta.dirname, "..");
const outFile = path.join(siteRoot, "src/data/release.json");
const args = process.argv.slice(2);
const checkMode = args.includes("--check");
const tag = args.find((arg) => !arg.startsWith("--"));

const previous = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
const repo = process.env.BLOOM_DISTRIBUTION_REPO || previous.distributionRepo || "little-systems/bloom-mac-releases";

const headers = { Accept: "application/vnd.github+json", "User-Agent": "bloom-mac-site" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(url, as = "json") {
  const response = await fetch(url, { headers: as === "json" ? headers : { "User-Agent": headers["User-Agent"] } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
  return as === "json" ? response.json() : response.text();
}

const release = await get(`https://api.github.com/repos/${repo}/releases/${tag ? `tags/${tag}` : "latest"}`);
if (release.draft || release.prerelease) throw new Error(`${release.tag_name} is not a published release`);

const asset = (name) => {
  const found = release.assets.find((item) => item.name === name);
  if (!found) throw new Error(`${release.tag_name} has no ${name}`);
  return found;
};

const appcast = await get(asset("appcast.xml").browser_download_url, "text");
const field = (name) => {
  const match = appcast.match(new RegExp(`<sparkle:${name}>([^<]+)</sparkle:${name}>`));
  if (!match) throw new Error(`appcast.xml has no sparkle:${name}`);
  return match[1].trim();
};
const version = field("shortVersionString");
if (`v${version}` !== release.tag_name) throw new Error(`appcast.xml is for ${version}, not ${release.tag_name}`);

const checksums = Object.fromEntries(
  (await get(asset("SHA256SUMS").browser_download_url, "text"))
    .trim()
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(([hash, name]) => hash && name)
    .map(([hash, name]) => [name, hash])
);

const download = (name) => {
  const item = asset(name);
  if (!checksums[name]) throw new Error(`SHA256SUMS has no entry for ${name}`);
  return { filename: name, url: item.browser_download_url, bytes: item.size, sha256: checksums[name] };
};

// The release notes list user-facing changes under "## Changes" as "- " bullets.
const notes = (release.body || "").replace(/\r/g, "");
const changesSection = notes.split(/^##\s+Changes\s*$/m)[1] ?? "";
const changes = changesSection
  .split(/^##\s/m)[0]
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line.startsWith("- "))
  .map((line) => line.slice(2).trim());
if (changes.length === 0) throw new Error(`${release.tag_name}'s notes have no "## Changes" list`);

const releaseData = {
  version,
  buildNumber: Number(field("version")),
  minimumSystemVersion: field("minimumSystemVersion"),
  distributionRepo: repo,
  releasePageUrl: release.html_url,
  appcastUrl: `https://github.com/${repo}/releases/latest/download/appcast.xml`,
  // Not part of a release; carried over from the committed file.
  sparklePublicKey: previous.sparklePublicKey ?? "",
  hasLiveCaptures: previous.hasLiveCaptures ?? false,
  dmg: download(`Bloom-${version}.dmg`),
  zip: download(`Bloom-${version}.zip`),
  appcastSha256: checksums["appcast.xml"] || "",
  changes,
};

const text = JSON.stringify(releaseData, null, 2) + "\n";
if (checkMode) {
  const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8") : "";
  if (current !== text) {
    console.error(`src/data/release.json is not ${release.tag_name}. Run: npm run sync:release`);
    process.exit(1);
  }
  console.log(`src/data/release.json matches ${release.tag_name}.`);
} else {
  fs.writeFileSync(outFile, text, "utf8");
  console.log(`Wrote release.json for Bloom for Mac ${version} (build ${releaseData.buildNumber}).`);
}
