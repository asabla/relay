import { defineDiagram } from "@relay/core"
import { renderSvg, type Theme, type RenderOptions } from "@relay/renderer"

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
display.destroy()
