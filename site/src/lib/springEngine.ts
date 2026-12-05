/**
 * Exact 1:1 spring physics engine matching bloom-mac/Sources/BloomIsland/IslandView.swift (IslandMotion).
 */

export interface SpringSpec {
  stiffness: number;
  damping: number;
}

export const ISLAND_SPRINGS = {
  width: { stiffness: 400, damping: 31 } as SpringSpec,
  height: { stiffness: 450, damping: 29 } as SpringSpec,
  corners: { stiffness: 1000, damping: 40 } as SpringSpec,
  offset: { stiffness: 500, damping: 30 } as SpringSpec,
  /** `.bouncy(duration: 0.4, extraBounce: 0.15)`: bounce 0.45 → k = (2π/0.4)², c = 4π(1 − 0.45)/0.4. */
  presenceSettle: { stiffness: 246.74, damping: 17.28 } as SpringSpec,
} as const;

export const PRESENCE_SCALE = {
  width: 1.045,
  height: 1.09,
  peakDurationSec: 0.09,
} as const;

export interface SpringChannel {
  value: number;
  velocity: number;
  target: number;
}

export function createSpringChannel(initial: number): SpringChannel {
  return { value: initial, velocity: 0, target: initial };
}

export function stepSpring(
  ch: SpringChannel,
  spec: SpringSpec,
  dt: number,
  epsilon = 0.015,
): boolean {
  const clampedDt = Math.min(dt, 0.05);
  const subSteps = 4;
  const h = clampedDt / subSteps;

  for (let i = 0; i < subSteps; i++) {
    const force = -spec.stiffness * (ch.value - ch.target) - spec.damping * ch.velocity;
    ch.velocity += force * h;
    ch.value += ch.velocity * h;
  }

  if (
    Math.abs(ch.value - ch.target) < epsilon &&
    Math.abs(ch.velocity) < epsilon * 12
  ) {
    ch.value = ch.target;
    ch.velocity = 0;
    return false;
  }
  return true;
}

export interface PresenceBounceState {
  phase: "idle" | "rising" | "settling";
  elapsed: number;
  startX: number;
  startY: number;
  x: SpringChannel;
  y: SpringChannel;
}

export function createPresenceBounce(): PresenceBounceState {
  return {
    phase: "idle",
    elapsed: 0,
    startX: 1,
    startY: 1,
    x: createSpringChannel(1),
    y: createSpringChannel(1),
  };
}

export function triggerPresenceBounce(state: PresenceBounceState): void {
  state.phase = "rising";
  state.elapsed = 0;
  state.startX = state.x.value;
  state.startY = state.y.value;
  state.x.target = 1;
  state.y.target = 1;
}

function cubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function stepPresenceBounce(state: PresenceBounceState, dt: number): boolean {
  if (state.phase === "idle") return false;
  const clampedDt = Math.min(dt, 0.05);

  if (state.phase === "rising") {
    state.elapsed += clampedDt;
    const t = Math.min(1, state.elapsed / PRESENCE_SCALE.peakDurationSec);
    const e = cubicInOut(t);
    state.x.value = state.startX + (PRESENCE_SCALE.width - state.startX) * e;
    state.y.value = state.startY + (PRESENCE_SCALE.height - state.startY) * e;
    if (t >= 1) {
      state.phase = "settling";
      state.x.velocity = 0;
      state.y.velocity = 0;
      state.x.target = 1;
      state.y.target = 1;
    }
    return true;
  }

  const movingX = stepSpring(state.x, ISLAND_SPRINGS.presenceSettle, clampedDt, 0.0004);
  const movingY = stepSpring(state.y, ISLAND_SPRINGS.presenceSettle, clampedDt, 0.0004);
  if (!movingX && !movingY) {
    state.phase = "idle";
    return false;
  }
  return true;
}
