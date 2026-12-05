# bloom-mac-releases

Public home of Bloom for Mac's downloads, update feed and website. The app's source is in the private
`bloom-mac` repository.

## Layout

- **Releases** (GitHub Releases, not files in the tree): `Bloom-<version>.dmg`, `Bloom-<version>.zip`,
  `appcast.xml`, `SHA256SUMS` and `source-revision.txt`. `bloom-mac`'s `scripts/release.sh` publishes them.
  Sparkle reads `releases/latest/download/appcast.xml`, so never delete or rename a published release's assets.
- `README.md`, `docs/`, `LICENSE.md`, `THIRD_PARTY_NOTICES.md`, `.github/ISSUE_TEMPLATE/`: the repository page.
- `site/`: the website (Vite, React, Tailwind), deployed by Vercel from `main` with `site/` as the root directory.

## Website

```sh
cd site
npm ci
npm run dev                 # local preview
npm run lint && npm run build
npm run sync:release        # release.json from the latest published release (GITHUB_TOKEN optional)
npm run sync:check          # brand/device/licence assets match a bloom-mac checkout (BLOOM_MAC_DIR)
npm run sync:assets         # copy them from bloom-mac
```

- `site/src/data/release.json` is generated. Don't edit it by hand. The **Release data** workflow rewrites and
  commits it whenever a release is published. Run it by hand from the Actions tab for a specific tag.
- Version, build, sizes, checksums, links and the changelog come from the release. Copy that describes what Bloom
  does, the press screenshots and the privacy page are reviewed by hand and pinned to the version they were
  checked against. Only claim behaviour that has shipped.
- Release notes must keep user-facing bullets under a `## Changes` heading; the site shows them.
- `site/vercel.json` skips Vercel builds when a commit doesn't touch `site/`.

## CI

- **Site** (`.github/workflows/site.yml`): lint and build on every change to `site/`, and check that
  `release.json` matches the latest release.
- **Release data** (`.github/workflows/release-data.yml`): on `release: published`, updates `release.json`, commits
  it to `main`, and calls the `VERCEL_DEPLOY_HOOK` secret if it is set.

## Rules

- Conventional commits. Never commit secrets, `.env*` files, `.vercel/` or signing material.
- Bloom for Mac is free but not open source. Never describe it as open source or GPL.
- Leave production deploys to the owner. Merging to `main` deploys the website.
