import { defineDiagram } from "@relay/core"
import {
  renderSvg,
  type Theme,
  type RenderOptions,
  type DependencyDirection,
  type SvgOptions,
} from "@relay/renderer"

const diagram = defineDiagram({
  id: "image-path",
  title: "Image path",
  nodes: [{ id: "decoder", label: "Decoder", symbol: "processor", at: [0, 0] }],
  edges: [],
})
const theme: Theme = "manual"
const options: RenderOptions = { theme }
const svg: string = renderSvg(diagram, options)
renderSvg(diagram)
// @ts-expect-error Reject unknown themes at compile time.
renderSvg(diagram, { theme: "console" })
// @ts-expect-error The renderer requires a complete diagram.
renderSvg({ id: "empty" })

import { mount, type Display, type Binding, type Source } from "@relay/renderer/browser"

declare const host: HTMLElement
declare const source: Source
const binding: Binding = {
  target: "decoder",
  key: "decode.p95",
  label: "P95 latency",
  unit: "ms",
  staleAfterMs: 30_000,
}
const display: Display = mount(host, diagram, {
  source,
  bindings: [binding],
  details: [{ diagram: { ...diagram, id: "nested" } }],
  onNavigate(id) {
    id.toUpperCase()
  },
})
display.select("decoder")
const opened: boolean = display.open("decoder")
const parent: boolean = display.back()
const animated: boolean = display.pulse("frames")
const accepted: boolean = display.update({ key: "decode.p95", value: 0, unit: "ms", observedAt: 0 })
// @ts-expect-error A measurement requires an observation time.
display.update({ key: "decode.p95", value: 10, unit: "ms" })
const direction: DependencyDirection = "upstream"
const drawing: SvgOptions = { target: "decoder", notes: true, direction }
renderSvg(diagram, drawing)
display.exportSvg(drawing)
// @ts-expect-error Only upstream and downstream are valid dependency directions.
renderSvg(diagram, { target: "decoder", direction: "left" })
display.destroy()

import { isSymbolName, renderSymbol, symbols, symbolGroups, type SymbolName } from "@relay/renderer"
const symbol: SymbolName = "processor"
const title: string = symbols[symbol]
const pipeline: readonly SymbolName[] = symbolGroups.Pipelines
renderSymbol("exporter")
// @ts-expect-error The catalog is read-only.
symbolGroups.Space.push("planet")
const id: unknown = title
if (isSymbolName(id)) {
  renderSymbol(id, options)
}

// @ts-expect-error Standalone icons must be built in.
renderSymbol("my-component")
const path: readonly string[] = display.path
const centered: boolean = display.center()
display.center("frames")
display.clearPulses()
const bounded: Binding = { ...binding, warningBelow: 10, warningAbove: 100 }
const acceptedCount: number = display.updateMany([{ key: "a", unit: "s", observedAt: 1, value: 0 }])
// @ts-expect-error Every sample in the batch needs a unit.
display.updateMany([{ key: "a", observedAt: 1, value: 1 }])
