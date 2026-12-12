<div align="center">

<img src="docs/icon.png" width="72" alt="Bloom" />

# Bloom for Mac

**Your notch, brought to life.**

A native Island for your MacBook's notch. Music, coding agents and quick controls, right where you look.

[Download](https://github.com/little-systems/bloom-mac-releases/releases/latest) · [Website](https://bloom-for-mac.vercel.app) · [Changelog](https://bloom-for-mac.vercel.app/changelog/) · [FAQ](https://bloom-for-mac.vercel.app/faq/) · [Bloom for Windows](https://github.com/little-systems/bloom) · [Bloom for Linux](https://github.com/little-systems/bloom-dots)

<br/>

<img src="docs/hero.jpg" width="100%" alt="Bloom's Island open to the music player at the top of a Mac screen, beside the headline Your notch, brought to life" />

</div>

---

Bloom makes your notch feel alive.

That black cutout at the top of your screen has been dead space since the day
you unboxed your Mac.
Bloom grows it into an Island.

It shows what's playing.
It tells you what your coding agents are doing.
It opens when you reach for it, and gets out of the way when you don't.

<p align="center">
  <img src="docs/island.gif" width="640" alt="The Island resting around the notch, peeking on hover, springing open to Calendar and a focus timer, then settling back" />
</p>

---

## The Island

A notch at the top of your screen that adapts to what you're doing.

Hover to peek.
Scroll to open.
Move away and it settles back.

**Music** — artwork, a visualizer and playback controls, in a Compact or Classic
layout. Synced lyrics from LRCLIB that pull away from the notch like liquid. A
per-app sound mixer, and an optional Lock Screen widget.

<p align="center">
  <img src="docs/screenshots/island-music-player.png" width="377" alt="The Island's music player showing artwork, playback controls and volume" />
</p>

**Coding agents** — Claude Code, Codex and OpenCode, live around the notch. See
what they're running, and answer what they ask, without switching windows.

<p align="center">
  <img src="docs/screenshots/island-agent-and-music.png" width="314" alt="The resting Island with Claude Code activity and the playing song's artwork in a side bubble" />
</p>

**Calendar** — your day beside a focus timer. Pick 5, 15, 25 or 50 minutes and go.

**Devices** — connected accessories and their battery levels.

**System Stats** — CPU, memory, disk and network, when you ask for them.

<p align="center">
  <img src="docs/screenshots/island-calendar-timer.png" width="437" alt="The Island opened to Calendar and a focus timer" />
</p>
<p align="center">
  <img src="docs/screenshots/island-connected-devices.png" width="370" alt="The Connected devices panel with battery levels" />
  <img src="docs/screenshots/island-system-stats.png" width="360" alt="The System Stats panel with CPU, memory, disk and network usage" />
</p>

**Controls** — Bloom's own volume, brightness and keyboard-light indicators, in
place of the ones macOS draws over your work.

**Shelf** — drop files on the Island and keep them close.

**Clipboard History** — off until you want it. When it's on, it stays on your Mac.

Every change is a spring.
Width, height, corners and position each move on their own.
It overshoots a little, then settles.
It feels physical. On purpose.

On a Mac without a notch, the Island becomes a floating pill at the top of the
screen.

---

## Made for the Mac

Black, or Liquid Glass. Bloom's Island can take on the look of macOS itself.

Settings is a real Mac window: sidebar, toggles, the lot. Connect or disconnect
each coding agent from Integrations.

<p align="center">
  <img src="docs/screenshots/settings-appearance.png" width="49%" alt="Bloom's Appearance settings with Island Style and Liquid Glass controls" />
  <img src="docs/screenshots/settings-integrations.png" width="49%" alt="Bloom's Integrations settings listing Claude Code, Codex and OpenCode" />
</p>

---

## Under the Hood

Swift 6, SwiftUI and AppKit.
No Electron. No web views. A 13 MB download.

Now playing comes from macOS's media services, through a small bundled adapter.
Agents report through local hooks that only ever talk to `127.0.0.1`.
Updates arrive through Sparkle, and each one is checked against Bloom's EdDSA
key before it installs.

Every permission belongs to one feature.
Bloom asks for it the first time you use that feature, not before.
No accounts. No analytics. No telemetry.

It's native because it has to be.

---

## 🛡️ First Launch

Bloom is free, and it's signed with its own long-lived release identity rather
than a paid Apple Developer account. So the first time you open it, macOS asks
you to confirm.

<details>
<summary>"Bloom can't be opened"? Here's the one-time fix.</summary>

<br/>

1. Open **System Settings → Privacy & Security**.
2. Under **Security**, choose **Open** next to the Bloom message.
3. Confirm with **Open Anyway**.

You only do this once. Updates keep the permissions you gave.

Want to check your download first? Every release lists SHA-256 checksums in
`SHA256SUMS`. Compare yours in Terminal:

```sh
shasum -a 256 ~/Downloads/Bloom-*.dmg
```

</details>

---

## Get It Running

**Download** the DMG from the [latest release](https://github.com/little-systems/bloom-mac-releases/releases/latest),
drag Bloom into Applications, and open it.

You'll need **macOS 27 or later** on a Mac with **Apple silicon**. That's it.

Bloom keeps itself up to date. The update feed is
[`appcast.xml`](https://github.com/little-systems/bloom-mac-releases/releases/latest/download/appcast.xml)
on the latest release, and every version is in [Releases](https://github.com/little-systems/bloom-mac-releases/releases).

What Bloom reads, what stays on your Mac and the only network requests it makes
are on the [privacy page](https://bloom-for-mac.vercel.app/privacy/).

---

## One Bloom Family

| Product | Desktop |
| --- | --- |
| [Bloom](https://github.com/little-systems/bloom) | The original Bloom for Windows |
| [Bloom for Linux](https://github.com/little-systems/bloom-dots) | The Arch Linux / Hyprland shell and dotfiles |
| [Bloom for Mac](https://bloom-for-mac.vercel.app) | The native macOS Island, downloaded from this repository |

Each product uses its platform's native services while sharing Bloom's design
and interaction language.

---

## Feedback

Found a bug? [Open an issue](https://github.com/little-systems/bloom-mac-releases/issues/new/choose)
with your Bloom version (Settings → About), macOS version, Mac model and the
steps to reproduce it. A short screen recording helps a lot. Leave out anything
private, like calendar events or clipboard contents.

Have an idea? Open a feature request so we can agree on the behavior and keep
it consistent across the Bloom family.

Want to just say it's cool? A star goes a long way.

---

The [website](https://bloom-for-mac.vercel.app)'s source lives in [`mac/`](https://github.com/little-systems/bloom-web/tree/main/mac) of [little-systems/bloom-web](https://github.com/little-systems/bloom-web), beside the Windows and Linux sites.

---

Bloom for Mac is free to use, for personal or commercial work, but it isn't open
source. It comes under the [Bloom for Mac Freeware Licence Agreement](LICENSE.md).
Bundled open-source components keep their own licences, listed in the
[third-party notices](THIRD_PARTY_NOTICES.md).

---

<div align="center">

**Your notch is waiting.**

</div>
