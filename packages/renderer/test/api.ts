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
