import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import release from "./src/data/release.json";

/** Static pages, besides the keynote at index.html. Each is `<name>/index.html` and served at `/<name>/`. */
const PAGES = ["faq", "changelog", "press", "privacy", "support", "license"] as const;

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Inline Markdown in the licence: links only. */
const inline = (text: string) =>
  escapeHtml(text).replace(/https:\/\/[^\s<]+[^\s<.,;:)]/g, (url) => `<a href="${url}">${url}</a>`);

/**
 * Renders the licence agreement (a copy of bloom-mac's LICENSE, kept in step by sync-assets) as
 * HTML for /license/. It understands the subset the file uses: headings, paragraphs and lists.
 * The top heading is left out, because the page supplies its own.
 */
function renderLicense(markdown: string) {
  const html: string[] = [];
  for (const block of markdown.trim().split(/\n\s*\n/)) {
    const lines = block.split("\n");
    if (lines[0].startsWith("# ")) continue;
    if (lines[0].startsWith("## ")) {
      html.push(`      <h2>${inline(lines[0].slice(3))}</h2>`);
    } else if (lines.every((line) => line.startsWith("- "))) {
      html.push("      <ul>", ...lines.map((line) => `        <li>${inline(line.slice(2))}</li>`), "      </ul>");
    } else {
      html.push(`      <p>${inline(lines.join(" "))}</p>`);
    }
  }
  return html.join("\n");
}

const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/**
 * Fills %KEY% placeholders in the HTML pages from release.json, and writes robots.txt and
 * sitemap.xml at build time. Social previews and the sitemap need absolute URLs: set SITE_URL
 * (for example in .env.production) to the public origin before deploying. Without it the tags
 * fall back to root-relative paths, the canonical links are left out, and no sitemap is written.
 */
function siteValues(origin: string): Plugin {
  const base = origin.replace(/\/+$/, "");
  const values: Record<string, string> = {
    SITE_URL: base,
    RELEASE_VERSION: release.version,
    RELEASE_BUILD: String(release.buildNumber),
    RELEASE_MIN_OS: release.minimumSystemVersion.replace(/\.0$/, ""),
    RELEASE_REPO: release.distributionRepo,
    RELEASE_DMG_URL: release.dmg.url,
    RELEASE_DMG_NAME: release.dmg.filename,
    RELEASE_DMG_SIZE: megabytes(release.dmg.bytes),
    RELEASE_DMG_SHA: release.dmg.sha256,
    RELEASE_ZIP_URL: release.zip.url,
    RELEASE_ZIP_NAME: release.zip.filename,
    RELEASE_ZIP_SIZE: megabytes(release.zip.bytes),
    RELEASE_ZIP_SHA: release.zip.sha256,
    RELEASE_PAGE_URL: release.releasePageUrl,
    RELEASE_APPCAST_URL: release.appcastUrl,
    RELEASE_CHANGES_HTML: release.changes
      .map((line) => `        <li>${escapeHtml(line)}</li>`)
      .join("\n"),
    LICENSE_HTML: renderLicense(readFileSync(resolve(root, "src/data/license.md"), "utf8")),
  };
  return {
    name: "bloom-site-values",
    transformIndexHtml(html) {
      const filled = html.replace(/%([A-Z_]+)%/g, (match, key: string) => values[key] ?? match);
      return base ? filled : filled.replace(/\s*<link rel="canonical"[^>]*>/, "");
    },
    generateBundle() {
      const robots = ["User-agent: *", "Allow: /"];
      if (base) {
        const urls = ["/", ...PAGES.map((page) => `/${page}/`)];
        const sitemap = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((path) => `  <url><loc>${base}${path}</loc></url>`),
          "</urlset>",
          "",
        ].join("\n");
        this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
        robots.push(`Sitemap: ${base}/sitemap.xml`);
      }
      this.emitFile({ type: "asset", fileName: "robots.txt", source: robots.join("\n") + "\n" });
    },
  };
}

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), siteValues(env.SITE_URL ?? "")],
    build: {
      rollupOptions: {
        input: {
          main: resolve(root, "index.html"),
          notFound: resolve(root, "404.html"),
          ...Object.fromEntries(PAGES.map((page) => [page, resolve(root, `${page}/index.html`)])),
        },
        output: {
          // Long-lived vendor chunks, so a site update doesn't re-download React and Framer Motion.
          manualChunks: {
            react: ["react", "react-dom", "react-dom/client", "scheduler"],
            motion: ["framer-motion"],
          },
        },
      },
    },
    server: {
      host: true,
      port: 5174,
      strictPort: false,
      allowedHosts: true,
    },
    preview: {
      host: true,
      port: 5174,
      allowedHosts: true,
    },
  };
});
