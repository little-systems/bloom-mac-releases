# Bloom for Mac site: audit and gap report (2026-12-04)

Scope: bloom-mac-site at the current working tree (v1.2.0 content, including the uncommitted free-not-open-source wording). This report compares the site with what product sites for directly downloaded Mac apps usually include. Every suggestion must still follow the site rules: describe only behaviour that shipped in v1.2.0, say Bloom is free but not open source, add no tracking by default, and don't touch bloom-mac, bloom or bloom-dots.

## 1. What the site already does well

| Area | What exists |
|---|---|
| Story | A 9-act scroll keynote with live, interactive Island demos. This is stronger than the screenshot grids most competitors use. |
| Primary call to action | "Download v1.2.0" sits in the hero, the header and the finale. Both DMG and ZIP are offered. |
| Trust for an unsigned-by-Apple app | SHA-256 checksums, a first-launch "Open Anyway" guide, and the self-signed release identity explained in the Specs drawer. |
| Release info | The v1.2.0 changelog, plus links to Releases and the Sparkle appcast. |
| Cross-platform | The footer links to Windows (bloom.sehaz.space) and Linux. |
| Responsiveness | Verified at 375×812, 768×1024, 812×375 and 1440×900. |
| Basics in `index.html` | `lang`, title, meta description, an SVG favicon and theme-color. |

## 2. Measured findings

- **JS-only content.** `index.html` ships an empty root. With JavaScript off, or for any crawler or link-preview bot that doesn't run JS, the page has no text, no download link and no headings.
- **Bundle.** One 527 kB JS chunk plus 54 kB CSS, with no code splitting, and 36 requests on first load. Device art (6.2 MB across 60 files) loads on demand, which is fine.
- **Landmarks and headings.** There's one `<h1>` and a `<header>`, but no `<main>`, `<nav>` or `<footer>` landmark, and no `<h2>` structure for the acts. Screen-reader users get one long unlabeled region.
- **Scroll-jacking.** The page is about 900vh and driven by scroll position. Keyboard users and reduced-motion users need a non-scroll path to every act and to the download. `prefers-reduced-motion` is only partly honoured.
- **No social metadata.** There are no Open Graph or Twitter tags and no preview image, so a link shared in iMessage, Slack, Discord, X or Reddit shows a bare URL.
- **No `apple-touch-icon` or web manifest, no canonical URL, no `robots.txt`, no `sitemap.xml`, no structured data.**
- **No 404 page.** Static hosts will serve their default.

## 3. Gap list, prioritised

### Must have (before public launch)

1. **Social preview.** Add `og:title`, `og:description`, `og:image` (1200×630 PNG of the Island over a MacBook), `og:url` and `og:type=website`, plus `twitter:card=summary_large_image`. Check them with a preview debugger. *Why:* most first visits will come from shared links, and link-preview bots don't run JS.
2. **Static fallback content.** Put a short, crawlable summary in `index.html`: the h1, a one-paragraph pitch, the download links, the system requirement (macOS 27) and a link to Releases. Either inline it and let React replace it, or put it in `<noscript>`. *Why:* this covers SEO, no-JS users and link-preview bots in one step.
3. **Privacy page (`/privacy`).** Say plainly what Bloom for Mac reads (each permission v1.2.0 actually requests, and why), what stays on the device, what goes over the network (the Sparkle update check against the appcast), and that the site itself collects nothing. *Why:* a notch app asks for sensitive access, and a direct download with no App Store privacy label has to earn trust somewhere. Keep it limited to shipped behaviour.
4. **Support and contact.** Give one clear route, such as an issues link, an email alias or a form, and link it from the footer and the Specs drawer. *Why:* people stuck at Gatekeeper's "Open Anyway" step need somewhere to go.
5. **System requirements, visible above the fold or next to Download.** "macOS 27 or later · Apple silicon / Intel (whatever v1.2.0 supports) · works best on Macs with a notch." Right now this sits inside the Specs drawer. *Why:* notch apps behave differently on Macs without a notch, and reviewers of competing apps call this out.
6. **Accessible path through the keynote.** Add `<main>` and `<footer>` landmarks, an `<h2>` for each act (visually hidden is fine), a skip link to Download, and a fully static layout when `prefers-reduced-motion` is set. The timeline scrubber should be keyboard-operable with ARIA labels.

### Should have

