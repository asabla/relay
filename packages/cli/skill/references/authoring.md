# Author a Relay project

Start from an existing project if available. Use a single root diagram for one system. Give each service a detail view only when the evidence supports it.

- Set `version` to `"1.0"`. Supply a short `id`, a `title`, at least one node and an `edges` array. Use `[]` for a single component.
- Give every node an `id`, a `label` and a built-in `symbol`. Prefer short operator labels. Put background information and evidence in `description`. Both appear in exports.
- Select an appropriate symbol by meaning. Search for the technology or role. For Kafka use `broker` for the process, `topic` for its channel. For HTTP dependencies outside the system use `external`.
- Set edge `from` and `to` to local node IDs. Follow the actual sender and receiver. Add a short protocol or action as `label`. Keep existing IDs stable. Omitted edge IDs are generated. Node and edge IDs share a namespace within each diagram.
- To enable navigation, set a node's `detail` to the ID of a diagram in the root `details` array. Put deeper views in the same flat array. All views must be reachable. Detail links cannot form cycles. Data flow can.
- Use short view titles. Reuse component names across views so readers can find the same service in search. Describe each handoff where the next step appears, including the destination view when the flow returns to an earlier stage.
- Default to horizontal flow. Set `layout.direction` to `vertical` on individual diagrams for narrow output. Omit `at` for automatic layout. Pin individual nodes with `at: [column, row]` using zero-based integers. Set `layout.mode` to `manual` to require all positions. Run `layout` to save a separate project with resolved positions.
- Read `assets/relay.schema.json` for the exact structure. The validator also checks references, occupied cells and navigation.

## Describe connections

Use `relay_connect` or `relay_update` with `kind` set to `call`, `event`, `stream`, `replication`, `optional` or `fallback`. Choose a type only when the source supports it. Keep port selection automatic unless the route is unclear. Use `fromPort` and `toPort` to select `left`, `right`, `top` or `bottom`. Fixed ports prevent a delivery from joining a shared trunk.

A `waypoint` marks a step on the connection. Choose `encrypt`, `authenticate`, `compress`, `transform`, `retry` or `decision`. For example, try `relay_update` with `{"id":"DEC-DB","fromPort":"bottom","toPort":"top","waypoint":"compress"}` in the [routing example](../assets/routing.relay.json). If `relay_review` reports a waypoint collision, change the route and check again. A line jump crosses another wire without connecting to it.

For a short note use `relay_annotate` with `{"id":"frame-ARC","annotation":"Retain 30 d","marker":"clock"}`. Optional markers are `lock`, `clock`, `refresh` and `limit`. Keep the meaning in the note.

Use one `relay_connect` call with `direction: "both"` for a shared channel. Give independent requests, replies or protocols separate IDs if their measurements or meaning differ. Use `kind: "event"` for a one-way message. The [distribution project](../assets/distribution.relay.json) shows simulated values. Never copy those values into a real map.

For a view with RLY, ARC and OPS, use the current revision for each request. The numbers below assume revision 1 at the start.

| Tool | Arguments |
| --- | --- |
| `relay_broadcast` | `{"from":"RLY","targets":["ARC","OPS"],"id":"frame","event":"Frame ready","revision":1}` |
| `relay_annotate` | `{"id":"frame-ARC","annotation":"Retain 30 d","revision":2}` |
| `relay_bind` | `{"id":"frame-ARC","metric":{"label":"p95","unit":"ms","values":[12,18]},"revision":3}` |
| `relay_export` | `{"name":"deliveries","format":"html","target":"frame-ARC","preset":"investigation","revision":4}` |

Use the returned `connections` IDs to edit individual deliveries. For a shared line, place the subscribers in the same column next to the sender. Use the same `bundle` on links with a common receiver to show incoming deliveries. Relay keeps separate routes when a shared line would hide a parallel channel.

Bind only verified measurements and spans. Use the same `span.traceId` for observed hops of the same request. Omit unknown hops. Remove private data before export. Offline HTML contains the supplied samples, IDs and logs even when the map hides them.

## Edit with tools

Use the named tools if the harness has a Relay session. For an existing project, call `relay_describe` first. Use `relay_start` only in an empty session. For example, pass `{"id":"orders","title":"Orders","node":"API","symbol":"api","label":"Entry"}`. Use `relay_symbols` with a role as the query to find a built-in ID.

