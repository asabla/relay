import { DiagramError, type Diagram } from "@relay/core"

export interface Binding {
  readonly target: string
  readonly key: string
  readonly label: string
  readonly unit: string
  readonly warningBelow?: number
  readonly warningAbove?: number
  /** Optional upper end of a zero-based instrument scale, in the binding unit. */
  readonly scaleMax?: number
  readonly staleAfterMs: number
}

export interface Sample {
  readonly key: string
  readonly value: number
  readonly unit: string
  /** Unix time in milliseconds. */
  readonly observedAt: number
}

export interface Source {
  subscribe(emit: (sample: Sample) => void): () => void
}

export type State = "unknown" | "nominal" | "warning" | "stale"

export interface Reading {
  readonly binding: Binding
  state: State
  observedAt?: number
  value?: number
  ageSeconds?: number
}

interface Channel {
  unit: string
  readings: Reading[]
  observedAt?: number
  timer?: number
}

/** One timestamp and one expiry timer per key, even when several targets share a signal. */
export function createTelemetry(
  diagram: Diagram,
  bindings: readonly Binding[],
  changed: (reading: Reading) => void,
  refreshed?: (reading: Reading) => void,
) {
  const targets = new Set([...diagram.nodes, ...diagram.edges].map((item) => item.id))
  const channels = new Map<string, Channel>()
  const byTarget = new Map<string, Reading[]>()
  let stopped = false

  bindings.forEach((input, i) => {
    const binding = { ...input }
    const fail = (field: keyof Binding, reason: string) => {
      throw new DiagramError(diagram.id, `bindings[${i}].${field}`, reason)
    }

    const { target, key, unit } = binding
    if (!targets.has(target)) {
      fail("target", "expected a node or edge ID")
    }

    for (const field of ["key", "label", "unit"] as const) {
      if (typeof binding[field] !== "string" || !binding[field].trim()) {
        fail(field, "expected a non-blank string")
      }
    }

    validateLimits(binding, fail)

    const channel: Channel = channels.get(key) ?? { unit, readings: [] }
    if (channel.unit !== unit) {
      fail("unit", "inconsistent units for the same key")
    }

    const group = byTarget.get(target) ?? []
    if (group.some((r) => r.binding.key === key)) {
      fail("key", "duplicate key for this target")
    }

    const reading: Reading = { binding, state: "unknown" }
    group.push(reading)
    byTarget.set(target, group)
    channel.readings.push(reading)
    channels.set(key, channel)
  })

  function refresh(channel: Channel, observedAt: number, value: number) {
    const age = Math.max(0, Date.now() - observedAt)
    let delay = 2_147_483_647 // Maximum browser timeout.
    for (const reading of channel.readings) {
      const { staleAfterMs, warningAbove, warningBelow } = reading.binding
      const stale = age >= staleAfterMs
      const state = stale
        ? "stale"
        : (warningAbove !== undefined && value > warningAbove) ||
            (warningBelow !== undefined && value < warningBelow)
          ? "warning"
          : "nominal"
      const ageSeconds = Math.floor(age / 1000)
      const fresh = observedAt !== reading.observedAt
      reading.observedAt = observedAt
      if (
        state !== reading.state ||
        value !== reading.value ||
        (stale && ageSeconds !== reading.ageSeconds)
      ) {
        reading.value = value
        reading.state = state
        reading.ageSeconds = ageSeconds
        changed(reading)
      } else if (fresh) {
        refreshed?.(reading)
      }

      delay = Math.min(delay, stale ? 1000 - (age % 1000) : staleAfterMs - age)
    }

    channel.timer = setTimeout(() => refresh(channel, observedAt, value), delay)
  }

  function update(sample: Sample): boolean {
    if (stopped || !sample) {
      return false
    }

    const { key, unit, value, observedAt } = sample
    const channel = channels.get(key)
    if (
      !channel ||
      channel.unit !== unit ||
      !Number.isFinite(value) ||
      !Number.isSafeInteger(observedAt) ||
      observedAt < 0 ||
      observedAt > Date.now() ||
      observedAt <= (channel.observedAt ?? -1)
    ) {
      return false
    }

    clearTimeout(channel.timer)
    channel.observedAt = observedAt
    refresh(channel, observedAt, value)
    return true
  }

  function stop() {
    stopped = true
    for (const channel of channels.values()) {
      clearTimeout(channel.timer)
    }
  }

  return { byTarget, update, stop }
}

function validateLimits(binding: Binding, fail: (field: keyof Binding, reason: string) => void) {
  const { warningAbove, warningBelow, staleAfterMs } = binding
  if (warningBelow !== undefined && !Number.isFinite(warningBelow)) {
    fail("warningBelow", "expected a finite number")
  }

  if (warningAbove !== undefined && !Number.isFinite(warningAbove)) {
    fail("warningAbove", "expected a finite number")
  }

  if (warningBelow !== undefined && warningAbove !== undefined && warningBelow > warningAbove) {
    fail("warningBelow", "must not exceed warningAbove")
  }

  if (
    binding.scaleMax !== undefined &&
    (!Number.isFinite(binding.scaleMax) || binding.scaleMax <= 0)
  ) {
    fail("scaleMax", "expected a positive finite number")
  }

  if (!Number.isSafeInteger(staleAfterMs) || staleAfterMs <= 0) {
    fail("staleAfterMs", "expected a positive integer in milliseconds")
  }
}
