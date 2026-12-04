<div align="center">

<img src="docs/icon.png" width="72" alt="Bloom" />

# Bloom for Mac

**Your notch, brought to life.**

A native Island around your MacBook's notch for music, coding agents and quick controls.

[Download](https://github.com/little-systems/bloom-mac-releases/releases/latest) · [Website](https://bloom-for-mac.vercel.app) · [Changelog](https://bloom-for-mac.vercel.app/changelog/) · [FAQ](https://bloom-for-mac.vercel.app/faq/) · [Bloom for Windows](https://github.com/little-systems/bloom) · [Bloom for Linux](https://github.com/little-systems/bloom-dots)

</div>

---

Bloom wraps the MacBook notch in an Island that grows into whatever you need.
It shows what's playing, keeps an eye on your coding agents, and replaces the
volume and brightness indicators. On displays without a notch it becomes a
floating pill at the top of the screen.

Written in Swift with SwiftUI and AppKit. No Electron, no web views. Free, with
no account, ads or in-app purchases.

<p align="center">
  <img src="docs/screenshots/island-music-player.png" width="377" alt="The Island's music player showing artwork, playback controls and volume" />
</p>

This repository hosts Bloom for Mac's signed downloads and its update feed. The
app's source is private.

---

## The Island

A notch at the top of your screen that adapts to what you're doing. Scroll over
it to move between panels, and let it settle back when you're done.

**Music** — artwork, a visualizer and playback controls, in a Compact or Classic
layout. Synced lyrics from LRCLIB that can detach from the notch. A per-app sound
mixer, and an optional Lock Screen music widget.

**Coding agents** — live Claude Code, Codex and OpenCode activity around the notch,
with their requests and progress. Agents report through local hooks that never
leave your Mac.

**Controls** — Bloom's own volume, brightness and keyboard-light indicators in
place of the macOS ones.

**Calendar** — your upcoming events beside a focus timer.

**Shelf** — drop files you want to keep close.

**Devices** — connected accessories and their battery levels.

**Tools** — opt-in Clipboard History and System Stats.

<p align="center">
  <img src="docs/screenshots/island-agent-and-music.png" width="314" alt="The resting Island with Claude Code activity and the playing song's artwork in a side bubble" />
</p>
<p align="center">
  <img src="docs/screenshots/island-calendar-timer.png" width="437" alt="The Island opened to Calendar and a focus timer" />
</p>
<p align="center">
  <img src="docs/screenshots/island-system-stats.png" width="360" alt="The System Stats panel with CPU, memory, disk and network usage" />
  <img src="docs/screenshots/island-connected-devices.png" width="370" alt="The Connected devices panel with battery levels" />
</p>

---

## Settings and Liquid Glass

Choose a Black or Liquid Glass Island, connect your agents and tune each tool
from Bloom's native Settings.

<p align="center">
  <img src="docs/screenshots/settings-appearance.png" width="49%" alt="Bloom's Appearance settings with Island Style and Liquid Glass controls" />
  <img src="docs/screenshots/settings-integrations.png" width="49%" alt="Bloom's Integrations settings listing Claude Code, Codex and OpenCode" />
</p>

---

## Get It Running

**Requirements:** macOS 27 or later, on a Mac with Apple silicon.

1. Download the DMG (or the ZIP) from the [latest release](https://github.com/little-systems/bloom-mac-releases/releases/latest).
2. Open it and drag Bloom into Applications.
3. Open Bloom from Applications.

**"Bloom can't be opened" on first launch.** Bloom is signed with its own
long-lived release identity rather than a paid Apple Developer account, so macOS
asks you to confirm the first launch. Open **System Settings → Privacy & Security**,
choose **Open** next to the Bloom message, then confirm with **Open Anyway**. You
only do this once.

**Check your download.** Every release lists SHA-256 checksums in `SHA256SUMS`.
Compare yours in Terminal:

```sh
shasum -a 256 ~/Downloads/Bloom-*.dmg
```

**Updates** arrive inside the app through [Sparkle](https://sparkle-project.org).
Each update is checked against Bloom's EdDSA key before it installs, and keeps
the permissions you gave. The feed is
[`appcast.xml`](https://github.com/little-systems/bloom-mac-releases/releases/latest/download/appcast.xml)
on the latest release.

---

## Privacy

Bloom has no accounts, analytics or telemetry. It asks for Calendars, audio
capture, Bluetooth, Automation or Accessibility only when you use the feature
that needs it.

The only network requests it makes are LRCLIB lyrics lookups when you open
Lyrics (you can turn this off) and update checks against this repository.
Agent hooks talk to `127.0.0.1` only. The
[privacy page](https://bloom-for-mac.vercel.app/privacy/) covers each permission
and what stays on your Mac.

---

## One Bloom Family

| Product | Desktop |
| --- | --- |
| [Bloom](https://github.com/little-systems/bloom) | The original Bloom for Windows |
| [Bloom for Linux](https://github.com/little-systems/bloom-dots) | The Arch Linux / Hyprland shell and dotfiles |
| [Bloom for Mac](https://bloom-for-mac.vercel.app) | The native macOS Island in this repository |

Each product uses its platform's native services while sharing Bloom's design
and interaction language.

---

## Feedback

Found a bug? [Open an issue](https://github.com/little-systems/bloom-mac-releases/issues/new/choose)
with your Bloom version (Settings → About), your macOS version, your Mac model
and the steps to reproduce it. Leave out anything private, such as calendar
events, clipboard contents or file names.

Have an idea? Open a feature request so we can agree on the behavior and keep
it consistent across the Bloom family.

---

## Licence

Bloom for Mac is free to use, for personal or commercial work, but it isn't open
source. It comes under the [Bloom for Mac Freeware Licence Agreement](LICENSE.md).
Bundled open-source components keep their own licences, listed in the
[third-party notices](THIRD_PARTY_NOTICES.md).

---

<div align="center">

**Your notch is waiting.**

</div>
