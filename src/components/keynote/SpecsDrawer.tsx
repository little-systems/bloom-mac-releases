import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Download, X } from "lucide-react";
import { BLOOM_EASE } from "../../lib/motion";
import release from "../../data/release.json";

interface SpecsDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Slide-over Technical Specs, Verified SHA-256 Checksums, First-Launch Open Anyway guide,
 * and v1.2.0 Release Notes — keeps the Keynote cinema stage 100% uncluttered.
 */
export function SpecsDrawer({ open, onClose }: SpecsDrawerProps) {
  const [copiedSha, setCopiedSha] = useState<"dmg" | "zip" | null>(null);
  const dmgMb = (release.dmg.bytes / (1024 * 1024)).toFixed(1);
  const zipMb = (release.zip.bytes / (1024 * 1024)).toFixed(1);

  const copyHash = (kind: "dmg" | "zip", hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedSha(kind);
    window.setTimeout(() => setCopiedSha(null), 1600);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.42, ease: BLOOM_EASE }}
            aria-label="Technical specifications and download verification"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[480px] flex-col border-l border-white/[0.1] bg-[#0a0a0b] text-[#f5f5f7] shadow-2xl"
          >
            <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-6">
              <div>
                <div className="text-[14px] font-semibold">Specs &amp; Verification</div>
                <div className="font-mono-tech text-[11px] text-[#86868b]">
                  Bloom for Mac v{release.version} · build {release.buildNumber}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#86868b] transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6 text-[13px]">
              {/* Direct Downloads */}
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wider text-[#86868b]">
                  Downloads
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <a
                    href={release.dmg.url}
                    className="inline-flex items-center gap-2 rounded-full bg-[#f5f5f7] px-4 py-2 text-[13px] font-medium text-black hover:opacity-90"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{release.dmg.filename} ({dmgMb} MB)</span>
                  </a>
                  <a
                    href={release.zip.url}
                    className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] px-4 py-2 text-[13px] text-[#f5f5f7] hover:border-white/[0.28]"
                  >
                    <span>{release.zip.filename} ({zipMb} MB)</span>
                  </a>
                </div>
              </div>

              {/* Technical Spec Table */}
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wider text-[#86868b]">
                  Technical Specifications
                </div>
                <dl className="mt-2 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {[
                    ["Architecture", "Swift 6, SwiftUI & AppKit — zero Electron, zero WebViews"],
                    ["Requirements", `macOS ${release.minimumSystemVersion.replace(/\.0$/, "")} or later, Apple silicon. Wraps the notch; a floating pill on displays without one`],
                    ["Privacy", "Zero telemetry, zero accounts, local 0600 storage, per-feature permissions"],
                    ["Updates", "Sparkle 2 with EdDSA verification; permissions survive updates"],
                    ["License", "Free to use · Portable bloom-* settings (Windows & Linux)"],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-3 gap-3 py-3">
                      <dt className="text-[#86868b]">{k}</dt>
                      <dd className="col-span-2 text-[#f5f5f7]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Verified SHA-256 Checksums */}
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wider text-[#86868b]">
                  Verified SHA-256 Checksums
                </div>
                <div className="mt-2 divide-y divide-white/[0.08] border-y border-white/[0.08]">
                  {(
                    [
                      { kind: "dmg", name: release.dmg.filename, hash: release.dmg.sha256 },
                      { kind: "zip", name: release.zip.filename, hash: release.zip.sha256 },
                    ] as const
                  ).map((item) => (
                    <div key={item.kind} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="font-medium text-[#f5f5f7]">{item.name}</div>
                        <div className="truncate font-mono-tech text-[11px] text-[#515154]">
                          {item.hash}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyHash(item.kind, item.hash)}
                        className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[#2997ff] hover:underline"
                      >
                        {copiedSha === item.kind ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#32d74b]" />
                            <span className="text-[#32d74b]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* First-Launch Open Anyway */}
              <div className="border border-white/[0.08] bg-black p-4">
                <div className="font-semibold text-[#f5f5f7]">
                  First launch on macOS (Open Anyway)
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#86868b]">
                  Bloom is free and signed with one long-lived self-signed release identity
                  instead of a paid Apple Developer account:
                </p>
                <ol className="mt-2.5 list-decimal space-y-1 pl-4 text-[12.5px] text-[#f5f5f7]/85">
                  <li>Drag Bloom from the DMG into Applications and open it once.</li>
                  <li>Open System Settings → Privacy &amp; Security.</li>
                  <li>Choose Open, then confirm Open Anyway.</li>
                </ol>
                <a
                  href="https://support.apple.com/en-ie/guide/mac-help/mh40617/27/mac/27"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 inline-block text-[12px] text-[#2997ff] hover:underline"
                >
                  Apple&apos;s official macOS guide →
                </a>
                <div className="mt-1.5 flex flex-wrap gap-x-4 text-[12px]">
                  <a href="/support/" className="text-[#2997ff] hover:underline">
                    Still stuck? Get support →
                  </a>
                  <a href="/privacy/" className="text-[#2997ff] hover:underline">
                    What Bloom can access →
                  </a>
                </div>
              </div>

              {/* Release Notes */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-medium uppercase tracking-wider text-[#86868b]">
                    v{release.version} Release Notes
                  </span>
                  <a
                    href={release.releasePageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] text-[#2997ff] hover:underline"
                  >
                    GitHub Release →
                  </a>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-[#86868b]">
                  {release.changes.map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
