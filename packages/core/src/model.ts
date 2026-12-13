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

export interface DiagramEdge {
  readonly id: string
  readonly from: string
  readonly to: string
  readonly label?: string
}

export interface Diagram {
  readonly id: string
  readonly title: string
  readonly nodes: readonly DiagramNode[]
  readonly edges: readonly DiagramEdge[]
}
