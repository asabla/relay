import { symbols } from "@relay/renderer"

const object = (properties, required) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
})
const text = { type: "string", pattern: "\\S" }
const coordinate = { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER }
const diagram = {
  id: text,
  title: text,
  layout: object(
    {
      mode: { enum: ["automatic", "manual"] },
      direction: { enum: ["horizontal", "vertical"] },
    },
    [],
  ),
  nodes: { type: "array", minItems: 1, items: { $ref: "#/definitions/node" } },
  edges: { type: "array", items: { $ref: "#/definitions/edge" } },
}
const required = ["id", "title", "nodes", "edges"]
export const schema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "Relay project 1.0",
  ...object(
    {
      version: { const: "1.0" },
      theme: { enum: ["manual", "mission-control"] },
      ...diagram,
      details: { type: "array", items: object(diagram, required) },
    },
    ["version", ...required],
  ),
  definitions: {
    node: object(
      {
        id: text,
        label: text,
        symbol: { enum: Object.keys(symbols) },
        description: text,
        detail: text,
        at: { type: "array", minItems: 2, maxItems: 2, items: coordinate },
      },
      ["id", "label", "symbol"],
    ),
    edge: object({ id: text, from: text, to: text, label: text }, ["from", "to"]),
  },
}