7. **FAQ section or page.** Is it really free? Why does macOS warn me, and is that safe? Does it work without a notch or on an external display? How do updates work? How do I uninstall it? Is my data sent anywhere? How does it relate to Bloom for Windows and Linux? *Why:* this answers the main objections, and it can carry FAQPage structured data.
8. **Uninstall instructions.** Which files to remove, where any preferences live, and how to remove the login item. *Why:* directly distributed apps are expected to document this, and it builds trust.
9. **Standalone release-notes page (`/changelog`).** Make it linkable and crawlable, with anchors per version, and link it from the appcast's release-notes URL if that fits. *Why:* the changelog currently lives only inside the drawer.
10. **Structured data.** Add JSON-LD `SoftwareApplication` with `name`, `operatingSystem: "macOS 27"`, `applicationCategory: "UtilitiesApplication"`, `softwareVersion: "1.2.0"`, `offers.price: 0`, `downloadUrl` and `image`. Add `FAQPage` once item 7 exists.
11. **`apple-touch-icon`, `site.webmanifest`, canonical link, `robots.txt`, `sitemap.xml`, custom `404.html`.** Each is cheap and fills a gap that bots or shared links currently show.
12. **Press kit (`/press`).** App icon in PNG and SVG, three or four high-resolution screenshots, a short and a long description, the logo, and a contact. *Why:* Mac blogs and newsletters cover notch apps often, and a press kit makes them easier to cover accurately.
13. **Real screenshots or a short demo video.** The keynote is a simulation. Two or three real captures of v1.2.0, or a 20–30 s screen recording, prove the demos match the app. Host it locally and don't autoplay it with sound.
14. **Performance.** Code-split the keynote acts and Island panels with dynamic `import()`, preload the hero font and art, and fix the >500 kB chunk warning. Target LCP under 2.5 s on a mid-range phone.

### Nice to have

15. **Update notifications without tracking.** For example an RSS or Atom feed of releases, or a "watch releases" link. Avoid a newsletter service unless the owner wants one.
16. **Comparison or "why Bloom" section.** Cover free, no account, native Swift and Liquid Glass, compared with paid notch apps in general terms. Don't name competitors' prices, which conflict between sources.
17. **Social links and a community channel**, if the owner has one.
18. **Accessibility statement**, once item 6 is done.
19. **Localisation**: at least `hreflang` readiness if other languages come later.
20. **Testimonials or press quotes**, only real ones, once they exist.
21. **Cookie-free, self-hosted analytics** (for example aggregate page views only), only if the owner wants numbers, and disclosed on the privacy page.

## 4. Suggested order of work

1. index.html head: OG/Twitter tags, preview image, apple-touch-icon, manifest, canonical, JSON-LD (items 1, 10, 11).
2. Static fallback content and a visible requirements line (items 2, 5).
3. Privacy, Support, FAQ, Uninstall and Changelog pages. These are simple static routes in the same Vite app (items 3, 4, 7, 8, 9).
4. Accessibility pass on the keynote (item 6).
5. Press kit and real media (items 12, 13).
6. Performance split (item 14).

Items 3 and 5 need facts from the v1.2.0 app (the exact permissions, the supported Macs, the uninstall paths), so check them against bloom-mac before writing copy.

## Sources

- [Indie game marketing guide: landing pages (Game Developer)](https://www.gamedeveloper.com/business/indie-game-marketing-guide-part-1-how-to-create-landing-pages)
- [What every app developer needs to know about landing pages (InMobi)](https://advertising.inmobi.com/blog/what-every-app-developer-needs-to-know-about-landing-pages)
- [Mobile app landing page (CleverTap)](https://clevertap.com/blog/mobile-app-landing-page/)
- [App landing page tips (Cyberimpact)](https://cyberimpact.com/blog/app-landing-page-tips)
- [How to launch a Mac app (Cult of Mac)](https://www.cultofmac.com/how-to/how-to-launch-a-mac-app-and-succeed)
- [Shipping a Mac app outside the App Store (Indie Hackers)](https://www.indiehackers.com/post/i-shipped-my-first-mac-app-outside-the-app-store-heres-what-i-built-and-why-1cb41a5095)
- [Open Graph and Twitter Cards (o8 Agency)](https://www.o8.agency/blog/seo/better-seo-structured-data-facebook-open-graph-and-twitter-cards)
- [Validating your website's metadata (The SEO Framework)](https://theseoframework.com/blog/validating-your-websites-metadata/)
- [The developer SEO checklist (DEV Community)](https://dev.to/mikasa_ackerman_bdcad109a/the-developer-seo-checklist-you-actually-need-5b09)
- [JavaScript SEO basics (Google Search Central)](https://developers.google.com/search/docs/ajax-crawling?authuser=1)
- [Single-page application SEO (DebugBear)](https://www.debugbear.com/docs/single-page-application-seo)
- [Single-page apps vs multi-page apps (Yalantis)](https://yalantis.com/blog/single-page-apps-vs-multiple-page-apps/)
- [Fixing navigation in JavaScript for a11y (Yoast)](https://developer.yoast.com/blog/a11y-monthly-navigation-javascript/)
- [Interactive scrolling (ProfileTree)](https://profiletree.com/interactive-scrolling/)
- [NotchBook vs Alcove (MacObserver)](https://www.macobserver.com/tips/round-ups/notchbook-vs-alcove-what-macbook-notch-app-is-actually-worth-using-in-2026/)
- [MacBook notch redeemed (Digital Trends)](https://digitaltrends.com/computing/macbook-notch-redeemed)
- [The Boring Notch (Product Hunt)](https://www.producthunt.com/products/theboringnotch)
- [NotchNook vs Alcove (MacUpdate)](https://www.macupdate.com/comparisons/notchnook-vs-alcove-whats-the-best-macbook-notch-app-in-2026)
