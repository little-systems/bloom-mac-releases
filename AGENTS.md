# bloom-mac-releases

Public home of Bloom for Mac's downloads and update feed. The app's source is in the private
`bloom-mac` repository.

## Layout

- **Releases** (GitHub Releases, not files in the tree): `Bloom-<version>.dmg`, `Bloom-<version>.zip`,
  `appcast.xml`, `SHA256SUMS` and `source-revision.txt`. `bloom-mac`'s `scripts/release.sh` publishes them.
  Sparkle reads `releases/latest/download/appcast.xml`, so never delete or rename a published release's assets.
- `README.md`, `docs/`, `LICENSE.md`, `THIRD_PARTY_NOTICES.md`, `.github/ISSUE_TEMPLATE/`: the repository page.

## Website

The website (https://bloom-for-mac.vercel.app) lives in `mac/` of `little-systems/bloom-web`. Its
**Mac release data** workflow picks up each release published here within the hour and commits the new
`release.json`. Release notes must keep user-facing bullets under a `## Changes` heading; the site shows them.

## Rules

- Conventional commits. Never commit secrets, `.env*` files, `.vercel/` or signing material.
- Bloom for Mac is free but not open source. Never describe it as open source or GPL.
