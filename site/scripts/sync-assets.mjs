import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const siteRoot = path.resolve(import.meta.dirname, "..");
// The private bloom-mac checkout: BLOOM_MAC_DIR, or a sibling of this repository (site/ lives in bloom-mac-releases).
const macRoot = path.resolve(process.env.BLOOM_MAC_DIR || path.join(siteRoot, "../../bloom-mac"));
if (!fs.existsSync(path.join(macRoot, "Sources"))) {
  console.error(`No bloom-mac checkout at ${macRoot}. Set BLOOM_MAC_DIR to sync brand and device assets.`);
  process.exit(1);
}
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

// Release data (src/data/release.json) comes from the published GitHub release: see sync-release.mjs.

if (checkMode) {
  if (diffs.length > 0) {
    console.error("Assets out of sync:\n" + diffs.map((d) => `  - ${d}`).join("\n"));
    process.exit(1);
  }
  console.log("Brand, agent, device and licence assets match bloom-mac.");
} else {
  console.log(`Synced brand, agents, ${deviceFiles.length} device assets and the licence from bloom-mac.`);
}
