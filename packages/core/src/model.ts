/** Zero-based column and row on the logical grid. */
export type GridPosition = readonly [column: number, row: number]

export interface DiagramNode {
  readonly id: string
  readonly label: string
  readonly symbol: string
  readonly at: GridPosition
  readonly description?: string
  /** Group components into a labelled infrastructure or service boundary. */
  readonly zone?: string
  /** ID of a separate diagram that describes this node. */
  readonly detail?: string
}

export type Port = "left" | "right" | "top" | "bottom"
export type ConnectionKind = "call" | "event" | "stream" | "replication" | "optional" | "fallback"
export type Waypoint = "encrypt" | "authenticate" | "compress" | "transform" | "retry" | "decision"

export interface DiagramEdge {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly label?: string
  /** One shared channel uses "both". Give independent flows separate IDs. */
  readonly direction?: "forward" | "both"
  readonly kind?: ConnectionKind
  /** Anchor an endpoint to one side of the component. Omit to use automatic routing. */
  readonly fromPort?: Port
  readonly toPort?: Port
  /** A processing step on this connection, independent of the visible caption layer. */
  readonly waypoint?: Waypoint
  readonly annotation?: string
  /** Optional marker for a connection note. Never inferred from the protocol. */
  readonly marker?: "lock" | "clock" | "refresh" | "limit"
  /** A shared event with the same sender or receiver in this view. */
  readonly bundle?: string
  /** Recorded values for offline maps, independent of live source bindings. */
  readonly metric?: ConnectionMetric
  readonly span?: ConnectionSpan
}

export interface Diagram {
  readonly id: string
  readonly title: string
  readonly nodes: readonly DiagramNode[]
  readonly edges: readonly DiagramEdge[]
}

export interface ConnectionMetric {
  readonly label: string
  readonly unit: string
  /** Oldest first. The last sample is shown on the connection. */
  readonly values: readonly number[]
  readonly warningAbove?: number
  readonly window?: string
}

export interface ConnectionSpan {
  readonly traceId: string
  readonly durationMs: number
  readonly log?: string
}
