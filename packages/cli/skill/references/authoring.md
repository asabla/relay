# Author a Relay project

Start from an existing project if available. Use a single root diagram for one system. Give each service a detail view only when the evidence supports it.

- Set `version` to `"1.0"`. Supply a short `id`, a `title`, at least one node and an `edges` array. Use `[]` for a single component.
- Give every node an `id`, a `label` and a built-in `symbol`. Prefer short operator labels. Put background information and evidence in `description`. Both appear in exports.
- Select an appropriate symbol by meaning. Search for the technology or role. For Kafka use `broker` for the process, `topic` for its channel. For HTTP dependencies outside the system use `external`.
- Set edge `from` and `to` to local node IDs. Follow the actual sender and receiver. Add a short protocol or action as `label`. Keep existing IDs stable. Omitted edge IDs are generated. Node and edge IDs share a namespace within each diagram.
- To enable navigation, set a node's `detail` to the ID of a diagram in the root `details` array. Put deeper views in the same flat array. All views must be reachable. Detail links cannot form cycles. Data flow can.
- Default to horizontal flow. Set `layout.direction` to `vertical` on individual diagrams for narrow output. Omit `at` for automatic layout. Pin individual nodes with `at: [column, row]` using zero-based integers. Set `layout.mode` to `manual` to require all positions. Run `layout` to save a separate project with resolved positions.
- Read `assets/relay.schema.json` for the exact structure. The validator also checks references, occupied cells and navigation.

## Work from telemetry

Trace service calls using matching trace IDs, parent spans and resource service names. Distinguish client calls from server spans for the same request. Check for retries, missing parents and asynchronous links. Do not infer a dependency from matching timestamps alone. Use logs and metrics as supporting context. Never claim a complete topology from a partial recording. Omit secrets and customer identifiers. This tool renders explicit projects. It does not import raw OTLP or replay live data.

## Review a result

Use the reported diagram and edge IDs to locate crossings or crowded labels. Reorder siblings, simplify labels, pin nodes or move a dense subsystem into a detail view. Rerun validation after each change. Open HTML locally to check the entry node and breadcrumb. SVG contains the root view only. Keep the editable source with the deliverable.
