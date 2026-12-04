import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const siteRoot = path.resolve(import.meta.dirname, "..");
const macRoot = path.resolve(siteRoot, "../bloom-mac");
const checkMode = process.argv.includes("--check");

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

const diffs = [];

function syncFile(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing source asset: ${src}`);
  }
  if (checkMode) {
    if (!fs.existsSync(dest) || sha256File(src) !== sha256File(dest)) {
      diffs.push(path.relative(siteRoot, dest));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function syncText(content, dest) {
  if (checkMode) {
    if (!fs.existsSync(dest) || fs.readFileSync(dest, "utf8") !== content) {
      diffs.push(path.relative(siteRoot, dest));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, "utf8");
}

// 1. Brand assets
syncFile(
  path.join(macRoot, "Sources/BloomIsland/Resources/Brand/bloom-mark.svg"),
  path.join(siteRoot, "public/brand/bloom-mark.svg")
);
syncFile(
  path.join(macRoot, "Sources/BloomPreferences/Resources/Brand/bloom-colorful.png"),
  path.join(siteRoot, "public/brand/bloom-colorful.png")
);
syncFile(
  path.join(macRoot, "Support/AppIcon.icon/Assets/bloom.svg"),
  path.join(siteRoot, "public/brand/icon-bloom.svg")
);
syncFile(
  path.join(macRoot, "Support/AppIcon.icon/Assets/eyes.svg"),
  path.join(siteRoot, "public/brand/icon-eyes.svg")
);

// 2. Agent vendor SVGs (preserved untouched per SOURCES.md)
const agentsSrcDir = path.join(macRoot, "Sources/BloomIsland/Resources/Agents");
for (const file of fs.readdirSync(agentsSrcDir)) {
  if (file.endsWith(".svg")) {
    syncFile(path.join(agentsSrcDir, file), path.join(siteRoot, "public/agents", file));
  }
}

// 3. Device art (20 hardware types: static png + play/leave webp)
const devicesSrcDir = path.join(macRoot, "Sources/BloomIsland/Resources/Devices");
const deviceFiles = fs.readdirSync(devicesSrcDir).sort();
for (const file of deviceFiles) {
  if (file.endsWith(".png") || file.endsWith(".webp")) {
    syncFile(path.join(devicesSrcDir, file), path.join(siteRoot, "public/devices", file));
  }
}

// 4. Licence agreement and third-party notices. The licence page renders license.md at build
// time, and both files are also served as plain text.
syncFile(path.join(macRoot, "LICENSE"), path.join(siteRoot, "src/data/license.md"));
syncFile(path.join(macRoot, "LICENSE"), path.join(siteRoot, "public/legal/bloom-mac-licence.txt"));
syncFile(
  path.join(macRoot, "THIRD_PARTY_NOTICES.md"),
  path.join(siteRoot, "public/legal/third-party-notices.txt")
);

// 5. Release metadata from bloom-mac
const version = fs.readFileSync(path.join(macRoot, "VERSION"), "utf8").trim();
const releaseDir = path.join(macRoot, "build/release", `v${version}`);
const distEnv = fs.readFileSync(path.join(macRoot, "scripts/release/distribution.env"), "utf8");
const repoMatch = distEnv.match(/BLOOM_DISTRIBUTION_REPO="([^"]+)"/);
const pubKeyMatch = distEnv.match(/BLOOM_UPDATE_PUBLIC_KEY="([^"]+)"/);
const distributionRepo = repoMatch ? repoMatch[1] : "little-systems/bloom-mac-releases";
const sparklePublicKey = pubKeyMatch ? pubKeyMatch[1] : "";

const shaLines = fs
  .readFileSync(path.join(releaseDir, "SHA256SUMS"), "utf8")
  .trim()
  .split("\n")
  .map((line) => line.trim().split(/\s+/));

const checksums = {};
for (const [hash, name] of shaLines) {
  if (hash && name) checksums[name] = hash;
}

const appcastXml = fs.readFileSync(path.join(releaseDir, "appcast.xml"), "utf8");
const buildMatch = appcastXml.match(/<sparkle:version>(\d+)<\/sparkle:version>/);
const minOsMatch = appcastXml.match(/<sparkle:minimumSystemVersion>([^<]+)<\/sparkle:minimumSystemVersion>/);
const buildNumber = buildMatch ? Number(buildMatch[1]) : 141;
const minimumSystemVersion = minOsMatch ? minOsMatch[1] : "27.0";

const dmgName = `Bloom-${version}.dmg`;
const zipName = `Bloom-${version}.zip`;
const dmgBytes = fs.statSync(path.join(releaseDir, dmgName)).size;
const zipBytes = fs.statSync(path.join(releaseDir, zipName)).size;

const releaseNotesRaw = fs.readFileSync(path.join(releaseDir, "release-notes.md"), "utf8");
const changes = releaseNotesRaw
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line.startsWith("- "))
  .map((line) => line.slice(2).trim());

const baseDownload = `https://github.com/${distributionRepo}/releases/download/v${version}`;

const hasLiveCaptures =
  fs.existsSync(path.join(siteRoot, "public/captures/bloom-v1.2-island.png")) &&
  fs.existsSync(path.join(siteRoot, "public/captures/bloom-v1.2-settings.png"));

const releaseData = {
  version,
  buildNumber,
  minimumSystemVersion,
  distributionRepo,
  releasePageUrl: `https://github.com/${distributionRepo}/releases/tag/v${version}`,
  appcastUrl: `https://github.com/${distributionRepo}/releases/latest/download/appcast.xml`,
  sparklePublicKey,
  hasLiveCaptures,
  dmg: {
    filename: dmgName,
    url: `${baseDownload}/${dmgName}`,
    bytes: dmgBytes,
    sha256: checksums[dmgName] || "",
  },
  zip: {
    filename: zipName,
    url: `${baseDownload}/${zipName}`,
    bytes: zipBytes,
    sha256: checksums[zipName] || "",
  },
  appcastSha256: checksums["appcast.xml"] || "",
  changes,
};

syncText(JSON.stringify(releaseData, null, 2) + "\n", path.join(siteRoot, "src/data/release.json"));

if (checkMode) {
  if (diffs.length > 0) {
    console.error("Assets out of sync:\n" + diffs.map((d) => `  - ${d}`).join("\n"));
    process.exit(1);
  }
  console.log(`All Bloom for Mac v${version} assets and release metadata are in sync.`);
} else {
  console.log(`Synced Bloom for Mac v${version} (build ${buildNumber}): brand, agents, ${deviceFiles.length} device assets, the licence, and release.json.`);
}