For a project with an `inside` diagram and a `JOB` component, make the following calls. Use the actual revision returned by the preceding call for each edit and export.

| Tool | Arguments |
| --- | --- |
| `relay_describe` | `{"view":"inside","target":"JOB"}` |
| `relay_add` | `{"view":"inside","id":"Q","label":"Work queue","symbol":"queue","from":"JOB","via":"Publish","revision":1}` |
| `relay_inspect` | `{}` |
| `relay_export` | `{"name":"queued","format":"json","revision":2}` |
| `relay_export` | `{"name":"queued","format":"html","revision":2}` |

Use `relay_add` with either an existing sender (`from`) or an existing receiver (`to`). The result includes the new link ID in `connection`. Use `relay_connect` for two existing components. Use `relay_rename` to change an ID and `relay_update` to change a label or redirect a link. A targeted SVG or HTML export highlights the selection. It still includes the rest of the chosen view.

Failed edits leave the current revision intact. After a conflict, read the current view again. Use `relay_undo` once to reverse the most recent successful edit. It does not remove exports. Use `relay_project` only when you need the full editable source. If file export is disabled, save this source with the harness before closing the session.

For CLI-only harnesses, use `describe` and `edit` for small changes. For example, run the following commands on a copy of the bundled checkout project.

```sh
node "$RELAY/scripts/relay.mjs" describe checkout.relay.json --view order-internals --json
node "$RELAY/scripts/relay.mjs" edit checkout.relay.json update --view order-internals --id VAL --label Check -o revised.relay.json --json
node "$RELAY/scripts/relay.mjs" render revised.relay.json --view order-internals -o order.svg --json
```

## Discover and refine

With shell access, run `node "$RELAY/scripts/relay.mjs" discover . -o packages.relay.json` in the requested project. Supply a Compose JSON file or OTLP JSON trace export instead of the directory when available. Add `--external` for third-party npm dependencies. Treat npm and Compose links as declarations. Only a trace can show an observed call.

With MCP, the host can start `node relay.mjs mcp --workspace /work/shop` with a directory or a JSON file. In an empty session, call `relay_discover` with `{}`. The host controls the input path. Call `relay_describe` to find component IDs. To follow calls from GW, pass `{"target":"GW","direction":"downstream"}` to `relay_dependencies`. Use `upstream` to find callers. Set `view` for a detail diagram.

For related edits, pass a single revision to `relay_batch`. For example, on the checkout project, use the current revision in place of 1.

```json
{
  "revision": 1,
  "edits": [
    {"action": "update", "args": {"id": "DB", "zone": "Storage"}},
    {"action": "add", "args": {"id": "PAY", "label": "Payments", "symbol": "external", "zone": "Partners", "from": "ORD"}}
  ]
}
```

Use 1 to 50 edits. Each edit must leave a valid diagram. A failed batch changes nothing. One `relay_undo` reverses the complete batch.

## Work from telemetry

Trace service calls using matching trace IDs, parent spans and resource service names. Distinguish client calls from server spans for the same request. Check for retries, missing parents and asynchronous links. Do not infer a dependency from matching timestamps alone. Use logs and metrics as supporting context. Never claim a complete topology from a partial recording. Omit secrets and customer identifiers. Discovery extracts service names and links. It omits raw spans and log bodies.

## Review a result

For a document, call `relay_review` with `{"profile":"manual","width":1120}`. Set the width to the intended display width in pixels. Read `review.passed`, `review.labelPx` and `review.issues`. A successful call can still report a layout problem. Use the same options for `relay_export`, for example `{"name":"deliveries","format":"svg","profile":"manual","width":1120}`. Use `minimal` to omit notes and the key or `monochrome` for grayscale. Omit the preset and theme for print profiles.

Use the reported diagram and edge IDs to locate crossings or crowded labels. Reorder siblings, simplify labels, pin nodes or move a dense subsystem into a detail view. Rerun validation after each change. Open HTML locally. Check the initial framing and follow a complete path through the map. Select a component to inspect its connections, use Explore inside to enter its view and return through the breadcrumb. Verify labels and highlighted paths on both light and dark backgrounds. SVG contains the root view unless you select another view. Keep the editable source with the deliverable.
