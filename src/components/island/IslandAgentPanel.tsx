import { useEffect, useState } from "react";

export type AgentDemoKind = "claude" | "codex" | "opencode";

interface IslandAgentPanelProps {
  activeAgent: AgentDemoKind;
  onSelectAgent: (agent: AgentDemoKind) => void;
}

const AGENT_META: Record<
  AgentDemoKind,
  {
    name: string;
    logo: string;
    project: string;
    status: string;
    claudePath?: string;
    summary?: string;
  }
> = {
  claude: {
    name: "Claude Code",
    logo: "/agents/claude.svg",
    project: "bloom-mac",
    status: "Needs approval",
    claudePath: "scripts/test.sh",
  },
  codex: {
    name: "Codex",
    logo: "/agents/codex.svg",
    project: "bloom-mac",
    status: "Waiting for input",
    summary: "Edit file · Sources/BloomIsland/IslandStyle.swift",
  },
  opencode: {
    name: "OpenCode",
    logo: "/agents/opencode.svg",
    project: "bloom-mac",
    status: "Needs approval",
    summary: "Read files · docs/research/phase-2.md",
  },
};

/**
 * Exact port of AgentRequestPanel from
 * bloom-mac/Sources/BloomIsland/Agents/AgentRequestPanel.swift.
 */
export function IslandAgentPanel({ activeAgent, onSelectAgent }: IslandAgentPanelProps) {
  const [decision, setDecision] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(12);
  const meta = AGENT_META[activeAgent];

  useEffect(() => {
    setElapsed(12);
    const id = window.setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeAgent]);

  const handleCopy = () => {
    const text = `${meta.name} · ${meta.project}\n${meta.status} · ${meta.summary ?? meta.claudePath ?? ""}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="w-full p-[14px] text-left text-white select-none">
      {/* Header: AgentActivityLogo + agentName/project + monospaced elapsed */}
      <div className="flex items-center gap-2">
        <img src={meta.logo} alt={meta.name} className="h-5 w-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold leading-tight">{meta.name}</div>
          <div className="truncate text-[11px] text-white/55">{meta.project}</div>
        </div>
        <span className="font-mono-tech text-[11px] tabular-nums text-white/55">{elapsed}s</span>
      </div>

      {/* Status line */}
      <div className="mt-2 text-[12.5px] font-semibold text-white">{meta.status}</div>

      {/* Claude Approval Path + Allow Once / Deny (exact AgentRequestPanel.swift:42-59) */}
      {meta.claudePath ? (
        <div className="mt-1.5 space-y-2">
          <div className="max-h-[62px] overflow-y-auto rounded-lg bg-white/[0.07] px-2.5 py-1.5 font-mono-tech text-[12px] text-white/90 select-text">
            {meta.claudePath}
          </div>
          {decision ? (
            <div className="flex items-center justify-between rounded-lg bg-white/10 px-2.5 py-1.5 text-[11.5px] text-white/90">
              <span>{decision}</span>
              <button
                type="button"
                onClick={() => setDecision(null)}
                className="text-[11px] text-[#2997ff] hover:underline"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDecision("Allowed once (PermissionRequest hook)")}
                className="rounded-full bg-[#007AFF] px-3 py-1 text-[11.5px] font-medium text-white transition hover:bg-[#007AFF]/90"
              >
                Allow Once
              </button>
              <button
                type="button"
                onClick={() => setDecision("Denied (Claude Code notified)")}
                className="rounded-full bg-white/[0.12] px-3 py-1 text-[11.5px] font-medium text-[#FF453A] transition hover:bg-white/[0.18]"
              >
                Deny
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-1.5 text-[12.5px] leading-snug text-white/85">{meta.summary}</div>
      )}

      {/* Bottom glass action row: Open <Name>, Copy Summary, Dismiss */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDecision(`Activated ${meta.name}`)}
          className="rounded-full bg-white/[0.12] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/[0.2]"
        >
          Open {meta.name}
        </button>
        {!meta.claudePath && (
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-full bg-white/[0.12] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/[0.2]"
          >
            {copied ? "Copied" : "Copy Summary"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            const order: AgentDemoKind[] = ["claude", "codex", "opencode"];
            const next = order[(order.indexOf(activeAgent) + 1) % order.length];
            onSelectAgent(next);
            setDecision(null);
          }}
          className="rounded-full bg-white/[0.12] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/[0.2]"
        >
          Dismiss
        </button>
      </div>

      {/* Why am I seeing this? link */}
      <button
        type="button"
        onClick={() => setDecision("Connected via Bloom local loopback bridge (127.0.0.1)")}
        className="mt-2 block text-[11px] text-[#2997ff] hover:underline"
      >
        Why am I seeing this?
      </button>
    </div>
  );
}
