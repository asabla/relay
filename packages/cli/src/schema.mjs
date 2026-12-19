import { connectionKinds, ports, waypoints } from "@relay/core"
import { symbols } from "@relay/renderer"

const object = (properties, required) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
})
const text = { type: "string", pattern: "\\S" }
const field = (description) => ({ ...text, description })
const coordinate = { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER }
const diagram = {
  id: field("Unique diagram ID. Use this ID to link to a detail view."),
  title: field("Title shown in the header and navigation path."),
  layout: object(
    {
      mode: {
        description: "Automatic fills empty cells. Manual requires every position.",
        enum: ["automatic", "manual"],
      },
      direction: {
        description: "Direction of automatic placement.",
        enum: ["horizontal", "vertical"],
      },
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
      $schema: field("Optional schema path or URL for your editor. Relay uses its bundled schema."),
      version: { const: "1.0" },
      theme: {
        description: "Use manual for light pages and mission-control for dark displays.",
        enum: ["manual", "mission-control"],
      },
      ...diagram,
      details: { type: "array", items: object(diagram, required) },
    },
    ["version", ...required],
  ),
  definitions: {
    node: object(
      {
        id: field("Unique component ID in this diagram."),
        label: field("Short display name below the symbol."),
        symbol: {
          description: "Built-in symbol ID. Use relay symbols search to find one.",
          enum: Object.keys(symbols),
        },
        zone: field("Named service or infrastructure boundary."),
        description: field("Extra information for the reader."),
        detail: field("ID of a diagram in the root details array."),
        at: {
          description: "Optional fixed position [column, row], starting at zero.",
          type: "array",
          minItems: 2,
          maxItems: 2,
          items: coordinate,
        },
      },
      ["id", "label", "symbol"],
    ),
    edge: object(
      {
        id: field("Optional unique edge ID."),
        from: field("Sending node ID."),
        to: field("Receiving node ID."),
        label: field("Protocol or action."),
        direction: { enum: ["forward", "both"] },
        kind: { enum: connectionKinds },
        fromPort: { enum: ports },
        toPort: { enum: ports },
        waypoint: { enum: waypoints },
        annotation: field("Short note for the Notes layer."),
        marker: { enum: ["lock", "clock", "refresh", "limit"] },
        bundle: field("Shared event name. Use a common sender or receiver."),
        metric: object(
          {
            label: text,
            unit: text,
            values: { type: "array", items: { type: "number" }, minItems: 1, maxItems: 256 },
            warningAbove: { type: "number" },
            window: text,
          },
          ["label", "unit", "values"],
        ),
        span: object({ traceId: text, durationMs: { type: "number", minimum: 0 }, log: text }, [
          "traceId",
          "durationMs",
        ]),
      },
      ["from", "to"],
    ),
  },
}
