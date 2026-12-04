import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import release from "./src/data/release.json";

/**
 * Fills %KEY% placeholders in the HTML pages. Social previews need absolute URLs:
 * set SITE_URL (for example in .env.production) to the public origin before deploying.
 * Without it the tags fall back to root-relative paths and the canonical link is left out.
 */
function siteValues(origin: string): Plugin {
  const base = origin.replace(/\/+$/, "");
  // The static, no-JavaScript copy in the HTML pages reads the same release manifest as the app.
  const values: Record<string, string> = {
    SITE_URL: base,
    RELEASE_VERSION: release.version,
    RELEASE_MIN_OS: release.minimumSystemVersion.replace(/\.0$/, ""),
    RELEASE_DMG_URL: release.dmg.url,
    RELEASE_ZIP_URL: release.zip.url,
    RELEASE_PAGE_URL: release.releasePageUrl,
    RELEASE_APPCAST_URL: release.appcastUrl,
  };
  return {
    name: "bloom-site-values",
    transformIndexHtml(html) {
      const filled = html.replace(/%([A-Z_]+)%/g, (match, key: string) => values[key] ?? match);
      return base ? filled : filled.replace(/\s*<link rel="canonical"[^>]*>/, "");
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
          privacy: resolve(root, "privacy/index.html"),
          support: resolve(root, "support/index.html"),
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
