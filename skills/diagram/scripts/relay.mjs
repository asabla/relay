#!/usr/bin/env node
/* ajv
The MIT License (MIT)

Copyright (c) 2015-2021 Evgeny Poberezkin

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
/* fast-deep-equal
MIT License

Copyright (c) 2017 Evgeny Poberezkin

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// ../../node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "../../node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length2, i, keys2;
        if (Array.isArray(a)) {
          length2 = a.length;
          if (length2 != b.length) return false;
          for (i = length2; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys2 = Object.keys(a);
        length2 = keys2.length;
        if (length2 !== Object.keys(b).length) return false;
        for (i = length2; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys2[i])) return false;
        for (i = length2; i-- !== 0; ) {
          var key2 = keys2[i];
          if (!equal(a[key2], b[key2])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// ../../node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "../../node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// src/discover.mjs
import { readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";

// ../otlp/dist/decode.js
function object(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}
function list(value) {
  return Array.isArray(value) ? value.map(object) : [];
}
function attributes(input2) {
  const values = /* @__PURE__ */ new Map();
  for (const entry of list(input2)) {
    const value = object(entry.value).stringValue;
    if (typeof entry.key === "string" && typeof value === "string") {
      values.set(entry.key, value);
    }
  }
  return values;
}
function nanos(value) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0 && value < 2 ** 64) {
    return BigInt(value);
  }
  if (typeof value === "string" && /^\d{1,20}$/.test(value)) {
    const n = BigInt(value);
    if (n > 0n && n < 2n ** 64n) {
      return n;
    }
  }
  return void 0;
}
function id(value, length2) {
  if (typeof value === "string" && value.length === length2 && /^[0-9a-f]+$/i.test(value) && !/^0+$/.test(value)) {
    return value.toLowerCase();
  }
}
var envelope = {
  metrics: ["resourceMetrics", "scopeMetrics", "metrics"],
  traces: ["resourceSpans", "scopeSpans", "spans"],
  logs: ["resourceLogs", "scopeLogs", "logRecords"]
};
function* groups(signal, input2) {
  if (!Object.hasOwn(envelope, signal)) {
    throw new TypeError("Unknown OTLP signal");
  }
  const [resources, scopes, records] = envelope[signal];
  const groups2 = object(input2)[resources];
  if (!input2 || typeof input2 !== "object" || Array.isArray(input2) || groups2 !== void 0 && !Array.isArray(groups2)) {
    throw new TypeError("Invalid OTLP export");
  }
  for (const group of list(groups2)) {
    const resource = attributes(object(group.resource).attributes);
    const identity = [
      "service.namespace",
      "service.name",
      "service.instance.id",
      "deployment.environment.name"
    ].map((k) => resource.get(k));
    if (identity.some((value) => value && value.length > 256)) {
      continue;
    }
    for (const scope of list(group[scopes])) {
      yield { resource, identity: JSON.stringify(identity), records: list(scope[records]) };
    }
  }
}
function context(record2) {
  const traceId = id(record2.traceId, 32);
  const spanId = id(record2.spanId, 16);
  if (traceId && spanId) {
    return { traceId, spanId };
  }
}
function readSpan(record2) {
  const start = nanos(record2.startTimeUnixNano);
  const end = nanos(record2.endTimeUnixNano);
  if (!start || !end || start > end) {
    return;
  }
  const parentSpanId = id(record2.parentSpanId, 16);
  return {
    ...parentSpanId ? { parentSpanId } : {},
    startedAt: Number(start / 1000000n),
    endedAt: Number(end / 1000000n),
    durationMs: Number(end - start) / 1e6
  };
}

// ../otlp/dist/topology.js
function discoverServices(...exports) {
  const nodes = /* @__PURE__ */ new Map();
  const calls = /* @__PURE__ */ new Map();
  const indexed = /* @__PURE__ */ new Map();
  const links2 = [];
  for (const data2 of exports) {
    for (const { resource, records } of groups("traces", data2)) {
      const service = serviceIdentity(resource);
      if (!service) {
        continue;
      }
      const { id: id2, name, env, namespace } = service;
      for (const record2 of records) {
        const ids = context(record2), span = readSpan(record2);
        if (!ids || !span) {
          continue;
        }
        nodes.set(id2, {
          id: id2,
          label: name,
          symbol: "server",
          zone: [env, namespace].filter(Boolean).join(" / ") || "Services"
        });
        const prefix = JSON.stringify([env, ids.traceId]);
        const key2 = prefix + ids.spanId;
        indexed.set(key2, indexed.has(key2) && indexed.get(key2) !== id2 ? null : id2);
        if (span.parentSpanId) {
          links2.push({ to: id2, parent: prefix + span.parentSpanId });
        }
      }
    }
  }
  for (const { to, parent } of links2) {
    const from = indexed.get(parent);
    if (from && from !== to) {
      const id2 = "call:" + from + "\u2192" + to;
      calls.set(id2, { id: id2, from, to, label: "Span" });
    }
  }
  return {
    id: "services",
    title: "Observed service calls",
    nodes: [...nodes.values()],
    edges: [...calls.values()]
  };
}
function serviceIdentity(resource) {
  const name = resource.get("service.name");
  if (!name?.trim()) {
    return;
  }
  const env = resource.get("deployment.environment.name") || "";
  const namespace = resource.get("service.namespace") || "";
  const id2 = [
    env && encodeURIComponent(env),
    namespace && "ns:" + encodeURIComponent(namespace),
    encodeURIComponent(name)
  ].filter(Boolean).join("/");
  return { id: id2, name, env, namespace };
}

// src/files.mjs
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { extname } from "node:path";

// ../core/dist/arrange.js
function arrangeDiagram(input2, direction = "horizontal", previous) {
  if (direction !== "horizontal" && direction !== "vertical") {
    throw new DiagramError(input2.id, "direction", "expected horizontal or vertical");
  }
  const diagram2 = parseDiagram({
    ...input2,
    nodes: Array.isArray(input2.nodes) ? input2.nodes.map((node) => node && node.at === void 0 ? { ...node, at: [0, 0] } : node) : input2.nodes
  });
  const { positions, occupied } = reservePositions(input2, diagram2, previous);
  const { ids, incoming, layers: layers2, rank } = flowLayers(diagram2);
  const inputOrder = new Map(ids.map((id2, i) => [id2, i]));
  const order = /* @__PURE__ */ new Map();
  const widest = layers2.reduce((size, layer) => Math.max(size, layer.length), 0);
  const { zones, bands } = zoneBands(diagram2, layers2);
  const stagger = !bands.size && direction === "horizontal" && positions.size === 0 && diagram2.edges.every((e) => Math.abs((rank.get(e.from) ?? 0) - (rank.get(e.to) ?? 0)) === 1);
  layers2.forEach((layer, depth) => {
    const scores = /* @__PURE__ */ new Map();
    for (const id2 of layer) {
      const parents = [...incoming.get(id2)].filter((p) => order.has(p));
      scores.set(id2, parents.reduce((sum, p) => sum + order.get(p), 0) / (parents.length || 1));
    }
    layer.sort((a, b) => scores.get(a) - scores.get(b) || inputOrder.get(a) - inputOrder.get(b));
    let slot = Math.floor((widest - layer.length) * (stagger ? 1 : 0.5));
    const cursors = new Map(bands);
    for (const id2 of layer) {
      const zone = zones.get(id2);
      slot = cursors.get(zone) ?? slot;
      let at = positions.get(id2);
      if (!at) {
        const cell = () => direction === "horizontal" ? [depth, slot] : [slot, depth];
        while (occupied.has(cell().join())) {
          slot++;
        }
        at = cell();
        positions.set(id2, at);
        occupied.set(at.join(), id2);
        slot += stagger ? 2 : 1;
        if (bands.size) {
          cursors.set(zone, slot);
        }
      }
      order.set(id2, at[direction === "horizontal" ? 1 : 0]);
    }
  });
  return parseDiagram({
    ...diagram2,
    nodes: diagram2.nodes.map((n) => ({ ...n, at: positions.get(n.id) }))
  });
}
function reservePositions(input2, diagram2, previous) {
  const positions = /* @__PURE__ */ new Map();
  const occupied = /* @__PURE__ */ new Map();
  diagram2.nodes.forEach(({ id: id2, at }, i) => {
    if (input2.nodes[i].at === void 0) {
      return;
    }
    const key2 = at.join();
    if (occupied.has(key2)) {
      throw new DiagramError(diagram2.id, `nodes[${i}].at`, `cell occupied by ${occupied.get(key2)}`);
    }
    occupied.set(key2, id2);
    positions.set(id2, at);
  });
  if (previous?.id === diagram2.id) {
    const prior = new Map(previous.nodes.map((n) => [n.id, n.at]));
    for (const { id: id2 } of diagram2.nodes) {
      const cell = prior.get(id2);
      if (!cell || occupied.has(cell.join()) || positions.has(id2)) {
        continue;
      }
      positions.set(id2, cell);
      occupied.set(cell.join(), id2);
    }
  }
  return { positions, occupied };
}
function flowLayers(diagram2) {
  const ids = diagram2.nodes.map((n) => n.id);
  const incoming = new Map(ids.map((id2) => [id2, /* @__PURE__ */ new Set()]));
  const outgoing = new Map(ids.map((id2) => [id2, /* @__PURE__ */ new Set()]));
  for (const { from, to } of diagram2.edges) {
    incoming.get(to).add(from);
    outgoing.get(from).add(to);
  }
  const waiting = new Set(ids);
  const remaining = new Map(ids.map((id2) => [id2, incoming.get(id2).size]));
  const ready = ids.filter((id2) => remaining.get(id2) === 0);
  const rank = /* @__PURE__ */ new Map();
  const layers2 = [];
  let next = 0;
  while (waiting.size) {
    const id2 = ready[next] ?? waiting.values().next().value;
    if (next < ready.length) {
      next++;
    }
    waiting.delete(id2);
    const depth = rank.get(id2) ?? 0;
    const layer = layers2[depth] ??= [];
    layer.push(id2);
    for (const to of outgoing.get(id2)) {
      if (!waiting.has(to)) {
        continue;
      }
      rank.set(to, Math.max(rank.get(to) ?? 0, depth + 1));
      const count = remaining.get(to) - 1;
      remaining.set(to, count);
      if (!count) {
        ready.push(to);
      }
    }
  }
  return { ids, incoming, layers: layers2, rank };
}
function zoneBands(diagram2, layers2) {
  const zones = new Map(diagram2.nodes.map((n) => [n.id, n.zone]));
  const bands = /* @__PURE__ */ new Map();
  if (diagram2.nodes.some((n) => n.zone)) {
    for (const layer of layers2) {
      const counts = /* @__PURE__ */ new Map();
      for (const id2 of layer) {
        const zone = zones.get(id2);
        const count = (counts.get(zone) ?? 0) + 1;
        counts.set(zone, count);
        bands.set(zone, Math.max(count, bands.get(zone) ?? 0));
      }
    }
    let start = 0;
    for (const [zone, size] of bands) {
      bands.set(zone, start);
      start += size;
    }
  }
  return { zones, bands };
}

// ../core/dist/index.js
var DiagramError = class extends TypeError {
  diagramId;
  path;
  constructor(diagramId, path2, reason) {
    super(`Diagram ${JSON.stringify(diagramId) ?? "<unknown>"}, ${path2}: ${reason}`);
    this.name = "DiagramError";
    this.diagramId = diagramId;
    this.path = path2;
  }
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isText(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function defineDiagram(definition) {
  return parseDiagram(definition);
}
function parseDiagram(input2) {
  if (!isRecord(input2)) {
    throw new DiagramError(void 0, "$", "expected an object");
  }
  const id2 = input2.id;
  if (!isText(id2)) {
    throw new DiagramError(void 0, "id", "expected a non-blank string");
  }
  const error = (path2, reason) => {
    return new DiagramError(id2, path2, reason);
  };
  function text2(value, path2) {
    if (!isText(value)) {
      throw error(path2, "expected a non-blank string");
    }
    return value;
  }
  function entries(value, field2, read) {
    if (!Array.isArray(value)) {
      throw error(field2, "expected an array");
    }
    const items = Array.from(value, (item, index) => {
      const path2 = `${field2}[${index}]`;
      if (!isRecord(item)) {
        throw error(path2, "expected an object");
      }
      return read(item, path2);
    });
    return Object.freeze(items);
  }
  const ids = /* @__PURE__ */ new Set();
  function uniqueId(value, path2) {
    const key2 = text2(value, path2);
    if (ids.has(key2)) {
      throw error(path2, `duplicate ID ${JSON.stringify(key2)}`);
    }
    ids.add(key2);
    return key2;
  }
  function coordinate2(value, path2) {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
      throw error(path2, "expected a non-negative safe integer");
    }
    return value;
  }
  function position(value, path2) {
    if (!Array.isArray(value) || value.length !== 2) {
      throw error(path2, "expected [column, row]");
    }
    return Object.freeze([
      coordinate2(value[0], `${path2}[0]`),
      coordinate2(value[1], `${path2}[1]`)
    ]);
  }
  const title = text2(input2.title, "title");
  const nodes = entries(input2.nodes, "nodes", (node, path2) => {
    return Object.freeze({
      id: uniqueId(node.id, `${path2}.id`),
      label: text2(node.label, `${path2}.label`),
      symbol: text2(node.symbol, `${path2}.symbol`),
      ...node.zone === void 0 ? {} : { zone: text2(node.zone, `${path2}.zone`) },
      at: position(node.at, `${path2}.at`),
      ...node.description === void 0 ? {} : {
        description: text2(node.description, `${path2}.description`)
      },
      ...node.detail === void 0 ? {} : {
        detail: text2(node.detail, `${path2}.detail`)
      }
    });
  });
  const nodeIds = new Set(nodes.map((node) => node.id));
  function endpoint(value, path2) {
    const key2 = text2(value, path2);
    if (!nodeIds.has(key2)) {
      throw error(path2, `unknown node ${JSON.stringify(key2)}`);
    }
    return key2;
  }
  const edges = entries(input2.edges, "edges", (edge, path2) => {
    return Object.freeze({
      id: uniqueId(edge.id, `${path2}.id`),
      ...connectionFields(edge, path2, id2),
      from: endpoint(edge.from, `${path2}.from`),
      to: endpoint(edge.to, `${path2}.to`),
      ...edge.label === void 0 ? {} : {
        label: text2(edge.label, `${path2}.label`)
      }
    });
  });
  checkBundles(edges, id2);
  return Object.freeze({ id: id2, title, nodes, edges });
}
function checkedBundle(edge, path2, id2) {
  const { kind, direction, bundle } = edge;
  if (bundle !== void 0 && (!isText(bundle) || direction === "both" || kind !== void 0 && kind !== "event" || edge.from === edge.to)) {
    throw new DiagramError(id2, path2 + ".bundle", "expected a named group of one-way event deliveries between distinct components");
  }
  return bundle;
}
function checkedMarker(edge, path2, id2) {
  const marker = edge.marker;
  if (marker === void 0) {
    return {};
  }
  if (marker !== "lock" && marker !== "clock" && marker !== "refresh" && marker !== "limit") {
    throw new DiagramError(id2, path2 + ".marker", "expected lock, clock, refresh or limit");
  }
  if (!edge.annotation) {
    throw new DiagramError(id2, path2 + ".annotation", "a marker requires a note");
  }
  return { marker };
}
var connectionKinds = [
  "call",
  "event",
  "stream",
  "replication",
  "optional",
  "fallback"
];
var ports = ["left", "right", "top", "bottom"];
var waypoints = [
  "encrypt",
  "authenticate",
  "compress",
  "transform",
  "retry",
  "decision"
];
function routingFields(edge, path2, id2) {
  const result = {};
  const choices = { kind: connectionKinds, fromPort: ports, toPort: ports, waypoint: waypoints };
  for (const [key2, allowed] of Object.entries(choices)) {
    const value = edge[key2];
    if (value === void 0) {
      continue;
    }
    if (!isText(value) || !allowed.some((option) => option === value)) {
      throw new DiagramError(id2, path2 + "." + key2, "expected one of " + allowed.join(", "));
    }
    result[key2] = value;
  }
  if (edge.from === edge.to && result.fromPort && result.fromPort === result.toPort) {
    throw new DiagramError(id2, path2 + ".toPort", "a loop needs two different ports");
  }
  return result;
}
function connectionFields(edge, path2, id2) {
  const { direction, annotation, metric, span } = edge;
  const bundle = checkedBundle(edge, path2, id2);
  if (direction !== void 0 && direction !== "forward" && direction !== "both") {
    throw new DiagramError(id2, path2 + ".direction", "expected forward or both");
  }
  if (annotation !== void 0 && !isText(annotation)) {
    throw new DiagramError(id2, path2 + ".annotation", "expected non-blank text");
  }
  return {
    ...routingFields(edge, path2, id2),
    ...direction && { direction },
    ...annotation && { annotation },
    ...checkedMarker(edge, path2, id2),
    ...bundle && { bundle },
    ...metric !== void 0 && { metric: readMetric(metric, id2, path2 + ".metric") },
    ...span !== void 0 && { span: readSpan2(span, id2, path2 + ".span") }
  };
}
function readMetric(input2, id2, path2) {
  if (!isRecord(input2) || !isText(input2.label) || !isText(input2.unit)) {
    throw new DiagramError(id2, path2, "expected a metric label and unit");
  }
  const { values, warningAbove, window } = input2;
  if (!Array.isArray(values) || !values.length || values.length > 256 || !Array.from(values).every(Number.isFinite)) {
    throw new DiagramError(id2, path2 + ".values", "expected 1 to 256 finite samples");
  }
  if (warningAbove !== void 0 && (typeof warningAbove !== "number" || !Number.isFinite(warningAbove))) {
    throw new DiagramError(id2, path2 + ".warningAbove", "expected a finite threshold");
  }
  if (window !== void 0 && !isText(window)) {
    throw new DiagramError(id2, path2 + ".window", "expected a time window");
  }
  return Object.freeze({
    label: input2.label,
    unit: input2.unit,
    values: Object.freeze([...values]),
    ...warningAbove !== void 0 && { warningAbove },
    ...window && { window }
  });
}
function readSpan2(input2, id2, path2) {
  if (!isRecord(input2) || !isText(input2.traceId) || typeof input2.durationMs !== "number" || !Number.isFinite(input2.durationMs) || input2.durationMs < 0) {
    throw new DiagramError(id2, path2, "expected a trace ID and nonnegative duration in milliseconds");
  }
  const { traceId, durationMs, log } = input2;
  if (log !== void 0 && !isText(log)) {
    throw new DiagramError(id2, path2 + ".log", "expected non-blank text");
  }
  return Object.freeze({ traceId, durationMs, ...log && { log } });
}
function checkBundles(edges, id2) {
  const groups2 = /* @__PURE__ */ new Map();
  edges.forEach(({ from, to, bundle }, i) => {
    if (!bundle) {
      return;
    }
    const group = groups2.get(bundle) ?? { senders: /* @__PURE__ */ new Set(), receivers: /* @__PURE__ */ new Set() };
    group.senders.add(from);
    group.receivers.add(to);
    if (group.senders.size > 1 && group.receivers.size > 1) {
      throw new DiagramError(id2, `edges[${i}].bundle`, "deliveries must share a sender or a receiver");
    }
    groups2.set(bundle, group);
  });
}
function connect(from, to, options2) {
  return { ...options2, from, to };
}
function broadcast(from, { event, targets, id: id2 = event }) {
  if (!isText(event) || !isText(id2) || !Array.isArray(targets) || targets.length < 2 || new Set(targets).size !== targets.length || targets.includes(from) || !targets.every(isText)) {
    throw new TypeError("Supply a named event and at least two distinct subscribers other than the sender");
  }
  return targets.map((to) => connect(from, to, { id: id2 + "-" + to, kind: "event", bundle: event }));
}

// ../renderer/dist/focus.js
function neighborhood(diagram2, target) {
  const edges = diagram2.edges.filter((edge) => edge.id === target || edge.from === target || edge.to === target);
  const ids = /* @__PURE__ */ new Set([target]);
  for (const edge of edges) {
    ids.add(edge.from);
    ids.add(edge.to);
  }
  const nodes = diagram2.nodes.filter((node) => ids.has(node.id));
  if (nodes.length === 0) {
    throw new RangeError("Unknown target " + target);
  }
  return { nodes, edges };
}
function dependencies(diagram2, target, direction) {
  if (direction !== "upstream" && direction !== "downstream") {
    throw new RangeError("Expected upstream or downstream");
  }
  const upstream = direction === "upstream";
  const edge = diagram2.edges.find((e) => e.id === target);
  const queue = /* @__PURE__ */ new Set([edge ? upstream ? edge.from : edge.to : target]);
  if (edge?.direction === "both") {
    queue.add(edge.from);
    queue.add(edge.to);
  }
  if (!edge && !diagram2.nodes.some((n) => n.id === target)) {
    throw new RangeError("Unknown target " + target);
  }
  const byNode = indexConnections(diagram2, upstream);
  const links2 = new Set(edge ? [edge] : []);
  for (const id2 of queue) {
    for (const e of byNode.get(id2) ?? []) {
      links2.add(e);
      queue.add(e.from === id2 ? e.to : e.from);
    }
  }
  if (edge) {
    queue.add(edge.from);
    queue.add(edge.to);
  }
  return { nodes: diagram2.nodes.filter((n) => queue.has(n.id)), edges: [...links2] };
}
function indexConnections(diagram2, upstream) {
  const byNode = /* @__PURE__ */ new Map();
  for (const e of diagram2.edges) {
    const key2 = upstream ? e.to : e.from;
    if (e.direction === "both" && e.from !== e.to) {
      const other = upstream ? e.from : e.to;
      const reverse = byNode.get(other) ?? [];
      reverse.push(e);
      byNode.set(other, reverse);
    }
    const list2 = byNode.get(key2) ?? [];
    list2.push(e);
    byNode.set(key2, list2);
  }
  return byNode;
}

// ../renderer/dist/connections.js
var names = {
  call: "One-way",
  both: "Two-way",
  event: "Event",
  stream: "Stream",
  replication: "Replication",
  optional: "Optional",
  fallback: "Fallback"
};
function pattern(edge) {
  if (edge.bundle) {
    return "event";
  }
  if (edge.direction === "both" && (!edge.kind || edge.kind === "call")) {
    return "both";
  }
  return edge.kind ?? "call";
}
function dashes(kind) {
  switch (kind) {
    case "event":
      return ' stroke-dasharray="7 5"';
    case "optional":
      return ' stroke-dasharray="1 7" stroke-linecap="round"';
    case "fallback":
      return ' stroke-dasharray="14 5 3 5"';
    case "replication":
      return ' stroke-dasharray="14 4"';
    default:
      return "";
  }
}
function stroke(path2, kind, ink, background, width) {
  const twin = kind === "stream" || kind === "replication";
  const middle = twin ? '<g pointer-events="none"><path d="' + path2 + '" stroke="' + background + '" fill="none" stroke-width="2.75"/></g>' : "";
  return `<path d="${path2}" fill="none" stroke="${ink}" stroke-width="${twin ? width + 4 : width}" stroke-linejoin="round"${dashes(kind)}/>${middle}`;
}
function wire(route2, path2, ink, c, marked) {
  const kind = pattern(route2.edge);
  const base = `<path d="${path2}" fill="none" stroke="${c.background}" stroke-width="${kind === "stream" || kind === "replication" ? 11 : 7}"/>`;
  return base + stroke(path2, kind, ink, c.background, marked ? 3 : 2.1);
}
function keys(diagram2) {
  const used = new Set(diagram2.edges.map(pattern));
  return Object.keys(names).filter((k) => used.has(k)).map((kind) => ({ kind, label: names[kind] }));
}
function sample(kind, ink, bg) {
  return stroke("M1 0H50", kind, ink, bg, 2.4) + `<path d="M56 0l-11-5.5v11Z${kind === "both" ? "M0 0l11-5.5v11Z" : ""}" fill="${ink}"/>`;
}
var symbols = {
  encrypt: "M-7 -2h14v11H-7ZM-5 -2v-3a5 5 0 0 1 10 0v3M0 2v3",
  authenticate: "M0 -10l9 3v6Q8 6 0 10Q-8 6-9-1v-6ZM-4 0l3 3 5-6",
  compress: "M-9-9l6 6m0-5v5h-5M9-9 3-3v-5m0 5h5M9 9 3 3v5m0-5h5M-9 9l6-6h-5m5 0v5",
  transform: "M-10-5H5m-4-4 4 4-4 4M10 5H-5m4-4-4 4 4 4",
  retry: "M8-4A9 9 0 1 0 8 4M8-10v6H2",
  decision: "M-10 0H-5L2-7H9M-5 0l7 7h7M6-10l3 3-3 3M6 4l3 3-3 3"
};
var steps = {
  encrypt: "Encryption",
  authenticate: "Authentication",
  compress: "Compression",
  transform: "Transformation",
  retry: "Retry",
  decision: "Decision"
};
function waypoint({ edge, step }, c) {
  if (!edge.waypoint || !step) {
    return "";
  }
  const outline = edge.waypoint === "decision" ? "M0-22 22 0 0 22-22 0Z" : "M-12-17H12L17-12V12L12 17H-12L-17 12V-12Z";
  return `<g data-waypoint="${edge.waypoint}" transform="translate(${step.join(" ")})" fill="${c.top}" stroke="${c.accent}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><title>${steps[edge.waypoint]}</title><path d="${outline}"/><path d="${symbols[edge.waypoint]}" fill="none"/></g>`;
}
function jumpPath(from, to, jumps) {
  if (!jumps?.length) {
    return "";
  }
  const dx = Math.sign(to[0] - from[0]), dy = Math.sign(to[1] - from[1]);
  const distance = ([x, y]) => dx * x + dy * y;
  return jumps.sort((a, b) => distance(a) - distance(b)).map(([x, y]) => {
    const peakX = x + Math.abs(dy) * 12, peakY = y - Math.abs(dx) * 12;
    return ` L${x - 9 * dx} ${y - 9 * dy} C${peakX - 9 * dx} ${peakY - 9 * dy} ${peakX + 9 * dx} ${peakY + 9 * dy} ${x + 9 * dx} ${y + 9 * dy}`;
  }).join("");
}

// ../renderer/dist/routing.js
var normals = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };
function exit(center, side2, offset, halfWidth) {
  const [dx, dy] = normals[side2];
  const [x, y] = center;
  const port = [
    x + 56 * dx + (dy ? offset : 0),
    y + (dy > 0 ? 98 : 56) * dy + (dx ? offset : 0)
  ];
  const length2 = dx ? Math.max(24, halfWidth - 44) : 20;
  return [port, [port[0] + dx * length2, port[1] + dy * length2]];
}
function facing([x, y], [u, v]) {
  if (x === u) {
    return y < v ? "bottom" : "top";
  }
  return x < u ? "right" : "left";
}
function blocked(a, b, centers, halfWidth) {
  const left = Math.min(a[0], b[0]), right = Math.max(a[0], b[0]);
  const top2 = Math.min(a[1], b[1]), bottom2 = Math.max(a[1], b[1]);
  for (const [x, y] of centers.values()) {
    if (left < x + 54 && right > x - 54 && top2 < y + 48 && bottom2 > y - 54) {
      return true;
    }
    if (left < x + halfWidth && right > x - halfWidth && top2 < y + 96 && bottom2 > y + 48) {
      return true;
    }
  }
  return false;
}
function simplify(points2) {
  const result = [];
  for (const point of points2) {
    const a = result.at(-2), b = result.at(-1);
    if (b && point[0] === b[0] && point[1] === b[1]) {
      continue;
    }
    if (a && b && (a[0] === b[0] && b[0] === point[0] || a[1] === b[1] && b[1] === point[1])) {
      if ((b[0] - a[0]) * (point[0] - b[0]) + (b[1] - a[1]) * (point[1] - b[1]) < 0) {
        return;
      }
      result.pop();
    }
    result.push(point);
  }
  return result;
}
function length(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}
function* tracks(a, b, step, row, start, end) {
  const [x, y] = a, [u, v] = b;
  yield [[x, v]];
  yield [[u, y]];
  const xs = [
    (x + u) / 2,
    start[0] - step + 12,
    start[0] + step - 12,
    end[0] - step + 12,
    end[0] + step - 12
  ];
  const ys = [
    (y + v) / 2,
    start[1] - row / 2 + 21,
    start[1] + row / 2 + 21,
    end[1] - row / 2 + 21,
    end[1] + row / 2 + 21
  ];
  for (const col of xs) {
    yield [
      [col, y],
      [col, v]
    ];
  }
  for (const level of ys) {
    yield [
      [x, level],
      [u, level]
    ];
  }
  for (const col of xs.slice(1)) {
    for (const level of ys.slice(1)) {
      yield [
        [col, y],
        [col, level],
        [u, level]
      ];
      yield [
        [x, level],
        [col, level],
        [col, v]
      ];
    }
  }
}
function overlapsWire(a, b, c, d) {
  const axis = a[0] === b[0] ? 0 : 1;
  if (a[axis] !== c[axis] || c[axis] !== d[axis]) {
    return false;
  }
  const along = axis === 1 ? 0 : 1;
  return Math.max(Math.min(a[along], b[along]), Math.min(c[along], d[along])) < Math.min(Math.max(a[along], b[along]), Math.max(c[along], d[along]));
}
function reused(a, b, placed) {
  return placed.some(({ points: points2 }) => points2.some((p, i) => i > 0 && overlapsWire(a, b, points2[i - 1], p)));
}
function cost(points2, centers, halfWidth, placed) {
  let total = points2.length * 28;
  for (let i = 1; i < points2.length; i++) {
    const a = points2[i - 1], b = points2[i];
    if (blocked(a, b, centers, halfWidth)) {
      return Infinity;
    }
    total += length(a, b);
    if (reused(a, b, placed)) {
      total += 350;
    }
  }
  return total;
}
function portRoute(route2, centers, halfWidth, step, row, offset, placed) {
  const { edge } = route2;
  const start = centers.get(edge.from), end = centers.get(edge.to);
  const loop = start === end;
  const from = edge.fromPort ?? (loop ? edge.toPort === "right" ? "left" : "right" : facing(start, end));
  const to = edge.toPort ?? (loop ? from === "top" ? "right" : "top" : facing(end, start));
  const [entry, a] = exit(start, from, offset, halfWidth);
  const [target, b] = exit(end, to, offset, halfWidth);
  let best = route2.points;
  let shortest = Infinity;
  for (const middle of tracks(a, b, step, row, start, end)) {
    const candidate = simplify([entry, a, ...middle, b, target]);
    if (!candidate) {
      continue;
    }
    const score = cost(candidate, centers, halfWidth, placed);
    if (score < shortest) {
      best = candidate;
      shortest = score;
    }
  }
  return best;
}
function needsRoute(route2, centers, halfWidth) {
  if (route2.edge.fromPort || route2.edge.toPort) {
    return true;
  }
  return route2.points.some((p, i, points2) => i > 0 && blocked(points2[i - 1], p, centers, halfWidth));
}
function crossing(a, b, c, d) {
  if (a[0] === b[0] === (c[0] === d[0])) {
    return;
  }
  const [x, y] = a[0] === b[0] ? [a[0], c[1]] : [c[0], a[1]];
  const p = [x, y];
  if (Math.min(length(a, p), length(b, p), length(c, p), length(d, p)) === 0) {
    return;
  }
  if (length(a, p) + length(b, p) === length(a, b) && length(c, p) + length(d, p) === length(c, d)) {
    return p;
  }
}
function segments(routes) {
  return routes.flatMap((route2) => route2.points.slice(1).map((b, index) => ({ a: route2.points[index], b, route: route2, index })));
}
function markCrossings(segment, others, report) {
  const { route: route2, a, b, index } = segment;
  for (const other of others) {
    if (other.route === route2) {
      continue;
    }
    const p = crossing(a, b, other.a, other.b);
    if (!p) {
      continue;
    }
    const pair = [route2.edge.id, other.route.edge.id].sort();
    const key2 = JSON.stringify(pair);
    report.all.set(key2, pair);
    const jumps = route2.jumps?.get(index) ?? [];
    if (length(a, p) < 21 || length(b, p) < 21 || jumps.some((q) => length(p, q) < 20)) {
      report.conflicts.set(key2, pair);
      continue;
    }
    report.bridged++;
    jumps.push(p);
    route2.jumps ??= /* @__PURE__ */ new Map();
    route2.jumps.set(index, jumps);
  }
}
function bridges(routes) {
  const report = { bridged: 0, conflicts: /* @__PURE__ */ new Map(), all: /* @__PURE__ */ new Map() };
  const horizontal = [], vertical = [];
  for (const segment of segments(routes)) {
    const across = segment.a[1] === segment.b[1];
    markCrossings(segment, across ? vertical : horizontal, report);
    (across ? horizontal : vertical).push(segment);
  }
  return report;
}
function locateSteps(routes) {
  if (!routes.some((r) => r.edge.waypoint)) {
    return;
  }
  const all = segments(routes);
  for (const route2 of routes) {
    if (!route2.edge.waypoint) {
      continue;
    }
    const choices = all.filter((s) => s.route === route2).sort((a, b) => length(b.a, b.b) - length(a.a, a.b));
    for (const { a, b } of choices) {
      const point = clearPoint(a, b, route2, all);
      if (point) {
        route2.step = point;
        break;
      }
    }
  }
}
function clearPoint(a, b, route2, all) {
  for (const f of [0.5, 0.32, 0.68, 0.2, 0.8]) {
    const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    const p = [x, y];
    if (Math.min(length(a, p), length(p, b)) < 29) {
      continue;
    }
    const busy = all.some((s) => s.route !== route2 && x > Math.min(s.a[0], s.b[0]) - 49 && x < Math.max(s.a[0], s.b[0]) + 49 && y > Math.min(s.a[1], s.b[1]) - 49 && y < Math.max(s.a[1], s.b[1]) + 49);
    if (!busy) {
      return p;
    }
  }
}

// ../renderer/dist/layout.js
var top = 56;
var bottom = 98;
var side = 56;
var fullStep = top + bottom + 64;
var heading = 56;
function textWidth(text2, size) {
  let width = 0;
  for (const char of text2) {
    width += /[ -~]/.test(char) && !/[MW@%]/.test(char) ? 0.75 : 1.1;
  }
  return Math.ceil(width * size);
}
function columnZones(diagram2) {
  const columns = /* @__PURE__ */ new Map();
  for (const { at: [x], zone } of diagram2.nodes) {
    if (!zone || columns.has(x) && columns.get(x) !== zone) {
      return;
    }
    columns.set(x, zone);
  }
  if (columns.size < 2) {
    return;
  }
  return [...columns].sort(([x], [y]) => x - y);
}
function columnBands(groups2, width, lastCol, halfStep) {
  const bands = [];
  for (const [col, zone] of groups2 ?? []) {
    const x = width / 2 + (2 * col - lastCol - 1) * halfStep;
    const last = bands.at(-1);
    if (last && last.zone === zone && last.x + last.width === x) {
      last.width += halfStep * 2;
    } else {
      bands.push({ x, width: halfStep * 2, zone });
    }
  }
  return bands;
}
function rowSpacing(diagram2, zoned, groups2, staggered) {
  const needsSpace = diagram2.edges.some((e) => e.fromPort || e.toPort || e.waypoint);
  const rowStep = needsSpace ? zoned ? 260 : 242 : groups2 ? 204 : staggered ? fullStep / 2 : zoned ? fullStep + 42 : fullStep;
  const topPadding = needsSpace ? groups2 ? 66 : 34 : 0;
  const bottomPadding = needsSpace ? 44 : 0;
  return { rowStep, topPadding, bottomPadding };
}
function dimensions(diagram2) {
  let halfWidth = 64;
  let lastCol = 0;
  let lastRow = 0;
  const groups2 = columnZones(diagram2);
  const zoned = !groups2 && diagram2.nodes.some((n) => n.zone);
  const cells = /* @__PURE__ */ new Map();
  diagram2.nodes.forEach(({ id: id2, at: [col, row], label, zone }, index) => {
    const key2 = `${col},${row}`;
    if (cells.has(key2)) {
      throw new DiagramError(diagram2.id, `nodes[${index}].at`, `cell occupied by ${cells.get(key2)}`);
    }
    cells.set(key2, id2);
    lastCol = Math.max(lastCol, col);
    lastRow = Math.max(lastRow, row);
    halfWidth = Math.max(halfWidth, Math.ceil(textWidth(zone ?? "", 12) / 2) + 16, Math.ceil(textWidth(label, 16) / 2) + 6, Math.ceil(textWidth(id2, 12) / 2) + 6);
  });
  const labelWidth = gapForLabels(diagram2);
  const halfStep = Math.max(halfWidth + 64, (groups2 ? side : halfWidth) + labelWidth + 26);
  const width = Math.max(320, 2 * halfStep * (lastCol + 1), textWidth(diagram2.title, 20) + textWidth(diagram2.id, 13) + 100);
  const columns = new Map(diagram2.nodes.map((node) => [node.id, node.at[0]]));
  const staggered = !zoned && diagram2.nodes.every(({ at: [col, row] }) => !cells.has(`${col},${row + 1}`)) && diagram2.edges.every((e) => Math.abs(columns.get(e.from) - columns.get(e.to)) === 1);
  const { rowStep, topPadding, bottomPadding } = rowSpacing(diagram2, zoned, !!groups2, staggered);
  const height = heading + lastRow * rowStep + fullStep + (zoned ? 54 : groups2 ? 32 : 12) + topPadding + bottomPadding;
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new DiagramError(diagram2.id, "nodes", "grid exceeds the renderable coordinate range");
  }
  const columnsLayout = columnBands(groups2, width, lastCol, halfStep);
  return { width, height, halfWidth, halfStep, rowStep, lastCol, zoned, topPadding, columnsLayout };
}
function layout(diagram2) {
  const { width, height, halfWidth, halfStep, rowStep, lastCol, zoned, topPadding, columnsLayout } = dimensions(diagram2);
  const centers = /* @__PURE__ */ new Map();
  for (const { id: id2, at: [col, row] } of diagram2.nodes) {
    centers.set(id2, [
      width / 2 + (2 * col - lastCol) * halfStep,
      heading + topPadding + (zoned ? 135 : columnsLayout.length ? 124 : 100) + row * rowStep
    ]);
  }
  const parallel = /* @__PURE__ */ new Map();
  const offsets = /* @__PURE__ */ new Map();
  for (const edge of diagram2.edges) {
    const pair = pairKey(edge);
    const siblings = parallel.get(pair) ?? [];
    siblings.push(edge);
    parallel.set(pair, siblings);
  }
  for (const siblings of parallel.values()) {
    const spacing = siblings.length === 2 ? siblings.some((e) => e.annotation || e.metric) ? 66 : 40 : Math.min(24, 48 / siblings.length);
    siblings.forEach((edge, index) => {
      offsets.set(edge.id, (index - (siblings.length - 1) / 2) * spacing);
    });
  }
  function lanes() {
    const tracks2 = /* @__PURE__ */ new Map();
    return (base, from, to, offset) => {
      const left = Math.min(from, to), right = Math.max(from, to);
      const candidates = [0, -10, 10, -20, 20].map((d) => base + d + offset).filter((t) => Math.abs(t - base) <= 24);
      const free = candidates.find((t) => !(tracks2.get(t) ?? []).some(([a, b]) => left < b && a < right)) ?? base + offset;
      const used = tracks2.get(free) ?? [];
      used.push([left, right]);
      tracks2.set(free, used);
      return free;
    };
  }
  const horizontal = lanes(), vertical = lanes();
  const routes = [];
  for (const edge of diagram2.edges) {
    const a = centers.get(edge.from);
    const b = centers.get(edge.to);
    const offset = offsets.get(edge.id);
    const path2 = { edge, points: route(a, b, halfStep, centers, offset, horizontal, vertical) };
    if (needsRoute(path2, centers, halfWidth)) {
      path2.points = portRoute(path2, centers, halfWidth, halfStep, rowStep, offset, routes);
    }
    routes.push(path2);
  }
  const bundles = joinDeliveries(routes, centers, halfStep, parallel);
  locateSteps(routes);
  const bands = zoneBands2(diagram2, centers, halfStep, zoned);
  return { width, height, centers, routes, halfWidth, bands, bundles, columnsLayout };
}
function route(a, b, halfStep, centers, offset, horizontal, vertical) {
  const [x, y] = a;
  const [toX, toY] = b;
  const dx = Math.sign(toX - x);
  const dy = Math.sign(toY - y);
  if (!dx && !dy) {
    const outside = x + halfStep - 24 + offset;
    return [
      [x + side, y + offset],
      [outside, y + offset],
      [outside, y - 78 + offset / 2],
      [x + offset, y - 78 + offset / 2],
      [x + offset, y - top]
    ];
  }
  if (!dx) {
    for (const [cx, cy] of centers.values()) {
      if (cx === x && (cy - y) * (cy - toY) < 0) {
        const via = x + halfStep - 24 + offset;
        return [
          [x + side, y + offset],
          [via, y + offset],
          [via, toY + offset],
          [x + side, toY + offset]
        ];
      }
    }
    return [
      [x + offset, y + (dy > 0 ? bottom : -top)],
      [x + offset, toY + (dy > 0 ? -top : bottom)]
    ];
  }
  const start = [x + dx * side, y + dy * 12 + offset];
  const end = [toX - dx * side, toY - dy * 12 + offset];
  if (!dy && !rowBlocked(centers, x, toX, y)) {
    return [start, end];
  }
  const exit2 = x + dx * halfStep, entry = toX - dx * halfStep;
  if (exit2 === entry) {
    const bend = vertical(exit2, start[1], end[1], offset);
    return [start, [bend, start[1]], [bend, end[1]], end];
  }
  const track = horizontal(y + (dy > 0 ? bottom + 32 : -top - 32), exit2, entry, offset / 2);
  const first = vertical(exit2, start[1], track, offset);
  const last = vertical(entry, track, end[1], offset);
  return [start, [first, start[1]], [first, track], [last, track], [last, end[1]], end];
}
function zoneBands2(diagram2, centers, halfStep, zoned) {
  const bands = [];
  if (zoned) {
    for (const { id: id2, zone } of [...diagram2.nodes].sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0])) {
      if (!zone) {
        continue;
      }
      const [x, y] = centers.get(id2);
      const last = bands.at(-1);
      if (last && last.zone === zone && last.y === y && last.x + last.width === x - halfStep) {
        last.width += 2 * halfStep;
      } else {
        bands.push({ zone, x: x - halfStep, y, width: 2 * halfStep });
      }
    }
  }
  return bands;
}
function rowBlocked(centers, x, toX, y) {
  for (const [cx, cy] of centers.values()) {
    if (cy === y && (cx - x) * (cx - toX) < 0) {
      return true;
    }
  }
  return false;
}
function metricText(edge) {
  const m = edge.metric;
  return m ? m.label + " " + m.values.at(-1) + " " + m.unit : "";
}
function connectionWidth(edge) {
  return Math.max(textWidth(edge.label ?? "", 12), textWidth(edge.annotation ?? "", 12) + (edge.marker ? 20 : 0), textWidth(edge.bundle ?? "", 12), edge.metric ? textWidth(metricText(edge), 12) + (edge.metric.warningAbove === void 0 ? 0 : 14) : 0, edge.span ? textWidth(edge.span.durationMs + " ms", 12) : 0);
}
function joinDeliveries(routes, centers, halfStep, parallel) {
  const groups2 = /* @__PURE__ */ new Map();
  for (const route2 of routes) {
    const name = route2.edge.bundle;
    if (!name) {
      continue;
    }
    const group = groups2.get(name) ?? [];
    group.push(route2);
    groups2.set(name, group);
  }
  const bundles = [];
  for (const [name, group] of groups2) {
    if (group.some(({ edge }) => edge.fromPort || edge.toPort || parallel.get(pairKey(edge)).length > 1)) {
      continue;
    }
    const result = sharedTrack(name, group, centers, halfStep);
    if (result) {
      bundles.push(result);
    }
  }
  return bundles;
}
function sharedTrack(label, group, centers, halfStep) {
  if (group.length < 2) {
    return;
  }
  const first = group[0].edge;
  const incoming = group.every(({ edge }) => edge.to === first.to);
  const hub = centers.get(incoming ? first.to : first.from);
  const targets = group.map(({ edge }) => centers.get(incoming ? edge.from : edge.to));
  const x = targets[0][0];
  if (Math.abs(x - hub[0]) !== 2 * halfStep || targets.some((t) => t[0] !== x) || new Set(targets).size !== group.length) {
    return;
  }
  const sign = Math.sign(x - hub[0]);
  const lane = hub[0] + sign * halfStep;
  const ends = [];
  group.forEach((route2, i) => {
    const y = targets[i][1];
    const end = [lane, y];
    const socket = [x - sign * side, y];
    ends.push(end);
    route2.joined = true;
    route2.points = incoming ? [socket, end] : [end, socket];
  });
  return {
    label,
    ids: group.map((r) => r.edge.id),
    start: [hub[0] + sign * side, hub[1]],
    joint: [lane, hub[1]],
    ends,
    incoming
  };
}
function gapForLabels(diagram2) {
  let labelWidth = 0;
  const cellsById = new Map(diagram2.nodes.map((n) => [n.id, n.at]));
  for (const edge of diagram2.edges) {
    const [x, y] = cellsById.get(edge.from);
    const [u, v] = cellsById.get(edge.to);
    const straight = (edge.annotation || edge.metric || edge.span) && !edge.bundle && y === v && Math.abs(x - u) === 1;
    const needed = connectionWidth(edge);
    labelWidth = Math.max(labelWidth, straight ? Math.ceil(needed / 2) : needed);
  }
  return labelWidth;
}
function pairKey(edge) {
  return JSON.stringify([edge.from, edge.to].sort());
}

// ../renderer/dist/xml.js
function xml(value) {
  return value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "\uFFFD").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;").replaceAll("\r", "&#13;").replaceAll("\n", "&#10;").replaceAll("	", "&#9;");
}

// ../renderer/dist/paper.js
var printFonts = true ? '/* Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"Inter";font-weight:400;src:url(data:font/woff2;base64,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) format("woff2")}\n/* Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"Inter";font-weight:700;src:url(data:font/woff2;base64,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) format("woff2")}\n/* Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-LightItalic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Regular.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Italic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Medium.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-MediumItalic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"DM Mono";font-weight:400;src:url(data:font/woff2;base64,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) format("woff2")}' : "";
var profiles = ["manual", "minimal", "monochrome"];
function printPlan(naturalWidth, options2) {
  const { profile = "manual", width = 1120, optimize = true } = options2;
  if (!profiles.includes(profile)) {
    throw new RangeError("Choose manual, minimal or monochrome");
  }
  if (!Number.isSafeInteger(width) || width < 320 || width > 16384) {
    throw new RangeError("Choose an integer SVG width from 320 to 16384 pixels");
  }
  const scale = width / naturalWidth;
  const size = optimize ? Math.min(26, Math.max(15, Math.ceil(14 / scale))) : 15;
  return {
    profile,
    width,
    scale,
    size,
    optimize,
    collisions: /* @__PURE__ */ new Set(),
    crossings: { bridged: 0, conflicts: /* @__PURE__ */ new Map() }
  };
}
function printSource(input2, minimal) {
  const edges = input2.edges.map(({ metric, span, annotation, marker, ...edge }) => minimal ? edge : {
    ...edge,
    ...annotation && { annotation },
    ...marker && { marker }
  });
  return { ...input2, edges };
}
function paperPalette(color) {
  return {
    ...color,
    background: "#ffffff",
    text: "#141414",
    ink: "#151515",
    trace: "#222222",
    header: "#f3f3f3",
    muted: "#454545",
    accent: "#202020",
    top: "#ffffff",
    side: "#dddddd",
    board: "#eeeeee",
    shade: "#646464",
    stripe: "#111111",
    gold: "#626262",
    grid: "#bcbcbc",
    warning: "#222222"
  };
}
function headers(bands, color, height) {
  return bands.map(({ zone, x, width }, i) => {
    const title = zone.toUpperCase();
    const start = x + 64 + textWidth(title, 15);
    const right = x + width - 18;
    const rule = start < right ? `<path d="M${start} 85H${right}" stroke="${color.shade}" opacity=".6"/>` : "";
    const separator = i ? `<path d="M${x} 116V${height - 16}" stroke="${color.shade}" opacity=".5" stroke-dasharray="4 8"/>` : "";
    return `<g data-zone="${xml(zone)}" font-family="DM Mono,monospace" font-size="15" letter-spacing="1.25">
 <text x="${x + 16}" y="90" fill="${color.accent}">${String(i + 1).padStart(2, "0")}</text>
 <text x="${x + 51}" y="90" fill="${color.muted}">${xml(title)}</text>${rule}${separator}</g>`;
  }).join("");
}
var markers = {
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2",
  refresh: "M4 9a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 15a8 8 0 0 1-14 3l-2-3m0 5v-5h5",
  limit: "M3 16h6V8h6v8h6M3 11h2m14 0h2"
};
function noteMarker(edge, x, y, size, color, width) {
  if (!edge.marker || !edge.annotation) {
    return "";
  }
  const left = x - (width || textWidth(edge.annotation, size * 0.8)) / 2 - size * 1.37;
  return `<path data-note-marker="${xml(edge.id)}" transform="translate(${left} ${y - size * 0.95}) scale(${size / 20})" d="${markers[edge.marker]}" fill="none" stroke="${color.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function legend(diagram2, width, y, c) {
  const entries = keys(diagram2);
  const stride = Math.min(210, Math.floor((width - 48) / entries.length));
  if (stride < 176) {
    return "";
  }
  return `<g transform="translate(0 ${y})" font-family="Inter,Arial,sans-serif" font-size="16" fill="${c.muted}"><path d="M0 0H${width}" stroke="${c.grid}"/>${entries.map(({ kind, label }, i) => `<g transform="translate(${30 + i * stride} 33)">${sample(kind, c.trace, c.background)}<text x="68" y="6">${label}</text></g>`).join("")}</g>`;
}

// ../renderer/dist/themes.js
var themes = {
  "mission-control": {
    background: "#101b1e",
    header: "#162327",
    grid: "#304346",
    text: "#f1f0df",
    muted: "#a1b7b9",
    trace: "#79daca",
    stripe: "#ef5125",
    accent: "#ff7942",
    gold: "#f6bb56",
    warning: "#ffb55f",
    ink: "#e0e5d9",
    top: "#344e51",
    side: "#1c3035",
    board: "#152428",
    shade: "#819a99"
  },
  manual: {
    background: "#f5f2e7",
    header: "#e4e3d8",
    grid: "#c5c6ba",
    text: "#1f3033",
    muted: "#4d6263",
    trace: "#2f6063",
    stripe: "#8c2915",
    accent: "#bc4016",
    gold: "#d88819",
    warning: "#963407",
    ink: "#263c40",
    top: "#fdfbf4",
    side: "#d8dace",
    board: "#eeeadd",
    shade: "#71857f"
  }
};

// ../renderer/dist/panel.js
function path(d, ink, width = 2) {
  if (typeof d !== "string" || !d.trim() || /[^0-9eE., +\-MmZzLlHhVvCcSsQqTtAa]/.test(d)) {
    throw new TypeError("Expected SVG path coordinates");
  }
  return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
function glyph(g, theme) {
  const c = themes[theme];
  return path(g.outline, c.ink, 2.4) + (g.detail ? path(g.detail, c.muted, 1.5) : "") + (g.signal ? path(g.signal, c.trace, 3) : "");
}

// ../renderer/dist/sheet.js
function lines(text2, width) {
  const result = [];
  const advance = (char) => /[ -~]/.test(char) ? 9 : 15;
  for (const paragraph of text2.split(/\r\n?|\n/)) {
    let line = "";
    let used = 0;
    for (const word of paragraph.match(/\S+/gu) ?? []) {
      let length2 = 0;
      for (const char of word) {
        length2 += advance(char);
      }
      if (line && used + 9 + length2 > width) {
        result.push(line);
        line = "";
        used = 0;
      }
      if (line) {
        line += " ";
        used += 9;
      }
      for (const char of word) {
        if (used + advance(char) > width) {
          result.push(line);
          line = "";
          used = 0;
        }
        line += char;
        used += advance(char);
      }
    }
    if (line) {
      result.push(line);
    }
  }
  return result;
}
function key({ id: id2, label }) {
  return id2 === label ? id2 : id2 + " \xB7 " + label;
}
function sheetIndex(diagram2, width, top2, color, notes, target, direction) {
  const entries = notes ? diagram2.nodes.filter((node) => node.description) : [];
  if (!entries.length && !direction) {
    return { height: top2, markup: "" };
  }
  const emphasis = color === themes.manual ? color.stripe : color.accent;
  let y = top2;
  const parts = [];
  if (direction && target) {
    const node = diagram2.nodes.find((n) => n.id === target);
    const edge = diagram2.edges.find((e) => e.id === target);
    const caption = lines(node ? key(node) : edge ? `${target} \xB7 ${edge.from} \u2192 ${edge.to}` : target, width - 162);
    parts.push(`<g data-direction="${direction}">
      <path d="M22 ${y + 13}h4v16h-4z" fill="${color.accent}"/>
      <text x="36" y="${y + 26}" fill="${emphasis}" font-weight="bold" letter-spacing="1">${direction.toUpperCase()}</text>
      ${caption.map((line, i) => `<text x="140" y="${y + 26 + 18 * i}">${xml(line)}</text>`).join("")}
    </g>`);
    y += 42 + (caption.length - 1) * 18;
  }
  if (entries.length) {
    const columns = Math.min(entries.length, Math.max(1, Math.floor(width / 480)));
    const stride = (width - 20) / columns;
    parts.push(`<path d="M20 ${y + 1}H${width - 20}" stroke="${color.grid}"/>
      <text x="22" y="${y + 27}" fill="${color.muted}" font-weight="bold" letter-spacing="1.5">COMPONENT NOTES</text>
      <text x="${width - 22}" y="${y + 27}" text-anchor="end" fill="${color.muted}">${String(entries.length).padStart(2, "0")}</text>`);
    y += 42;
    for (let i = 0; i < entries.length; i += columns) {
      let rowHeight = 0;
      entries.slice(i, i + columns).forEach((node, column) => {
        const x = 22 + stride * column;
        const title = lines(key(node), stride - 30);
        const body = lines(node.description, stride - 30);
        const ink = node.id === target ? emphasis : color.trace;
        parts.push(`<g data-note="${xml(node.id)}" transform="translate(${x} ${y})">
          <path d="M0 0H${stride - 24}" stroke="${color.grid}"/>
          <path d="M0 0h24" stroke="${ink}" stroke-width="3"/>
          ${title.map((line, j) => `<text y="${21 + 18 * j}" fill="${ink}" font-weight="bold">${xml(line)}</text>`).join("")}
          ${body.map((line, j) => `<text y="${25 + 18 * (title.length + j)}">${xml(line)}</text>`).join("")}
        </g>`);
        rowHeight = Math.max(rowHeight, 26 + 18 * (title.length + body.length));
      });
      y += rowHeight;
    }
    y += 4;
  }
  return {
    height: y,
    markup: `<g font-family="monospace" font-size="13" fill="${color.text}">
      <rect y="${top2}" width="100%" height="${y - top2}" fill="${color.header}"/>
      ${parts.join("\n")}
    </g>`
  };
}

// ../renderer/dist/labels.js
function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}
function placeLabels(routes, centers, halfWidth, width, height, live, onCollision, bands = [], size = 12) {
  const obstacles = labelObstacles(routes, centers, halfWidth, bands);
  const labels2 = [];
  for (const route2 of routes) {
    let tryHorizontalSegments2 = function() {
      for (let i = points2.length - 1; i > 0 && fewest > 0; i--) {
        const [x, y] = points2[i - 1];
        const [u, v] = points2[i];
        if (y === v && Math.abs(x - u) >= radius * 2) {
          for (const fraction of [0.5, 0.75, 0.25]) {
            const offset = (u - x) * fraction;
            if (Math.min(Math.abs(offset), Math.abs(u - x - offset)) < radius) {
              continue;
            }
            const clearance = Math.max(15, halfHeight + 7) + extra + stepPadding(step, y);
            const sign = labelSide(route2, y, centers);
            consider(x + offset, y + sign * clearance);
            consider(x + offset, y - sign * clearance);
          }
        }
      }
    }, tryVerticalSegments2 = function() {
      for (let i = 1; i < points2.length && fewest > 0; i++) {
        const [x, y] = points2[i - 1];
        const [u, v] = points2[i];
        if (x === u) {
          const anchor = verticalAnchor(x, y, v, step);
          consider(x - radius - anchor.gap, anchor.y);
          consider(x + radius + anchor.gap, anchor.y);
        }
      }
    }, tryRemainingIntervals2 = function() {
      for (let i = 1; i < points2.length && fewest > 0; i++) {
        const [x, y] = points2[i - 1];
        const [u, v] = points2[i];
        const length2 = Math.abs(x - u) + Math.abs(y - v);
        const margin = x === u ? halfHeight + extra : radius;
        for (let d = margin; d <= length2 - margin && fewest > 0; d += Math.max(8, length2 / 48)) {
          for (const sign of [-1, 1]) {
            if (x === u) {
              consider(x + sign * (radius + 7), y + Math.sign(v - y) * d);
            } else {
              consider(x + Math.sign(u - x) * d, y + sign * (15 + extra));
            }
          }
        }
      }
    };
    var tryHorizontalSegments = tryHorizontalSegments2, tryVerticalSegments = tryVerticalSegments2, tryRemainingIntervals = tryRemainingIntervals2;
    const { edge, points: points2, step } = route2;
    const dimensions2 = labelSize(route2, size, live);
    if (!dimensions2) {
      continue;
    }
    const { caption, radius, halfHeight, extra, marker, noteWidth } = dimensions2;
    let best;
    let fewest = Infinity;
    const consider = (x, y) => {
      if (fewest === 0) {
        return;
      }
      const box2 = {
        left: x - radius,
        right: x + radius,
        top: y - halfHeight - extra,
        bottom: y + halfHeight + extra
      };
      if (box2.left < 2 || box2.right > width - 2 || box2.top < 60 || box2.bottom > height - 2) {
        return;
      }
      let count = 0;
      for (const other of obstacles) {
        if (overlaps(box2, other)) {
          count++;
        }
        if (count >= fewest) {
          return;
        }
      }
      best = box2;
      fewest = count;
    };
    tryHorizontalSegments2();
    tryVerticalSegments2();
    tryRemainingIntervals2();
    if (!best) {
      const [x, y] = points2[0], [u, v] = points2[1];
      const cx = Math.max(radius + 2, Math.min(width - radius - 2, (x + u) / 2));
      const cy = Math.max(60 + halfHeight + extra, Math.min(height - halfHeight - extra - 2, (y + v) / 2 - halfHeight - extra - 9));
      best = {
        left: cx - radius,
        right: cx + radius,
        top: cy - halfHeight - extra,
        bottom: cy + halfHeight + extra
      };
    }
    if (fewest > 0) {
      onCollision?.(edge.id);
    }
    const box = best;
    labels2.push({
      id: edge.id,
      text: caption,
      marker,
      noteWidth,
      edge,
      x: box.left + radius,
      y: box.top + halfHeight + Math.round(size * 0.32)
    });
    obstacles.push(box);
  }
  return labels2;
}
function labelObstacles(routes, centers, halfWidth, bands) {
  const obstacles = bands.map(({ zone, x, y }) => ({
    left: x + 24,
    right: x + 36 + textWidth(zone, 12),
    top: y - 110,
    bottom: y - 88
  }));
  for (const [x, y] of centers.values()) {
    obstacles.push({ left: x - 54, right: x + 54, top: y - 54, bottom: y + 48 });
    obstacles.push({ left: x - halfWidth, right: x + halfWidth, top: y + 48, bottom: y + 96 });
  }
  for (const { points: points2, step } of routes) {
    if (step) {
      const [x, y] = step;
      obstacles.push({ left: x - 23, right: x + 23, top: y - 23, bottom: y + 23 });
    }
    for (let i = 1; i < points2.length; i++) {
      const [x, y] = points2[i - 1];
      const [u, v] = points2[i];
      obstacles.push({
        left: Math.min(x, u) - 2,
        right: Math.max(x, u) + 2,
        top: Math.min(y, v) - 2,
        bottom: Math.max(y, v) + 2
      });
    }
  }
  return obstacles;
}
function lineSpacing(live, size, caption) {
  if (!caption) {
    return 0;
  }
  return live ? 26 : Math.ceil(size * 0.7) * 2;
}
function labelSide({ edge, joined, points: points2 }, y, centers) {
  const start = centers.get(edge.from)[1];
  if (joined && start === centers.get(edge.to)[1]) {
    return 1;
  }
  return points2.length === 2 && y > start ? 1 : -1;
}
function stepPadding(step, y) {
  return step && step[1] === y ? 24 : 0;
}
function verticalAnchor(x, y, v, step) {
  if (step && step[0] === x && step[1] >= Math.min(y, v) && step[1] <= Math.max(y, v)) {
    return { gap: 30, y: step[1] };
  }
  return { gap: 8, y: (y + v) / 2 };
}
function labelRoom(points2, joined) {
  if (points2.length !== 2 || points2[0][1] !== points2[1][1]) {
    return Infinity;
  }
  const length2 = Math.abs(points2[0][0] - points2[1][0]);
  return joined ? length2 : length2 - 60;
}
function labelSize({ edge, joined, points: points2 }, size, live) {
  const bound = live?.has(edge.id);
  const caption = edge.label ?? (joined ? "" : edge.bundle) ?? "";
  const secondary = !!(edge.annotation || edge.span || edge.metric);
  if (!caption && !bound && !secondary) {
    return;
  }
  const extra = lineSpacing(!!live, size, !!caption && !!(bound || secondary)) / 2;
  const halfHeight = Math.max(live ? 12 : 9, Math.ceil(size * 0.58));
  const width = measureLabel(edge, caption, size, !!live, labelRoom(points2, joined));
  return { caption, extra, halfHeight, ...width };
}
function measureLabel(edge, caption, size, live, room) {
  if (size === 12) {
    return {
      marker: !!edge.marker,
      noteWidth: 0,
      radius: Math.max(live ? 36 : 0, Math.ceil(connectionWidth(edge) / 2) + 4)
    };
  }
  const max = Math.max(0, room - 24);
  const natural = textWidth(edge.annotation ?? "", size * 0.8);
  const marker = !!edge.marker && natural + size * 1.35 <= max;
  const noteWidth = natural > max ? Math.max(natural * 0.8, max) : 0;
  const width = Math.max(textWidth(caption, size), (noteWidth || natural) + (marker ? size * 1.35 : 0));
  return { marker, noteWidth, radius: Math.ceil(width / 2) + 4 };
}

// ../renderer/dist/mission.js
var mission = {
  // Astronomy
  earth: ({ disc, side: side2, top: top2, trace }) => disc(60, 48, 39, "board") + side2("M26 31L40 17L61 10L63 21L52 23L46 33L38 35L41 42L48 45L51 53L40 49L29 43Z") + top2("M46 51L57 47L72 58L66 66L61 69L56 81L51 76L51 66L43 59Z") + top2("M74 15L88 23L98 42L87 41L82 57L75 53L76 42L67 36L69 27L79 25Z") + trace("M31 61Q33 69 44 75M89 62L84 69", 2.5),
  moon: ({ disc, top: top2, detail, trace }) => disc(60, 48, 38, "side") + top2("M43 14Q23 70 87 75A38 38 0 0 1 43 14Z") + disc(56, 33, 11, "board") + disc(76, 57, 8, "board") + disc(50, 58, 4) + detail("M49 34Q50 27 57 27M72 58Q72 53 77 53") + trace("M87 10V24M80 17H94M100 67V77M95 72H105", 2),
  sun: ({ disc, line, trace }) => disc(60, 48, 25, "side") + disc(60, 48, 18, "top") + line("M60 7V17M60 79V89M19 48H29M91 48H101M31 19L38 26M82 70L89 77M31 77L38 70M82 26L89 19") + trace("M45 13L49 21M71 75L75 83M25 33L33 37M87 59L95 63M25 63L33 59M87 37L95 33M45 83L49 75M71 21L75 13", 3),
  comet: ({ side: side2, disc, detail, trace, lamp }) => side2("M18 50Q26 32 102 9Q78 35 67 64Q54 92 32 83Q11 75 18 50Z") + disc(42, 60, 20, "board") + detail("M29 57Q31 48 42 47M54 38L78 25M66 51L80 34") + trace("M30 22L57 12M69 79L96 51M75 61L102 34") + lamp(46, 65, 5),
  constellation: ({ detail, trace, node, top: top2 }) => detail("M17 33L44 14L64 45L96 19M44 14L36 68L83 79") + trace("M17 33L36 68L64 45L83 79L96 19", 2) + node(17, 33, 6) + node(44, 14, 6) + node(36, 68, 7) + node(83, 79, 6) + node(96, 19, 6) + top2("M64 29L68 41L80 45L68 49L64 61L60 49L48 45L60 41Z"),
  eclipse: ({ disc, trace, detail }) => disc(52, 48, 35, "top") + disc(68, 48, 35, "board") + trace("M19 38Q24 20 44 15M19 58Q24 76 44 81M15 48H6M27 21L19 13M27 75L19 83", 2.5) + detail("M86 25Q103 46 88 68"),
  galaxy: ({ line, trace, lamp }) => line("M21 63C-1 35 72 2 88 31S47 77 37 58M99 33C121 61 48 94 32 65S73 19 83 38") + trace("M35 26C62 5 103 43 63 58S37 24 65 35M85 70C58 91 17 53 57 38S83 72 55 61", 2) + lamp(60, 48, 6) + lamp(22, 17) + lamp(98, 79),
  horizon: ({ disc, top: top2, line, trace, lamp }) => disc(60, 48, 39, "side") + disc(60, 48, 32, "board") + top2("M30 59L90 37A32 32 0 0 1 30 59Z") + line("M60 13V20M44 18L47 24M76 18L73 24M52 62H68M56 69H64") + trace("M36 48H49L60 56L71 48H84") + lamp(60, 46),
  observations: ({ box, detail, top: top2, trace, lamp }) => box(15, 13, 90, 70, "board", 3) + detail("M45 14V83M75 14V83M15 36H105M15 60H105") + top2("M46 37H74V59H46Z") + trace("M26 26H36M31 21V31M85 70H95M90 65V75M60 41V55M53 48H67", 2.5) + lamp(92, 29) + lamp(36, 70) + lamp(50, 23, 2) + lamp(22, 51, 2) + lamp(81, 45, 2),
  array: ({ base, line, side: side2, oval, trace, indicator, detail }) => {
    function dish(x, y) {
      return `<g transform="translate(${x} ${y})">` + side2("M-8 33L-3 15H3L8 33Z") + line("M-10 33H10") + side2("M-18 0Q0 32 18 0Z") + detail("M-10 2Q0 27 10 2") + oval(0, 0, 18, 5) + trace("M-12 0L0-10L12 0M0-10V1", 1.9) + indicator(0, -10, 2.7) + "</g>";
    }
    return base() + dish(60, 17) + dish(27, 30) + dish(93, 30) + trace("M39 64L60 73L81 64M60 56V73", 2.4);
  },
  // Mission
  console: ({ side: side2, top: top2, board, line, trace, detail, lamp }) => side2("M16 20L30 12H105V60L92 80H16Z") + top2("M16 20H92V58H16Z") + board("M22 26H54V52H22ZM60 26H86V52H60Z") + line("M92 20L105 12M92 58L105 48") + trace("M25 43H31L36 32L42 46L49 37M65 33H80M65 40H76", 2) + detail("M24 65H57M24 72H48") + lamp(72, 68) + lamp(83, 68),
  radome: ({ side: side2, top: top2, detail, board, trace }) => side2("M24 50V72Q60 92 96 72V50Z") + top2("M23 50A37 37 0 0 1 97 50Q60 68 23 50Z") + detail("M23 50L43 27L60 58L77 27L97 50M43 27H77M30 29L43 27L60 13L77 27L90 29M38 55L60 13L82 55") + board("M52 63H68V80H52Z") + trace("M32 63L43 66M77 66L88 63"),
  payload: ({ side: side2, top: top2, line, board, trace }) => side2("M20 36L40 21H97V67L78 82H20Z") + top2("M20 36L40 21H97L78 36Z") + line("M78 36V82M20 45H78L97 30") + board("M27 51H71V75H27Z") + top2("M35 21V12H81V21H74V18H42V21ZM36 51H62V75H36Z") + trace("M42 63H56M49 56V70M84 48L91 43M84 57L91 52", 2.5),
  habitat: ({ side: side2, top: top2, board, line, trace }) => side2("M12 65Q13 23 53 23T95 65V79H12Z") + top2("M28 64Q30 28 56 23Q82 30 82 64Z") + board("M42 79V56A12 12 0 0 1 66 56V79Z") + side2("M82 54H107V77H82Z") + line("M12 64H42M66 64H82M95 54V17H103") + trace("M49 58H59M22 51H30M77 51H85M95 24H105"),
  airlock: ({ side: side2, disc, line, node, trace }) => side2("M28 12H92L104 24V72L92 84H28L16 72V24Z") + disc(60, 48, 32, "top") + disc(60, 48, 24, "board") + line("M60 24V72M36 48H84M23 35V61M97 35V61") + node(60, 48, 10) + trace("M43 31L50 38M70 58L77 65M43 65L50 58M70 38L77 31", 2.5),
  gyroscope: ({ base, disc, oval, trace, node }) => base() + disc(60, 39, 32, "side") + oval(60, 39, 15, 32, "board") + oval(60, 39, 45, 12, "side") + trace("M37 62L83 16M30 39H90", 2.5) + node(60, 39, 10),
  recorder: ({ side: side2, top: top2, line, board, trace, lamp }) => side2("M13 30L34 17H107V65L86 78H13Z") + top2("M13 30L34 17H107L86 30Z") + line("M86 30V78M95 37V65M101 32V62") + board("M20 37H79V59H20Z") + trace("M26 49H33L38 42L45 55L51 47H58M24 68H41", 2.5) + lamp(69, 48, 5),
  groundtrack: ({ box, detail, trace, node, lamp }) => box(11, 17, 98, 62, "side") + detail("M34 18V78M60 18V78M86 18V78M12 37H108M12 58H108") + trace("M15 60Q36 5 60 47T105 35", 2.5) + node(60, 47, 7) + lamp(25, 40) + lamp(96, 54),
  waypoint: ({ base, side: side2, disc, trace, node }) => base() + side2("M60 72C53 61 34 44 34 30A26 24 0 1 1 86 30Q86 46 60 72Z") + disc(60, 31, 16, "board") + trace("M60 18V44M47 31H73", 2.5) + node(60, 31, 5),
  chronometer: ({ base, side: side2, top: top2, line, board, trace, lamp }) => base() + side2("M17 24L30 13H103V52L90 63H17Z") + top2("M17 24H90V63H17Z") + line("M90 24L103 13") + board("M22 30H85V57H22Z") + trace("M28 36H35V51H28ZM41 36H48V51H41ZM60 36H67V51H60ZM73 36H80V51H73Z", 2) + lamp(54, 39, 2) + lamp(54, 48, 2)
};

// ../renderer/dist/environment.js
var environment = {
  // Climate
  cooling: ({ side: side2, oval, detail, trace }) => side2("M34 19H86Q71 48 97 76Q60 94 23 76Q49 48 34 19Z") + oval(60, 19, 26, 9) + oval(60, 19, 18, 5, "board") + detail("M42 32Q50 55 35 73M78 32Q70 55 85 73M60 33V75") + trace("M32 65Q60 78 88 65M41 39Q60 45 79 39", 2.5),
  radiator: ({ side: side2, board, line, trace }) => side2("M13 26H107V70H13Z") + board("M23 19H97V77H23Z") + line("M34 19V77M47 19V77M60 19V77M73 19V77M86 19V77") + trace("M10 34H89V48H31V62H110", 3.5),
  chiller: ({ side: side2, top: top2, line, disc, trace, detail }) => side2("M18 24L33 13H102V70L87 82H18Z") + top2("M18 24H87V82H18Z") + line("M87 24L102 13") + disc(52, 53, 24, "board") + trace("M52 35V71M36 44L68 62M36 62L68 44M47 39L52 44L57 39M47 67L52 62L57 67", 2.5) + detail("M92 39L97 35M92 46L97 42M92 53L97 49"),
  vent: ({ side: side2, board, line, detail, trace }) => side2("M12 24L36 12H107V46L83 58H12Z") + board("M12 24H83V58H12Z") + line("M83 24L107 12") + detail("M20 32H74M20 39H74M20 46H74M20 53H74") + trace("M31 63Q31 76 17 78M48 63V84M65 63Q65 76 79 78"),
  heater: ({ box, detail, trace }) => box(14, 49, 92, 32, "side") + box(21, 55, 78, 20, "board") + detail("M32 56V74M46 56V74M60 56V74M74 56V74M88 56V74") + trace("M36 41C18 27 50 24 33 11M61 41C43 27 75 24 58 11M86 41C68 27 100 24 83 11"),
  rain: ({ top: top2, detail, trace }) => top2("M31 50C12 50 8 24 32 23C42 4 72 3 82 25C110 21 110 50 90 50Z") + detail("M24 40Q20 32 34 29M44 21Q59 7 73 24") + trace("M35 58L27 72M54 58L42 82M73 58L61 82M92 58L84 72", 3.5),
  anemometer: ({ base, line, side: side2, top: top2, node, trace }) => base() + line("M60 67V14M60 37L28 21M60 37L94 28M60 37L48 60") + side2("M13 14Q13 38 38 27L35 11Z") + side2("M82 15Q78 38 104 31L105 14Z") + top2("M32 52Q29 74 55 70L56 52Z") + node(60, 37) + trace("M18 18H30M88 20H99M38 57H50", 2.5),
  air: ({ side: side2, top: top2, line, board, trace, lamp }) => side2("M20 24L33 13H97V70L84 83H20Z") + top2("M20 24H84V83H20Z") + line("M84 24L97 13") + board("M26 31H78V63H26Z") + trace("M31 43H56Q65 43 62 37Q59 33 55 38M31 49H67Q75 49 71 55Q68 59 64 54M31 55H49", 2.5) + lamp(36, 72, 3) + lamp(52, 72, 3) + lamp(68, 72, 3),
  leak: ({ side: side2, top: top2, line, trace, box }) => side2("M9 16H55V40H9ZM65 16H111V40H65Z") + top2("M44 9H55V47H44ZM65 9H76V47H65Z") + line("M55 25H65M55 32H65") + side2("M60 39C57 48 48 54 48 61A12 12 0 0 0 72 61Q72 55 60 39Z") + trace("M54 60Q54 66 61 66M27 57Q16 68 27 79M93 57Q104 68 93 79M36 62Q30 68 36 74M84 62Q90 68 84 74", 2.5) + box(38, 79, 44, 8, "top", 2),
  thermostat: ({ disc, line, trace, lamp }) => disc(60, 48, 39, "side") + disc(60, 48, 31, "board") + line("M35 48H40M80 48H85M60 23V28M43 31L47 35M77 31L73 35") + trace("M45 44Q51 38 57 44L45 56H57M64 44L69 40V56M65 56H73M50 66H70", 2.5) + lamp(76, 40),
  // Research
  microscope: ({ side: side2, top: top2, board, node, trace }) => side2("M21 82L29 72H91L99 82V87H21Z") + top2("M63 28Q111 44 74 77H56Q97 55 57 39Z") + side2("M29 43L53 11L71 24L47 56Z") + board("M51 13L58 5L74 17L68 25ZM29 43L43 53L37 60L23 50Z") + node(68, 39, 9) + trace("M18 64H61M41 39L52 24", 2.5),
  flask: ({ side: side2, board, line, lamp }) => side2("M45 11H75V18H69V37Q95 45 91 69Q89 86 60 86T29 69Q25 45 51 37V18H45Z") + board("M36 56Q48 48 60 55T84 56Q89 79 60 79T36 56Z") + line("M51 18H69M61 26H69M61 33H69") + lamp(49, 63, 4) + lamp(68, 69) + lamp(63, 48),
  spectrometer: ({ side: side2, board, top: top2, trace, line }) => side2("M14 19H106V77H14Z") + board("M21 26H99V70H21Z") + top2("M39 62L55 32L71 62Z") + trace("M7 48H50L60 45L93 30M50 48H93M50 48L60 51L93 66", 2.5) + line("M94 31V65"),
  sample: ({ side: side2, box, detail, board, trace }) => side2("M38 22H82V74Q82 87 60 87T38 74Z") + box(34, 10, 52, 15, "top", 2) + detail("M41 13V22M50 13V22M59 13V22M68 13V22M77 13V22") + board("M44 49Q52 42 60 49T76 49V73Q60 85 44 73Z") + trace("M49 34H59M49 42H55M49 57H59M49 65H55", 2),
  waveform: ({ box, detail, trace, node }) => box(10, 19, 100, 58, "side", 6) + box(17, 26, 63, 44, "board", 3) + detail("M19 48H78M49 28V68M33 28V68M65 28V68M19 37H78M19 59H78") + trace("M21 48H30L36 34L43 62L50 34L57 62L64 48H76", 2.5) + node(95, 36) + node(95, 59),
  magnet: ({ side: side2, top: top2, trace, detail }) => side2("M24 16H45V53A15 15 0 0 0 75 53V16H96V53A36 36 0 0 1 24 53Z") + top2("M24 16H45V33H24ZM75 16H96V33H75Z") + trace("M31 25H38M82 25H89M85 21V29M54 12V24M66 12V24", 2.5) + detail("M31 47Q30 72 52 80"),
  lens: ({ oval, detail, trace, lamp }) => oval(60, 48, 19, 39, "side") + detail("M60 12V84M13 48H106") + trace("M12 23H46L99 48L46 73H12M12 48H99", 2.5) + lamp(99, 48, 5),
  prism: ({ side: side2, top: top2, board, detail, line, trace, lamp }) => side2("M47 19L65 9L75 15V75L57 86L47 79Z") + top2("M47 19L57 25L75 15L65 9Z") + board("M57 25L75 15V75L57 86Z") + detail("M62 28L70 23M62 36L70 31M62 64L70 59M62 72L70 67") + line("M8 31H45M8 65H45") + trace("M8 48H107L96 37M107 48L96 59", 3) + lamp(37, 31) + lamp(37, 65),
  experiment: ({ side: side2, line, trace, detail }) => side2("M21 16H47V24H42V65Q42 80 34 80T26 65V24H21ZM73 16H99V24H94V65Q94 80 86 80T78 65V24H73Z") + line("M16 83H104M26 24H42M78 24H94") + trace("M34 48V68M86 35V68", 7) + detail("M54 36H66M54 46H66M54 56H66"),
  calibration: ({ base, disc, trace, lamp }) => base() + disc(60, 37, 29, "side") + disc(60, 37, 21, "board") + disc(60, 37, 10, "top") + trace("M24 37H45M75 37H96M60 5V21M60 53V70", 2.5) + lamp(60, 37, 4)
};

// ../renderer/dist/controls.js
var controls = {
  // Automation
  plc: ({ side: side2, top: top2, line, board, detail, trace, lamp }) => side2("M14 25L31 15H106V68L90 79H14Z") + top2("M14 25L31 15H106L90 25Z") + line("M90 25V79") + board("M21 31H45V72H21ZM51 31H63V72H51ZM69 31H81V72H69Z") + detail("M96 38L101 35M96 45L101 42M96 52L101 49M96 59L101 56") + trace("M27 39H39M27 48H34M57 37V42M75 37V42M57 50V55M75 50V55M57 63V66M75 63V66", 2.5) + lamp(31, 63),
  hmi: ({ side: side2, top: top2, line, board, detail, trace, lamp, node }) => side2("M14 20L25 13H106V68L95 78H14Z") + top2("M14 20H95V78H14Z") + line("M95 20L106 13") + board("M20 26H89V58H20Z") + detail("M44 26V58M51 34H82M51 41H72") + trace("M32 51V34M26 41L32 34L38 41M51 50H67", 2.5) + lamp(27, 68) + lamp(40, 68) + lamp(53, 68) + node(79, 68, 6),
  actuator: ({ side: side2, oval, board, top: top2, trace, line }) => side2("M15 25H72V71H15Z") + oval(15, 48, 7, 23) + oval(72, 48, 10, 23) + board("M26 34H57V62H26Z") + top2("M69 42H108V54H69Z") + oval(108, 48, 4, 6) + trace("M33 48H50L44 42M50 48L44 54") + line("M25 71V80M61 71V80"),
  robot: ({ side: side2, top: top2, board, line, node, trace }) => side2("M22 72H69L80 85H13Z") + top2("M27 72L43 32L57 38L48 72Z") + side2("M40 29L76 9L86 24L52 44Z") + board("M74 18L86 12L103 43L91 49Z") + line("M97 46V54L84 62V74M97 54L109 62V74") + node(48, 36, 11) + node(80, 17, 10) + node(38, 68, 9) + trace("M28 79H55M88 74V66M105 74V66", 2.5),
  encoder: ({ side: side2, oval, line, trace }) => side2("M36 19H77A28 29 0 0 1 77 77H36Z") + oval(36, 48, 23, 29) + oval(36, 48, 17, 22, "board") + oval(36, 48, 7, 10) + line("M36 28V34M36 62V68M20 48H26M46 48H52M25 34L29 39M43 57L47 62M25 62L29 57M43 39L47 34") + trace("M64 47H71V37H79V57H87V47H96", 2.5),
  joystick: ({ base, side: side2, oval, top: top2, disc, trace, lamp }) => base() + side2("M37 64Q37 44 60 44T83 64Q60 78 37 64Z") + oval(60, 51, 18, 7) + top2("M53 51L63 24L75 28L65 54Z") + disc(71, 21, 14, "side") + trace("M66 17L74 14M44 62Q60 70 76 62") + lamp(32, 64),
  scanner: ({ side: side2, board, top: top2, detail, trace }) => side2("M25 23L72 10L92 28L45 44Z") + board("M25 23L45 44V58L25 39Z") + top2("M45 44L92 28V41L69 50L61 83L43 87L51 56L45 58Z") + detail("M54 78L61 56M47 29L67 23M52 34L72 28") + trace("M11 46L32 67M13 57L21 65M16 66L19 69M66 62L74 58", 2.5),
  hopper: ({ line, side: side2, top: top2, board, detail, trace }) => line("M25 21V84M95 21V84M18 84H32M88 84H102M25 67H95") + side2("M19 17H101V36L70 61V75H50V61L19 36Z") + top2("M19 17L35 9H85L101 17Z") + board("M26 23H94V33H26Z") + detail("M37 40L55 56M83 40L65 56") + trace("M31 28H65M60 62V70"),
  crane: ({ side: side2, top: top2, board, line, trace, detail }) => side2("M21 25H34V83H21ZM86 25H99V83H86Z") + top2("M11 12H109V28H11Z") + board("M44 9H76V33H44Z") + line("M53 33V52L60 59L67 52V33M14 83H40M80 83H106") + trace("M60 59V65Q41 75 58 83Q70 85 70 74M53 20H67") + detail("M23 38L32 47L23 56L32 65M88 38L97 47L88 56L97 65"),
  drive: ({ side: side2, top: top2, line, board, trace, node, detail }) => side2("M30 19L47 9H92V75L75 86H30Z") + top2("M30 19H75V86H30Z") + line("M75 19L92 9") + board("M36 26H69V48H36ZM36 68H69V79H36Z") + trace("M41 37Q47 23 52 37T64 37M42 73H63", 2.5) + node(52, 58, 7) + detail("M81 32L87 28M81 39L87 35M81 46L87 42M81 53L87 49"),
  // Energy
  wind: ({ side: side2, top: top2, node, trace }) => side2("M55 40H65L70 84H50Z") + top2("M60 39L47 16L48 6L63 28L64 39ZM60 39L90 31L103 36L75 44L60 43ZM60 39L38 65L26 68L46 42Z") + node(60, 39, 9) + trace("M34 85H86M60 56V75", 2),
  generator: ({ side: side2, oval, board, top: top2, trace, detail }) => side2("M23 28H84V75H23Z") + oval(84, 51, 18, 23) + oval(84, 51, 11, 15, "board") + board("M17 33H61V68H17Z") + top2("M22 16H57V28H22ZM14 75H105V83H14Z") + trace("M23 50Q31 32 39 50T55 50M84 43V58") + detail("M30 21H47M65 34V67"),
  grid: ({ side: side2, line, trace }) => side2("M57 7H63L81 86H72L60 32L48 86H39Z") + line("M24 26L56 16H64L96 26ZM15 48L51 38H69L105 48ZM47 56L73 76H47L73 56ZM31 86H89") + trace("M31 28V36M89 28V36M22 50V60M98 50V60"),
  ups: ({ side: side2, top: top2, line, board, detail, trace, node }) => side2("M29 19L44 10H91V76L76 86H29Z") + top2("M29 19H76V86H29Z") + line("M76 19L91 10") + board("M36 26H69V48H36Z") + detail("M38 72H67M38 78H67M81 42L86 39M81 49L86 46M81 56L86 53") + trace("M43 32V42M50 32V42M57 32V42", 4) + node(52, 60, 7),
  charger: ({ side: side2, top: top2, board, line, trace }) => side2("M24 11H71V79H24Z") + top2("M17 79H78V87H17Z") + board("M32 18H63V42H32Z") + line("M71 33Q90 31 89 53V67Q89 78 99 73Q104 71 104 61V36") + side2("M93 20H109V36H93Z") + trace("M97 20V10M105 20V10M49 49L39 60H55L45 72M40 25V35M48 25V35M56 25V35"),
  substation: ({ line, side: side2, board, trace }) => line("M17 18H103V84H17ZM17 32H103M30 33V50M60 33V50M90 33V50") + side2("M23 49H97V78H23Z") + board("M30 55H48V71H30ZM72 55H90V71H72Z") + trace("M24 12H36M54 12H66M84 12H96M30 8V24M60 8V24M90 8V24M62 54L54 64H65L58 72", 2.5),
  inverter: ({ side: side2, top: top2, line, board, trace, detail }) => side2("M18 24L33 13H102V66L87 79H18Z") + top2("M18 24H87V79H18Z") + line("M87 24L102 13") + board("M25 31H80V72H25Z") + line("M25 72L80 31") + trace("M32 38H56M32 44H44M53 61Q58 50 63 61T74 61", 2.5) + detail("M92 43L97 39M92 51L97 47"),
  hydro: ({ side: side2, top: top2, board, trace }) => side2("M18 20L87 10L102 74L28 85Z") + top2("M18 20L31 28L93 18L87 10Z") + board("M32 35L46 33L52 76L38 78ZM55 31L69 29L76 72L62 74ZM78 28L89 26L97 68L85 70Z") + trace("M12 56Q24 47 36 56M20 66Q30 60 39 66M43 83Q51 76 59 83T75 83T91 83T107 83", 2.5),
  fuel: ({ side: side2, top: top2, board, line, trace }) => side2("M21 15H70V77H21Z") + top2("M15 77H77V86H15Z") + board("M28 22H63V42H28Z") + line("M70 41C91 41 72 75 94 75Q102 75 102 65V30L87 15") + side2("M90 19L102 30V44L90 33Z") + trace("M36 32H55") + top2("M46 48C44 55 36 59 36 64A10 10 0 0 0 56 64Q56 60 46 48Z"),
  ground: ({ line, trace, node }) => line("M60 11V42M23 42H97M34 54H86M45 66H75M55 78H65") + trace("M60 11V42M23 42H97M34 54H86M45 66H75", 4) + node(60, 13, 7)
};

// ../renderer/dist/links.js
var links = {
  // Connectivity
  ethernet: ({ side: side2, top: top2, line, board, trace, lamp, detail }) => side2("M14 27L34 16H106V65L87 78H14Z") + top2("M14 27L34 16H106L87 27Z") + line("M87 27V78") + board("M23 36H78V61H64V70H37V61H23Z") + trace("M29 38V49M35 38V49M41 38V49M47 38V49M53 38V49M59 38V49M65 38V49M71 38V49", 2.5) + lamp(27, 68) + lamp(74, 68) + detail("M93 40L101 35M93 47L101 42M93 54L101 49"),
  fiber: ({ side: side2, oval, detail, trace, node }) => side2("M12 60L50 31L74 57L36 86Z") + oval(62, 44, 14, 18, "board") + detail("M21 62L46 43M27 68L46 53M32 75L51 62") + trace("M61 43Q60 18 83 11M61 43Q75 26 101 29M61 43Q82 42 100 54M61 43Q76 48 81 73", 2) + node(83, 11, 5) + node(101, 29, 5) + node(100, 54, 5) + node(81, 73, 5),
  modem: ({ side: side2, top: top2, board, detail, trace, lamp }) => side2("M12 41L39 26H108V55L82 70H12Z") + top2("M12 41L39 26H108L82 41Z") + board("M18 47H76V64H18Z") + detail("M41 31H82M34 36H75M88 51L102 43M88 58L102 50") + trace("M24 56Q30 44 36 56T48 56", 2) + lamp(59, 55) + lamp(69, 55),
  bridge: ({ box, line, trace, lamp }) => box(8, 21, 21, 54, "board", 3) + box(91, 21, 21, 54, "board", 3) + box(40, 33, 40, 30, "top", 4) + line("M18 32V65M102 32V65M18 48H40M80 48H102") + trace("M47 43H72L67 38M72 43L67 48M73 54H48L53 49M48 54L53 59", 2) + lamp(18, 32, 4) + lamp(18, 64, 4) + lamp(102, 32, 4) + lamp(102, 64, 4),
  repeater: ({ side: side2, board, trace, lamp }) => side2("M47 24H73V72H47Z") + board("M53 30H67V66H53Z") + trace("M12 48H28M36 36Q48 48 36 60M28 40Q36 48 28 56M60 38V58M54 48H66M81 40Q89 48 81 56M89 31Q106 48 89 65M97 22Q123 48 97 74", 3) + lamp(12, 48, 5),
  patch: ({ box, line, trace }) => box(10, 18, 100, 46, "side") + box(16, 24, 88, 34, "board") + line("M18 41H102M37 24V58M60 24V58M83 24V58") + trace("M23 32H31M45 32H53M68 32H76M91 32H99M28 49V66Q28 85 48 85T68 66V49M49 49V63Q49 73 60 73H85Q96 73 96 60V49", 2.5),
  socket: ({ box, line, lamp, trace, node }) => box(10, 8, 49, 34, "side") + box(61, 54, 49, 34, "side") + line("M10 18H59M61 64H110") + lamp(17, 13, 2) + lamp(24, 13, 2) + lamp(68, 59, 2) + lamp(75, 59, 2) + trace("M20 24L26 30L20 36M31 36H39M72 70L78 76L72 82M83 82H91", 2.5) + trace("M59 29H79Q93 29 93 38Q93 48 79 48H40Q27 48 27 61Q27 75 40 75H61") + node(59, 29, 6) + node(61, 75, 6),
  nat: ({ box, board, line, trace }) => box(31, 12, 58, 72, "side", 4) + board("M37 19H83V77H37Z") + line("M60 19V77M37 38H83M37 58H83") + trace("M44 28H53M44 48H53M44 68H53M68 28H76M68 48H76M68 68H76M9 48H27L20 41M27 48L20 55M93 48H111L104 41M111 48L104 55", 2.5),
  uplink: ({ base, board, trace, lamp }) => base() + board("M45 58L60 43L75 58L60 67Z") + trace("M60 58V16L49 27M60 16L71 27M41 33Q26 43 41 53M31 25Q6 43 31 61M79 33Q94 43 79 53M89 25Q114 43 89 61", 2.5) + lamp(60, 59, 4),
  downlink: ({ base, side: side2, oval, trace }) => base() + side2("M38 55Q60 89 82 55Z") + oval(60, 55, 22, 6, "board") + trace("M60 10V47L49 36M60 47L71 36M40 17Q26 29 40 41M30 10Q7 29 30 48M80 17Q94 29 80 41M90 10Q113 29 90 48", 2.5),
  // Electronics
  board: ({ side: side2, top: top2, line, board, trace, node, detail }) => side2("M15 28L37 13H105V68L83 83H15Z") + top2("M15 28L37 13H105L83 28Z") + line("M83 28V83") + board("M34 41H65V69H34Z") + trace("M23 38V52H34M65 48H74V34M65 61H76V76M44 41V33M55 69V77", 2) + node(49, 55, 8) + detail("M89 38L99 30M89 44L99 36M89 50L99 42"),
  resistor: ({ line, side: side2, board, trace }) => line("M7 48H26M94 48H113") + side2("M28 33Q35 28 42 35H78Q85 28 92 33Q102 48 92 63Q85 68 78 61H42Q35 68 28 63Q18 48 28 33Z") + board("M32 32V64L39 63V33ZM77 35V61L84 64V32Z") + trace("M52 36V60M64 36V60", 5),
  capacitor: ({ side: side2, oval, line, board, trace }) => side2("M31 23V62A29 10 0 0 0 89 62V23Z") + oval(60, 23, 29, 10) + line("M47 71V86M73 71V80M49 19L71 27M49 27L71 19") + board("M68 33L80 30V69L68 72Z") + trace("M72 44H76M72 54H76M72 64H76M43 48H57M50 41V55", 2.5),
  oscillator: ({ base, side: side2, top: top2, line, trace }) => base() + side2("M31 24Q31 10 45 10H75Q89 10 89 24V59H31Z") + top2("M26 55H94V63H26Z") + line("M44 63V74M76 63V74") + trace("M38 33Q45 11 53 33T68 33T82 33", 3),
  diode: ({ side: side2, oval, line, top: top2, trace }) => side2("M32 30H88V66H32Z") + oval(32, 48, 7, 18) + oval(88, 48, 7, 18) + line("M8 48H32M88 48H112") + top2("M71 31H78V65H71Z") + trace("M43 37L62 48L43 59ZM62 36V60M62 48H69", 2.5),
  led: ({ top: top2, side: side2, line, trace, detail }) => top2("M34 53V35A26 26 0 0 1 86 35V53Z") + side2("M28 53H92V64H28Z") + line("M48 64V87M72 64V79") + trace("M46 46V34H54L62 43H74M28 26L15 19M92 26L105 19M24 39H10M96 39H110", 2.5) + detail("M44 27Q49 17 61 17"),
  relay: ({ side: side2, top: top2, board, line, trace, lamp, detail }) => side2("M17 18L29 10H102V66L90 76H17Z") + top2("M17 18H90V76H17Z") + board("M23 24H84V70H23Z") + line("M90 18L102 10M29 76V86M46 76V86M63 76V86M80 76V86M30 37H38M68 37H77M30 58H38M69 58H77") + trace("M38 37L64 27M38 59Q42 47 46 59Q50 47 54 59Q58 47 62 59Q66 47 70 59", 2.5) + lamp(38, 37) + lamp(68, 37) + detail("M54 36V48"),
  fuse: ({ line, board, side: side2, oval, trace, detail }) => line("M7 48H15M105 48H113") + board("M28 36H92V60H28Z") + side2("M15 31H33V65H15ZM87 31H105V65H87Z") + oval(15, 48, 6, 17) + oval(105, 48, 6, 17) + trace("M34 48H46Q60 36 74 48H86", 2.5) + detail("M40 55H80M23 35V61M95 35V61"),
  usb: ({ side: side2, top: top2, board, trace, lamp }) => side2("M18 34L43 12L99 62L76 84Z") + top2("M18 34L43 12L62 29L37 51Z") + board("M28 32L34 26L41 32L35 38ZM39 22L44 18L51 24L46 28Z") + trace("M53 48L78 71M68 62L69 48L63 43M62 56H51", 2) + lamp(78, 71) + lamp(51, 56),
  accelerator: ({ side: side2, board, line, trace }) => side2("M26 14H94V82H26Z") + board("M34 22H86V74H34Z") + line("M36 8V14M48 8V14M60 8V14M72 8V14M84 8V14M36 82V88M48 82V88M60 82V88M72 82V88M84 82V88M18 25H26M18 40H26M18 55H26M18 70H26M94 25H102M94 40H102M94 55H102M94 70H102") + trace("M44 34L56 48L44 62M61 34L73 48L61 62", 4)
};

// ../renderer/dist/platform.js
var platform = {
  // Orchestration
  namespace: ({ side: side2, board, line, top: top2, trace }) => side2("M14 16H45L55 26H104V79H14Z") + board("M14 33H104V79H14Z") + line("M23 23H40") + top2("M29 44H45L53 52V63L45 71H29L21 63V52ZM72 44H88L96 52V63L88 71H72L64 63V52Z") + trace("M30 52H44V63H30ZM73 52H87V63H73Z", 2),
  controlplane: ({ line, board, trace, node, box }) => line("M60 47V56H22V67M60 56H98V67M60 56V67") + board("M37 9H83L92 18V40L83 49H37L28 40V18Z") + trace("M38 21H82M38 36H82", 2) + node(52, 21, 6) + node(68, 36, 6) + box(9, 67, 26, 18, "side") + box(47, 67, 26, 18, "side") + box(85, 67, 26, 18, "side") + trace("M16 76H28M54 76H66M92 76H104", 2),
  sidecar: ({ side: side2, board, top: top2, trace, box }) => side2("M32 12H88L108 32V64L88 84H32L12 64V32Z") + board("M35 19H85L101 35V61L85 77H35L19 61V35Z") + top2("M27 38L49 28L63 35L41 45Z") + side2("M27 38L41 45V65L27 58ZM41 45L63 35V55L41 65Z") + trace("M47 47V56M53 44V53M59 41V50", 2) + box(72, 42, 21, 21, "top") + trace("M64 52H79M82 48V56M87 48V56", 2.5),
  replicaset: ({ side: side2, top: top2, board, trace }) => side2("M55 8H91L106 23V52L91 67H55L40 52V23Z") + top2("M42 18H78L93 33V62L78 77H42L27 62V33Z") + board("M29 28H65L80 43V72L65 87H29L14 72V43Z") + top2("M25 53L54 40L69 47L40 60Z") + side2("M25 53L40 60V75L25 68ZM40 60L69 47V62L40 75Z") + trace("M47 61V68M54 58V65M61 55V62", 2),
  daemon: ({ side: side2, board, lamp, trace, disc }) => side2("M13 16H83V67H13Z") + board("M19 29H77V61H19Z") + lamp(23, 22, 2) + lamp(31, 22, 2) + trace("M29 37L38 45L29 53M44 53H54") + disc(83, 61, 24, "board") + trace("M68 59A15 15 0 0 1 95 52L86 52M95 52L96 43M98 63A15 15 0 0 1 71 70L80 70M71 70L70 79", 2.5),
  job: ({ side: side2, top: top2, board, detail, disc, trace }) => side2("M23 17H78L93 32V80H23Z") + top2("M78 17V32H93Z") + board("M33 29H55V43H33Z") + detail("M33 52H57M33 62H50M33 72H44") + disc(79, 62, 22, "side") + trace("M73 51L89 62L73 73Z"),
  autoscaler: ({ box, trace }) => box(12, 55, 25, 25, "side") + box(47, 55, 25, 25, "side") + box(82, 55, 25, 25, "top") + trace("M21 67H28M56 67H63M88 67H101M95 61V74") + trace("M15 42H35V32H55V22H75V12H104L96 5M104 12L96 19", 2.5),
  volume: ({ side: side2, oval, line, detail, board, trace }) => side2("M26 21V63A34 15 0 0 0 94 63V21Z") + oval(60, 21, 34, 12) + oval(60, 21, 22, 7, "board") + oval(60, 21, 7, 3, "top") + line("M26 44A34 13 0 0 0 94 44") + detail("M34 35V64M40 39V68") + board("M60 45H94L106 57V76L94 88H72L60 76Z") + trace("M74 56H92L88 64L95 72H71L78 64ZM83 72V81", 2.5),
  rollout: ({ line, box, detail, trace }) => line("M19 30V67M60 30V67M101 30V67") + box(7, 13, 25, 22, "side") + box(48, 13, 25, 22, "side") + box(88, 13, 25, 22, "side") + box(7, 60, 25, 22, "top") + box(48, 60, 25, 22, "top") + box(88, 60, 25, 22, "side") + detail("M13 24H26M54 24H67M94 24H107M94 71H107") + trace("M12 71L17 76L27 65M53 71L58 76L68 65M19 48H101L94 41M101 48L94 55", 2.5),
  operator: ({ disc, trace, top: top2, line }) => disc(60, 48, 26, "side") + trace("M21 39A40 40 0 0 1 92 25L79 24M92 25L94 12M99 57A40 40 0 0 1 28 71L41 72M28 71L26 84") + top2("M45 40L60 33L75 40V56L60 63L45 56Z") + line("M45 40L60 47L75 40M60 47V63"),
  // Patterns
  fanout: ({ trace, node, board, lamp }) => trace("M19 48H39Q52 48 59 34T78 20H102L93 11M102 20L93 29M39 48Q52 48 59 62T78 76H102L93 67M102 76L93 85", 3.5) + node(19, 48, 10) + board("M43 37L54 48L43 59L32 48Z") + lamp(43, 48, 4),
  fanin: ({ trace, node, board, lamp }) => trace("M19 20H39Q51 20 57 34T77 48H101L92 39M101 48L92 57M19 76H39Q51 76 57 62T77 48", 3.5) + node(19, 20, 9) + node(19, 76, 9) + board("M77 37L88 48L77 59L66 48Z") + lamp(77, 48, 4),
  saga: ({ line, box, trace }) => line("M20 32H100M20 32V62H100V32") + box(9, 20, 22, 24, "side") + box(49, 20, 22, 24, "side") + box(89, 20, 22, 24, "side") + trace("M100 50V68H21L28 60M21 68L28 76M15 31L20 36L26 27M55 31L60 36L66 27M95 27L105 37M105 27L95 37", 2.5),
  outbox: ({ side: side2, oval, line, board, top: top2, trace }) => side2("M18 24V65A30 13 0 0 0 78 65V24Z") + oval(48, 24, 30, 13) + line("M18 45A30 13 0 0 0 78 45") + board("M51 51H105V83H51Z") + top2("M51 51L78 69L105 51Z") + trace("M56 43H95V20L87 28M95 20L103 28"),
  inbox: ({ side: side2, board, top: top2, trace }) => side2("M28 31H92L105 58V80H15V58Z") + board("M37 39H83L92 58H28Z") + top2("M15 58H45L51 67H69L75 58H105V80H15Z") + trace("M60 10V50L48 38M60 50L72 38M51 74H69"),
  dedup: ({ box, trace, detail }) => box(13, 14, 29, 38, "side", 2) + box(19, 21, 29, 38, "top", 2) + box(25, 28, 29, 38, "board", 2) + trace("M32 40H47M32 48H41", 2.5) + box(82, 28, 29, 38, "board", 2) + trace("M89 40H104M89 48H98", 2.5) + trace("M60 47H76M69 40L76 47L69 54") + detail("M14 76H54M82 76H111"),
  partition: ({ box, line, trace, lamp }) => box(13, 39, 18, 18, "top", 3) + line("M31 48H62M45 48V23H62M45 48V73H62") + box(62, 13, 42, 20, "side", 2) + box(62, 38, 42, 20, "side", 2) + box(62, 63, 42, 20, "side", 2) + trace("M69 23H89M69 48H76M69 73H97", 4) + lamp(22, 48, 4),
  quorum: ({ line, disc, trace, detail }) => line("M27 27L60 16L93 27L81 73H39ZM27 27L81 73M93 27L39 73") + disc(27, 31, 15, "side") + disc(60, 19, 15, "side") + disc(93, 31, 15, "side") + disc(40, 73, 14, "board") + disc(80, 73, 14, "board") + trace("M20 31L25 36L34 25M53 19L58 24L67 13M86 31L91 36L100 25", 3.5) + detail("M34 73H46M74 73H86"),
  backoff: ({ line, detail, node, trace }) => line("M12 68H108M17 61V75M30 61V75M55 61V75M103 61V75") + detail("M17 53V68M30 44V68M55 34V68M103 21V68") + node(17, 52, 5) + node(30, 44, 5) + node(55, 34, 6) + node(103, 21, 7) + trace("M23 49L24 48M36 42L47 37M63 32L94 24", 3),
  mirror: ({ line, trace, node, box, lamp }) => line("M26 30H85M48 30V67H85") + trace("M75 22L83 30L75 38M75 59L83 67L75 75") + node(19, 30, 9) + box(86, 17, 24, 26, "top", 2) + box(86, 54, 24, 26, "side", 2) + trace("M93 25H103M93 33H99M93 62H103M93 70H99", 2.5) + lamp(48, 30, 4)
};

// ../renderer/dist/instruments.js
var instruments = {
  // Measurements
  counter: ({ box, detail, trace }) => box(12, 23, 96, 53, "side", 4) + box(19, 30, 55, 39, "board", 2) + detail("M46 31V68") + trace("M28 39H38V60H28ZM55 43L61 39V60M55 60H67M82 49H100M91 40V58"),
  histogram: ({ board, line, side: side2, detail, trace }) => board("M15 14H105V82H15Z") + line("M23 23V74H97") + side2("M28 74V63H39V48H50V26H61V37H72V54H83V67H94V74Z") + detail("M39 63V74M50 48V74M61 37V74M72 54V74M83 67V74") + trace("M28 63H39V48H50V26H61V37H72V54H83V67H94", 2.5),
  latency: ({ side: side2, disc, line, trace, node }) => side2("M56 9H70V19H56ZM82 24L89 17L96 24L89 31Z") + disc(63, 53, 34, "side") + disc(63, 53, 27, "board") + line("M63 31V36M84 53H79M63 75V70M42 53H47M50 40L46 36") + trace("M63 53L78 37M14 39H34M8 52H26M14 65H34") + node(63, 53, 5),
  throughput: ({ box, trace, disc, line, detail, lamp }) => box(11, 19, 13, 13, "top", 2) + box(11, 41, 13, 13, "top", 2) + box(11, 63, 13, 13, "top", 2) + trace("M31 25H55M48 18L55 25L48 32M31 47H43M31 69H43") + disc(77, 53, 28, "side") + box(70, 13, 14, 7, "top", 1) + line("M77 20V25M96 32L102 25") + detail("M57 53H60M77 73V70M97 53H94M77 33V36") + trace("M77 38V53L88 60") + lamp(77, 53, 4),
  percentile: ({ line, top: top2, detail, trace, node }) => line("M14 14V79H107") + top2("M21 72C40 71 38 19 58 19C69 19 72 43 80 55V72Z") + detail("M80 55Q88 71 104 72M20 55H73") + trace("M80 13V73", 3) + node(80, 55, 6),
  budget: ({ disc, trace, detail }) => disc(60, 48, 36, "side") + disc(60, 48, 25, "board") + trace("M60 17A31 31 0 1 0 91 48", 5) + detail("M66 17L65 22M76 21L73 26M86 31L81 34M91 41L86 42") + trace("M49 60L71 36", 3) + disc(51, 39, 4, "top") + disc(69, 57, 4, "top"),
  span: ({ line, box, trace, node, detail }) => line("M20 19V77M100 19V77") + box(20, 34, 80, 28, "side", 3) + trace("M31 48H89M39 40L31 48L39 56M81 40L89 48L81 56") + node(20, 19, 5) + node(100, 19, 5) + detail("M36 70V75M52 70V75M68 70V75M84 70V75"),
  exemplar: ({ line, box, trace, node }) => line("M14 16V77H64") + box(22, 53, 10, 18, "side", 1) + box(38, 38, 10, 33, "top", 1) + box(54, 48, 10, 23, "side", 1) + trace("M43 32V20H83V33M77 27L83 33L89 27", 2.5) + node(43, 32, 5) + box(72, 41, 35, 9, "top", 1) + line("M75 50V72H84M75 58H84") + trace("M84 58H95M84 72H104"),
  baggage: ({ side: side2, top: top2, line, board, lamp, trace }) => side2("M18 29H102V79H18Z") + top2("M44 29V15H76V29H69V21H51V29Z") + line("M28 29V79M92 29V79") + board("M38 46L49 39H81V68H49L38 60Z") + lamp(48, 53, 3) + trace("M57 49H73M57 57H67", 2.5),
  heatmap: ({ box, detail, top: top2, trace }) => box(18, 13, 84, 70, "board", 3) + detail("M25 20H95V76H25ZM25 34H95M25 48H95M25 62H95M39 20V76M53 20V76M67 20V76M81 20V76") + top2("M25 48H39V62H25ZM39 34H53V48H39ZM53 20H67V34H53ZM67 48H81V62H67ZM81 34H95V48H81ZM53 62H67V76H53Z") + trace("M30 70H34M44 56H48M58 42H62M72 28H76", 8),
  // Diagnostics
  probe: ({ box, board, trace, lamp, line, node, side: side2 }) => box(12, 18, 54, 57, "side", 4) + board("M18 25H60V56H18Z") + trace("M23 43H31L36 31L42 50L48 39H55", 2.5) + lamp(25, 66) + lamp(36, 66) + line("M51 67C51 91 85 91 85 68V60M85 28V12H105") + node(105, 12, 5) + side2("M77 62V37L81 26H89L93 37V62Z") + trace("M73 38H97M85 46V54"),
  correlation: ({ side: side2, detail, trace, node }) => side2("M12 19H61V36H12ZM59 60H108V77H59Z") + detail("M18 27H34M85 69H101") + trace("M47 27H76Q94 27 94 43V58M73 69H44Q26 69 26 53V38", 2.5) + node(47, 27, 6) + node(73, 69, 6) + trace("M50 52L69 43M47 43L42 46A7 7 0 0 0 49 58L54 56M65 39L70 37A7 7 0 0 1 77 49L72 52", 3),
  redaction: ({ side: side2, top: top2, detail, board, trace }) => side2("M30 9H76L91 24V86H30Z") + top2("M76 9V24H91Z") + detail("M39 21H61M39 28H55M39 49H80M39 72H62M39 78H52") + board("M24 34H84V44H24ZM36 55H97V65H36Z") + trace("M32 39H57M64 60H89", 2),
  scraper: ({ box, line, lamp, trace, side: side2 }) => box(12, 17, 61, 54, "side", 4) + line("M12 30H73") + lamp(19, 23, 2) + lamp(26, 23, 2) + trace("M21 52H30L35 39L42 61L48 46H57", 2.5) + trace("M82 46H95V69M87 61L95 69L103 61") + side2("M72 73V81H110V73"),
  detector: ({ side: side2, top: top2, line, trace, disc, lamp }) => side2("M27 21L55 9L83 21V53L55 66L27 53Z") + top2("M27 21L55 9L83 21L55 34Z") + line("M55 34V66") + trace("M35 33V46L46 51") + side2("M89 65L96 58L111 73L104 80Z") + disc(80, 50, 18, "board") + trace("M71 50H89M80 41V59", 2.5) + lamp(80, 50, 4),
  connector: ({ side: side2, top: top2, trace, detail }) => side2("M12 35H29V23H49V73H29V61H12ZM108 35H91V23H71V73H91V61H108Z") + top2("M39 19H49V77H39ZM71 19H81V77H71Z") + trace("M49 34H64M49 48H64M49 62H64") + detail("M86 35V61M33 35V61"),
  tailsample: ({ box, line, trace, disc }) => box(13, 16, 72, 13, "top", 2) + line("M18 29V72H31M18 42H31M18 57H31") + box(31, 36, 33, 11, "side", 2) + box(31, 51, 24, 11, "side", 2) + box(31, 66, 29, 11, "side", 2) + trace("M20 22H78", 3) + disc(88, 61, 21, "board") + trace("M77 61L85 69L100 52", 4),
  annotation: ({ board, trace, line, node, detail }) => board("M17 12H78V46H53L40 58V46H17Z") + trace("M26 23H68M26 34H51") + line("M12 74H108M51 58V67") + node(51, 74, 7) + detail("M20 69V79M34 69V79M68 69V79M84 69V79M100 69V79"),
  breakpoint: ({ panel, detail, trace, lamp }) => panel(detail("M42 27V65M49 33H70M49 40H62M49 53H75M49 60H66") + trace("M49 46H76") + lamp(35, 46, 5)),
  audit: ({ box, disc, line, trace, lamp }) => box(16, 15, 69, 67, "side", 3) + box(35, 9, 31, 12, "top", 2) + disc(37, 39, 8, "top") + line("M24 59Q37 43 50 59V62H24Z") + trace("M54 34H75M54 43H67M26 71H57") + disc(87, 62, 21, "board") + trace("M87 49V62L98 67") + lamp(87, 62, 3)
};

// ../renderer/dist/workloads.js
var workloads = {
  // AI
  model: ({ side: side2, board, detail, trace, lamp }) => side2("M26 23L61 8L94 23V72L61 88L26 72Z") + board("M34 28L61 16L86 28V67L61 79L34 67Z") + detail("M42 35L60 25L78 48L60 70L42 57L60 48L42 35L60 70M42 57L60 25") + trace("M42 35L60 48L78 48M42 57L60 48", 2) + lamp(42, 35, 4) + lamp(42, 57, 4) + lamp(60, 25, 4) + lamp(60, 48, 5) + lamp(60, 70, 4) + lamp(78, 48, 4),
  agent: ({ base, line, node, box, trace, detail }) => base() + line("M60 28V12M23 36H17V54H23M97 36H103V54H97") + node(60, 12, 6) + box(23, 22, 74, 46, "top", 12) + box(30, 30, 60, 25, "board", 9) + trace("M44 39V46M76 39V46", 5) + detail("M52 61H68"),
  inference: ({ side: side2, detail, lamp, trace }) => side2("M32 23L60 9L88 23V65L60 80L32 65Z") + detail("M46 31L59 39L46 55L59 55L46 31M59 39L72 47L59 55") + lamp(46, 31, 4) + lamp(46, 55, 4) + lamp(59, 39, 4) + lamp(59, 55, 4) + lamp(72, 47, 5) + trace("M7 45H37L28 36M37 45L28 54M82 45H111L102 36M111 45L102 54"),
  embedding: ({ board, detail, trace, line }) => board("M11 17H44V60H11Z") + detail("M18 25H37M18 33H32M18 41H37M18 49H28") + trace("M33 67H61L52 58M61 67L52 76") + line("M77 13H68V83H77M98 13H107V83H98M87 18V78") + trace("M87 25H100M87 40H78M87 55H97M87 70H74", 5),
  dataset: ({ side: side2, top: top2, line, board, trace }) => side2("M22 25L40 16H100V69L82 81H22Z") + top2("M22 25H82V81H22Z") + line("M82 25L100 16M87 31L95 27M87 38L95 34M87 45L95 41") + board("M29 32H49V50H29ZM55 32H75V50H55ZM29 56H49V74H29ZM55 56H75V74H55Z") + trace("M33 44L39 37L45 44M60 38H70M60 44H66M34 62H43M34 68H40M59 68L64 63L71 69", 2),
  training: ({ side: side2, line, lamp, trace }) => side2("M36 32L60 20L84 32V62L60 75L36 62Z") + line("M47 36L60 44L47 58M47 36L60 55L47 58M60 44L73 50L60 55") + lamp(47, 36, 4) + lamp(47, 58, 4) + lamp(60, 44) + lamp(60, 55) + lamp(73, 50, 4) + trace("M17 44Q21 10 57 8Q87 7 100 31L85 27M100 31L102 15M103 52Q99 86 63 88Q33 89 20 65L35 69M20 65L18 81"),
  prompt: ({ side: side2, board, trace, line }) => side2("M19 15H101V66H70L56 80V66H19Z") + board("M26 22H94V59H26Z") + trace("M36 32L47 41L36 50M55 50H70") + line("M80 29V53M76 29H84M76 53H84"),
  context: ({ side: side2, detail, top: top2, trace, lamp }) => side2("M10 13H72V50H35L21 62V50H10Z") + detail("M18 23H63M18 31H39M18 39H32") + top2("M46 38H109V72H95V85L78 72H46Z") + trace("M63 47H56V63H63M92 47H99V63H92", 2.5) + lamp(70, 55, 2) + lamp(78, 55, 2) + lamp(86, 55, 2),
  tool: ({ side: side2, trace, top: top2, lamp }) => side2("M11 17H68V62H43L29 75V62H11Z") + trace("M29 29L19 39L29 49M49 29L59 39L49 49M42 26L36 52", 3) + top2("M72 55Q65 32 89 29L83 43L93 50L106 39Q108 62 85 64L64 85Q55 89 52 79Z") + lamp(61, 78, 3),
  chatbot: ({ side: side2, detail, top: top2, board, trace }) => side2("M12 14H83V60H45L29 75V60H12Z") + detail("M21 23H52M21 30H43") + top2("M39 36H108V76H93V88L75 76H39Z") + board("M47 44H100V68H47Z") + trace("M60 52V60M87 52V60", 4),
  // Reliability
  breaker: ({ side: side2, line, trace, node, detail }) => side2("M13 48H34V69H13ZM86 48H107V69H86Z") + line("M17 75H103M35 58H46M75 58H86") + trace("M36 50L76 20", 5) + node(36, 50) + node(84, 50) + detail("M47 23L42 14M55 19V9M63 19L68 12"),
  timeout: ({ side: side2, top: top2, board, trace }) => side2("M32 10H88V18H32ZM32 78H88V86H32Z") + top2("M38 18H82Q82 37 65 48Q82 59 82 78H38Q38 59 55 48Q38 37 38 18Z") + board("M45 29H75L60 45ZM44 73L60 61L76 73Z") + trace("M60 47V55M53 71H67", 2.5),
  limiter: ({ line, node, side: side2, trace }) => line("M9 25H45M9 48H45M9 71H45") + node(16, 25, 6) + node(16, 48, 6) + node(16, 71, 6) + node(33, 25, 6) + node(33, 48, 6) + side2("M45 13H60V22L76 38H45Z M45 83H60V74L76 58H45Z") + trace("M43 48H108L100 40M108 48L100 56") + node(83, 48, 6),
  failover: ({ line, detail, trace, node, box, lamp }) => line("M23 48L45 20H80") + detail("M80 20H97") + trace("M23 48L45 76H77L69 68M77 76L69 84") + node(23, 48, 11) + box(82, 9, 23, 23, "board") + box(82, 64, 23, 23, "top") + trace("M88 15L99 26M99 15L88 26", 2) + lamp(93, 75, 5),
  redundancy: ({ line, node, box, trace }) => line("M15 48L34 22H86L105 48L86 74H34Z") + node(15, 48, 8) + node(105, 48, 8) + box(39, 10, 42, 24, "side") + box(39, 62, 42, 24, "side") + trace("M48 22H60M48 74H60M68 22H72M68 74H72"),
  health: ({ side: side2, board, top: top2, trace }) => side2("M35 14H85V86H35Z") + board("M41 21H79V79H41Z") + top2("M48 11H54Q60 1 66 11H72V24H48Z") + trace("M46 46H53L57 34L63 55L68 46H74M51 67L57 72L69 61", 2.5),
  scale: ({ box, line, lamp, trace }) => box(14, 35, 26, 47, "side", 2) + box(47, 35, 26, 47, "side", 2) + box(80, 35, 26, 47, "top", 2) + line("M20 43H34M20 50H34M53 43H67M53 50H67M86 43H100M86 50H100") + lamp(27, 72) + lamp(60, 72) + lamp(93, 72) + trace("M32 18H88L80 10M88 18L80 26M32 18L40 10M32 18L40 26M11 18H21M99 18H109M104 13V23"),
  snapshot: ({ side: side2, top: top2, board, line, disc, node }) => side2("M35 14H100V68H35Z") + top2("M27 21H92V75H27Z") + board("M19 28H84V82H19Z") + line("M26 43V35H36M67 35H77V43M26 66V75H36M67 75H77V66") + disc(51, 55, 15, "side") + node(51, 55, 8),
  incident: ({ base, side: side2, top: top2, detail, trace, lamp }) => base() + side2("M29 65L34 34A26 26 0 0 1 86 34L91 65Z") + top2("M25 60H95V70H25Z") + detail("M43 37Q45 21 55 20M38 66H82") + trace("M60 23V39M25 29L15 24M95 29L105 24M22 44H11M98 44H109") + lamp(60, 49, 3),
  maintenance: ({ side: side2, top: top2, board, trace }) => side2("M69 42Q61 24 76 15L88 10L82 28L93 36L106 24Q110 47 83 55L44 86L31 74Z") + top2("M23 15L38 21L43 32L65 54L56 63L34 41L23 36L16 22Z") + board("M54 64L66 52L95 78L83 89Z") + trace("M67 65L82 79M40 74L49 66", 2.5)
};

// ../renderer/dist/infrastructure.js
var infrastructure = {
  // Network boundaries
  region: ({ side: side2, top: top2, detail, trace, node }) => side2("M12 30L39 16L80 30L108 15V67L81 82L39 68L12 83Z") + top2("M39 16L80 30L81 82L39 68Z") + detail("M19 38L32 32M19 45L32 39M87 71L101 64M87 63L101 56") + trace("M24 63L52 41L72 55L96 34", 2) + node(24, 63, 6) + node(52, 41, 6) + node(72, 55, 6) + node(96, 34, 6),
  zone: ({ side: side2, board, detail, trace }) => side2("M11 22H109V74H11Z") + board("M18 29H44V67H18ZM47 29H73V67H47ZM76 29H102V67H76Z") + detail("M24 39H38M24 48H38M24 57H38M82 39H96M82 48H96M82 57H96") + trace("M43 15H77V81H43ZM54 39H66M54 48H66M54 57H66", 2.5),
  datacenter: ({ side: side2, top: top2, board, detail, trace }) => side2("M12 35H45V80H12ZM73 23H107V80H73Z") + top2("M36 10H80V80H36Z") + board("M43 17H73V57H43ZM49 64H67V80H49Z") + detail("M19 43H30M19 51H30M19 59H30M19 67H30M87 32H100M87 40H100M87 48H100M87 56H100M87 64H100") + trace("M50 24H66M50 32H66M50 40H66M50 48H66"),
  subnet: ({ box, line, node, lamp }) => box(14, 29, 92, 55, "side", 8) + line("M60 13V46H30V64M60 46H90V64M60 46V64") + node(60, 14, 9) + box(21, 55, 18, 18, "top") + box(51, 55, 18, 18, "top") + box(81, 55, 18, 18, "top") + lamp(30, 64) + lamp(60, 64) + lamp(90, 64),
  ingress: ({ side: side2, detail, trace, node }) => side2("M48 11H104V85H48V69H88V27H48Z") + detail("M96 20V76") + trace("M12 48H74M60 34L74 48L60 62", 4) + node(17, 48, 6),
  egress: ({ side: side2, detail, trace, node }) => side2("M72 11H16V85H72V69H32V27H72Z") + detail("M24 20V76") + trace("M46 48H108M94 34L108 48L94 62", 4) + node(48, 48, 6),
  peering: ({ disc, detail, trace }) => disc(34, 48, 27, "side") + disc(86, 48, 27, "side") + detail("M22 34Q34 24 46 34M74 62Q86 72 98 62") + trace("M27 40H93L85 32M93 40L85 48M93 56H27L35 48M27 56L35 64", 2.5),
  tunnel: ({ side: side2, top: top2, board, line, trace, detail }) => side2("M14 74V51A32 32 0 0 1 46 19H75A32 32 0 0 1 107 51V74Z") + top2("M14 74V51A32 32 0 0 1 78 51V74Z") + board("M24 74V51A22 22 0 0 1 68 51V74Z") + line("M81 37H103M78 52H107M78 66H107") + trace("M34 74L49 50H61L56 74") + detail("M45 74L55 52"),
  endpoint: ({ line, disc, trace, lamp, box }) => line("M12 48H86M86 29V67") + disc(85, 48, 24, "side") + disc(85, 48, 14, "board") + trace("M17 48H85M53 39L62 48L53 57") + lamp(85, 48, 6) + box(8, 39, 18, 18, "top", 3),
  private: ({ side: side2, top: top2, box, lamp, trace }) => side2("M29 60C9 59 8 29 31 27C37 4 73 3 81 26C107 18 116 60 90 60Z") + top2("M43 58V49A17 17 0 0 1 77 49V58H70V49A10 10 0 0 0 50 49V58Z") + box(36, 54, 48, 32, "board") + lamp(60, 67, 5) + trace("M60 68V76"),
  // Transport
  drone: ({ side: side2, oval, trace, disc, box, node }) => side2("M24 23L60 39L96 23L101 30L76 48L101 66L96 73L60 57L24 73L19 66L44 48L19 30Z") + oval(23, 25, 17, 10) + oval(97, 25, 17, 10) + oval(23, 71, 17, 10) + oval(97, 71, 17, 10) + trace("M12 25H34M86 25H108M12 71H34M86 71H108", 2) + disc(23, 25, 4, "side") + disc(97, 25, 4, "side") + disc(23, 71, 4, "side") + disc(97, 71, 4, "side") + box(44, 29, 32, 38, "board", 8) + trace("M54 36H66") + node(60, 52, 10),
  aircraft: ({ side: side2, top: top2, detail, trace }) => side2("M32 42V32Q37 27 42 32V47ZM78 47V32Q83 27 88 32V42Z") + top2("M53 32Q53 6 60 6Q67 6 67 32L105 53V61L67 49L65 72L79 82V88L60 83L41 88V82L55 72L53 49L15 61V53Z") + detail("M24 55L53 40M96 55L67 40M60 43V76") + trace("M57 22Q60 18 63 22M60 28V33"),
  vessel: ({ side: side2, top: top2, board, line, detail, trace, lamp }) => side2("M9 52H111L94 76H31Z") + top2("M19 52V34H43V18H75V52Z") + board("M49 24H69V35H49ZM81 37H102V52H81Z") + line("M59 18V8H72M27 43H36") + detail("M86 41V49M92 41V49M97 41V49M28 66H79") + trace("M24 60H95M12 83Q20 77 28 83T44 83T60 83T76 83T92 83T108 83", 2.5) + lamp(89, 68),
  truck: ({ side: side2, top: top2, board, detail, trace, node }) => side2("M9 22H72V69H9Z") + top2("M72 36H94L109 55V69H72Z") + board("M78 42H91L100 54H78Z") + detail("M17 30V57M25 30V57M33 30V57M41 30V57M49 30V57M57 30V57M65 30V57") + trace("M79 62H86") + node(28, 69, 11) + node(57, 69, 11) + node(93, 69, 11),
  train: ({ box, line, trace, node }) => box(28, 8, 64, 64, "side", 12) + box(34, 22, 52, 25, "board") + line("M60 22V47M42 72L27 88M78 72L93 88M36 80H84M32 85H88") + trace("M48 15H72M54 60H66") + node(42, 59, 6) + node(78, 59, 6),
  car: ({ side: side2, board, top: top2, detail, trace }) => side2("M21 42L30 22H85L97 42L107 49V68H13V49Z") + board("M30 42L36 28H80L89 42Z") + top2("M19 68V77H33V68ZM87 68V77H101V68Z") + detail("M43 55H77M43 60H77M60 29V42") + trace("M23 54H33M87 54H97", 5),
  depot: ({ top: top2, side: side2, detail, board, trace }) => top2("M12 35L60 11L108 35V81H12Z") + side2("M19 40H55V81H19ZM65 40H101V81H65Z") + detail("M20 48H54M66 48H100M20 55H54M66 55H100") + board("M19 62H55V81H19ZM65 62H101V81H65Z") + trace("M31 72H43M77 72H89M49 29H71"),
  port: ({ side: side2, top: top2, line, box, trace }) => side2("M18 80L38 25H51L70 80H58L44 43L30 80Z") + top2("M12 22L103 10V23L12 34Z") + line("M16 81H76M87 26V50M96 26V50") + box(76, 48, 31, 24, "side", 1) + trace("M82 54V66M91 54V66M100 54V66M42 18L52 28", 2),
  beacon: ({ side: side2, top: top2, board, line, trace }) => side2("M32 82L46 33H74L88 82Z") + top2("M39 34V17L60 7L81 17V34Z") + board("M39 17H81V34H39Z") + line("M26 83H94M42 47L79 53M38 61L84 68") + trace("M28 20L11 14M28 29L11 35M92 20L109 14M92 29L109 35M60 22V29", 3),
  conveyor: ({ box, node, top: top2, line, trace }) => box(9, 49, 102, 26, "side", 13) + node(23, 62) + node(48, 62) + node(72, 62) + node(97, 62) + top2("M21 17H53V49H21ZM61 27H92V49H61Z") + line("M28 75V84M92 75V84") + trace("M37 18V29M76 28V37M65 15H89L82 9M89 15L82 21")
};

// ../renderer/dist/drawing.js
function pen(c) {
  const face = (d, fill) => `<path d="${d}" fill="${c[fill]}"/>`;
  const top2 = (d) => face(d, "top");
  const side2 = (d) => face(d, "side");
  const board = (d) => face(d, "board");
  const line = (d) => `<path d="${d}"/>`;
  const detail = (d) => `<path d="${d}" stroke="${c.shade}" stroke-width="1.3"/>`;
  const trace = (d, width = 3) => `<path d="${d}" stroke="${c.trace}" stroke-width="${width}"/>`;
  const oval = (x, y, rx, ry, fill = "top") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c[fill]}"/>`;
  const disc = (x, y, r, fill = "top") => oval(x, y, r, r, fill);
  const lamp = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.trace}" stroke="none"/>`;
  const box = (x, y, w, h, fill = "side", r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c[fill]}"/>`;
  const indicator = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.accent}" stroke="none"/>`;
  const node = (x, y, r = 8) => disc(x, y, r) + lamp(x, y, r * 0.4);
  const base = () => side2("M20 64V72L60 90L100 72V64Z") + top2("M20 64L60 46L100 64L60 82Z") + line("M60 82V90") + detail("M27 72L40 78M45 80L51 83") + trace("M70 82L78 78M84 76L90 73", 2);
  const panel = (screen) => top2("M20 20L30 14H100V70L90 76H20Z") + side2("M20 20H90V76H20Z") + line("M90 20L100 14") + box(26, 26, 58, 40, "board", 1) + detail("M28 71H44M49 71H54M93 30L97 27M93 36L97 33M93 42L97 39M93 48L97 45") + trace("M69 71H71M76 71H81", 2.5) + screen;
  return {
    top: top2,
    side: side2,
    board,
    line,
    detail,
    trace,
    oval,
    disc,
    lamp,
    box,
    node,
    base,
    panel,
    indicator
  };
}

// ../renderer/dist/network.js
var network = {
  // Space
  rover: ({ line, lamp, top: top2, board, node, side: side2, detail, trace, disc }) => line("M40 48V21H46V43M80 39V13") + lamp(80, 10) + top2("M29 13L41 7H60V21L48 27H29Z") + board("M29 13H48V27H29Z") + node(39, 20, 5) + side2("M13 44L69 31L106 44V58L52 72L13 58Z") + top2("M13 44L69 31L106 44L52 57Z") + board("M30 44L68 35L89 43L52 52Z") + detail("M42 41L63 49M55 38L76 46M41 48L78 39") + trace("M20 52L35 57M59 60L81 55", 2.5) + disc(25, 67, 11, "side") + disc(96, 63, 11, "side") + disc(73, 70, 11, "side") + disc(49, 76, 11, "side") + node(25, 67, 6) + node(96, 63, 6) + node(73, 70, 6) + node(49, 76, 6),
  observatory: ({ side: side2, top: top2, line, detail, trace, oval }) => side2("M23 45V72Q60 94 97 72V45Z") + oval(60, 45, 37, 11) + top2("M23 45A37 37 0 0 1 97 45Q60 67 23 45Z") + side2("M50 10Q73 17 70 55L85 52Q84 16 59 8Z") + line("M23 55Q60 77 97 55M48 81V66M71 81V66") + detail("M30 44Q31 22 49 15M28 62V71M33 65V74M38 67V76") + trace("M60 14Q76 25 77 46M55 73H63"),
  telescope: ({ top: top2, side: side2, board, line, trace, node, detail }) => line("M58 48L36 85H44L59 60L77 85H85L64 47M60 58V79") + board("M13 57L33 47L39 58L19 69Z") + side2("M25 42L66 22L82 51L40 72Z") + top2("M55 22L84 8L104 44L74 59Z") + board("M81 10Q74 16 85 34Q96 51 104 44Q110 36 100 20Q90 4 81 10Z") + trace("M86 16Q83 24 98 39M33 47L53 37") + detail("M34 38L49 67M49 31L59 50") + node(60, 54, 9),
  station: ({ side: side2, top: top2, board, box, detail, trace, node }) => side2("M13 42H107V54H13ZM54 15H66V81H54Z") + [16, 78].map((x) => box(x, 12, 26, 72, "board", 1) + trace(`M${x + 5} 17h16v20h-16ZM${x + 5} 59h16v20h-16Z`, 1.5) + detail(`M${x + 13} 17v20m0 22v20M${x} 27h26m-26 15h26m-26 12h26m-26 15h26`)).join("") + top2("M47 25L54 19H66L73 25V71L66 77H54L47 71Z") + board("M47 37H73V59H47Z") + node(60, 48),
  capsule: ({ top: top2, board, side: side2, line, detail, trace, oval }) => side2("M27 58L35 78Q60 91 85 78L93 58Z") + oval(60, 58, 33, 12) + top2("M27 56L48 16H72L93 56Q60 75 27 56Z") + oval(60, 16, 12, 5, "side") + board("M46 45L53 29H67L74 45L68 52H52Z") + detail("M48 23L34 54M72 23L86 54M47 69L49 78M73 69L71 78") + line("M60 30V50") + trace("M50 43L54 35M66 35L70 43M56 75H64"),
  lander: ({ top: top2, side: side2, board, line, detail, trace, node }) => line("M37 53L19 81M83 53L101 81M25 72L43 64M95 72L77 64M60 60V86M70 29V9H83") + side2("M11 83L15 78H23L27 83ZM93 83L97 78H105L109 83ZM52 89L56 84H64L68 89Z") + side2("M29 43L44 33H76L91 43V58L78 65H42L29 58Z") + top2("M36 41L45 22H72L84 41V49H36Z") + board("M43 40L49 28H68L76 40Z") + detail("M42 50V64M78 50V64M60 29V39") + trace("M49 57H70M71 13H82") + node(60, 44, 4),
  planet: ({ disc, trace, detail, line }) => disc(60, 48, 35, "side") + detail("M34 29Q53 45 89 31M27 39Q47 52 72 44M40 69Q61 80 82 66") + line("M26 48C-18 83 21 91 83 51C124 24 118 9 87 24") + trace("M26 55C-3 80 42 73 89 42Q111 26 93 29", 2.5) + disc(93, 68, 6) + trace("M19 11V23M13 17H25", 2),
  orbit: ({ detail, disc, trace, node }) => detail("M17 30C28 -3 117 43 103 69C86 99 5 61 17 30Z") + disc(60, 48, 28, "side") + detail("M37 33L53 38L51 48L62 54L59 69M77 27L69 38L82 44L87 41M33 53L41 66") + trace("M32 41C2 71 20 89 66 64C105 43 113 11 82 22", 2.5) + node(24, 68, 7) + node(95, 25, 7),
  // Networking
  router: ({ side: side2, oval, trace, detail }) => side2("M18 32V62A42 19 0 0 0 102 62V32Z") + oval(60, 32, 42, 19) + trace("M30 32H51L43 26M51 32L43 38M90 32H69L77 26M69 32L77 38M60 28V18L54 22M60 18L66 22M60 36V46L54 42M60 46L66 42", 2.5) + detail("M26 51V65M31 54V68M36 56V70M41 58V72") + trace("M68 66L79 64M86 61L91 59"),
  switch: ({ side: side2, top: top2, board, detail, trace }) => side2("M10 35L37 19H110V59L85 76H10Z") + top2("M10 35L37 19H110L85 35Z") + board("M10 35H85V76H10Z") + detail("M24 29L35 23H63M91 46L104 37M91 52L104 43M91 58L104 49") + [17, 33, 49, 65].map((x) => side2(`M${x} 42h12v10h-12Zm0 17h12v10h-12Z`) + trace(`M${x + 4} 45h4m-4 17h4`, 2)).join(""),
  wifi: ({ side: side2, top: top2, line, detail, trace, lamp }) => side2("M17 58L39 47H103V72L81 84H17Z") + top2("M17 58L39 47H103L81 58Z") + line("M81 58V84M26 53V26M95 50V26") + trace("M34 22Q60 -1 86 22M41 30Q60 13 79 30M49 38Q60 28 71 38M25 70H40") + lamp(60, 44, 4) + detail("M88 64L97 59M88 69L97 64") + lamp(60, 70) + lamp(70, 70),
  dns: ({ disc, detail, trace, line, node }) => disc(60, 34, 20, "side") + detail("M40 34H80M44 22H76M44 46H76") + trace("M60 14C45 21 45 47 60 54C75 47 75 21 60 14Z") + line("M60 54V74M23 74V64H97V74") + node(23, 74, 7) + node(60, 74, 7) + node(97, 74, 7),
  proxy: ({ box, side: side2, board, trace, lamp }) => box(8, 32, 23, 32, "side") + box(89, 32, 23, 32, "side") + side2("M48 14H72V82H48Z") + board("M53 20H67V76H53Z") + trace("M20 41H98L91 34M98 41L91 48M100 55H22L29 48M22 55L29 62", 2.5) + lamp(60, 29) + lamp(60, 67),
  cdn: ({ disc, detail, node, trace }) => disc(60, 49, 33, "side") + detail("M27 49H93M60 16Q28 49 60 82Q92 49 60 16M32 31Q60 46 88 31M32 67Q60 52 88 67") + trace("M20 62L60 14L100 62ZM20 62L60 47L100 62M60 47V14", 2) + node(20, 62, 10) + node(60, 14, 10) + node(100, 62, 10) + node(60, 47),
  gateway: ({ base, top: top2, side: side2, line, trace, node, indicator, detail }) => base() + side2("M30 66V21L44 11H85L91 17V59L77 69L66 64V35H52V60L40 68Z") + top2("M28 66V26L34 20H72L78 26V69H66V34H40V68Z") + line("M34 20L47 11M72 20L85 11M78 26L91 17M40 43L52 35") + detail("M32 57V62M36 57V62M70 57V62M74 57V62M82 34L88 30M82 39L88 35") + trace("M19 48H105L96 39M105 48L96 57", 4) + node(16, 48, 6) + indicator(39, 27) + trace("M48 27H65", 3)
};

// ../renderer/dist/hardware.js
var hardware = {
  // Compute
  rack: ({ side: side2, top: top2, board, box, detail, trace, lamp }) => side2("M29 16L45 7H91V78L75 88H29Z") + top2("M29 16L45 7H91L75 16Z") + board("M29 16H75V88H29Z") + box(35, 22, 34, 15) + box(35, 42, 34, 15) + box(35, 62, 34, 15) + detail("M81 28L86 25M81 34L86 31M81 40L86 37M81 46L86 43M81 52L86 49M81 58L86 55M81 64L86 61M81 70L86 67M41 82H64") + trace("M41 29H51M41 49H51M41 69H51") + lamp(62, 29) + lamp(62, 49) + lamp(62, 69),
  cluster: ({ side: side2, top: top2, line, trace }) => [
    [60, 7],
    [32, 41],
    [88, 41]
  ].map(([x, y]) => side2(`M${x} ${y}l22 10v24l-22 10-22-10V${y + 10}Z`) + top2(`M${x} ${y}l22 10-22 10-22-10Z`) + line(`M${x} ${y + 20}v24`) + trace(`M${x + 6} ${y + 26}l10 -5m-10 12l10 -5`, 2)).join(""),
  pod: ({ side: side2, board, top: top2, trace, detail }) => side2("M39 10H81L104 32V64L81 86H39L16 64V32Z") + board("M42 17H78L96 35V61L78 79H42L24 61V35Z") + top2("M33 40L68 25L87 34L52 49Z") + side2("M33 40L52 49V70L33 61Z") + board("M52 49L87 34V55L52 70Z") + trace("M59 51V61M66 48V58M73 45V55M80 42V52", 2.5) + detail("M42 46V65"),
  vm: ({ side: side2, board, line, detail, top: top2, trace }) => side2("M14 22L30 12H91V57L75 67H14Z") + board("M14 22H75V67H14Z") + line("M75 22L91 12") + detail("M22 30H43M22 37H36M22 58H29") + top2("M38 38L53 29H105V74L90 83H38Z") + board("M38 38H90V83H38Z") + line("M90 38L105 29") + trace("M49 53L64 46L79 53V68L64 75L49 68ZM49 53L64 60L79 53M64 60V75", 2.5),
  gpu: ({ side: side2, top: top2, board, disc, trace, lamp }) => side2("M14 18H27V76H18V25H14ZM28 26L40 19H107V59L96 67H28Z") + top2("M28 26L40 19H107L96 26Z") + board("M28 26H96V67H28Z") + top2("M36 67H58V75H36ZM63 67H88V75H63Z") + disc(46, 46, 14, "side") + disc(78, 46, 14, "side") + trace("M46 46Q37 44 42 37M46 46Q48 37 55 42M46 46Q55 48 50 55M46 46Q44 55 37 50M78 46Q69 44 74 37M78 46Q80 37 87 42M78 46Q87 48 82 55M78 46Q76 55 69 50", 2.5) + lamp(46, 46, 3) + lamp(78, 46, 3),
  memory: ({ side: side2, top: top2, trace, detail }) => side2("M11 34L100 13L110 52L69 62L67 56L60 58L62 64L20 74Z") + top2("M16 40L31 36L36 55L21 59ZM37 35L52 31L57 50L42 54ZM58 30L73 26L78 45L63 49ZM79 25L94 21L99 40L84 44Z") + trace("M24 66L55 59M73 54L103 47") + detail("M22 46L28 44M43 41L49 39M64 36L70 34M85 31L91 29"),
  edge: ({ base, side: side2, top: top2, board, detail, line, trace, lamp }) => base() + side2("M26 29L49 17H95V55L72 67H26Z") + top2("M26 29L49 17H95L72 29Z") + board("M26 29H72V67H26Z") + detail("M78 34V56M84 31V53M90 28V50M33 59H65") + line("M43 22V9M79 22V9") + trace("M34 43H48L43 38M48 43L43 48M63 51H52") + lamp(60, 39),
  // Clients
  browser: ({ box, trace, line, lamp, detail }) => box(17, 14, 86, 67, "top", 6) + box(22, 32, 76, 43, "board", 1) + lamp(27, 23, 2) + lamp(35, 23, 2) + lamp(43, 23, 2) + detail("M56 23H92M47 33V74M28 42H40M28 50H37M28 58H40") + line("M54 40H91V50H54Z") + trace("M56 58H84M56 66H72"),
  laptop: ({ board, side: side2, top: top2, detail, trace }) => side2("M21 15H99V64L110 78V83H10V78L21 64Z") + board("M26 20H94V59H26Z") + top2("M21 64H99L110 78H10Z") + detail("M28 68H92M24 72H96M51 78L53 75H67L69 78") + trace("M46 31L37 40L46 49M74 31L83 40L74 49M64 28L56 51"),
  phone: ({ box, trace, line, lamp, detail }) => box(37, 7, 46, 82, "top", 8) + box(41, 17, 38, 59, "board", 2) + line("M54 12H66") + lamp(60, 82, 2.5) + detail("M47 24H73V43H47ZM47 65H73M47 70H63") + trace("M48 51H69M48 58H59"),
  tablet: ({ box, line, trace, lamp, detail }) => box(13, 17, 94, 62, "top", 6) + box(20, 22, 74, 52, "board", 2) + lamp(100, 48, 2.5) + line("M47 22V74") + detail("M26 30H40M26 37H36M26 44H40M26 51H39M54 61H87M54 67H74") + trace("M54 51L63 41L71 46L86 31"),
  terminal: ({ side: side2, top: top2, board, trace, detail }) => side2("M18 18L31 11H102V66L89 75H18Z") + top2("M18 18H89V75H18Z") + board("M24 24H83V62H24Z") + detail("M89 18L102 11M94 30L98 27M94 36L98 33M94 42L98 39M27 69H43") + trace("M34 33L44 43L34 53M51 53H67M73 69H79"),
  user: ({ top: top2, side: side2, disc, line, trace, detail }) => side2("M26 75V65Q26 48 60 48Q94 48 94 65V75Q60 93 26 75Z") + top2("M45 50L60 64L75 50") + disc(60, 30, 19) + line("M39 67V80M81 67V80") + trace("M60 65V74M68 68H75") + detail("M47 29Q49 18 58 17"),
  team: ({ disc, side: side2, top: top2, trace, detail }) => [32, 88].map((x) => side2(`M${x - 21} 65v-9q0 -13 21 -13t21 13v9Z`) + disc(x, 30, 13, "side")).join("") + top2("M31 77V68Q31 54 60 54T89 68V77Q60 91 31 77Z") + disc(60, 37, 17) + trace("M48 58L60 68L72 58M60 68V76") + detail("M40 69V79M80 69V79"),
  kiosk: ({ top: top2, side: side2, board, trace, detail }) => side2("M37 9H83L92 15V82L82 88H37Z") + top2("M37 9H82V88H37Z") + board("M43 16H76V45H43ZM42 53H77V61H42Z") + detail("M82 34L92 27M82 57L92 50M43 70H76V82H43Z") + trace("M50 30H69M60 22L69 30L60 38M49 57H70", 2.5),
  watch: ({ top: top2, box, trace, detail, line }) => top2("M44 6H76L80 25V72L76 90H44L40 72V25Z") + box(32, 21, 56, 54, "side", 10) + box(38, 27, 44, 42, "board", 7) + line("M88 37H93V49H88") + trace("M60 35V48L71 54") + detail("M50 13H70M50 82H70M60 62V64M43 48H46M74 48H77")
};

// ../renderer/dist/data.js
var data = {
  // Storage
  disk: ({ box, disc, lamp, top: top2, detail, trace }) => box(28, 8, 64, 80, "side", 5) + box(33, 13, 54, 70, "board") + disc(60, 41, 22) + disc(60, 41, 8, "side") + lamp(60, 41) + top2("M74 70L56 52L80 62V71Z") + detail("M42 43Q41 29 55 24M35 17H40M80 17H85") + trace("M39 76H54M61 76H66"),
  tape: ({ box, disc, node, trace, side: side2, detail }) => box(13, 20, 94, 56, "top", 5) + box(18, 26, 84, 34, "board") + disc(39, 43, 14) + disc(81, 43, 14) + node(39, 43, 7) + node(81, 43, 7) + trace("M39 57H81M39 29H81", 2) + side2("M30 76L36 65H84L90 76Z") + detail("M44 70H76"),
  folder: ({ side: side2, top: top2, board, trace, detail }) => side2("M14 76V17H47L57 26H97V76Z") + top2("M21 25H45L53 33H91V67H21Z") + board("M14 77L25 39H108L97 77Z") + side2("M14 77L17 83H99L108 39L97 77Z") + trace("M33 49H56M31 57H46") + detail("M76 70H91L96 52"),
  file: ({ side: side2, top: top2, board, trace, detail }) => side2("M33 8H72L89 25V88H33Z") + top2("M72 8V25H89Z") + board("M26 14H65L82 31V82H26Z") + top2("M65 14V31H82Z") + trace("M37 41H70M37 50H70M37 59H56") + detail("M37 70H62"),
  backup: ({ side: side2, oval, line, detail, trace }) => side2("M32 30V65A28 11 0 0 0 88 65V30Z") + oval(60, 30, 28, 11) + line("M32 47A28 11 0 0 0 88 47") + detail("M39 42V64M45 44V68") + trace("M17 49Q17 12 56 8Q76 6 91 18H76M91 18V6M103 47Q102 82 64 88Q44 90 29 78H44M29 78V90M65 67L77 64"),
  warehouse: ({ side: side2, top: top2, board, detail, box, trace }) => side2("M15 33L60 10L105 33V80H15Z") + top2("M10 33L60 7L110 33L106 39L60 16L14 39Z") + board("M28 42H92V80H28Z") + detail("M28 48H92M28 54H92M21 45V75M99 45V75") + box(35, 61, 19, 19, "top", 0) + box(58, 61, 24, 19, "side", 0) + trace("M45 62V69M70 62V69M53 32H67"),
  // Data
  table: ({ box, top: top2, line, trace, detail }) => box(19, 15, 82, 66, "side") + top2("M19 15H101V32H19Z") + line("M19 48H101M19 64H101M40 15V81M71 15V81") + trace("M26 24H33M48 24H63M78 24H93") + detail("M48 40H62M48 56H57M78 72H93M26 72H33"),
  graph: ({ line, trace, node }) => line("M25 27L55 50L83 15L99 58L70 79L55 50L21 72L25 27L83 15") + trace("M25 27L55 50L99 58L70 79") + node(25, 27, 10) + node(83, 15, 9) + node(55, 50, 13) + node(99, 58) + node(70, 79) + node(21, 72, 7),
  document: ({ side: side2, top: top2, board, trace, lamp }) => side2("M41 8H88V76H41Z") + top2("M33 14H80V82H33Z") + board("M25 20H72V88H25Z") + trace("M42 34Q36 34 36 40V48L31 53L36 58V67Q36 73 42 73M55 34Q61 34 61 40V48L66 53L61 58V67Q61 73 55 73", 2.5) + lamp(48, 53),
  vector: ({ line, detail, trace, node, lamp }) => line("M20 15V75H103M20 75L93 21") + detail("M20 56H98M20 36H98M42 17V75M63 17V75M84 17V75") + trace("M20 75L49 16L38 23M49 16L50 29M20 75L96 50L83 46M96 50L88 60") + node(20, 75, 5) + lamp(67, 20) + lamp(73, 47) + lamp(48, 55) + lamp(93, 32),
  timeseries: ({ side: side2, oval, line, detail, disc, trace, lamp }) => side2("M23 22V68A29 12 0 0 0 81 68V22Z") + oval(52, 22, 29, 12) + line("M23 39A29 12 0 0 0 81 39M23 56A29 12 0 0 0 81 56") + detail("M30 33V67M35 36V69") + disc(77, 62, 25, "board") + disc(77, 62, 20, "side") + trace("M77 49V62L88 69") + lamp(77, 62),
  lake: ({ side: side2, oval, trace, board }) => side2("M15 34V67Q60 96 105 67V34Z") + oval(60, 34, 45, 15) + trace("M18 50Q28 43 39 50T60 50T81 50T102 50M18 62Q28 55 39 62T60 62T81 62T102 62", 2.5) + board("M38 12H53V32H38ZM64 19H82V39H64Z") + trace("M42 20H49M69 27H77M69 32H74", 2),
  stream: ({ trace, line, node }) => trace("M13 24H57Q65 24 70 32L81 48H107M98 39L107 48L98 57", 3) + line("M13 48H44Q52 48 58 56L69 72H100M91 63L100 72L91 81") + node(19, 24, 6) + node(41, 24, 6) + node(27, 48, 6) + node(67, 69, 6),
  index: ({ side: side2, top: top2, detail, trace, disc }) => side2("M21 14H69V81H21Z") + top2("M69 14H79V28H69ZM69 31H79V45H69ZM69 48H79V62H69Z") + detail("M28 15V81M36 55H56M36 63H49") + trace("M36 26H61M36 35H52") + side2("M81 67L87 61L106 80L100 86Z") + disc(73, 53, 19, "board") + disc(73, 53, 14, "side") + trace("M65 52Q66 46 72 45", 2),
  shard: ({ side: side2, top: top2, detail, trace }) => side2("M18 32V65Q27 77 53 80V43ZM64 43V80Q91 77 102 65V32Z") + top2("M18 32Q24 19 54 17V43Q26 42 18 32ZM64 43V17Q95 18 102 32Q96 41 64 43Z") + detail("M26 43V65M33 46V69M94 43V65") + trace("M39 54L46 55M39 64L46 65M71 55L86 52M71 65L86 62"),
  replica: ({ side: side2, oval, line, trace }) => side2("M46 23V55A27 11 0 0 0 100 55V23Z") + oval(73, 23, 27, 11) + line("M46 39A27 11 0 0 0 100 39") + side2("M18 41V73A27 11 0 0 0 72 73V41Z") + oval(45, 41, 27, 11) + line("M18 57A27 11 0 0 0 72 57") + trace("M19 24L36 12V24M36 12H23M101 68L84 80V68M84 80H97M48 75L59 73"),
  storage: ({ side: side2, top: top2, board, detail, box, line, lamp, indicator, trace }) => side2("M14 28L38 13H106V65L82 81H14Z") + top2("M14 28L38 13H106L82 28Z") + board("M14 28H82V81H14Z") + detail("M86 42L101 33M86 49L101 40M86 56L101 47M86 63L101 54M34 23L42 18H69") + [20, 40, 60].map((x) => box(x, 35, 16, 34, "side", 1) + box(x + 4, 39, 8, 19, "top", 1) + trace(`M${x + 4} 64h8`, 2.5)).join("") + line("M20 75H35M40 75H45") + lamp(62, 75, 2.2) + indicator(70, 75, 2.2),
  cache: ({ side: side2, oval, line, detail, lamp, board, trace }) => side2("M22 22V72A32 11 0 0 0 86 72V22Z") + oval(54, 22, 32, 11) + line("M22 38Q38 49 65 46M22 55Q36 65 57 63") + detail("M35 21Q50 14 72 22") + lamp(31, 31, 2.5) + lamp(31, 48, 2.5) + lamp(31, 65, 2.5) + board("M77 27H96L83 47H102L69 86L75 58H56Z") + trace("M82 34L68 52H87L77 66", 3.5)
};

// ../renderer/dist/services.js
var services = {
  // Messaging
  topic: ({ box, board, trace, top: top2, lamp, detail, line }) => box(16, 25, 78, 44, "side", 4) + board("M24 32H86V62H24Z") + trace("M36 40L54 53L73 40M36 40H73V56H36Z", 2.5) + top2("M64 17L76 9H105V30H76Z") + lamp(77, 19, 3) + detail("M85 19H98") + line("M55 70V79M33 79H77") + lamp(33, 79) + lamp(77, 79),
  broker: ({ line, box, board, trace, node }) => line("M22 21L50 48L22 75M72 48H79L98 21M79 48L98 75") + box(36, 30, 48, 36, "top") + board("M42 36H78V60H42Z") + trace("M42 36L60 50L78 36M22 17L34 29M22 79L34 67M88 31L98 21M88 65L98 75", 2) + node(19, 18) + node(19, 78) + node(101, 18) + node(101, 78),
  mail: ({ side: side2, board, top: top2, trace, detail }) => side2("M15 20H105V77H15Z") + board("M15 77L60 40L105 77Z") + top2("M15 20L60 57L105 20Z") + trace("M26 23L60 48L94 23", 2) + detail("M24 71H96"),
  webhook: ({ line, trace, node }) => line("M48 32A15 15 0 1 1 72 32M80 52A15 15 0 1 1 73 71M46 71A15 15 0 1 1 39 52") + trace("M60 23L33 66M87 66L67 35M47 66H87") + node(60, 23) + node(33, 66) + node(87, 66),
  pubsub: ({ line, box, trace, node }) => line("M32 48H51V18H81M51 48H81M51 48V78H81") + box(7, 36, 28, 24, "top", 2) + trace("M8 38L21 48L34 38M73 12L80 18L73 24M73 42L80 48L73 54M73 72L80 78L73 84", 2.5) + box(87, 8, 24, 20, "side", 2) + box(87, 38, 24, 20, "side", 2) + box(87, 68, 24, 20, "side", 2) + trace("M93 18H105M93 48H105M93 78H105", 2.5) + node(51, 48, 6),
  retry: ({ side: side2, trace }) => side2("M42 28H78V68H42Z") + trace("M52 40L68 48L52 56Z") + trace("M24 46A36 36 0 0 1 85 22L92 29M92 14V29H77M96 50A36 36 0 0 1 35 74L28 67M28 82V67H43", 3.5),
  deadletter: ({ side: side2, top: top2, line, board, trace }) => side2("M13 19H91V70H13Z") + top2("M13 19L52 51L91 19Z") + line("M13 70L42 43M63 43L91 70") + board("M78 40H93L105 52V68L93 80H78L66 68V52Z") + trace("M78 52L94 68M94 52L78 68"),
  batch: ({ box, trace, line }) => box(34, 15, 57, 47, "side", 3) + box(26, 23, 57, 47, "top", 3) + box(18, 31, 57, 47, "board", 3) + trace("M28 43H64M28 54H53M28 65H59", 3) + line("M96 17Q102 17 102 25V38Q102 47 110 47Q102 47 102 56V69Q102 77 96 77"),
  // Services
  api: ({ box, detail, lamp, trace, board }) => box(10, 18, 28, 60, "side") + box(82, 18, 28, 60, "side") + detail("M16 27H32M16 33H25M88 27H104M88 33H97") + lamp(19, 70, 2.5) + lamp(91, 70, 2.5) + trace("M25 43H95L89 37M95 43L89 49M95 57H25L31 51M25 57L31 63", 2.5) + board("M43 32L60 22L77 32V66L60 76L43 66Z") + trace("M55 41L49 49L55 57M65 41L71 49L65 57", 2.5),
  function: ({ line, trace }) => line("M30 25L9 48L30 71M90 25L111 48L90 71") + trace("M49 22H57L74 73H81M62 39L42 73", 5),
  worker: ({ base, side: side2, disc, node }) => base() + side2("M54 7H66L68 16L74 18L82 14L90 22L86 30L88 36L96 38V50L88 52L86 58L90 66L82 74L74 70L68 72L66 80H54L52 72L46 70L38 74L30 66L34 58L32 52L24 50V38L32 36L34 30L30 22L38 14L46 18L52 16Z") + disc(60, 44, 21, "board") + node(60, 44, 12),
  scheduler: ({ box, top: top2, line, detail, disc, trace }) => box(19, 18, 72, 59, "side") + top2("M19 18H91V34H19Z") + line("M35 11V25M74 11V25") + detail("M30 43H41M47 43H58M30 54H41M30 65H41M47 54H58") + disc(79, 63, 23, "board") + disc(79, 63, 18, "top") + trace("M79 51V63L89 68"),
  microservice: ({ side: side2, board, line, node, trace }) => side2("M60 10L91 26V64L60 81L29 64V26Z") + board("M60 17L84 30V60L60 73L36 60V30Z") + line("M22 46H34M85 46H98") + node(17, 46, 7) + node(103, 46, 7) + trace("M53 35L43 45L53 55M67 35L77 45L67 55M63 32L57 58", 2.5),
  mesh: ({ line, trace, node }) => line("M60 19L96 32V64L60 77L24 64V32ZM24 32L96 64M24 64L96 32M60 19V80") + trace("M24 32L60 77L96 32Z") + node(60, 48, 8) + node(24, 32, 6) + node(96, 32, 6) + node(60, 19, 6) + node(60, 77, 6) + node(24, 64, 6) + node(96, 64, 6),
  workflow: ({ box, line, board, trace, lamp }) => box(10, 38, 22, 20, "top", 3) + line("M32 48H43M59 32V20H85M59 64V76H85") + board("M43 48L59 32L75 48L59 64Z") + trace("M77 14L84 20L77 26M77 70L84 76L77 82") + box(86, 10, 23, 20, "top", 3) + box(86, 66, 23, 20, "side", 3) + trace("M92 19L96 23L103 16M93 72L102 81M102 72L93 81", 2.5) + lamp(59, 48, 4),
  search: ({ side: side2, disc, trace, detail }) => side2("M68 58L76 50L101 74L93 82Z") + disc(51, 39, 26, "side") + trace("M39 29H61M35 39H65M39 49H54", 3) + detail("M77 61L94 77"),
  payment: ({ box, board, detail, trace }) => box(22, 12, 84, 54, "top", 6) + box(14, 26, 84, 54, "side", 6) + board("M14 36H98V45H14Z") + box(23, 52, 21, 15, "top", 3) + detail("M30 52V67M37 52V67M23 60H44M53 54H90M24 74H68") + trace("M55 64H61M69 64H75M83 64H89"),
  notification: ({ side: side2, top: top2, detail, lamp }) => side2("M20 17H100V66H62L38 83V66H20Z") + top2("M15 12H95V61H57L33 78V61H15Z") + detail("M24 51H84") + lamp(36, 35, 5) + lamp(55, 35, 5) + lamp(74, 35, 5)
};

// ../renderer/dist/security.js
var security = {
  firewall: ({ side: side2, top: top2, board, line, trace }) => side2("M18 24L36 14H102V72L84 82H18Z") + top2("M18 24L36 14H102L84 24Z") + board("M18 24H84V82H18Z") + line("M18 38H84L102 28M18 53H84L102 43M18 68H84L102 58M40 24V38M62 24V38M29 38V53M51 38V53M73 38V53M40 53V68M62 53V68M29 68V82M51 68V82M73 68V82") + trace("M45 31H57M34 46H46M67 60H79M56 75H68"),
  lock: ({ top: top2, box, disc, trace, detail }) => top2("M35 43V31A25 25 0 0 1 85 31V43H75V31A15 15 0 0 0 45 31V43Z") + box(27, 38, 66, 47, "side", 6) + box(33, 44, 54, 35, "board") + disc(60, 57, 7, "trace") + trace("M60 62V70", 5) + detail("M39 49H47M73 74H81"),
  key: ({ side: side2, disc, trace }) => side2("M57 57A25 25 0 1 1 62 44L106 44V58H97V67H86V58H78V63H69V57Z") + disc(32, 43, 9, "board") + trace("M54 51H98M22 30Q29 21 41 23", 2.5),
  vault: ({ side: side2, top: top2, box, line, disc, trace, node }) => side2("M22 17L37 9H98V76L84 86H22Z") + top2("M22 17H84V86H22Z") + box(28, 24, 50, 54, "board", 4) + line("M84 17L98 9M24 33H32V41H24ZM24 61H32V69H24Z") + disc(54, 51, 18, "side") + trace("M54 35V67M40 43L68 59M40 59L68 43", 2) + node(54, 51, 6),
  certificate: ({ side: side2, board, detail, trace, top: top2, disc }) => side2("M25 10H90V76H25Z") + board("M31 16H84V70H31Z") + detail("M38 46H72M38 52H57M38 62H48") + trace("M39 26H76M39 35H64") + top2("M67 68L62 89L73 84L84 89L80 68Z") + disc(73, 62, 15) + trace("M66 62L71 67L80 57"),
  shield: ({ side: side2, top: top2, detail, trace }) => side2("M60 7L94 20V43Q94 69 60 89Q26 69 26 43V20Z") + top2("M60 15L86 25V43Q86 65 60 79Q34 65 34 43V25Z") + detail("M60 15V79") + trace("M44 44L56 56L77 34", 5),
  identity: ({ box, side: side2, lamp, disc, top: top2, trace }) => box(23, 22, 74, 61, "top", 5) + box(29, 29, 62, 47, "board", 2) + side2("M54 7H66V30H54Z") + lamp(60, 15) + disc(46, 45, 8) + top2("M33 67Q33 55 46 55T59 67Z") + trace("M66 42H84M66 51H80M66 60H75"),
  fingerprint: ({ line, trace }) => line("M21 32V15H38M82 15H99V32M21 64V81H38M82 81H99V64") + trace("M35 32Q59 7 82 30M29 53C29 20 85 13 89 47M33 67C42 58 30 39 55 35S78 58 89 65M41 74C52 59 38 42 60 42C78 42 65 63 84 74M49 78C61 63 49 51 59 50C68 49 56 70 73 81M58 76L61 70", 2.7),
  token: ({ side: side2, board, disc, lamp, trace, detail }) => side2("M19 26L37 10H83L101 26V70L83 86H37L19 70Z") + board("M26 30L41 17H79L94 30V66L79 79H41L26 66Z") + disc(48, 47, 12, "top") + lamp(48, 47, 4) + trace("M60 47H82M78 47V56M69 47V53", 4) + detail("M47 68H73"),
  vpn: ({ side: side2, top: top2, board, detail, trace }) => side2("M16 71V51A35 35 0 0 1 51 16H70A35 35 0 0 1 105 51V71Z") + top2("M16 71V51A34 34 0 0 1 84 51V71Z") + board("M26 71V51A24 24 0 0 1 74 51V71Z") + detail("M89 31H77M84 48H105M84 60H105") + trace("M9 60H45L37 52M45 60L37 68M64 42H37L45 34M37 42L45 50")
};

// ../renderer/dist/signals.js
var signals = {
  // Telemetry
  profiles: ({ box, trace }) => box(13, 68, 94, 14, "top", 2) + box(13, 50, 58, 14, "side", 2) + box(75, 50, 32, 14, "side", 2) + box(13, 32, 22, 14, "board", 2) + box(39, 32, 32, 14, "top", 2) + box(39, 14, 19, 14, "top", 2) + trace("M20 75H99M20 57H63M46 39H64M46 21H51", 4),
  alert: ({ base, disc, top: top2, side: side2, detail, trace, lamp }) => base() + disc(60, 68, 9, "side") + top2("M54 19V12Q60 5 66 12V19Z") + side2("M26 62Q37 54 37 39A23 23 0 0 1 83 39Q83 54 94 62Q60 76 26 62Z") + detail("M44 39Q45 26 57 23M37 59Q60 67 83 59") + trace("M60 32V45M28 17L20 29M92 17L100 29") + lamp(60, 53),
  dashboard: ({ panel, line, trace }) => panel(line("M26 46H84M56 26V66") + trace("M32 41L37 33L42 38L49 31M63 40V36M70 40V31M77 40V34M33 53H47M33 59H41M64 60A6 6 0 0 1 76 60M70 60L75 54", 2.5)),
  gauge: ({ base, disc, line, trace, node }) => base() + disc(60, 40, 33, "side") + disc(60, 40, 27, "board") + line("M39 40H45M60 19V25M75 25L71 29M81 40H75M45 25L49 29") + trace("M52 48L73 33M49 56H71") + node(60, 41, 6),
  heartbeat: ({ side: side2, detail, trace }) => side2("M60 80L22 44C2 16 42 0 60 26C78 0 118 16 98 44Z") + detail("M28 32Q28 21 41 21M78 21Q91 21 92 32") + trace("M12 47H43L50 35L59 61L67 29L75 47H108"),
  events: ({ line, board, top: top2, side: side2, node }) => line("M12 47H108M27 47V22M55 47V74M86 47V22") + board("M18 11H44L38 19L44 27H18Z") + top2("M77 11H103L97 19L103 27H77Z") + side2("M46 67H72L66 75L72 83H46Z") + node(27, 47) + node(55, 47) + node(86, 47),
  // Telemetry processing
  receiver: ({ top: top2, board, side: side2, trace, lamp, detail }) => top2("M17 51L29 37H91L103 51V78H17Z") + board("M28 51L36 42H84L92 51V65H28Z") + side2("M17 51H41L49 61H71L79 51H103V81H17Z") + trace("M60 10V49M46 35L60 49L74 35", 4) + lamp(28, 69) + detail("M43 72H77"),
  exporter: ({ top: top2, board, side: side2, trace, lamp, detail }) => top2("M17 51L29 37H91L103 51V78H17Z") + board("M28 51L36 42H84L92 51V65H28Z") + side2("M17 51H41L49 61H71L79 51H103V81H17Z") + trace("M60 50V10M46 24L60 10L74 24", 4) + lamp(92, 69) + detail("M43 72H77"),
  sampler: ({ detail, disc, trace, node, lamp }) => detail("M11 31H109M22 32V65M60 32V65M98 32V65") + disc(22, 31, 7, "side") + disc(41, 31, 7, "board") + disc(60, 31, 7, "side") + disc(79, 31, 7, "board") + disc(98, 31, 7, "side") + trace("M17 43L22 48L27 43M55 43L60 48L65 43M93 43L98 48L103 43", 2) + node(22, 67) + node(60, 67) + node(98, 67) + lamp(22, 31) + lamp(60, 31) + lamp(98, 31),
  filter: ({ top: top2, board, line, lamp, disc, trace }) => top2("M17 27H103L70 55V76L50 84V55Z") + board("M17 27Q60 39 103 27H17Z") + line("M50 55H70") + lamp(34, 14, 5) + disc(51, 14, 5, "side") + lamp(68, 14, 5) + disc(85, 14, 5, "side") + trace("M60 60V74M40 38H80", 3),
  transform: ({ box, board, line, trace, top: top2 }) => box(10, 25, 36, 46, "side") + board("M16 32H40V64H16Z") + line("M16 42H40M16 53H40M28 32V64") + trace("M50 48H70L62 40M70 48L62 56") + board("M76 20H96L110 34V76H76Z") + top2("M96 20V34H110Z") + trace("M83 45H102M83 54H102M83 63H94", 2.5),
  aggregate: ({ line, node, box, trace }) => line("M15 18H27L39 37M15 48H40M15 78H27L39 59") + node(14, 18, 7) + node(14, 48, 7) + node(14, 78, 7) + box(38, 25, 43, 46, "side", 5) + trace("M70 38V34H49L60 48L49 62H70V58", 3.5) + trace("M82 48H108L101 41M108 48L101 55"),
  buffer: ({ side: side2, board, line, detail, box, trace }) => side2("M26 24L38 17H97V66L85 74H26Z") + board("M26 24H85V74H26Z") + line("M85 24L97 17") + detail("M32 31H79M32 67H79") + box(35, 38, 11, 22, "top", 1) + box(51, 38, 11, 22, "top", 1) + box(67, 38, 11, 22, "top", 1) + trace("M7 49H30L21 40M30 49L21 58M90 49H113L104 40M113 49L104 58"),
  enrich: ({ side: side2, top: top2, detail, trace, disc }) => side2("M21 14H71L84 27V80H21Z") + top2("M71 14L84 27H71Z") + detail("M30 48H59M30 56H49M30 64H52M30 72H44") + trace("M30 26H51M30 36H68") + disc(82, 62, 22, "board") + trace("M82 50V74M70 62H94", 4),
  route: ({ trace, line, side: side2, node, detail }) => trace("M13 48H41M70 45L85 22H107L99 14M107 22L99 30") + line("M70 53L85 74H107L99 66M107 74L99 82") + side2("M34 48L56 26L78 48L56 70Z") + trace("M47 48H56L64 40M56 40H64V48", 2.5) + node(14, 48, 7) + detail("M53 16H59M53 80H59"),
  pipeline: ({ line, box, trace, lamp }) => line("M18 26V15H102V26M18 71V82H102V71") + box(9, 33, 23, 30, "top", 3) + box(49, 33, 23, 30, "side", 3) + box(89, 33, 23, 30, "top", 3) + trace("M32 48H47M41 42L47 48L41 54M72 48H87M81 42L87 48L81 54") + lamp(20, 48, 4) + lamp(60, 48, 4) + lamp(100, 48, 4),
  metrics: ({ line, detail, box, trace, indicator, disc }) => line("M14 12V81H106M10 24H14M10 49H14M10 73H14") + detail("M20 24H105M20 49H105") + box(24, 56, 13, 19, "side", 1) + box(45, 40, 13, 35, "side", 1) + box(66, 51, 13, 24, "side", 1) + box(87, 34, 13, 41, "side", 1) + trace("M30 43L51 25L72 36L94 13", 3.5) + disc(30, 43, 4) + disc(51, 25, 4) + disc(72, 36, 4) + disc(94, 13, 6) + indicator(94, 13, 3.8),
  logs: ({ side: side2, board, top: top2, detail, lamp, trace, line, indicator }) => side2("M27 10H99V76L89 85H18V19Z") + board("M18 19H89V85H18Z") + top2("M18 19H89L99 10H28Z") + line("M18 32H89") + lamp(26, 26, 2) + lamp(33, 26, 2) + detail("M50 26H81M39 36V79") + trace("M26 42H32M26 54H32M26 78H32M45 42H77M45 54H61M45 66H79M45 78H69", 3) + indicator(29, 66, 4),
  traces: ({ box, line, trace, detail, indicator }) => detail("M15 13H106M15 9V17M38 9V17M61 9V17M84 9V17M106 9V17M106 23V82") + line("M19 34V77H36M19 46H36M43 52V62H60") + box(14, 22, 92, 12, "top", 2) + box(35, 40, 48, 12, "side", 2) + box(60, 56, 29, 12, "top", 2) + box(35, 72, 61, 12, "side", 2) + trace("M20 28H99M41 46H67M41 78H80", 3) + indicator(68, 62, 3)
};

// ../renderer/dist/delivery.js
var delivery = {
  git: ({ side: side2, trace, node }) => side2("M60 14L100 48L60 82L20 48Z") + trace("M45 26L76 55M59 40V67", 3) + node(59, 40, 6) + node(59, 67, 6) + node(76, 55, 6),
  branch: ({ trace, node }) => trace("M39 21V78M39 62C39 40 81 60 81 35V20", 4) + node(39, 21, 9) + node(39, 76, 9) + node(81, 20, 9) + node(39, 52, 7),
  build: ({ side: side2, top: top2, line, trace, node }) => side2("M32 10Q18 14 18 32T43 53L76 85Q84 91 91 84T91 68L57 37Q64 15 44 10L47 28L36 36L25 27Z") + top2("M69 24L86 9L101 24L62 60L48 46Z") + line("M77 17L92 32M81 13L96 28") + trace("M75 31L59 46") + node(82, 76, 5),
  test: ({ side: side2, top: top2, line, trace, lamp }) => side2("M45 13H75V20H70V40L94 78Q96 85 87 85H33Q24 85 26 78L50 40V20H45Z") + top2("M35 77L50 53Q60 45 70 53L85 77Z") + line("M50 20H70M62 28H70M62 35H70") + trace("M49 64L57 71L70 57") + lamp(56, 40, 2),
  deploy: ({ side: side2, board, disc, lamp, trace }) => side2("M44 47L31 57V71L48 64ZM76 47L89 57V71L72 64Z") + board("M47 64Q40 31 60 15Q80 31 73 64Z") + disc(60, 38, 7, "top") + lamp(60, 38, 3) + trace("M54 70V77M60 70V84M66 70V77", 3),
  package: ({ side: side2, top: top2, line, board, trace }) => side2("M21 29L60 10L99 29V68L60 87L21 68Z") + top2("M21 29L60 10L99 29L60 48Z") + line("M60 48V87") + board("M37 21L47 16L86 35V50L76 55V40Z") + trace("M30 48L47 56M30 56L40 61"),
  registry: ({ box, trace, lamp }) => box(20, 15, 80, 66, "side", 4) + box(28, 23, 64, 24, "board", 2) + box(28, 52, 64, 21, "board", 2) + trace("M36 31H63M36 39H49M36 60H63M36 67H49", 3) + lamp(82, 35, 4) + lamp(82, 63, 4),
  config: ({ box, line, node }) => box(22, 12, 76, 72, "side", 6) + box(28, 18, 64, 60, "board") + line("M36 32H84M36 48H84M36 64H84") + node(50, 32, 7) + node(71, 48, 7) + node(58, 64, 7),
  code: ({ side: side2, top: top2, trace, detail }) => side2("M30 9H73L90 26V87H30Z") + top2("M73 9V26H90Z") + trace("M49 38L38 50L49 62M71 38L82 50L71 62M65 34L55 66") + detail("M38 19H55M38 75H81M38 80H62"),
  flag: ({ base, side: side2, top: top2, detail, trace, lamp }) => base() + side2("M35 10H41V72H35Z") + top2("M41 17Q56 5 71 17T101 17V51Q86 63 71 51T41 51Z") + detail("M47 22Q56 14 71 24T94 25") + trace("M52 36Q59 32 70 39T92 42") + lamp(38, 10)
};

// ../renderer/dist/plant.js
var plant = {
  // Facilities
  factory: ({ side: side2, top: top2, board, detail, trace }) => side2("M15 81V42L40 27V42L65 27V42L88 29V81Z") + top2("M81 34L84 11H97L102 81H88V29Z") + board("M23 51H35V62H23ZM44 51H56V62H44ZM65 51H77V62H65Z") + detail("M83 19H98M82 24H98M22 72H80") + trace("M28 56H31M49 56H52M70 56H73M94 61V72"),
  pump: ({ side: side2, top: top2, disc, trace, node }) => side2("M35 81L42 61H77L85 81ZM58 17H99V34H77V45H58Z") + top2("M94 12H102V39H94ZM28 81H91V87H28Z") + disc(54, 46, 30, "side") + disc(54, 46, 23, "board") + trace("M54 27Q70 32 54 46Q40 30 35 46M73 46Q68 62 54 46Q38 60 54 65", 2) + node(54, 46, 6),
  valve: ({ side: side2, top: top2, oval, line, node, trace }) => side2("M10 47H110V69H10ZM55 21H65V58H55Z") + top2("M19 38L60 58L101 38V78L60 58L19 78Z") + oval(60, 20, 26, 10) + line("M34 20H86M60 10V30M14 41V75M106 41V75") + node(60, 58, 10) + trace("M26 51V65M94 51V65"),
  tank: ({ side: side2, oval, line, board, trace, detail }) => side2("M30 25V71A30 12 0 0 0 90 71V25Z") + oval(60, 25, 30, 12) + side2("M49 13H71V24Q60 30 49 24Z") + oval(60, 13, 11, 4) + line("M30 47Q60 63 90 47") + board("M47 40H62V74H47Z") + trace("M54 53V68", 6) + detail("M68 42H77M68 50H74M68 58H77M68 66H74"),
  motor: ({ side: side2, oval, top: top2, board, detail, trace }) => side2("M27 22H78V74H27ZM35 74H69V83H35Z") + oval(27, 48, 13, 26) + oval(78, 48, 15, 26) + oval(78, 48, 9, 18, "side") + top2("M79 42H106V54H79Z") + oval(106, 48, 4, 6) + board("M36 12H61V24H36Z") + detail("M33 29H64M33 35H60M33 62H60M33 68H64") + trace("M44 44H58M44 51H58"),
  fan: ({ box, disc, side: side2, node, lamp }) => box(22, 10, 76, 76, "top", 7) + disc(60, 48, 33, "board") + side2("M60 48C31 33 60 8 73 25L60 48C75 19 100 48 83 61L60 48C89 63 60 88 47 71L60 48C45 77 20 48 37 35Z") + node(60, 48, 9) + lamp(30, 18, 2) + lamp(90, 18, 2) + lamp(30, 78, 2) + lamp(90, 78, 2),
  power: ({ base, top: top2, trace }) => base() + top2("M63 7L32 46H55L47 76L90 29H65L77 7Z") + trace("M63 19L49 39H64L60 51", 2.5),
  battery: ({ side: side2, top: top2, board, line, trace, detail }) => side2("M16 27L29 19H96V36H106V59H96V69L83 77H16Z") + top2("M16 27L29 19H96L83 27Z") + board("M16 27H83V77H16Z") + line("M90 39V62M96 36V59") + trace("M29 39V65M43 39V65M57 39V65", 8) + detail("M68 37H75V67H68Z"),
  solar: ({ side: side2, top: top2, board, trace, disc }) => side2("M57 50H65V80H57ZM37 81L49 75H73L85 81V86H37Z") + top2("M31 23L108 35L89 74L12 62Z") + board("M34 28L101 38L86 69L19 59Z") + trace("M50 31L36 61M67 33L52 64M84 36L69 66M29 38L96 48M24 49L91 59", 1.6) + disc(18, 17, 6, "top") + trace("M18 6V7M18 27V28M7 17H8M28 17H29M10 9L11 10M25 24L26 25M10 25L11 24M25 10L26 9", 2),
  transformer: ({ side: side2, top: top2, line, trace, detail }) => side2("M25 36L43 27H95V72L76 81H25Z") + top2("M25 36L43 27H95L76 36Z") + line("M76 36V81M42 31V11M60 31V11M78 31V11") + trace("M36 17H48M36 23H48M54 17H66M54 23H66M72 17H84M72 23H84") + detail("M33 42V74M40 42V74M47 42V74M54 42V74M61 42V74M68 42V74M82 45L90 41M82 52L90 48M82 59L90 55")
};

// ../renderer/dist/sensors.js
var sensors = {
  sensor: ({ base, side: side2, oval, trace, detail }) => base() + side2("M40 29H80V60Q60 76 40 60Z") + oval(60, 29, 20, 9) + oval(60, 29, 10, 4, "board") + trace("M32 31Q25 23 37 15M23 37Q8 21 29 8M88 31Q95 23 83 15M97 37Q112 21 91 8M60 47V57") + detail("M46 41V56M51 43V58"),
  temperature: ({ side: side2, disc, trace, lamp, line }) => side2("M43 54V19A12 12 0 0 1 67 19V54A20 20 0 1 1 43 54Z") + disc(55, 69, 14, "board") + trace("M55 34V69", 6) + lamp(55, 69, 8) + line("M76 17H88M76 29H83M76 41H88M76 53H83"),
  pressure: ({ side: side2, disc, line, trace, lamp }) => side2("M52 54H68V87H52Z") + disc(60, 38, 31) + disc(60, 38, 25, "board") + line("M41 38H46M60 19V24M74 24L70 28M79 38H74M46 24L50 28M49 73H71M49 79H71") + trace("M45 30L65 41M52 52H68") + lamp(60, 38, 4),
  flow: ({ side: side2, box, line, trace }) => side2("M10 46H110V71H10ZM53 45V31H67V45Z") + box(35, 10, 50, 26, "top") + box(41, 15, 38, 16, "board") + line("M19 40V77M25 40V77M95 40V77M101 40V77") + trace("M34 58H53L47 52M53 58L47 64M64 58H83L77 52M83 58L77 64M48 23H57L61 19L65 27L70 23", 2.5),
  meter: ({ box, disc, trace, detail }) => box(29, 8, 62, 80, "top", 8) + box(35, 14, 50, 59, "side") + box(41, 21, 38, 19, "board") + disc(60, 56, 11, "board") + trace("M48 28V34M56 28V34M64 28V34M72 28V34M60 56L66 50") + detail("M40 80H48M55 80H63M70 80H78"),
  camera: ({ side: side2, top: top2, disc, trace, lamp }) => side2("M17 27H36L43 17H70L78 27H103V78H17Z") + top2("M17 27H103V42H17Z") + disc(60, 52, 27, "side") + disc(60, 52, 20, "board") + disc(60, 52, 12) + trace("M54 51Q54 46 61 46M88 34H96") + lamp(26, 35),
  radar: ({ disc, detail, line, top: top2, trace, lamp }) => disc(60, 48, 39, "side") + disc(60, 48, 32, "board") + detail("M60 10V86M22 48H98M33 21L87 75M33 75L87 21") + line("M39 48A21 21 0 1 1 81 48A21 21 0 1 1 39 48Z") + top2("M60 48L60 16A32 32 0 0 1 87 31Z") + trace("M60 48L87 31") + lamp(60, 48) + lamp(76, 30) + lamp(40, 53) + lamp(68, 72),
  gps: ({ side: side2, detail, top: top2, disc, node }) => side2("M11 73L39 49L79 59L108 38L102 70L82 85L41 75L11 87Z") + detail("M41 75L39 49M82 85L79 59") + top2("M60 72C54 61 33 49 33 34A27 27 0 0 1 87 34C87 49 66 61 60 72Z") + disc(60, 34, 16, "board") + node(60, 34, 8),
  tower: ({ side: side2, line, node, trace }) => side2("M56 30H64L82 85H74L60 48L46 85H38Z") + line("M50 55L71 73H49L70 55ZM32 86H88") + node(60, 28, 9) + trace("M42 14Q29 28 42 42M34 7Q13 28 34 49M78 14Q91 28 78 42M86 7Q107 28 86 49"),
  humidity: ({ side: side2, detail, trace, node }) => side2("M60 7C54 21 30 43 30 57A30 30 0 0 0 90 57C90 43 66 21 60 7Z") + detail("M37 62Q41 76 55 79M83 50Q82 42 68 27") + trace("M49 67L71 39") + node(49, 45, 5) + node(71, 61, 5)
};

// ../renderer/dist/symbols.js
var drawings = {
  ...mission,
  ...environment,
  ...controls,
  ...links,
  ...platform,
  ...instruments,
  ...workloads,
  ...infrastructure,
  ...network,
  ...hardware,
  ...data,
  ...services,
  ...security,
  ...signals,
  ...delivery,
  ...plant,
  ...sensors
};
var labels = {
  cache: "Cache",
  gateway: "Gateway",
  traces: "Traces",
  logs: "Logs",
  metrics: "Metrics",
  storage: "Storage",
  rover: "Rover",
  observatory: "Observatory",
  telescope: "Telescope",
  station: "Space station",
  capsule: "Capsule",
  lander: "Lander",
  planet: "Planet",
  orbit: "Orbit",
  router: "Router",
  switch: "Switch",
  wifi: "Wi-Fi",
  dns: "DNS",
  proxy: "Proxy",
  cdn: "CDN",
  rack: "Server rack",
  cluster: "Cluster",
  pod: "Pod",
  vm: "Virtual machine",
  gpu: "GPU",
  memory: "Memory",
  edge: "Edge device",
  browser: "Browser",
  laptop: "Laptop",
  phone: "Mobile phone",
  tablet: "Tablet",
  terminal: "Terminal",
  user: "User",
  team: "Team",
  kiosk: "Kiosk",
  watch: "Smartwatch",
  disk: "Disk drive",
  tape: "Tape drive",
  folder: "Folder",
  file: "File",
  backup: "Backup",
  warehouse: "Data warehouse",
  table: "Table",
  graph: "Graph database",
  document: "Document store",
  vector: "Vector index",
  timeseries: "Time series",
  lake: "Data lake",
  stream: "Stream",
  index: "Search index",
  shard: "Shard",
  replica: "Replica",
  topic: "Topic",
  broker: "Broker",
  mail: "Email",
  webhook: "Webhook",
  pubsub: "Pub/sub",
  retry: "Retry",
  deadletter: "Dead letter queue",
  batch: "Batch",
  api: "API",
  function: "Function",
  worker: "Worker",
  scheduler: "Scheduler",
  microservice: "Microservice",
  mesh: "Service mesh",
  workflow: "Workflow",
  search: "Search",
  payment: "Payment",
  notification: "Notification",
  firewall: "Firewall",
  lock: "Lock",
  key: "Key",
  vault: "Vault",
  certificate: "Certificate",
  shield: "Shield",
  identity: "Identity provider",
  fingerprint: "Fingerprint",
  token: "Token",
  vpn: "VPN",
  profiles: "Profiles",
  alert: "Alert",
  dashboard: "Dashboard",
  gauge: "Gauge",
  heartbeat: "Heartbeat",
  events: "Events",
  receiver: "Receiver",
  exporter: "Exporter",
  sampler: "Sampler",
  filter: "Filter",
  transform: "Transform",
  aggregate: "Aggregator",
  buffer: "Buffer",
  enrich: "Enrichment",
  route: "Routing",
  pipeline: "Pipeline",
  git: "Git repository",
  branch: "Branch",
  build: "Build",
  test: "Test",
  deploy: "Deployment",
  package: "Package",
  registry: "Registry",
  config: "Configuration",
  code: "Code",
  flag: "Feature flag",
  factory: "Factory",
  pump: "Pump",
  valve: "Valve",
  tank: "Tank",
  motor: "Motor",
  fan: "Fan",
  power: "Power",
  battery: "Battery",
  solar: "Solar array",
  transformer: "Transformer",
  sensor: "Sensor",
  temperature: "Temperature",
  pressure: "Pressure",
  flow: "Flow meter",
  meter: "Smart meter",
  camera: "Camera",
  radar: "Radar",
  gps: "GPS",
  tower: "Radio tower",
  humidity: "Humidity",
  model: "AI model",
  agent: "AI agent",
  inference: "Inference",
  embedding: "Embedding",
  dataset: "Dataset",
  training: "Training",
  prompt: "Prompt",
  context: "Context",
  tool: "Tool call",
  chatbot: "Chatbot",
  breaker: "Circuit breaker",
  timeout: "Timeout",
  limiter: "Rate limiter",
  failover: "Failover",
  redundancy: "Redundancy",
  health: "Health check",
  scale: "Autoscaling",
  snapshot: "Snapshot",
  incident: "Incident",
  maintenance: "Maintenance",
  region: "Region",
  zone: "Availability zone",
  datacenter: "Data center",
  subnet: "Subnet",
  ingress: "Ingress",
  egress: "Egress",
  peering: "Peering",
  tunnel: "Tunnel",
  endpoint: "Endpoint",
  private: "Private cloud",
  drone: "Drone",
  aircraft: "Aircraft",
  vessel: "Vessel",
  truck: "Truck",
  train: "Train",
  car: "Car",
  depot: "Depot",
  port: "Cargo port",
  beacon: "Beacon",
  conveyor: "Conveyor",
  counter: "Counter",
  histogram: "Histogram",
  latency: "Latency",
  throughput: "Throughput",
  percentile: "Percentile",
  budget: "Error budget",
  span: "Span",
  exemplar: "Exemplar",
  baggage: "Baggage",
  heatmap: "Heatmap",
  probe: "Signal probe",
  correlation: "Correlation",
  redaction: "Redaction",
  scraper: "Scraper",
  detector: "Resource detector",
  connector: "Connector",
  tailsample: "Tail sampler",
  annotation: "Annotation",
  breakpoint: "Breakpoint",
  audit: "Audit trail",
  namespace: "Namespace",
  controlplane: "Control plane",
  sidecar: "Sidecar",
  replicaset: "Replica set",
  daemon: "Daemon",
  job: "Job",
  autoscaler: "Autoscaler",
  volume: "Persistent volume",
  rollout: "Rolling update",
  operator: "Operator",
  fanout: "Fan-out",
  fanin: "Fan-in",
  saga: "Saga",
  outbox: "Outbox",
  inbox: "Inbox",
  dedup: "Deduplication",
  partition: "Partition",
  quorum: "Quorum",
  backoff: "Backoff",
  mirror: "Traffic mirror",
  ethernet: "Ethernet",
  fiber: "Optical fiber",
  modem: "Modem",
  bridge: "Bridge",
  repeater: "Repeater",
  patch: "Patch panel",
  socket: "Socket",
  nat: "Address translation",
  uplink: "Uplink",
  downlink: "Downlink",
  board: "Circuit board",
  resistor: "Resistor",
  capacitor: "Capacitor",
  oscillator: "Oscillator",
  diode: "Diode",
  led: "Indicator",
  relay: "Electrical relay",
  fuse: "Fuse",
  usb: "USB device",
  accelerator: "Accelerator",
  plc: "PLC",
  hmi: "Operator panel",
  actuator: "Actuator",
  robot: "Robot arm",
  encoder: "Encoder",
  joystick: "Joystick",
  scanner: "Barcode scanner",
  hopper: "Hopper",
  crane: "Overhead crane",
  drive: "Motor drive",
  wind: "Wind turbine",
  generator: "Generator",
  grid: "Power grid",
  ups: "UPS",
  charger: "Charging station",
  substation: "Substation",
  inverter: "Power inverter",
  hydro: "Hydroelectric dam",
  fuel: "Fuel supply",
  ground: "Earth ground",
  cooling: "Cooling tower",
  radiator: "Heat exchanger",
  chiller: "Chiller",
  vent: "Air vent",
  heater: "Heater",
  rain: "Precipitation",
  anemometer: "Anemometer",
  air: "Air quality",
  leak: "Leak detector",
  thermostat: "Thermostat",
  microscope: "Microscope",
  flask: "Flask",
  spectrometer: "Spectrometer",
  sample: "Sample vial",
  waveform: "Oscilloscope",
  magnet: "Magnet",
  lens: "Optical lens",
  prism: "Optical filter",
  experiment: "Experiment",
  calibration: "Calibration",
  earth: "Earth",
  moon: "Moon",
  sun: "Sun",
  comet: "Comet",
  constellation: "Constellation",
  eclipse: "Eclipse",
  galaxy: "Galaxy",
  horizon: "Horizon",
  observations: "Sky survey",
  array: "Dish array",
  console: "Flight console",
  radome: "Radome",
  payload: "Payload",
  habitat: "Habitat",
  airlock: "Airlock",
  gyroscope: "Gyroscope",
  recorder: "Data recorder",
  groundtrack: "Ground track",
  waypoint: "Waypoint",
  chronometer: "Mission clock"
};
var symbols2 = Object.freeze({
  antenna: "Antenna",
  server: "Server",
  processor: "Processor",
  queue: "Message queue",
  monitor: "Monitor",
  external: "External service",
  satellite: "Satellite",
  balancer: "Load balancer",
  cloud: "Cloud service",
  container: "Container",
  database: "Database",
  bucket: "Object store",
  bus: "Event bus",
  collector: "Collector",
  ...labels
});
var symbolGroups = Object.freeze({
  Space: Object.freeze([
    "antenna",
    "satellite",
    "rover",
    "observatory",
    "telescope",
    "station",
    "capsule",
    "lander",
    "planet",
    "orbit"
  ]),
  Networks: Object.freeze([
    "gateway",
    "balancer",
    "external",
    "cloud",
    "router",
    "switch",
    "wifi",
    "dns",
    "proxy",
    "cdn"
  ]),
  Compute: Object.freeze([
    "server",
    "container",
    "processor",
    "rack",
    "cluster",
    "pod",
    "vm",
    "gpu",
    "memory",
    "edge"
  ]),
  Clients: Object.freeze([
    "monitor",
    "browser",
    "laptop",
    "phone",
    "tablet",
    "terminal",
    "user",
    "team",
    "kiosk",
    "watch"
  ]),
  Storage: Object.freeze([
    "storage",
    "database",
    "bucket",
    "cache",
    "disk",
    "tape",
    "folder",
    "file",
    "backup",
    "warehouse"
  ]),
  Data: Object.freeze([
    "table",
    "graph",
    "document",
    "vector",
    "timeseries",
    "lake",
    "stream",
    "index",
    "shard",
    "replica"
  ]),
  Messaging: Object.freeze([
    "queue",
    "bus",
    "topic",
    "broker",
    "mail",
    "webhook",
    "pubsub",
    "retry",
    "deadletter",
    "batch"
  ]),
  Services: Object.freeze([
    "api",
    "function",
    "worker",
    "scheduler",
    "microservice",
    "mesh",
    "workflow",
    "search",
    "payment",
    "notification"
  ]),
  Security: Object.freeze([
    "firewall",
    "lock",
    "key",
    "vault",
    "certificate",
    "shield",
    "identity",
    "fingerprint",
    "token",
    "vpn"
  ]),
  Observability: Object.freeze([
    "collector",
    "metrics",
    "logs",
    "traces",
    "profiles",
    "alert",
    "dashboard",
    "gauge",
    "heartbeat",
    "events"
  ]),
  Pipelines: Object.freeze([
    "receiver",
    "exporter",
    "sampler",
    "filter",
    "transform",
    "aggregate",
    "buffer",
    "enrich",
    "route",
    "pipeline"
  ]),
  Delivery: Object.freeze([
    "git",
    "branch",
    "build",
    "test",
    "deploy",
    "package",
    "registry",
    "config",
    "code",
    "flag"
  ]),
  Facilities: Object.freeze([
    "factory",
    "pump",
    "valve",
    "tank",
    "motor",
    "fan",
    "power",
    "battery",
    "solar",
    "transformer"
  ]),
  Sensors: Object.freeze([
    "sensor",
    "temperature",
    "pressure",
    "flow",
    "meter",
    "camera",
    "radar",
    "gps",
    "tower",
    "humidity"
  ]),
  AI: Object.freeze([
    "model",
    "agent",
    "inference",
    "embedding",
    "dataset",
    "training",
    "prompt",
    "context",
    "tool",
    "chatbot"
  ]),
  Reliability: Object.freeze([
    "breaker",
    "timeout",
    "limiter",
    "failover",
    "redundancy",
    "health",
    "scale",
    "snapshot",
    "incident",
    "maintenance"
  ]),
  Boundaries: Object.freeze([
    "region",
    "zone",
    "datacenter",
    "subnet",
    "ingress",
    "egress",
    "peering",
    "tunnel",
    "endpoint",
    "private"
  ]),
  Transport: Object.freeze([
    "drone",
    "aircraft",
    "vessel",
    "truck",
    "train",
    "car",
    "depot",
    "port",
    "beacon",
    "conveyor"
  ]),
  Measurements: Object.freeze([
    "counter",
    "histogram",
    "latency",
    "throughput",
    "percentile",
    "budget",
    "span",
    "exemplar",
    "baggage",
    "heatmap"
  ]),
  Diagnostics: Object.freeze([
    "probe",
    "correlation",
    "redaction",
    "scraper",
    "detector",
    "connector",
    "tailsample",
    "annotation",
    "breakpoint",
    "audit"
  ]),
  Orchestration: Object.freeze([
    "namespace",
    "controlplane",
    "sidecar",
    "replicaset",
    "daemon",
    "job",
    "autoscaler",
    "volume",
    "rollout",
    "operator"
  ]),
  Patterns: Object.freeze([
    "fanout",
    "fanin",
    "saga",
    "outbox",
    "inbox",
    "dedup",
    "partition",
    "quorum",
    "backoff",
    "mirror"
  ]),
  Connectivity: Object.freeze([
    "ethernet",
    "fiber",
    "modem",
    "bridge",
    "repeater",
    "patch",
    "socket",
    "nat",
    "uplink",
    "downlink"
  ]),
  Electronics: Object.freeze([
    "board",
    "resistor",
    "capacitor",
    "oscillator",
    "diode",
    "led",
    "relay",
    "fuse",
    "usb",
    "accelerator"
  ]),
  Automation: Object.freeze([
    "plc",
    "hmi",
    "actuator",
    "robot",
    "encoder",
    "joystick",
    "scanner",
    "hopper",
    "crane",
    "drive"
  ]),
  Energy: Object.freeze([
    "wind",
    "generator",
    "grid",
    "ups",
    "charger",
    "substation",
    "inverter",
    "hydro",
    "fuel",
    "ground"
  ]),
  Climate: Object.freeze([
    "cooling",
    "radiator",
    "chiller",
    "vent",
    "heater",
    "rain",
    "anemometer",
    "air",
    "leak",
    "thermostat"
  ]),
  Research: Object.freeze([
    "microscope",
    "flask",
    "spectrometer",
    "sample",
    "waveform",
    "magnet",
    "lens",
    "prism",
    "experiment",
    "calibration"
  ]),
  Astronomy: Object.freeze([
    "earth",
    "moon",
    "sun",
    "comet",
    "constellation",
    "eclipse",
    "galaxy",
    "horizon",
    "observations",
    "array"
  ]),
  Mission: Object.freeze([
    "console",
    "radome",
    "payload",
    "habitat",
    "airlock",
    "gyroscope",
    "recorder",
    "groundtrack",
    "waypoint",
    "chronometer"
  ])
});
function repeat(count, draw2) {
  return Array.from({ length: count }, (_, i) => draw2(i)).join("");
}
function drawSymbol(name, color) {
  return `<g transform="translate(-60 -48)" fill="none" stroke="${color.ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${artwork(name, color)}</g>`;
}
function artwork(name, color) {
  if (Object.hasOwn(drawings, name)) {
    return drawings[name](pen(color));
  }
  const plate = (y, h, w = 37, f = color.top) => `<g transform="translate(60 ${y})">
 <path fill="${color.side}" d="M-${w} 0v${h}l${w} 17  ${w} -17V0Z"/>
 <path fill="${color.board}" d="M0 17v${h}l${w} -17V0Z"/>
 <path fill="${f}" d="M-${w} 0 0 -17 ${w} 0 0 17Z"/>
 </g>`;
  function server() {
    return repeat(3, (k) => {
      const y = 59 - k * 19;
      return plate(y, 14) + `<g transform="translate(23 ${y})">
 <path d="M4 5l27 12m-27 -9 16 7" stroke="${color.shade}" stroke-width="1"/>
 <path d="M43 20l7 -3" stroke-width="3" stroke="${k === 2 ? color.accent : color.trace}"/>
 ${repeat(5, (j) => `<path d="M${60 + j * 2.6} ${11 - j * 1.16}v5" stroke="${color.shade}" stroke-width="1.2"/>`)}
 </g>`;
    }) + `<path d="M42 20l18 -8 19 9 -18 8Z" stroke="${color.shade}" fill="${color.side}"/>
  <path d="M48 20l13 6 12 -5" stroke="${color.trace}"/>`;
  }
  function antenna() {
    return `
 <path d="M22 84H96m-66 4h52" stroke="${color.shade}"/>
 <path d="M40 84l4 -6h31l5 6Z" fill="${color.side}"/>
 <path d="M46 78l9 -29h9l9 29ZM52 78l12 -20m-10 4 14 16m-17 -8h19" fill="${color.board}"/>
 <g transform="rotate(-36 56 39)">
 <path d="M18 37q38 60 76 0Z" fill="${color.side}"/>
 <path d="M19 38Q55 82 93 38M31 38Q55 92 81 38M44 40Q56 92 68 40M56 42v25" stroke="${color.shade}" stroke-width="1.2"/>
 <ellipse cx="56" cy="37" rx="38" ry="10" fill="${color.top}"/>
 <ellipse cx="56" cy="37" rx="31" ry="6.4" stroke="${color.shade}" stroke-width="1"/>
 <path d="M21 36 56 9 91 36M56 9v35" stroke-width="1.5"/>
 <path d="M51 12V6h10v6Z" fill="${color.trace}" stroke="${color.trace}"/>
 <path d="M47 0q9 -7 18 0M42 -5q14 -12 28 0M37 -10q19 -16 38 0" stroke="${color.trace}" stroke-width="2"/>
 </g>
 <circle cx="60" cy="61" r="6" fill="${color.top}"/><circle cx="60" cy="61" r="2" fill="${color.trace}" stroke="none"/>
 <path d="M78 52v13l-9 5" stroke="${color.shade}"/>`;
  }
  function processor() {
    return plate(60, 7, 43) + repeat(8, (j) => `<path d="M${23 + j * 4.5} ${69 + j * 1.8}v5l-4 3M${97 - j * 4.5} ${69 + j * 1.8}v5l4 3" stroke-width="1.3"/>`) + `<path d="M29 40V60M60 54V72M91 40V60" stroke="${color.shade}" stroke-dasharray="3 3"/>` + plate(44, 6, 32) + plate(27, 11, 32, color.side) + `<path d="M36 27 60 15 84 27 60 39Z" fill="${color.top}" stroke="${color.trace}"/>
 <path d="M45 27L60 20L75 27L60 34Z" fill="${color.trace}" stroke="${color.trace}"/>
 ${repeat(6, (j) => `<path d="M${33 + j * 4} ${34 + j * 2.1}v4M${87 - j * 4} ${34 + j * 2.1}v4" stroke="${color.trace}" stroke-width="1.6"/>`)}`;
  }
  function queue() {
    return plate(64, 7, 43) + repeat(4, (i) => {
      const x = 65 - i * 15, y = 15 + i * 7;
      return `<g transform="translate(${x} ${y}) skewY(24)">
      <rect width="37" height="27" rx="2" fill="${i === 3 ? color.top : color.side}"/>
      <path d="M1 2L18 16L36 2M1 26L13 13M36 26L24 13" stroke="${color.trace}"/>
      </g>`;
    }) + `<path d="M68 76L90 66M82 64L90 66L87 73" stroke="${color.accent}" stroke-width="3"/>`;
  }
  function monitor() {
    return `<path d="M40 81l25 -11 20 9 -25 11Z" fill="${color.side}"/>
  <path d="M53 59v18l10 4 4 -2V65Z" fill="${color.top}"/>
  <path d="M22 11l8 -3 69 26v43l-8 3Z" fill="${color.top}"/>
 <path d="M22 11l69 26v43L22 54Z" fill="${color.side}"/>
 <g transform="matrix(1 .377 0 1 27 18)"><rect width="59" height="31" fill="${color.trace === themes.manual.trace ? "#16383e" : color.board}"/>
 <path d="M1 15h57M15 1v29m15 -29v29m15 -29v29" stroke="${color.shade}" stroke-width=".7"/>
 <path d="M4 17h10l4 -7 6 14 6 -19 6 16 6 -9 4 5h9" stroke="${color.trace === themes.manual.trace ? "#80e6cf" : color.trace}" stroke-width="2"/>
 <path d="M50 34h7" stroke="${color.trace}" stroke-width="2.5"/></g>`;
  }
  function satellite() {
    const wing = (x) => `<g transform="translate(${x} 30)">
      <rect width="29" height="35" rx="1" fill="${color.trace === themes.manual.trace ? color.trace : color.side}"/>
      <path d="M3 3H26V32H3ZM11 3V32M19 3V32M3 13H26M3 23H26" stroke="${color.trace === themes.manual.trace ? color.top : color.trace}" stroke-width="1.25"/></g>`;
    return `<g transform="translate(6 5) scale(.9) rotate(-26 60 48)">
      <path d="M21 47H99" stroke-width="6"/>${wing(9)}${wing(82)}
      <path d="M44 26L52 20H68L76 26V67L68 73H52L44 67Z" fill="${color.top}"/>
      <rect x="51" y="26" width="18" height="41" fill="${color.side}"/>
      <path d="M44 36H76M44 57H76M60 20V10M52 11Q60 5 68 11" stroke="${color.ink}"/>
      <circle cx="60" cy="47" r="6" fill="${color.gold}" stroke="${color.trace}"/>
      <path d="M54 74L51 82H69L66 74M56 31H64" stroke="${color.trace}"/>
    </g>`;
  }
  function database() {
    return `<path d="M28 22V72A32 12 0 0 0 92 72V22" fill="${color.side}"/>
      <ellipse cx="60" cy="22" rx="32" ry="12" fill="${color.top}"/>
      <path d="M28 40a32 12 0 0 0 64 0M28 57a32 12 0 0 0 64 0"/>
      <path d="M35 34v39M40 37v38" stroke="${color.shade}" stroke-width="1.3"/>
      ${repeat(3, (i) => `<path d="M68 ${42 + i * 16}l11 -2m4 -2 3 -2" stroke="${color.trace}" stroke-width="3"/>`)}
      <path d="M46 22l14 -6 14 6 -14 6Z" fill="${color.gold}" stroke="${color.trace}"/>`;
  }
  function bus() {
    return plate(65, 7, 42) + `<path d="M28 57V24M60 45V10M92 57V24" stroke="${color.shade}" stroke-dasharray="3 4"/>
      <path d="M27 58L60 43L93 58L60 73Z" fill="${color.side}"/>
      <path d="M28 32L60 17L92 32M60 17V66M28 32V57M92 32V57" stroke="${color.trace}" stroke-width="3"/>
      ${[
      [28, 31],
      [60, 16],
      [92, 31],
      [28, 57],
      [60, 66],
      [92, 57]
    ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${color.top}"/><circle cx="${x}" cy="${y}" r="3" fill="${color.accent}" stroke="none"/>`).join("")}`;
  }
  function container() {
    return `<path d="M19 31L68 9L101 24V65L52 87L19 72Z" fill="${color.top}"/>
      <path d="M19 31L52 46V87L19 72Z" fill="${color.side}"/>
      <path d="M52 46L101 24V65L52 87Z" fill="${color.board}"/>
      <path d="M35 39V79M25 42V65M45 51V74" stroke="${color.shade}"/>
      ${repeat(6, (i) => `<path d="M${59 + i * 7} ${49 - i * 3.1}v29" stroke="${color.shade}" stroke-width="2.5"/>`)}
      <path d="M25 53L32 56M39 59L45 62M38 31L66 18L82 25L54 38Z" stroke="${color.trace}"/>`;
  }
  function bucket() {
    return `<path d="M25 24L34 74Q60 94 86 74L95 24Z" fill="${color.side}"/>
      <ellipse cx="60" cy="24" rx="35" ry="13" fill="${color.top}"/>
      <ellipse cx="60" cy="24" rx="28" ry="8" fill="${color.board}" stroke="${color.shade}"/>
      <path d="M29 45Q60 65 91 45M32 63Q60 83 88 63" stroke="${color.shade}"/>
      <path d="M50 44L60 40L70 44V55L60 60L50 55Z" fill="${color.board}" stroke="${color.trace}"/>
      <path d="M50 44L60 49L70 44M60 49V60" stroke="${color.trace}"/>`;
  }
  function collector() {
    return plate(67, 7, 37) + `<path d="M52 51V68L60 72L68 68V51Z" fill="${color.side}"/>
     <path d="M24 32L49 56Q60 64 71 56L96 32Z" fill="${color.top}"/>
     <path d="M40 37L55 56M80 37L65 56" stroke="${color.shade}"/>
     <ellipse cx="60" cy="32" rx="36" ry="11" fill="${color.board}"/>
     <ellipse cx="60" cy="32" rx="27" ry="7" stroke="${color.shade}"/>
     <path d="M27 11L43 31M34 29L43 31V22M60 6V33M54 26L60 33L66 26M93 11L77 31M86 29L77 31V22" stroke="${color.trace}" stroke-width="3"/>
     <path d="M60 63V68" stroke="${color.accent}" stroke-width="4"/>`;
  }
  function balancer() {
    return plate(58, 14, 42) + `<path d="M60 62V35M30 40V26H90V40M60 20V8" stroke="${color.trace}" stroke-width="3"/>
      <path d="M23 35L30 42L37 35M53 51L60 58L67 51M83 35L90 42L97 35" stroke="${color.trace}" stroke-width="3"/>
      <path d="M49 26L60 15L71 26L60 37Z" fill="${color.side}"/>
      <path d="M68 79L74 76M79 74L85 71M90 69L96 66" stroke="${color.trace}" stroke-width="3"/>`;
  }
  function cloud() {
    return plate(66, 7, 38) + `<path d="M38 59C14 59 12 28 34 27C39 4 73 1 81 24C106 20 111 58 86 59Z" fill="${color.top}"/>
      <path d="M33 51Q19 40 36 34M44 26Q57 7 73 26" stroke="${color.shade}"/>
      <path d="M51 69V36L43 44M51 36L59 44M69 35V69L61 61M69 69L77 61" stroke="${color.trace}" stroke-width="3"/>`;
  }
  switch (name) {
    case "satellite":
      return satellite();
    case "balancer":
      return balancer();
    case "cloud":
      return cloud();
    case "container":
      return container();
    case "database":
      return database();
    case "bucket":
      return bucket();
    case "bus":
      return bus();
    case "collector":
      return collector();
    case "antenna":
      return `<g transform="translate(6 16) scale(.89 .85)">${antenna()}</g>`;
    case "external":
      return plate(66, 8, 41) + `
  <path d="M69 84l15 -6" stroke="${color.trace}" stroke-width="3"/>
  <g transform="translate(60 36)">
    <circle r="31" fill="${color.board}"/>
    <ellipse rx="15" ry="31" stroke="${color.trace}"/>
    <path d="M-31 0h62M0 -31v62M-26 -17Q0 -7 26 -17M-26 17Q0 7 26 17" stroke="${color.trace}" stroke-width="1.5"/>
    <path d="M-21 -23a31 31 0 0 1 43 0" stroke="${color.ink}"/>
  </g>`;
    case "server":
      return server();
    case "processor":
      return processor();
    case "queue":
      return queue();
    case "monitor":
      return monitor();
    default:
      return plate(39, 26) + `<path d="M37 39l23 -10 23 10 -23 10Z" stroke="${color.trace}"/>`;
  }
}

// ../renderer/dist/svg.js
function palette(theme) {
  if (typeof theme !== "string" || !Object.hasOwn(themes, theme)) {
    throw new TypeError("Expected a manual or mission-control theme");
  }
  return themes[theme];
}
var cornerPath = "M-55 -41v-14h14M41 -55h14v14M55 82v14H41M-41 96h-14V82";
function nodeMarkup(node, [x, y], color, marked = false, selected = false, artwork2, size = 16) {
  const name = xml(node.label);
  const id2 = xml(node.id);
  const corners = marked ? `<path d="${cornerPath}" stroke="${color.accent}" stroke-width="${selected ? 3 : 1.75}" fill="none"/>
    ` : "";
  return `<g data-node="${id2}" transform="translate(${x} ${y})">
    <title>${name}${node.description ? " \u2014 " + xml(node.description) : ""}</title>
    ${corners}${artwork2 ?? drawSymbol(node.symbol, color)}
    <text y="66" font-size="${size}" font-weight="bold">${name}</text>
    <text y="87" fill="${color.muted}" font-size="${size === 16 ? 12 : 14}" font-family="DM Mono,monospace">${id2}</text>
  </g>`;
}
function edgeMarkup(route2, color, marked = false, warning = false) {
  const { edge, points: points2, joined } = route2;
  const ink = warning ? color.warning : marked ? color.accent : color.trace;
  const [x, y] = points2[0];
  const [endX, endY] = points2.at(-1);
  const [prevX, prevY] = points2.at(-2);
  const angle = endY === prevY ? endX > prevX ? 0 : 180 : endY > prevY ? 90 : -90;
  const path2 = roundedPath(points2, route2.jumps);
  const start = edge.direction === "both" ? reverseArrow(points2) : joined ? "" : `<rect x="${x - 2.5}" y="${y - 2.5}" width="5" height="5" fill="${color.background}" stroke="${ink}" stroke-width="1.5"/>`;
  return `<g data-edge="${xml(edge.id)}" fill="${ink}">
    <title>${xml(edge.from)} ${arrow(edge)} ${xml(edge.to)}${edge.label ? " \xB7 " + xml(edge.label) : ""}</title>
    ${wire(route2, path2, ink, color, marked)}
    ${start}
    <path d="M0 0L-11 -5.5V5.5Z" transform="translate(${endX} ${endY}) rotate(${angle})"/>
   ${waypoint(route2, color)}
  </g>`;
}
function grid(width, height, color) {
  const step = Math.max(24, Math.ceil(Math.max(width, height) / 200));
  const lines2 = [];
  const ticks = [];
  const cx = width / 2;
  const cy = (height + 56) / 2;
  for (let i = -Math.floor(cx / step); i <= cx / step; i++) {
    const x = cx + i * step;
    lines2.push(`M${x} 56V${height}`);
    if (x < 32 || x > width - 32) {
      continue;
    }
    const length2 = i % 5 === 0 ? 9 : 4;
    ticks.push(`M${x} 56v${length2}M${x} ${height}v-${length2}`);
  }
  const rows = Math.floor((cy - 56) / step);
  for (let i = -rows; i <= rows; i++) {
    const y = cy + i * step;
    lines2.push(`M0 ${y}H${width}`);
    if (y < 88 || y > height - 32) {
      continue;
    }
    const length2 = i % 5 === 0 ? 9 : 4;
    ticks.push(`M0 ${y}h${length2}M${width} ${y}h-${length2}`);
  }
  return `<g aria-hidden="true" fill="none">
    <path d="${lines2.join("")}" stroke="${color.grid}" stroke-opacity=".27"/>
    <path d="${ticks.join("")}" stroke="${color.muted}" stroke-opacity=".6"/>
    <path d="M10 79v-13h13M${width - 23} 66h13v13M10 ${height - 23}v13h13M${width - 23} ${height - 10}h13v-13" stroke="${color.muted}" stroke-width="1.5"/>
    <path d="M${cx - 5} 56h10l-5 7ZM${cx - 5} ${height}h10l-5 -7Z" fill="${color.accent}"/>
  </g>`;
}
function renderSvg(input2, options2 = {}) {
  return draw(defineDiagram(input2), options2);
}
function diagramCounts(diagram2) {
  const nodes = diagram2.nodes.length;
  const links2 = diagram2.edges.length;
  return `${nodes} NODE${nodes === 1 ? "" : "S"}   /   ${links2} LINK${links2 === 1 ? "" : "S"}`;
}
function titleBlock(diagram2, width, color) {
  const title = xml(diagram2.title);
  const idWidth = textWidth(diagram2.id, 13) + 32;
  const keyX = width - idWidth;
  const counts = diagramCounts(diagram2);
  const showCounts = keyX > textWidth(diagram2.title, 20) + textWidth(counts, 12) + 112;
  const id2 = xml(diagram2.id);
  return `<rect width="100%" height="56" fill="${color.header}"/>
  <path d="M0 56H${width}" stroke="${color.grid}"/>
  <path d="M22 38l7 -20h6l-7 20Z" fill="${color.stripe}"/>
  <path d="M31 38l7 -20h6l-7 20Z" fill="${color.accent}"/>
  <path d="M40 38l7 -20h6l-7 20Z" fill="${color.gold}"/>
  <text x="66" y="35" font-size="20" font-weight="bold">${title}</text>
  ${showCounts ? `<text x="${keyX - 18}" y="33" font-family="monospace" font-size="12" fill="${color.muted}" text-anchor="end">${counts}</text>` : ""}
  <path d="M${keyX} 12H${width - 12}v32H${keyX + 6}l-6 -6Z" fill="${color.text}"/>
  <text x="${keyX + (idWidth - 12) / 2}" y="33" fill="${color.background}" font-family="monospace" font-weight="bold" font-size="13" text-anchor="middle">${id2}</text>`;
}
function focusTarget(diagram2, target, direction) {
  if (direction !== void 0 && target === void 0) {
    throw new RangeError("A dependency direction requires a target");
  }
  return target === void 0 ? void 0 : direction === void 0 ? neighborhood(diagram2, target) : dependencies(diagram2, target, direction);
}
function draw(diagram2, { theme = "mission-control", target, glyphs, notes = false, direction, layer = "map", traceId }, live, print, drawing = layout(diagram2)) {
  const focused = focusTarget(diagram2, target, direction);
  const marked = new Set(focused ? [...focused.nodes, ...focused.edges].map((item) => item.id) : []);
  const color = paletteForDrawing(theme, print);
  const trace = traceId === void 0 ? void 0 : traceTargets(diagram2, traceId);
  const { width, height, centers, routes, halfWidth, bands, bundles, columnsLayout } = drawing;
  const labels2 = placeLabels(routes, centers, halfWidth, width, height, live, (id3) => print?.collisions.add(id3), bands, print?.size);
  if (focused) {
    routes.sort((a, b) => Number(marked.has(a.edge.id)) - Number(marked.has(b.edge.id)));
  }
  const report = bridges(routes);
  if (print) {
    print.crossings = report;
  }
  const offset = headerOffset(live, print);
  const { height: sheetHeight, markup } = sheetIndex(diagram2, width, height, color, notes, target, direction);
  const footer = printLegend(diagram2, width, sheetHeight, color, print);
  const total = sheetHeight - offset + (footer ? 66 : 0);
  const title = xml(diagram2.title);
  const id2 = xml(diagram2.id);
  const description = describeDrawing(diagram2, target, direction);
  const { bodyWidth, bodyHeight, backgroundHeight, style, decoration } = frame(width, height, sheetHeight, total, color, print, columnsLayout, footer);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${bodyWidth}" height="${bodyHeight}" viewBox="0 ${offset} ${width} ${total}" role="img" aria-label="${title}" data-diagram="${id2}" font-family="Inter,Arial,sans-serif" fill="${color.text}">
  <title>${title}</title>
  <desc>${xml(description || diagram2.id)}</desc>
  ${style}
  <rect width="${width}" height="${backgroundHeight}" fill="${color.background}"/>
  ${decoration}
  ${offset ? "" : titleBlock(diagram2, width, color)}
  ${(print?.profile === "minimal" ? [] : bands).map(({ zone, x, y, width: w }) => `<g data-zone="${xml(zone)}">
    <rect x="${x + 16}" y="${y - 116}" width="${w - 32}" height="228" rx="5" fill="${color.header}" fill-opacity=".52" stroke="${color.muted}" stroke-dasharray="6 4"/>
    <text x="${x + 30}" y="${y - 93}" font-family="monospace" font-size="12" font-weight="bold" fill="${color.muted}">${xml(zone)}</text>
  </g>`).join("")}
  <g text-anchor="middle">
    ${routes.map((r) => edgeMarkup(r, color, (trace ?? marked).has(r.edge.id), !live && !trace && layer === "metrics" && aboveLimit(r.edge))).join("\n    ")}
    ${bundles.map((b) => bundleMarkup(b, color, trace ?? marked, print?.size)).join("")}
    ${diagram2.nodes.map((n) => nodeMarkup(n, centers.get(n.id), color, (trace ?? marked).has(n.id), n.id === target, glyphs && Object.hasOwn(glyphs, n.symbol) ? glyph(glyphs[n.symbol], theme) : void 0, print ? Math.min(20, print.size) : 16)).join("\n    ")}
    ${labels2.map((label) => labelMarkup(label, color, layer, live, trace, print?.size)).join("")}
  </g>
  ${markup}${footer}
</svg>`;
}
function arrow(edge) {
  return edge.direction === "both" ? "\u2194" : "\u2192";
}
function reverseArrow(points2) {
  const [x, y] = points2[0];
  const [u, v] = points2[1];
  const angle = y === v ? x > u ? 0 : 180 : y > v ? 90 : -90;
  return `<path d="M0 0L-11 -5.5V5.5Z" transform="translate(${x} ${y}) rotate(${angle})"/>`;
}
function roundedPath(points2, jumps) {
  let path2 = "M" + points2[0].join(" ");
  for (let i = 1; i < points2.length - 1; i++) {
    const [x, y] = points2[i], [a, b] = points2[i - 1], [c, d] = points2[i + 1];
    const r = Math.min(10, (Math.abs(x - a) + Math.abs(y - b)) / 2, (Math.abs(x - c) + Math.abs(y - d)) / 2);
    path2 += jumpPath(points2[i - 1], points2[i], jumps?.get(i - 1));
    path2 += ` L${x + Math.sign(a - x) * r} ${y + Math.sign(b - y) * r} Q${x} ${y} ${x + Math.sign(c - x) * r} ${y + Math.sign(d - y) * r}`;
  }
  path2 += jumpPath(points2.at(-2), points2.at(-1), jumps?.get(points2.length - 2));
  return path2 + " L" + points2.at(-1).join(" ");
}
function bundleMarkup(bundle, c, marked, size = 13) {
  const { label, start, joint, ends, incoming, ids } = bundle;
  const [x, y] = joint;
  const positions = ends.map((p) => p[1]).concat(y);
  const emphasized = ids.some((id2) => marked.has(id2));
  const ink = emphasized ? c.accent : c.trace;
  const room = Math.abs(x - start[0]) - 20;
  const natural = textWidth(label, size * 0.82);
  const fit = natural > room ? `textLength="${Math.max(natural * 0.8, room)}" lengthAdjust="spacingAndGlyphs"` : "";
  const branches = ends.map((end, i) => {
    const id2 = ids[i];
    return `<path data-delivery="${xml(id2)}" d="M${x} ${y}V${end[1]}" stroke="${marked.has(id2) ? c.accent : c.trace}" stroke-width="3" stroke-dasharray="7 5" visibility="${marked.has(id2) ? "visible" : "hidden"}"/>`;
  });
  return `<g data-bundle="${xml(label)}" fill="${ink}">
 <path d="M${start.join(" ")}H${x}" stroke="${ink}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>
 <path d="M${x} ${Math.min(...positions)}V${Math.max(...positions)}" stroke="${c.trace}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>
 ${branches.join("")}
 ${incoming ? reverseArrow([start, joint]) : ""}
 <circle cx="${x}" cy="${y}" r="5" stroke="${c.background}" stroke-width="1.5"/>
 <text ${fit} x="${(x + start[0]) / 2}" y="${y - 15}" font-size="${size}" fill="${c.text}" font-weight="bold" stroke="${c.background}" stroke-width="4" paint-order="stroke">${xml(label)}</text></g>`;
}
function traceTargets(diagram2, traceId) {
  const ids = /* @__PURE__ */ new Set();
  for (const edge of diagram2.edges) {
    if (edge.span?.traceId === traceId) {
      ids.add(edge.id);
      ids.add(edge.from);
      ids.add(edge.to);
    }
  }
  if (!ids.size) {
    throw new RangeError("Unknown trace in this view");
  }
  return ids;
}
function aboveLimit(edge) {
  const metric = edge.metric;
  return metric?.warningAbove !== void 0 && metric.values.at(-1) > metric.warningAbove;
}
function layerText(edge, layer, traceId) {
  if (traceId !== void 0) {
    return edge.span?.traceId === traceId ? edge.span.durationMs + " ms" : "";
  }
  if (layer === "notes") {
    return edge.annotation ?? "";
  }
  if (layer !== "metrics") {
    return "";
  }
  const metric = metricText(edge);
  if (metric) {
    return (aboveLimit(edge) ? "! " : "") + metric;
  }
  return edge.span ? edge.span.durationMs + " ms" : "";
}
function labelMarkup({ edge, x, y, text: text2, id: id2, noteWidth, marker }, c, layer, live, trace, size = 12) {
  const secondary = layerText(edge, layer, trace ? trace.has(id2) ? edge.span?.traceId : "" : void 0);
  if (!live && !text2 && !secondary) {
    return "";
  }
  const extra = live ? ' data-edge-label="' + xml(id2) + '"' : "";
  const ink = noteInk(c, edge, layer, trace);
  const dy = lineSpacing(!!live, size, !!text2);
  const noteX = x + Number(marker) * size * 0.64;
  const note = secondary ? `<tspan x="${noteX}" ${noteWidth ? 'textLength="' + noteWidth + '" lengthAdjust="spacingAndGlyphs"' : ""} dy="${dy}" fill="${ink}" font-family="DM Mono,monospace" font-weight="400" font-size="${size}">${xml(secondary)}</tspan>` : "";
  const icon = labelIcon(marker, layer, live, edge, noteX, y + dy, size, c, noteWidth);
  return `${icon}<text${extra} x="${x}" y="${y}" font-size="${Math.max(13, size)}" font-weight="bold" fill="${c.text}" stroke="${c.background}" stroke-width="5" paint-order="stroke">${xml(text2)}${live?.has(id2) ? "" : note}</text>`;
}
function describeDrawing(diagram2, target, direction) {
  return [
    ...target === void 0 ? [] : ["Highlighted " + target + (direction ? " \xB7 " + direction : "")],
    ...diagram2.nodes.map((n) => `${n.id}: ${n.label}${n.description ? " \u2014 " + n.description : ""}`),
    ...diagram2.edges.map((e) => `${e.from} ${arrow(e)} ${e.to}${e.label ? " (" + e.label + ")" : ""}${e.bundle ? " \xB7 " + e.bundle : ""}${e.kind ? " \xB7 " + e.kind : ""}${e.waypoint ? " \xB7 " + steps[e.waypoint] : ""}`)
  ].join(". ");
}
function printLegend(diagram2, width, height, color, print) {
  return print && print.profile !== "minimal" && diagram2.edges.length ? legend(diagram2, width, height, color) : "";
}
function frame(width, height, sheetHeight, total, color, print, columns, footer) {
  return {
    bodyWidth: print?.width ?? width,
    bodyHeight: Math.round(total * (print?.scale ?? 1)),
    backgroundHeight: sheetHeight + (footer ? 66 : 0),
    style: print && printFonts ? `<style>${printFonts}</style>` : "",
    decoration: print?.profile === "minimal" ? "" : grid(width, height, color) + headers(columns, color, height)
  };
}
function headerOffset(live, print) {
  return live || print?.profile === "minimal" ? 56 : 0;
}
function noteInk(c, edge, layer, trace) {
  return !trace && layer === "metrics" && aboveLimit(edge) ? c.warning : c.muted;
}
function paletteForDrawing(theme, print) {
  if (print?.profile === "minimal") {
    return { ...themes.manual, background: "#ffffff", header: "#ffffff" };
  }
  return print?.profile === "monochrome" ? paperPalette(themes.manual) : palette(theme);
}
function labelIcon(marker, layer, live, edge, x, y, size, color, noteWidth) {
  if (!marker || !live && layer !== "notes") {
    return "";
  }
  return noteMarker(edge, x, y, live ? 16 : size, color, noteWidth);
}

// ../renderer/dist/inspect.js
function routeIssues(routes, crossings) {
  const issues = [];
  for (const { edge, step } of routes) {
    if (edge.waypoint && !step) {
      issues.push({ code: "WAYPOINT_COLLISION", edges: [edge.id] });
    }
  }
  for (const edges of crossings.values()) {
    issues.push({ code: "EDGE_CROSSING", edges });
  }
  return issues;
}
function inspectDiagram(input2) {
  const { width, height, centers, routes, halfWidth, bands } = layout(defineDiagram(input2));
  const issues = [];
  placeLabels(routes, centers, halfWidth, width, height, void 0, (id2) => {
    issues.push({ code: "LABEL_COLLISION", edges: [id2] });
  }, bands);
  return issues.concat(routeIssues(routes, bridges(routes).all));
}

// ../renderer/dist/publication.js
function preparePublication(input2, options2 = {}, glyphs) {
  const diagram2 = printSource(defineDiagram(input2), options2.profile === "minimal");
  const drawing = layout(diagram2);
  const plan = printPlan(drawing.width, options2);
  const svg = draw(diagram2, { theme: "manual", layer: "notes", ...glyphs && { glyphs } }, void 0, plan, drawing);
  const hasLabels = diagram2.edges.some((e) => e.label || e.bundle || e.annotation);
  const pixels = (size) => Math.floor(100 * size * plan.scale) / 100;
  const issues = routeIssues(drawing.routes, plan.crossings.conflicts);
  for (const id2 of plan.collisions) {
    issues.push({ code: "LABEL_COLLISION", edges: [id2] });
  }
  const labelPx = hasLabels ? pixels(plan.size) : null;
  const review = {
    diagram: diagram2.id,
    profile: plan.profile,
    width: plan.width,
    optimized: plan.optimize,
    labelPx,
    originalLabelPx: hasLabels ? pixels(15) : null,
    minimumPx: 14,
    lineJumps: plan.crossings.bridged,
    issues,
    passed: (!hasLabels || plan.size * plan.scale >= 14) && issues.length === 0
  };
  return { svg, review };
}

// dist/validate.mjs
var validate_default = validate10;
var schema11 = { "$schema": "http://json-schema.org/draft-07/schema#", "title": "Relay project 1.0", "type": "object", "properties": { "$schema": { "type": "string", "pattern": "\\S", "description": "Optional schema path or URL for your editor. Relay uses its bundled schema." }, "version": { "const": "1.0" }, "theme": { "description": "Use manual for light pages and mission-control for dark displays.", "enum": ["manual", "mission-control"] }, "id": { "type": "string", "pattern": "\\S", "description": "Unique diagram ID. Use this ID to link to a detail view." }, "title": { "type": "string", "pattern": "\\S", "description": "Title shown in the header and navigation path." }, "layout": { "type": "object", "properties": { "mode": { "description": "Automatic fills empty cells. Manual requires every position.", "enum": ["automatic", "manual"] }, "direction": { "description": "Direction of automatic placement.", "enum": ["horizontal", "vertical"] } }, "required": [], "additionalProperties": false }, "nodes": { "type": "array", "minItems": 1, "items": { "$ref": "#/definitions/node" } }, "edges": { "type": "array", "items": { "$ref": "#/definitions/edge" } }, "details": { "type": "array", "items": { "type": "object", "properties": { "id": { "type": "string", "pattern": "\\S", "description": "Unique diagram ID. Use this ID to link to a detail view." }, "title": { "type": "string", "pattern": "\\S", "description": "Title shown in the header and navigation path." }, "layout": { "type": "object", "properties": { "mode": { "description": "Automatic fills empty cells. Manual requires every position.", "enum": ["automatic", "manual"] }, "direction": { "description": "Direction of automatic placement.", "enum": ["horizontal", "vertical"] } }, "required": [], "additionalProperties": false }, "nodes": { "type": "array", "minItems": 1, "items": { "$ref": "#/definitions/node" } }, "edges": { "type": "array", "items": { "$ref": "#/definitions/edge" } } }, "required": ["id", "title", "nodes", "edges"], "additionalProperties": false } } }, "required": ["version", "id", "title", "nodes", "edges"], "additionalProperties": false, "definitions": { "node": { "type": "object", "properties": { "id": { "type": "string", "pattern": "\\S", "description": "Unique component ID in this diagram." }, "label": { "type": "string", "pattern": "\\S", "description": "Short display name below the symbol." }, "symbol": { "description": "Built-in symbol ID. Use relay symbols search to find one.", "enum": ["antenna", "server", "processor", "queue", "monitor", "external", "satellite", "balancer", "cloud", "container", "database", "bucket", "bus", "collector", "cache", "gateway", "traces", "logs", "metrics", "storage", "rover", "observatory", "telescope", "station", "capsule", "lander", "planet", "orbit", "router", "switch", "wifi", "dns", "proxy", "cdn", "rack", "cluster", "pod", "vm", "gpu", "memory", "edge", "browser", "laptop", "phone", "tablet", "terminal", "user", "team", "kiosk", "watch", "disk", "tape", "folder", "file", "backup", "warehouse", "table", "graph", "document", "vector", "timeseries", "lake", "stream", "index", "shard", "replica", "topic", "broker", "mail", "webhook", "pubsub", "retry", "deadletter", "batch", "api", "function", "worker", "scheduler", "microservice", "mesh", "workflow", "search", "payment", "notification", "firewall", "lock", "key", "vault", "certificate", "shield", "identity", "fingerprint", "token", "vpn", "profiles", "alert", "dashboard", "gauge", "heartbeat", "events", "receiver", "exporter", "sampler", "filter", "transform", "aggregate", "buffer", "enrich", "route", "pipeline", "git", "branch", "build", "test", "deploy", "package", "registry", "config", "code", "flag", "factory", "pump", "valve", "tank", "motor", "fan", "power", "battery", "solar", "transformer", "sensor", "temperature", "pressure", "flow", "meter", "camera", "radar", "gps", "tower", "humidity", "model", "agent", "inference", "embedding", "dataset", "training", "prompt", "context", "tool", "chatbot", "breaker", "timeout", "limiter", "failover", "redundancy", "health", "scale", "snapshot", "incident", "maintenance", "region", "zone", "datacenter", "subnet", "ingress", "egress", "peering", "tunnel", "endpoint", "private", "drone", "aircraft", "vessel", "truck", "train", "car", "depot", "port", "beacon", "conveyor", "counter", "histogram", "latency", "throughput", "percentile", "budget", "span", "exemplar", "baggage", "heatmap", "probe", "correlation", "redaction", "scraper", "detector", "connector", "tailsample", "annotation", "breakpoint", "audit", "namespace", "controlplane", "sidecar", "replicaset", "daemon", "job", "autoscaler", "volume", "rollout", "operator", "fanout", "fanin", "saga", "outbox", "inbox", "dedup", "partition", "quorum", "backoff", "mirror", "ethernet", "fiber", "modem", "bridge", "repeater", "patch", "socket", "nat", "uplink", "downlink", "board", "resistor", "capacitor", "oscillator", "diode", "led", "relay", "fuse", "usb", "accelerator", "plc", "hmi", "actuator", "robot", "encoder", "joystick", "scanner", "hopper", "crane", "drive", "wind", "generator", "grid", "ups", "charger", "substation", "inverter", "hydro", "fuel", "ground", "cooling", "radiator", "chiller", "vent", "heater", "rain", "anemometer", "air", "leak", "thermostat", "microscope", "flask", "spectrometer", "sample", "waveform", "magnet", "lens", "prism", "experiment", "calibration", "earth", "moon", "sun", "comet", "constellation", "eclipse", "galaxy", "horizon", "observations", "array", "console", "radome", "payload", "habitat", "airlock", "gyroscope", "recorder", "groundtrack", "waypoint", "chronometer"] }, "zone": { "type": "string", "pattern": "\\S", "description": "Named service or infrastructure boundary." }, "description": { "type": "string", "pattern": "\\S", "description": "Extra information for the reader." }, "detail": { "type": "string", "pattern": "\\S", "description": "ID of a diagram in the root details array." }, "at": { "description": "Optional fixed position [column, row], starting at zero.", "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer", "minimum": 0, "maximum": 9007199254740991 } } }, "required": ["id", "label", "symbol"], "additionalProperties": false }, "edge": { "type": "object", "properties": { "id": { "type": "string", "pattern": "\\S", "description": "Optional unique edge ID." }, "from": { "type": "string", "pattern": "\\S", "description": "Sending node ID." }, "to": { "type": "string", "pattern": "\\S", "description": "Receiving node ID." }, "label": { "type": "string", "pattern": "\\S", "description": "Protocol or action." }, "direction": { "enum": ["forward", "both"] }, "kind": { "enum": ["call", "event", "stream", "replication", "optional", "fallback"] }, "fromPort": { "enum": ["left", "right", "top", "bottom"] }, "toPort": { "enum": ["left", "right", "top", "bottom"] }, "waypoint": { "enum": ["encrypt", "authenticate", "compress", "transform", "retry", "decision"] }, "annotation": { "type": "string", "pattern": "\\S", "description": "Short note for the Notes layer." }, "marker": { "enum": ["lock", "clock", "refresh", "limit"] }, "bundle": { "type": "string", "pattern": "\\S", "description": "Shared event name. Use a common sender or receiver." }, "metric": { "type": "object", "properties": { "label": { "type": "string", "pattern": "\\S" }, "unit": { "type": "string", "pattern": "\\S" }, "values": { "type": "array", "items": { "type": "number" }, "minItems": 1, "maxItems": 256 }, "warningAbove": { "type": "number" }, "window": { "type": "string", "pattern": "\\S" } }, "required": ["label", "unit", "values"], "additionalProperties": false }, "span": { "type": "object", "properties": { "traceId": { "type": "string", "pattern": "\\S" }, "durationMs": { "type": "number", "minimum": 0 }, "log": { "type": "string", "pattern": "\\S" } }, "required": ["traceId", "durationMs"], "additionalProperties": false } }, "required": ["from", "to"], "additionalProperties": false } } };
var schema12 = { "type": "object", "properties": { "id": { "type": "string", "pattern": "\\S", "description": "Unique component ID in this diagram." }, "label": { "type": "string", "pattern": "\\S", "description": "Short display name below the symbol." }, "symbol": { "description": "Built-in symbol ID. Use relay symbols search to find one.", "enum": ["antenna", "server", "processor", "queue", "monitor", "external", "satellite", "balancer", "cloud", "container", "database", "bucket", "bus", "collector", "cache", "gateway", "traces", "logs", "metrics", "storage", "rover", "observatory", "telescope", "station", "capsule", "lander", "planet", "orbit", "router", "switch", "wifi", "dns", "proxy", "cdn", "rack", "cluster", "pod", "vm", "gpu", "memory", "edge", "browser", "laptop", "phone", "tablet", "terminal", "user", "team", "kiosk", "watch", "disk", "tape", "folder", "file", "backup", "warehouse", "table", "graph", "document", "vector", "timeseries", "lake", "stream", "index", "shard", "replica", "topic", "broker", "mail", "webhook", "pubsub", "retry", "deadletter", "batch", "api", "function", "worker", "scheduler", "microservice", "mesh", "workflow", "search", "payment", "notification", "firewall", "lock", "key", "vault", "certificate", "shield", "identity", "fingerprint", "token", "vpn", "profiles", "alert", "dashboard", "gauge", "heartbeat", "events", "receiver", "exporter", "sampler", "filter", "transform", "aggregate", "buffer", "enrich", "route", "pipeline", "git", "branch", "build", "test", "deploy", "package", "registry", "config", "code", "flag", "factory", "pump", "valve", "tank", "motor", "fan", "power", "battery", "solar", "transformer", "sensor", "temperature", "pressure", "flow", "meter", "camera", "radar", "gps", "tower", "humidity", "model", "agent", "inference", "embedding", "dataset", "training", "prompt", "context", "tool", "chatbot", "breaker", "timeout", "limiter", "failover", "redundancy", "health", "scale", "snapshot", "incident", "maintenance", "region", "zone", "datacenter", "subnet", "ingress", "egress", "peering", "tunnel", "endpoint", "private", "drone", "aircraft", "vessel", "truck", "train", "car", "depot", "port", "beacon", "conveyor", "counter", "histogram", "latency", "throughput", "percentile", "budget", "span", "exemplar", "baggage", "heatmap", "probe", "correlation", "redaction", "scraper", "detector", "connector", "tailsample", "annotation", "breakpoint", "audit", "namespace", "controlplane", "sidecar", "replicaset", "daemon", "job", "autoscaler", "volume", "rollout", "operator", "fanout", "fanin", "saga", "outbox", "inbox", "dedup", "partition", "quorum", "backoff", "mirror", "ethernet", "fiber", "modem", "bridge", "repeater", "patch", "socket", "nat", "uplink", "downlink", "board", "resistor", "capacitor", "oscillator", "diode", "led", "relay", "fuse", "usb", "accelerator", "plc", "hmi", "actuator", "robot", "encoder", "joystick", "scanner", "hopper", "crane", "drive", "wind", "generator", "grid", "ups", "charger", "substation", "inverter", "hydro", "fuel", "ground", "cooling", "radiator", "chiller", "vent", "heater", "rain", "anemometer", "air", "leak", "thermostat", "microscope", "flask", "spectrometer", "sample", "waveform", "magnet", "lens", "prism", "experiment", "calibration", "earth", "moon", "sun", "comet", "constellation", "eclipse", "galaxy", "horizon", "observations", "array", "console", "radome", "payload", "habitat", "airlock", "gyroscope", "recorder", "groundtrack", "waypoint", "chronometer"] }, "zone": { "type": "string", "pattern": "\\S", "description": "Named service or infrastructure boundary." }, "description": { "type": "string", "pattern": "\\S", "description": "Extra information for the reader." }, "detail": { "type": "string", "pattern": "\\S", "description": "ID of a diagram in the root details array." }, "at": { "description": "Optional fixed position [column, row], starting at zero.", "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "integer", "minimum": 0, "maximum": 9007199254740991 } } }, "required": ["id", "label", "symbol"], "additionalProperties": false };
var schema13 = { "type": "object", "properties": { "id": { "type": "string", "pattern": "\\S", "description": "Optional unique edge ID." }, "from": { "type": "string", "pattern": "\\S", "description": "Sending node ID." }, "to": { "type": "string", "pattern": "\\S", "description": "Receiving node ID." }, "label": { "type": "string", "pattern": "\\S", "description": "Protocol or action." }, "direction": { "enum": ["forward", "both"] }, "kind": { "enum": ["call", "event", "stream", "replication", "optional", "fallback"] }, "fromPort": { "enum": ["left", "right", "top", "bottom"] }, "toPort": { "enum": ["left", "right", "top", "bottom"] }, "waypoint": { "enum": ["encrypt", "authenticate", "compress", "transform", "retry", "decision"] }, "annotation": { "type": "string", "pattern": "\\S", "description": "Short note for the Notes layer." }, "marker": { "enum": ["lock", "clock", "refresh", "limit"] }, "bundle": { "type": "string", "pattern": "\\S", "description": "Shared event name. Use a common sender or receiver." }, "metric": { "type": "object", "properties": { "label": { "type": "string", "pattern": "\\S" }, "unit": { "type": "string", "pattern": "\\S" }, "values": { "type": "array", "items": { "type": "number" }, "minItems": 1, "maxItems": 256 }, "warningAbove": { "type": "number" }, "window": { "type": "string", "pattern": "\\S" } }, "required": ["label", "unit", "values"], "additionalProperties": false }, "span": { "type": "object", "properties": { "traceId": { "type": "string", "pattern": "\\S" }, "durationMs": { "type": "number", "minimum": 0 }, "log": { "type": "string", "pattern": "\\S" } }, "required": ["traceId", "durationMs"], "additionalProperties": false } }, "required": ["from", "to"], "additionalProperties": false };
var func0 = Object.prototype.hasOwnProperty;
var func32 = require_equal().default;
var pattern0 = new RegExp("\\S", "u");
function validate10(data2, { instancePath = "", parentData, parentDataProperty, rootData = data2 } = {}) {
  let vErrors = null;
  let errors = 0;
  if (errors === 0) {
    if (data2 && typeof data2 == "object" && !Array.isArray(data2)) {
      let missing0;
      if ((data2.version === void 0 || !func0.call(data2, "version")) && (missing0 = "version") || (data2.id === void 0 || !func0.call(data2, "id")) && (missing0 = "id") || (data2.title === void 0 || !func0.call(data2, "title")) && (missing0 = "title") || (data2.nodes === void 0 || !func0.call(data2, "nodes")) && (missing0 = "nodes") || (data2.edges === void 0 || !func0.call(data2, "edges")) && (missing0 = "edges")) {
        validate10.errors = [{ instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: missing0 }, message: "must have required property '" + missing0 + "'" }];
        return false;
      } else {
        const _errs1 = errors;
        for (const key0 of Object.keys(data2)) {
          if (!func0.call(schema11.properties, key0)) {
            validate10.errors = [{ instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" }];
            return false;
            break;
          }
        }
        if (_errs1 === errors) {
          if (data2.$schema !== void 0 && func0.call(data2, "$schema")) {
            let data0 = data2.$schema;
            const _errs2 = errors;
            if (errors === _errs2) {
              if (typeof data0 === "string") {
                if (!pattern0.test(data0)) {
                  validate10.errors = [{ instancePath: instancePath + "/$schema", schemaPath: "#/properties/%24schema/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                  return false;
                }
              } else {
                validate10.errors = [{ instancePath: instancePath + "/$schema", schemaPath: "#/properties/%24schema/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                return false;
              }
            }
            var valid0 = _errs2 === errors;
          } else {
            var valid0 = true;
          }
          if (valid0) {
            if (data2.version !== void 0 && func0.call(data2, "version")) {
              const _errs4 = errors;
              if ("1.0" !== data2.version) {
                validate10.errors = [{ instancePath: instancePath + "/version", schemaPath: "#/properties/version/const", keyword: "const", params: { allowedValue: "1.0" }, message: "must be equal to constant" }];
                return false;
              }
              var valid0 = _errs4 === errors;
            } else {
              var valid0 = true;
            }
            if (valid0) {
              if (data2.theme !== void 0 && func0.call(data2, "theme")) {
                let data22 = data2.theme;
                const _errs5 = errors;
                if (!(data22 === "manual" || data22 === "mission-control")) {
                  validate10.errors = [{ instancePath: instancePath + "/theme", schemaPath: "#/properties/theme/enum", keyword: "enum", params: { allowedValues: schema11.properties.theme.enum }, message: "must be equal to one of the allowed values" }];
                  return false;
                }
                var valid0 = _errs5 === errors;
              } else {
                var valid0 = true;
              }
              if (valid0) {
                if (data2.id !== void 0 && func0.call(data2, "id")) {
                  let data3 = data2.id;
                  const _errs6 = errors;
                  if (errors === _errs6) {
                    if (typeof data3 === "string") {
                      if (!pattern0.test(data3)) {
                        validate10.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                        return false;
                      }
                    } else {
                      validate10.errors = [{ instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                      return false;
                    }
                  }
                  var valid0 = _errs6 === errors;
                } else {
                  var valid0 = true;
                }
                if (valid0) {
                  if (data2.title !== void 0 && func0.call(data2, "title")) {
                    let data4 = data2.title;
                    const _errs8 = errors;
                    if (errors === _errs8) {
                      if (typeof data4 === "string") {
                        if (!pattern0.test(data4)) {
                          validate10.errors = [{ instancePath: instancePath + "/title", schemaPath: "#/properties/title/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                          return false;
                        }
                      } else {
                        validate10.errors = [{ instancePath: instancePath + "/title", schemaPath: "#/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                        return false;
                      }
                    }
                    var valid0 = _errs8 === errors;
                  } else {
                    var valid0 = true;
                  }
                  if (valid0) {
                    if (data2.layout !== void 0 && func0.call(data2, "layout")) {
                      let data5 = data2.layout;
                      const _errs10 = errors;
                      if (errors === _errs10) {
                        if (data5 && typeof data5 == "object" && !Array.isArray(data5)) {
                          const _errs12 = errors;
                          for (const key1 of Object.keys(data5)) {
                            if (!(key1 === "mode" || key1 === "direction")) {
                              validate10.errors = [{ instancePath: instancePath + "/layout", schemaPath: "#/properties/layout/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" }];
                              return false;
                              break;
                            }
                          }
                          if (_errs12 === errors) {
                            if (data5.mode !== void 0 && func0.call(data5, "mode")) {
                              let data6 = data5.mode;
                              const _errs13 = errors;
                              if (!(data6 === "automatic" || data6 === "manual")) {
                                validate10.errors = [{ instancePath: instancePath + "/layout/mode", schemaPath: "#/properties/layout/properties/mode/enum", keyword: "enum", params: { allowedValues: schema11.properties.layout.properties.mode.enum }, message: "must be equal to one of the allowed values" }];
                                return false;
                              }
                              var valid1 = _errs13 === errors;
                            } else {
                              var valid1 = true;
                            }
                            if (valid1) {
                              if (data5.direction !== void 0 && func0.call(data5, "direction")) {
                                let data7 = data5.direction;
                                const _errs14 = errors;
                                if (!(data7 === "horizontal" || data7 === "vertical")) {
                                  validate10.errors = [{ instancePath: instancePath + "/layout/direction", schemaPath: "#/properties/layout/properties/direction/enum", keyword: "enum", params: { allowedValues: schema11.properties.layout.properties.direction.enum }, message: "must be equal to one of the allowed values" }];
                                  return false;
                                }
                                var valid1 = _errs14 === errors;
                              } else {
                                var valid1 = true;
                              }
                            }
                          }
                        } else {
                          validate10.errors = [{ instancePath: instancePath + "/layout", schemaPath: "#/properties/layout/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                          return false;
                        }
                      }
                      var valid0 = _errs10 === errors;
                    } else {
                      var valid0 = true;
                    }
                    if (valid0) {
                      if (data2.nodes !== void 0 && func0.call(data2, "nodes")) {
                        let data8 = data2.nodes;
                        const _errs15 = errors;
                        if (errors === _errs15) {
                          if (Array.isArray(data8)) {
                            if (data8.length < 1) {
                              validate10.errors = [{ instancePath: instancePath + "/nodes", schemaPath: "#/properties/nodes/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                              return false;
                            } else {
                              var valid2 = true;
                              const len0 = data8.length;
                              for (let i0 = 0; i0 < len0; i0++) {
                                let data9 = data8[i0];
                                const _errs17 = errors;
                                const _errs18 = errors;
                                if (errors === _errs18) {
                                  if (data9 && typeof data9 == "object" && !Array.isArray(data9)) {
                                    let missing1;
                                    if ((data9.id === void 0 || !func0.call(data9, "id")) && (missing1 = "id") || (data9.label === void 0 || !func0.call(data9, "label")) && (missing1 = "label") || (data9.symbol === void 0 || !func0.call(data9, "symbol")) && (missing1 = "symbol")) {
                                      validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0, schemaPath: "#/definitions/node/required", keyword: "required", params: { missingProperty: missing1 }, message: "must have required property '" + missing1 + "'" }];
                                      return false;
                                    } else {
                                      const _errs20 = errors;
                                      for (const key2 of Object.keys(data9)) {
                                        if (!(key2 === "id" || key2 === "label" || key2 === "symbol" || key2 === "zone" || key2 === "description" || key2 === "detail" || key2 === "at")) {
                                          validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0, schemaPath: "#/definitions/node/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" }];
                                          return false;
                                          break;
                                        }
                                      }
                                      if (_errs20 === errors) {
                                        if (data9.id !== void 0 && func0.call(data9, "id")) {
                                          let data10 = data9.id;
                                          const _errs21 = errors;
                                          if (errors === _errs21) {
                                            if (typeof data10 === "string") {
                                              if (!pattern0.test(data10)) {
                                                validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/id", schemaPath: "#/definitions/node/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                return false;
                                              }
                                            } else {
                                              validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/id", schemaPath: "#/definitions/node/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                              return false;
                                            }
                                          }
                                          var valid4 = _errs21 === errors;
                                        } else {
                                          var valid4 = true;
                                        }
                                        if (valid4) {
                                          if (data9.label !== void 0 && func0.call(data9, "label")) {
                                            let data11 = data9.label;
                                            const _errs23 = errors;
                                            if (errors === _errs23) {
                                              if (typeof data11 === "string") {
                                                if (!pattern0.test(data11)) {
                                                  validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/label", schemaPath: "#/definitions/node/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                  return false;
                                                }
                                              } else {
                                                validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/label", schemaPath: "#/definitions/node/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                return false;
                                              }
                                            }
                                            var valid4 = _errs23 === errors;
                                          } else {
                                            var valid4 = true;
                                          }
                                          if (valid4) {
                                            if (data9.symbol !== void 0 && func0.call(data9, "symbol")) {
                                              const _errs25 = errors;
                                              let valid5;
                                              valid5 = false;
                                              for (const v0 of schema12.properties.symbol.enum) {
                                                if (func32(data9.symbol, v0)) {
                                                  valid5 = true;
                                                  break;
                                                }
                                              }
                                              if (!valid5) {
                                                validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/symbol", schemaPath: "#/definitions/node/properties/symbol/enum", keyword: "enum", params: { allowedValues: schema12.properties.symbol.enum }, message: "must be equal to one of the allowed values" }];
                                                return false;
                                              }
                                              var valid4 = _errs25 === errors;
                                            } else {
                                              var valid4 = true;
                                            }
                                            if (valid4) {
                                              if (data9.zone !== void 0 && func0.call(data9, "zone")) {
                                                let data13 = data9.zone;
                                                const _errs26 = errors;
                                                if (errors === _errs26) {
                                                  if (typeof data13 === "string") {
                                                    if (!pattern0.test(data13)) {
                                                      validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/zone", schemaPath: "#/definitions/node/properties/zone/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                      return false;
                                                    }
                                                  } else {
                                                    validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/zone", schemaPath: "#/definitions/node/properties/zone/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                    return false;
                                                  }
                                                }
                                                var valid4 = _errs26 === errors;
                                              } else {
                                                var valid4 = true;
                                              }
                                              if (valid4) {
                                                if (data9.description !== void 0 && func0.call(data9, "description")) {
                                                  let data14 = data9.description;
                                                  const _errs28 = errors;
                                                  if (errors === _errs28) {
                                                    if (typeof data14 === "string") {
                                                      if (!pattern0.test(data14)) {
                                                        validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/description", schemaPath: "#/definitions/node/properties/description/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                        return false;
                                                      }
                                                    } else {
                                                      validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/description", schemaPath: "#/definitions/node/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                      return false;
                                                    }
                                                  }
                                                  var valid4 = _errs28 === errors;
                                                } else {
                                                  var valid4 = true;
                                                }
                                                if (valid4) {
                                                  if (data9.detail !== void 0 && func0.call(data9, "detail")) {
                                                    let data15 = data9.detail;
                                                    const _errs30 = errors;
                                                    if (errors === _errs30) {
                                                      if (typeof data15 === "string") {
                                                        if (!pattern0.test(data15)) {
                                                          validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/detail", schemaPath: "#/definitions/node/properties/detail/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                          return false;
                                                        }
                                                      } else {
                                                        validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/detail", schemaPath: "#/definitions/node/properties/detail/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                        return false;
                                                      }
                                                    }
                                                    var valid4 = _errs30 === errors;
                                                  } else {
                                                    var valid4 = true;
                                                  }
                                                  if (valid4) {
                                                    if (data9.at !== void 0 && func0.call(data9, "at")) {
                                                      let data16 = data9.at;
                                                      const _errs32 = errors;
                                                      if (errors === _errs32) {
                                                        if (Array.isArray(data16)) {
                                                          if (data16.length > 2) {
                                                            validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at", schemaPath: "#/definitions/node/properties/at/maxItems", keyword: "maxItems", params: { limit: 2 }, message: "must NOT have more than 2 items" }];
                                                            return false;
                                                          } else {
                                                            if (data16.length < 2) {
                                                              validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at", schemaPath: "#/definitions/node/properties/at/minItems", keyword: "minItems", params: { limit: 2 }, message: "must NOT have fewer than 2 items" }];
                                                              return false;
                                                            } else {
                                                              var valid6 = true;
                                                              const len1 = data16.length;
                                                              for (let i1 = 0; i1 < len1; i1++) {
                                                                let data17 = data16[i1];
                                                                const _errs34 = errors;
                                                                if (!(typeof data17 == "number" && (!(data17 % 1) && !isNaN(data17)) && isFinite(data17))) {
                                                                  validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at/" + i1, schemaPath: "#/definitions/node/properties/at/items/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                  return false;
                                                                }
                                                                if (errors === _errs34) {
                                                                  if (typeof data17 == "number" && isFinite(data17)) {
                                                                    if (data17 > 9007199254740991 || isNaN(data17)) {
                                                                      validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at/" + i1, schemaPath: "#/definitions/node/properties/at/items/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" }];
                                                                      return false;
                                                                    } else {
                                                                      if (data17 < 0 || isNaN(data17)) {
                                                                        validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at/" + i1, schemaPath: "#/definitions/node/properties/at/items/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                                var valid6 = _errs34 === errors;
                                                                if (!valid6) {
                                                                  break;
                                                                }
                                                              }
                                                            }
                                                          }
                                                        } else {
                                                          validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0 + "/at", schemaPath: "#/definitions/node/properties/at/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                          return false;
                                                        }
                                                      }
                                                      var valid4 = _errs32 === errors;
                                                    } else {
                                                      var valid4 = true;
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  } else {
                                    validate10.errors = [{ instancePath: instancePath + "/nodes/" + i0, schemaPath: "#/definitions/node/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                    return false;
                                  }
                                }
                                var valid2 = _errs17 === errors;
                                if (!valid2) {
                                  break;
                                }
                              }
                            }
                          } else {
                            validate10.errors = [{ instancePath: instancePath + "/nodes", schemaPath: "#/properties/nodes/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                            return false;
                          }
                        }
                        var valid0 = _errs15 === errors;
                      } else {
                        var valid0 = true;
                      }
                      if (valid0) {
                        if (data2.edges !== void 0 && func0.call(data2, "edges")) {
                          let data18 = data2.edges;
                          const _errs36 = errors;
                          if (errors === _errs36) {
                            if (Array.isArray(data18)) {
                              var valid7 = true;
                              const len2 = data18.length;
                              for (let i2 = 0; i2 < len2; i2++) {
                                let data19 = data18[i2];
                                const _errs38 = errors;
                                const _errs39 = errors;
                                if (errors === _errs39) {
                                  if (data19 && typeof data19 == "object" && !Array.isArray(data19)) {
                                    let missing2;
                                    if ((data19.from === void 0 || !func0.call(data19, "from")) && (missing2 = "from") || (data19.to === void 0 || !func0.call(data19, "to")) && (missing2 = "to")) {
                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2, schemaPath: "#/definitions/edge/required", keyword: "required", params: { missingProperty: missing2 }, message: "must have required property '" + missing2 + "'" }];
                                      return false;
                                    } else {
                                      const _errs41 = errors;
                                      for (const key3 of Object.keys(data19)) {
                                        if (!func0.call(schema13.properties, key3)) {
                                          validate10.errors = [{ instancePath: instancePath + "/edges/" + i2, schemaPath: "#/definitions/edge/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" }];
                                          return false;
                                          break;
                                        }
                                      }
                                      if (_errs41 === errors) {
                                        if (data19.id !== void 0 && func0.call(data19, "id")) {
                                          let data20 = data19.id;
                                          const _errs42 = errors;
                                          if (errors === _errs42) {
                                            if (typeof data20 === "string") {
                                              if (!pattern0.test(data20)) {
                                                validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/id", schemaPath: "#/definitions/edge/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                return false;
                                              }
                                            } else {
                                              validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/id", schemaPath: "#/definitions/edge/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                              return false;
                                            }
                                          }
                                          var valid9 = _errs42 === errors;
                                        } else {
                                          var valid9 = true;
                                        }
                                        if (valid9) {
                                          if (data19.from !== void 0 && func0.call(data19, "from")) {
                                            let data21 = data19.from;
                                            const _errs44 = errors;
                                            if (errors === _errs44) {
                                              if (typeof data21 === "string") {
                                                if (!pattern0.test(data21)) {
                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/from", schemaPath: "#/definitions/edge/properties/from/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                  return false;
                                                }
                                              } else {
                                                validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/from", schemaPath: "#/definitions/edge/properties/from/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                return false;
                                              }
                                            }
                                            var valid9 = _errs44 === errors;
                                          } else {
                                            var valid9 = true;
                                          }
                                          if (valid9) {
                                            if (data19.to !== void 0 && func0.call(data19, "to")) {
                                              let data22 = data19.to;
                                              const _errs46 = errors;
                                              if (errors === _errs46) {
                                                if (typeof data22 === "string") {
                                                  if (!pattern0.test(data22)) {
                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/to", schemaPath: "#/definitions/edge/properties/to/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                    return false;
                                                  }
                                                } else {
                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/to", schemaPath: "#/definitions/edge/properties/to/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                  return false;
                                                }
                                              }
                                              var valid9 = _errs46 === errors;
                                            } else {
                                              var valid9 = true;
                                            }
                                            if (valid9) {
                                              if (data19.label !== void 0 && func0.call(data19, "label")) {
                                                let data23 = data19.label;
                                                const _errs48 = errors;
                                                if (errors === _errs48) {
                                                  if (typeof data23 === "string") {
                                                    if (!pattern0.test(data23)) {
                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/label", schemaPath: "#/definitions/edge/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                      return false;
                                                    }
                                                  } else {
                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/label", schemaPath: "#/definitions/edge/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                    return false;
                                                  }
                                                }
                                                var valid9 = _errs48 === errors;
                                              } else {
                                                var valid9 = true;
                                              }
                                              if (valid9) {
                                                if (data19.direction !== void 0 && func0.call(data19, "direction")) {
                                                  let data24 = data19.direction;
                                                  const _errs50 = errors;
                                                  if (!(data24 === "forward" || data24 === "both")) {
                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/direction", schemaPath: "#/definitions/edge/properties/direction/enum", keyword: "enum", params: { allowedValues: schema13.properties.direction.enum }, message: "must be equal to one of the allowed values" }];
                                                    return false;
                                                  }
                                                  var valid9 = _errs50 === errors;
                                                } else {
                                                  var valid9 = true;
                                                }
                                                if (valid9) {
                                                  if (data19.kind !== void 0 && func0.call(data19, "kind")) {
                                                    let data25 = data19.kind;
                                                    const _errs51 = errors;
                                                    if (!(data25 === "call" || data25 === "event" || data25 === "stream" || data25 === "replication" || data25 === "optional" || data25 === "fallback")) {
                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/kind", schemaPath: "#/definitions/edge/properties/kind/enum", keyword: "enum", params: { allowedValues: schema13.properties.kind.enum }, message: "must be equal to one of the allowed values" }];
                                                      return false;
                                                    }
                                                    var valid9 = _errs51 === errors;
                                                  } else {
                                                    var valid9 = true;
                                                  }
                                                  if (valid9) {
                                                    if (data19.fromPort !== void 0 && func0.call(data19, "fromPort")) {
                                                      let data26 = data19.fromPort;
                                                      const _errs52 = errors;
                                                      if (!(data26 === "left" || data26 === "right" || data26 === "top" || data26 === "bottom")) {
                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/fromPort", schemaPath: "#/definitions/edge/properties/fromPort/enum", keyword: "enum", params: { allowedValues: schema13.properties.fromPort.enum }, message: "must be equal to one of the allowed values" }];
                                                        return false;
                                                      }
                                                      var valid9 = _errs52 === errors;
                                                    } else {
                                                      var valid9 = true;
                                                    }
                                                    if (valid9) {
                                                      if (data19.toPort !== void 0 && func0.call(data19, "toPort")) {
                                                        let data27 = data19.toPort;
                                                        const _errs53 = errors;
                                                        if (!(data27 === "left" || data27 === "right" || data27 === "top" || data27 === "bottom")) {
                                                          validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/toPort", schemaPath: "#/definitions/edge/properties/toPort/enum", keyword: "enum", params: { allowedValues: schema13.properties.toPort.enum }, message: "must be equal to one of the allowed values" }];
                                                          return false;
                                                        }
                                                        var valid9 = _errs53 === errors;
                                                      } else {
                                                        var valid9 = true;
                                                      }
                                                      if (valid9) {
                                                        if (data19.waypoint !== void 0 && func0.call(data19, "waypoint")) {
                                                          let data28 = data19.waypoint;
                                                          const _errs54 = errors;
                                                          if (!(data28 === "encrypt" || data28 === "authenticate" || data28 === "compress" || data28 === "transform" || data28 === "retry" || data28 === "decision")) {
                                                            validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/waypoint", schemaPath: "#/definitions/edge/properties/waypoint/enum", keyword: "enum", params: { allowedValues: schema13.properties.waypoint.enum }, message: "must be equal to one of the allowed values" }];
                                                            return false;
                                                          }
                                                          var valid9 = _errs54 === errors;
                                                        } else {
                                                          var valid9 = true;
                                                        }
                                                        if (valid9) {
                                                          if (data19.annotation !== void 0 && func0.call(data19, "annotation")) {
                                                            let data29 = data19.annotation;
                                                            const _errs55 = errors;
                                                            if (errors === _errs55) {
                                                              if (typeof data29 === "string") {
                                                                if (!pattern0.test(data29)) {
                                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/annotation", schemaPath: "#/definitions/edge/properties/annotation/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                  return false;
                                                                }
                                                              } else {
                                                                validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/annotation", schemaPath: "#/definitions/edge/properties/annotation/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                return false;
                                                              }
                                                            }
                                                            var valid9 = _errs55 === errors;
                                                          } else {
                                                            var valid9 = true;
                                                          }
                                                          if (valid9) {
                                                            if (data19.marker !== void 0 && func0.call(data19, "marker")) {
                                                              let data30 = data19.marker;
                                                              const _errs57 = errors;
                                                              if (!(data30 === "lock" || data30 === "clock" || data30 === "refresh" || data30 === "limit")) {
                                                                validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/marker", schemaPath: "#/definitions/edge/properties/marker/enum", keyword: "enum", params: { allowedValues: schema13.properties.marker.enum }, message: "must be equal to one of the allowed values" }];
                                                                return false;
                                                              }
                                                              var valid9 = _errs57 === errors;
                                                            } else {
                                                              var valid9 = true;
                                                            }
                                                            if (valid9) {
                                                              if (data19.bundle !== void 0 && func0.call(data19, "bundle")) {
                                                                let data31 = data19.bundle;
                                                                const _errs58 = errors;
                                                                if (errors === _errs58) {
                                                                  if (typeof data31 === "string") {
                                                                    if (!pattern0.test(data31)) {
                                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/bundle", schemaPath: "#/definitions/edge/properties/bundle/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                      return false;
                                                                    }
                                                                  } else {
                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/bundle", schemaPath: "#/definitions/edge/properties/bundle/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                    return false;
                                                                  }
                                                                }
                                                                var valid9 = _errs58 === errors;
                                                              } else {
                                                                var valid9 = true;
                                                              }
                                                              if (valid9) {
                                                                if (data19.metric !== void 0 && func0.call(data19, "metric")) {
                                                                  let data32 = data19.metric;
                                                                  const _errs60 = errors;
                                                                  if (errors === _errs60) {
                                                                    if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
                                                                      let missing3;
                                                                      if ((data32.label === void 0 || !func0.call(data32, "label")) && (missing3 = "label") || (data32.unit === void 0 || !func0.call(data32, "unit")) && (missing3 = "unit") || (data32.values === void 0 || !func0.call(data32, "values")) && (missing3 = "values")) {
                                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric", schemaPath: "#/definitions/edge/properties/metric/required", keyword: "required", params: { missingProperty: missing3 }, message: "must have required property '" + missing3 + "'" }];
                                                                        return false;
                                                                      } else {
                                                                        const _errs62 = errors;
                                                                        for (const key4 of Object.keys(data32)) {
                                                                          if (!(key4 === "label" || key4 === "unit" || key4 === "values" || key4 === "warningAbove" || key4 === "window")) {
                                                                            validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric", schemaPath: "#/definitions/edge/properties/metric/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties" }];
                                                                            return false;
                                                                            break;
                                                                          }
                                                                        }
                                                                        if (_errs62 === errors) {
                                                                          if (data32.label !== void 0 && func0.call(data32, "label")) {
                                                                            let data33 = data32.label;
                                                                            const _errs63 = errors;
                                                                            if (errors === _errs63) {
                                                                              if (typeof data33 === "string") {
                                                                                if (!pattern0.test(data33)) {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/label", schemaPath: "#/definitions/edge/properties/metric/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                  return false;
                                                                                }
                                                                              } else {
                                                                                validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/label", schemaPath: "#/definitions/edge/properties/metric/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                return false;
                                                                              }
                                                                            }
                                                                            var valid10 = _errs63 === errors;
                                                                          } else {
                                                                            var valid10 = true;
                                                                          }
                                                                          if (valid10) {
                                                                            if (data32.unit !== void 0 && func0.call(data32, "unit")) {
                                                                              let data34 = data32.unit;
                                                                              const _errs65 = errors;
                                                                              if (errors === _errs65) {
                                                                                if (typeof data34 === "string") {
                                                                                  if (!pattern0.test(data34)) {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/unit", schemaPath: "#/definitions/edge/properties/metric/properties/unit/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                    return false;
                                                                                  }
                                                                                } else {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/unit", schemaPath: "#/definitions/edge/properties/metric/properties/unit/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                              var valid10 = _errs65 === errors;
                                                                            } else {
                                                                              var valid10 = true;
                                                                            }
                                                                            if (valid10) {
                                                                              if (data32.values !== void 0 && func0.call(data32, "values")) {
                                                                                let data35 = data32.values;
                                                                                const _errs67 = errors;
                                                                                if (errors === _errs67) {
                                                                                  if (Array.isArray(data35)) {
                                                                                    if (data35.length > 256) {
                                                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/maxItems", keyword: "maxItems", params: { limit: 256 }, message: "must NOT have more than 256 items" }];
                                                                                      return false;
                                                                                    } else {
                                                                                      if (data35.length < 1) {
                                                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                                                                        return false;
                                                                                      } else {
                                                                                        var valid11 = true;
                                                                                        const len3 = data35.length;
                                                                                        for (let i3 = 0; i3 < len3; i3++) {
                                                                                          let data36 = data35[i3];
                                                                                          const _errs69 = errors;
                                                                                          if (!(typeof data36 == "number" && isFinite(data36))) {
                                                                                            validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/values/" + i3, schemaPath: "#/definitions/edge/properties/metric/properties/values/items/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                            return false;
                                                                                          }
                                                                                          var valid11 = _errs69 === errors;
                                                                                          if (!valid11) {
                                                                                            break;
                                                                                          }
                                                                                        }
                                                                                      }
                                                                                    }
                                                                                  } else {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                                                    return false;
                                                                                  }
                                                                                }
                                                                                var valid10 = _errs67 === errors;
                                                                              } else {
                                                                                var valid10 = true;
                                                                              }
                                                                              if (valid10) {
                                                                                if (data32.warningAbove !== void 0 && func0.call(data32, "warningAbove")) {
                                                                                  let data37 = data32.warningAbove;
                                                                                  const _errs71 = errors;
                                                                                  if (!(typeof data37 == "number" && isFinite(data37))) {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/warningAbove", schemaPath: "#/definitions/edge/properties/metric/properties/warningAbove/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                    return false;
                                                                                  }
                                                                                  var valid10 = _errs71 === errors;
                                                                                } else {
                                                                                  var valid10 = true;
                                                                                }
                                                                                if (valid10) {
                                                                                  if (data32.window !== void 0 && func0.call(data32, "window")) {
                                                                                    let data38 = data32.window;
                                                                                    const _errs73 = errors;
                                                                                    if (errors === _errs73) {
                                                                                      if (typeof data38 === "string") {
                                                                                        if (!pattern0.test(data38)) {
                                                                                          validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/window", schemaPath: "#/definitions/edge/properties/metric/properties/window/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                          return false;
                                                                                        }
                                                                                      } else {
                                                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric/window", schemaPath: "#/definitions/edge/properties/metric/properties/window/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                        return false;
                                                                                      }
                                                                                    }
                                                                                    var valid10 = _errs73 === errors;
                                                                                  } else {
                                                                                    var valid10 = true;
                                                                                  }
                                                                                }
                                                                              }
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                    } else {
                                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/metric", schemaPath: "#/definitions/edge/properties/metric/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                      return false;
                                                                    }
                                                                  }
                                                                  var valid9 = _errs60 === errors;
                                                                } else {
                                                                  var valid9 = true;
                                                                }
                                                                if (valid9) {
                                                                  if (data19.span !== void 0 && func0.call(data19, "span")) {
                                                                    let data39 = data19.span;
                                                                    const _errs75 = errors;
                                                                    if (errors === _errs75) {
                                                                      if (data39 && typeof data39 == "object" && !Array.isArray(data39)) {
                                                                        let missing4;
                                                                        if ((data39.traceId === void 0 || !func0.call(data39, "traceId")) && (missing4 = "traceId") || (data39.durationMs === void 0 || !func0.call(data39, "durationMs")) && (missing4 = "durationMs")) {
                                                                          validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span", schemaPath: "#/definitions/edge/properties/span/required", keyword: "required", params: { missingProperty: missing4 }, message: "must have required property '" + missing4 + "'" }];
                                                                          return false;
                                                                        } else {
                                                                          const _errs77 = errors;
                                                                          for (const key5 of Object.keys(data39)) {
                                                                            if (!(key5 === "traceId" || key5 === "durationMs" || key5 === "log")) {
                                                                              validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span", schemaPath: "#/definitions/edge/properties/span/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties" }];
                                                                              return false;
                                                                              break;
                                                                            }
                                                                          }
                                                                          if (_errs77 === errors) {
                                                                            if (data39.traceId !== void 0 && func0.call(data39, "traceId")) {
                                                                              let data40 = data39.traceId;
                                                                              const _errs78 = errors;
                                                                              if (errors === _errs78) {
                                                                                if (typeof data40 === "string") {
                                                                                  if (!pattern0.test(data40)) {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/traceId", schemaPath: "#/definitions/edge/properties/span/properties/traceId/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                    return false;
                                                                                  }
                                                                                } else {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/traceId", schemaPath: "#/definitions/edge/properties/span/properties/traceId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                              var valid12 = _errs78 === errors;
                                                                            } else {
                                                                              var valid12 = true;
                                                                            }
                                                                            if (valid12) {
                                                                              if (data39.durationMs !== void 0 && func0.call(data39, "durationMs")) {
                                                                                let data41 = data39.durationMs;
                                                                                const _errs80 = errors;
                                                                                if (errors === _errs80) {
                                                                                  if (typeof data41 == "number" && isFinite(data41)) {
                                                                                    if (data41 < 0 || isNaN(data41)) {
                                                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/durationMs", schemaPath: "#/definitions/edge/properties/span/properties/durationMs/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                                      return false;
                                                                                    }
                                                                                  } else {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/durationMs", schemaPath: "#/definitions/edge/properties/span/properties/durationMs/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                    return false;
                                                                                  }
                                                                                }
                                                                                var valid12 = _errs80 === errors;
                                                                              } else {
                                                                                var valid12 = true;
                                                                              }
                                                                              if (valid12) {
                                                                                if (data39.log !== void 0 && func0.call(data39, "log")) {
                                                                                  let data42 = data39.log;
                                                                                  const _errs82 = errors;
                                                                                  if (errors === _errs82) {
                                                                                    if (typeof data42 === "string") {
                                                                                      if (!pattern0.test(data42)) {
                                                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/log", schemaPath: "#/definitions/edge/properties/span/properties/log/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                        return false;
                                                                                      }
                                                                                    } else {
                                                                                      validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span/log", schemaPath: "#/definitions/edge/properties/span/properties/log/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                      return false;
                                                                                    }
                                                                                  }
                                                                                  var valid12 = _errs82 === errors;
                                                                                } else {
                                                                                  var valid12 = true;
                                                                                }
                                                                              }
                                                                            }
                                                                          }
                                                                        }
                                                                      } else {
                                                                        validate10.errors = [{ instancePath: instancePath + "/edges/" + i2 + "/span", schemaPath: "#/definitions/edge/properties/span/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                    var valid9 = _errs75 === errors;
                                                                  } else {
                                                                    var valid9 = true;
                                                                  }
                                                                }
                                                              }
                                                            }
                                                          }
                                                        }
                                                      }
                                                    }
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  } else {
                                    validate10.errors = [{ instancePath: instancePath + "/edges/" + i2, schemaPath: "#/definitions/edge/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                    return false;
                                  }
                                }
                                var valid7 = _errs38 === errors;
                                if (!valid7) {
                                  break;
                                }
                              }
                            } else {
                              validate10.errors = [{ instancePath: instancePath + "/edges", schemaPath: "#/properties/edges/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                              return false;
                            }
                          }
                          var valid0 = _errs36 === errors;
                        } else {
                          var valid0 = true;
                        }
                        if (valid0) {
                          if (data2.details !== void 0 && func0.call(data2, "details")) {
                            let data43 = data2.details;
                            const _errs84 = errors;
                            if (errors === _errs84) {
                              if (Array.isArray(data43)) {
                                var valid13 = true;
                                const len4 = data43.length;
                                for (let i4 = 0; i4 < len4; i4++) {
                                  let data44 = data43[i4];
                                  const _errs86 = errors;
                                  if (errors === _errs86) {
                                    if (data44 && typeof data44 == "object" && !Array.isArray(data44)) {
                                      let missing5;
                                      if ((data44.id === void 0 || !func0.call(data44, "id")) && (missing5 = "id") || (data44.title === void 0 || !func0.call(data44, "title")) && (missing5 = "title") || (data44.nodes === void 0 || !func0.call(data44, "nodes")) && (missing5 = "nodes") || (data44.edges === void 0 || !func0.call(data44, "edges")) && (missing5 = "edges")) {
                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4, schemaPath: "#/properties/details/items/required", keyword: "required", params: { missingProperty: missing5 }, message: "must have required property '" + missing5 + "'" }];
                                        return false;
                                      } else {
                                        const _errs88 = errors;
                                        for (const key6 of Object.keys(data44)) {
                                          if (!(key6 === "id" || key6 === "title" || key6 === "layout" || key6 === "nodes" || key6 === "edges")) {
                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4, schemaPath: "#/properties/details/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" }];
                                            return false;
                                            break;
                                          }
                                        }
                                        if (_errs88 === errors) {
                                          if (data44.id !== void 0 && func0.call(data44, "id")) {
                                            let data45 = data44.id;
                                            const _errs89 = errors;
                                            if (errors === _errs89) {
                                              if (typeof data45 === "string") {
                                                if (!pattern0.test(data45)) {
                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/id", schemaPath: "#/properties/details/items/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                  return false;
                                                }
                                              } else {
                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/id", schemaPath: "#/properties/details/items/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                return false;
                                              }
                                            }
                                            var valid14 = _errs89 === errors;
                                          } else {
                                            var valid14 = true;
                                          }
                                          if (valid14) {
                                            if (data44.title !== void 0 && func0.call(data44, "title")) {
                                              let data46 = data44.title;
                                              const _errs91 = errors;
                                              if (errors === _errs91) {
                                                if (typeof data46 === "string") {
                                                  if (!pattern0.test(data46)) {
                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/title", schemaPath: "#/properties/details/items/properties/title/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                    return false;
                                                  }
                                                } else {
                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/title", schemaPath: "#/properties/details/items/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                  return false;
                                                }
                                              }
                                              var valid14 = _errs91 === errors;
                                            } else {
                                              var valid14 = true;
                                            }
                                            if (valid14) {
                                              if (data44.layout !== void 0 && func0.call(data44, "layout")) {
                                                let data47 = data44.layout;
                                                const _errs93 = errors;
                                                if (errors === _errs93) {
                                                  if (data47 && typeof data47 == "object" && !Array.isArray(data47)) {
                                                    const _errs95 = errors;
                                                    for (const key7 of Object.keys(data47)) {
                                                      if (!(key7 === "mode" || key7 === "direction")) {
                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/layout", schemaPath: "#/properties/details/items/properties/layout/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key7 }, message: "must NOT have additional properties" }];
                                                        return false;
                                                        break;
                                                      }
                                                    }
                                                    if (_errs95 === errors) {
                                                      if (data47.mode !== void 0 && func0.call(data47, "mode")) {
                                                        let data48 = data47.mode;
                                                        const _errs96 = errors;
                                                        if (!(data48 === "automatic" || data48 === "manual")) {
                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/layout/mode", schemaPath: "#/properties/details/items/properties/layout/properties/mode/enum", keyword: "enum", params: { allowedValues: schema11.properties.details.items.properties.layout.properties.mode.enum }, message: "must be equal to one of the allowed values" }];
                                                          return false;
                                                        }
                                                        var valid15 = _errs96 === errors;
                                                      } else {
                                                        var valid15 = true;
                                                      }
                                                      if (valid15) {
                                                        if (data47.direction !== void 0 && func0.call(data47, "direction")) {
                                                          let data49 = data47.direction;
                                                          const _errs97 = errors;
                                                          if (!(data49 === "horizontal" || data49 === "vertical")) {
                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/layout/direction", schemaPath: "#/properties/details/items/properties/layout/properties/direction/enum", keyword: "enum", params: { allowedValues: schema11.properties.details.items.properties.layout.properties.direction.enum }, message: "must be equal to one of the allowed values" }];
                                                            return false;
                                                          }
                                                          var valid15 = _errs97 === errors;
                                                        } else {
                                                          var valid15 = true;
                                                        }
                                                      }
                                                    }
                                                  } else {
                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/layout", schemaPath: "#/properties/details/items/properties/layout/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                    return false;
                                                  }
                                                }
                                                var valid14 = _errs93 === errors;
                                              } else {
                                                var valid14 = true;
                                              }
                                              if (valid14) {
                                                if (data44.nodes !== void 0 && func0.call(data44, "nodes")) {
                                                  let data50 = data44.nodes;
                                                  const _errs98 = errors;
                                                  if (errors === _errs98) {
                                                    if (Array.isArray(data50)) {
                                                      if (data50.length < 1) {
                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes", schemaPath: "#/properties/details/items/properties/nodes/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                                        return false;
                                                      } else {
                                                        var valid16 = true;
                                                        const len5 = data50.length;
                                                        for (let i5 = 0; i5 < len5; i5++) {
                                                          let data51 = data50[i5];
                                                          const _errs100 = errors;
                                                          const _errs101 = errors;
                                                          if (errors === _errs101) {
                                                            if (data51 && typeof data51 == "object" && !Array.isArray(data51)) {
                                                              let missing6;
                                                              if ((data51.id === void 0 || !func0.call(data51, "id")) && (missing6 = "id") || (data51.label === void 0 || !func0.call(data51, "label")) && (missing6 = "label") || (data51.symbol === void 0 || !func0.call(data51, "symbol")) && (missing6 = "symbol")) {
                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5, schemaPath: "#/definitions/node/required", keyword: "required", params: { missingProperty: missing6 }, message: "must have required property '" + missing6 + "'" }];
                                                                return false;
                                                              } else {
                                                                const _errs103 = errors;
                                                                for (const key8 of Object.keys(data51)) {
                                                                  if (!(key8 === "id" || key8 === "label" || key8 === "symbol" || key8 === "zone" || key8 === "description" || key8 === "detail" || key8 === "at")) {
                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5, schemaPath: "#/definitions/node/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key8 }, message: "must NOT have additional properties" }];
                                                                    return false;
                                                                    break;
                                                                  }
                                                                }
                                                                if (_errs103 === errors) {
                                                                  if (data51.id !== void 0 && func0.call(data51, "id")) {
                                                                    let data52 = data51.id;
                                                                    const _errs104 = errors;
                                                                    if (errors === _errs104) {
                                                                      if (typeof data52 === "string") {
                                                                        if (!pattern0.test(data52)) {
                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/id", schemaPath: "#/definitions/node/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                          return false;
                                                                        }
                                                                      } else {
                                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/id", schemaPath: "#/definitions/node/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                    var valid18 = _errs104 === errors;
                                                                  } else {
                                                                    var valid18 = true;
                                                                  }
                                                                  if (valid18) {
                                                                    if (data51.label !== void 0 && func0.call(data51, "label")) {
                                                                      let data53 = data51.label;
                                                                      const _errs106 = errors;
                                                                      if (errors === _errs106) {
                                                                        if (typeof data53 === "string") {
                                                                          if (!pattern0.test(data53)) {
                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/label", schemaPath: "#/definitions/node/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                            return false;
                                                                          }
                                                                        } else {
                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/label", schemaPath: "#/definitions/node/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                          return false;
                                                                        }
                                                                      }
                                                                      var valid18 = _errs106 === errors;
                                                                    } else {
                                                                      var valid18 = true;
                                                                    }
                                                                    if (valid18) {
                                                                      if (data51.symbol !== void 0 && func0.call(data51, "symbol")) {
                                                                        const _errs108 = errors;
                                                                        let valid19;
                                                                        valid19 = false;
                                                                        for (const v1 of schema12.properties.symbol.enum) {
                                                                          if (func32(data51.symbol, v1)) {
                                                                            valid19 = true;
                                                                            break;
                                                                          }
                                                                        }
                                                                        if (!valid19) {
                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/symbol", schemaPath: "#/definitions/node/properties/symbol/enum", keyword: "enum", params: { allowedValues: schema12.properties.symbol.enum }, message: "must be equal to one of the allowed values" }];
                                                                          return false;
                                                                        }
                                                                        var valid18 = _errs108 === errors;
                                                                      } else {
                                                                        var valid18 = true;
                                                                      }
                                                                      if (valid18) {
                                                                        if (data51.zone !== void 0 && func0.call(data51, "zone")) {
                                                                          let data55 = data51.zone;
                                                                          const _errs109 = errors;
                                                                          if (errors === _errs109) {
                                                                            if (typeof data55 === "string") {
                                                                              if (!pattern0.test(data55)) {
                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/zone", schemaPath: "#/definitions/node/properties/zone/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                return false;
                                                                              }
                                                                            } else {
                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/zone", schemaPath: "#/definitions/node/properties/zone/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                          var valid18 = _errs109 === errors;
                                                                        } else {
                                                                          var valid18 = true;
                                                                        }
                                                                        if (valid18) {
                                                                          if (data51.description !== void 0 && func0.call(data51, "description")) {
                                                                            let data56 = data51.description;
                                                                            const _errs111 = errors;
                                                                            if (errors === _errs111) {
                                                                              if (typeof data56 === "string") {
                                                                                if (!pattern0.test(data56)) {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/description", schemaPath: "#/definitions/node/properties/description/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                  return false;
                                                                                }
                                                                              } else {
                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/description", schemaPath: "#/definitions/node/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                return false;
                                                                              }
                                                                            }
                                                                            var valid18 = _errs111 === errors;
                                                                          } else {
                                                                            var valid18 = true;
                                                                          }
                                                                          if (valid18) {
                                                                            if (data51.detail !== void 0 && func0.call(data51, "detail")) {
                                                                              let data57 = data51.detail;
                                                                              const _errs113 = errors;
                                                                              if (errors === _errs113) {
                                                                                if (typeof data57 === "string") {
                                                                                  if (!pattern0.test(data57)) {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/detail", schemaPath: "#/definitions/node/properties/detail/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                    return false;
                                                                                  }
                                                                                } else {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/detail", schemaPath: "#/definitions/node/properties/detail/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                  return false;
                                                                                }
                                                                              }
                                                                              var valid18 = _errs113 === errors;
                                                                            } else {
                                                                              var valid18 = true;
                                                                            }
                                                                            if (valid18) {
                                                                              if (data51.at !== void 0 && func0.call(data51, "at")) {
                                                                                let data58 = data51.at;
                                                                                const _errs115 = errors;
                                                                                if (errors === _errs115) {
                                                                                  if (Array.isArray(data58)) {
                                                                                    if (data58.length > 2) {
                                                                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at", schemaPath: "#/definitions/node/properties/at/maxItems", keyword: "maxItems", params: { limit: 2 }, message: "must NOT have more than 2 items" }];
                                                                                      return false;
                                                                                    } else {
                                                                                      if (data58.length < 2) {
                                                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at", schemaPath: "#/definitions/node/properties/at/minItems", keyword: "minItems", params: { limit: 2 }, message: "must NOT have fewer than 2 items" }];
                                                                                        return false;
                                                                                      } else {
                                                                                        var valid20 = true;
                                                                                        const len6 = data58.length;
                                                                                        for (let i6 = 0; i6 < len6; i6++) {
                                                                                          let data59 = data58[i6];
                                                                                          const _errs117 = errors;
                                                                                          if (!(typeof data59 == "number" && (!(data59 % 1) && !isNaN(data59)) && isFinite(data59))) {
                                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at/" + i6, schemaPath: "#/definitions/node/properties/at/items/type", keyword: "type", params: { type: "integer" }, message: "must be integer" }];
                                                                                            return false;
                                                                                          }
                                                                                          if (errors === _errs117) {
                                                                                            if (typeof data59 == "number" && isFinite(data59)) {
                                                                                              if (data59 > 9007199254740991 || isNaN(data59)) {
                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at/" + i6, schemaPath: "#/definitions/node/properties/at/items/maximum", keyword: "maximum", params: { comparison: "<=", limit: 9007199254740991 }, message: "must be <= 9007199254740991" }];
                                                                                                return false;
                                                                                              } else {
                                                                                                if (data59 < 0 || isNaN(data59)) {
                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at/" + i6, schemaPath: "#/definitions/node/properties/at/items/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                                                  return false;
                                                                                                }
                                                                                              }
                                                                                            }
                                                                                          }
                                                                                          var valid20 = _errs117 === errors;
                                                                                          if (!valid20) {
                                                                                            break;
                                                                                          }
                                                                                        }
                                                                                      }
                                                                                    }
                                                                                  } else {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5 + "/at", schemaPath: "#/definitions/node/properties/at/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                                                    return false;
                                                                                  }
                                                                                }
                                                                                var valid18 = _errs115 === errors;
                                                                              } else {
                                                                                var valid18 = true;
                                                                              }
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                              }
                                                            } else {
                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes/" + i5, schemaPath: "#/definitions/node/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                              return false;
                                                            }
                                                          }
                                                          var valid16 = _errs100 === errors;
                                                          if (!valid16) {
                                                            break;
                                                          }
                                                        }
                                                      }
                                                    } else {
                                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/nodes", schemaPath: "#/properties/details/items/properties/nodes/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                      return false;
                                                    }
                                                  }
                                                  var valid14 = _errs98 === errors;
                                                } else {
                                                  var valid14 = true;
                                                }
                                                if (valid14) {
                                                  if (data44.edges !== void 0 && func0.call(data44, "edges")) {
                                                    let data60 = data44.edges;
                                                    const _errs119 = errors;
                                                    if (errors === _errs119) {
                                                      if (Array.isArray(data60)) {
                                                        var valid21 = true;
                                                        const len7 = data60.length;
                                                        for (let i7 = 0; i7 < len7; i7++) {
                                                          let data61 = data60[i7];
                                                          const _errs121 = errors;
                                                          const _errs122 = errors;
                                                          if (errors === _errs122) {
                                                            if (data61 && typeof data61 == "object" && !Array.isArray(data61)) {
                                                              let missing7;
                                                              if ((data61.from === void 0 || !func0.call(data61, "from")) && (missing7 = "from") || (data61.to === void 0 || !func0.call(data61, "to")) && (missing7 = "to")) {
                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7, schemaPath: "#/definitions/edge/required", keyword: "required", params: { missingProperty: missing7 }, message: "must have required property '" + missing7 + "'" }];
                                                                return false;
                                                              } else {
                                                                const _errs124 = errors;
                                                                for (const key9 of Object.keys(data61)) {
                                                                  if (!func0.call(schema13.properties, key9)) {
                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7, schemaPath: "#/definitions/edge/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key9 }, message: "must NOT have additional properties" }];
                                                                    return false;
                                                                    break;
                                                                  }
                                                                }
                                                                if (_errs124 === errors) {
                                                                  if (data61.id !== void 0 && func0.call(data61, "id")) {
                                                                    let data62 = data61.id;
                                                                    const _errs125 = errors;
                                                                    if (errors === _errs125) {
                                                                      if (typeof data62 === "string") {
                                                                        if (!pattern0.test(data62)) {
                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/id", schemaPath: "#/definitions/edge/properties/id/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                          return false;
                                                                        }
                                                                      } else {
                                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/id", schemaPath: "#/definitions/edge/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                        return false;
                                                                      }
                                                                    }
                                                                    var valid23 = _errs125 === errors;
                                                                  } else {
                                                                    var valid23 = true;
                                                                  }
                                                                  if (valid23) {
                                                                    if (data61.from !== void 0 && func0.call(data61, "from")) {
                                                                      let data63 = data61.from;
                                                                      const _errs127 = errors;
                                                                      if (errors === _errs127) {
                                                                        if (typeof data63 === "string") {
                                                                          if (!pattern0.test(data63)) {
                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/from", schemaPath: "#/definitions/edge/properties/from/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                            return false;
                                                                          }
                                                                        } else {
                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/from", schemaPath: "#/definitions/edge/properties/from/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                          return false;
                                                                        }
                                                                      }
                                                                      var valid23 = _errs127 === errors;
                                                                    } else {
                                                                      var valid23 = true;
                                                                    }
                                                                    if (valid23) {
                                                                      if (data61.to !== void 0 && func0.call(data61, "to")) {
                                                                        let data64 = data61.to;
                                                                        const _errs129 = errors;
                                                                        if (errors === _errs129) {
                                                                          if (typeof data64 === "string") {
                                                                            if (!pattern0.test(data64)) {
                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/to", schemaPath: "#/definitions/edge/properties/to/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                              return false;
                                                                            }
                                                                          } else {
                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/to", schemaPath: "#/definitions/edge/properties/to/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                            return false;
                                                                          }
                                                                        }
                                                                        var valid23 = _errs129 === errors;
                                                                      } else {
                                                                        var valid23 = true;
                                                                      }
                                                                      if (valid23) {
                                                                        if (data61.label !== void 0 && func0.call(data61, "label")) {
                                                                          let data65 = data61.label;
                                                                          const _errs131 = errors;
                                                                          if (errors === _errs131) {
                                                                            if (typeof data65 === "string") {
                                                                              if (!pattern0.test(data65)) {
                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/label", schemaPath: "#/definitions/edge/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                return false;
                                                                              }
                                                                            } else {
                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/label", schemaPath: "#/definitions/edge/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                              return false;
                                                                            }
                                                                          }
                                                                          var valid23 = _errs131 === errors;
                                                                        } else {
                                                                          var valid23 = true;
                                                                        }
                                                                        if (valid23) {
                                                                          if (data61.direction !== void 0 && func0.call(data61, "direction")) {
                                                                            let data66 = data61.direction;
                                                                            const _errs133 = errors;
                                                                            if (!(data66 === "forward" || data66 === "both")) {
                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/direction", schemaPath: "#/definitions/edge/properties/direction/enum", keyword: "enum", params: { allowedValues: schema13.properties.direction.enum }, message: "must be equal to one of the allowed values" }];
                                                                              return false;
                                                                            }
                                                                            var valid23 = _errs133 === errors;
                                                                          } else {
                                                                            var valid23 = true;
                                                                          }
                                                                          if (valid23) {
                                                                            if (data61.kind !== void 0 && func0.call(data61, "kind")) {
                                                                              let data67 = data61.kind;
                                                                              const _errs134 = errors;
                                                                              if (!(data67 === "call" || data67 === "event" || data67 === "stream" || data67 === "replication" || data67 === "optional" || data67 === "fallback")) {
                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/kind", schemaPath: "#/definitions/edge/properties/kind/enum", keyword: "enum", params: { allowedValues: schema13.properties.kind.enum }, message: "must be equal to one of the allowed values" }];
                                                                                return false;
                                                                              }
                                                                              var valid23 = _errs134 === errors;
                                                                            } else {
                                                                              var valid23 = true;
                                                                            }
                                                                            if (valid23) {
                                                                              if (data61.fromPort !== void 0 && func0.call(data61, "fromPort")) {
                                                                                let data68 = data61.fromPort;
                                                                                const _errs135 = errors;
                                                                                if (!(data68 === "left" || data68 === "right" || data68 === "top" || data68 === "bottom")) {
                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/fromPort", schemaPath: "#/definitions/edge/properties/fromPort/enum", keyword: "enum", params: { allowedValues: schema13.properties.fromPort.enum }, message: "must be equal to one of the allowed values" }];
                                                                                  return false;
                                                                                }
                                                                                var valid23 = _errs135 === errors;
                                                                              } else {
                                                                                var valid23 = true;
                                                                              }
                                                                              if (valid23) {
                                                                                if (data61.toPort !== void 0 && func0.call(data61, "toPort")) {
                                                                                  let data69 = data61.toPort;
                                                                                  const _errs136 = errors;
                                                                                  if (!(data69 === "left" || data69 === "right" || data69 === "top" || data69 === "bottom")) {
                                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/toPort", schemaPath: "#/definitions/edge/properties/toPort/enum", keyword: "enum", params: { allowedValues: schema13.properties.toPort.enum }, message: "must be equal to one of the allowed values" }];
                                                                                    return false;
                                                                                  }
                                                                                  var valid23 = _errs136 === errors;
                                                                                } else {
                                                                                  var valid23 = true;
                                                                                }
                                                                                if (valid23) {
                                                                                  if (data61.waypoint !== void 0 && func0.call(data61, "waypoint")) {
                                                                                    let data70 = data61.waypoint;
                                                                                    const _errs137 = errors;
                                                                                    if (!(data70 === "encrypt" || data70 === "authenticate" || data70 === "compress" || data70 === "transform" || data70 === "retry" || data70 === "decision")) {
                                                                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/waypoint", schemaPath: "#/definitions/edge/properties/waypoint/enum", keyword: "enum", params: { allowedValues: schema13.properties.waypoint.enum }, message: "must be equal to one of the allowed values" }];
                                                                                      return false;
                                                                                    }
                                                                                    var valid23 = _errs137 === errors;
                                                                                  } else {
                                                                                    var valid23 = true;
                                                                                  }
                                                                                  if (valid23) {
                                                                                    if (data61.annotation !== void 0 && func0.call(data61, "annotation")) {
                                                                                      let data71 = data61.annotation;
                                                                                      const _errs138 = errors;
                                                                                      if (errors === _errs138) {
                                                                                        if (typeof data71 === "string") {
                                                                                          if (!pattern0.test(data71)) {
                                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/annotation", schemaPath: "#/definitions/edge/properties/annotation/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                            return false;
                                                                                          }
                                                                                        } else {
                                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/annotation", schemaPath: "#/definitions/edge/properties/annotation/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                          return false;
                                                                                        }
                                                                                      }
                                                                                      var valid23 = _errs138 === errors;
                                                                                    } else {
                                                                                      var valid23 = true;
                                                                                    }
                                                                                    if (valid23) {
                                                                                      if (data61.marker !== void 0 && func0.call(data61, "marker")) {
                                                                                        let data72 = data61.marker;
                                                                                        const _errs140 = errors;
                                                                                        if (!(data72 === "lock" || data72 === "clock" || data72 === "refresh" || data72 === "limit")) {
                                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/marker", schemaPath: "#/definitions/edge/properties/marker/enum", keyword: "enum", params: { allowedValues: schema13.properties.marker.enum }, message: "must be equal to one of the allowed values" }];
                                                                                          return false;
                                                                                        }
                                                                                        var valid23 = _errs140 === errors;
                                                                                      } else {
                                                                                        var valid23 = true;
                                                                                      }
                                                                                      if (valid23) {
                                                                                        if (data61.bundle !== void 0 && func0.call(data61, "bundle")) {
                                                                                          let data73 = data61.bundle;
                                                                                          const _errs141 = errors;
                                                                                          if (errors === _errs141) {
                                                                                            if (typeof data73 === "string") {
                                                                                              if (!pattern0.test(data73)) {
                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/bundle", schemaPath: "#/definitions/edge/properties/bundle/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                return false;
                                                                                              }
                                                                                            } else {
                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/bundle", schemaPath: "#/definitions/edge/properties/bundle/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                              return false;
                                                                                            }
                                                                                          }
                                                                                          var valid23 = _errs141 === errors;
                                                                                        } else {
                                                                                          var valid23 = true;
                                                                                        }
                                                                                        if (valid23) {
                                                                                          if (data61.metric !== void 0 && func0.call(data61, "metric")) {
                                                                                            let data74 = data61.metric;
                                                                                            const _errs143 = errors;
                                                                                            if (errors === _errs143) {
                                                                                              if (data74 && typeof data74 == "object" && !Array.isArray(data74)) {
                                                                                                let missing8;
                                                                                                if ((data74.label === void 0 || !func0.call(data74, "label")) && (missing8 = "label") || (data74.unit === void 0 || !func0.call(data74, "unit")) && (missing8 = "unit") || (data74.values === void 0 || !func0.call(data74, "values")) && (missing8 = "values")) {
                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric", schemaPath: "#/definitions/edge/properties/metric/required", keyword: "required", params: { missingProperty: missing8 }, message: "must have required property '" + missing8 + "'" }];
                                                                                                  return false;
                                                                                                } else {
                                                                                                  const _errs145 = errors;
                                                                                                  for (const key10 of Object.keys(data74)) {
                                                                                                    if (!(key10 === "label" || key10 === "unit" || key10 === "values" || key10 === "warningAbove" || key10 === "window")) {
                                                                                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric", schemaPath: "#/definitions/edge/properties/metric/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key10 }, message: "must NOT have additional properties" }];
                                                                                                      return false;
                                                                                                      break;
                                                                                                    }
                                                                                                  }
                                                                                                  if (_errs145 === errors) {
                                                                                                    if (data74.label !== void 0 && func0.call(data74, "label")) {
                                                                                                      let data75 = data74.label;
                                                                                                      const _errs146 = errors;
                                                                                                      if (errors === _errs146) {
                                                                                                        if (typeof data75 === "string") {
                                                                                                          if (!pattern0.test(data75)) {
                                                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/label", schemaPath: "#/definitions/edge/properties/metric/properties/label/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                            return false;
                                                                                                          }
                                                                                                        } else {
                                                                                                          validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/label", schemaPath: "#/definitions/edge/properties/metric/properties/label/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                                          return false;
                                                                                                        }
                                                                                                      }
                                                                                                      var valid24 = _errs146 === errors;
                                                                                                    } else {
                                                                                                      var valid24 = true;
                                                                                                    }
                                                                                                    if (valid24) {
                                                                                                      if (data74.unit !== void 0 && func0.call(data74, "unit")) {
                                                                                                        let data76 = data74.unit;
                                                                                                        const _errs148 = errors;
                                                                                                        if (errors === _errs148) {
                                                                                                          if (typeof data76 === "string") {
                                                                                                            if (!pattern0.test(data76)) {
                                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/unit", schemaPath: "#/definitions/edge/properties/metric/properties/unit/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                              return false;
                                                                                                            }
                                                                                                          } else {
                                                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/unit", schemaPath: "#/definitions/edge/properties/metric/properties/unit/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                                            return false;
                                                                                                          }
                                                                                                        }
                                                                                                        var valid24 = _errs148 === errors;
                                                                                                      } else {
                                                                                                        var valid24 = true;
                                                                                                      }
                                                                                                      if (valid24) {
                                                                                                        if (data74.values !== void 0 && func0.call(data74, "values")) {
                                                                                                          let data77 = data74.values;
                                                                                                          const _errs150 = errors;
                                                                                                          if (errors === _errs150) {
                                                                                                            if (Array.isArray(data77)) {
                                                                                                              if (data77.length > 256) {
                                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/maxItems", keyword: "maxItems", params: { limit: 256 }, message: "must NOT have more than 256 items" }];
                                                                                                                return false;
                                                                                                              } else {
                                                                                                                if (data77.length < 1) {
                                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" }];
                                                                                                                  return false;
                                                                                                                } else {
                                                                                                                  var valid25 = true;
                                                                                                                  const len8 = data77.length;
                                                                                                                  for (let i8 = 0; i8 < len8; i8++) {
                                                                                                                    let data78 = data77[i8];
                                                                                                                    const _errs152 = errors;
                                                                                                                    if (!(typeof data78 == "number" && isFinite(data78))) {
                                                                                                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/values/" + i8, schemaPath: "#/definitions/edge/properties/metric/properties/values/items/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                                                      return false;
                                                                                                                    }
                                                                                                                    var valid25 = _errs152 === errors;
                                                                                                                    if (!valid25) {
                                                                                                                      break;
                                                                                                                    }
                                                                                                                  }
                                                                                                                }
                                                                                                              }
                                                                                                            } else {
                                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/values", schemaPath: "#/definitions/edge/properties/metric/properties/values/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                                                                              return false;
                                                                                                            }
                                                                                                          }
                                                                                                          var valid24 = _errs150 === errors;
                                                                                                        } else {
                                                                                                          var valid24 = true;
                                                                                                        }
                                                                                                        if (valid24) {
                                                                                                          if (data74.warningAbove !== void 0 && func0.call(data74, "warningAbove")) {
                                                                                                            let data79 = data74.warningAbove;
                                                                                                            const _errs154 = errors;
                                                                                                            if (!(typeof data79 == "number" && isFinite(data79))) {
                                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/warningAbove", schemaPath: "#/definitions/edge/properties/metric/properties/warningAbove/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                                              return false;
                                                                                                            }
                                                                                                            var valid24 = _errs154 === errors;
                                                                                                          } else {
                                                                                                            var valid24 = true;
                                                                                                          }
                                                                                                          if (valid24) {
                                                                                                            if (data74.window !== void 0 && func0.call(data74, "window")) {
                                                                                                              let data80 = data74.window;
                                                                                                              const _errs156 = errors;
                                                                                                              if (errors === _errs156) {
                                                                                                                if (typeof data80 === "string") {
                                                                                                                  if (!pattern0.test(data80)) {
                                                                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/window", schemaPath: "#/definitions/edge/properties/metric/properties/window/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                                    return false;
                                                                                                                  }
                                                                                                                } else {
                                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric/window", schemaPath: "#/definitions/edge/properties/metric/properties/window/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                                                  return false;
                                                                                                                }
                                                                                                              }
                                                                                                              var valid24 = _errs156 === errors;
                                                                                                            } else {
                                                                                                              var valid24 = true;
                                                                                                            }
                                                                                                          }
                                                                                                        }
                                                                                                      }
                                                                                                    }
                                                                                                  }
                                                                                                }
                                                                                              } else {
                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/metric", schemaPath: "#/definitions/edge/properties/metric/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                                                return false;
                                                                                              }
                                                                                            }
                                                                                            var valid23 = _errs143 === errors;
                                                                                          } else {
                                                                                            var valid23 = true;
                                                                                          }
                                                                                          if (valid23) {
                                                                                            if (data61.span !== void 0 && func0.call(data61, "span")) {
                                                                                              let data81 = data61.span;
                                                                                              const _errs158 = errors;
                                                                                              if (errors === _errs158) {
                                                                                                if (data81 && typeof data81 == "object" && !Array.isArray(data81)) {
                                                                                                  let missing9;
                                                                                                  if ((data81.traceId === void 0 || !func0.call(data81, "traceId")) && (missing9 = "traceId") || (data81.durationMs === void 0 || !func0.call(data81, "durationMs")) && (missing9 = "durationMs")) {
                                                                                                    validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span", schemaPath: "#/definitions/edge/properties/span/required", keyword: "required", params: { missingProperty: missing9 }, message: "must have required property '" + missing9 + "'" }];
                                                                                                    return false;
                                                                                                  } else {
                                                                                                    const _errs160 = errors;
                                                                                                    for (const key11 of Object.keys(data81)) {
                                                                                                      if (!(key11 === "traceId" || key11 === "durationMs" || key11 === "log")) {
                                                                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span", schemaPath: "#/definitions/edge/properties/span/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key11 }, message: "must NOT have additional properties" }];
                                                                                                        return false;
                                                                                                        break;
                                                                                                      }
                                                                                                    }
                                                                                                    if (_errs160 === errors) {
                                                                                                      if (data81.traceId !== void 0 && func0.call(data81, "traceId")) {
                                                                                                        let data82 = data81.traceId;
                                                                                                        const _errs161 = errors;
                                                                                                        if (errors === _errs161) {
                                                                                                          if (typeof data82 === "string") {
                                                                                                            if (!pattern0.test(data82)) {
                                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/traceId", schemaPath: "#/definitions/edge/properties/span/properties/traceId/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                              return false;
                                                                                                            }
                                                                                                          } else {
                                                                                                            validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/traceId", schemaPath: "#/definitions/edge/properties/span/properties/traceId/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                                            return false;
                                                                                                          }
                                                                                                        }
                                                                                                        var valid26 = _errs161 === errors;
                                                                                                      } else {
                                                                                                        var valid26 = true;
                                                                                                      }
                                                                                                      if (valid26) {
                                                                                                        if (data81.durationMs !== void 0 && func0.call(data81, "durationMs")) {
                                                                                                          let data83 = data81.durationMs;
                                                                                                          const _errs163 = errors;
                                                                                                          if (errors === _errs163) {
                                                                                                            if (typeof data83 == "number" && isFinite(data83)) {
                                                                                                              if (data83 < 0 || isNaN(data83)) {
                                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/durationMs", schemaPath: "#/definitions/edge/properties/span/properties/durationMs/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" }];
                                                                                                                return false;
                                                                                                              }
                                                                                                            } else {
                                                                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/durationMs", schemaPath: "#/definitions/edge/properties/span/properties/durationMs/type", keyword: "type", params: { type: "number" }, message: "must be number" }];
                                                                                                              return false;
                                                                                                            }
                                                                                                          }
                                                                                                          var valid26 = _errs163 === errors;
                                                                                                        } else {
                                                                                                          var valid26 = true;
                                                                                                        }
                                                                                                        if (valid26) {
                                                                                                          if (data81.log !== void 0 && func0.call(data81, "log")) {
                                                                                                            let data84 = data81.log;
                                                                                                            const _errs165 = errors;
                                                                                                            if (errors === _errs165) {
                                                                                                              if (typeof data84 === "string") {
                                                                                                                if (!pattern0.test(data84)) {
                                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/log", schemaPath: "#/definitions/edge/properties/span/properties/log/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' }];
                                                                                                                  return false;
                                                                                                                }
                                                                                                              } else {
                                                                                                                validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span/log", schemaPath: "#/definitions/edge/properties/span/properties/log/type", keyword: "type", params: { type: "string" }, message: "must be string" }];
                                                                                                                return false;
                                                                                                              }
                                                                                                            }
                                                                                                            var valid26 = _errs165 === errors;
                                                                                                          } else {
                                                                                                            var valid26 = true;
                                                                                                          }
                                                                                                        }
                                                                                                      }
                                                                                                    }
                                                                                                  }
                                                                                                } else {
                                                                                                  validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7 + "/span", schemaPath: "#/definitions/edge/properties/span/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                                                                  return false;
                                                                                                }
                                                                                              }
                                                                                              var valid23 = _errs158 === errors;
                                                                                            } else {
                                                                                              var valid23 = true;
                                                                                            }
                                                                                          }
                                                                                        }
                                                                                      }
                                                                                    }
                                                                                  }
                                                                                }
                                                                              }
                                                                            }
                                                                          }
                                                                        }
                                                                      }
                                                                    }
                                                                  }
                                                                }
                                                              }
                                                            } else {
                                                              validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges/" + i7, schemaPath: "#/definitions/edge/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                                              return false;
                                                            }
                                                          }
                                                          var valid21 = _errs121 === errors;
                                                          if (!valid21) {
                                                            break;
                                                          }
                                                        }
                                                      } else {
                                                        validate10.errors = [{ instancePath: instancePath + "/details/" + i4 + "/edges", schemaPath: "#/properties/details/items/properties/edges/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                                        return false;
                                                      }
                                                    }
                                                    var valid14 = _errs119 === errors;
                                                  } else {
                                                    var valid14 = true;
                                                  }
                                                }
                                              }
                                            }
                                          }
                                        }
                                      }
                                    } else {
                                      validate10.errors = [{ instancePath: instancePath + "/details/" + i4, schemaPath: "#/properties/details/items/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
                                      return false;
                                    }
                                  }
                                  var valid13 = _errs86 === errors;
                                  if (!valid13) {
                                    break;
                                  }
                                }
                              } else {
                                validate10.errors = [{ instancePath: instancePath + "/details", schemaPath: "#/properties/details/type", keyword: "type", params: { type: "array" }, message: "must be array" }];
                                return false;
                              }
                            }
                            var valid0 = _errs84 === errors;
                          } else {
                            var valid0 = true;
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    } else {
      validate10.errors = [{ instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" }];
      return false;
    }
  }
  validate10.errors = vErrors;
  return errors === 0;
}

// ../../site/keywords.mjs
var keywords = {
  counter: "count increment",
  histogram: "buckets distribution",
  latency: "delay duration stopwatch p95 p99",
  throughput: "rate rps bandwidth",
  percentile: "quantile p50 p95 p99",
  budget: "slo reliability",
  span: "trace timing",
  exemplar: "correlation sample",
  baggage: "context propagation",
  heatmap: "density distribution",
  probe: "synthetic check",
  correlation: "link join",
  redaction: "mask privacy pii",
  scraper: "pull poll",
  detector: "discovery",
  connector: "collector bridge",
  tailsample: "tail sampling",
  annotation: "note comment",
  breakpoint: "debugger pause",
  audit: "compliance history",
  namespace: "kubernetes k8s tenant",
  controlplane: "kubernetes k8s",
  sidecar: "kubernetes k8s envoy",
  replicaset: "kubernetes k8s",
  daemon: "daemonset background process",
  job: "kubernetes task",
  autoscaler: "hpa horizontal kubernetes",
  volume: "pv pvc kubernetes disk",
  rollout: "kubernetes canary release",
  operator: "kubernetes reconciliation",
  fanout: "scatter fork",
  fanin: "gather merge",
  saga: "compensation transaction",
  outbox: "transactional database",
  inbox: "receive incoming",
  dedup: "idempotency duplicate",
  partition: "distribution topic",
  quorum: "consensus majority",
  backoff: "exponential retry",
  mirror: "shadow copy",
  ethernet: "lan rj45",
  fiber: "fibre optical cable",
  modem: "dsl cable broadband",
  bridge: "lan layer two",
  repeater: "relay amplifier",
  patch: "rack cabling",
  socket: "tcp websocket port",
  nat: "network nat",
  uplink: "transmit radio",
  downlink: "receive radio",
  board: "pcb embedded",
  resistor: "resistance",
  capacitor: "charge",
  oscillator: "clock crystal",
  diode: "rectifier",
  led: "led light lamp",
  relay: "coil contact",
  fuse: "protection",
  usb: "flash drive",
  accelerator: "fpga asic npu",
  plc: "programmable logic controller",
  hmi: "human machine interface scada",
  actuator: "piston linear",
  robot: "industrial automation",
  encoder: "rotation rotary position",
  joystick: "manual control",
  scanner: "inventory reader",
  hopper: "bulk feeder",
  crane: "hoist",
  drive: "inverter vfd",
  wind: "renewable generator",
  generator: "alternator",
  grid: "transmission pylon",
  ups: "uninterruptible power supply",
  charger: "ev vehicle",
  substation: "electric switchyard",
  inverter: "dc ac",
  hydro: "water power",
  fuel: "tank gas diesel",
  ground: "electrical earth",
  cooling: "hvac industrial",
  radiator: "thermal radiator",
  chiller: "refrigeration hvac",
  vent: "duct airflow",
  heater: "heating element",
  rain: "weather rain",
  anemometer: "wind speed",
  air: "particulate pollution",
  leak: "water drip",
  thermostat: "set point hvac",
  microscope: "laboratory optics",
  flask: "lab chemistry sample",
  spectrometer: "spectrum prism",
  sample: "specimen",
  waveform: "signal waveform scope",
  magnet: "magnetic field",
  lens: "focus optics",
  prism: "light polarizer",
  experiment: "a b testing split",
  calibration: "alignment reference",
  earth: "planet globe",
  moon: "lunar surface",
  sun: "solar star",
  comet: "meteor",
  constellation: "star map",
  eclipse: "occultation",
  galaxy: "spiral",
  horizon: "attitude reference",
  observations: "observation field",
  array: "radio telescope interferometer",
  console: "ground mission operations",
  radome: "ground station enclosure",
  payload: "cargo experiment",
  habitat: "lunar base habitation",
  airlock: "docking hatch",
  gyroscope: "inertial imu",
  recorder: "black box recording",
  groundtrack: "orbit pass map",
  waypoint: "navigation position",
  chronometer: "time synchronization utc",
  antenna: "dish ground station",
  satellite: "spacecraft",
  balancer: "lb traffic",
  external: "internet third party",
  wifi: "wireless access point wlan",
  dns: "domain name server resolver",
  cdn: "content delivery network",
  proxy: "reverse forward",
  processor: "cpu chip",
  gpu: "graphics accelerator",
  memory: "ram dimm",
  cluster: "kubernetes k8s",
  pod: "kubernetes k8s",
  container: "docker oci",
  vm: "vm hypervisor",
  browser: "web frontend",
  phone: "smartphone android ios",
  terminal: "console shell cli",
  user: "person operator",
  database: "sql postgres mysql",
  bucket: "s3 blob",
  cache: "redis",
  disk: "hdd volume",
  folder: "directory",
  tape: "archive",
  backup: "restore",
  table: "sql",
  document: "json nosql",
  vector: "embedding similarity",
  timeseries: "tsdb",
  queue: "fifo",
  broker: "kafka mqtt amqp",
  mail: "smtp",
  pubsub: "publish subscribe",
  deadletter: "dlq",
  api: "http rest grpc",
  function: "serverless lambda faas",
  scheduler: "cron job",
  worker: "background job",
  mesh: "sidecar",
  lock: "encryption",
  vault: "secret",
  certificate: "tls ssl",
  identity: "auth sso oauth oidc iam",
  fingerprint: "biometric",
  token: "jwt",
  traces: "span",
  metrics: "counter histogram",
  profiles: "flame graph",
  alert: "alarm bell",
  dashboard: "charts",
  git: "source control",
  registry: "artifact",
  flag: "toggle",
  sensor: "iot",
  temperature: "thermometer",
  gps: "location position",
  tower: "cellular mobile",
  model: "llm neural network",
  chatbot: "assistant",
  limiter: "throttle",
  scale: "scaling",
  zone: "az",
  private: "vpc",
  aircraft: "plane",
  vessel: "ship boat"
};
var normalize = (text2) => text2.toLowerCase().replace(/[-/]/g, " ").trim();

// ../../site/meanings.mjs
var meanings = {
  // Space
  antenna: "Sends commands and receives telemetry by radio.",
  satellite: "Carries instruments or relays signals in orbit.",
  rover: "Travels across a surface to collect measurements.",
  observatory: "Hosts instruments that monitor the sky.",
  telescope: "Collects light from distant objects.",
  station: "Supports crews and experiments in orbit.",
  capsule: "Carries crew or cargo in a sealed compartment.",
  lander: "Delivers a payload to a surface.",
  planet: "Identifies the body a mission explores.",
  orbit: "Shows the path of a spacecraft around a body.",
  // Networks
  gateway: "Passes traffic between networks or systems.",
  balancer: "Distributes requests across available servers.",
  external: "Provides a service outside your system.",
  cloud: "Provides resources on demand over a network.",
  router: "Forwards packets between networks.",
  switch: "Forwards frames between devices on a local network.",
  wifi: "Connects devices to a wireless network.",
  dns: "Resolves domain names to network addresses.",
  proxy: "Forwards requests on behalf of a client.",
  cdn: "Serves cached content from locations near users.",
  // Compute
  server: "Runs applications and responds to client requests.",
  container: "Runs an application in an isolated environment.",
  processor: "Executes instructions on a CPU.",
  rack: "Houses servers and network equipment.",
  cluster: "Groups machines that share a workload.",
  pod: "Runs one or more containers together on a Kubernetes node.",
  vm: "Runs a guest operating system on virtual hardware.",
  gpu: "Executes many calculations in parallel.",
  memory: "Holds data that running programs need.",
  edge: "Processes data close to its source.",
  // Clients
  monitor: "Displays output from a computer.",
  browser: "Accesses a web application.",
  laptop: "Runs a client on a portable computer.",
  phone: "Runs a mobile client on a phone.",
  tablet: "Provides a larger touch screen for mobile work.",
  terminal: "Accepts commands and displays text output.",
  user: "Identifies a person who interacts with the system.",
  team: "Identifies a group responsible for a system.",
  kiosk: "Provides a shared self-service terminal.",
  watch: "Displays alerts or sends data from a wearable device.",
  // Storage
  storage: "Retains data across requests.",
  database: "Stores records and answers queries.",
  bucket: "Stores objects under unique keys.",
  cache: "Keeps frequently used data ready for fast access.",
  disk: "Reads and writes data on a local drive.",
  tape: "Stores archives on magnetic tape.",
  folder: "Groups files in a directory.",
  file: "Represents a single named unit of data.",
  backup: "Keeps a separate copy for recovery.",
  warehouse: "Combines structured data for analysis and reporting.",
  // Data
  table: "Organizes records into rows and columns.",
  graph: "Stores entities and the relationships between them.",
  document: "Stores records as individual documents.",
  vector: "Finds items with similar numerical representations.",
  timeseries: "Organizes measurements by time.",
  lake: "Stores raw data from many sources.",
  stream: "Carries a continuous sequence of records.",
  index: "Maps search terms to matching records.",
  shard: "Holds one part of a larger data set.",
  replica: "Keeps a copy of data on another instance.",
  // Messaging
  queue: "Holds messages until a consumer can process them.",
  bus: "Routes events between producers and consumers.",
  topic: "Groups messages under a name that clients can subscribe to.",
  broker: "Accepts messages from producers and delivers them to consumers.",
  mail: "Delivers a message to a mailbox.",
  webhook: "Sends an HTTP request when an event occurs.",
  pubsub: "Delivers each publication to interested subscribers.",
  retry: "Repeats a failed operation.",
  deadletter: "Holds messages that could not be processed.",
  batch: "Groups records for processing together.",
  // Services
  api: "Defines how a client calls a service.",
  function: "Runs a block of code when invoked.",
  worker: "Processes tasks in the background.",
  scheduler: "Starts work at specified times.",
  microservice: "Provides one independently deployable part of an application.",
  mesh: "Manages communication between services.",
  workflow: "Coordinates tasks and decisions in a process.",
  search: "Finds records that match a query.",
  payment: "Processes a payment transaction.",
  notification: "Sends an alert or update to a recipient.",
  // Security
  firewall: "Allows or blocks traffic according to rules.",
  lock: "Marks a resource with restricted access.",
  key: "Provides a key for encryption or authentication.",
  vault: "Protects secrets and credentials.",
  certificate: "Binds a public key to an identity.",
  shield: "Marks a security control that protects a resource.",
  identity: "Authenticates users and issues identity information.",
  fingerprint: "Verifies a person using a biometric reading.",
  token: "Carries credentials or claims with a request.",
  vpn: "Creates a private connection across a shared network.",
  // Observability
  collector: "Receives, processes and exports telemetry.",
  metrics: "Track numerical measurements over time.",
  logs: "Record individual messages and events.",
  traces: "Show how requests pass through a system.",
  profiles: "Show where code uses resources such as CPU time.",
  alert: "Signals a condition that needs attention.",
  dashboard: "Displays several measurements in one view.",
  gauge: "Reports a current value such as queue depth.",
  heartbeat: "Sends a regular signal to indicate availability.",
  events: "Mark when specific occurrences took place.",
  // Pipelines
  receiver: "Accepts incoming telemetry at the start of a pipeline.",
  exporter: "Sends processed telemetry to a destination.",
  sampler: "Selects a subset of incoming data to keep.",
  filter: "Keeps or drops records according to rules.",
  transform: "Converts records to a different form.",
  aggregate: "Combines measurements into a summary.",
  buffer: "Holds data until the next stage can accept it.",
  enrich: "Adds context to existing records.",
  route: "Directs records to different destinations.",
  pipeline: "Passes data through a sequence of processing stages.",
  // Delivery
  git: "Tracks revisions to source code.",
  branch: "Isolates a line of development.",
  build: "Converts source code into a runnable artifact.",
  test: "Checks behavior against expected results.",
  deploy: "Installs a release in a target environment.",
  package: "Bundles code and resources for distribution.",
  registry: "Stores and distributes versioned artifacts.",
  config: "Supplies settings for a running component.",
  code: "Represents the instructions that implement a feature.",
  flag: "Turns a feature on or off at runtime.",
  // Facilities
  factory: "Houses a production process.",
  pump: "Moves fluid through a system.",
  valve: "Controls fluid flow through a pipe.",
  tank: "Holds liquid or gas.",
  motor: "Converts electrical energy into motion.",
  fan: "Moves air through equipment.",
  power: "Supplies electrical energy to equipment.",
  battery: "Stores energy for later use.",
  solar: "Converts sunlight into electrical energy.",
  transformer: "Changes AC voltage between circuits.",
  // Sensors
  sensor: "Converts a physical property into a signal.",
  temperature: "Measures how hot or cold a component is.",
  pressure: "Measures the pressure of a liquid or gas.",
  flow: "Measures how much fluid passes per unit of time.",
  meter: "Reports resource consumption to a remote system.",
  camera: "Captures images or video.",
  radar: "Uses reflected radio waves to locate objects.",
  gps: "Provides position and time from satellite signals.",
  tower: "Supports antennas for radio communication.",
  humidity: "Measures moisture in the air.",
  // AI
  model: "Maps inputs to predictions or generated content.",
  agent: "Chooses actions and calls tools to complete a task.",
  inference: "Runs a trained model on new input.",
  embedding: "Represents an item as a vector of numbers.",
  dataset: "Groups examples for training or evaluation.",
  training: "Adjusts model parameters using examples.",
  prompt: "Provides instructions or input to a model.",
  context: "Supplies relevant information from earlier interactions.",
  tool: "Invokes an external function from a model interaction.",
  chatbot: "Responds to messages in a conversation.",
  // Reliability
  breaker: "Stops calls temporarily after repeated failures.",
  timeout: "Limits how long an operation can take.",
  limiter: "Caps the number of requests allowed per time interval.",
  failover: "Switches work to a standby system after failure.",
  redundancy: "Provides extra components that can take over.",
  health: "Checks whether a component can serve requests.",
  scale: "Adds or removes capacity as demand changes.",
  snapshot: "Captures state at a point in time.",
  incident: "Marks a disruption that needs a response.",
  maintenance: "Identifies planned service work.",
  // Boundaries
  region: "Groups infrastructure in a geographic area.",
  zone: "Isolates resources within a region from failures in other zones.",
  datacenter: "Houses computing and networking equipment.",
  subnet: "Groups network addresses under a shared prefix.",
  ingress: "Marks traffic entering a system.",
  egress: "Marks traffic leaving a system.",
  peering: "Connects two networks directly.",
  tunnel: "Carries one network connection inside another.",
  endpoint: "Identifies the destination of a request.",
  private: "Provides cloud resources dedicated to one organization.",
  // Transport
  drone: "Carries sensors on an uncrewed aircraft.",
  aircraft: "Provides an airborne source of telemetry.",
  vessel: "Transports cargo or instruments by water.",
  truck: "Transports goods by road.",
  train: "Moves cargo or passengers by rail.",
  car: "Represents a connected passenger vehicle.",
  depot: "Stores or services vehicles between trips.",
  port: "Transfers cargo between ships and land transport.",
  beacon: "Broadcasts a signal for identification or navigation.",
  conveyor: "Moves items along a production line.",
  // Measurements
  counter: "Adds up occurrences such as requests.",
  histogram: "Counts measurements in ranges of values.",
  latency: "Measures how long a request takes.",
  throughput: "Measures how much work completes per unit of time.",
  percentile: "Marks a value at or below which a given share of samples falls.",
  budget: "Shows how much failure a service objective allows.",
  span: "Records one timed operation within a trace.",
  exemplar: "Links a metric sample to a specific trace.",
  baggage: "Carries key-value pairs across service calls.",
  heatmap: "Uses color to show the concentration of observations.",
  // Diagnostics
  probe: "Checks a signal at a specific point.",
  correlation: "Links related records across telemetry sources.",
  redaction: "Masks or removes sensitive data.",
  scraper: "Pulls measurements from a target.",
  detector: "Identifies the resource that produced telemetry.",
  connector: "Sends the output of one collector pipeline into another.",
  tailsample: "Uses collected spans to decide whether to keep a trace.",
  annotation: "Adds a note to a point in time.",
  breakpoint: "Pauses execution for inspection.",
  audit: "Records who performed an action and when.",
  // Orchestration
  namespace: "Groups resources by name within a cluster.",
  controlplane: "Manages cluster state and schedules workloads.",
  sidecar: "Runs a helper container alongside the main application.",
  replicaset: "Maintains a specified number of matching pods.",
  daemon: "Runs a background process continuously.",
  job: "Runs a task to completion.",
  autoscaler: "Uses measurements to adjust the number of replicas.",
  volume: "Keeps data available after a pod is removed.",
  rollout: "Replaces instances in stages during a release.",
  operator: "Uses a controller to manage an application in a cluster.",
  // Patterns
  fanout: "Splits one input across parallel paths.",
  fanin: "Combines results from parallel paths.",
  saga: "Coordinates transactions and compensates for failed steps.",
  outbox: "Stores outgoing events with the change that produced them.",
  inbox: "Records incoming messages for local processing.",
  dedup: "Removes repeated copies of the same item.",
  partition: "Divides records into groups for separate processing.",
  quorum: "Marks the minimum number of votes needed for agreement.",
  backoff: "Increases the wait between attempts.",
  mirror: "Copies live traffic to a second destination.",
  // Connectivity
  ethernet: "Connects equipment to a wired local network.",
  fiber: "Carries data as pulses of light.",
  modem: "Converts digital data to and from signals on a link.",
  bridge: "Connects two segments of a local network.",
  repeater: "Regenerates a signal to extend its range.",
  patch: "Groups cable connections for easy rerouting.",
  socket: "Provides an endpoint for network communication in a program.",
  nat: "Maps addresses between networks as packets pass through.",
  uplink: "Carries data from the ground to a spacecraft.",
  downlink: "Carries data from a spacecraft to the ground.",
  // Electronics
  board: "Connects electronic components through conductive tracks.",
  resistor: "Limits current in a circuit.",
  capacitor: "Stores electrical charge.",
  oscillator: "Generates a repeating signal.",
  diode: "Allows current to flow mainly in one direction.",
  led: "Shows equipment status with a light.",
  relay: "Uses an electrical signal to open or close contacts.",
  fuse: "Opens a circuit when current exceeds its rating.",
  usb: "Connects a peripheral through a USB port.",
  accelerator: "Speeds up a specific workload with dedicated hardware.",
  // Automation
  plc: "Runs control logic for industrial equipment.",
  hmi: "Lets an operator monitor and control a process.",
  actuator: "Converts a control signal into physical movement.",
  robot: "Moves a tool or part through programmed positions.",
  encoder: "Converts shaft position into a digital signal.",
  joystick: "Accepts direction commands from an operator.",
  scanner: "Reads an identifier from a printed code.",
  hopper: "Feeds bulk material into a process.",
  crane: "Lifts and moves loads above a work area.",
  drive: "Controls the speed or torque of a motor.",
  // Energy
  wind: "Converts wind energy into electricity.",
  generator: "Converts mechanical motion into electricity.",
  grid: "Distributes electrical power across a network.",
  ups: "Keeps equipment running during a loss of power.",
  charger: "Supplies energy to recharge a vehicle battery.",
  substation: "Switches and transforms power within the grid.",
  inverter: "Converts direct current to alternating current.",
  hydro: "Uses flowing water to generate electricity.",
  fuel: "Delivers fuel to equipment.",
  ground: "Marks a connection to earth.",
  // Climate
  cooling: "Releases heat from circulating water into the air.",
  radiator: "Transfers heat between two fluids.",
  chiller: "Removes heat from a circulating liquid.",
  vent: "Allows air to enter or leave a space.",
  heater: "Supplies heat to a space or process.",
  rain: "Measures rain or other precipitation.",
  anemometer: "Measures wind speed.",
  air: "Monitors particles or pollutants in the air.",
  leak: "Signals when fluid escapes from equipment.",
  thermostat: "Controls heating or cooling to maintain a set temperature.",
  // Research
  microscope: "Magnifies small features of a sample.",
  flask: "Holds material for a laboratory process.",
  spectrometer: "Measures signal intensity across a spectrum.",
  sample: "Holds a specimen for analysis.",
  waveform: "Displays how a signal changes over time.",
  magnet: "Produces a magnetic field.",
  lens: "Focuses or spreads light.",
  prism: "Passes selected wavelengths of light.",
  experiment: "Compares outcomes under different conditions.",
  calibration: "Checks a measurement against a known reference.",
  // Astronomy
  earth: "Marks Earth as a reference body.",
  moon: "Identifies the lunar surface or orbit.",
  sun: "Provides the reference for solar observations.",
  comet: "Tracks an icy body and its tail.",
  constellation: "Identifies a pattern of stars in the sky.",
  eclipse: "Marks when one body blocks light from another.",
  galaxy: "Identifies a distant system of stars.",
  horizon: "Provides a reference for vehicle attitude.",
  observations: "Maps objects across a region of the sky.",
  array: "Combines observations from multiple antennas.",
  // Mission
  console: "Lets flight controllers monitor and command a mission.",
  radome: "Protects an antenna while letting radio waves pass.",
  payload: "Carries the instruments or cargo for a mission.",
  habitat: "Provides living space for a crew.",
  airlock: "Allows passage between areas at different pressures.",
  gyroscope: "Measures rotation for attitude control.",
  recorder: "Stores mission data for later retrieval.",
  groundtrack: "Shows the path beneath an orbiting spacecraft.",
  waypoint: "Marks a location along a planned route.",
  chronometer: "Tracks time relative to a mission event."
};

// src/catalog.mjs
var catalog = Object.entries(symbolGroups).flatMap(
  ([category, ids]) => ids.map((id2) => ({
    id: id2,
    name: symbols2[id2],
    category,
    meaning: meanings[id2],
    keywords: (keywords[id2] ?? "").split(" ").filter(Boolean)
  }))
);
function suggest(query) {
  const found = search(query);
  if (found.length || query.length < 3) {
    return found;
  }
  const term = query.toLowerCase();
  return catalog.filter(({ id: id2 }) => {
    if (Math.abs(id2.length - term.length) > 1) {
      return false;
    }
    let i = 0;
    while (i < id2.length && id2[i] === term[i]) {
      i++;
    }
    if (id2.length !== term.length) {
      return id2.slice(i + Number(id2.length > term.length)) === term.slice(i + Number(id2.length < term.length));
    }
    return id2.slice(i + 1) === term.slice(i + 1) || id2[i] === term[i + 1] && id2[i + 1] === term[i] && id2.slice(i + 2) === term.slice(i + 2);
  });
}
function search(query) {
  const term = normalize(query);
  const words = term.split(/\s+/);
  function rank({ id: id2, name, keywords: keywords2 }) {
    if (normalize(id2) === term) {
      return 4;
    }
    if (normalize(name) === term) {
      return 3;
    }
    if (normalize(name).startsWith(term)) {
      return 2;
    }
    return Number(keywords2.includes(term));
  }
  return catalog.filter(({ id: id2, name, category, keywords: keywords2, meaning }) => {
    const telemetry2 = ["Observability", "Pipelines", "Measurements", "Diagnostics"].includes(
      category
    );
    const index = normalize(
      [id2, name, category, ...keywords2, meaning, telemetry2 ? "opentelemetry otel otlp" : ""].join(
        " "
      )
    );
    return words.every((word) => index.includes(word));
  }).sort((a, b) => rank(b) - rank(a));
}

// src/project.mjs
var Problem = class extends Error {
  constructor(code, message, path2 = "$", suggestions = []) {
    super(message);
    this.issue = { code, path: path2, message, ...suggestions.length ? { suggestions } : {} };
  }
};
function checkSchema(input2) {
  if (validate_default(input2)) {
    return;
  }
  const { instancePath, keyword, params, message } = validate_default.errors[0];
  const parts = instancePath.split("/").slice(1);
  if (keyword === "required") {
    parts.push(params.missingProperty);
  }
  if (keyword === "additionalProperties") {
    parts.push(params.additionalProperty);
  }
  const path2 = parts.join(".").replace(/\.(\d+)(?=\.|$)/g, "[$1]") || "$";
  if (keyword === "enum" && path2.endsWith(".symbol")) {
    const symbol = parts.reduce((value, key2) => value[key2], input2);
    const suggestions = typeof symbol === "string" && symbol.trim() ? suggest(symbol).slice(0, 5).map((s) => s.id) : [];
    throw new Problem(
      "UNKNOWN_SYMBOL",
      `Unknown symbol ${JSON.stringify(symbol)}. Run relay symbols search.`,
      path2,
      suggestions
    );
  }
  if (path2 === "version") {
    throw new Problem("VERSION", "Expected project version 1.0", path2);
  }
  throw new Problem(
    "SCHEMA",
    message + (keyword === "enum" ? " (" + params.allowedValues.join(", ") + ")" : ""),
    path2
  );
}
function resolveDiagram(source, prefix) {
  const used = new Set([...source.nodes, ...source.edges].map((item) => item.id));
  let sequence = 1;
  const edges = source.edges.map((edge) => {
    if (edge.id !== void 0) {
      return edge;
    }
    while (used.has("edge-" + sequence)) {
      sequence++;
    }
    return { ...edge, id: "edge-" + sequence++ };
  });
  const { direction = "horizontal", mode = "automatic" } = source.layout ?? {};
  if (mode === "manual") {
    const missing = source.nodes.findIndex((node) => !node.at);
    if (missing >= 0) {
      throw new Problem(
        "POSITION",
        "Manual layout requires [column, row]",
        prefix + `nodes[${missing}].at`
      );
    }
  }
  try {
    const diagram2 = arrangeDiagram({ ...source, edges }, direction);
    const issues = inspectDiagram(diagram2).map((issue) => ({ ...issue, diagram: diagram2.id }));
    return { diagram: source.layout ? { ...diagram2, layout: source.layout } : diagram2, issues };
  } catch (error) {
    if (error instanceof DiagramError) {
      throw new Problem("DIAGRAM", error.message, prefix + error.path);
    }
    throw error;
  }
}
function checkLinks(views) {
  const ids = /* @__PURE__ */ new Map();
  views.forEach(({ diagram: { id: id2 }, prefix }, i) => {
    if (ids.has(id2)) {
      throw new Problem("DUPLICATE_VIEW", `Duplicate diagram ${id2}`, prefix + "id");
    }
    ids.set(id2, i);
  });
  const incoming = views.map(() => 0);
  const links2 = views.map(
    ({ diagram: diagram2, prefix }) => diagram2.nodes.flatMap(({ detail }, i) => {
      if (!detail) {
        return [];
      }
      const target = ids.get(detail);
      const path2 = prefix + `nodes[${i}].detail`;
      if (target === void 0) {
        throw new Problem("UNKNOWN_DETAIL", `Unknown detail ${detail}`, path2);
      }
      incoming[target]++;
      return [target];
    })
  );
  const queue = [];
  if (!incoming[0]) {
    queue.push(0);
  }
  for (const index of queue) {
    for (const to of links2[index]) {
      if (--incoming[to] === 0) {
        queue.push(to);
      }
    }
  }
  if (queue.length !== views.length) {
    const visited = new Set(queue);
    const missing = incoming.findIndex((count, i) => i > 0 && count === 0 && !visited.has(i));
    if (missing >= 0) {
      throw new Problem(
        "UNREACHABLE_VIEW",
        "No node opens this diagram",
        views[missing].prefix + "id"
      );
    }
    const index = incoming.findIndex((count) => count > 0);
    throw new Problem(
      "DETAIL_CYCLE",
      "Remove the cycle in the detail links",
      views[index].prefix + "id"
    );
  }
}
function checkTarget(view, target) {
  if (target === void 0) {
    return;
  }
  const ids = [...view.nodes, ...view.edges].map((item) => item.id);
  if (!ids.includes(target)) {
    throw new Problem(
      "UNKNOWN_TARGET",
      "Unknown target " + JSON.stringify(target) + " in " + view.id + ".",
      "target",
      ids.slice(0, 10)
    );
  }
}
function describe({ project, source }, id2, target) {
  const view = findView(project, id2);
  checkTarget(view, target);
  const views = [project, ...project.details].map(({ id: id3, title, nodes: nodes2, edges: edges2 }) => ({
    id: id3,
    title,
    nodes: nodes2.length,
    edges: edges2.length
  }));
  const original = findView(source, id2);
  const originals = new Map(original.nodes.map((node) => [node.id, node]));
  const { nodes, edges } = target === void 0 ? view : neighborhood(view, target);
  return {
    views,
    id: view.id,
    layout: {
      mode: original.layout?.mode ?? "automatic",
      direction: original.layout?.direction ?? "horizontal"
    },
    ...target === void 0 ? {} : { target },
    nodes: nodes.map((node) => originals.get(node.id)),
    edges
  };
}
function inspect({ project, issues }, view, target) {
  if (view === void 0 && target === void 0) {
    return { diagrams: 1 + project.details.length, issues };
  }
  const diagram2 = findView(project, view);
  checkTarget(diagram2, target);
  const edges = target === void 0 ? void 0 : new Set(neighborhood(diagram2, target).edges.map((edge) => edge.id));
  return {
    diagrams: 1,
    issues: issues.filter(
      (issue) => issue.diagram === diagram2.id && (!edges || issue.edges.some((id2) => edges.has(id2)))
    )
  };
}
function findView(project, id2 = project.id) {
  const views = [project, ...project.details ?? []];
  const view = views.find((view2) => view2.id === id2);
  if (!view) {
    throw new Problem(
      "UNKNOWN_VIEW",
      "Unknown diagram " + JSON.stringify(id2) + ".",
      "view",
      views.map((v) => v.id)
    );
  }
  return view;
}
function readProject(input2) {
  checkSchema(input2);
  const views = [input2, ...input2.details ?? []].map((source, i) => {
    const prefix = i ? `details[${i - 1}].` : "";
    return { ...resolveDiagram(source, prefix), prefix };
  });
  checkLinks(views);
  return {
    project: {
      ...input2.$schema === void 0 ? {} : { $schema: input2.$schema },
      version: input2.version,
      theme: input2.theme ?? "mission-control",
      ...views[0].diagram,
      details: views.slice(1).map((v) => v.diagram)
    },
    issues: views.flatMap((v) => v.issues)
  };
}

// src/files.mjs
function outputFormat({ output, format }) {
  const extension = output && extname(output).slice(1).toLowerCase();
  if (format !== void 0 && !["svg", "html"].includes(format)) {
    throw new Problem("USAGE", "Use --format svg or --format html.", "--format");
  }
  if (extension && !["svg", "html"].includes(extension)) {
    throw new Problem(
      "USAGE",
      `Unsupported output .${extension}. Choose a .svg or .html file.`,
      "--output"
    );
  }
  if (format && extension && format !== extension) {
    throw new Problem(
      "USAGE",
      `The .${extension} extension conflicts with --format ${format}. Remove --format or change the extension.`,
      "--format"
    );
  }
  return format || extension || "svg";
}
function readSource(input2) {
  let text2;
  try {
    text2 = readFileSync(input2 === "-" ? 0 : input2, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Problem(
        error.code,
        `Cannot find ${JSON.stringify(input2)}. Check the path or run relay init to create a project.`
      );
    }
    if (error.code === "EISDIR") {
      throw new Problem(
        error.code,
        "Expected a project file. Supply the path to a .relay.json file."
      );
    }
    throw error;
  }
  if (!text2.trim()) {
    throw new Problem("EMPTY", "The project is empty. Supply a project or run relay init.");
  }
  try {
    return JSON.parse(text2.replace(/^\uFEFF/, ""));
  } catch (error) {
    const location = error.message.match(/line \d+ column \d+/)?.[0];
    throw new Problem(
      "INVALID_JSON",
      `Invalid JSON${location ? " at " + location : ""}. Check quotes, commas and brackets.`
    );
  }
}
function protectSource(input2, { output, force }) {
  if (force && input2 && input2 !== "-") {
    const target = statSync(output, { throwIfNoEntry: false });
    const original = statSync(input2);
    if (target && target.dev === original.dev && target.ino === original.ino) {
      throw new Problem(
        "USAGE",
        "Output would overwrite the source project. Choose a different path.",
        "--output"
      );
    }
  }
}
function save(output, content, { force = false, init = false } = {}) {
  if (!output.trim()) {
    throw new Problem("USAGE", "Supply a file name.", "--output");
  }
  try {
    writeFileSync(output, content + "\n", { flag: force ? "w" : "wx" });
  } catch (error) {
    const path2 = JSON.stringify(output);
    if (error.code === "EEXIST") {
      const hint = init ? "Choose another path with -o." : "Choose a different path or use --force to replace the generated file.";
      throw new Problem(error.code, `${path2} already exists. ${hint}`, "--output");
    }
    if (error.code === "ENOENT") {
      throw new Problem(
        error.code,
        `Cannot write ${path2}. Create the parent directory or choose another path.`,
        "--output"
      );
    }
    if (error.code === "EISDIR" || error.code === "EACCES") {
      throw new Problem(
        error.code,
        `Cannot write ${path2}. Choose a writable file path.`,
        "--output"
      );
    }
    throw error;
  }
}

// src/discover.mjs
function packages(root) {
  const found = [];
  const skip = /* @__PURE__ */ new Set(["node_modules", "dist", "build", "vendor", "coverage", "target"]);
  let entries = 0;
  function walk(dir) {
    for (const item of readdirSync(dir, { withFileTypes: true }).sort(
      (a, b) => a.name.localeCompare(b.name)
    )) {
      if (++entries > 5e4) {
        throw new Problem("LIMIT", "Choose a smaller workspace.");
      }
      if (item.name.startsWith(".") || skip.has(item.name)) {
        continue;
      }
      const file = join(dir, item.name);
      if (item.isDirectory()) {
        walk(file);
      } else if (item.isFile() && item.name === "package.json") {
        const manifest = readSource(file);
        if (typeof manifest?.name === "string" && manifest.name.trim()) {
          found.push(manifest);
        }
      }
    }
  }
  walk(root);
  return found;
}
function declared(items, compose, includeExternal) {
  const nodes = /* @__PURE__ */ new Map(), edges = [];
  for (const [name] of items) {
    if (nodes.has(name)) {
      throw new Problem("AMBIGUOUS", "Duplicate package " + name);
    }
    nodes.set(name, {
      id: name,
      label: name,
      symbol: compose ? "container" : "server",
      zone: compose ? "Services" : "Packages"
    });
  }
  for (const [from, dependencies2] of items) {
    for (const to of new Set(dependencies2)) {
      if (!nodes.has(to)) {
        if (!includeExternal) {
          continue;
        }
        nodes.set(to, { id: to, label: to, symbol: "external", zone: "External" });
      }
      edges.push({ from, to, label: compose ? "depends_on" : "npm" });
    }
  }
  return {
    id: "dependencies",
    title: compose ? "Compose services" : "Package dependencies",
    nodes: [...nodes.values()],
    edges
  };
}
function discover(input2, external = false) {
  let diagram2;
  if (input2 !== "-" && lstatSync(input2).isDirectory()) {
    diagram2 = declared(
      packages(input2).map((m) => [
        m.name,
        Object.keys({ ...m.dependencies, ...m.optionalDependencies, ...m.peerDependencies })
      ]),
      false,
      external
    );
  } else {
    const data2 = readSource(input2);
    if (data2?.services) {
      const items = Object.entries(data2.services).map(([id2, service]) => {
        const deps = service?.depends_on;
        return [id2, Array.isArray(deps) ? deps : Object.keys(deps ?? {})];
      });
      diagram2 = declared(items, true, true);
    } else {
      diagram2 = discoverServices(...Array.isArray(data2) ? data2 : [data2]);
    }
  }
  if (!diagram2.nodes.length) {
    throw new Problem(
      "EMPTY",
      "Supply a package directory, Compose JSON or OTLP trace export with service names."
    );
  }
  return { version: "1.0", ...diagram2 };
}

// package.json
var package_default = {
  name: "@relay/cli",
  version: "0.1.0",
  description: "Build and inspect portable Relay diagrams",
  type: "module",
  bin: {
    relay: "bin/relay.mjs"
  },
  files: [
    "bin",
    "dist/relay.mjs"
  ],
  scripts: {
    build: "node build.mjs",
    test: "npm run build && node pack.mjs && node --test test/*.test.mjs",
    "test:browser": "node --test test/browser.mjs"
  },
  devDependencies: {
    "@fontsource/dm-mono": "5.3.1",
    "@fontsource/inter": "5.3.2",
    "@relay/core": "0.1.0",
    "@relay/otlp": "0.1.0",
    "@relay/renderer": "0.1.0",
    "@types/node": "24.19.5",
    ajv: "8.20.0",
    esbuild: "0.28.2",
    fflate: "0.8.4",
    "playwright-core": "1.53.2"
  },
  repository: {
    type: "git",
    url: "git+https://github.com/asabla/relay.git",
    directory: "packages/cli"
  },
  engines: {
    node: ">=24"
  },
  publishConfig: {
    access: "public"
  }
};

// src/mcp.mjs
import { once } from "node:events";

// src/schema.mjs
var object2 = (properties, required2) => ({
  type: "object",
  properties,
  required: required2,
  additionalProperties: false
});
var text = { type: "string", pattern: "\\S" };
var field = (description) => ({ ...text, description });
var coordinate = { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
var diagram = {
  id: field("Unique diagram ID. Use this ID to link to a detail view."),
  title: field("Title shown in the header and navigation path."),
  layout: object2(
    {
      mode: {
        description: "Automatic fills empty cells. Manual requires every position.",
        enum: ["automatic", "manual"]
      },
      direction: {
        description: "Direction of automatic placement.",
        enum: ["horizontal", "vertical"]
      }
    },
    []
  ),
  nodes: { type: "array", minItems: 1, items: { $ref: "#/definitions/node" } },
  edges: { type: "array", items: { $ref: "#/definitions/edge" } }
};
var required = ["id", "title", "nodes", "edges"];
var schema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "Relay project 1.0",
  ...object2(
    {
      $schema: field("Optional schema path or URL for your editor. Relay uses its bundled schema."),
      version: { const: "1.0" },
      theme: {
        description: "Use manual for light pages and mission-control for dark displays.",
        enum: ["manual", "mission-control"]
      },
      ...diagram,
      details: { type: "array", items: object2(diagram, required) }
    },
    ["version", ...required]
  ),
  definitions: {
    node: object2(
      {
        id: field("Unique component ID in this diagram."),
        label: field("Short display name below the symbol."),
        symbol: {
          description: "Built-in symbol ID. Use relay symbols search to find one.",
          enum: Object.keys(symbols2)
        },
        zone: field("Named service or infrastructure boundary."),
        description: field("Extra information for the reader."),
        detail: field("ID of a diagram in the root details array."),
        at: {
          description: "Optional fixed position [column, row], starting at zero.",
          type: "array",
          minItems: 2,
          maxItems: 2,
          items: coordinate
        }
      },
      ["id", "label", "symbol"]
    ),
    edge: object2(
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
        metric: object2(
          {
            label: text,
            unit: text,
            values: { type: "array", items: { type: "number" }, minItems: 1, maxItems: 256 },
            warningAbove: { type: "number" },
            window: text
          },
          ["label", "unit", "values"]
        ),
        span: object2({ traceId: text, durationMs: { type: "number", minimum: 0 }, log: text }, [
          "traceId",
          "durationMs"
        ])
      },
      ["from", "to"]
    )
  }
};

// src/export.mjs
function subtree(project, view) {
  if (view === project) {
    return project;
  }
  const views = new Map(project.details.map((detail) => [detail.id, detail]));
  const included = /* @__PURE__ */ new Set([view]);
  for (const current of included) {
    for (const node of current.nodes) {
      if (node.detail) {
        included.add(views.get(node.detail));
      }
    }
  }
  included.delete(view);
  return { ...view, details: [...included] };
}
function html(project, target, chosenTheme, layer, inspector) {
  const { $schema, ...diagram2 } = project;
  const data2 = JSON.stringify({ ...diagram2, target, chosenTheme, layer, inspector }).replaceAll(
    "<",
    "\\u003c"
  );
  const systemLight = chosenTheme ? "" : "@media (prefers-color-scheme:light){body{background:#f5f2e7}}";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relay</title><style>
body{margin:0;background:${project.theme === "manual" ? "#f5f2e7" : "#101b1e"}}
${systemLight}
body:has([data-relay-theme=manual]){background:#f5f2e7}
body:has([data-relay-theme=mission-control]){background:#101b1e}
main{max-width:1920px;margin:auto;--relay-map-height:max(320px,calc(100dvh - var(--relay-header-height,58px)))}
@media (max-width:899px){main:has([data-inspector]:not([hidden])){--relay-map-height:clamp(230px,36dvh,370px)}}
@media (max-width:720px){main:has([data-views]:not([hidden])){--relay-map-height:clamp(230px,36dvh,370px)}}
noscript svg{display:block;width:100%;height:auto}
main [data-relay-theme=manual] [data-header]{border-bottom:2px solid currentColor;padding-block:16px}
main [data-relay-theme=manual] [data-relay-path]::before{font-style:normal;font-size:26px;letter-spacing:-1.5px}
main [data-relay-theme=manual] [data-relay-path] strong{letter-spacing:-.03em;overflow:hidden;text-overflow:ellipsis}
main [data-relay-theme=manual] [data-viewport]{background:linear-gradient(90deg,#607d7414 1px,transparent 1px),linear-gradient(#607d7414 1px,transparent 1px);background-size:20px 20px}
main [data-relay-theme=manual] :is([data-map-controls],[data-summary],[data-layers]){border-radius:3px;box-shadow:none}
@media(min-width:1000px){main:has([data-relay-theme]){padding-inline:3.4%;box-sizing:border-box}}
</style></head>
<body><main><noscript>${renderSvg(diagram2, { theme: project.theme, target, layer })}</noscript></main><script type="application/json" id="project">${data2}</script>
<script>${'(()=>{var X=class extends TypeError{diagramId;path;constructor(e,a,r){super(`Diagram ${JSON.stringify(e)??"<unknown>"}, ${a}: ${r}`),this.name="DiagramError",this.diagramId=e,this.path=a}};function qt(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function ht(t){return typeof t=="string"&&t.trim().length>0}function kt(t){return Pe(t)}function Pe(t){if(!qt(t))throw new X(void 0,"$","expected an object");let e=t.id;if(!ht(e))throw new X(void 0,"id","expected a non-blank string");let a=(M,h)=>new X(e,M,h);function r(M,h){if(!ht(M))throw a(h,"expected a non-blank string");return M}function n(M,h,c){if(!Array.isArray(M))throw a(h,"expected an array");let m=Array.from(M,(L,w)=>{let y=`${h}[${w}]`;if(!qt(L))throw a(y,"expected an object");return c(L,y)});return Object.freeze(m)}let o=new Set;function i(M,h){let c=r(M,h);if(o.has(c))throw a(h,`duplicate ID ${JSON.stringify(c)}`);return o.add(c),c}function l(M,h){if(typeof M!="number"||!Number.isSafeInteger(M)||M<0)throw a(h,"expected a non-negative safe integer");return M}function d(M,h){if(!Array.isArray(M)||M.length!==2)throw a(h,"expected [column, row]");return Object.freeze([l(M[0],`${h}[0]`),l(M[1],`${h}[1]`)])}let s=r(t.title,"title"),u=n(t.nodes,"nodes",(M,h)=>Object.freeze({id:i(M.id,`${h}.id`),label:r(M.label,`${h}.label`),symbol:r(M.symbol,`${h}.symbol`),...M.zone===void 0?{}:{zone:r(M.zone,`${h}.zone`)},at:d(M.at,`${h}.at`),...M.description===void 0?{}:{description:r(M.description,`${h}.description`)},...M.detail===void 0?{}:{detail:r(M.detail,`${h}.detail`)}})),p=new Set(u.map(M=>M.id));function f(M,h){let c=r(M,h);if(!p.has(c))throw a(h,`unknown node ${JSON.stringify(c)}`);return c}let b=n(t.edges,"edges",(M,h)=>Object.freeze({id:i(M.id,`${h}.id`),...kr(M,h,e),from:f(M.from,`${h}.from`),to:f(M.to,`${h}.to`),...M.label===void 0?{}:{label:r(M.label,`${h}.label`)}}));return Ar(b,e),Object.freeze({id:e,title:s,nodes:u,edges:b})}function yr(t,e,a){let{kind:r,direction:n,bundle:o}=t;if(o!==void 0&&(!ht(o)||n==="both"||r!==void 0&&r!=="event"||t.from===t.to))throw new X(a,e+".bundle","expected a named group of one-way event deliveries between distinct components");return o}function xr(t,e,a){let r=t.marker;if(r===void 0)return{};if(r!=="lock"&&r!=="clock"&&r!=="refresh"&&r!=="limit")throw new X(a,e+".marker","expected lock, clock, refresh or limit");if(!t.annotation)throw new X(a,e+".annotation","a marker requires a note");return{marker:r}}var wr=["call","event","stream","replication","optional","fallback"],Ie=["left","right","top","bottom"],Vr=["encrypt","authenticate","compress","transform","retry","decision"];function vr(t,e,a){let r={},n={kind:wr,fromPort:Ie,toPort:Ie,waypoint:Vr};for(let[o,i]of Object.entries(n)){let l=t[o];if(l!==void 0){if(!ht(l)||!i.some(d=>d===l))throw new X(a,e+"."+o,"expected one of "+i.join(", "));r[o]=l}}if(t.from===t.to&&r.fromPort&&r.fromPort===r.toPort)throw new X(a,e+".toPort","a loop needs two different ports");return r}function kr(t,e,a){let{direction:r,annotation:n,metric:o,span:i}=t,l=yr(t,e,a);if(r!==void 0&&r!=="forward"&&r!=="both")throw new X(a,e+".direction","expected forward or both");if(n!==void 0&&!ht(n))throw new X(a,e+".annotation","expected non-blank text");return{...vr(t,e,a),...r&&{direction:r},...n&&{annotation:n},...xr(t,e,a),...l&&{bundle:l},...o!==void 0&&{metric:$r(o,a,e+".metric")},...i!==void 0&&{span:Zr(i,a,e+".span")}}}function $r(t,e,a){if(!qt(t)||!ht(t.label)||!ht(t.unit))throw new X(e,a,"expected a metric label and unit");let{values:r,warningAbove:n,window:o}=t;if(!Array.isArray(r)||!r.length||r.length>256||!Array.from(r).every(Number.isFinite))throw new X(e,a+".values","expected 1 to 256 finite samples");if(n!==void 0&&(typeof n!="number"||!Number.isFinite(n)))throw new X(e,a+".warningAbove","expected a finite threshold");if(o!==void 0&&!ht(o))throw new X(e,a+".window","expected a time window");return Object.freeze({label:t.label,unit:t.unit,values:Object.freeze([...r]),...n!==void 0&&{warningAbove:n},...o&&{window:o}})}function Zr(t,e,a){if(!qt(t)||!ht(t.traceId)||typeof t.durationMs!="number"||!Number.isFinite(t.durationMs)||t.durationMs<0)throw new X(e,a,"expected a trace ID and nonnegative duration in milliseconds");let{traceId:r,durationMs:n,log:o}=t;if(o!==void 0&&!ht(o))throw new X(e,a+".log","expected non-blank text");return Object.freeze({traceId:r,durationMs:n,...o&&{log:o}})}function Ar(t,e){let a=new Map;t.forEach(({from:r,to:n,bundle:o},i)=>{if(!o)return;let l=a.get(o)??{senders:new Set,receivers:new Set};if(l.senders.add(r),l.receivers.add(n),l.senders.size>1&&l.receivers.size>1)throw new X(e,`edges[${i}].bundle`,"deliveries must share a sender or a receiver");a.set(o,l)})}var Sr={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};function je(t,e,a,r){let[n,o]=Sr[e],[i,l]=t,d=[i+56*n+(o?a:0),l+(o>0?98:56)*o+(n?a:0)],s=n?Math.max(24,r-44):20;return[d,[d[0]+n*s,d[1]+o*s]]}function Oe([t,e],[a,r]){return t===a?e<r?"bottom":"top":t<a?"right":"left"}function Ne(t,e,a,r){let n=Math.min(t[0],e[0]),o=Math.max(t[0],e[0]),i=Math.min(t[1],e[1]),l=Math.max(t[1],e[1]);for(let[d,s]of a.values())if(n<d+54&&o>d-54&&i<s+48&&l>s-54||n<d+r&&o>d-r&&i<s+96&&l>s+48)return!0;return!1}function Cr(t){let e=[];for(let a of t){let r=e.at(-2),n=e.at(-1);if(!(n&&a[0]===n[0]&&a[1]===n[1])){if(r&&n&&(r[0]===n[0]&&n[0]===a[0]||r[1]===n[1]&&n[1]===a[1])){if((n[0]-r[0])*(a[0]-n[0])+(n[1]-r[1])*(a[1]-n[1])<0)return;e.pop()}e.push(a)}}return e}function dt(t,e){return Math.abs(t[0]-e[0])+Math.abs(t[1]-e[1])}function*Er(t,e,a,r,n,o){let[i,l]=t,[d,s]=e;yield[[i,s]],yield[[d,l]];let u=[(i+d)/2,n[0]-a+12,n[0]+a-12,o[0]-a+12,o[0]+a-12],p=[(l+s)/2,n[1]-r/2+21,n[1]+r/2+21,o[1]-r/2+21,o[1]+r/2+21];for(let f of u)yield[[f,l],[f,s]];for(let f of p)yield[[i,f],[d,f]];for(let f of u.slice(1))for(let b of p.slice(1))yield[[f,l],[f,b],[d,b]],yield[[i,b],[f,b],[f,s]]}function Qr(t,e,a,r){let n=t[0]===e[0]?0:1;if(t[n]!==a[n]||a[n]!==r[n])return!1;let o=n===1?0:1;return Math.max(Math.min(t[o],e[o]),Math.min(a[o],r[o]))<Math.min(Math.max(t[o],e[o]),Math.max(a[o],r[o]))}function Tr(t,e,a){return a.some(({points:r})=>r.some((n,o)=>o>0&&Qr(t,e,r[o-1],n)))}function zr(t,e,a,r){let n=t.length*28;for(let o=1;o<t.length;o++){let i=t[o-1],l=t[o];if(Ne(i,l,e,a))return 1/0;n+=dt(i,l),Tr(i,l,r)&&(n+=350)}return n}function Re(t,e,a,r,n,o,i){let{edge:l}=t,d=e.get(l.from),s=e.get(l.to),u=d===s,p=l.fromPort??(u?l.toPort==="right"?"left":"right":Oe(d,s)),f=l.toPort??(u?p==="top"?"right":"top":Oe(s,d)),[b,M]=je(d,p,o,a),[h,c]=je(s,f,o,a),m=t.points,L=1/0;for(let w of Er(M,c,r,n,d,s)){let y=Cr([b,M,...w,c,h]);if(!y)continue;let v=zr(y,e,a,i);v<L&&(m=y,L=v)}return m}function De(t,e,a){return t.edge.fromPort||t.edge.toPort?!0:t.points.some((r,n,o)=>n>0&&Ne(o[n-1],r,e,a))}function Pr(t,e,a,r){if(t[0]===e[0]==(a[0]===r[0]))return;let[n,o]=t[0]===e[0]?[t[0],a[1]]:[a[0],t[1]],i=[n,o];if(Math.min(dt(t,i),dt(e,i),dt(a,i),dt(r,i))!==0&&dt(t,i)+dt(e,i)===dt(t,e)&&dt(a,i)+dt(r,i)===dt(a,r))return i}function Be(t){return t.flatMap(e=>e.points.slice(1).map((a,r)=>({a:e.points[r],b:a,route:e,index:r})))}function Ir(t,e,a){let{route:r,a:n,b:o,index:i}=t;for(let l of e){if(l.route===r)continue;let d=Pr(n,o,l.a,l.b);if(!d)continue;let s=[r.edge.id,l.route.edge.id].sort(),u=JSON.stringify(s);a.all.set(u,s);let p=r.jumps?.get(i)??[];if(dt(n,d)<21||dt(o,d)<21||p.some(f=>dt(d,f)<20)){a.conflicts.set(u,s);continue}a.bridged++,p.push(d),r.jumps??=new Map,r.jumps.set(i,p)}}function pe(t){let e={bridged:0,conflicts:new Map,all:new Map},a=[],r=[];for(let n of Be(t)){let o=n.a[1]===n.b[1];Ir(n,o?r:a,e),(o?a:r).push(n)}return e}function Fe(t){if(!t.some(a=>a.edge.waypoint))return;let e=Be(t);for(let a of t){if(!a.edge.waypoint)continue;let r=e.filter(n=>n.route===a).sort((n,o)=>dt(o.a,o.b)-dt(n.a,n.b));for(let{a:n,b:o}of r){let i=jr(n,o,a,e);if(i){a.step=i;break}}}}function jr(t,e,a,r){for(let n of[.5,.32,.68,.2,.8]){let o=t[0]+(e[0]-t[0])*n,i=t[1]+(e[1]-t[1])*n,l=[o,i];if(Math.min(dt(t,l),dt(l,e))<29)continue;if(!r.some(s=>s.route!==a&&o>Math.min(s.a[0],s.b[0])-49&&o<Math.max(s.a[0],s.b[0])+49&&i>Math.min(s.a[1],s.b[1])-49&&i<Math.max(s.a[1],s.b[1])+49))return l}}var Tt=56,Ut=98,wt=56,Gt=Tt+Ut+64,We=56;function J(t,e){let a=0;for(let r of t)a+=/[ -~]/.test(r)&&!/[MW@%]/.test(r)?.75:1.1;return Math.ceil(a*e)}function Or(t){let e=new Map;for(let{at:[a],zone:r}of t.nodes){if(!r||e.has(a)&&e.get(a)!==r)return;e.set(a,r)}if(!(e.size<2))return[...e].sort(([a],[r])=>a-r)}function Nr(t,e,a,r){let n=[];for(let[o,i]of t??[]){let l=e/2+(2*o-a-1)*r,d=n.at(-1);d&&d.zone===i&&d.x+d.width===l?d.width+=r*2:n.push({x:l,width:r*2,zone:i})}return n}function Rr(t,e,a,r){let n=t.edges.some(d=>d.fromPort||d.toPort||d.waypoint);return{rowStep:n?e?260:242:a?204:r?Gt/2:e?Gt+42:Gt,topPadding:n?a?66:34:0,bottomPadding:n?44:0}}function Dr(t){let e=64,a=0,r=0,n=Or(t),o=!n&&t.nodes.some(m=>m.zone),i=new Map;t.nodes.forEach(({id:m,at:[L,w],label:y,zone:v},Q)=>{let B=`${L},${w}`;if(i.has(B))throw new X(t.id,`nodes[${Q}].at`,`cell occupied by ${i.get(B)}`);i.set(B,m),a=Math.max(a,L),r=Math.max(r,w),e=Math.max(e,Math.ceil(J(v??"",12)/2)+16,Math.ceil(J(y,16)/2)+6,Math.ceil(J(m,12)/2)+6)});let l=Gr(t),d=Math.max(e+64,(n?wt:e)+l+26),s=Math.max(320,2*d*(a+1),J(t.title,20)+J(t.id,13)+100),u=new Map(t.nodes.map(m=>[m.id,m.at[0]])),p=!o&&t.nodes.every(({at:[m,L]})=>!i.has(`${m},${L+1}`))&&t.edges.every(m=>Math.abs(u.get(m.from)-u.get(m.to))===1),{rowStep:f,topPadding:b,bottomPadding:M}=Rr(t,o,!!n,p),h=We+r*f+Gt+(o?54:n?32:12)+b+M;if(!Number.isSafeInteger(s)||!Number.isSafeInteger(h))throw new X(t.id,"nodes","grid exceeds the renderable coordinate range");let c=Nr(n,s,a,d);return{width:s,height:h,halfWidth:e,halfStep:d,rowStep:f,lastCol:a,zoned:o,topPadding:b,columnsLayout:c}}function zt(t){let{width:e,height:a,halfWidth:r,halfStep:n,rowStep:o,lastCol:i,zoned:l,topPadding:d,columnsLayout:s}=Dr(t),u=new Map;for(let{id:w,at:[y,v]}of t.nodes)u.set(w,[e/2+(2*y-i)*n,We+d+(l?135:s.length?124:100)+v*o]);let p=new Map,f=new Map;for(let w of t.edges){let y=qe(w),v=p.get(y)??[];v.push(w),p.set(y,v)}for(let w of p.values()){let y=w.length===2?w.some(v=>v.annotation||v.metric)?66:40:Math.min(24,48/w.length);w.forEach((v,Q)=>{f.set(v.id,(Q-(w.length-1)/2)*y)})}function b(){let w=new Map;return(y,v,Q,B)=>{let k=Math.min(v,Q),C=Math.max(v,Q),Z=[0,-10,10,-20,20].map(I=>y+I+B).filter(I=>Math.abs(I-y)<=24).find(I=>!(w.get(I)??[]).some(([R,et])=>k<et&&R<C))??y+B,j=w.get(Z)??[];return j.push([k,C]),w.set(Z,j),Z}}let M=b(),h=b(),c=[];for(let w of t.edges){let y=u.get(w.from),v=u.get(w.to),Q=f.get(w.id),B={edge:w,points:Br(y,v,n,u,Q,M,h)};De(B,u,r)&&(B.points=Re(B,u,r,n,o,Q,c)),c.push(B)}let m=qr(c,u,n,p);Fe(c);let L=Fr(t,u,n,l);return{width:e,height:a,centers:u,routes:c,halfWidth:r,bands:L,bundles:m,columnsLayout:s}}function Br(t,e,a,r,n,o,i){let[l,d]=t,[s,u]=e,p=Math.sign(s-l),f=Math.sign(u-d);if(!p&&!f){let y=l+a-24+n;return[[l+wt,d+n],[y,d+n],[y,d-78+n/2],[l+n,d-78+n/2],[l+n,d-Tt]]}if(!p){for(let[y,v]of r.values())if(y===l&&(v-d)*(v-u)<0){let Q=l+a-24+n;return[[l+wt,d+n],[Q,d+n],[Q,u+n],[l+wt,u+n]]}return[[l+n,d+(f>0?Ut:-Tt)],[l+n,u+(f>0?-Tt:Ut)]]}let b=[l+p*wt,d+f*12+n],M=[s-p*wt,u-f*12+n];if(!f&&!Wr(r,l,s,d))return[b,M];let h=l+p*a,c=s-p*a;if(h===c){let y=i(h,b[1],M[1],n);return[b,[y,b[1]],[y,M[1]],M]}let m=o(d+(f>0?Ut+32:-Tt-32),h,c,n/2),L=i(h,b[1],m,n),w=i(c,m,M[1],n);return[b,[L,b[1]],[L,m],[w,m],[w,M[1]],M]}function Fr(t,e,a,r){let n=[];if(r)for(let{id:o,zone:i}of[...t.nodes].sort((l,d)=>l.at[1]-d.at[1]||l.at[0]-d.at[0])){if(!i)continue;let[l,d]=e.get(o),s=n.at(-1);s&&s.zone===i&&s.y===d&&s.x+s.width===l-a?s.width+=2*a:n.push({zone:i,x:l-a,y:d,width:2*a})}return n}function Wr(t,e,a,r){for(let[n,o]of t.values())if(o===r&&(n-e)*(n-a)<0)return!0;return!1}function ue(t){let e=t.metric;return e?e.label+" "+e.values.at(-1)+" "+e.unit:""}function Pt(t){return Math.max(J(t.label??"",12),J(t.annotation??"",12)+(t.marker?20:0),J(t.bundle??"",12),t.metric?J(ue(t),12)+(t.metric.warningAbove===void 0?0:14):0,t.span?J(t.span.durationMs+" ms",12):0)}function qr(t,e,a,r){let n=new Map;for(let i of t){let l=i.edge.bundle;if(!l)continue;let d=n.get(l)??[];d.push(i),n.set(l,d)}let o=[];for(let[i,l]of n){if(l.some(({edge:s})=>s.fromPort||s.toPort||r.get(qe(s)).length>1))continue;let d=Ur(i,l,e,a);d&&o.push(d)}return o}function Ur(t,e,a,r){if(e.length<2)return;let n=e[0].edge,o=e.every(({edge:f})=>f.to===n.to),i=a.get(o?n.to:n.from),l=e.map(({edge:f})=>a.get(o?f.from:f.to)),d=l[0][0];if(Math.abs(d-i[0])!==2*r||l.some(f=>f[0]!==d)||new Set(l).size!==e.length)return;let s=Math.sign(d-i[0]),u=i[0]+s*r,p=[];return e.forEach((f,b)=>{let M=l[b][1],h=[u,M],c=[d-s*wt,M];p.push(h),f.joined=!0,f.points=o?[c,h]:[h,c]}),{label:t,ids:e.map(f=>f.edge.id),start:[i[0]+s*wt,i[1]],joint:[u,i[1]],ends:p,incoming:o}}function Gr(t){let e=0,a=new Map(t.nodes.map(r=>[r.id,r.at]));for(let r of t.edges){let[n,o]=a.get(r.from),[i,l]=a.get(r.to),d=(r.annotation||r.metric||r.span)&&!r.bundle&&o===l&&Math.abs(n-i)===1,s=Pt(r);e=Math.max(e,d?Math.ceil(s/2):s)}return e}function qe(t){return JSON.stringify([t.from,t.to].sort())}var Yt=24,Ue=1.5,Yr=4,Kr=.7,Xr=12,_r=1.1,Ge=3,Jr=2.5,tn=14,en=22,an=17,rn=6;function Kt(t,e,a){return Math.max(e,Math.min(a,t))}function nn(t,e){let a=Ge;for(let r of e){let n=Math.abs(r.x-t.x),o=r.y-t.y;r!==t&&(Math.abs(o)<110?a=Math.min(a,2*(n-tn)/(t.width+r.width)):o>0&&n<110&&(a=Math.min(a,(o-124)/26)))}return Math.max(1,a)}function Ye(t){let e=[];for(let a of t.controls.values()){let r=a.hasAttribute("data-node")?a.querySelector(":scope > text"):null;if(r){let{e:n,f:o}=a.transform.baseVal.getItem(0).matrix;e.push({group:a,x:n,y:o,width:J(r.textContent??"",16)*1.08})}}for(let a of e)a.group.style.setProperty("--relay-label-room",nn(a,e).toFixed(2))}function on(t,e){let a=Kt(Xr/(16*e),1,Ge),r=Kt(14/e,16,22);t.svg.style.setProperty("--relay-link-size",r.toFixed(2)+"px");let n=Kt(_r/(1.75*e),1,Jr),o=Kt(an/(en*e),1,rn);t.svg.style.setProperty("--relay-label-boost",a.toFixed(3)),t.svg.style.setProperty("--relay-line-boost",n.toFixed(3)),t.svg.style.setProperty("--relay-badge-boost",o.toFixed(3))}function Xt(t){let e=t.offsetWidth,a=t.getBoundingClientRect().width;return e&&a?a/e:1}function It(t){let e=t.viewport,a=e.getBoundingClientRect(),r=t.svg.getBoundingClientRect(),n=Xt(e);return{left:(r.left-a.left)/n-e.clientLeft+e.scrollLeft,top:(r.top-a.top)/n-e.clientTop+e.scrollTop}}function Ke(t,e){function a(u){return u.svg.viewBox.baseVal}function r(u=t()){return u.svg.clientWidth/Math.max(1,a(u).width)}function n(u){let p=u.viewport,f=Math.max(1,p.clientWidth-2*Yt)/Math.max(1,a(u).width),b=Math.max(1,p.clientHeight-2*Yt)/Math.max(1,a(u).height);return Math.min(f,b,Ue)}function o(u,p){let f=Math.min(.25,n(u)),b=Math.max(f,Math.min(Yr,p));u.root.removeAttribute("data-fit"),u.svg.style.width=a(u).width*b+"px",u.svg.style.setProperty("min-width","0","important"),on(u,b),u.root.dataset.detailLevel=b<Kr?"far":"near"}function i(u,p=.5,f=.5){let b=t(),{viewport:M,svg:h}=b,c=It(b),m=(M.scrollLeft+p*M.clientWidth-c.left)/Math.max(1,h.clientWidth),L=(M.scrollTop+f*M.clientHeight-c.top)/Math.max(1,h.clientHeight);o(b,u);let w=It(b);M.scrollLeft=w.left+m*h.clientWidth-p*M.clientWidth,M.scrollTop=w.top+L*h.clientHeight-f*M.clientHeight,b.root.removeAttribute("data-auto-frame"),e()}function l(u=t()){let p=u.viewport;return!p.clientWidth||!p.clientHeight?!1:(o(u,n(u)),p.scrollLeft=(p.scrollWidth-p.clientWidth)/2,p.scrollTop=(p.scrollHeight-p.clientHeight)/2,u.root.dataset.framed="",u.root.dataset.autoFrame="",e(),!0)}function d(u){let p={left:1/0,top:1/0,right:-1/0,bottom:-1/0};for(let f of u){let b=f.getBoundingClientRect();p.left=Math.min(p.left,b.left),p.top=Math.min(p.top,b.top),p.right=Math.max(p.right,b.right),p.bottom=Math.max(p.bottom,b.bottom)}return Number.isFinite(p.left)?p:void 0}function s(u){let p=t(),{viewport:f,svg:b}=p,M=b.getBoundingClientRect(),h=d(u);if(!h||!M.width||!f.clientWidth)return;let c=r(p)*Xt(f),m=Math.max(1,h.right-h.left)/c,L=Math.max(1,h.bottom-h.top)/c,w=Math.min((f.clientWidth-2*Yt)/m,(f.clientHeight-2*Yt)/L,Ue),y=((h.left+h.right)/2-M.left)/M.width,v=((h.top+h.bottom)/2-M.top)/M.height;o(p,w);let Q=It(p);f.scrollLeft=Q.left+y*b.clientWidth-f.clientWidth/2,f.scrollTop=Q.top+v*b.clientHeight-f.clientHeight/2,p.root.removeAttribute("data-auto-frame"),e()}return{scale:r,zoomTo:i,frame:l,frameItems:s}}function Xe(t,e,a,r){let n=t.viewport,o=t.svg.viewBox.baseVal,i=n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1,l=e.parentElement;if(l.hidden=!i,!i||!a)return;let d=168,s=Math.round(Math.max(48,Math.min(150,d*o.height/o.width)));(e.width!==d*2||e.height!==s*2)&&(e.width=d*2,e.height=s*2,e.style.width=d+"px",e.style.height=s+"px");let u=e.width/o.width,p=e.height/o.height;a.clearRect(0,0,e.width,e.height),a.fillStyle=r.grid,a.fillRect(0,0,e.width,e.height);for(let[c,m]of t.controls)if(m.hasAttribute("data-node")){let L=m.transform.baseVal.getItem(0).matrix;a.fillStyle=c===t.selected?r.accent:m.hasAttribute("data-faded")?r.shade:r.trace,a.fillRect((L.e-o.x-40)*u,(L.f-o.y-32)*p,Math.max(3,80*u),Math.max(3,78*p))}let f=t.svg,b=It(t),M=e.width/Math.max(1,f.clientWidth),h=e.height/Math.max(1,f.clientHeight);a.strokeStyle=r.text,a.lineWidth=3,a.strokeRect((n.scrollLeft-b.left)*M+1,(n.scrollTop-b.top)*h+1,Math.max(3,n.clientWidth*M-2),Math.max(3,n.clientHeight*h-2))}function _e(t,e,a){let r=t.viewport,n=t.svg,o=e.getBoundingClientRect(),i=a.detail?(a.clientX-o.left)/o.width:.5,l=a.detail?(a.clientY-o.top)/o.height:.5,d=It(t);r.scrollLeft=d.left+i*n.clientWidth-r.clientWidth/2,r.scrollTop=d.top+l*n.clientHeight-r.clientHeight/2,t.root.removeAttribute("data-auto-frame")}var Me={call:"One-way",both:"Two-way",event:"Event",stream:"Stream",replication:"Replication",optional:"Optional",fallback:"Fallback"};function fe(t){return t.bundle?"event":t.direction==="both"&&(!t.kind||t.kind==="call")?"both":t.kind??"call"}function Je(t){let e=fe(t);return e==="call"?t.kind?"Call":void 0:(t.direction==="both"&&e!=="both"?"Two-way ":"")+Me[e]}function sn(t){switch(t){case"event":return\' stroke-dasharray="7 5"\';case"optional":return\' stroke-dasharray="1 7" stroke-linecap="round"\';case"fallback":return\' stroke-dasharray="14 5 3 5"\';case"replication":return\' stroke-dasharray="14 4"\';default:return""}}function ta(t,e,a,r,n){let o=e==="stream"||e==="replication",i=o?\'<g pointer-events="none"><path d="\'+t+\'" stroke="\'+r+\'" fill="none" stroke-width="2.75"/></g>\':"";return`<path d="${t}" fill="none" stroke="${a}" stroke-width="${o?n+4:n}" stroke-linejoin="round"${sn(e)}/>${i}`}function ea(t,e,a,r,n){let o=fe(t.edge);return`<path d="${e}" fill="none" stroke="${r.background}" stroke-width="${o==="stream"||o==="replication"?11:7}"/>`+ta(e,o,a,r.background,n?3:2.1)}function _t(t){let e=new Set(t.edges.map(fe));return Object.keys(Me).filter(a=>e.has(a)).map(a=>({kind:a,label:Me[a]}))}function Jt(t,e,a){return ta("M1 0H50",t,e,a,2.4)+`<path d="M56 0l-11-5.5v11Z${t==="both"?"M0 0l11-5.5v11Z":""}" fill="${e}"/>`}var ln={encrypt:"M-7 -2h14v11H-7ZM-5 -2v-3a5 5 0 0 1 10 0v3M0 2v3",authenticate:"M0 -10l9 3v6Q8 6 0 10Q-8 6-9-1v-6ZM-4 0l3 3 5-6",compress:"M-9-9l6 6m0-5v5h-5M9-9 3-3v-5m0 5h5M9 9 3 3v5m0-5h5M-9 9l6-6h-5m5 0v5",transform:"M-10-5H5m-4-4 4 4-4 4M10 5H-5m4-4-4 4 4 4",retry:"M8-4A9 9 0 1 0 8 4M8-10v6H2",decision:"M-10 0H-5L2-7H9M-5 0l7 7h7M6-10l3 3-3 3M6 4l3 3-3 3"},jt={encrypt:"Encryption",authenticate:"Authentication",compress:"Compression",transform:"Transformation",retry:"Retry",decision:"Decision"};function aa({edge:t,step:e},a){if(!t.waypoint||!e)return"";let r=t.waypoint==="decision"?"M0-22 22 0 0 22-22 0Z":"M-12-17H12L17-12V12L12 17H-12L-17 12V-12Z";return`<g data-waypoint="${t.waypoint}" transform="translate(${e.join(" ")})" fill="${a.top}" stroke="${a.accent}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><title>${jt[t.waypoint]}</title><path d="${r}"/><path d="${ln[t.waypoint]}" fill="none"/></g>`}function he(t,e,a){if(!a?.length)return"";let r=Math.sign(e[0]-t[0]),n=Math.sign(e[1]-t[1]),o=([i,l])=>r*i+n*l;return a.sort((i,l)=>o(i)-o(l)).map(([i,l])=>{let d=i+Math.abs(n)*12,s=l-Math.abs(r)*12;return` L${i-9*r} ${l-9*n} C${d-9*r} ${s-9*n} ${d+9*r} ${s+9*n} ${i+9*r} ${l+9*n}`}).join("")}function G(t){return t.replace(/[^\\u0009\\u000a\\u000d\\u0020-\\ud7ff\\ue000-\\ufffd\\u{10000}-\\u{10ffff}]/gu,"\\uFFFD").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll(\'"\',"&quot;").replaceAll("\'","&apos;").replaceAll("\\r","&#13;").replaceAll(`\n`,"&#10;").replaceAll("	","&#9;")}var Ot=`/* Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"Inter";font-weight:400;src:url(data:font/woff2;base64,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) format("woff2")}\n/* Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"Inter";font-weight:700;src:url(data:font/woff2;base64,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) format("woff2")}\n/* Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-LightItalic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Regular.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Italic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-Medium.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-MediumItalic.ttf: Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono)\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttp://scripts.sil.org/OFL\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n"Font Software" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n"Reserved Font Name" refers to any names specified as such after the\ncopyright statement(s).\n\n"Original Version" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n"Modified Version" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n"Author" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION and CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n */\n@font-face{font-family:"DM Mono";font-weight:400;src:url(data:font/woff2;base64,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) format("woff2")}`,dn=["manual","minimal","monochrome"];function ra(t,e){let{profile:a="manual",width:r=1120,optimize:n=!0}=e;if(!dn.includes(a))throw new RangeError("Choose manual, minimal or monochrome");if(!Number.isSafeInteger(r)||r<320||r>16384)throw new RangeError("Choose an integer SVG width from 320 to 16384 pixels");let o=r/t,i=n?Math.min(26,Math.max(15,Math.ceil(14/o))):15;return{profile:a,width:r,scale:o,size:i,optimize:n,collisions:new Set,crossings:{bridged:0,conflicts:new Map}}}function na(t,e){let a=t.edges.map(({metric:r,span:n,annotation:o,marker:i,...l})=>e?l:{...l,...o&&{annotation:o},...i&&{marker:i}});return{...t,edges:a}}function oa(t){return{...t,background:"#ffffff",text:"#141414",ink:"#151515",trace:"#222222",header:"#f3f3f3",muted:"#454545",accent:"#202020",top:"#ffffff",side:"#dddddd",board:"#eeeeee",shade:"#646464",stripe:"#111111",gold:"#626262",grid:"#bcbcbc",warning:"#222222"}}function ia(t,e,a){return t.map(({zone:r,x:n,width:o},i)=>{let l=r.toUpperCase(),d=n+64+J(l,15),s=n+o-18,u=d<s?`<path d="M${d} 85H${s}" stroke="${e.shade}" opacity=".6"/>`:"",p=i?`<path d="M${n} 116V${a-16}" stroke="${e.shade}" opacity=".5" stroke-dasharray="4 8"/>`:"";return`<g data-zone="${G(r)}" font-family="DM Mono,monospace" font-size="15" letter-spacing="1.25">\n <text x="${n+16}" y="90" fill="${e.accent}">${String(i+1).padStart(2,"0")}</text>\n <text x="${n+51}" y="90" fill="${e.muted}">${G(l)}</text>${u}${p}</g>`}).join("")}var cn={lock:"M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l4 2",refresh:"M4 9a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 15a8 8 0 0 1-14 3l-2-3m0 5v-5h5",limit:"M3 16h6V8h6v8h6M3 11h2m14 0h2"};function sa(t,e,a,r,n,o){if(!t.marker||!t.annotation)return"";let i=e-(o||J(t.annotation,r*.8))/2-r*1.37;return`<path data-note-marker="${G(t.id)}" transform="translate(${i} ${a-r*.95}) scale(${r/20})" d="${cn[t.marker]}" fill="none" stroke="${n.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`}function la(t,e,a,r){let n=_t(t),o=Math.min(210,Math.floor((e-48)/n.length));return o<176?"":`<g transform="translate(0 ${a})" font-family="Inter,Arial,sans-serif" font-size="16" fill="${r.muted}"><path d="M0 0H${e}" stroke="${r.grid}"/>${n.map(({kind:i,label:l},d)=>`<g transform="translate(${30+d*o} 33)">${Jt(i,r.trace,r.background)}<text x="68" y="6">${l}</text></g>`).join("")}</g>`}var ct={"mission-control":{background:"#101b1e",header:"#162327",grid:"#304346",text:"#f1f0df",muted:"#a1b7b9",trace:"#79daca",stripe:"#ef5125",accent:"#ff7942",gold:"#f6bb56",warning:"#ffb55f",ink:"#e0e5d9",top:"#344e51",side:"#1c3035",board:"#152428",shade:"#819a99"},manual:{background:"#f5f2e7",header:"#e4e3d8",grid:"#c5c6ba",text:"#1f3033",muted:"#4d6263",trace:"#2f6063",stripe:"#8c2915",accent:"#bc4016",gold:"#d88819",warning:"#963407",ink:"#263c40",top:"#fdfbf4",side:"#d8dace",board:"#eeeadd",shade:"#71857f"}};function me(t,e,a=2){if(typeof t!="string"||!t.trim()||/[^0-9eE., +\\-MmZzLlHhVvCcSsQqTtAa]/.test(t))throw new TypeError("Expected SVG path coordinates");return`<path d="${t}" fill="none" stroke="${e}" stroke-width="${a}" stroke-linejoin="round" stroke-linecap="round"/>`}function da(t,e){let a=ct[e];return me(t.outline,a.ink,2.4)+(t.detail?me(t.detail,a.muted,1.5):"")+(t.signal?me(t.signal,a.trace,3):"")}function ge(t,e){let a=[],r=n=>/[ -~]/.test(n)?9:15;for(let n of t.split(/\\r\\n?|\\n/)){let o="",i=0;for(let l of n.match(/\\S+/gu)??[]){let d=0;for(let s of l)d+=r(s);o&&i+9+d>e&&(a.push(o),o="",i=0),o&&(o+=" ",i+=9);for(let s of l)i+r(s)>e&&(a.push(o),o="",i=0),o+=s,i+=r(s)}o&&a.push(o)}return a}function ca({id:t,label:e}){return t===e?t:t+" \\xB7 "+e}function pa(t,e,a,r,n,o,i){let l=n?t.nodes.filter(p=>p.description):[];if(!l.length&&!i)return{height:a,markup:""};let d=r===ct.manual?r.stripe:r.accent,s=a,u=[];if(i&&o){let p=t.nodes.find(M=>M.id===o),f=t.edges.find(M=>M.id===o),b=ge(p?ca(p):f?`${o} \\xB7 ${f.from} \\u2192 ${f.to}`:o,e-162);u.push(`<g data-direction="${i}">\n      <path d="M22 ${s+13}h4v16h-4z" fill="${r.accent}"/>\n      <text x="36" y="${s+26}" fill="${d}" font-weight="bold" letter-spacing="1">${i.toUpperCase()}</text>\n      ${b.map((M,h)=>`<text x="140" y="${s+26+18*h}">${G(M)}</text>`).join("")}\n    </g>`),s+=42+(b.length-1)*18}if(l.length){let p=Math.min(l.length,Math.max(1,Math.floor(e/480))),f=(e-20)/p;u.push(`<path d="M20 ${s+1}H${e-20}" stroke="${r.grid}"/>\n      <text x="22" y="${s+27}" fill="${r.muted}" font-weight="bold" letter-spacing="1.5">COMPONENT NOTES</text>\n      <text x="${e-22}" y="${s+27}" text-anchor="end" fill="${r.muted}">${String(l.length).padStart(2,"0")}</text>`),s+=42;for(let b=0;b<l.length;b+=p){let M=0;l.slice(b,b+p).forEach((h,c)=>{let m=22+f*c,L=ge(ca(h),f-30),w=ge(h.description,f-30),y=h.id===o?d:r.trace;u.push(`<g data-note="${G(h.id)}" transform="translate(${m} ${s})">\n          <path d="M0 0H${f-24}" stroke="${r.grid}"/>\n          <path d="M0 0h24" stroke="${y}" stroke-width="3"/>\n          ${L.map((v,Q)=>`<text y="${21+18*Q}" fill="${y}" font-weight="bold">${G(v)}</text>`).join("")}\n          ${w.map((v,Q)=>`<text y="${25+18*(L.length+Q)}">${G(v)}</text>`).join("")}\n        </g>`),M=Math.max(M,26+18*(L.length+w.length))}),s+=M}s+=4}return{height:s,markup:`<g font-family="monospace" font-size="13" fill="${r.text}">\n      <rect y="${a}" width="100%" height="${s-a}" fill="${r.header}"/>\n      ${u.join(`\n`)}\n    </g>`}}function Vt(t,e){let a=t.edges.filter(o=>o.id===e||o.from===e||o.to===e),r=new Set([e]);for(let o of a)r.add(o.from),r.add(o.to);let n=t.nodes.filter(o=>r.has(o.id));if(n.length===0)throw new RangeError("Unknown target "+e);return{nodes:n,edges:a}}function Nt(t,e,a){if(a!=="upstream"&&a!=="downstream")throw new RangeError("Expected upstream or downstream");let r=a==="upstream",n=t.edges.find(d=>d.id===e),o=new Set([n?r?n.from:n.to:e]);if(n?.direction==="both"&&(o.add(n.from),o.add(n.to)),!n&&!t.nodes.some(d=>d.id===e))throw new RangeError("Unknown target "+e);let i=pn(t,r),l=new Set(n?[n]:[]);for(let d of o)for(let s of i.get(d)??[])l.add(s),o.add(s.from===d?s.to:s.from);return n&&(o.add(n.from),o.add(n.to)),{nodes:t.nodes.filter(d=>o.has(d.id)),edges:[...l]}}function pn(t,e){let a=new Map;for(let r of t.edges){let n=e?r.to:r.from;if(r.direction==="both"&&r.from!==r.to){let i=e?r.from:r.to,l=a.get(i)??[];l.push(r),a.set(i,l)}let o=a.get(n)??[];o.push(r),a.set(n,o)}return a}function un(t,e){return t.left<e.right&&e.left<t.right&&t.top<e.bottom&&e.top<t.bottom}function be(t,e,a,r,n,o,i,l=[],d=12){let s=Mn(t,e,a,l),u=[];for(let M of t){let j=function(){for(let F=c.length-1;F>0&&A>0;F--){let[W,D]=c[F-1],[Y,tt]=c[F];if(D===tt&&Math.abs(W-Y)>=y*2)for(let rt of[.5,.75,.25]){let O=(Y-W)*rt;if(Math.min(Math.abs(O),Math.abs(Y-W-O))<y)continue;let at=Math.max(15,v+7)+Q+hn(m,D),it=fn(M,D,e);Z(W+O,D+it*at),Z(W+O,D-it*at)}}},I=function(){for(let F=1;F<c.length&&A>0;F++){let[W,D]=c[F-1],[Y,tt]=c[F];if(W===Y){let rt=mn(W,D,tt,m);Z(W-y-rt.gap,rt.y),Z(W+y+rt.gap,rt.y)}}},R=function(){for(let F=1;F<c.length&&A>0;F++){let[W,D]=c[F-1],[Y,tt]=c[F],rt=Math.abs(W-Y)+Math.abs(D-tt),O=W===Y?v+Q:y;for(let at=O;at<=rt-O&&A>0;at+=Math.max(8,rt/48))for(let it of[-1,1])W===Y?Z(W+it*(y+7),D+Math.sign(tt-D)*at):Z(W+Math.sign(Y-W)*at,D+it*(15+Q))}};var p=j,f=I,b=R;let{edge:h,points:c,step:m}=M,L=bn(M,d,o);if(!L)continue;let{caption:w,radius:y,halfHeight:v,extra:Q,marker:B,noteWidth:k}=L,C,A=1/0,Z=(F,W)=>{if(A===0)return;let D={left:F-y,right:F+y,top:W-v-Q,bottom:W+v+Q};if(D.left<2||D.right>r-2||D.top<60||D.bottom>n-2)return;let Y=0;for(let tt of s)if(un(D,tt)&&Y++,Y>=A)return;C=D,A=Y};if(j(),I(),R(),!C){let[F,W]=c[0],[D,Y]=c[1],tt=Math.max(y+2,Math.min(r-y-2,(F+D)/2)),rt=Math.max(60+v+Q,Math.min(n-v-Q-2,(W+Y)/2-v-Q-9));C={left:tt-y,right:tt+y,top:rt-v-Q,bottom:rt+v+Q}}A>0&&i?.(h.id);let et=C;u.push({id:h.id,text:w,marker:B,noteWidth:k,edge:h,x:et.left+y,y:et.top+v+Math.round(d*.32)}),s.push(et)}return u}function Mn(t,e,a,r){let n=r.map(({zone:o,x:i,y:l})=>({left:i+24,right:i+36+J(o,12),top:l-110,bottom:l-88}));for(let[o,i]of e.values())n.push({left:o-54,right:o+54,top:i-54,bottom:i+48}),n.push({left:o-a,right:o+a,top:i+48,bottom:i+96});for(let{points:o,step:i}of t){if(i){let[l,d]=i;n.push({left:l-23,right:l+23,top:d-23,bottom:d+23})}for(let l=1;l<o.length;l++){let[d,s]=o[l-1],[u,p]=o[l];n.push({left:Math.min(d,u)-2,right:Math.max(d,u)+2,top:Math.min(s,p)-2,bottom:Math.max(s,p)+2})}}return n}function He(t,e,a){return a?t?26:Math.ceil(e*.7)*2:0}function fn({edge:t,joined:e,points:a},r,n){let o=n.get(t.from)[1];return e&&o===n.get(t.to)[1]||a.length===2&&r>o?1:-1}function hn(t,e){return t&&t[1]===e?24:0}function mn(t,e,a,r){return r&&r[0]===t&&r[1]>=Math.min(e,a)&&r[1]<=Math.max(e,a)?{gap:30,y:r[1]}:{gap:8,y:(e+a)/2}}function gn(t,e){if(t.length!==2||t[0][1]!==t[1][1])return 1/0;let a=Math.abs(t[0][0]-t[1][0]);return e?a:a-60}function bn({edge:t,joined:e,points:a},r,n){let o=n?.has(t.id),i=t.label??(e?"":t.bundle)??"",l=!!(t.annotation||t.span||t.metric);if(!i&&!o&&!l)return;let d=He(!!n,r,!!i&&!!(o||l))/2,s=Math.max(n?12:9,Math.ceil(r*.58)),u=Hn(t,i,r,!!n,gn(a,e));return{caption:i,extra:d,halfHeight:s,...u}}function Hn(t,e,a,r,n){if(a===12)return{marker:!!t.marker,noteWidth:0,radius:Math.max(r?36:0,Math.ceil(Pt(t)/2)+4)};let o=Math.max(0,n-24),i=J(t.annotation??"",a*.8),l=!!t.marker&&i+a*1.35<=o,d=i>o?Math.max(i*.8,o):0,s=Math.max(J(e,a),(d||i)+(l?a*1.35:0));return{marker:l,noteWidth:d,radius:Math.ceil(s/2)+4}}var ua={earth:({disc:t,side:e,top:a,trace:r})=>t(60,48,39,"board")+e("M26 31L40 17L61 10L63 21L52 23L46 33L38 35L41 42L48 45L51 53L40 49L29 43Z")+a("M46 51L57 47L72 58L66 66L61 69L56 81L51 76L51 66L43 59Z")+a("M74 15L88 23L98 42L87 41L82 57L75 53L76 42L67 36L69 27L79 25Z")+r("M31 61Q33 69 44 75M89 62L84 69",2.5),moon:({disc:t,top:e,detail:a,trace:r})=>t(60,48,38,"side")+e("M43 14Q23 70 87 75A38 38 0 0 1 43 14Z")+t(56,33,11,"board")+t(76,57,8,"board")+t(50,58,4)+a("M49 34Q50 27 57 27M72 58Q72 53 77 53")+r("M87 10V24M80 17H94M100 67V77M95 72H105",2),sun:({disc:t,line:e,trace:a})=>t(60,48,25,"side")+t(60,48,18,"top")+e("M60 7V17M60 79V89M19 48H29M91 48H101M31 19L38 26M82 70L89 77M31 77L38 70M82 26L89 19")+a("M45 13L49 21M71 75L75 83M25 33L33 37M87 59L95 63M25 63L33 59M87 37L95 33M45 83L49 75M71 21L75 13",3),comet:({side:t,disc:e,detail:a,trace:r,lamp:n})=>t("M18 50Q26 32 102 9Q78 35 67 64Q54 92 32 83Q11 75 18 50Z")+e(42,60,20,"board")+a("M29 57Q31 48 42 47M54 38L78 25M66 51L80 34")+r("M30 22L57 12M69 79L96 51M75 61L102 34")+n(46,65,5),constellation:({detail:t,trace:e,node:a,top:r})=>t("M17 33L44 14L64 45L96 19M44 14L36 68L83 79")+e("M17 33L36 68L64 45L83 79L96 19",2)+a(17,33,6)+a(44,14,6)+a(36,68,7)+a(83,79,6)+a(96,19,6)+r("M64 29L68 41L80 45L68 49L64 61L60 49L48 45L60 41Z"),eclipse:({disc:t,trace:e,detail:a})=>t(52,48,35,"top")+t(68,48,35,"board")+e("M19 38Q24 20 44 15M19 58Q24 76 44 81M15 48H6M27 21L19 13M27 75L19 83",2.5)+a("M86 25Q103 46 88 68"),galaxy:({line:t,trace:e,lamp:a})=>t("M21 63C-1 35 72 2 88 31S47 77 37 58M99 33C121 61 48 94 32 65S73 19 83 38")+e("M35 26C62 5 103 43 63 58S37 24 65 35M85 70C58 91 17 53 57 38S83 72 55 61",2)+a(60,48,6)+a(22,17)+a(98,79),horizon:({disc:t,top:e,line:a,trace:r,lamp:n})=>t(60,48,39,"side")+t(60,48,32,"board")+e("M30 59L90 37A32 32 0 0 1 30 59Z")+a("M60 13V20M44 18L47 24M76 18L73 24M52 62H68M56 69H64")+r("M36 48H49L60 56L71 48H84")+n(60,46),observations:({box:t,detail:e,top:a,trace:r,lamp:n})=>t(15,13,90,70,"board",3)+e("M45 14V83M75 14V83M15 36H105M15 60H105")+a("M46 37H74V59H46Z")+r("M26 26H36M31 21V31M85 70H95M90 65V75M60 41V55M53 48H67",2.5)+n(92,29)+n(36,70)+n(50,23,2)+n(22,51,2)+n(81,45,2),array:({base:t,line:e,side:a,oval:r,trace:n,indicator:o,detail:i})=>{function l(d,s){return`<g transform="translate(${d} ${s})">`+a("M-8 33L-3 15H3L8 33Z")+e("M-10 33H10")+a("M-18 0Q0 32 18 0Z")+i("M-10 2Q0 27 10 2")+r(0,0,18,5)+n("M-12 0L0-10L12 0M0-10V1",1.9)+o(0,-10,2.7)+"</g>"}return t()+l(60,17)+l(27,30)+l(93,30)+n("M39 64L60 73L81 64M60 56V73",2.4)},console:({side:t,top:e,board:a,line:r,trace:n,detail:o,lamp:i})=>t("M16 20L30 12H105V60L92 80H16Z")+e("M16 20H92V58H16Z")+a("M22 26H54V52H22ZM60 26H86V52H60Z")+r("M92 20L105 12M92 58L105 48")+n("M25 43H31L36 32L42 46L49 37M65 33H80M65 40H76",2)+o("M24 65H57M24 72H48")+i(72,68)+i(83,68),radome:({side:t,top:e,detail:a,board:r,trace:n})=>t("M24 50V72Q60 92 96 72V50Z")+e("M23 50A37 37 0 0 1 97 50Q60 68 23 50Z")+a("M23 50L43 27L60 58L77 27L97 50M43 27H77M30 29L43 27L60 13L77 27L90 29M38 55L60 13L82 55")+r("M52 63H68V80H52Z")+n("M32 63L43 66M77 66L88 63"),payload:({side:t,top:e,line:a,board:r,trace:n})=>t("M20 36L40 21H97V67L78 82H20Z")+e("M20 36L40 21H97L78 36Z")+a("M78 36V82M20 45H78L97 30")+r("M27 51H71V75H27Z")+e("M35 21V12H81V21H74V18H42V21ZM36 51H62V75H36Z")+n("M42 63H56M49 56V70M84 48L91 43M84 57L91 52",2.5),habitat:({side:t,top:e,board:a,line:r,trace:n})=>t("M12 65Q13 23 53 23T95 65V79H12Z")+e("M28 64Q30 28 56 23Q82 30 82 64Z")+a("M42 79V56A12 12 0 0 1 66 56V79Z")+t("M82 54H107V77H82Z")+r("M12 64H42M66 64H82M95 54V17H103")+n("M49 58H59M22 51H30M77 51H85M95 24H105"),airlock:({side:t,disc:e,line:a,node:r,trace:n})=>t("M28 12H92L104 24V72L92 84H28L16 72V24Z")+e(60,48,32,"top")+e(60,48,24,"board")+a("M60 24V72M36 48H84M23 35V61M97 35V61")+r(60,48,10)+n("M43 31L50 38M70 58L77 65M43 65L50 58M70 38L77 31",2.5),gyroscope:({base:t,disc:e,oval:a,trace:r,node:n})=>t()+e(60,39,32,"side")+a(60,39,15,32,"board")+a(60,39,45,12,"side")+r("M37 62L83 16M30 39H90",2.5)+n(60,39,10),recorder:({side:t,top:e,line:a,board:r,trace:n,lamp:o})=>t("M13 30L34 17H107V65L86 78H13Z")+e("M13 30L34 17H107L86 30Z")+a("M86 30V78M95 37V65M101 32V62")+r("M20 37H79V59H20Z")+n("M26 49H33L38 42L45 55L51 47H58M24 68H41",2.5)+o(69,48,5),groundtrack:({box:t,detail:e,trace:a,node:r,lamp:n})=>t(11,17,98,62,"side")+e("M34 18V78M60 18V78M86 18V78M12 37H108M12 58H108")+a("M15 60Q36 5 60 47T105 35",2.5)+r(60,47,7)+n(25,40)+n(96,54),waypoint:({base:t,side:e,disc:a,trace:r,node:n})=>t()+e("M60 72C53 61 34 44 34 30A26 24 0 1 1 86 30Q86 46 60 72Z")+a(60,31,16,"board")+r("M60 18V44M47 31H73",2.5)+n(60,31,5),chronometer:({base:t,side:e,top:a,line:r,board:n,trace:o,lamp:i})=>t()+e("M17 24L30 13H103V52L90 63H17Z")+a("M17 24H90V63H17Z")+r("M90 24L103 13")+n("M22 30H85V57H22Z")+o("M28 36H35V51H28ZM41 36H48V51H41ZM60 36H67V51H60ZM73 36H80V51H73Z",2)+i(54,39,2)+i(54,48,2)};var Ma={cooling:({side:t,oval:e,detail:a,trace:r})=>t("M34 19H86Q71 48 97 76Q60 94 23 76Q49 48 34 19Z")+e(60,19,26,9)+e(60,19,18,5,"board")+a("M42 32Q50 55 35 73M78 32Q70 55 85 73M60 33V75")+r("M32 65Q60 78 88 65M41 39Q60 45 79 39",2.5),radiator:({side:t,board:e,line:a,trace:r})=>t("M13 26H107V70H13Z")+e("M23 19H97V77H23Z")+a("M34 19V77M47 19V77M60 19V77M73 19V77M86 19V77")+r("M10 34H89V48H31V62H110",3.5),chiller:({side:t,top:e,line:a,disc:r,trace:n,detail:o})=>t("M18 24L33 13H102V70L87 82H18Z")+e("M18 24H87V82H18Z")+a("M87 24L102 13")+r(52,53,24,"board")+n("M52 35V71M36 44L68 62M36 62L68 44M47 39L52 44L57 39M47 67L52 62L57 67",2.5)+o("M92 39L97 35M92 46L97 42M92 53L97 49"),vent:({side:t,board:e,line:a,detail:r,trace:n})=>t("M12 24L36 12H107V46L83 58H12Z")+e("M12 24H83V58H12Z")+a("M83 24L107 12")+r("M20 32H74M20 39H74M20 46H74M20 53H74")+n("M31 63Q31 76 17 78M48 63V84M65 63Q65 76 79 78"),heater:({box:t,detail:e,trace:a})=>t(14,49,92,32,"side")+t(21,55,78,20,"board")+e("M32 56V74M46 56V74M60 56V74M74 56V74M88 56V74")+a("M36 41C18 27 50 24 33 11M61 41C43 27 75 24 58 11M86 41C68 27 100 24 83 11"),rain:({top:t,detail:e,trace:a})=>t("M31 50C12 50 8 24 32 23C42 4 72 3 82 25C110 21 110 50 90 50Z")+e("M24 40Q20 32 34 29M44 21Q59 7 73 24")+a("M35 58L27 72M54 58L42 82M73 58L61 82M92 58L84 72",3.5),anemometer:({base:t,line:e,side:a,top:r,node:n,trace:o})=>t()+e("M60 67V14M60 37L28 21M60 37L94 28M60 37L48 60")+a("M13 14Q13 38 38 27L35 11Z")+a("M82 15Q78 38 104 31L105 14Z")+r("M32 52Q29 74 55 70L56 52Z")+n(60,37)+o("M18 18H30M88 20H99M38 57H50",2.5),air:({side:t,top:e,line:a,board:r,trace:n,lamp:o})=>t("M20 24L33 13H97V70L84 83H20Z")+e("M20 24H84V83H20Z")+a("M84 24L97 13")+r("M26 31H78V63H26Z")+n("M31 43H56Q65 43 62 37Q59 33 55 38M31 49H67Q75 49 71 55Q68 59 64 54M31 55H49",2.5)+o(36,72,3)+o(52,72,3)+o(68,72,3),leak:({side:t,top:e,line:a,trace:r,box:n})=>t("M9 16H55V40H9ZM65 16H111V40H65Z")+e("M44 9H55V47H44ZM65 9H76V47H65Z")+a("M55 25H65M55 32H65")+t("M60 39C57 48 48 54 48 61A12 12 0 0 0 72 61Q72 55 60 39Z")+r("M54 60Q54 66 61 66M27 57Q16 68 27 79M93 57Q104 68 93 79M36 62Q30 68 36 74M84 62Q90 68 84 74",2.5)+n(38,79,44,8,"top",2),thermostat:({disc:t,line:e,trace:a,lamp:r})=>t(60,48,39,"side")+t(60,48,31,"board")+e("M35 48H40M80 48H85M60 23V28M43 31L47 35M77 31L73 35")+a("M45 44Q51 38 57 44L45 56H57M64 44L69 40V56M65 56H73M50 66H70",2.5)+r(76,40),microscope:({side:t,top:e,board:a,node:r,trace:n})=>t("M21 82L29 72H91L99 82V87H21Z")+e("M63 28Q111 44 74 77H56Q97 55 57 39Z")+t("M29 43L53 11L71 24L47 56Z")+a("M51 13L58 5L74 17L68 25ZM29 43L43 53L37 60L23 50Z")+r(68,39,9)+n("M18 64H61M41 39L52 24",2.5),flask:({side:t,board:e,line:a,lamp:r})=>t("M45 11H75V18H69V37Q95 45 91 69Q89 86 60 86T29 69Q25 45 51 37V18H45Z")+e("M36 56Q48 48 60 55T84 56Q89 79 60 79T36 56Z")+a("M51 18H69M61 26H69M61 33H69")+r(49,63,4)+r(68,69)+r(63,48),spectrometer:({side:t,board:e,top:a,trace:r,line:n})=>t("M14 19H106V77H14Z")+e("M21 26H99V70H21Z")+a("M39 62L55 32L71 62Z")+r("M7 48H50L60 45L93 30M50 48H93M50 48L60 51L93 66",2.5)+n("M94 31V65"),sample:({side:t,box:e,detail:a,board:r,trace:n})=>t("M38 22H82V74Q82 87 60 87T38 74Z")+e(34,10,52,15,"top",2)+a("M41 13V22M50 13V22M59 13V22M68 13V22M77 13V22")+r("M44 49Q52 42 60 49T76 49V73Q60 85 44 73Z")+n("M49 34H59M49 42H55M49 57H59M49 65H55",2),waveform:({box:t,detail:e,trace:a,node:r})=>t(10,19,100,58,"side",6)+t(17,26,63,44,"board",3)+e("M19 48H78M49 28V68M33 28V68M65 28V68M19 37H78M19 59H78")+a("M21 48H30L36 34L43 62L50 34L57 62L64 48H76",2.5)+r(95,36)+r(95,59),magnet:({side:t,top:e,trace:a,detail:r})=>t("M24 16H45V53A15 15 0 0 0 75 53V16H96V53A36 36 0 0 1 24 53Z")+e("M24 16H45V33H24ZM75 16H96V33H75Z")+a("M31 25H38M82 25H89M85 21V29M54 12V24M66 12V24",2.5)+r("M31 47Q30 72 52 80"),lens:({oval:t,detail:e,trace:a,lamp:r})=>t(60,48,19,39,"side")+e("M60 12V84M13 48H106")+a("M12 23H46L99 48L46 73H12M12 48H99",2.5)+r(99,48,5),prism:({side:t,top:e,board:a,detail:r,line:n,trace:o,lamp:i})=>t("M47 19L65 9L75 15V75L57 86L47 79Z")+e("M47 19L57 25L75 15L65 9Z")+a("M57 25L75 15V75L57 86Z")+r("M62 28L70 23M62 36L70 31M62 64L70 59M62 72L70 67")+n("M8 31H45M8 65H45")+o("M8 48H107L96 37M107 48L96 59",3)+i(37,31)+i(37,65),experiment:({side:t,line:e,trace:a,detail:r})=>t("M21 16H47V24H42V65Q42 80 34 80T26 65V24H21ZM73 16H99V24H94V65Q94 80 86 80T78 65V24H73Z")+e("M16 83H104M26 24H42M78 24H94")+a("M34 48V68M86 35V68",7)+r("M54 36H66M54 46H66M54 56H66"),calibration:({base:t,disc:e,trace:a,lamp:r})=>t()+e(60,37,29,"side")+e(60,37,21,"board")+e(60,37,10,"top")+a("M24 37H45M75 37H96M60 5V21M60 53V70",2.5)+r(60,37,4)};var fa={plc:({side:t,top:e,line:a,board:r,detail:n,trace:o,lamp:i})=>t("M14 25L31 15H106V68L90 79H14Z")+e("M14 25L31 15H106L90 25Z")+a("M90 25V79")+r("M21 31H45V72H21ZM51 31H63V72H51ZM69 31H81V72H69Z")+n("M96 38L101 35M96 45L101 42M96 52L101 49M96 59L101 56")+o("M27 39H39M27 48H34M57 37V42M75 37V42M57 50V55M75 50V55M57 63V66M75 63V66",2.5)+i(31,63),hmi:({side:t,top:e,line:a,board:r,detail:n,trace:o,lamp:i,node:l})=>t("M14 20L25 13H106V68L95 78H14Z")+e("M14 20H95V78H14Z")+a("M95 20L106 13")+r("M20 26H89V58H20Z")+n("M44 26V58M51 34H82M51 41H72")+o("M32 51V34M26 41L32 34L38 41M51 50H67",2.5)+i(27,68)+i(40,68)+i(53,68)+l(79,68,6),actuator:({side:t,oval:e,board:a,top:r,trace:n,line:o})=>t("M15 25H72V71H15Z")+e(15,48,7,23)+e(72,48,10,23)+a("M26 34H57V62H26Z")+r("M69 42H108V54H69Z")+e(108,48,4,6)+n("M33 48H50L44 42M50 48L44 54")+o("M25 71V80M61 71V80"),robot:({side:t,top:e,board:a,line:r,node:n,trace:o})=>t("M22 72H69L80 85H13Z")+e("M27 72L43 32L57 38L48 72Z")+t("M40 29L76 9L86 24L52 44Z")+a("M74 18L86 12L103 43L91 49Z")+r("M97 46V54L84 62V74M97 54L109 62V74")+n(48,36,11)+n(80,17,10)+n(38,68,9)+o("M28 79H55M88 74V66M105 74V66",2.5),encoder:({side:t,oval:e,line:a,trace:r})=>t("M36 19H77A28 29 0 0 1 77 77H36Z")+e(36,48,23,29)+e(36,48,17,22,"board")+e(36,48,7,10)+a("M36 28V34M36 62V68M20 48H26M46 48H52M25 34L29 39M43 57L47 62M25 62L29 57M43 39L47 34")+r("M64 47H71V37H79V57H87V47H96",2.5),joystick:({base:t,side:e,oval:a,top:r,disc:n,trace:o,lamp:i})=>t()+e("M37 64Q37 44 60 44T83 64Q60 78 37 64Z")+a(60,51,18,7)+r("M53 51L63 24L75 28L65 54Z")+n(71,21,14,"side")+o("M66 17L74 14M44 62Q60 70 76 62")+i(32,64),scanner:({side:t,board:e,top:a,detail:r,trace:n})=>t("M25 23L72 10L92 28L45 44Z")+e("M25 23L45 44V58L25 39Z")+a("M45 44L92 28V41L69 50L61 83L43 87L51 56L45 58Z")+r("M54 78L61 56M47 29L67 23M52 34L72 28")+n("M11 46L32 67M13 57L21 65M16 66L19 69M66 62L74 58",2.5),hopper:({line:t,side:e,top:a,board:r,detail:n,trace:o})=>t("M25 21V84M95 21V84M18 84H32M88 84H102M25 67H95")+e("M19 17H101V36L70 61V75H50V61L19 36Z")+a("M19 17L35 9H85L101 17Z")+r("M26 23H94V33H26Z")+n("M37 40L55 56M83 40L65 56")+o("M31 28H65M60 62V70"),crane:({side:t,top:e,board:a,line:r,trace:n,detail:o})=>t("M21 25H34V83H21ZM86 25H99V83H86Z")+e("M11 12H109V28H11Z")+a("M44 9H76V33H44Z")+r("M53 33V52L60 59L67 52V33M14 83H40M80 83H106")+n("M60 59V65Q41 75 58 83Q70 85 70 74M53 20H67")+o("M23 38L32 47L23 56L32 65M88 38L97 47L88 56L97 65"),drive:({side:t,top:e,line:a,board:r,trace:n,node:o,detail:i})=>t("M30 19L47 9H92V75L75 86H30Z")+e("M30 19H75V86H30Z")+a("M75 19L92 9")+r("M36 26H69V48H36ZM36 68H69V79H36Z")+n("M41 37Q47 23 52 37T64 37M42 73H63",2.5)+o(52,58,7)+i("M81 32L87 28M81 39L87 35M81 46L87 42M81 53L87 49"),wind:({side:t,top:e,node:a,trace:r})=>t("M55 40H65L70 84H50Z")+e("M60 39L47 16L48 6L63 28L64 39ZM60 39L90 31L103 36L75 44L60 43ZM60 39L38 65L26 68L46 42Z")+a(60,39,9)+r("M34 85H86M60 56V75",2),generator:({side:t,oval:e,board:a,top:r,trace:n,detail:o})=>t("M23 28H84V75H23Z")+e(84,51,18,23)+e(84,51,11,15,"board")+a("M17 33H61V68H17Z")+r("M22 16H57V28H22ZM14 75H105V83H14Z")+n("M23 50Q31 32 39 50T55 50M84 43V58")+o("M30 21H47M65 34V67"),grid:({side:t,line:e,trace:a})=>t("M57 7H63L81 86H72L60 32L48 86H39Z")+e("M24 26L56 16H64L96 26ZM15 48L51 38H69L105 48ZM47 56L73 76H47L73 56ZM31 86H89")+a("M31 28V36M89 28V36M22 50V60M98 50V60"),ups:({side:t,top:e,line:a,board:r,detail:n,trace:o,node:i})=>t("M29 19L44 10H91V76L76 86H29Z")+e("M29 19H76V86H29Z")+a("M76 19L91 10")+r("M36 26H69V48H36Z")+n("M38 72H67M38 78H67M81 42L86 39M81 49L86 46M81 56L86 53")+o("M43 32V42M50 32V42M57 32V42",4)+i(52,60,7),charger:({side:t,top:e,board:a,line:r,trace:n})=>t("M24 11H71V79H24Z")+e("M17 79H78V87H17Z")+a("M32 18H63V42H32Z")+r("M71 33Q90 31 89 53V67Q89 78 99 73Q104 71 104 61V36")+t("M93 20H109V36H93Z")+n("M97 20V10M105 20V10M49 49L39 60H55L45 72M40 25V35M48 25V35M56 25V35"),substation:({line:t,side:e,board:a,trace:r})=>t("M17 18H103V84H17ZM17 32H103M30 33V50M60 33V50M90 33V50")+e("M23 49H97V78H23Z")+a("M30 55H48V71H30ZM72 55H90V71H72Z")+r("M24 12H36M54 12H66M84 12H96M30 8V24M60 8V24M90 8V24M62 54L54 64H65L58 72",2.5),inverter:({side:t,top:e,line:a,board:r,trace:n,detail:o})=>t("M18 24L33 13H102V66L87 79H18Z")+e("M18 24H87V79H18Z")+a("M87 24L102 13")+r("M25 31H80V72H25Z")+a("M25 72L80 31")+n("M32 38H56M32 44H44M53 61Q58 50 63 61T74 61",2.5)+o("M92 43L97 39M92 51L97 47"),hydro:({side:t,top:e,board:a,trace:r})=>t("M18 20L87 10L102 74L28 85Z")+e("M18 20L31 28L93 18L87 10Z")+a("M32 35L46 33L52 76L38 78ZM55 31L69 29L76 72L62 74ZM78 28L89 26L97 68L85 70Z")+r("M12 56Q24 47 36 56M20 66Q30 60 39 66M43 83Q51 76 59 83T75 83T91 83T107 83",2.5),fuel:({side:t,top:e,board:a,line:r,trace:n})=>t("M21 15H70V77H21Z")+e("M15 77H77V86H15Z")+a("M28 22H63V42H28Z")+r("M70 41C91 41 72 75 94 75Q102 75 102 65V30L87 15")+t("M90 19L102 30V44L90 33Z")+n("M36 32H55")+e("M46 48C44 55 36 59 36 64A10 10 0 0 0 56 64Q56 60 46 48Z"),ground:({line:t,trace:e,node:a})=>t("M60 11V42M23 42H97M34 54H86M45 66H75M55 78H65")+e("M60 11V42M23 42H97M34 54H86M45 66H75",4)+a(60,13,7)};var ha={ethernet:({side:t,top:e,line:a,board:r,trace:n,lamp:o,detail:i})=>t("M14 27L34 16H106V65L87 78H14Z")+e("M14 27L34 16H106L87 27Z")+a("M87 27V78")+r("M23 36H78V61H64V70H37V61H23Z")+n("M29 38V49M35 38V49M41 38V49M47 38V49M53 38V49M59 38V49M65 38V49M71 38V49",2.5)+o(27,68)+o(74,68)+i("M93 40L101 35M93 47L101 42M93 54L101 49"),fiber:({side:t,oval:e,detail:a,trace:r,node:n})=>t("M12 60L50 31L74 57L36 86Z")+e(62,44,14,18,"board")+a("M21 62L46 43M27 68L46 53M32 75L51 62")+r("M61 43Q60 18 83 11M61 43Q75 26 101 29M61 43Q82 42 100 54M61 43Q76 48 81 73",2)+n(83,11,5)+n(101,29,5)+n(100,54,5)+n(81,73,5),modem:({side:t,top:e,board:a,detail:r,trace:n,lamp:o})=>t("M12 41L39 26H108V55L82 70H12Z")+e("M12 41L39 26H108L82 41Z")+a("M18 47H76V64H18Z")+r("M41 31H82M34 36H75M88 51L102 43M88 58L102 50")+n("M24 56Q30 44 36 56T48 56",2)+o(59,55)+o(69,55),bridge:({box:t,line:e,trace:a,lamp:r})=>t(8,21,21,54,"board",3)+t(91,21,21,54,"board",3)+t(40,33,40,30,"top",4)+e("M18 32V65M102 32V65M18 48H40M80 48H102")+a("M47 43H72L67 38M72 43L67 48M73 54H48L53 49M48 54L53 59",2)+r(18,32,4)+r(18,64,4)+r(102,32,4)+r(102,64,4),repeater:({side:t,board:e,trace:a,lamp:r})=>t("M47 24H73V72H47Z")+e("M53 30H67V66H53Z")+a("M12 48H28M36 36Q48 48 36 60M28 40Q36 48 28 56M60 38V58M54 48H66M81 40Q89 48 81 56M89 31Q106 48 89 65M97 22Q123 48 97 74",3)+r(12,48,5),patch:({box:t,line:e,trace:a})=>t(10,18,100,46,"side")+t(16,24,88,34,"board")+e("M18 41H102M37 24V58M60 24V58M83 24V58")+a("M23 32H31M45 32H53M68 32H76M91 32H99M28 49V66Q28 85 48 85T68 66V49M49 49V63Q49 73 60 73H85Q96 73 96 60V49",2.5),socket:({box:t,line:e,lamp:a,trace:r,node:n})=>t(10,8,49,34,"side")+t(61,54,49,34,"side")+e("M10 18H59M61 64H110")+a(17,13,2)+a(24,13,2)+a(68,59,2)+a(75,59,2)+r("M20 24L26 30L20 36M31 36H39M72 70L78 76L72 82M83 82H91",2.5)+r("M59 29H79Q93 29 93 38Q93 48 79 48H40Q27 48 27 61Q27 75 40 75H61")+n(59,29,6)+n(61,75,6),nat:({box:t,board:e,line:a,trace:r})=>t(31,12,58,72,"side",4)+e("M37 19H83V77H37Z")+a("M60 19V77M37 38H83M37 58H83")+r("M44 28H53M44 48H53M44 68H53M68 28H76M68 48H76M68 68H76M9 48H27L20 41M27 48L20 55M93 48H111L104 41M111 48L104 55",2.5),uplink:({base:t,board:e,trace:a,lamp:r})=>t()+e("M45 58L60 43L75 58L60 67Z")+a("M60 58V16L49 27M60 16L71 27M41 33Q26 43 41 53M31 25Q6 43 31 61M79 33Q94 43 79 53M89 25Q114 43 89 61",2.5)+r(60,59,4),downlink:({base:t,side:e,oval:a,trace:r})=>t()+e("M38 55Q60 89 82 55Z")+a(60,55,22,6,"board")+r("M60 10V47L49 36M60 47L71 36M40 17Q26 29 40 41M30 10Q7 29 30 48M80 17Q94 29 80 41M90 10Q113 29 90 48",2.5),board:({side:t,top:e,line:a,board:r,trace:n,node:o,detail:i})=>t("M15 28L37 13H105V68L83 83H15Z")+e("M15 28L37 13H105L83 28Z")+a("M83 28V83")+r("M34 41H65V69H34Z")+n("M23 38V52H34M65 48H74V34M65 61H76V76M44 41V33M55 69V77",2)+o(49,55,8)+i("M89 38L99 30M89 44L99 36M89 50L99 42"),resistor:({line:t,side:e,board:a,trace:r})=>t("M7 48H26M94 48H113")+e("M28 33Q35 28 42 35H78Q85 28 92 33Q102 48 92 63Q85 68 78 61H42Q35 68 28 63Q18 48 28 33Z")+a("M32 32V64L39 63V33ZM77 35V61L84 64V32Z")+r("M52 36V60M64 36V60",5),capacitor:({side:t,oval:e,line:a,board:r,trace:n})=>t("M31 23V62A29 10 0 0 0 89 62V23Z")+e(60,23,29,10)+a("M47 71V86M73 71V80M49 19L71 27M49 27L71 19")+r("M68 33L80 30V69L68 72Z")+n("M72 44H76M72 54H76M72 64H76M43 48H57M50 41V55",2.5),oscillator:({base:t,side:e,top:a,line:r,trace:n})=>t()+e("M31 24Q31 10 45 10H75Q89 10 89 24V59H31Z")+a("M26 55H94V63H26Z")+r("M44 63V74M76 63V74")+n("M38 33Q45 11 53 33T68 33T82 33",3),diode:({side:t,oval:e,line:a,top:r,trace:n})=>t("M32 30H88V66H32Z")+e(32,48,7,18)+e(88,48,7,18)+a("M8 48H32M88 48H112")+r("M71 31H78V65H71Z")+n("M43 37L62 48L43 59ZM62 36V60M62 48H69",2.5),led:({top:t,side:e,line:a,trace:r,detail:n})=>t("M34 53V35A26 26 0 0 1 86 35V53Z")+e("M28 53H92V64H28Z")+a("M48 64V87M72 64V79")+r("M46 46V34H54L62 43H74M28 26L15 19M92 26L105 19M24 39H10M96 39H110",2.5)+n("M44 27Q49 17 61 17"),relay:({side:t,top:e,board:a,line:r,trace:n,lamp:o,detail:i})=>t("M17 18L29 10H102V66L90 76H17Z")+e("M17 18H90V76H17Z")+a("M23 24H84V70H23Z")+r("M90 18L102 10M29 76V86M46 76V86M63 76V86M80 76V86M30 37H38M68 37H77M30 58H38M69 58H77")+n("M38 37L64 27M38 59Q42 47 46 59Q50 47 54 59Q58 47 62 59Q66 47 70 59",2.5)+o(38,37)+o(68,37)+i("M54 36V48"),fuse:({line:t,board:e,side:a,oval:r,trace:n,detail:o})=>t("M7 48H15M105 48H113")+e("M28 36H92V60H28Z")+a("M15 31H33V65H15ZM87 31H105V65H87Z")+r(15,48,6,17)+r(105,48,6,17)+n("M34 48H46Q60 36 74 48H86",2.5)+o("M40 55H80M23 35V61M95 35V61"),usb:({side:t,top:e,board:a,trace:r,lamp:n})=>t("M18 34L43 12L99 62L76 84Z")+e("M18 34L43 12L62 29L37 51Z")+a("M28 32L34 26L41 32L35 38ZM39 22L44 18L51 24L46 28Z")+r("M53 48L78 71M68 62L69 48L63 43M62 56H51",2)+n(78,71)+n(51,56),accelerator:({side:t,board:e,line:a,trace:r})=>t("M26 14H94V82H26Z")+e("M34 22H86V74H34Z")+a("M36 8V14M48 8V14M60 8V14M72 8V14M84 8V14M36 82V88M48 82V88M60 82V88M72 82V88M84 82V88M18 25H26M18 40H26M18 55H26M18 70H26M94 25H102M94 40H102M94 55H102M94 70H102")+r("M44 34L56 48L44 62M61 34L73 48L61 62",4)};var ma={namespace:({side:t,board:e,line:a,top:r,trace:n})=>t("M14 16H45L55 26H104V79H14Z")+e("M14 33H104V79H14Z")+a("M23 23H40")+r("M29 44H45L53 52V63L45 71H29L21 63V52ZM72 44H88L96 52V63L88 71H72L64 63V52Z")+n("M30 52H44V63H30ZM73 52H87V63H73Z",2),controlplane:({line:t,board:e,trace:a,node:r,box:n})=>t("M60 47V56H22V67M60 56H98V67M60 56V67")+e("M37 9H83L92 18V40L83 49H37L28 40V18Z")+a("M38 21H82M38 36H82",2)+r(52,21,6)+r(68,36,6)+n(9,67,26,18,"side")+n(47,67,26,18,"side")+n(85,67,26,18,"side")+a("M16 76H28M54 76H66M92 76H104",2),sidecar:({side:t,board:e,top:a,trace:r,box:n})=>t("M32 12H88L108 32V64L88 84H32L12 64V32Z")+e("M35 19H85L101 35V61L85 77H35L19 61V35Z")+a("M27 38L49 28L63 35L41 45Z")+t("M27 38L41 45V65L27 58ZM41 45L63 35V55L41 65Z")+r("M47 47V56M53 44V53M59 41V50",2)+n(72,42,21,21,"top")+r("M64 52H79M82 48V56M87 48V56",2.5),replicaset:({side:t,top:e,board:a,trace:r})=>t("M55 8H91L106 23V52L91 67H55L40 52V23Z")+e("M42 18H78L93 33V62L78 77H42L27 62V33Z")+a("M29 28H65L80 43V72L65 87H29L14 72V43Z")+e("M25 53L54 40L69 47L40 60Z")+t("M25 53L40 60V75L25 68ZM40 60L69 47V62L40 75Z")+r("M47 61V68M54 58V65M61 55V62",2),daemon:({side:t,board:e,lamp:a,trace:r,disc:n})=>t("M13 16H83V67H13Z")+e("M19 29H77V61H19Z")+a(23,22,2)+a(31,22,2)+r("M29 37L38 45L29 53M44 53H54")+n(83,61,24,"board")+r("M68 59A15 15 0 0 1 95 52L86 52M95 52L96 43M98 63A15 15 0 0 1 71 70L80 70M71 70L70 79",2.5),job:({side:t,top:e,board:a,detail:r,disc:n,trace:o})=>t("M23 17H78L93 32V80H23Z")+e("M78 17V32H93Z")+a("M33 29H55V43H33Z")+r("M33 52H57M33 62H50M33 72H44")+n(79,62,22,"side")+o("M73 51L89 62L73 73Z"),autoscaler:({box:t,trace:e})=>t(12,55,25,25,"side")+t(47,55,25,25,"side")+t(82,55,25,25,"top")+e("M21 67H28M56 67H63M88 67H101M95 61V74")+e("M15 42H35V32H55V22H75V12H104L96 5M104 12L96 19",2.5),volume:({side:t,oval:e,line:a,detail:r,board:n,trace:o})=>t("M26 21V63A34 15 0 0 0 94 63V21Z")+e(60,21,34,12)+e(60,21,22,7,"board")+e(60,21,7,3,"top")+a("M26 44A34 13 0 0 0 94 44")+r("M34 35V64M40 39V68")+n("M60 45H94L106 57V76L94 88H72L60 76Z")+o("M74 56H92L88 64L95 72H71L78 64ZM83 72V81",2.5),rollout:({line:t,box:e,detail:a,trace:r})=>t("M19 30V67M60 30V67M101 30V67")+e(7,13,25,22,"side")+e(48,13,25,22,"side")+e(88,13,25,22,"side")+e(7,60,25,22,"top")+e(48,60,25,22,"top")+e(88,60,25,22,"side")+a("M13 24H26M54 24H67M94 24H107M94 71H107")+r("M12 71L17 76L27 65M53 71L58 76L68 65M19 48H101L94 41M101 48L94 55",2.5),operator:({disc:t,trace:e,top:a,line:r})=>t(60,48,26,"side")+e("M21 39A40 40 0 0 1 92 25L79 24M92 25L94 12M99 57A40 40 0 0 1 28 71L41 72M28 71L26 84")+a("M45 40L60 33L75 40V56L60 63L45 56Z")+r("M45 40L60 47L75 40M60 47V63"),fanout:({trace:t,node:e,board:a,lamp:r})=>t("M19 48H39Q52 48 59 34T78 20H102L93 11M102 20L93 29M39 48Q52 48 59 62T78 76H102L93 67M102 76L93 85",3.5)+e(19,48,10)+a("M43 37L54 48L43 59L32 48Z")+r(43,48,4),fanin:({trace:t,node:e,board:a,lamp:r})=>t("M19 20H39Q51 20 57 34T77 48H101L92 39M101 48L92 57M19 76H39Q51 76 57 62T77 48",3.5)+e(19,20,9)+e(19,76,9)+a("M77 37L88 48L77 59L66 48Z")+r(77,48,4),saga:({line:t,box:e,trace:a})=>t("M20 32H100M20 32V62H100V32")+e(9,20,22,24,"side")+e(49,20,22,24,"side")+e(89,20,22,24,"side")+a("M100 50V68H21L28 60M21 68L28 76M15 31L20 36L26 27M55 31L60 36L66 27M95 27L105 37M105 27L95 37",2.5),outbox:({side:t,oval:e,line:a,board:r,top:n,trace:o})=>t("M18 24V65A30 13 0 0 0 78 65V24Z")+e(48,24,30,13)+a("M18 45A30 13 0 0 0 78 45")+r("M51 51H105V83H51Z")+n("M51 51L78 69L105 51Z")+o("M56 43H95V20L87 28M95 20L103 28"),inbox:({side:t,board:e,top:a,trace:r})=>t("M28 31H92L105 58V80H15V58Z")+e("M37 39H83L92 58H28Z")+a("M15 58H45L51 67H69L75 58H105V80H15Z")+r("M60 10V50L48 38M60 50L72 38M51 74H69"),dedup:({box:t,trace:e,detail:a})=>t(13,14,29,38,"side",2)+t(19,21,29,38,"top",2)+t(25,28,29,38,"board",2)+e("M32 40H47M32 48H41",2.5)+t(82,28,29,38,"board",2)+e("M89 40H104M89 48H98",2.5)+e("M60 47H76M69 40L76 47L69 54")+a("M14 76H54M82 76H111"),partition:({box:t,line:e,trace:a,lamp:r})=>t(13,39,18,18,"top",3)+e("M31 48H62M45 48V23H62M45 48V73H62")+t(62,13,42,20,"side",2)+t(62,38,42,20,"side",2)+t(62,63,42,20,"side",2)+a("M69 23H89M69 48H76M69 73H97",4)+r(22,48,4),quorum:({line:t,disc:e,trace:a,detail:r})=>t("M27 27L60 16L93 27L81 73H39ZM27 27L81 73M93 27L39 73")+e(27,31,15,"side")+e(60,19,15,"side")+e(93,31,15,"side")+e(40,73,14,"board")+e(80,73,14,"board")+a("M20 31L25 36L34 25M53 19L58 24L67 13M86 31L91 36L100 25",3.5)+r("M34 73H46M74 73H86"),backoff:({line:t,detail:e,node:a,trace:r})=>t("M12 68H108M17 61V75M30 61V75M55 61V75M103 61V75")+e("M17 53V68M30 44V68M55 34V68M103 21V68")+a(17,52,5)+a(30,44,5)+a(55,34,6)+a(103,21,7)+r("M23 49L24 48M36 42L47 37M63 32L94 24",3),mirror:({line:t,trace:e,node:a,box:r,lamp:n})=>t("M26 30H85M48 30V67H85")+e("M75 22L83 30L75 38M75 59L83 67L75 75")+a(19,30,9)+r(86,17,24,26,"top",2)+r(86,54,24,26,"side",2)+e("M93 25H103M93 33H99M93 62H103M93 70H99",2.5)+n(48,30,4)};var ga={counter:({box:t,detail:e,trace:a})=>t(12,23,96,53,"side",4)+t(19,30,55,39,"board",2)+e("M46 31V68")+a("M28 39H38V60H28ZM55 43L61 39V60M55 60H67M82 49H100M91 40V58"),histogram:({board:t,line:e,side:a,detail:r,trace:n})=>t("M15 14H105V82H15Z")+e("M23 23V74H97")+a("M28 74V63H39V48H50V26H61V37H72V54H83V67H94V74Z")+r("M39 63V74M50 48V74M61 37V74M72 54V74M83 67V74")+n("M28 63H39V48H50V26H61V37H72V54H83V67H94",2.5),latency:({side:t,disc:e,line:a,trace:r,node:n})=>t("M56 9H70V19H56ZM82 24L89 17L96 24L89 31Z")+e(63,53,34,"side")+e(63,53,27,"board")+a("M63 31V36M84 53H79M63 75V70M42 53H47M50 40L46 36")+r("M63 53L78 37M14 39H34M8 52H26M14 65H34")+n(63,53,5),throughput:({box:t,trace:e,disc:a,line:r,detail:n,lamp:o})=>t(11,19,13,13,"top",2)+t(11,41,13,13,"top",2)+t(11,63,13,13,"top",2)+e("M31 25H55M48 18L55 25L48 32M31 47H43M31 69H43")+a(77,53,28,"side")+t(70,13,14,7,"top",1)+r("M77 20V25M96 32L102 25")+n("M57 53H60M77 73V70M97 53H94M77 33V36")+e("M77 38V53L88 60")+o(77,53,4),percentile:({line:t,top:e,detail:a,trace:r,node:n})=>t("M14 14V79H107")+e("M21 72C40 71 38 19 58 19C69 19 72 43 80 55V72Z")+a("M80 55Q88 71 104 72M20 55H73")+r("M80 13V73",3)+n(80,55,6),budget:({disc:t,trace:e,detail:a})=>t(60,48,36,"side")+t(60,48,25,"board")+e("M60 17A31 31 0 1 0 91 48",5)+a("M66 17L65 22M76 21L73 26M86 31L81 34M91 41L86 42")+e("M49 60L71 36",3)+t(51,39,4,"top")+t(69,57,4,"top"),span:({line:t,box:e,trace:a,node:r,detail:n})=>t("M20 19V77M100 19V77")+e(20,34,80,28,"side",3)+a("M31 48H89M39 40L31 48L39 56M81 40L89 48L81 56")+r(20,19,5)+r(100,19,5)+n("M36 70V75M52 70V75M68 70V75M84 70V75"),exemplar:({line:t,box:e,trace:a,node:r})=>t("M14 16V77H64")+e(22,53,10,18,"side",1)+e(38,38,10,33,"top",1)+e(54,48,10,23,"side",1)+a("M43 32V20H83V33M77 27L83 33L89 27",2.5)+r(43,32,5)+e(72,41,35,9,"top",1)+t("M75 50V72H84M75 58H84")+a("M84 58H95M84 72H104"),baggage:({side:t,top:e,line:a,board:r,lamp:n,trace:o})=>t("M18 29H102V79H18Z")+e("M44 29V15H76V29H69V21H51V29Z")+a("M28 29V79M92 29V79")+r("M38 46L49 39H81V68H49L38 60Z")+n(48,53,3)+o("M57 49H73M57 57H67",2.5),heatmap:({box:t,detail:e,top:a,trace:r})=>t(18,13,84,70,"board",3)+e("M25 20H95V76H25ZM25 34H95M25 48H95M25 62H95M39 20V76M53 20V76M67 20V76M81 20V76")+a("M25 48H39V62H25ZM39 34H53V48H39ZM53 20H67V34H53ZM67 48H81V62H67ZM81 34H95V48H81ZM53 62H67V76H53Z")+r("M30 70H34M44 56H48M58 42H62M72 28H76",8),probe:({box:t,board:e,trace:a,lamp:r,line:n,node:o,side:i})=>t(12,18,54,57,"side",4)+e("M18 25H60V56H18Z")+a("M23 43H31L36 31L42 50L48 39H55",2.5)+r(25,66)+r(36,66)+n("M51 67C51 91 85 91 85 68V60M85 28V12H105")+o(105,12,5)+i("M77 62V37L81 26H89L93 37V62Z")+a("M73 38H97M85 46V54"),correlation:({side:t,detail:e,trace:a,node:r})=>t("M12 19H61V36H12ZM59 60H108V77H59Z")+e("M18 27H34M85 69H101")+a("M47 27H76Q94 27 94 43V58M73 69H44Q26 69 26 53V38",2.5)+r(47,27,6)+r(73,69,6)+a("M50 52L69 43M47 43L42 46A7 7 0 0 0 49 58L54 56M65 39L70 37A7 7 0 0 1 77 49L72 52",3),redaction:({side:t,top:e,detail:a,board:r,trace:n})=>t("M30 9H76L91 24V86H30Z")+e("M76 9V24H91Z")+a("M39 21H61M39 28H55M39 49H80M39 72H62M39 78H52")+r("M24 34H84V44H24ZM36 55H97V65H36Z")+n("M32 39H57M64 60H89",2),scraper:({box:t,line:e,lamp:a,trace:r,side:n})=>t(12,17,61,54,"side",4)+e("M12 30H73")+a(19,23,2)+a(26,23,2)+r("M21 52H30L35 39L42 61L48 46H57",2.5)+r("M82 46H95V69M87 61L95 69L103 61")+n("M72 73V81H110V73"),detector:({side:t,top:e,line:a,trace:r,disc:n,lamp:o})=>t("M27 21L55 9L83 21V53L55 66L27 53Z")+e("M27 21L55 9L83 21L55 34Z")+a("M55 34V66")+r("M35 33V46L46 51")+t("M89 65L96 58L111 73L104 80Z")+n(80,50,18,"board")+r("M71 50H89M80 41V59",2.5)+o(80,50,4),connector:({side:t,top:e,trace:a,detail:r})=>t("M12 35H29V23H49V73H29V61H12ZM108 35H91V23H71V73H91V61H108Z")+e("M39 19H49V77H39ZM71 19H81V77H71Z")+a("M49 34H64M49 48H64M49 62H64")+r("M86 35V61M33 35V61"),tailsample:({box:t,line:e,trace:a,disc:r})=>t(13,16,72,13,"top",2)+e("M18 29V72H31M18 42H31M18 57H31")+t(31,36,33,11,"side",2)+t(31,51,24,11,"side",2)+t(31,66,29,11,"side",2)+a("M20 22H78",3)+r(88,61,21,"board")+a("M77 61L85 69L100 52",4),annotation:({board:t,trace:e,line:a,node:r,detail:n})=>t("M17 12H78V46H53L40 58V46H17Z")+e("M26 23H68M26 34H51")+a("M12 74H108M51 58V67")+r(51,74,7)+n("M20 69V79M34 69V79M68 69V79M84 69V79M100 69V79"),breakpoint:({panel:t,detail:e,trace:a,lamp:r})=>t(e("M42 27V65M49 33H70M49 40H62M49 53H75M49 60H66")+a("M49 46H76")+r(35,46,5)),audit:({box:t,disc:e,line:a,trace:r,lamp:n})=>t(16,15,69,67,"side",3)+t(35,9,31,12,"top",2)+e(37,39,8,"top")+a("M24 59Q37 43 50 59V62H24Z")+r("M54 34H75M54 43H67M26 71H57")+e(87,62,21,"board")+r("M87 49V62L98 67")+n(87,62,3)};var ba={model:({side:t,board:e,detail:a,trace:r,lamp:n})=>t("M26 23L61 8L94 23V72L61 88L26 72Z")+e("M34 28L61 16L86 28V67L61 79L34 67Z")+a("M42 35L60 25L78 48L60 70L42 57L60 48L42 35L60 70M42 57L60 25")+r("M42 35L60 48L78 48M42 57L60 48",2)+n(42,35,4)+n(42,57,4)+n(60,25,4)+n(60,48,5)+n(60,70,4)+n(78,48,4),agent:({base:t,line:e,node:a,box:r,trace:n,detail:o})=>t()+e("M60 28V12M23 36H17V54H23M97 36H103V54H97")+a(60,12,6)+r(23,22,74,46,"top",12)+r(30,30,60,25,"board",9)+n("M44 39V46M76 39V46",5)+o("M52 61H68"),inference:({side:t,detail:e,lamp:a,trace:r})=>t("M32 23L60 9L88 23V65L60 80L32 65Z")+e("M46 31L59 39L46 55L59 55L46 31M59 39L72 47L59 55")+a(46,31,4)+a(46,55,4)+a(59,39,4)+a(59,55,4)+a(72,47,5)+r("M7 45H37L28 36M37 45L28 54M82 45H111L102 36M111 45L102 54"),embedding:({board:t,detail:e,trace:a,line:r})=>t("M11 17H44V60H11Z")+e("M18 25H37M18 33H32M18 41H37M18 49H28")+a("M33 67H61L52 58M61 67L52 76")+r("M77 13H68V83H77M98 13H107V83H98M87 18V78")+a("M87 25H100M87 40H78M87 55H97M87 70H74",5),dataset:({side:t,top:e,line:a,board:r,trace:n})=>t("M22 25L40 16H100V69L82 81H22Z")+e("M22 25H82V81H22Z")+a("M82 25L100 16M87 31L95 27M87 38L95 34M87 45L95 41")+r("M29 32H49V50H29ZM55 32H75V50H55ZM29 56H49V74H29ZM55 56H75V74H55Z")+n("M33 44L39 37L45 44M60 38H70M60 44H66M34 62H43M34 68H40M59 68L64 63L71 69",2),training:({side:t,line:e,lamp:a,trace:r})=>t("M36 32L60 20L84 32V62L60 75L36 62Z")+e("M47 36L60 44L47 58M47 36L60 55L47 58M60 44L73 50L60 55")+a(47,36,4)+a(47,58,4)+a(60,44)+a(60,55)+a(73,50,4)+r("M17 44Q21 10 57 8Q87 7 100 31L85 27M100 31L102 15M103 52Q99 86 63 88Q33 89 20 65L35 69M20 65L18 81"),prompt:({side:t,board:e,trace:a,line:r})=>t("M19 15H101V66H70L56 80V66H19Z")+e("M26 22H94V59H26Z")+a("M36 32L47 41L36 50M55 50H70")+r("M80 29V53M76 29H84M76 53H84"),context:({side:t,detail:e,top:a,trace:r,lamp:n})=>t("M10 13H72V50H35L21 62V50H10Z")+e("M18 23H63M18 31H39M18 39H32")+a("M46 38H109V72H95V85L78 72H46Z")+r("M63 47H56V63H63M92 47H99V63H92",2.5)+n(70,55,2)+n(78,55,2)+n(86,55,2),tool:({side:t,trace:e,top:a,lamp:r})=>t("M11 17H68V62H43L29 75V62H11Z")+e("M29 29L19 39L29 49M49 29L59 39L49 49M42 26L36 52",3)+a("M72 55Q65 32 89 29L83 43L93 50L106 39Q108 62 85 64L64 85Q55 89 52 79Z")+r(61,78,3),chatbot:({side:t,detail:e,top:a,board:r,trace:n})=>t("M12 14H83V60H45L29 75V60H12Z")+e("M21 23H52M21 30H43")+a("M39 36H108V76H93V88L75 76H39Z")+r("M47 44H100V68H47Z")+n("M60 52V60M87 52V60",4),breaker:({side:t,line:e,trace:a,node:r,detail:n})=>t("M13 48H34V69H13ZM86 48H107V69H86Z")+e("M17 75H103M35 58H46M75 58H86")+a("M36 50L76 20",5)+r(36,50)+r(84,50)+n("M47 23L42 14M55 19V9M63 19L68 12"),timeout:({side:t,top:e,board:a,trace:r})=>t("M32 10H88V18H32ZM32 78H88V86H32Z")+e("M38 18H82Q82 37 65 48Q82 59 82 78H38Q38 59 55 48Q38 37 38 18Z")+a("M45 29H75L60 45ZM44 73L60 61L76 73Z")+r("M60 47V55M53 71H67",2.5),limiter:({line:t,node:e,side:a,trace:r})=>t("M9 25H45M9 48H45M9 71H45")+e(16,25,6)+e(16,48,6)+e(16,71,6)+e(33,25,6)+e(33,48,6)+a("M45 13H60V22L76 38H45Z M45 83H60V74L76 58H45Z")+r("M43 48H108L100 40M108 48L100 56")+e(83,48,6),failover:({line:t,detail:e,trace:a,node:r,box:n,lamp:o})=>t("M23 48L45 20H80")+e("M80 20H97")+a("M23 48L45 76H77L69 68M77 76L69 84")+r(23,48,11)+n(82,9,23,23,"board")+n(82,64,23,23,"top")+a("M88 15L99 26M99 15L88 26",2)+o(93,75,5),redundancy:({line:t,node:e,box:a,trace:r})=>t("M15 48L34 22H86L105 48L86 74H34Z")+e(15,48,8)+e(105,48,8)+a(39,10,42,24,"side")+a(39,62,42,24,"side")+r("M48 22H60M48 74H60M68 22H72M68 74H72"),health:({side:t,board:e,top:a,trace:r})=>t("M35 14H85V86H35Z")+e("M41 21H79V79H41Z")+a("M48 11H54Q60 1 66 11H72V24H48Z")+r("M46 46H53L57 34L63 55L68 46H74M51 67L57 72L69 61",2.5),scale:({box:t,line:e,lamp:a,trace:r})=>t(14,35,26,47,"side",2)+t(47,35,26,47,"side",2)+t(80,35,26,47,"top",2)+e("M20 43H34M20 50H34M53 43H67M53 50H67M86 43H100M86 50H100")+a(27,72)+a(60,72)+a(93,72)+r("M32 18H88L80 10M88 18L80 26M32 18L40 10M32 18L40 26M11 18H21M99 18H109M104 13V23"),snapshot:({side:t,top:e,board:a,line:r,disc:n,node:o})=>t("M35 14H100V68H35Z")+e("M27 21H92V75H27Z")+a("M19 28H84V82H19Z")+r("M26 43V35H36M67 35H77V43M26 66V75H36M67 75H77V66")+n(51,55,15,"side")+o(51,55,8),incident:({base:t,side:e,top:a,detail:r,trace:n,lamp:o})=>t()+e("M29 65L34 34A26 26 0 0 1 86 34L91 65Z")+a("M25 60H95V70H25Z")+r("M43 37Q45 21 55 20M38 66H82")+n("M60 23V39M25 29L15 24M95 29L105 24M22 44H11M98 44H109")+o(60,49,3),maintenance:({side:t,top:e,board:a,trace:r})=>t("M69 42Q61 24 76 15L88 10L82 28L93 36L106 24Q110 47 83 55L44 86L31 74Z")+e("M23 15L38 21L43 32L65 54L56 63L34 41L23 36L16 22Z")+a("M54 64L66 52L95 78L83 89Z")+r("M67 65L82 79M40 74L49 66",2.5)};var Ha={region:({side:t,top:e,detail:a,trace:r,node:n})=>t("M12 30L39 16L80 30L108 15V67L81 82L39 68L12 83Z")+e("M39 16L80 30L81 82L39 68Z")+a("M19 38L32 32M19 45L32 39M87 71L101 64M87 63L101 56")+r("M24 63L52 41L72 55L96 34",2)+n(24,63,6)+n(52,41,6)+n(72,55,6)+n(96,34,6),zone:({side:t,board:e,detail:a,trace:r})=>t("M11 22H109V74H11Z")+e("M18 29H44V67H18ZM47 29H73V67H47ZM76 29H102V67H76Z")+a("M24 39H38M24 48H38M24 57H38M82 39H96M82 48H96M82 57H96")+r("M43 15H77V81H43ZM54 39H66M54 48H66M54 57H66",2.5),datacenter:({side:t,top:e,board:a,detail:r,trace:n})=>t("M12 35H45V80H12ZM73 23H107V80H73Z")+e("M36 10H80V80H36Z")+a("M43 17H73V57H43ZM49 64H67V80H49Z")+r("M19 43H30M19 51H30M19 59H30M19 67H30M87 32H100M87 40H100M87 48H100M87 56H100M87 64H100")+n("M50 24H66M50 32H66M50 40H66M50 48H66"),subnet:({box:t,line:e,node:a,lamp:r})=>t(14,29,92,55,"side",8)+e("M60 13V46H30V64M60 46H90V64M60 46V64")+a(60,14,9)+t(21,55,18,18,"top")+t(51,55,18,18,"top")+t(81,55,18,18,"top")+r(30,64)+r(60,64)+r(90,64),ingress:({side:t,detail:e,trace:a,node:r})=>t("M48 11H104V85H48V69H88V27H48Z")+e("M96 20V76")+a("M12 48H74M60 34L74 48L60 62",4)+r(17,48,6),egress:({side:t,detail:e,trace:a,node:r})=>t("M72 11H16V85H72V69H32V27H72Z")+e("M24 20V76")+a("M46 48H108M94 34L108 48L94 62",4)+r(48,48,6),peering:({disc:t,detail:e,trace:a})=>t(34,48,27,"side")+t(86,48,27,"side")+e("M22 34Q34 24 46 34M74 62Q86 72 98 62")+a("M27 40H93L85 32M93 40L85 48M93 56H27L35 48M27 56L35 64",2.5),tunnel:({side:t,top:e,board:a,line:r,trace:n,detail:o})=>t("M14 74V51A32 32 0 0 1 46 19H75A32 32 0 0 1 107 51V74Z")+e("M14 74V51A32 32 0 0 1 78 51V74Z")+a("M24 74V51A22 22 0 0 1 68 51V74Z")+r("M81 37H103M78 52H107M78 66H107")+n("M34 74L49 50H61L56 74")+o("M45 74L55 52"),endpoint:({line:t,disc:e,trace:a,lamp:r,box:n})=>t("M12 48H86M86 29V67")+e(85,48,24,"side")+e(85,48,14,"board")+a("M17 48H85M53 39L62 48L53 57")+r(85,48,6)+n(8,39,18,18,"top",3),private:({side:t,top:e,box:a,lamp:r,trace:n})=>t("M29 60C9 59 8 29 31 27C37 4 73 3 81 26C107 18 116 60 90 60Z")+e("M43 58V49A17 17 0 0 1 77 49V58H70V49A10 10 0 0 0 50 49V58Z")+a(36,54,48,32,"board")+r(60,67,5)+n("M60 68V76"),drone:({side:t,oval:e,trace:a,disc:r,box:n,node:o})=>t("M24 23L60 39L96 23L101 30L76 48L101 66L96 73L60 57L24 73L19 66L44 48L19 30Z")+e(23,25,17,10)+e(97,25,17,10)+e(23,71,17,10)+e(97,71,17,10)+a("M12 25H34M86 25H108M12 71H34M86 71H108",2)+r(23,25,4,"side")+r(97,25,4,"side")+r(23,71,4,"side")+r(97,71,4,"side")+n(44,29,32,38,"board",8)+a("M54 36H66")+o(60,52,10),aircraft:({side:t,top:e,detail:a,trace:r})=>t("M32 42V32Q37 27 42 32V47ZM78 47V32Q83 27 88 32V42Z")+e("M53 32Q53 6 60 6Q67 6 67 32L105 53V61L67 49L65 72L79 82V88L60 83L41 88V82L55 72L53 49L15 61V53Z")+a("M24 55L53 40M96 55L67 40M60 43V76")+r("M57 22Q60 18 63 22M60 28V33"),vessel:({side:t,top:e,board:a,line:r,detail:n,trace:o,lamp:i})=>t("M9 52H111L94 76H31Z")+e("M19 52V34H43V18H75V52Z")+a("M49 24H69V35H49ZM81 37H102V52H81Z")+r("M59 18V8H72M27 43H36")+n("M86 41V49M92 41V49M97 41V49M28 66H79")+o("M24 60H95M12 83Q20 77 28 83T44 83T60 83T76 83T92 83T108 83",2.5)+i(89,68),truck:({side:t,top:e,board:a,detail:r,trace:n,node:o})=>t("M9 22H72V69H9Z")+e("M72 36H94L109 55V69H72Z")+a("M78 42H91L100 54H78Z")+r("M17 30V57M25 30V57M33 30V57M41 30V57M49 30V57M57 30V57M65 30V57")+n("M79 62H86")+o(28,69,11)+o(57,69,11)+o(93,69,11),train:({box:t,line:e,trace:a,node:r})=>t(28,8,64,64,"side",12)+t(34,22,52,25,"board")+e("M60 22V47M42 72L27 88M78 72L93 88M36 80H84M32 85H88")+a("M48 15H72M54 60H66")+r(42,59,6)+r(78,59,6),car:({side:t,board:e,top:a,detail:r,trace:n})=>t("M21 42L30 22H85L97 42L107 49V68H13V49Z")+e("M30 42L36 28H80L89 42Z")+a("M19 68V77H33V68ZM87 68V77H101V68Z")+r("M43 55H77M43 60H77M60 29V42")+n("M23 54H33M87 54H97",5),depot:({top:t,side:e,detail:a,board:r,trace:n})=>t("M12 35L60 11L108 35V81H12Z")+e("M19 40H55V81H19ZM65 40H101V81H65Z")+a("M20 48H54M66 48H100M20 55H54M66 55H100")+r("M19 62H55V81H19ZM65 62H101V81H65Z")+n("M31 72H43M77 72H89M49 29H71"),port:({side:t,top:e,line:a,box:r,trace:n})=>t("M18 80L38 25H51L70 80H58L44 43L30 80Z")+e("M12 22L103 10V23L12 34Z")+a("M16 81H76M87 26V50M96 26V50")+r(76,48,31,24,"side",1)+n("M82 54V66M91 54V66M100 54V66M42 18L52 28",2),beacon:({side:t,top:e,board:a,line:r,trace:n})=>t("M32 82L46 33H74L88 82Z")+e("M39 34V17L60 7L81 17V34Z")+a("M39 17H81V34H39Z")+r("M26 83H94M42 47L79 53M38 61L84 68")+n("M28 20L11 14M28 29L11 35M92 20L109 14M92 29L109 35M60 22V29",3),conveyor:({box:t,node:e,top:a,line:r,trace:n})=>t(9,49,102,26,"side",13)+e(23,62)+e(48,62)+e(72,62)+e(97,62)+a("M21 17H53V49H21ZM61 27H92V49H61Z")+r("M28 75V84M92 75V84")+n("M37 18V29M76 28V37M65 15H89L82 9M89 15L82 21")};function La(t){let e=(c,m)=>`<path d="${c}" fill="${t[m]}"/>`,a=c=>e(c,"top"),r=c=>e(c,"side"),n=c=>e(c,"board"),o=c=>`<path d="${c}"/>`,i=c=>`<path d="${c}" stroke="${t.shade}" stroke-width="1.3"/>`,l=(c,m=3)=>`<path d="${c}" stroke="${t.trace}" stroke-width="${m}"/>`,d=(c,m,L,w,y="top")=>`<ellipse cx="${c}" cy="${m}" rx="${L}" ry="${w}" fill="${t[y]}"/>`,s=(c,m,L,w="top")=>d(c,m,L,L,w),u=(c,m,L=3)=>`<circle cx="${c}" cy="${m}" r="${L}" fill="${t.trace}" stroke="none"/>`,p=(c,m,L,w,y="side",v=3)=>`<rect x="${c}" y="${m}" width="${L}" height="${w}" rx="${v}" fill="${t[y]}"/>`;return{top:a,side:r,board:n,line:o,detail:i,trace:l,oval:d,disc:s,lamp:u,box:p,node:(c,m,L=8)=>s(c,m,L)+u(c,m,L*.4),base:()=>r("M20 64V72L60 90L100 72V64Z")+a("M20 64L60 46L100 64L60 82Z")+o("M60 82V90")+i("M27 72L40 78M45 80L51 83")+l("M70 82L78 78M84 76L90 73",2),panel:c=>a("M20 20L30 14H100V70L90 76H20Z")+r("M20 20H90V76H20Z")+o("M90 20L100 14")+p(26,26,58,40,"board",1)+i("M28 71H44M49 71H54M93 30L97 27M93 36L97 33M93 42L97 39M93 48L97 45")+l("M69 71H71M76 71H81",2.5)+c,indicator:(c,m,L=3)=>`<circle cx="${c}" cy="${m}" r="${L}" fill="${t.accent}" stroke="none"/>`}}var ya={rover:({line:t,lamp:e,top:a,board:r,node:n,side:o,detail:i,trace:l,disc:d})=>t("M40 48V21H46V43M80 39V13")+e(80,10)+a("M29 13L41 7H60V21L48 27H29Z")+r("M29 13H48V27H29Z")+n(39,20,5)+o("M13 44L69 31L106 44V58L52 72L13 58Z")+a("M13 44L69 31L106 44L52 57Z")+r("M30 44L68 35L89 43L52 52Z")+i("M42 41L63 49M55 38L76 46M41 48L78 39")+l("M20 52L35 57M59 60L81 55",2.5)+d(25,67,11,"side")+d(96,63,11,"side")+d(73,70,11,"side")+d(49,76,11,"side")+n(25,67,6)+n(96,63,6)+n(73,70,6)+n(49,76,6),observatory:({side:t,top:e,line:a,detail:r,trace:n,oval:o})=>t("M23 45V72Q60 94 97 72V45Z")+o(60,45,37,11)+e("M23 45A37 37 0 0 1 97 45Q60 67 23 45Z")+t("M50 10Q73 17 70 55L85 52Q84 16 59 8Z")+a("M23 55Q60 77 97 55M48 81V66M71 81V66")+r("M30 44Q31 22 49 15M28 62V71M33 65V74M38 67V76")+n("M60 14Q76 25 77 46M55 73H63"),telescope:({top:t,side:e,board:a,line:r,trace:n,node:o,detail:i})=>r("M58 48L36 85H44L59 60L77 85H85L64 47M60 58V79")+a("M13 57L33 47L39 58L19 69Z")+e("M25 42L66 22L82 51L40 72Z")+t("M55 22L84 8L104 44L74 59Z")+a("M81 10Q74 16 85 34Q96 51 104 44Q110 36 100 20Q90 4 81 10Z")+n("M86 16Q83 24 98 39M33 47L53 37")+i("M34 38L49 67M49 31L59 50")+o(60,54,9),station:({side:t,top:e,board:a,box:r,detail:n,trace:o,node:i})=>t("M13 42H107V54H13ZM54 15H66V81H54Z")+[16,78].map(l=>r(l,12,26,72,"board",1)+o(`M${l+5} 17h16v20h-16ZM${l+5} 59h16v20h-16Z`,1.5)+n(`M${l+13} 17v20m0 22v20M${l} 27h26m-26 15h26m-26 12h26m-26 15h26`)).join("")+e("M47 25L54 19H66L73 25V71L66 77H54L47 71Z")+a("M47 37H73V59H47Z")+i(60,48),capsule:({top:t,board:e,side:a,line:r,detail:n,trace:o,oval:i})=>a("M27 58L35 78Q60 91 85 78L93 58Z")+i(60,58,33,12)+t("M27 56L48 16H72L93 56Q60 75 27 56Z")+i(60,16,12,5,"side")+e("M46 45L53 29H67L74 45L68 52H52Z")+n("M48 23L34 54M72 23L86 54M47 69L49 78M73 69L71 78")+r("M60 30V50")+o("M50 43L54 35M66 35L70 43M56 75H64"),lander:({top:t,side:e,board:a,line:r,detail:n,trace:o,node:i})=>r("M37 53L19 81M83 53L101 81M25 72L43 64M95 72L77 64M60 60V86M70 29V9H83")+e("M11 83L15 78H23L27 83ZM93 83L97 78H105L109 83ZM52 89L56 84H64L68 89Z")+e("M29 43L44 33H76L91 43V58L78 65H42L29 58Z")+t("M36 41L45 22H72L84 41V49H36Z")+a("M43 40L49 28H68L76 40Z")+n("M42 50V64M78 50V64M60 29V39")+o("M49 57H70M71 13H82")+i(60,44,4),planet:({disc:t,trace:e,detail:a,line:r})=>t(60,48,35,"side")+a("M34 29Q53 45 89 31M27 39Q47 52 72 44M40 69Q61 80 82 66")+r("M26 48C-18 83 21 91 83 51C124 24 118 9 87 24")+e("M26 55C-3 80 42 73 89 42Q111 26 93 29",2.5)+t(93,68,6)+e("M19 11V23M13 17H25",2),orbit:({detail:t,disc:e,trace:a,node:r})=>t("M17 30C28 -3 117 43 103 69C86 99 5 61 17 30Z")+e(60,48,28,"side")+t("M37 33L53 38L51 48L62 54L59 69M77 27L69 38L82 44L87 41M33 53L41 66")+a("M32 41C2 71 20 89 66 64C105 43 113 11 82 22",2.5)+r(24,68,7)+r(95,25,7),router:({side:t,oval:e,trace:a,detail:r})=>t("M18 32V62A42 19 0 0 0 102 62V32Z")+e(60,32,42,19)+a("M30 32H51L43 26M51 32L43 38M90 32H69L77 26M69 32L77 38M60 28V18L54 22M60 18L66 22M60 36V46L54 42M60 46L66 42",2.5)+r("M26 51V65M31 54V68M36 56V70M41 58V72")+a("M68 66L79 64M86 61L91 59"),switch:({side:t,top:e,board:a,detail:r,trace:n})=>t("M10 35L37 19H110V59L85 76H10Z")+e("M10 35L37 19H110L85 35Z")+a("M10 35H85V76H10Z")+r("M24 29L35 23H63M91 46L104 37M91 52L104 43M91 58L104 49")+[17,33,49,65].map(o=>t(`M${o} 42h12v10h-12Zm0 17h12v10h-12Z`)+n(`M${o+4} 45h4m-4 17h4`,2)).join(""),wifi:({side:t,top:e,line:a,detail:r,trace:n,lamp:o})=>t("M17 58L39 47H103V72L81 84H17Z")+e("M17 58L39 47H103L81 58Z")+a("M81 58V84M26 53V26M95 50V26")+n("M34 22Q60 -1 86 22M41 30Q60 13 79 30M49 38Q60 28 71 38M25 70H40")+o(60,44,4)+r("M88 64L97 59M88 69L97 64")+o(60,70)+o(70,70),dns:({disc:t,detail:e,trace:a,line:r,node:n})=>t(60,34,20,"side")+e("M40 34H80M44 22H76M44 46H76")+a("M60 14C45 21 45 47 60 54C75 47 75 21 60 14Z")+r("M60 54V74M23 74V64H97V74")+n(23,74,7)+n(60,74,7)+n(97,74,7),proxy:({box:t,side:e,board:a,trace:r,lamp:n})=>t(8,32,23,32,"side")+t(89,32,23,32,"side")+e("M48 14H72V82H48Z")+a("M53 20H67V76H53Z")+r("M20 41H98L91 34M98 41L91 48M100 55H22L29 48M22 55L29 62",2.5)+n(60,29)+n(60,67),cdn:({disc:t,detail:e,node:a,trace:r})=>t(60,49,33,"side")+e("M27 49H93M60 16Q28 49 60 82Q92 49 60 16M32 31Q60 46 88 31M32 67Q60 52 88 67")+r("M20 62L60 14L100 62ZM20 62L60 47L100 62M60 47V14",2)+a(20,62,10)+a(60,14,10)+a(100,62,10)+a(60,47),gateway:({base:t,top:e,side:a,line:r,trace:n,node:o,indicator:i,detail:l})=>t()+a("M30 66V21L44 11H85L91 17V59L77 69L66 64V35H52V60L40 68Z")+e("M28 66V26L34 20H72L78 26V69H66V34H40V68Z")+r("M34 20L47 11M72 20L85 11M78 26L91 17M40 43L52 35")+l("M32 57V62M36 57V62M70 57V62M74 57V62M82 34L88 30M82 39L88 35")+n("M19 48H105L96 39M105 48L96 57",4)+o(16,48,6)+i(39,27)+n("M48 27H65",3)};var xa={rack:({side:t,top:e,board:a,box:r,detail:n,trace:o,lamp:i})=>t("M29 16L45 7H91V78L75 88H29Z")+e("M29 16L45 7H91L75 16Z")+a("M29 16H75V88H29Z")+r(35,22,34,15)+r(35,42,34,15)+r(35,62,34,15)+n("M81 28L86 25M81 34L86 31M81 40L86 37M81 46L86 43M81 52L86 49M81 58L86 55M81 64L86 61M81 70L86 67M41 82H64")+o("M41 29H51M41 49H51M41 69H51")+i(62,29)+i(62,49)+i(62,69),cluster:({side:t,top:e,line:a,trace:r})=>[[60,7],[32,41],[88,41]].map(([n,o])=>t(`M${n} ${o}l22 10v24l-22 10-22-10V${o+10}Z`)+e(`M${n} ${o}l22 10-22 10-22-10Z`)+a(`M${n} ${o+20}v24`)+r(`M${n+6} ${o+26}l10 -5m-10 12l10 -5`,2)).join(""),pod:({side:t,board:e,top:a,trace:r,detail:n})=>t("M39 10H81L104 32V64L81 86H39L16 64V32Z")+e("M42 17H78L96 35V61L78 79H42L24 61V35Z")+a("M33 40L68 25L87 34L52 49Z")+t("M33 40L52 49V70L33 61Z")+e("M52 49L87 34V55L52 70Z")+r("M59 51V61M66 48V58M73 45V55M80 42V52",2.5)+n("M42 46V65"),vm:({side:t,board:e,line:a,detail:r,top:n,trace:o})=>t("M14 22L30 12H91V57L75 67H14Z")+e("M14 22H75V67H14Z")+a("M75 22L91 12")+r("M22 30H43M22 37H36M22 58H29")+n("M38 38L53 29H105V74L90 83H38Z")+e("M38 38H90V83H38Z")+a("M90 38L105 29")+o("M49 53L64 46L79 53V68L64 75L49 68ZM49 53L64 60L79 53M64 60V75",2.5),gpu:({side:t,top:e,board:a,disc:r,trace:n,lamp:o})=>t("M14 18H27V76H18V25H14ZM28 26L40 19H107V59L96 67H28Z")+e("M28 26L40 19H107L96 26Z")+a("M28 26H96V67H28Z")+e("M36 67H58V75H36ZM63 67H88V75H63Z")+r(46,46,14,"side")+r(78,46,14,"side")+n("M46 46Q37 44 42 37M46 46Q48 37 55 42M46 46Q55 48 50 55M46 46Q44 55 37 50M78 46Q69 44 74 37M78 46Q80 37 87 42M78 46Q87 48 82 55M78 46Q76 55 69 50",2.5)+o(46,46,3)+o(78,46,3),memory:({side:t,top:e,trace:a,detail:r})=>t("M11 34L100 13L110 52L69 62L67 56L60 58L62 64L20 74Z")+e("M16 40L31 36L36 55L21 59ZM37 35L52 31L57 50L42 54ZM58 30L73 26L78 45L63 49ZM79 25L94 21L99 40L84 44Z")+a("M24 66L55 59M73 54L103 47")+r("M22 46L28 44M43 41L49 39M64 36L70 34M85 31L91 29"),edge:({base:t,side:e,top:a,board:r,detail:n,line:o,trace:i,lamp:l})=>t()+e("M26 29L49 17H95V55L72 67H26Z")+a("M26 29L49 17H95L72 29Z")+r("M26 29H72V67H26Z")+n("M78 34V56M84 31V53M90 28V50M33 59H65")+o("M43 22V9M79 22V9")+i("M34 43H48L43 38M48 43L43 48M63 51H52")+l(60,39),browser:({box:t,trace:e,line:a,lamp:r,detail:n})=>t(17,14,86,67,"top",6)+t(22,32,76,43,"board",1)+r(27,23,2)+r(35,23,2)+r(43,23,2)+n("M56 23H92M47 33V74M28 42H40M28 50H37M28 58H40")+a("M54 40H91V50H54Z")+e("M56 58H84M56 66H72"),laptop:({board:t,side:e,top:a,detail:r,trace:n})=>e("M21 15H99V64L110 78V83H10V78L21 64Z")+t("M26 20H94V59H26Z")+a("M21 64H99L110 78H10Z")+r("M28 68H92M24 72H96M51 78L53 75H67L69 78")+n("M46 31L37 40L46 49M74 31L83 40L74 49M64 28L56 51"),phone:({box:t,trace:e,line:a,lamp:r,detail:n})=>t(37,7,46,82,"top",8)+t(41,17,38,59,"board",2)+a("M54 12H66")+r(60,82,2.5)+n("M47 24H73V43H47ZM47 65H73M47 70H63")+e("M48 51H69M48 58H59"),tablet:({box:t,line:e,trace:a,lamp:r,detail:n})=>t(13,17,94,62,"top",6)+t(20,22,74,52,"board",2)+r(100,48,2.5)+e("M47 22V74")+n("M26 30H40M26 37H36M26 44H40M26 51H39M54 61H87M54 67H74")+a("M54 51L63 41L71 46L86 31"),terminal:({side:t,top:e,board:a,trace:r,detail:n})=>t("M18 18L31 11H102V66L89 75H18Z")+e("M18 18H89V75H18Z")+a("M24 24H83V62H24Z")+n("M89 18L102 11M94 30L98 27M94 36L98 33M94 42L98 39M27 69H43")+r("M34 33L44 43L34 53M51 53H67M73 69H79"),user:({top:t,side:e,disc:a,line:r,trace:n,detail:o})=>e("M26 75V65Q26 48 60 48Q94 48 94 65V75Q60 93 26 75Z")+t("M45 50L60 64L75 50")+a(60,30,19)+r("M39 67V80M81 67V80")+n("M60 65V74M68 68H75")+o("M47 29Q49 18 58 17"),team:({disc:t,side:e,top:a,trace:r,detail:n})=>[32,88].map(o=>e(`M${o-21} 65v-9q0 -13 21 -13t21 13v9Z`)+t(o,30,13,"side")).join("")+a("M31 77V68Q31 54 60 54T89 68V77Q60 91 31 77Z")+t(60,37,17)+r("M48 58L60 68L72 58M60 68V76")+n("M40 69V79M80 69V79"),kiosk:({top:t,side:e,board:a,trace:r,detail:n})=>e("M37 9H83L92 15V82L82 88H37Z")+t("M37 9H82V88H37Z")+a("M43 16H76V45H43ZM42 53H77V61H42Z")+n("M82 34L92 27M82 57L92 50M43 70H76V82H43Z")+r("M50 30H69M60 22L69 30L60 38M49 57H70",2.5),watch:({top:t,box:e,trace:a,detail:r,line:n})=>t("M44 6H76L80 25V72L76 90H44L40 72V25Z")+e(32,21,56,54,"side",10)+e(38,27,44,42,"board",7)+n("M88 37H93V49H88")+a("M60 35V48L71 54")+r("M50 13H70M50 82H70M60 62V64M43 48H46M74 48H77")};var wa={disk:({box:t,disc:e,lamp:a,top:r,detail:n,trace:o})=>t(28,8,64,80,"side",5)+t(33,13,54,70,"board")+e(60,41,22)+e(60,41,8,"side")+a(60,41)+r("M74 70L56 52L80 62V71Z")+n("M42 43Q41 29 55 24M35 17H40M80 17H85")+o("M39 76H54M61 76H66"),tape:({box:t,disc:e,node:a,trace:r,side:n,detail:o})=>t(13,20,94,56,"top",5)+t(18,26,84,34,"board")+e(39,43,14)+e(81,43,14)+a(39,43,7)+a(81,43,7)+r("M39 57H81M39 29H81",2)+n("M30 76L36 65H84L90 76Z")+o("M44 70H76"),folder:({side:t,top:e,board:a,trace:r,detail:n})=>t("M14 76V17H47L57 26H97V76Z")+e("M21 25H45L53 33H91V67H21Z")+a("M14 77L25 39H108L97 77Z")+t("M14 77L17 83H99L108 39L97 77Z")+r("M33 49H56M31 57H46")+n("M76 70H91L96 52"),file:({side:t,top:e,board:a,trace:r,detail:n})=>t("M33 8H72L89 25V88H33Z")+e("M72 8V25H89Z")+a("M26 14H65L82 31V82H26Z")+e("M65 14V31H82Z")+r("M37 41H70M37 50H70M37 59H56")+n("M37 70H62"),backup:({side:t,oval:e,line:a,detail:r,trace:n})=>t("M32 30V65A28 11 0 0 0 88 65V30Z")+e(60,30,28,11)+a("M32 47A28 11 0 0 0 88 47")+r("M39 42V64M45 44V68")+n("M17 49Q17 12 56 8Q76 6 91 18H76M91 18V6M103 47Q102 82 64 88Q44 90 29 78H44M29 78V90M65 67L77 64"),warehouse:({side:t,top:e,board:a,detail:r,box:n,trace:o})=>t("M15 33L60 10L105 33V80H15Z")+e("M10 33L60 7L110 33L106 39L60 16L14 39Z")+a("M28 42H92V80H28Z")+r("M28 48H92M28 54H92M21 45V75M99 45V75")+n(35,61,19,19,"top",0)+n(58,61,24,19,"side",0)+o("M45 62V69M70 62V69M53 32H67"),table:({box:t,top:e,line:a,trace:r,detail:n})=>t(19,15,82,66,"side")+e("M19 15H101V32H19Z")+a("M19 48H101M19 64H101M40 15V81M71 15V81")+r("M26 24H33M48 24H63M78 24H93")+n("M48 40H62M48 56H57M78 72H93M26 72H33"),graph:({line:t,trace:e,node:a})=>t("M25 27L55 50L83 15L99 58L70 79L55 50L21 72L25 27L83 15")+e("M25 27L55 50L99 58L70 79")+a(25,27,10)+a(83,15,9)+a(55,50,13)+a(99,58)+a(70,79)+a(21,72,7),document:({side:t,top:e,board:a,trace:r,lamp:n})=>t("M41 8H88V76H41Z")+e("M33 14H80V82H33Z")+a("M25 20H72V88H25Z")+r("M42 34Q36 34 36 40V48L31 53L36 58V67Q36 73 42 73M55 34Q61 34 61 40V48L66 53L61 58V67Q61 73 55 73",2.5)+n(48,53),vector:({line:t,detail:e,trace:a,node:r,lamp:n})=>t("M20 15V75H103M20 75L93 21")+e("M20 56H98M20 36H98M42 17V75M63 17V75M84 17V75")+a("M20 75L49 16L38 23M49 16L50 29M20 75L96 50L83 46M96 50L88 60")+r(20,75,5)+n(67,20)+n(73,47)+n(48,55)+n(93,32),timeseries:({side:t,oval:e,line:a,detail:r,disc:n,trace:o,lamp:i})=>t("M23 22V68A29 12 0 0 0 81 68V22Z")+e(52,22,29,12)+a("M23 39A29 12 0 0 0 81 39M23 56A29 12 0 0 0 81 56")+r("M30 33V67M35 36V69")+n(77,62,25,"board")+n(77,62,20,"side")+o("M77 49V62L88 69")+i(77,62),lake:({side:t,oval:e,trace:a,board:r})=>t("M15 34V67Q60 96 105 67V34Z")+e(60,34,45,15)+a("M18 50Q28 43 39 50T60 50T81 50T102 50M18 62Q28 55 39 62T60 62T81 62T102 62",2.5)+r("M38 12H53V32H38ZM64 19H82V39H64Z")+a("M42 20H49M69 27H77M69 32H74",2),stream:({trace:t,line:e,node:a})=>t("M13 24H57Q65 24 70 32L81 48H107M98 39L107 48L98 57",3)+e("M13 48H44Q52 48 58 56L69 72H100M91 63L100 72L91 81")+a(19,24,6)+a(41,24,6)+a(27,48,6)+a(67,69,6),index:({side:t,top:e,detail:a,trace:r,disc:n})=>t("M21 14H69V81H21Z")+e("M69 14H79V28H69ZM69 31H79V45H69ZM69 48H79V62H69Z")+a("M28 15V81M36 55H56M36 63H49")+r("M36 26H61M36 35H52")+t("M81 67L87 61L106 80L100 86Z")+n(73,53,19,"board")+n(73,53,14,"side")+r("M65 52Q66 46 72 45",2),shard:({side:t,top:e,detail:a,trace:r})=>t("M18 32V65Q27 77 53 80V43ZM64 43V80Q91 77 102 65V32Z")+e("M18 32Q24 19 54 17V43Q26 42 18 32ZM64 43V17Q95 18 102 32Q96 41 64 43Z")+a("M26 43V65M33 46V69M94 43V65")+r("M39 54L46 55M39 64L46 65M71 55L86 52M71 65L86 62"),replica:({side:t,oval:e,line:a,trace:r})=>t("M46 23V55A27 11 0 0 0 100 55V23Z")+e(73,23,27,11)+a("M46 39A27 11 0 0 0 100 39")+t("M18 41V73A27 11 0 0 0 72 73V41Z")+e(45,41,27,11)+a("M18 57A27 11 0 0 0 72 57")+r("M19 24L36 12V24M36 12H23M101 68L84 80V68M84 80H97M48 75L59 73"),storage:({side:t,top:e,board:a,detail:r,box:n,line:o,lamp:i,indicator:l,trace:d})=>t("M14 28L38 13H106V65L82 81H14Z")+e("M14 28L38 13H106L82 28Z")+a("M14 28H82V81H14Z")+r("M86 42L101 33M86 49L101 40M86 56L101 47M86 63L101 54M34 23L42 18H69")+[20,40,60].map(s=>n(s,35,16,34,"side",1)+n(s+4,39,8,19,"top",1)+d(`M${s+4} 64h8`,2.5)).join("")+o("M20 75H35M40 75H45")+i(62,75,2.2)+l(70,75,2.2),cache:({side:t,oval:e,line:a,detail:r,lamp:n,board:o,trace:i})=>t("M22 22V72A32 11 0 0 0 86 72V22Z")+e(54,22,32,11)+a("M22 38Q38 49 65 46M22 55Q36 65 57 63")+r("M35 21Q50 14 72 22")+n(31,31,2.5)+n(31,48,2.5)+n(31,65,2.5)+o("M77 27H96L83 47H102L69 86L75 58H56Z")+i("M82 34L68 52H87L77 66",3.5)};var Va={topic:({box:t,board:e,trace:a,top:r,lamp:n,detail:o,line:i})=>t(16,25,78,44,"side",4)+e("M24 32H86V62H24Z")+a("M36 40L54 53L73 40M36 40H73V56H36Z",2.5)+r("M64 17L76 9H105V30H76Z")+n(77,19,3)+o("M85 19H98")+i("M55 70V79M33 79H77")+n(33,79)+n(77,79),broker:({line:t,box:e,board:a,trace:r,node:n})=>t("M22 21L50 48L22 75M72 48H79L98 21M79 48L98 75")+e(36,30,48,36,"top")+a("M42 36H78V60H42Z")+r("M42 36L60 50L78 36M22 17L34 29M22 79L34 67M88 31L98 21M88 65L98 75",2)+n(19,18)+n(19,78)+n(101,18)+n(101,78),mail:({side:t,board:e,top:a,trace:r,detail:n})=>t("M15 20H105V77H15Z")+e("M15 77L60 40L105 77Z")+a("M15 20L60 57L105 20Z")+r("M26 23L60 48L94 23",2)+n("M24 71H96"),webhook:({line:t,trace:e,node:a})=>t("M48 32A15 15 0 1 1 72 32M80 52A15 15 0 1 1 73 71M46 71A15 15 0 1 1 39 52")+e("M60 23L33 66M87 66L67 35M47 66H87")+a(60,23)+a(33,66)+a(87,66),pubsub:({line:t,box:e,trace:a,node:r})=>t("M32 48H51V18H81M51 48H81M51 48V78H81")+e(7,36,28,24,"top",2)+a("M8 38L21 48L34 38M73 12L80 18L73 24M73 42L80 48L73 54M73 72L80 78L73 84",2.5)+e(87,8,24,20,"side",2)+e(87,38,24,20,"side",2)+e(87,68,24,20,"side",2)+a("M93 18H105M93 48H105M93 78H105",2.5)+r(51,48,6),retry:({side:t,trace:e})=>t("M42 28H78V68H42Z")+e("M52 40L68 48L52 56Z")+e("M24 46A36 36 0 0 1 85 22L92 29M92 14V29H77M96 50A36 36 0 0 1 35 74L28 67M28 82V67H43",3.5),deadletter:({side:t,top:e,line:a,board:r,trace:n})=>t("M13 19H91V70H13Z")+e("M13 19L52 51L91 19Z")+a("M13 70L42 43M63 43L91 70")+r("M78 40H93L105 52V68L93 80H78L66 68V52Z")+n("M78 52L94 68M94 52L78 68"),batch:({box:t,trace:e,line:a})=>t(34,15,57,47,"side",3)+t(26,23,57,47,"top",3)+t(18,31,57,47,"board",3)+e("M28 43H64M28 54H53M28 65H59",3)+a("M96 17Q102 17 102 25V38Q102 47 110 47Q102 47 102 56V69Q102 77 96 77"),api:({box:t,detail:e,lamp:a,trace:r,board:n})=>t(10,18,28,60,"side")+t(82,18,28,60,"side")+e("M16 27H32M16 33H25M88 27H104M88 33H97")+a(19,70,2.5)+a(91,70,2.5)+r("M25 43H95L89 37M95 43L89 49M95 57H25L31 51M25 57L31 63",2.5)+n("M43 32L60 22L77 32V66L60 76L43 66Z")+r("M55 41L49 49L55 57M65 41L71 49L65 57",2.5),function:({line:t,trace:e})=>t("M30 25L9 48L30 71M90 25L111 48L90 71")+e("M49 22H57L74 73H81M62 39L42 73",5),worker:({base:t,side:e,disc:a,node:r})=>t()+e("M54 7H66L68 16L74 18L82 14L90 22L86 30L88 36L96 38V50L88 52L86 58L90 66L82 74L74 70L68 72L66 80H54L52 72L46 70L38 74L30 66L34 58L32 52L24 50V38L32 36L34 30L30 22L38 14L46 18L52 16Z")+a(60,44,21,"board")+r(60,44,12),scheduler:({box:t,top:e,line:a,detail:r,disc:n,trace:o})=>t(19,18,72,59,"side")+e("M19 18H91V34H19Z")+a("M35 11V25M74 11V25")+r("M30 43H41M47 43H58M30 54H41M30 65H41M47 54H58")+n(79,63,23,"board")+n(79,63,18,"top")+o("M79 51V63L89 68"),microservice:({side:t,board:e,line:a,node:r,trace:n})=>t("M60 10L91 26V64L60 81L29 64V26Z")+e("M60 17L84 30V60L60 73L36 60V30Z")+a("M22 46H34M85 46H98")+r(17,46,7)+r(103,46,7)+n("M53 35L43 45L53 55M67 35L77 45L67 55M63 32L57 58",2.5),mesh:({line:t,trace:e,node:a})=>t("M60 19L96 32V64L60 77L24 64V32ZM24 32L96 64M24 64L96 32M60 19V80")+e("M24 32L60 77L96 32Z")+a(60,48,8)+a(24,32,6)+a(96,32,6)+a(60,19,6)+a(60,77,6)+a(24,64,6)+a(96,64,6),workflow:({box:t,line:e,board:a,trace:r,lamp:n})=>t(10,38,22,20,"top",3)+e("M32 48H43M59 32V20H85M59 64V76H85")+a("M43 48L59 32L75 48L59 64Z")+r("M77 14L84 20L77 26M77 70L84 76L77 82")+t(86,10,23,20,"top",3)+t(86,66,23,20,"side",3)+r("M92 19L96 23L103 16M93 72L102 81M102 72L93 81",2.5)+n(59,48,4),search:({side:t,disc:e,trace:a,detail:r})=>t("M68 58L76 50L101 74L93 82Z")+e(51,39,26,"side")+a("M39 29H61M35 39H65M39 49H54",3)+r("M77 61L94 77"),payment:({box:t,board:e,detail:a,trace:r})=>t(22,12,84,54,"top",6)+t(14,26,84,54,"side",6)+e("M14 36H98V45H14Z")+t(23,52,21,15,"top",3)+a("M30 52V67M37 52V67M23 60H44M53 54H90M24 74H68")+r("M55 64H61M69 64H75M83 64H89"),notification:({side:t,top:e,detail:a,lamp:r})=>t("M20 17H100V66H62L38 83V66H20Z")+e("M15 12H95V61H57L33 78V61H15Z")+a("M24 51H84")+r(36,35,5)+r(55,35,5)+r(74,35,5)};var va={firewall:({side:t,top:e,board:a,line:r,trace:n})=>t("M18 24L36 14H102V72L84 82H18Z")+e("M18 24L36 14H102L84 24Z")+a("M18 24H84V82H18Z")+r("M18 38H84L102 28M18 53H84L102 43M18 68H84L102 58M40 24V38M62 24V38M29 38V53M51 38V53M73 38V53M40 53V68M62 53V68M29 68V82M51 68V82M73 68V82")+n("M45 31H57M34 46H46M67 60H79M56 75H68"),lock:({top:t,box:e,disc:a,trace:r,detail:n})=>t("M35 43V31A25 25 0 0 1 85 31V43H75V31A15 15 0 0 0 45 31V43Z")+e(27,38,66,47,"side",6)+e(33,44,54,35,"board")+a(60,57,7,"trace")+r("M60 62V70",5)+n("M39 49H47M73 74H81"),key:({side:t,disc:e,trace:a})=>t("M57 57A25 25 0 1 1 62 44L106 44V58H97V67H86V58H78V63H69V57Z")+e(32,43,9,"board")+a("M54 51H98M22 30Q29 21 41 23",2.5),vault:({side:t,top:e,box:a,line:r,disc:n,trace:o,node:i})=>t("M22 17L37 9H98V76L84 86H22Z")+e("M22 17H84V86H22Z")+a(28,24,50,54,"board",4)+r("M84 17L98 9M24 33H32V41H24ZM24 61H32V69H24Z")+n(54,51,18,"side")+o("M54 35V67M40 43L68 59M40 59L68 43",2)+i(54,51,6),certificate:({side:t,board:e,detail:a,trace:r,top:n,disc:o})=>t("M25 10H90V76H25Z")+e("M31 16H84V70H31Z")+a("M38 46H72M38 52H57M38 62H48")+r("M39 26H76M39 35H64")+n("M67 68L62 89L73 84L84 89L80 68Z")+o(73,62,15)+r("M66 62L71 67L80 57"),shield:({side:t,top:e,detail:a,trace:r})=>t("M60 7L94 20V43Q94 69 60 89Q26 69 26 43V20Z")+e("M60 15L86 25V43Q86 65 60 79Q34 65 34 43V25Z")+a("M60 15V79")+r("M44 44L56 56L77 34",5),identity:({box:t,side:e,lamp:a,disc:r,top:n,trace:o})=>t(23,22,74,61,"top",5)+t(29,29,62,47,"board",2)+e("M54 7H66V30H54Z")+a(60,15)+r(46,45,8)+n("M33 67Q33 55 46 55T59 67Z")+o("M66 42H84M66 51H80M66 60H75"),fingerprint:({line:t,trace:e})=>t("M21 32V15H38M82 15H99V32M21 64V81H38M82 81H99V64")+e("M35 32Q59 7 82 30M29 53C29 20 85 13 89 47M33 67C42 58 30 39 55 35S78 58 89 65M41 74C52 59 38 42 60 42C78 42 65 63 84 74M49 78C61 63 49 51 59 50C68 49 56 70 73 81M58 76L61 70",2.7),token:({side:t,board:e,disc:a,lamp:r,trace:n,detail:o})=>t("M19 26L37 10H83L101 26V70L83 86H37L19 70Z")+e("M26 30L41 17H79L94 30V66L79 79H41L26 66Z")+a(48,47,12,"top")+r(48,47,4)+n("M60 47H82M78 47V56M69 47V53",4)+o("M47 68H73"),vpn:({side:t,top:e,board:a,detail:r,trace:n})=>t("M16 71V51A35 35 0 0 1 51 16H70A35 35 0 0 1 105 51V71Z")+e("M16 71V51A34 34 0 0 1 84 51V71Z")+a("M26 71V51A24 24 0 0 1 74 51V71Z")+r("M89 31H77M84 48H105M84 60H105")+n("M9 60H45L37 52M45 60L37 68M64 42H37L45 34M37 42L45 50")};var ka={profiles:({box:t,trace:e})=>t(13,68,94,14,"top",2)+t(13,50,58,14,"side",2)+t(75,50,32,14,"side",2)+t(13,32,22,14,"board",2)+t(39,32,32,14,"top",2)+t(39,14,19,14,"top",2)+e("M20 75H99M20 57H63M46 39H64M46 21H51",4),alert:({base:t,disc:e,top:a,side:r,detail:n,trace:o,lamp:i})=>t()+e(60,68,9,"side")+a("M54 19V12Q60 5 66 12V19Z")+r("M26 62Q37 54 37 39A23 23 0 0 1 83 39Q83 54 94 62Q60 76 26 62Z")+n("M44 39Q45 26 57 23M37 59Q60 67 83 59")+o("M60 32V45M28 17L20 29M92 17L100 29")+i(60,53),dashboard:({panel:t,line:e,trace:a})=>t(e("M26 46H84M56 26V66")+a("M32 41L37 33L42 38L49 31M63 40V36M70 40V31M77 40V34M33 53H47M33 59H41M64 60A6 6 0 0 1 76 60M70 60L75 54",2.5)),gauge:({base:t,disc:e,line:a,trace:r,node:n})=>t()+e(60,40,33,"side")+e(60,40,27,"board")+a("M39 40H45M60 19V25M75 25L71 29M81 40H75M45 25L49 29")+r("M52 48L73 33M49 56H71")+n(60,41,6),heartbeat:({side:t,detail:e,trace:a})=>t("M60 80L22 44C2 16 42 0 60 26C78 0 118 16 98 44Z")+e("M28 32Q28 21 41 21M78 21Q91 21 92 32")+a("M12 47H43L50 35L59 61L67 29L75 47H108"),events:({line:t,board:e,top:a,side:r,node:n})=>t("M12 47H108M27 47V22M55 47V74M86 47V22")+e("M18 11H44L38 19L44 27H18Z")+a("M77 11H103L97 19L103 27H77Z")+r("M46 67H72L66 75L72 83H46Z")+n(27,47)+n(55,47)+n(86,47),receiver:({top:t,board:e,side:a,trace:r,lamp:n,detail:o})=>t("M17 51L29 37H91L103 51V78H17Z")+e("M28 51L36 42H84L92 51V65H28Z")+a("M17 51H41L49 61H71L79 51H103V81H17Z")+r("M60 10V49M46 35L60 49L74 35",4)+n(28,69)+o("M43 72H77"),exporter:({top:t,board:e,side:a,trace:r,lamp:n,detail:o})=>t("M17 51L29 37H91L103 51V78H17Z")+e("M28 51L36 42H84L92 51V65H28Z")+a("M17 51H41L49 61H71L79 51H103V81H17Z")+r("M60 50V10M46 24L60 10L74 24",4)+n(92,69)+o("M43 72H77"),sampler:({detail:t,disc:e,trace:a,node:r,lamp:n})=>t("M11 31H109M22 32V65M60 32V65M98 32V65")+e(22,31,7,"side")+e(41,31,7,"board")+e(60,31,7,"side")+e(79,31,7,"board")+e(98,31,7,"side")+a("M17 43L22 48L27 43M55 43L60 48L65 43M93 43L98 48L103 43",2)+r(22,67)+r(60,67)+r(98,67)+n(22,31)+n(60,31)+n(98,31),filter:({top:t,board:e,line:a,lamp:r,disc:n,trace:o})=>t("M17 27H103L70 55V76L50 84V55Z")+e("M17 27Q60 39 103 27H17Z")+a("M50 55H70")+r(34,14,5)+n(51,14,5,"side")+r(68,14,5)+n(85,14,5,"side")+o("M60 60V74M40 38H80",3),transform:({box:t,board:e,line:a,trace:r,top:n})=>t(10,25,36,46,"side")+e("M16 32H40V64H16Z")+a("M16 42H40M16 53H40M28 32V64")+r("M50 48H70L62 40M70 48L62 56")+e("M76 20H96L110 34V76H76Z")+n("M96 20V34H110Z")+r("M83 45H102M83 54H102M83 63H94",2.5),aggregate:({line:t,node:e,box:a,trace:r})=>t("M15 18H27L39 37M15 48H40M15 78H27L39 59")+e(14,18,7)+e(14,48,7)+e(14,78,7)+a(38,25,43,46,"side",5)+r("M70 38V34H49L60 48L49 62H70V58",3.5)+r("M82 48H108L101 41M108 48L101 55"),buffer:({side:t,board:e,line:a,detail:r,box:n,trace:o})=>t("M26 24L38 17H97V66L85 74H26Z")+e("M26 24H85V74H26Z")+a("M85 24L97 17")+r("M32 31H79M32 67H79")+n(35,38,11,22,"top",1)+n(51,38,11,22,"top",1)+n(67,38,11,22,"top",1)+o("M7 49H30L21 40M30 49L21 58M90 49H113L104 40M113 49L104 58"),enrich:({side:t,top:e,detail:a,trace:r,disc:n})=>t("M21 14H71L84 27V80H21Z")+e("M71 14L84 27H71Z")+a("M30 48H59M30 56H49M30 64H52M30 72H44")+r("M30 26H51M30 36H68")+n(82,62,22,"board")+r("M82 50V74M70 62H94",4),route:({trace:t,line:e,side:a,node:r,detail:n})=>t("M13 48H41M70 45L85 22H107L99 14M107 22L99 30")+e("M70 53L85 74H107L99 66M107 74L99 82")+a("M34 48L56 26L78 48L56 70Z")+t("M47 48H56L64 40M56 40H64V48",2.5)+r(14,48,7)+n("M53 16H59M53 80H59"),pipeline:({line:t,box:e,trace:a,lamp:r})=>t("M18 26V15H102V26M18 71V82H102V71")+e(9,33,23,30,"top",3)+e(49,33,23,30,"side",3)+e(89,33,23,30,"top",3)+a("M32 48H47M41 42L47 48L41 54M72 48H87M81 42L87 48L81 54")+r(20,48,4)+r(60,48,4)+r(100,48,4),metrics:({line:t,detail:e,box:a,trace:r,indicator:n,disc:o})=>t("M14 12V81H106M10 24H14M10 49H14M10 73H14")+e("M20 24H105M20 49H105")+a(24,56,13,19,"side",1)+a(45,40,13,35,"side",1)+a(66,51,13,24,"side",1)+a(87,34,13,41,"side",1)+r("M30 43L51 25L72 36L94 13",3.5)+o(30,43,4)+o(51,25,4)+o(72,36,4)+o(94,13,6)+n(94,13,3.8),logs:({side:t,board:e,top:a,detail:r,lamp:n,trace:o,line:i,indicator:l})=>t("M27 10H99V76L89 85H18V19Z")+e("M18 19H89V85H18Z")+a("M18 19H89L99 10H28Z")+i("M18 32H89")+n(26,26,2)+n(33,26,2)+r("M50 26H81M39 36V79")+o("M26 42H32M26 54H32M26 78H32M45 42H77M45 54H61M45 66H79M45 78H69",3)+l(29,66,4),traces:({box:t,line:e,trace:a,detail:r,indicator:n})=>r("M15 13H106M15 9V17M38 9V17M61 9V17M84 9V17M106 9V17M106 23V82")+e("M19 34V77H36M19 46H36M43 52V62H60")+t(14,22,92,12,"top",2)+t(35,40,48,12,"side",2)+t(60,56,29,12,"top",2)+t(35,72,61,12,"side",2)+a("M20 28H99M41 46H67M41 78H80",3)+n(68,62,3)};var $a={git:({side:t,trace:e,node:a})=>t("M60 14L100 48L60 82L20 48Z")+e("M45 26L76 55M59 40V67",3)+a(59,40,6)+a(59,67,6)+a(76,55,6),branch:({trace:t,node:e})=>t("M39 21V78M39 62C39 40 81 60 81 35V20",4)+e(39,21,9)+e(39,76,9)+e(81,20,9)+e(39,52,7),build:({side:t,top:e,line:a,trace:r,node:n})=>t("M32 10Q18 14 18 32T43 53L76 85Q84 91 91 84T91 68L57 37Q64 15 44 10L47 28L36 36L25 27Z")+e("M69 24L86 9L101 24L62 60L48 46Z")+a("M77 17L92 32M81 13L96 28")+r("M75 31L59 46")+n(82,76,5),test:({side:t,top:e,line:a,trace:r,lamp:n})=>t("M45 13H75V20H70V40L94 78Q96 85 87 85H33Q24 85 26 78L50 40V20H45Z")+e("M35 77L50 53Q60 45 70 53L85 77Z")+a("M50 20H70M62 28H70M62 35H70")+r("M49 64L57 71L70 57")+n(56,40,2),deploy:({side:t,board:e,disc:a,lamp:r,trace:n})=>t("M44 47L31 57V71L48 64ZM76 47L89 57V71L72 64Z")+e("M47 64Q40 31 60 15Q80 31 73 64Z")+a(60,38,7,"top")+r(60,38,3)+n("M54 70V77M60 70V84M66 70V77",3),package:({side:t,top:e,line:a,board:r,trace:n})=>t("M21 29L60 10L99 29V68L60 87L21 68Z")+e("M21 29L60 10L99 29L60 48Z")+a("M60 48V87")+r("M37 21L47 16L86 35V50L76 55V40Z")+n("M30 48L47 56M30 56L40 61"),registry:({box:t,trace:e,lamp:a})=>t(20,15,80,66,"side",4)+t(28,23,64,24,"board",2)+t(28,52,64,21,"board",2)+e("M36 31H63M36 39H49M36 60H63M36 67H49",3)+a(82,35,4)+a(82,63,4),config:({box:t,line:e,node:a})=>t(22,12,76,72,"side",6)+t(28,18,64,60,"board")+e("M36 32H84M36 48H84M36 64H84")+a(50,32,7)+a(71,48,7)+a(58,64,7),code:({side:t,top:e,trace:a,detail:r})=>t("M30 9H73L90 26V87H30Z")+e("M73 9V26H90Z")+a("M49 38L38 50L49 62M71 38L82 50L71 62M65 34L55 66")+r("M38 19H55M38 75H81M38 80H62"),flag:({base:t,side:e,top:a,detail:r,trace:n,lamp:o})=>t()+e("M35 10H41V72H35Z")+a("M41 17Q56 5 71 17T101 17V51Q86 63 71 51T41 51Z")+r("M47 22Q56 14 71 24T94 25")+n("M52 36Q59 32 70 39T92 42")+o(38,10)};var Za={factory:({side:t,top:e,board:a,detail:r,trace:n})=>t("M15 81V42L40 27V42L65 27V42L88 29V81Z")+e("M81 34L84 11H97L102 81H88V29Z")+a("M23 51H35V62H23ZM44 51H56V62H44ZM65 51H77V62H65Z")+r("M83 19H98M82 24H98M22 72H80")+n("M28 56H31M49 56H52M70 56H73M94 61V72"),pump:({side:t,top:e,disc:a,trace:r,node:n})=>t("M35 81L42 61H77L85 81ZM58 17H99V34H77V45H58Z")+e("M94 12H102V39H94ZM28 81H91V87H28Z")+a(54,46,30,"side")+a(54,46,23,"board")+r("M54 27Q70 32 54 46Q40 30 35 46M73 46Q68 62 54 46Q38 60 54 65",2)+n(54,46,6),valve:({side:t,top:e,oval:a,line:r,node:n,trace:o})=>t("M10 47H110V69H10ZM55 21H65V58H55Z")+e("M19 38L60 58L101 38V78L60 58L19 78Z")+a(60,20,26,10)+r("M34 20H86M60 10V30M14 41V75M106 41V75")+n(60,58,10)+o("M26 51V65M94 51V65"),tank:({side:t,oval:e,line:a,board:r,trace:n,detail:o})=>t("M30 25V71A30 12 0 0 0 90 71V25Z")+e(60,25,30,12)+t("M49 13H71V24Q60 30 49 24Z")+e(60,13,11,4)+a("M30 47Q60 63 90 47")+r("M47 40H62V74H47Z")+n("M54 53V68",6)+o("M68 42H77M68 50H74M68 58H77M68 66H74"),motor:({side:t,oval:e,top:a,board:r,detail:n,trace:o})=>t("M27 22H78V74H27ZM35 74H69V83H35Z")+e(27,48,13,26)+e(78,48,15,26)+e(78,48,9,18,"side")+a("M79 42H106V54H79Z")+e(106,48,4,6)+r("M36 12H61V24H36Z")+n("M33 29H64M33 35H60M33 62H60M33 68H64")+o("M44 44H58M44 51H58"),fan:({box:t,disc:e,side:a,node:r,lamp:n})=>t(22,10,76,76,"top",7)+e(60,48,33,"board")+a("M60 48C31 33 60 8 73 25L60 48C75 19 100 48 83 61L60 48C89 63 60 88 47 71L60 48C45 77 20 48 37 35Z")+r(60,48,9)+n(30,18,2)+n(90,18,2)+n(30,78,2)+n(90,78,2),power:({base:t,top:e,trace:a})=>t()+e("M63 7L32 46H55L47 76L90 29H65L77 7Z")+a("M63 19L49 39H64L60 51",2.5),battery:({side:t,top:e,board:a,line:r,trace:n,detail:o})=>t("M16 27L29 19H96V36H106V59H96V69L83 77H16Z")+e("M16 27L29 19H96L83 27Z")+a("M16 27H83V77H16Z")+r("M90 39V62M96 36V59")+n("M29 39V65M43 39V65M57 39V65",8)+o("M68 37H75V67H68Z"),solar:({side:t,top:e,board:a,trace:r,disc:n})=>t("M57 50H65V80H57ZM37 81L49 75H73L85 81V86H37Z")+e("M31 23L108 35L89 74L12 62Z")+a("M34 28L101 38L86 69L19 59Z")+r("M50 31L36 61M67 33L52 64M84 36L69 66M29 38L96 48M24 49L91 59",1.6)+n(18,17,6,"top")+r("M18 6V7M18 27V28M7 17H8M28 17H29M10 9L11 10M25 24L26 25M10 25L11 24M25 10L26 9",2),transformer:({side:t,top:e,line:a,trace:r,detail:n})=>t("M25 36L43 27H95V72L76 81H25Z")+e("M25 36L43 27H95L76 36Z")+a("M76 36V81M42 31V11M60 31V11M78 31V11")+r("M36 17H48M36 23H48M54 17H66M54 23H66M72 17H84M72 23H84")+n("M33 42V74M40 42V74M47 42V74M54 42V74M61 42V74M68 42V74M82 45L90 41M82 52L90 48M82 59L90 55")};var Aa={sensor:({base:t,side:e,oval:a,trace:r,detail:n})=>t()+e("M40 29H80V60Q60 76 40 60Z")+a(60,29,20,9)+a(60,29,10,4,"board")+r("M32 31Q25 23 37 15M23 37Q8 21 29 8M88 31Q95 23 83 15M97 37Q112 21 91 8M60 47V57")+n("M46 41V56M51 43V58"),temperature:({side:t,disc:e,trace:a,lamp:r,line:n})=>t("M43 54V19A12 12 0 0 1 67 19V54A20 20 0 1 1 43 54Z")+e(55,69,14,"board")+a("M55 34V69",6)+r(55,69,8)+n("M76 17H88M76 29H83M76 41H88M76 53H83"),pressure:({side:t,disc:e,line:a,trace:r,lamp:n})=>t("M52 54H68V87H52Z")+e(60,38,31)+e(60,38,25,"board")+a("M41 38H46M60 19V24M74 24L70 28M79 38H74M46 24L50 28M49 73H71M49 79H71")+r("M45 30L65 41M52 52H68")+n(60,38,4),flow:({side:t,box:e,line:a,trace:r})=>t("M10 46H110V71H10ZM53 45V31H67V45Z")+e(35,10,50,26,"top")+e(41,15,38,16,"board")+a("M19 40V77M25 40V77M95 40V77M101 40V77")+r("M34 58H53L47 52M53 58L47 64M64 58H83L77 52M83 58L77 64M48 23H57L61 19L65 27L70 23",2.5),meter:({box:t,disc:e,trace:a,detail:r})=>t(29,8,62,80,"top",8)+t(35,14,50,59,"side")+t(41,21,38,19,"board")+e(60,56,11,"board")+a("M48 28V34M56 28V34M64 28V34M72 28V34M60 56L66 50")+r("M40 80H48M55 80H63M70 80H78"),camera:({side:t,top:e,disc:a,trace:r,lamp:n})=>t("M17 27H36L43 17H70L78 27H103V78H17Z")+e("M17 27H103V42H17Z")+a(60,52,27,"side")+a(60,52,20,"board")+a(60,52,12)+r("M54 51Q54 46 61 46M88 34H96")+n(26,35),radar:({disc:t,detail:e,line:a,top:r,trace:n,lamp:o})=>t(60,48,39,"side")+t(60,48,32,"board")+e("M60 10V86M22 48H98M33 21L87 75M33 75L87 21")+a("M39 48A21 21 0 1 1 81 48A21 21 0 1 1 39 48Z")+r("M60 48L60 16A32 32 0 0 1 87 31Z")+n("M60 48L87 31")+o(60,48)+o(76,30)+o(40,53)+o(68,72),gps:({side:t,detail:e,top:a,disc:r,node:n})=>t("M11 73L39 49L79 59L108 38L102 70L82 85L41 75L11 87Z")+e("M41 75L39 49M82 85L79 59")+a("M60 72C54 61 33 49 33 34A27 27 0 0 1 87 34C87 49 66 61 60 72Z")+r(60,34,16,"board")+n(60,34,8),tower:({side:t,line:e,node:a,trace:r})=>t("M56 30H64L82 85H74L60 48L46 85H38Z")+e("M50 55L71 73H49L70 55ZM32 86H88")+a(60,28,9)+r("M42 14Q29 28 42 42M34 7Q13 28 34 49M78 14Q91 28 78 42M86 7Q107 28 86 49"),humidity:({side:t,detail:e,trace:a,node:r})=>t("M60 7C54 21 30 43 30 57A30 30 0 0 0 90 57C90 43 66 21 60 7Z")+e("M37 62Q41 76 55 79M83 50Q82 42 68 27")+a("M49 67L71 39")+r(49,45,5)+r(71,61,5)};var Sa={...ua,...Ma,...fa,...ha,...ma,...ga,...ba,...Ha,...ya,...xa,...wa,...Va,...va,...ka,...$a,...Za,...Aa},Ln={cache:"Cache",gateway:"Gateway",traces:"Traces",logs:"Logs",metrics:"Metrics",storage:"Storage",rover:"Rover",observatory:"Observatory",telescope:"Telescope",station:"Space station",capsule:"Capsule",lander:"Lander",planet:"Planet",orbit:"Orbit",router:"Router",switch:"Switch",wifi:"Wi-Fi",dns:"DNS",proxy:"Proxy",cdn:"CDN",rack:"Server rack",cluster:"Cluster",pod:"Pod",vm:"Virtual machine",gpu:"GPU",memory:"Memory",edge:"Edge device",browser:"Browser",laptop:"Laptop",phone:"Mobile phone",tablet:"Tablet",terminal:"Terminal",user:"User",team:"Team",kiosk:"Kiosk",watch:"Smartwatch",disk:"Disk drive",tape:"Tape drive",folder:"Folder",file:"File",backup:"Backup",warehouse:"Data warehouse",table:"Table",graph:"Graph database",document:"Document store",vector:"Vector index",timeseries:"Time series",lake:"Data lake",stream:"Stream",index:"Search index",shard:"Shard",replica:"Replica",topic:"Topic",broker:"Broker",mail:"Email",webhook:"Webhook",pubsub:"Pub/sub",retry:"Retry",deadletter:"Dead letter queue",batch:"Batch",api:"API",function:"Function",worker:"Worker",scheduler:"Scheduler",microservice:"Microservice",mesh:"Service mesh",workflow:"Workflow",search:"Search",payment:"Payment",notification:"Notification",firewall:"Firewall",lock:"Lock",key:"Key",vault:"Vault",certificate:"Certificate",shield:"Shield",identity:"Identity provider",fingerprint:"Fingerprint",token:"Token",vpn:"VPN",profiles:"Profiles",alert:"Alert",dashboard:"Dashboard",gauge:"Gauge",heartbeat:"Heartbeat",events:"Events",receiver:"Receiver",exporter:"Exporter",sampler:"Sampler",filter:"Filter",transform:"Transform",aggregate:"Aggregator",buffer:"Buffer",enrich:"Enrichment",route:"Routing",pipeline:"Pipeline",git:"Git repository",branch:"Branch",build:"Build",test:"Test",deploy:"Deployment",package:"Package",registry:"Registry",config:"Configuration",code:"Code",flag:"Feature flag",factory:"Factory",pump:"Pump",valve:"Valve",tank:"Tank",motor:"Motor",fan:"Fan",power:"Power",battery:"Battery",solar:"Solar array",transformer:"Transformer",sensor:"Sensor",temperature:"Temperature",pressure:"Pressure",flow:"Flow meter",meter:"Smart meter",camera:"Camera",radar:"Radar",gps:"GPS",tower:"Radio tower",humidity:"Humidity",model:"AI model",agent:"AI agent",inference:"Inference",embedding:"Embedding",dataset:"Dataset",training:"Training",prompt:"Prompt",context:"Context",tool:"Tool call",chatbot:"Chatbot",breaker:"Circuit breaker",timeout:"Timeout",limiter:"Rate limiter",failover:"Failover",redundancy:"Redundancy",health:"Health check",scale:"Autoscaling",snapshot:"Snapshot",incident:"Incident",maintenance:"Maintenance",region:"Region",zone:"Availability zone",datacenter:"Data center",subnet:"Subnet",ingress:"Ingress",egress:"Egress",peering:"Peering",tunnel:"Tunnel",endpoint:"Endpoint",private:"Private cloud",drone:"Drone",aircraft:"Aircraft",vessel:"Vessel",truck:"Truck",train:"Train",car:"Car",depot:"Depot",port:"Cargo port",beacon:"Beacon",conveyor:"Conveyor",counter:"Counter",histogram:"Histogram",latency:"Latency",throughput:"Throughput",percentile:"Percentile",budget:"Error budget",span:"Span",exemplar:"Exemplar",baggage:"Baggage",heatmap:"Heatmap",probe:"Signal probe",correlation:"Correlation",redaction:"Redaction",scraper:"Scraper",detector:"Resource detector",connector:"Connector",tailsample:"Tail sampler",annotation:"Annotation",breakpoint:"Breakpoint",audit:"Audit trail",namespace:"Namespace",controlplane:"Control plane",sidecar:"Sidecar",replicaset:"Replica set",daemon:"Daemon",job:"Job",autoscaler:"Autoscaler",volume:"Persistent volume",rollout:"Rolling update",operator:"Operator",fanout:"Fan-out",fanin:"Fan-in",saga:"Saga",outbox:"Outbox",inbox:"Inbox",dedup:"Deduplication",partition:"Partition",quorum:"Quorum",backoff:"Backoff",mirror:"Traffic mirror",ethernet:"Ethernet",fiber:"Optical fiber",modem:"Modem",bridge:"Bridge",repeater:"Repeater",patch:"Patch panel",socket:"Socket",nat:"Address translation",uplink:"Uplink",downlink:"Downlink",board:"Circuit board",resistor:"Resistor",capacitor:"Capacitor",oscillator:"Oscillator",diode:"Diode",led:"Indicator",relay:"Electrical relay",fuse:"Fuse",usb:"USB device",accelerator:"Accelerator",plc:"PLC",hmi:"Operator panel",actuator:"Actuator",robot:"Robot arm",encoder:"Encoder",joystick:"Joystick",scanner:"Barcode scanner",hopper:"Hopper",crane:"Overhead crane",drive:"Motor drive",wind:"Wind turbine",generator:"Generator",grid:"Power grid",ups:"UPS",charger:"Charging station",substation:"Substation",inverter:"Power inverter",hydro:"Hydroelectric dam",fuel:"Fuel supply",ground:"Earth ground",cooling:"Cooling tower",radiator:"Heat exchanger",chiller:"Chiller",vent:"Air vent",heater:"Heater",rain:"Precipitation",anemometer:"Anemometer",air:"Air quality",leak:"Leak detector",thermostat:"Thermostat",microscope:"Microscope",flask:"Flask",spectrometer:"Spectrometer",sample:"Sample vial",waveform:"Oscilloscope",magnet:"Magnet",lens:"Optical lens",prism:"Optical filter",experiment:"Experiment",calibration:"Calibration",earth:"Earth",moon:"Moon",sun:"Sun",comet:"Comet",constellation:"Constellation",eclipse:"Eclipse",galaxy:"Galaxy",horizon:"Horizon",observations:"Sky survey",array:"Dish array",console:"Flight console",radome:"Radome",payload:"Payload",habitat:"Habitat",airlock:"Airlock",gyroscope:"Gyroscope",recorder:"Data recorder",groundtrack:"Ground track",waypoint:"Waypoint",chronometer:"Mission clock"},te=Object.freeze({antenna:"Antenna",server:"Server",processor:"Processor",queue:"Message queue",monitor:"Monitor",external:"External service",satellite:"Satellite",balancer:"Load balancer",cloud:"Cloud service",container:"Container",database:"Database",bucket:"Object store",bus:"Event bus",collector:"Collector",...Ln}),Le=Object.freeze({Space:Object.freeze(["antenna","satellite","rover","observatory","telescope","station","capsule","lander","planet","orbit"]),Networks:Object.freeze(["gateway","balancer","external","cloud","router","switch","wifi","dns","proxy","cdn"]),Compute:Object.freeze(["server","container","processor","rack","cluster","pod","vm","gpu","memory","edge"]),Clients:Object.freeze(["monitor","browser","laptop","phone","tablet","terminal","user","team","kiosk","watch"]),Storage:Object.freeze(["storage","database","bucket","cache","disk","tape","folder","file","backup","warehouse"]),Data:Object.freeze(["table","graph","document","vector","timeseries","lake","stream","index","shard","replica"]),Messaging:Object.freeze(["queue","bus","topic","broker","mail","webhook","pubsub","retry","deadletter","batch"]),Services:Object.freeze(["api","function","worker","scheduler","microservice","mesh","workflow","search","payment","notification"]),Security:Object.freeze(["firewall","lock","key","vault","certificate","shield","identity","fingerprint","token","vpn"]),Observability:Object.freeze(["collector","metrics","logs","traces","profiles","alert","dashboard","gauge","heartbeat","events"]),Pipelines:Object.freeze(["receiver","exporter","sampler","filter","transform","aggregate","buffer","enrich","route","pipeline"]),Delivery:Object.freeze(["git","branch","build","test","deploy","package","registry","config","code","flag"]),Facilities:Object.freeze(["factory","pump","valve","tank","motor","fan","power","battery","solar","transformer"]),Sensors:Object.freeze(["sensor","temperature","pressure","flow","meter","camera","radar","gps","tower","humidity"]),AI:Object.freeze(["model","agent","inference","embedding","dataset","training","prompt","context","tool","chatbot"]),Reliability:Object.freeze(["breaker","timeout","limiter","failover","redundancy","health","scale","snapshot","incident","maintenance"]),Boundaries:Object.freeze(["region","zone","datacenter","subnet","ingress","egress","peering","tunnel","endpoint","private"]),Transport:Object.freeze(["drone","aircraft","vessel","truck","train","car","depot","port","beacon","conveyor"]),Measurements:Object.freeze(["counter","histogram","latency","throughput","percentile","budget","span","exemplar","baggage","heatmap"]),Diagnostics:Object.freeze(["probe","correlation","redaction","scraper","detector","connector","tailsample","annotation","breakpoint","audit"]),Orchestration:Object.freeze(["namespace","controlplane","sidecar","replicaset","daemon","job","autoscaler","volume","rollout","operator"]),Patterns:Object.freeze(["fanout","fanin","saga","outbox","inbox","dedup","partition","quorum","backoff","mirror"]),Connectivity:Object.freeze(["ethernet","fiber","modem","bridge","repeater","patch","socket","nat","uplink","downlink"]),Electronics:Object.freeze(["board","resistor","capacitor","oscillator","diode","led","relay","fuse","usb","accelerator"]),Automation:Object.freeze(["plc","hmi","actuator","robot","encoder","joystick","scanner","hopper","crane","drive"]),Energy:Object.freeze(["wind","generator","grid","ups","charger","substation","inverter","hydro","fuel","ground"]),Climate:Object.freeze(["cooling","radiator","chiller","vent","heater","rain","anemometer","air","leak","thermostat"]),Research:Object.freeze(["microscope","flask","spectrometer","sample","waveform","magnet","lens","prism","experiment","calibration"]),Astronomy:Object.freeze(["earth","moon","sun","comet","constellation","eclipse","galaxy","horizon","observations","array"]),Mission:Object.freeze(["console","radome","payload","habitat","airlock","gyroscope","recorder","groundtrack","waypoint","chronometer"])});function ye(t){return typeof t=="string"&&Object.hasOwn(te,t)}function $t(t,e){return Array.from({length:t},(a,r)=>e(r)).join("")}function Ca(t,e){return`<g transform="translate(-60 -48)" fill="none" stroke="${e.ink}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${yn(t,e)}</g>`}function yn(t,e){if(Object.hasOwn(Sa,t))return Sa[t](La(e));let a=(c,m,L=37,w=e.top)=>`<g transform="translate(60 ${c})">\n <path fill="${e.side}" d="M-${L} 0v${m}l${L} 17  ${L} -17V0Z"/>\n <path fill="${e.board}" d="M0 17v${m}l${L} -17V0Z"/>\n <path fill="${w}" d="M-${L} 0 0 -17 ${L} 0 0 17Z"/>\n </g>`;function r(){return $t(3,c=>{let m=59-c*19;return a(m,14)+`<g transform="translate(23 ${m})">\n <path d="M4 5l27 12m-27 -9 16 7" stroke="${e.shade}" stroke-width="1"/>\n <path d="M43 20l7 -3" stroke-width="3" stroke="${c===2?e.accent:e.trace}"/>\n ${$t(5,L=>`<path d="M${60+L*2.6} ${11-L*1.16}v5" stroke="${e.shade}" stroke-width="1.2"/>`)}\n </g>`})+`<path d="M42 20l18 -8 19 9 -18 8Z" stroke="${e.shade}" fill="${e.side}"/>\n  <path d="M48 20l13 6 12 -5" stroke="${e.trace}"/>`}function n(){return`\n <path d="M22 84H96m-66 4h52" stroke="${e.shade}"/>\n <path d="M40 84l4 -6h31l5 6Z" fill="${e.side}"/>\n <path d="M46 78l9 -29h9l9 29ZM52 78l12 -20m-10 4 14 16m-17 -8h19" fill="${e.board}"/>\n <g transform="rotate(-36 56 39)">\n <path d="M18 37q38 60 76 0Z" fill="${e.side}"/>\n <path d="M19 38Q55 82 93 38M31 38Q55 92 81 38M44 40Q56 92 68 40M56 42v25" stroke="${e.shade}" stroke-width="1.2"/>\n <ellipse cx="56" cy="37" rx="38" ry="10" fill="${e.top}"/>\n <ellipse cx="56" cy="37" rx="31" ry="6.4" stroke="${e.shade}" stroke-width="1"/>\n <path d="M21 36 56 9 91 36M56 9v35" stroke-width="1.5"/>\n <path d="M51 12V6h10v6Z" fill="${e.trace}" stroke="${e.trace}"/>\n <path d="M47 0q9 -7 18 0M42 -5q14 -12 28 0M37 -10q19 -16 38 0" stroke="${e.trace}" stroke-width="2"/>\n </g>\n <circle cx="60" cy="61" r="6" fill="${e.top}"/><circle cx="60" cy="61" r="2" fill="${e.trace}" stroke="none"/>\n <path d="M78 52v13l-9 5" stroke="${e.shade}"/>`}function o(){return a(60,7,43)+$t(8,c=>`<path d="M${23+c*4.5} ${69+c*1.8}v5l-4 3M${97-c*4.5} ${69+c*1.8}v5l4 3" stroke-width="1.3"/>`)+`<path d="M29 40V60M60 54V72M91 40V60" stroke="${e.shade}" stroke-dasharray="3 3"/>`+a(44,6,32)+a(27,11,32,e.side)+`<path d="M36 27 60 15 84 27 60 39Z" fill="${e.top}" stroke="${e.trace}"/>\n <path d="M45 27L60 20L75 27L60 34Z" fill="${e.trace}" stroke="${e.trace}"/>\n ${$t(6,c=>`<path d="M${33+c*4} ${34+c*2.1}v4M${87-c*4} ${34+c*2.1}v4" stroke="${e.trace}" stroke-width="1.6"/>`)}`}function i(){return a(64,7,43)+$t(4,c=>{let m=65-c*15,L=15+c*7;return`<g transform="translate(${m} ${L}) skewY(24)">\n      <rect width="37" height="27" rx="2" fill="${c===3?e.top:e.side}"/>\n      <path d="M1 2L18 16L36 2M1 26L13 13M36 26L24 13" stroke="${e.trace}"/>\n      </g>`})+`<path d="M68 76L90 66M82 64L90 66L87 73" stroke="${e.accent}" stroke-width="3"/>`}function l(){return`<path d="M40 81l25 -11 20 9 -25 11Z" fill="${e.side}"/>\n  <path d="M53 59v18l10 4 4 -2V65Z" fill="${e.top}"/>\n  <path d="M22 11l8 -3 69 26v43l-8 3Z" fill="${e.top}"/>\n <path d="M22 11l69 26v43L22 54Z" fill="${e.side}"/>\n <g transform="matrix(1 .377 0 1 27 18)"><rect width="59" height="31" fill="${e.trace===ct.manual.trace?"#16383e":e.board}"/>\n <path d="M1 15h57M15 1v29m15 -29v29m15 -29v29" stroke="${e.shade}" stroke-width=".7"/>\n <path d="M4 17h10l4 -7 6 14 6 -19 6 16 6 -9 4 5h9" stroke="${e.trace===ct.manual.trace?"#80e6cf":e.trace}" stroke-width="2"/>\n <path d="M50 34h7" stroke="${e.trace}" stroke-width="2.5"/></g>`}function d(){let c=m=>`<g transform="translate(${m} 30)">\n      <rect width="29" height="35" rx="1" fill="${e.trace===ct.manual.trace?e.trace:e.side}"/>\n      <path d="M3 3H26V32H3ZM11 3V32M19 3V32M3 13H26M3 23H26" stroke="${e.trace===ct.manual.trace?e.top:e.trace}" stroke-width="1.25"/></g>`;return`<g transform="translate(6 5) scale(.9) rotate(-26 60 48)">\n      <path d="M21 47H99" stroke-width="6"/>${c(9)}${c(82)}\n      <path d="M44 26L52 20H68L76 26V67L68 73H52L44 67Z" fill="${e.top}"/>\n      <rect x="51" y="26" width="18" height="41" fill="${e.side}"/>\n      <path d="M44 36H76M44 57H76M60 20V10M52 11Q60 5 68 11" stroke="${e.ink}"/>\n      <circle cx="60" cy="47" r="6" fill="${e.gold}" stroke="${e.trace}"/>\n      <path d="M54 74L51 82H69L66 74M56 31H64" stroke="${e.trace}"/>\n    </g>`}function s(){return`<path d="M28 22V72A32 12 0 0 0 92 72V22" fill="${e.side}"/>\n      <ellipse cx="60" cy="22" rx="32" ry="12" fill="${e.top}"/>\n      <path d="M28 40a32 12 0 0 0 64 0M28 57a32 12 0 0 0 64 0"/>\n      <path d="M35 34v39M40 37v38" stroke="${e.shade}" stroke-width="1.3"/>\n      ${$t(3,c=>`<path d="M68 ${42+c*16}l11 -2m4 -2 3 -2" stroke="${e.trace}" stroke-width="3"/>`)}\n      <path d="M46 22l14 -6 14 6 -14 6Z" fill="${e.gold}" stroke="${e.trace}"/>`}function u(){return a(65,7,42)+`<path d="M28 57V24M60 45V10M92 57V24" stroke="${e.shade}" stroke-dasharray="3 4"/>\n      <path d="M27 58L60 43L93 58L60 73Z" fill="${e.side}"/>\n      <path d="M28 32L60 17L92 32M60 17V66M28 32V57M92 32V57" stroke="${e.trace}" stroke-width="3"/>\n      ${[[28,31],[60,16],[92,31],[28,57],[60,66],[92,57]].map(([c,m])=>`<circle cx="${c}" cy="${m}" r="8" fill="${e.top}"/><circle cx="${c}" cy="${m}" r="3" fill="${e.accent}" stroke="none"/>`).join("")}`}function p(){return`<path d="M19 31L68 9L101 24V65L52 87L19 72Z" fill="${e.top}"/>\n      <path d="M19 31L52 46V87L19 72Z" fill="${e.side}"/>\n      <path d="M52 46L101 24V65L52 87Z" fill="${e.board}"/>\n      <path d="M35 39V79M25 42V65M45 51V74" stroke="${e.shade}"/>\n      ${$t(6,c=>`<path d="M${59+c*7} ${49-c*3.1}v29" stroke="${e.shade}" stroke-width="2.5"/>`)}\n      <path d="M25 53L32 56M39 59L45 62M38 31L66 18L82 25L54 38Z" stroke="${e.trace}"/>`}function f(){return`<path d="M25 24L34 74Q60 94 86 74L95 24Z" fill="${e.side}"/>\n      <ellipse cx="60" cy="24" rx="35" ry="13" fill="${e.top}"/>\n      <ellipse cx="60" cy="24" rx="28" ry="8" fill="${e.board}" stroke="${e.shade}"/>\n      <path d="M29 45Q60 65 91 45M32 63Q60 83 88 63" stroke="${e.shade}"/>\n      <path d="M50 44L60 40L70 44V55L60 60L50 55Z" fill="${e.board}" stroke="${e.trace}"/>\n      <path d="M50 44L60 49L70 44M60 49V60" stroke="${e.trace}"/>`}function b(){return a(67,7,37)+`<path d="M52 51V68L60 72L68 68V51Z" fill="${e.side}"/>\n     <path d="M24 32L49 56Q60 64 71 56L96 32Z" fill="${e.top}"/>\n     <path d="M40 37L55 56M80 37L65 56" stroke="${e.shade}"/>\n     <ellipse cx="60" cy="32" rx="36" ry="11" fill="${e.board}"/>\n     <ellipse cx="60" cy="32" rx="27" ry="7" stroke="${e.shade}"/>\n     <path d="M27 11L43 31M34 29L43 31V22M60 6V33M54 26L60 33L66 26M93 11L77 31M86 29L77 31V22" stroke="${e.trace}" stroke-width="3"/>\n     <path d="M60 63V68" stroke="${e.accent}" stroke-width="4"/>`}function M(){return a(58,14,42)+`<path d="M60 62V35M30 40V26H90V40M60 20V8" stroke="${e.trace}" stroke-width="3"/>\n      <path d="M23 35L30 42L37 35M53 51L60 58L67 51M83 35L90 42L97 35" stroke="${e.trace}" stroke-width="3"/>\n      <path d="M49 26L60 15L71 26L60 37Z" fill="${e.side}"/>\n      <path d="M68 79L74 76M79 74L85 71M90 69L96 66" stroke="${e.trace}" stroke-width="3"/>`}function h(){return a(66,7,38)+`<path d="M38 59C14 59 12 28 34 27C39 4 73 1 81 24C106 20 111 58 86 59Z" fill="${e.top}"/>\n      <path d="M33 51Q19 40 36 34M44 26Q57 7 73 26" stroke="${e.shade}"/>\n      <path d="M51 69V36L43 44M51 36L59 44M69 35V69L61 61M69 69L77 61" stroke="${e.trace}" stroke-width="3"/>`}switch(t){case"satellite":return d();case"balancer":return M();case"cloud":return h();case"container":return p();case"database":return s();case"bucket":return f();case"bus":return u();case"collector":return b();case"antenna":return`<g transform="translate(6 16) scale(.89 .85)">${n()}</g>`;case"external":return a(66,8,41)+`\n  <path d="M69 84l15 -6" stroke="${e.trace}" stroke-width="3"/>\n  <g transform="translate(60 36)">\n    <circle r="31" fill="${e.board}"/>\n    <ellipse rx="15" ry="31" stroke="${e.trace}"/>\n    <path d="M-31 0h62M0 -31v62M-26 -17Q0 -7 26 -17M-26 17Q0 7 26 17" stroke="${e.trace}" stroke-width="1.5"/>\n    <path d="M-21 -23a31 31 0 0 1 43 0" stroke="${e.ink}"/>\n  </g>`;case"server":return r();case"processor":return o();case"queue":return i();case"monitor":return l();default:return a(39,26)+`<path d="M37 39l23 -10 23 10 -23 10Z" stroke="${e.trace}"/>`}}function xn(t){if(typeof t!="string"||!Object.hasOwn(ct,t))throw new TypeError("Expected a manual or mission-control theme");return ct[t]}var xe="M-55 -41v-14h14M41 -55h14v14M55 82v14H41M-41 96h-14V82";function wn(t,[e,a],r,n=!1,o=!1,i,l=16){let d=G(t.label),s=G(t.id),u=n?`<path d="${xe}" stroke="${r.accent}" stroke-width="${o?3:1.75}" fill="none"/>\n    `:"";return`<g data-node="${s}" transform="translate(${e} ${a})">\n    <title>${d}${t.description?" \\u2014 "+G(t.description):""}</title>\n    ${u}${i??Ca(t.symbol,r)}\n    <text y="66" font-size="${l}" font-weight="bold">${d}</text>\n    <text y="87" fill="${r.muted}" font-size="${l===16?12:14}" font-family="DM Mono,monospace">${s}</text>\n  </g>`}function Vn(t,e,a=!1,r=!1){let{edge:n,points:o,joined:i}=t,l=r?e.warning:a?e.accent:e.trace,[d,s]=o[0],[u,p]=o.at(-1),[f,b]=o.at(-2),M=p===b?u>f?0:180:p>b?90:-90,h=Zn(o,t.jumps),c=n.direction==="both"?Qa(o):i?"":`<rect x="${d-2.5}" y="${s-2.5}" width="5" height="5" fill="${e.background}" stroke="${l}" stroke-width="1.5"/>`;return`<g data-edge="${G(n.id)}" fill="${l}">\n    <title>${G(n.from)} ${mt(n)} ${G(n.to)}${n.label?" \\xB7 "+G(n.label):""}</title>\n    ${ea(t,h,l,e,a)}\n    ${c}\n    <path d="M0 0L-11 -5.5V5.5Z" transform="translate(${u} ${p}) rotate(${M})"/>\n   ${aa(t,e)}\n  </g>`}function vn(t,e,a){let r=Math.max(24,Math.ceil(Math.max(t,e)/200)),n=[],o=[],i=t/2,l=(e+56)/2;for(let s=-Math.floor(i/r);s<=i/r;s++){let u=i+s*r;if(n.push(`M${u} 56V${e}`),u<32||u>t-32)continue;let p=s%5===0?9:4;o.push(`M${u} 56v${p}M${u} ${e}v-${p}`)}let d=Math.floor((l-56)/r);for(let s=-d;s<=d;s++){let u=l+s*r;if(n.push(`M0 ${u}H${t}`),u<88||u>e-32)continue;let p=s%5===0?9:4;o.push(`M0 ${u}h${p}M${t} ${u}h-${p}`)}return`<g aria-hidden="true" fill="none">\n    <path d="${n.join("")}" stroke="${a.grid}" stroke-opacity=".27"/>\n    <path d="${o.join("")}" stroke="${a.muted}" stroke-opacity=".6"/>\n    <path d="M10 79v-13h13M${t-23} 66h13v13M10 ${e-23}v13h13M${t-23} ${e-10}h13v-13" stroke="${a.muted}" stroke-width="1.5"/>\n    <path d="M${i-5} 56h10l-5 7ZM${i-5} ${e}h10l-5 -7Z" fill="${a.accent}"/>\n  </g>`}function Ea(t,e={}){return Rt(kt(t),e)}function we(t){let e=t.nodes.length,a=t.edges.length;return`${e} NODE${e===1?"":"S"}   /   ${a} LINK${a===1?"":"S"}`}function kn(t,e,a){let r=G(t.title),n=J(t.id,13)+32,o=e-n,i=we(t),l=o>J(t.title,20)+J(i,12)+112,d=G(t.id);return`<rect width="100%" height="56" fill="${a.header}"/>\n  <path d="M0 56H${e}" stroke="${a.grid}"/>\n  <path d="M22 38l7 -20h6l-7 20Z" fill="${a.stripe}"/>\n  <path d="M31 38l7 -20h6l-7 20Z" fill="${a.accent}"/>\n  <path d="M40 38l7 -20h6l-7 20Z" fill="${a.gold}"/>\n  <text x="66" y="35" font-size="20" font-weight="bold">${r}</text>\n  ${l?`<text x="${o-18}" y="33" font-family="monospace" font-size="12" fill="${a.muted}" text-anchor="end">${i}</text>`:""}\n  <path d="M${o} 12H${e-12}v32H${o+6}l-6 -6Z" fill="${a.text}"/>\n  <text x="${o+(n-12)/2}" y="33" fill="${a.background}" font-family="monospace" font-weight="bold" font-size="13" text-anchor="middle">${d}</text>`}function $n(t,e,a){if(a!==void 0&&e===void 0)throw new RangeError("A dependency direction requires a target");return e===void 0?void 0:a===void 0?Vt(t,e):Nt(t,e,a)}function Rt(t,{theme:e="mission-control",target:a,glyphs:r,notes:n=!1,direction:o,layer:i="map",traceId:l},d,s,u=zt(t)){let p=$n(t,a,o),f=new Set(p?[...p.nodes,...p.edges].map(O=>O.id):[]),b=Pn(e,s),M=l===void 0?void 0:Ve(t,l),{width:h,height:c,centers:m,routes:L,halfWidth:w,bands:y,bundles:v,columnsLayout:Q}=u,B=be(L,m,w,h,c,d,O=>s?.collisions.add(O),y,s?.size);p&&L.sort((O,at)=>Number(f.has(O.edge.id))-Number(f.has(at.edge.id)));let k=pe(L);s&&(s.crossings=k);let C=Tn(d,s),{height:A,markup:Z}=pa(t,h,c,b,n,a,o),j=En(t,h,A,b,s),I=A-C+(j?66:0),R=G(t.title),et=G(t.id),F=Cn(t,a,o),{bodyWidth:W,bodyHeight:D,backgroundHeight:Y,style:tt,decoration:rt}=Qn(h,c,A,I,b,s,Q,j);return`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${D}" viewBox="0 ${C} ${h} ${I}" role="img" aria-label="${R}" data-diagram="${et}" font-family="Inter,Arial,sans-serif" fill="${b.text}">\n  <title>${R}</title>\n  <desc>${G(F||t.id)}</desc>\n  ${tt}\n  <rect width="${h}" height="${Y}" fill="${b.background}"/>\n  ${rt}\n  ${C?"":kn(t,h,b)}\n  ${(s?.profile==="minimal"?[]:y).map(({zone:O,x:at,y:it,width:$})=>`<g data-zone="${G(O)}">\n    <rect x="${at+16}" y="${it-116}" width="${$-32}" height="228" rx="5" fill="${b.header}" fill-opacity=".52" stroke="${b.muted}" stroke-dasharray="6 4"/>\n    <text x="${at+30}" y="${it-93}" font-family="monospace" font-size="12" font-weight="bold" fill="${b.muted}">${G(O)}</text>\n  </g>`).join("")}\n  <g text-anchor="middle">\n    ${L.map(O=>Vn(O,b,(M??f).has(O.edge.id),!d&&!M&&i==="metrics"&&At(O.edge))).join(`\n    `)}\n    ${v.map(O=>An(O,b,M??f,s?.size)).join("")}\n    ${t.nodes.map(O=>wn(O,m.get(O.id),b,(M??f).has(O.id),O.id===a,r&&Object.hasOwn(r,O.symbol)?da(r[O.symbol],e):void 0,s?Math.min(20,s.size):16)).join(`\n    `)}\n    ${B.map(O=>Sn(O,b,i,d,M,s?.size)).join("")}\n  </g>\n  ${Z}${j}\n</svg>`}function mt(t){return t.direction==="both"?"\\u2194":"\\u2192"}function Qa(t){let[e,a]=t[0],[r,n]=t[1],o=a===n?e>r?0:180:a>n?90:-90;return`<path d="M0 0L-11 -5.5V5.5Z" transform="translate(${e} ${a}) rotate(${o})"/>`}function Zn(t,e){let a="M"+t[0].join(" ");for(let r=1;r<t.length-1;r++){let[n,o]=t[r],[i,l]=t[r-1],[d,s]=t[r+1],u=Math.min(10,(Math.abs(n-i)+Math.abs(o-l))/2,(Math.abs(n-d)+Math.abs(o-s))/2);a+=he(t[r-1],t[r],e?.get(r-1)),a+=` L${n+Math.sign(i-n)*u} ${o+Math.sign(l-o)*u} Q${n} ${o} ${n+Math.sign(d-n)*u} ${o+Math.sign(s-o)*u}`}return a+=he(t.at(-2),t.at(-1),e?.get(t.length-2)),a+" L"+t.at(-1).join(" ")}function An(t,e,a,r=13){let{label:n,start:o,joint:i,ends:l,incoming:d,ids:s}=t,[u,p]=i,f=l.map(w=>w[1]).concat(p),M=s.some(w=>a.has(w))?e.accent:e.trace,h=Math.abs(u-o[0])-20,c=J(n,r*.82),m=c>h?`textLength="${Math.max(c*.8,h)}" lengthAdjust="spacingAndGlyphs"`:"",L=l.map((w,y)=>{let v=s[y];return`<path data-delivery="${G(v)}" d="M${u} ${p}V${w[1]}" stroke="${a.has(v)?e.accent:e.trace}" stroke-width="3" stroke-dasharray="7 5" visibility="${a.has(v)?"visible":"hidden"}"/>`});return`<g data-bundle="${G(n)}" fill="${M}">\n <path d="M${o.join(" ")}H${u}" stroke="${M}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>\n <path d="M${u} ${Math.min(...f)}V${Math.max(...f)}" stroke="${e.trace}" stroke-width="2.2" stroke-dasharray="7 5" fill="none"/>\n ${L.join("")}\n ${d?Qa([o,i]):""}\n <circle cx="${u}" cy="${p}" r="5" stroke="${e.background}" stroke-width="1.5"/>\n <text ${m} x="${(u+o[0])/2}" y="${p-15}" font-size="${r}" fill="${e.text}" font-weight="bold" stroke="${e.background}" stroke-width="4" paint-order="stroke">${G(n)}</text></g>`}function Ve(t,e){let a=new Set;for(let r of t.edges)r.span?.traceId===e&&(a.add(r.id),a.add(r.from),a.add(r.to));if(!a.size)throw new RangeError("Unknown trace in this view");return a}function At(t){let e=t.metric;return e?.warningAbove!==void 0&&e.values.at(-1)>e.warningAbove}function ve(t,e,a){if(a!==void 0)return t.span?.traceId===a?t.span.durationMs+" ms":"";if(e==="notes")return t.annotation??"";if(e!=="metrics")return"";let r=ue(t);return r?(At(t)?"! ":"")+r:t.span?t.span.durationMs+" ms":""}function Sn({edge:t,x:e,y:a,text:r,id:n,noteWidth:o,marker:i},l,d,s,u,p=12){let f=ve(t,d,u?u.has(n)?t.span?.traceId:"":void 0);if(!s&&!r&&!f)return"";let b=s?\' data-edge-label="\'+G(n)+\'"\':"",M=zn(l,t,d,u),h=He(!!s,p,!!r),c=e+Number(i)*p*.64,m=f?`<tspan x="${c}" ${o?\'textLength="\'+o+\'" lengthAdjust="spacingAndGlyphs"\':""} dy="${h}" fill="${M}" font-family="DM Mono,monospace" font-weight="400" font-size="${p}">${G(f)}</tspan>`:"";return`${In(i,d,s,t,c,a+h,p,l,o)}<text${b} x="${e}" y="${a}" font-size="${Math.max(13,p)}" font-weight="bold" fill="${l.text}" stroke="${l.background}" stroke-width="5" paint-order="stroke">${G(r)}${s?.has(n)?"":m}</text>`}function Cn(t,e,a){return[...e===void 0?[]:["Highlighted "+e+(a?" \\xB7 "+a:"")],...t.nodes.map(r=>`${r.id}: ${r.label}${r.description?" \\u2014 "+r.description:""}`),...t.edges.map(r=>`${r.from} ${mt(r)} ${r.to}${r.label?" ("+r.label+")":""}${r.bundle?" \\xB7 "+r.bundle:""}${r.kind?" \\xB7 "+r.kind:""}${r.waypoint?" \\xB7 "+jt[r.waypoint]:""}`)].join(". ")}function En(t,e,a,r,n){return n&&n.profile!=="minimal"&&t.edges.length?la(t,e,a,r):""}function Qn(t,e,a,r,n,o,i,l){return{bodyWidth:o?.width??t,bodyHeight:Math.round(r*(o?.scale??1)),backgroundHeight:a+(l?66:0),style:o&&Ot?`<style>${Ot}</style>`:"",decoration:o?.profile==="minimal"?"":vn(t,e,n)+ia(i,n,e)}}function Tn(t,e){return t||e?.profile==="minimal"?56:0}function zn(t,e,a,r){return!r&&a==="metrics"&&At(e)?t.warning:t.muted}function Pn(t,e){return e?.profile==="minimal"?{...ct.manual,background:"#ffffff",header:"#ffffff"}:e?.profile==="monochrome"?oa(ct.manual):xn(t)}function In(t,e,a,r,n,o,i,l,d){return!t||!a&&e!=="notes"?"":sa(r,n,o,a?16:i,l,d)}function Ta(t,e){let a=[];for(let{edge:r,step:n}of t)r.waypoint&&!n&&a.push({code:"WAYPOINT_COLLISION",edges:[r.id]});for(let r of e.values())a.push({code:"EDGE_CROSSING",edges:r});return a}function za(t,e={},a){let r=na(kt(t),e.profile==="minimal"),n=zt(r),o=ra(n.width,e),i=Rt(r,{theme:"manual",layer:"notes",...a&&{glyphs:a}},void 0,o,n),l=r.edges.some(f=>f.label||f.bundle||f.annotation),d=f=>Math.floor(100*f*o.scale)/100,s=Ta(n.routes,o.crossings.conflicts);for(let f of o.collisions)s.push({code:"LABEL_COLLISION",edges:[f]});let u=l?d(o.size):null,p={diagram:r.id,profile:o.profile,width:o.width,optimized:o.optimize,labelPx:u,originalLabelPx:l?d(15):null,minimumPx:14,lineJumps:o.crossings.bridged,issues:s,passed:(!l||o.size*o.scale>=14)&&s.length===0};return{svg:i,review:p}}function Pa(t,e,a,r){let n=t.createElement("a"),o=URL.createObjectURL(new Blob([a],{type:r}));n.download=e,n.href=o,n.click(),setTimeout(()=>URL.revokeObjectURL(o),1e3)}function jn(t){let e=Array.from(t.querySelectorAll("text,[data-waypoint]"),r=>r.getBoundingClientRect()).sort((r,n)=>r.left-n.left),a=0;for(let[r,n]of e.entries())for(let o=r+1;o<e.length;o++){let i=e[o];if(i.left>=n.right)break;n.top<i.bottom&&n.bottom>i.top&&a++}return a}function ke(t,e,a,r=!0){let n=t.createElement("div"),o=t.createElement("span");o.textContent=r?"\\u2713":"!",o.dataset.pass=String(r);let i=t.createElement("b");return i.textContent=a,n.append(o,e,i),n}function On(t,e,a){let r=t.ownerDocument,n=e.labelPx===null||e.labelPx>=e.minimumPx,o=e.labelPx===null?"None":e.labelPx.toFixed(1)+" px";t.replaceChildren(ke(r,"Link labels",o,n),ke(r,"Text overlaps",String(a),!a),ke(r,"Layout warnings",String(e.issues.length),!e.issues.length));let i=r.createElement("section");i.dataset.pass=String(e.passed&&!a),i.setAttribute("role","status");let l=r.createElement("strong");l.textContent=e.passed&&!a?"Ready to export":"Review needed";let d=r.createElement("p");d.textContent=Nn(e,a),i.append(l,d),t.append(i)}function Nn(t,e){if(t.issues.length){let a=t.issues[0];return(a.code==="WAYPOINT_COLLISION"?"No room for the inline step":a.code==="EDGE_CROSSING"?"No room for a line jump":"Crowded label")+" on "+a.edges.join(" and ")+". Move a component or change the route."}return e?"Check the routes and labels. Try a wider output or move the affected components.":t.labelPx===null?"This view has no connection labels.":t.labelPx<t.minimumPx?t.optimized?"Use a wider output to reach 14 px.":"Optimize labels or increase the target width.":t.originalLabelPx!==null&&t.labelPx>t.originalLabelPx?"Increased link labels from "+t.originalLabelPx.toFixed(1)+" to "+t.labelPx.toFixed(1)+" px. Component positions are unchanged.":"Link labels meet the 14 px target at this width."}var Rn=`<section data-proof>\n <div data-proof-title><span></span><output></output></div><div data-paper></div><span>SVG preview</span>\n </section>\n <div data-settings>\n <div><h2>Export diagram</h2><button type="button" aria-label="Close preview" data-close-review>\\xD7</button></div>\n <label>Profile<select data-profile><option value="manual">Manual</option><option value="minimal">Minimal</option><option value="monochrome">Monochrome</option></select></label>\n <label>Target width<select data-width><option value="960">960 px</option><option value="1120" selected>1120 px</option><option value="1440">1440 px</option><option value="1920">1920 px</option></select></label>\n <h3>Layout review</h3><div data-checks></div>\n <button type="button" data-optimize></button><button type="button" data-report>Save review JSON</button>\n <p>Exports this diagram without metric samples, span IDs or logs. Review your own labels and descriptions before sharing.</p>\n <button type="button" data-save-print>Save SVG</button></div>`;function Ia(t,e,a){let r=t.ownerDocument,n=r.createElement("dialog");n.dataset.printReview="",n.setAttribute("aria-label","Export diagram"),n.innerHTML=Rn;let o=b=>n.querySelector(b),i=o("[data-profile]"),l=o("[data-width]"),d=o("[data-optimize]"),s=o("[data-paper]"),u=!0,p=0;function f(){let b=e().diagram,{svg:M,review:h}=za(b,{profile:i.value,width:Number(l.value),optimize:u},a),c=b.id.replace(/[^a-zA-Z0-9_-]+/g,"-")||"diagram";s.innerHTML=M;let m=s.querySelector("svg");o("output").textContent=l.value+" \\xD7 "+m.getAttribute("height")+" px",o("[data-proof-title] span").textContent=c+".svg",d.textContent=u?"Reset label sizes":"Optimize labels",d.disabled=h.originalLabelPx===null||h.originalLabelPx>=h.minimumPx,o("[data-save-print]").onclick=()=>Pa(r,c+".svg",M,"image/svg+xml");let L=++p;function w(){if(!n.open||p!==L)return;let y=jn(m);On(o("[data-checks]"),h,y);let v={...h,textOverlaps:y,passed:h.passed&&!y};o("[data-report]").onclick=()=>Pa(r,c+".review.json",JSON.stringify(v,null,2),"application/json")}w(),r.fonts.ready.then(w)}return n.onchange=f,d.onclick=()=>{u=!u,f()},o("[data-close-review]").onclick=()=>n.close(),t.onclick=()=>{t.closest("[data-relay-workspace]").append(n),n.showModal(),f()},n.onclose=()=>{n.remove(),t.focus({preventScroll:!0})},()=>{n.remove(),t.onclick=null}}var ee="http://www.w3.org/2000/svg";function Bt(t){let e=["map"];return t.edges.some(a=>a.annotation)&&e.push("notes"),t.edges.some(a=>a.metric||a.span)&&e.push("metrics"),e}function ja(t,e,a,r,n){let o=t.createElement("div");o.dataset.layers="",o.setAttribute("role","group"),o.setAttribute("aria-label","Connection layers");let i=t.createElement("div");i.dataset.summary="";let l=t.createElement("span");l.setAttribute("aria-live","polite");let d=t.createElement("button");d.type="button",d.textContent="Explore inside";let s=t.createElement("button");s.type="button",s.textContent="Inspect",s.onclick=a;let u=t.createElement("button");u.type="button",u.textContent="\\xD7",u.setAttribute("aria-label","Clear selection"),u.onclick=()=>{let c=e();c.controls.get(c.selected)?.focus({preventScroll:!0}),c.select(null)},i.append(l,d,s,u);let p=t.createElement("div");p.dataset.legend="";let f=t.createElement("span");f.dataset.layerInfo="";let b;function M(c){o.replaceChildren();let m=Bt(c.diagram);m.includes(c.layer)||(c.layer="map"),o.hidden=m.length===1;for(let y of m){let v=t.createElement("button");v.type="button",v.dataset.layer=y,v.textContent=y[0].toUpperCase()+y.slice(1),v.onclick=()=>{c.layer=y,c.traceId=void 0,n()},o.append(v)}let L=_t(c.diagram),w=L.some(({kind:y})=>y!=="call"&&y!=="both"&&y!=="event");c.root.toggleAttribute("data-layered",!o.hidden||w),p.innerHTML=L.map(({kind:y,label:v})=>`<span><svg aria-hidden="true" width="46" height="14" viewBox="0 -8 56 16">${Jt(y,"var(--relay-trace)","var(--relay-background)")}</svg>${v}</span>`).join(""),f.hidden=o.hidden,p.hidden=o.hidden&&!w,c.stage.append(o,i,p,f)}function h(c){for(let L of o.querySelectorAll("button"))L.setAttribute("aria-pressed",String(L.dataset.layer===c.layer));o.hidden||(f.textContent=c.traceId?"Trace \\xB7 "+c.traceId:c.layer==="metrics"?"Connection metrics":"",f.toggleAttribute("data-tracing",!!c.traceId),c.root.dataset.layer=c.layer,Bn(c));let m=c.root.querySelector("[data-show-trace]");m&&(m.textContent=c.traceId?"Hide trace":"Show trace",m.setAttribute("aria-pressed",String(!!c.traceId)),m.onclick=()=>{let L=c.diagram.edges.find(w=>w.id===c.selected);c.traceId=c.traceId?void 0:L?.span?.traceId,c.layer="metrics",n()})}return c=>{let m=e();b!==m&&(M(m),b=m);let L=m.selected,w=m.diagram.nodes.find(Q=>Q.id===L),y=m.diagram.edges.find(Q=>Q.id===L);i.hidden=c||!L,d.hidden=!w?.detail,d.onclick=()=>{w&&r(w.id)};let v=w?.label??(y?Dn(m.diagram,y):"");l.textContent!==v&&(l.textContent=v,l.title=v),h(m)}}function Dn(t,e){let a=r=>t.nodes.find(n=>n.id===r).label;return[a(e.from)+" "+mt(e)+" "+a(e.to),e.label??e.bundle,e.annotation].filter(Boolean).join(" \\xB7 ")}function Bn(t){let{diagram:e,layer:a,traceId:r,controls:n}=t,o=r?Ve(e,r):void 0;for(let[i,l]of n)l.toggleAttribute("data-outside-trace",!!o&&!o.has(i)),l.toggleAttribute("data-in-trace",!!o?.has(i));for(let i of e.edges){let l=n.get(i.id),d=!o&&a==="metrics"&&At(i);l.toggleAttribute("data-over-limit",d);let s=t.labelGroups.get(i.id);!s||t.live.has(i.id)||(s.toggleAttribute("data-hot",d),s.toggleAttribute("data-outside-trace",!!o&&!o.has(i.id)),qn(i)&&Un(s,ve(i,a,r),d,a==="notes"&&!!i.marker))}Wn(t,o),Fn(t,a==="notes")}function Fn(t,e){for(let a of t.svg.querySelectorAll("[data-note-marker]"))a.style.display=e&&!t.live.has(a.dataset.noteMarker)?"":"none"}function Wn(t,e){for(let a of t.svg.querySelectorAll("[data-bundle]")){let r=!1;for(let n of a.querySelectorAll("[data-delivery]")){let o=e?e.has(n.dataset.delivery):t.selected===n.dataset.delivery;n.setAttribute("visibility",o?"visible":"hidden"),r||=o}a.toggleAttribute("data-in-trace",r),a.toggleAttribute("data-outside-trace",!!e&&!r)}}function qn(t){return t.annotation||t.metric||t.span}function Un(t,e,a,r){let n=t.querySelector("text"),o=n.querySelector("tspan");o||(o=n.ownerDocument.createElementNS(ee,"tspan"),o.setAttribute("dy",n.textContent?"26":"0"),o.setAttribute("font-family","DM Mono,monospace"),o.setAttribute("font-size","12"),n.append(o)),o.setAttribute("x",String(Number(n.getAttribute("x"))+(r?8:0))),o.textContent=e,o.setAttribute("fill",a?"var(--relay-warning)":"var(--relay-muted)"),t.style.display=n.textContent?"":"none"}function Dt(t,e){let a=t.createElement("h3");return a.textContent=e,a}function Gn(t,e){let a=t.createElement("div"),r=e.metric;if(!r)return a.append(Dt(t,"Metric"),"No samples recorded."),a;let{label:n,values:o,unit:i,warningAbove:l,window:d}=r,s=t.createElement("strong");s.textContent=o.at(-1)+" "+i;let u=At(e);if(a.toggleAttribute("data-warning",u),a.append(Dt(t,[n,d].filter(Boolean).join(" \\xB7 ")),s),l!==void 0){let p=t.createElement("span");p.textContent=(u?"Above limit":"Limit")+" \\xB7 "+l+" "+i,a.append(p)}if(o.length>1){a.append(Kn(t,r));let p=t.createElement("div");p.dataset.axis="";for(let f of["Oldest","Latest"]){let b=t.createElement("small");b.textContent=f,p.append(b)}a.append(p)}return a}function Yn(t,e,a){let r=t.createElement("div");if(!e.span)return r.append(Dt(t,"Span durations"),"No span recorded."),r;let n=e.span.traceId,o=a.edges.filter(d=>d.span?.traceId===n),i=o.reduce((d,s)=>Math.max(d,s.span.durationMs),1),l=new Map(a.nodes.map(d=>[d.id,d.label]));r.append(Dt(t,"Span durations \\xB7 "+n));for(let d of o){let s=t.createElement("div");s.dataset.duration="",s.toggleAttribute("data-current",d.id===e.id);let u=d.span.durationMs,p=t.createElement("code");p.textContent=u+" ms";let f=t.createElement("div");f.style.setProperty("--duration",100*(u/i)+"%"),s.append(d.label??l.get(d.to)??d.id,p,f),r.append(s)}return r}function Oa(t,e,a){let r=t.createElement("section");r.dataset.evidence="";let n=t.createElement("div"),o=t.createElement("p");o.textContent=e.span?.log??"No log recorded for this connection.";let i=t.createElement("code");return i.textContent=e.id,n.append(Dt(t,"Related log"),o,i),r.append(Gn(t,e),Yn(t,e,a),n),r}function Kn(t,{values:e,unit:a,warningAbove:r}){let n=t.createElementNS(ee,"svg");n.setAttribute("preserveAspectRatio","none"),n.setAttribute("viewBox","0 0 260 76"),n.setAttribute("role","img"),n.setAttribute("aria-label","Samples in "+a+", oldest first: "+e.join(", "));let o=Math.max(0,...e,r??0),i=Math.min(0,...e,r??0),l=u=>70-64*(u-i)/(o-i||1);if(r!==void 0){let u=t.createElementNS(ee,"path");u.setAttribute("d","M2 "+l(r)+"H258"),u.setAttribute("stroke","var(--relay-muted)"),u.setAttribute("stroke-dasharray","4 4"),n.append(u)}let d=t.createElementNS(ee,"polyline");d.setAttribute("points",e.map((u,p)=>[2+256*p/(e.length-1),l(u)].join(",")).join(" ")),d.setAttribute("stroke","currentColor"),d.setAttribute("fill","none"),d.setAttribute("stroke-width","2");let s=d.cloneNode();return s.setAttribute("points","2,70 "+d.getAttribute("points")+" 258,70"),s.setAttribute("fill","currentColor"),s.setAttribute("stroke","none"),s.setAttribute("opacity",".12"),n.append(s,d),n}function Na(t,e){let a={"--relay-focus":e.accent,"--relay-warning":e.warning,"--relay-muted":e.muted,"--relay-text":e.text,"--relay-grid":e.grid,"--relay-trace":e.trace,"--relay-board":e.board,"--relay-header":e.header,"--relay-background":e.background,"--relay-shade":e.shade};for(let[r,n]of Object.entries(a))t.style.setProperty(r,n)}var $e="var(--relay-map-height,min(65vh,720px))",Ra=`\n  [data-relay] [data-layers],[data-relay] [data-summary]{position:absolute;display:flex;align-items:center;gap:3px;padding:3px;border:1px solid var(--relay-grid);border-radius:6px;z-index:1;background:var(--relay-board);color:var(--relay-text);font:14px Arial,sans-serif}\n  [data-relay] [data-layers]{top:12px;right:14px}\n  [data-relay] [data-summary]{bottom:12px;left:50%;transform:translateX(-50%);max-width:max(280px,calc(100% - 420px));box-shadow:0 3px 12px #0001}\n  [data-relay] [data-summary] span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0 10px}\n  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button{color:var(--relay-trace);font:600 13px Arial,sans-serif;padding:0 13px;height:32px;background:transparent;white-space:nowrap;border:0;border-radius:4px;cursor:pointer}\n  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button:hover{background:var(--relay-grid)}\n  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button:is([aria-pressed=true],[data-show-trace]){background:var(--relay-text);color:var(--relay-background)}\n  [data-relay] :is([data-layers],[data-summary])[hidden]{display:none}\n  [data-relay] [data-evidence] strong{font:700 23px monospace;color:var(--relay-trace)}\n  [data-relay] [data-evidence] span{display:block;color:var(--relay-muted);font:13px monospace;margin:5px 0}\n  [data-relay] [data-evidence] svg{width:100%;margin:8px 0;color:var(--relay-trace);background:var(--relay-board)}\n  [data-relay] [data-evidence][data-warning] :is(strong,svg,span){color:var(--relay-warning)}\n  [data-relay] [data-evidence] p:not(:empty){border-left:2px solid var(--relay-focus);padding-left:12px}\n  [data-relay] [data-evidence] p:empty{display:none}\n  [data-relay] [data-outside-trace]{opacity:.35}\n  [data-relay][data-compact] [data-edge][data-in-trace]{fill:var(--relay-focus)}\n  [data-relay][data-compact] [data-edge][data-in-trace] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}\n  [data-relay] [data-summary] button{flex:none;white-space:nowrap}\n  [data-relay] [data-summary] button:last-child{font-size:20px;padding:0 10px}\n  [data-relay] [data-summary] button[hidden]{display:none}\n  [data-relay] [data-summary] button:nth-last-child(2){background:var(--relay-text);color:var(--relay-background)}\n  [data-relay] [data-in-trace][data-bundle] > path:first-child,[data-relay] [data-delivery][visibility=visible]{stroke-width:3.5;stroke:var(--relay-focus)}\n  [data-relay] [data-in-trace][data-bundle] > path:nth-child(2){opacity:.35}\n  [data-relay][data-compact] [data-edge][data-over-limit] > path:nth-of-type(2){stroke:var(--relay-warning);stroke-width:3}\n  [data-relay][data-compact] [data-edge][data-over-limit]{fill:var(--relay-warning)}\n  @container relay (max-width:900px){\n   [data-relay] [data-summary]{max-width:calc(100% - 20px);bottom:62px}\n   [data-relay] [data-layers]{top:6px;right:6px}\n  }\n\n  [data-relay][data-compact]{display:grid;grid-template-columns:minmax(0,1fr);min-width:0}\n  [data-relay][data-compact] [data-stage]{position:relative;min-width:0}\n  [data-relay][data-compact] [data-viewport]{display:flex;position:relative;overflow:auto;height:${$e};min-height:220px;overscroll-behavior:contain;cursor:grab;scrollbar-width:thin;box-sizing:border-box}\n  [data-relay][data-compact] [data-viewport] > svg{flex:none;margin:auto}\n  [data-relay][data-compact] [data-viewport]:focus-visible{outline-offset:-3px}\n  @container relay (min-width:900px){\n    [data-relay][data-compact]{grid-template-columns:minmax(0,1fr) clamp(248px,24%,320px)}\n    [data-relay][data-compact] [data-inspector]{border-left:1px solid var(--relay-grid);border-top:0;height:${$e};min-height:220px;overflow:auto}\n    [data-relay][data-compact]:has(> [data-inspector][hidden]){grid-template-columns:minmax(0,1fr)}\n  }\n  [data-inspector][hidden]{display:none}\n  [data-inspector]{box-sizing:border-box;background:var(--relay-header);color:var(--relay-text);border-top:1px solid var(--relay-grid);padding:12px 16px 18px;overflow-wrap:anywhere;font:14px/1.45 Arial,sans-serif;min-width:0}\n  [data-inspector] [data-head]{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px}\n  [data-inspector] [data-kind]{font:700 11px/1 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted);padding:5px 7px;border:1px solid var(--relay-grid)}\n  [data-inspector] [data-kind=node]{color:var(--relay-trace);border-color:currentColor}\n  [data-inspector] [data-kind=edge]{color:var(--relay-focus);border-color:currentColor;border-style:dashed}\n  [data-inspector] [data-head] button{min-width:36px;min-height:36px;border:1px solid transparent;border-radius:3px;background:none;color:var(--relay-muted);font:22px/1 Arial,sans-serif;cursor:pointer}\n  [data-inspector] [data-head] button:hover{color:var(--relay-text);border-color:var(--relay-grid)}\n  [data-inspector] [data-name]{display:block;font:700 18px/1.3 Arial,sans-serif;margin:8px 0 2px}\n  [data-inspector] [data-id]{font:12px monospace;color:var(--relay-muted)}\n  [data-inspector] dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0 0;font-size:13px}\n  [data-inspector] dt{color:var(--relay-muted)}\n  [data-inspector] dd{margin:0}\n  [data-inspector] [data-description]{margin:10px 0 0;line-height:1.5}\n  [data-inspector] [data-readings]{margin:10px 0 0}\n  [data-inspector] [data-readings]:empty{display:none}\n  [data-inspector] [data-actions]{display:grid;gap:4px;margin:12px 0 0}\n  [data-inspector] [data-open]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 10px;box-sizing:border-box;width:100%;min-height:44px;padding:7px 10px 7px 12px;text-align:left;border:1px solid var(--relay-trace);border-radius:4px;background:var(--relay-trace);color:var(--relay-board);font:700 13px/1.3 Arial,sans-serif;overflow-wrap:anywhere;cursor:pointer}\n  [data-inspector] [data-open]:hover{box-shadow:0 0 0 2px var(--relay-focus)}\n  [data-inspector] [data-action-label]{font:700 11px/1.3 monospace;letter-spacing:.08em;text-transform:uppercase}\n  [data-inspector] [data-destination]{grid-column:1;font:700 15px/1.3 Arial,sans-serif}\n  [data-inspector] [data-glyph]{display:flex;grid-column:2;grid-row:1 / span 2}\n  [data-inspector] [data-glyph] circle{fill:var(--relay-board)}\n  [data-inspector] [data-glyph] path{fill:none;stroke:var(--relay-trace);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}\n  [data-inspector] [data-hint]{font-size:12px;color:var(--relay-muted)}\n  [data-inspector] section{margin-top:16px}\n  [data-inspector] h3{margin:0 0 6px;font:700 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}\n  [data-inspector] ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}\n  [data-inspector] [data-hints]{gap:8px;color:var(--relay-muted);font-size:13px;margin-top:10px}\n  [data-inspector] [data-connection]{display:grid;gap:1px;box-sizing:border-box;width:100%;min-height:40px;padding:6px 9px;text-align:left;border:1px solid var(--relay-grid);border-left:3px solid var(--relay-trace);border-radius:3px;background:var(--relay-board);color:var(--relay-text);font:inherit;cursor:pointer}\n  [data-inspector] [data-connection]:hover{border-color:var(--relay-trace)}\n  [data-inspector] [data-primary]{font-weight:700}\n  [data-inspector] [data-secondary]{font:12px/1.4 monospace;color:var(--relay-muted)}\n  [data-inspector] [data-empty]{margin:0;color:var(--relay-muted);font-size:13px}\n  [data-inspector] button:focus-visible{outline:3px solid var(--relay-focus);outline-offset:2px}\n  [data-relay][data-compact] [data-node]{--relay-name-scale:min(var(--relay-label-boost,1),var(--relay-label-room,1));--relay-id-scale:calc(1 + (var(--relay-name-scale) - 1) * .6)}\n  [data-relay][data-compact] [data-node] > text:nth-of-type(1){font-size:calc(16px * var(--relay-name-scale));transform:translateY(calc(12px * (var(--relay-name-scale) - 1)));stroke:var(--relay-background);stroke-width:.2em;stroke-linejoin:round;paint-order:stroke}\n  [data-relay][data-compact] [data-node] > text:nth-of-type(2){font-size:calc(12px * var(--relay-id-scale));transform:translateY(calc(16px * (var(--relay-name-scale) - 1) + 9px * (var(--relay-id-scale) - 1)))}\n  [data-relay][data-compact] [data-edge] > path:nth-of-type(2){stroke-width:calc(1.75px * var(--relay-line-boost,1))}\n  [data-relay][data-compact] [data-edge] > path:nth-of-type(3){stroke:var(--relay-trace);stroke-width:calc(2.5px * (var(--relay-line-boost,1) - 1));stroke-linejoin:round}\n  [data-relay][data-compact] [data-edge]:is([data-connected]:not([data-faded]),[data-dependency]) > path:nth-of-type(3){stroke:var(--relay-focus)}\n  [data-relay][data-compact][data-detail-level=far] [data-edge]:is([data-connected]:not([data-faded]),[data-dependency],[data-related],[aria-pressed=true],[data-preview],:hover,:focus-visible) > path:nth-of-type(2){stroke-width:calc(1.5px + 1.75px * var(--relay-line-boost,1))}\n  [data-relay][data-compact] [data-edge][data-flow=message] > path:nth-of-type(2){stroke-dasharray:calc(7px * var(--relay-line-boost,1)) calc(5px * var(--relay-line-boost,1))}\n  [data-relay][data-compact][data-detail-level=far] [data-node]:not([data-state],[aria-pressed=true],[data-related],:focus-visible) > text:nth-of-type(2){opacity:0}\n  [data-relay][data-compact][data-detail-level=far] [data-edge-label]:not([data-related],[data-faded],:hover,:has(tspan)){opacity:.55}\n  [data-relay][data-compact][data-hovering] :is([data-node],[data-edge],[data-edge-label]):not([data-related]){opacity:.4}\n  [data-relay][data-compact] [data-node][data-related] > [data-corners]{opacity:.9;stroke:var(--relay-focus);stroke-width:1.75}\n  [data-relay][data-compact] [data-edge][data-related] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:3}\n  [data-relay][data-compact] [data-node]:is([data-preview],:focus-visible) > [data-corners]{opacity:1;stroke:var(--relay-focus);stroke-width:3}\n  [data-relay][data-compact] [data-edge]:is([data-preview],:focus-visible) > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}\n  [data-relay][data-compact] [role=button]:focus:not(:focus-visible){outline:none}\n  [data-relay][data-compact] [role=button]:focus-visible{outline:3px solid var(--relay-focus);outline-offset:4px}\n  [data-relay][data-compact] [data-open]{cursor:zoom-in}\n  [data-relay][data-compact] [data-badge]{transform-box:fill-box;transform-origin:0 50%;transform:translateY(calc(-6px * (var(--relay-badge-boost,1) - 1))) scale(var(--relay-badge-boost,1))}\n  [data-relay][data-compact] [data-viewport] > svg{overflow:visible}\n  [data-relay][data-compact] [role=button]:is(:hover,:focus-visible,[aria-pressed=true]) [data-disc]{fill:var(--relay-trace);stroke:var(--relay-background);stroke-width:2}\n  [data-relay][data-compact] [role=button]:is(:hover,:focus-visible,[aria-pressed=true]) [data-arrow]{stroke:var(--relay-board)}\n  [data-relay] [data-faded]{opacity:.25}\n  [data-relay] [data-faded]:is(:focus,:hover){opacity:1}\n  @media (prefers-reduced-motion:no-preference){\n    [data-relay][data-compact] :is([data-node],[data-edge],[data-edge-label]){transition:opacity .15s}\n  }\n`,Da=`\n  [data-relay-workspace]{container:relay/inline-size;background:var(--relay-background);color:var(--relay-text);font:14px/1.45 Arial,sans-serif}\n  [data-relay-workspace] [data-header]{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px clamp(8px,1.4vw,24px);background:var(--relay-header);border-bottom:1px solid var(--relay-grid);position:relative;z-index:3}\n  [data-relay-workspace] [data-relay-path]{display:flex;align-items:center;gap:4px;flex:1 1 16em;min-width:0;white-space:nowrap}\n  [data-relay-workspace] [data-relay-path] > i{margin-right:6px}\n  [data-relay-workspace] [data-crumb]{flex:0 1 auto;min-width:3ch;max-width:14em;min-height:32px;overflow:hidden;text-overflow:ellipsis;padding:4px;border:0;border-radius:3px;background:none;color:var(--relay-trace);font:600 13px Arial,sans-serif;cursor:pointer}\n  [data-relay-workspace] [data-crumb]:hover{text-decoration:underline;text-underline-offset:3px}\n  [data-relay-workspace] [data-separator]{color:var(--relay-muted);flex:none}\n  [data-relay-workspace] [aria-current=page]{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font:700 18px Arial,sans-serif}\n  [data-relay-workspace] [data-toolbar]{display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:0 1 auto;min-width:0;max-width:100%}\n  [data-relay-workspace] [data-toolbar] :is(button,input){box-sizing:border-box;min-height:34px;max-width:100%;border:1px solid transparent;border-radius:4px;background:none;color:inherit;padding:5px 8px;font:600 13px Arial,sans-serif}\n  [data-relay-workspace] [data-toolbar] button{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap}\n  [data-relay-workspace] [data-toolbar] button[hidden]{display:none}\n  [data-relay-workspace] [data-toolbar] button:enabled:hover{background:var(--relay-board)}\n  [data-relay-workspace] [data-toolbar] button:is([aria-expanded=true],[aria-pressed=true]){background:var(--relay-board);color:var(--relay-trace)}\n  [data-relay-workspace] [data-toolbar] button svg{flex:none}\n  [data-relay-workspace] [data-crumb]:focus-visible{outline-offset:0}\n  [data-relay-workspace] [data-header] [data-theme]{color:var(--relay-muted)}\n  [data-relay-workspace] [data-header] [data-theme]:hover{color:var(--relay-text)}\n  [data-relay-workspace] [data-header] [data-help]{min-width:30px;padding-inline:4px;color:var(--relay-muted);font-size:15px}\n  [data-relay-workspace] :disabled{opacity:.55;cursor:default}\n  [data-relay-workspace] :focus-visible{outline:3px solid var(--relay-focus);outline-offset:2px}\n  [data-relay-workspace] [data-search]{display:flex;flex:0 1 240px;min-width:120px}\n  [data-relay-workspace] [data-field]{position:relative;display:flex;flex:1 1 auto;min-width:0}\n  [data-relay-workspace] [data-header] [data-search] input{border-color:var(--relay-shade);background:var(--relay-board)}\n  [data-relay-workspace] [data-search] input{width:100%;min-width:0;padding-left:32px;font-weight:400}\n  [data-relay-workspace] [data-search] input::placeholder{color:inherit;opacity:.75}\n  [data-relay-workspace] [data-field]::before,[data-relay-workspace] [data-field]::after{position:absolute;content:"";pointer-events:none}\n  [data-relay-workspace] [data-field]::before{top:9px;left:11px;width:9px;height:9px;border:2px solid currentColor;border-radius:50%}\n  [data-relay-workspace] [data-field]::after{top:22px;left:21px;width:7px;height:2px;background:currentColor;transform:rotate(45deg)}\n  [data-relay-workspace] [role=listbox]{position:absolute;top:calc(100% + 4px);right:8px;width:min(460px,calc(100% - 16px));max-height:min(60dvh,440px);overflow:auto;box-sizing:border-box;padding:4px 0;background:var(--relay-board);border:1px solid var(--relay-shade);border-radius:4px;box-shadow:0 12px 30px #0006;z-index:10}\n  [data-relay-workspace] [role=listbox]:is([hidden],:empty){display:none}\n  [data-relay-workspace] [data-toolbar]:has([role=listbox]:not([hidden],:empty)) > [role=status]{position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n  [data-relay-workspace] [data-group-label]{padding:8px 10px 4px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}\n  [data-relay-workspace] [role=option]{display:grid;gap:1px;padding:6px 10px;cursor:pointer;overflow-wrap:anywhere}\n  [data-relay-workspace] [role=option]:hover{background:var(--relay-header)}\n  [data-relay-workspace] [role=option][aria-selected=true]{background:var(--relay-header);box-shadow:inset 3px 0 var(--relay-focus)}\n  [data-relay-workspace] [data-option-title]{font-weight:700}\n  [data-relay-workspace] [data-option-context]{font:12px/1.4 monospace;color:var(--relay-muted)}\n  [data-relay-workspace] [data-option-note]{font-size:12px;color:var(--relay-muted)}\n  [data-relay-workspace] [data-map-controls]{position:absolute;left:12px;bottom:12px;z-index:1;display:flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--relay-grid);border-radius:6px;background:var(--relay-board);box-shadow:0 4px 14px #0003;opacity:.96}\n  [data-relay-workspace] [data-map-controls] [data-zoom]{display:flex;align-items:center}\n  [data-relay-workspace] [data-map-controls] [data-zoom]::after{content:"";width:1px;height:20px;margin:0 2px;background:var(--relay-grid)}\n  [data-relay-workspace] [data-map-controls] button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:32px;padding:0;border:0;border-radius:4px;background:none;color:var(--relay-text);cursor:pointer}\n  [data-relay-workspace] [data-map-controls] button[hidden]{display:none}\n  [data-relay-workspace] [data-map-controls] button:enabled:hover{background:var(--relay-header);color:var(--relay-trace)}\n  [data-relay-workspace] [data-map-controls] button:focus-visible{outline-offset:0}\n  [data-relay-workspace] [data-zoom] output{min-width:5ch;text-align:center;font:12px monospace;color:var(--relay-muted)}\n  [data-relay-workspace] [data-direction]{display:grid;gap:4px;margin:14px 0 0;white-space:nowrap;font:700 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}\n  [data-relay-workspace] [data-direction][hidden]{display:none}\n  [data-relay-workspace] [data-direction] select{width:100%;min-width:0;min-height:32px;box-sizing:border-box;padding:4px 8px;border:1px solid var(--relay-shade);border-radius:4px;background:var(--relay-board);color:var(--relay-text);font:600 13px Arial,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer}\n  [data-relay-workspace] [data-menu]{position:relative}\n  [data-relay-workspace] [data-menu] > button[aria-expanded]::after{content:"";display:inline-block;width:5px;height:5px;margin:0 2px 3px 0;border-right:1.5px solid;border-bottom:1.5px solid;transform:rotate(45deg)}\n  [data-relay-workspace] [data-menu] > button[aria-expanded=true]::after{transform:rotate(225deg);margin-bottom:0}\n  [data-relay-workspace] [data-menu] > button[data-help]::after{display:none}\n  [data-relay-workspace] [data-popover]{position:absolute;right:0;top:calc(100% + 6px);display:grid;gap:14px;box-sizing:border-box;width:min(330px,92vw);max-height:min(70dvh,560px);overflow:auto;padding:12px 14px;background:var(--relay-board);border:1px solid var(--relay-shade);border-radius:4px;box-shadow:0 12px 30px #0006;z-index:10;white-space:normal}\n  [data-relay-workspace] [data-popover][hidden]{display:none}\n  [data-relay-workspace] [data-header] [data-popover] :is(button,input:not([type=checkbox])){border-color:var(--relay-shade);background:var(--relay-header)}\n  [data-relay-workspace] [data-header] [data-popover] button:enabled:hover{border-color:var(--relay-trace);color:var(--relay-trace)}\n  [data-relay-workspace] [data-popover] h3{margin:0 0 6px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}\n  [data-relay-workspace] [data-row]{display:flex;flex-wrap:wrap;align-items:center;gap:6px}\n  [data-relay-workspace] [data-row]:empty,[data-relay-workspace] section:has(> [data-row]:empty){display:none}\n  [data-relay-workspace] [data-notes]:not([hidden]){display:flex;align-items:center;gap:6px;min-height:36px;white-space:nowrap;cursor:pointer;font:13px Arial,sans-serif}\n  [data-relay-workspace] [data-header] [data-notes] input{width:16px;height:16px;min-height:0;margin:0;padding:0;accent-color:var(--relay-trace);cursor:pointer}\n  [data-relay-workspace] [data-address]{flex-basis:100%;font-weight:400}\n  [data-relay-workspace] [data-keys] dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:13px}\n  [data-relay-workspace] [data-keys] dt{white-space:nowrap}\n  [data-relay-workspace] [data-keys] dd{margin:0;color:var(--relay-muted)}\n  [data-relay-workspace] kbd{display:inline-block;min-width:1.4em;padding:1px 5px;border:1px solid var(--relay-shade);border-bottom-width:2px;border-radius:3px;font:12px monospace;text-align:center}\n  [data-relay-workspace] [data-toolbar] > [role=status]{position:absolute;top:calc(100% + 8px);left:12px;max-width:min(420px,calc(100% - 24px));box-sizing:border-box;padding:3px 8px;border:1px solid var(--relay-grid);border-radius:4px;background:var(--relay-board);opacity:.94;font:12px/1.4 monospace;color:var(--relay-muted);overflow-wrap:anywhere;pointer-events:none}\n  [data-relay-workspace] [data-toolbar] > [role=status]:empty{display:none}\n  [data-relay-workspace] [data-workspace-body]{display:grid;grid-template-columns:minmax(0,1fr)}\n  [data-relay-workspace] [data-workspace-body]:has(> [data-views]:not([hidden])){grid-template-columns:minmax(180px,240px) minmax(0,1fr)}\n  [data-relay-workspace] [data-views]{box-sizing:border-box;height:${$e};min-height:220px;overflow:auto;padding:10px 8px;background:var(--relay-header);border-right:1px solid var(--relay-grid)}\n  [data-relay-workspace] [data-views][hidden]{display:none}\n  [data-relay-workspace] [data-toolbar] :is([data-views-toggle],[data-inspector-toggle]){border-color:var(--relay-shade)}\n  [data-relay-workspace] [data-toolbar] :is([data-views-toggle],[data-inspector-toggle])[aria-expanded=true]{border-color:var(--relay-trace)}\n  [data-relay-workspace] :is([data-views-toggle],[data-inspector-toggle])[aria-expanded=true] [data-panel]{fill:currentColor}\n  [data-relay-workspace] [data-views-head]{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 6px}\n  [data-relay-workspace] [data-views] h2{margin:2px 6px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}\n  [data-relay-workspace] [data-views] ul{list-style:none;margin:0;padding:0}\n  [data-relay-workspace] [data-views] ul[hidden]{display:none}\n  [data-relay-workspace] [data-views] ul ul{margin-left:14px;padding-left:4px;border-left:1px solid var(--relay-grid)}\n  [data-relay-workspace] [data-views] button{box-sizing:border-box;min-height:36px;border:0;background:none;color:var(--relay-text);cursor:pointer}\n  [data-relay-workspace] [data-views] button:hover{background:var(--relay-board)}\n  [data-relay-workspace] [data-views] [data-close]{min-width:36px;border-radius:3px;color:var(--relay-muted);font:22px/1 Arial,sans-serif}\n  [data-relay-workspace] [data-views] [data-close]:hover{color:var(--relay-text)}\n  [data-relay-workspace] [data-tree-row]{display:grid;grid-template-columns:28px minmax(0,1fr);align-items:start}\n  [data-relay-workspace] [data-views] [data-fold]{display:grid;place-items:center;width:28px;padding:0;border-radius:3px;color:var(--relay-muted)}\n  [data-relay-workspace] [data-fold]::before{content:"";width:6px;height:6px;margin-left:-3px;border-right:2px solid;border-bottom:2px solid;transform:rotate(-45deg)}\n  [data-relay-workspace] [data-fold][aria-expanded=true]::before{margin:-4px 0 0;transform:rotate(45deg)}\n  [data-relay-workspace] [data-views] [data-fold]:hover{color:var(--relay-trace)}\n  [data-relay-workspace] [data-views] [data-entry]{grid-column:2;display:grid;width:100%;padding:5px 8px;text-align:left;border-left:3px solid transparent;border-radius:0 3px 3px 0;font:600 13px Arial,sans-serif;overflow-wrap:anywhere}\n  [data-relay-workspace] [data-views] [data-entry][aria-current=true]{border-left-color:var(--relay-focus);background:var(--relay-board);color:var(--relay-trace)}\n  [data-relay-workspace] [data-views] small{font:11px monospace;color:var(--relay-muted)}\n  [data-relay-workspace] [data-minimap]{position:absolute;right:12px;bottom:12px;padding:0;line-height:0;border:1px solid var(--relay-shade);border-radius:3px;background:var(--relay-board);opacity:.94;cursor:pointer;z-index:1}\n  [data-relay-workspace] [data-minimap][hidden]{display:none}\n  [data-relay-workspace] [data-minimap] canvas{display:block}\n  @container relay (max-width:720px){\n    [data-relay-workspace] [data-workspace-body]:has(> [data-views]:not([hidden])){grid-template-columns:minmax(0,1fr)}\n    [data-relay-workspace] [data-views]{height:auto;max-height:38vh;min-height:0;border-right:0;border-bottom:1px solid var(--relay-grid)}\n    [data-relay-workspace] [data-header]{gap:2px 8px;padding-block:3px}\n    [data-relay-workspace] [data-relay-path]{flex-basis:100%}\n    [data-relay-workspace] [data-toolbar]{flex:1 1 100%;gap:2px}\n    [data-relay-workspace] [data-search]{flex:1 1 auto;min-width:0}\n    [data-relay-workspace] [data-field]::before{top:8px}\n    [data-relay-workspace] [data-field]::after{top:21px}\n    [data-relay-workspace] [role=listbox]{left:8px;width:auto}\n    [data-relay-workspace] [data-toolbar] :is(button,input){min-height:32px;padding-block:3px}\n    [data-relay-workspace] [data-toolbar] button{padding-inline:6px}\n    [data-relay-workspace] [data-notes]:not([hidden]){min-height:32px}\n    [data-relay-workspace] [data-menu]{position:static}\n    [data-relay-workspace] [data-popover]{left:8px;right:8px;width:auto;top:calc(100% + 4px)}\n    [data-relay-workspace] [data-zoom] output{display:none}\n    [data-relay-workspace] [data-minimap] canvas{transform-origin:100% 100%;zoom:.7}\n  }\n  @container relay (max-width:520px){\n    [data-relay-workspace] :is([data-views-toggle],[data-inspector-toggle],[data-theme],[data-tools]) > [data-label]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n    [data-relay-workspace] [data-menu] > button[data-tools]::after{display:none}\n    [data-relay-workspace] [data-map-controls]{left:8px;bottom:8px}\n    [data-relay-workspace] [data-minimap]{right:8px;bottom:8px}\n    [data-relay-workspace] [data-minimap] canvas{zoom:.55}\n    [data-relay-workspace] [data-node]:not(:hover,:focus-visible,[aria-pressed=true]) [data-disc]{r:10px;stroke-opacity:.65}\n  }\n  @media (forced-colors:active){\n    [data-relay-workspace] :focus-visible{outline:3px solid CanvasText}\n    [data-relay-workspace] [role=option][aria-selected=true]{outline:2px solid Highlight}\n  }\n\n${Ot}\n  [data-relay-workspace] [data-header]{background:var(--relay-background);padding-inline:clamp(12px,2vw,36px);padding-block:14px}\n  [data-relay-workspace] [data-relay-path]::before{content:"RELAY";order:1;font:italic 700 21px Inter,Arial,sans-serif;letter-spacing:-1px;margin-right:15px;padding-right:20px;border-right:1px solid var(--relay-grid)}\n  [data-relay-workspace] [data-relay-path] > :not(i){order:2;font-family:Inter,Arial,sans-serif!important}\n  [data-relay-workspace] [data-toolbar] button{font-family:Inter,Arial,sans-serif}\n  [data-relay-workspace] [data-toolbar] [data-label]{font-size:14px}\n  [data-relay-workspace] [data-toolbar][data-layered] :is([data-map-tab],[data-investigate],[data-review-toggle]){height:40px;padding-inline:14px;color:var(--relay-muted)}\n  [data-relay-workspace] [data-toolbar][data-layered] :is([data-map-tab],[data-investigate])[aria-pressed=true]{color:var(--relay-text);background:transparent;border-radius:0;border-bottom:3px solid var(--relay-focus)}\n  [data-relay-workspace] [data-toolbar][data-layered] [aria-pressed=true] svg{color:var(--relay-focus)}\n  [data-relay-workspace] [data-toolbar][data-layered] [data-search]{max-width:145px}\n  [data-relay-workspace] [data-toolbar][data-layered] :is([data-inspector-toggle],[data-tools],[data-theme]) [data-label]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}\n  [data-relay-workspace] [data-toolbar][data-layered] [data-menu]>button[data-tools]::after{display:none}\n  [data-relay][data-layered] [data-stage]{padding-top:60px;padding-bottom:58px;background:var(--relay-background)}\n  [data-relay-workspace] [data-relay][data-layered] [data-viewport]{height:max(240px,calc(var(--relay-map-height,65vh) - 118px))}\n  [data-relay][data-layered] [data-layers]{top:16px;left:2.2%;right:auto}\n  [data-relay][data-layered] [data-layers] button{font:700 14px Inter,Arial,sans-serif;padding-inline:18px;height:36px}\n  [data-relay][data-layered] [data-layer-info]{position:absolute;top:30px;left:330px;font:14px \'DM Mono\',monospace;letter-spacing:1.2px;text-transform:uppercase;overflow:hidden;max-width:42%;white-space:nowrap;text-overflow:ellipsis;color:var(--relay-muted)}\n  [data-relay][data-layered] [data-layer-info][data-tracing]{color:var(--relay-focus)}\n  [data-relay][data-layered] [data-map-controls]{left:auto;right:2%;box-shadow:none;background:var(--relay-background)}\n  [data-relay][data-layered] [data-minimap]{bottom:65px}\n  [data-relay][data-layered] [data-summary]:not([hidden])~[data-legend]{display:none}\n  [data-relay][data-layered] [data-legend]{position:absolute;bottom:0;left:2.2%;right:202px;display:flex;flex-wrap:wrap;align-content:center;align-items:center;gap:6px 24px;pointer-events:none;height:60px;font:14px Inter,Arial,sans-serif;color:var(--relay-muted)}\n  [data-relay][data-layered] [data-legend] span{display:flex;align-items:center;gap:11px}\n  [data-relay][data-layered] [data-legend] svg{width:46px;height:14px}\n  [data-relay][data-compact] [data-edge][data-twin] > path:nth-of-type(2){stroke-width:6.25px!important}\n  @container relay (max-width:1070px){[data-relay][data-layered] [data-legend]{gap:6px 14px;font-size:12px}}\n  [data-relay-workspace] [data-relay][data-layered] :is([data-edge-label] text,[data-bundle] text){font-size:var(--relay-link-size,16px);font-family:Inter,Arial,sans-serif;opacity:1}\n  [data-relay-workspace] [data-relay][data-layered] [data-edge-label] tspan{font-size:var(--relay-link-size,16px);font-weight:400;font-family:\'DM Mono\',monospace}\n  [data-relay-workspace] [data-relay][data-layered][data-layer=metrics] [data-edge-label] tspan{fill:var(--relay-trace)}\n  [data-relay-workspace] [data-relay][data-layered][data-layer=metrics] [data-edge-label][data-hot] tspan{fill:var(--relay-warning);font-weight:700}\n  [data-relay][data-layered] [data-delivery][data-branch-hover],[data-relay][data-layered] [data-bundle]:has([data-branch-hover]) path:first-child{visibility:visible;stroke:var(--relay-focus);stroke-width:3}\n  [data-relay][data-layered] [data-note-marker]{pointer-events:none}\n  [data-relay-workspace] [data-relay][data-layered][data-layer=notes] [data-edge-label][data-marked] tspan{font-size:16px}\n  [data-relay][data-layered] [data-node] > text:first-of-type{font-family:Inter,Arial,sans-serif;font-size:calc(20px * var(--relay-name-scale))}\n  [data-relay][data-layered] [data-node] > text:nth-of-type(2){font-family:\'DM Mono\',monospace;font-size:14px}\n  [data-relay][data-layered] [data-edge][data-in-trace] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}\n  [data-relay][data-layered] [data-outside-trace]{opacity:.48}\n  [data-relay-workspace] [data-head] [data-show-trace]:not([hidden]){font:700 14px Inter,Arial,sans-serif;padding:9px 16px;border:1px solid var(--relay-shade);color:var(--relay-text)}\n  [data-relay-workspace] [data-head] [data-show-trace][aria-pressed=true]{color:var(--relay-focus);border-color:currentColor}\n  [data-relay] [data-evidence]>div{min-width:0;margin:0 0 16px}\n  [data-relay] [data-evidence] [data-warning] :is(strong,svg,span){color:var(--relay-warning)}\n  [data-relay] [data-evidence] [data-duration]{display:grid;grid-template-columns:1fr auto;gap:8px 18px;font:15px Inter,Arial,sans-serif;margin:16px 0}\n  [data-relay] [data-duration] div{height:8px;background:var(--relay-grid);grid-column:1/-1}\n  [data-relay] [data-duration] div::before{content:"";display:block;width:var(--duration);height:100%;background:var(--relay-trace)}\n  [data-relay] [data-duration][data-current] div::before{background:var(--relay-focus)}\n  [data-relay] [data-evidence] [data-axis]{display:flex;justify-content:space-between;color:var(--relay-muted);font:15px \'DM Mono\',monospace}\n  @container relay (min-width:900px){\n   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])){grid-template-columns:minmax(0,1fr)}\n   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-stage]{padding-bottom:0}\n   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-viewport]{height:max(370px,calc(var(--relay-map-height,65vh) - 364px))}\n   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-legend]{display:none}\n   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-map-controls]{top:18px;bottom:auto}\n   [data-relay][data-layered] [data-inspector][data-investigation]:not([hidden]){display:grid;grid-template-columns:1fr auto auto;gap:0 24px;height:auto;min-height:0;padding:12px 2.2% 16px;border-left:0;border-top:1px solid var(--relay-grid);align-items:center}\n   [data-investigation] [data-head]{grid-column:3;grid-row:1;gap:16px}\n   [data-investigation] [data-name]{grid-column:1;grid-row:1;margin:0;font:700 21px Inter,Arial,sans-serif;letter-spacing:-.4px}\n   [data-investigation] [data-kind]{display:none}\n   [data-relay-workspace] [data-investigation] [data-direction]{grid-column:2;grid-row:1;display:flex;align-items:center;gap:10px;margin:0}\n   [data-investigation] [data-body]{grid-column:1/-1;min-width:0}\n   [data-investigation] [data-body] > :is(dl,code,[data-list]){display:none}\n   [data-investigation] [data-body] details{margin-top:12px;cursor:pointer;color:var(--relay-muted)}\n   [data-investigation] [data-body] details[open]{cursor:auto}\n   [data-investigation] [data-body] summary{font:14px Inter,Arial,sans-serif;cursor:pointer}\n   [data-investigation] [data-evidence]{display:grid;grid-template-columns:37% 33% 30%;border-top:1px solid var(--relay-grid);padding-top:16px;margin-top:12px}\n   [data-investigation] [data-evidence]>div{padding-inline:28px;border-right:1px solid var(--relay-grid);margin:0}\n   [data-investigation] [data-evidence]>div:first-child{padding-left:0}\n   [data-investigation] [data-evidence]>div:last-child{padding-right:0;border:0}\n   [data-investigation] [data-evidence] h3{font:14px \'DM Mono\',monospace;letter-spacing:1.2px;margin-bottom:12px}\n   [data-investigation] [data-evidence] p{font:16px/1.5 Inter,Arial,sans-serif}\n   [data-relay] [data-investigation] [data-evidence] svg{height:65px;display:block;background:transparent}\n   [data-relay] [data-investigation] [data-evidence] strong{font:700 27px Inter,Arial,sans-serif}\n   [data-relay] [data-investigation] [data-evidence] span{display:inline;margin-left:12px;font:14px \'DM Mono\',monospace}\n  }\n  @container relay (max-width:899px){\n    [data-relay][data-layered] [data-legend],[data-relay][data-layered] [data-layer-info]{display:none}\n    [data-relay-workspace] [data-relay-path]::before{display:none}\n    [data-relay-workspace] [data-toolbar] :is([data-review-toggle],[data-investigate],[data-map-tab]) [data-label]{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}\n    [data-relay-workspace] [data-toolbar][data-layered] :is([data-review-toggle],[data-investigate],[data-map-tab]){padding-inline:6px}\n  }\n  [data-print-review]{color-scheme:light;width:min(100vw,1700px);max-width:100vw;max-height:100dvh;height:100dvh;padding:0;border:0;background:#e4e6de;color:#172e35;font:15px Inter,Arial,sans-serif;box-sizing:border-box}\n  [data-print-review][open]{display:grid;grid-template-columns:minmax(0,1fr) 336px}\n  [data-print-review] [data-proof]{padding:32px;display:flex;flex-direction:column;justify-content:space-between;gap:22px;font:14px \'DM Mono\',monospace;letter-spacing:1px;text-transform:uppercase;color:#455f62;min-width:0}\n  [data-print-review] [data-paper] svg{text-transform:none;letter-spacing:normal;display:block;width:100%;height:auto;box-shadow:0 4px 20px #0001}\n  [data-proof-title],[data-settings]>div:first-child,[data-checks]>div{display:flex;align-items:center;justify-content:space-between;gap:10px}\n  [data-print-review] [data-settings]{background:#f7f5eb;border-left:1px solid #c5c9bd;padding:28px;display:flex;flex-direction:column;gap:22px}\n  [data-settings] :is(h2,h3,p){margin:0}\n  [data-settings] p{font:14px/1.55 Inter,Arial,sans-serif;color:#4e6467}\n  [data-settings] label{font-weight:bold;font-size:14px}\n  [data-settings] :is(select,button){border:1px solid #aeb8af;background:transparent;border-radius:4px;box-sizing:border-box;padding:11px;font:inherit;color:inherit;cursor:pointer}\n  [data-settings] select{width:100%;font-weight:400;margin-top:10px}\n  [data-settings] [data-close-review]{border:none;font-size:24px;padding:4px 10px}\n  [data-settings] h3{font:14px \'DM Mono\',monospace;letter-spacing:1px;text-transform:uppercase;border-top:1px solid #c5c9bd;padding-top:24px}\n  [data-settings] [data-checks]{display:grid;gap:14px;font-size:14px}\n  [data-checks] b{margin-left:auto;font:14px \'DM Mono\',monospace}\n  [data-checks] section{padding:14px;background:#e5eee3;border-left:3px solid #32715f}\n  [data-checks] section p{margin-top:6px;color:#172e35}\n  [data-checks] span{color:#20725f;font-weight:700}\n  [data-checks] [data-pass=false]{color:#a23909;border-color:currentColor}\n  [data-checks] section[data-pass=false]{background:#f9e6d9}\n  [data-settings] button:enabled:hover{box-shadow:0 0 0 2px #32715f}\n  [data-settings] button:disabled{opacity:.5;cursor:default}\n  [data-settings] [data-report]{border:none;color:#24565a;padding:4px 0}\n  [data-settings] > p{margin-top:auto}\n  [data-settings] [data-save-print]{background:#172e35;color:#fff;font-weight:bold}\n  @media(max-width:850px){[data-print-review][open]{display:block}[data-print-review] [data-proof]{padding:12px}}\n`;var Xn=0,_n=[["Tab","Enter the map at the selected or top-left component"],["\\u2190 \\u2192 \\u2191 \\u2193","Move between components. On a link, \\u2190 and \\u2192 go to its ends"],["] [","Step through the links of the focused component"],["Home End","First and last component"],["Enter Space","Inspect. Press again to explore inside a component with a nested diagram"],["Double-click","Explore inside a component marked with a round arrow badge"],["Escape","Clear the selection, then go up one level"],["Wheel","Zoom around the pointer. Drag the map to pan"],["+ \\u2212 0","Zoom in, zoom out and fit the map"],["F","Fit the selection with its connections or path"],["/","Search views, components and links"],["?","Show or hide these shortcuts"]],gt=t=>`<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${t}"/></svg>`,bt={minus:gt("M6 12h12"),plus:gt("M6 12h12M12 6v12"),fitMap:gt("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z"),fitSelection:gt("M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5M12 11.5v1M11.5 12h1"),sun:gt("M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"),moon:gt("M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"),tools:gt("M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"),views:\'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path data-panel d="M4 5h5v14H4z"/><path d="M4 5h16v14H4zM9 5v14"/></svg>\',inspector:\'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path data-panel d="M15 5h5v14h-5z"/><path d="M4 5h16v14H4zM15 5v14"/></svg>\'};function Ba(t){let e="relay-"+ ++Xn,a=t.createElement("div");a.dataset.explorer="",a.dataset.toolbar="",a.innerHTML=`<style>${Da}</style>\n  <button type="button" data-views-toggle aria-expanded="false" aria-controls="${e}-views" title="Show the view list" hidden>${bt.views}<span data-label>Views</span></button>\n  <button type="button" data-map-tab hidden>${gt("M4 4h6v6H4zM14 14h6v6h-6zM7 10v7h7M14 4h6v6h-6zM10 7h4")}<span data-label>System map</span></button>\n  <button type="button" data-investigate hidden>${gt("M2 12h5l3-9 4 18 3-9h5")}<span data-label>Investigate</span></button>\n  <button type="button" data-review-toggle hidden>${gt("M5 10V3h10l4 4v14H5zM14 3v5h5M9 13h6M9 17h4")}<span data-label>Export</span></button>\n  <button type="button" data-inspector-toggle aria-expanded="false" aria-label="Inspector" title="Show the inspector">${bt.inspector}<span data-label>Inspector</span></button>\n  <div data-search>\n    <span data-field><input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${e}-results" placeholder="Search" aria-label="Search all views" title="Search all views (/)" autocomplete="off" spellcheck="false"></span>\n    <div role="listbox" id="${e}-results" aria-label="Search results" data-results hidden></div>\n  </div>\n  <button type="button" data-theme aria-pressed="false" hidden>Light</button>\n  <div data-menu>\n    <button type="button" data-tools aria-expanded="false" aria-controls="${e}-tools">${bt.tools}<span data-label>Map tools</span></button>\n    <div data-popover data-more id="${e}-tools" role="group" aria-label="Map tools" hidden>\n      <section><h3>History</h3><div data-row data-navigate>\n        <button type="button" data-prev aria-label="Previous selection" title="Previous selection">\\u2190 Back</button>\n        <button type="button" data-next aria-label="Next selection" title="Next selection">Forward \\u2192</button>\n      </div></section>\n      <section><h3>Export</h3><div data-row data-export></div></section>\n      <section><h3>Share</h3><div data-row data-share></div></section>\n    </div>\n  </div>\n  <div data-menu>\n    <button type="button" data-help aria-expanded="false" aria-controls="${e}-keys" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">?</button>\n    <div data-popover data-keys id="${e}-keys" role="group" aria-label="Keyboard shortcuts" hidden><h3>Keyboard</h3><dl></dl></div>\n  </div>\n  <span role="status"></span>`;let r=Jn(t),n=to(t);return{id:e,bar:a,controls:r,direction:n,...eo(t,[a,r,n])}}function Jn(t){let e=t.createElement("div");return e.dataset.mapControls="",e.setAttribute("role","group"),e.setAttribute("aria-label","Map view"),e.title="Scroll over the map to zoom. Drag to pan.",e.innerHTML=`<div data-zoom role="group" aria-label="Zoom">\n    <button type="button" data-out aria-label="Zoom out" title="Zoom out (\\u2212)">${bt.minus}</button><output aria-live="off" title="Scale relative to the drawing size">100%</output><button type="button" data-in aria-label="Zoom in" title="Zoom in (+)">${bt.plus}</button>\n  </div>\n  <button type="button" data-overview aria-label="Fit map" title="Fit map: show the whole map (0)">${bt.fitMap}</button>\n  <button type="button" data-fit aria-label="Fit selection" title="Fit selection: frame it with its connections or highlighted path (F)" hidden>${bt.fitSelection}</button>`,e}function to(t){let e=t.createElement("label");return e.dataset.direction="",e.hidden=!0,e.innerHTML=`<span>Highlight</span><select aria-label="Dependency direction" title="Highlight the path through the selection">\n    <option value="">All connections</option><option value="upstream">Upstream</option><option value="downstream">Downstream</option>\n  </select>`,e}function eo(t,e){let a=n=>e.map(o=>o.querySelector(n)).find(Boolean),r=a("[data-keys] dl");for(let[n,o]of _n){let i=t.createElement("dt");for(let d of n.split(" ")){let s=t.createElement("kbd");s.textContent=d,i.append(s," ")}let l=t.createElement("dd");l.textContent=o,r.append(i,l)}return{review:a("[data-review-toggle]"),mapTab:a("[data-map-tab]"),investigate:a("[data-investigate]"),viewsToggle:a("[data-views-toggle]"),inspectorToggle:a("[data-inspector-toggle]"),input:a("[data-search] input"),results:a("[role=listbox]"),mode:a("select"),out:a("[data-out]"),plus:a("[data-in]"),label:a("output"),overview:a("[data-overview]"),fit:a("[data-fit]"),theme:a("[data-theme]"),toggle:a("[data-tools]"),more:a("[data-more]"),prev:a("[data-prev]"),next:a("[data-next]"),navigation:a("[data-navigate]"),exports:a("[data-export]"),share:a("[data-share]"),help:a("[data-help]"),keys:a("[data-keys]"),status:a("[role=status]")}}function Fa(t){let e=t.createElement("button");e.type="button",e.dataset.minimap="",e.title="Minimap. Click to move the view.",e.setAttribute("aria-label","Minimap. Center the map."),e.hidden=!0;let a=t.createElement("canvas");return a.setAttribute("aria-hidden","true"),e.append(a),{mini:e,canvas:a,ctx:a.getContext("2d")}}var ao=new Map(Object.entries(Le).flatMap(([t,e])=>e.map(a=>[a,t]))),ro=new Set([...Le.Messaging,"stream"]),no=\'<svg viewBox="0 0 24 24" width="22" height="22" focusable="false"><circle cx="12" cy="12" r="11"/><path d="M8 16l8-8M10 8h6v6"/></svg>\';function ae(t){let e=ye(t)?te[t]:t;return(ao.get(t)??"Custom")+" \\xB7 "+e}function Wa(t,e){return e.kind||e.bundle||e.direction==="both"?e.kind==="event"||e.bundle?"message":"call":t.nodes.some(r=>(r.id===e.from||r.id===e.to)&&ro.has(r.symbol))?"message":"call"}function qa(t){let{doc:e,diagram:a}=t,r=new Map(a.nodes.map(k=>[k.id,k])),n=new Map(a.edges.map(k=>[k.id,k])),{panel:o,kind:i,close:l,name:d,body:s,trace:u}=oo(e);l.onclick=()=>t.clear();function p(k,C="",A=""){let Z=e.createElement(k);return Z.textContent=C,A&&(Z.dataset[A]=""),Z}function f(k){let C=p("dl","","meta");for(let[A,Z]of k)Z&&C.append(p("dt",A),p("dd",Z));return C}function b(k,C,A,Z){let j=p("li"),I=p("button","","connection");return I.type="button",I.append(p("span",k,"primary"),p("span",C,"secondary")),I.setAttribute("aria-label",Z),I.onclick=()=>t.follow(A),I.onpointerenter=I.onfocus=()=>t.preview(A),I.onpointerleave=I.onblur=()=>t.preview(null),j.append(I),j}function M(k,C){return k.label===void 0?k.id:C.has(k.label)?`${k.label} \\xB7 ${k.id}`:k.label}function h(k){let C=new Set,A=new Set;for(let{label:Z}of k)Z!==void 0&&(C.has(Z)&&A.add(Z),C.add(Z));return A}function c(k,C,A){let Z=p("section","","list"),j=p("h3",`${k} \\xB7 ${C.length}`);if(Z.append(j),!C.length)return Z.append(p("p",A?"No incoming links":"No outgoing links","empty")),Z;let I=p("ul"),R=h(C);for(let et of C){let F=r.get(A?et.from:et.to),W=et.direction==="both"?"\\u2194 ":A?"\\u2190 ":"\\u2192 ",D=M(et,R),Y=`${et.direction==="both"?"Two-way link with":A?"Incoming from":"Outgoing to"} ${F.label} \\xB7 ${D}`;I.append(b(W+F.label,D,et.id,Y))}return Z.append(I),Z}function m(k){if(!t.hasDetail(k))return;let C=t.detailTitle?.(k),A=p("div","","actions"),Z=p("button","","open");Z.type="button",Z.onclick=()=>t.enter(k),Z.append(p("span","Explore inside","actionLabel")),C&&Z.append(p("span",C,"destination"));let j=p("span","","glyph");return j.setAttribute("aria-hidden","true"),j.innerHTML=no,Z.append(j),A.append(Z,p("span","Or double-click the component on the map","hint")),A}function L(k){i.textContent="Component",i.dataset.kind="node",d.textContent=k.label;let C=p("code",k.id,"id"),A=k.description?p("p",k.description,"description"):"",Z=a.edges.filter(R=>R.direction==="both"&&(R.from===k.id||R.to===k.id)).map(R=>R.from===k.id?R:{...R,from:R.to,to:R.from}),j=a.edges.filter(R=>R.direction!=="both"&&R.to===k.id),I=a.edges.filter(R=>R.direction!=="both"&&R.from===k.id);s.append(C,f([["Role",ae(k.symbol)],["Zone",k.zone]]),m(k.id)??"",A,t.readings,Z.length?c("Two-way",Z,!1):"",c("Incoming",j,!0),c("Outgoing",I,!1))}function w(k,C){let A=r.get(C);return b(`${k} \\xB7 ${A.label}`,ae(A.symbol)+" \\xB7 "+A.id,C,`${k} ${A.label} \\xB7 ${A.id}`)}function y(k){if(!k.metric&&!k.span)return s.append(t.readings),s;let C=e.createElement("details"),A=e.createElement("summary");return A.textContent="Connection details and endpoints",C.append(A),s.append(t.readings,Oa(e,k,a),C),C}function v(k){i.textContent="Connection",i.dataset.kind="edge",d.textContent=k.label??`${r.get(k.from).label} ${mt(k)} ${r.get(k.to).label}`;let C=p("section","","list"),A=p("ul"),Z=k.direction==="both";A.append(w(Z?"End A":"From",k.from),w(Z?"End B":"To",k.to)),C.append(p("h3","Endpoints"),A);let j=y(k);if(j.append(p("code",k.id,"id"),f([["Flow",Je(k)],["Step",k.waypoint?jt[k.waypoint]:void 0],["Group",k.bundle],["Note",k.annotation]]),C),k.bundle){let I=a.edges.filter(R=>R.bundle===k.bundle&&R.id!==k.id);I.length&&j.append(c("Other deliveries",I,I[0].to===k.to))}}function Q(){i.textContent="Inspector",i.dataset.kind="",d.textContent="Select a component or connection";let k=p("ul","","hints");for(let C of["Click to inspect. A round arrow badge marks a component with a nested diagram.","Click the badge or double-click the component to explore inside.","Hover to see direct connections.","Scroll over the map to zoom. Drag to pan.","Press ? on the map for keyboard shortcuts."])k.append(p("li",C));s.append(k)}function B(k){s.replaceChildren(),l.hidden=k===null;let C=k===null?void 0:r.get(k),A=k===null?void 0:n.get(k);o.toggleAttribute("data-investigation",!!(A?.metric||A?.span)),u.hidden=!A?.span,A?.span?(u.dataset.showTrace="",u.title="Trace "+A.span.traceId):delete u.dataset.showTrace,C?L(C):A?v(A):Q()}return{panel:o,render:B}}function oo(t){let e=t.createElement("aside");e.dataset.inspector="",e.setAttribute("aria-label","Selection");let a=t.createElement("div");a.dataset.head="";let r=t.createElement("span");r.dataset.kind="";let n=t.createElement("button");n.type="button",n.textContent="\\xD7",n.title="Clear selection",n.setAttribute("aria-label","Clear selection");let o=t.createElement("button");o.type="button",o.hidden=!0,a.append(r,o,n);let i=t.createElement("strong");i.dataset.name="",i.setAttribute("role","status"),i.setAttribute("aria-atomic","true");let l=t.createElement("div");return l.dataset.body="",e.append(a,i,l),{panel:e,kind:r,close:n,name:i,body:l,trace:o}}var io={view:"Views",node:"Components",edge:"Links"},St=60;function Ua(t){return t.flatMap(e=>{let a=new Map(e.nodes.map(i=>[i.id,i.label])),r={kind:"view",view:e.id,target:null,title:e.title,context:`View \\xB7 ${e.nodes.length} components \\xB7 ${e.edges.length} links \\xB7 ${e.id}`,id:e.id.toLowerCase(),name:e.title.toLowerCase(),text:[e.title,e.id].join(" ").toLowerCase()},n=e.nodes.map(i=>{let l=[e.title,i.zone,ae(i.symbol),i.id].filter(Boolean);return{kind:"node",view:e.id,target:i.id,title:i.label,context:l.join(" \\xB7 "),id:i.id.toLowerCase(),name:i.label.toLowerCase(),text:[...l,i.label,i.description].join(" ").toLowerCase()}}),o=e.edges.map(i=>{let l=`${a.get(i.from)} ${mt(i)} ${a.get(i.to)}`,d=[e.title,l,i.id];return{kind:"edge",view:e.id,target:i.id,title:i.label??l,context:d.join(" \\xB7 "),id:i.id.toLowerCase(),name:(i.label??"").toLowerCase(),text:[...d,i.label,i.from,i.to,i.annotation,i.kind,i.waypoint,i.bundle,i.metric?.label,i.span?.traceId].join(" ").toLowerCase()}});return[r,...n,...o]})}function so(t,e){return t.id===e?0:t.name===e?1:t.name.startsWith(e)?2:t.name.includes(e)?3:t.id.includes(e)?4:5}function lo(t,e,a){let r=e.trim().toLowerCase();if(!r)return[];let n=r.split(/\\s+/);return t.filter(o=>n.every(i=>o.text.includes(i))).map((o,i)=>({entry:o,order:i,score:so(o,r)+(o.view===a?0:.5)})).sort((o,i)=>o.score-i.score||o.order-i.order).map(({entry:o})=>o)}function co(t){let e=t.slice(0,St);return[...[...new Set(e.map(n=>n.kind))].flatMap(n=>e.filter(o=>o.kind===n)),...t.slice(St)]}function Ga(t){let{doc:e,input:a,list:r,prefix:n}=t,o=[],i=-1;function l(){r.hidden=!0,a.setAttribute("aria-expanded","false"),a.removeAttribute("aria-activedescendant"),o=[],i=-1,t.preview(null),t.announce("")}function d(h,c){let m=e.createElement("div");m.id=`${n}-option-${c}`,m.setAttribute("role","option"),m.setAttribute("aria-selected","false");let L=e.createElement("span");L.dataset.optionTitle="",L.textContent=h.title;let w=e.createElement("span");return w.dataset.optionContext="",w.textContent=h.context,m.append(L,w),m.onclick=()=>f(c),m}function s(){r.replaceChildren();let h=o.slice(0,St);for(let c of new Set(h.map(m=>m.kind))){let m=h.filter(y=>y.kind===c),L=e.createElement("div");L.setAttribute("role","group");let w=e.createElement("div");w.dataset.groupLabel="",w.id=`${n}-group-${c}`,w.textContent=io[c],L.setAttribute("aria-labelledby",w.id),L.append(w,...m.map(y=>d(y,h.indexOf(y)))),r.append(L)}if(o.length>St){let c=e.createElement("div");c.dataset.optionNote="",c.textContent=`First ${St} of ${o.length} shown. Refine the search.`,r.append(c)}}function u(){if(o=co(lo(t.entries(),a.value,t.view())),i=-1,a.removeAttribute("aria-activedescendant"),t.preview(null),!a.value.trim()){l();return}s(),r.hidden=!1,a.setAttribute("aria-expanded","true");let h=o.length;t.announce(h?`${h} ${h===1?"match":"matches"}`:"No matches")}function p(h){let c=Math.min(o.length,St);if(!c)return;r.querySelector("[aria-selected=true]")?.setAttribute("aria-selected","false"),i=(h+c)%c;let m=e.getElementById(`${n}-option-${i}`);m?.setAttribute("aria-selected","true"),m?.scrollIntoView({block:"nearest"}),a.setAttribute("aria-activedescendant",`${n}-option-${i}`);let L=o[i];t.announce(L.title+" \\xB7 "+L.context),t.preview(L)}function f(h){let c=o[h];c&&(l(),a.value="",t.choose(c))}function b(h){h.key==="ArrowDown"||h.key==="ArrowUp"?(h.preventDefault(),r.hidden&&a.value.trim()&&u(),p(i<0&&h.key==="ArrowUp"?-1:i+(h.key==="ArrowDown"?1:-1))):h.key==="Enter"?(h.preventDefault(),M()):h.key==="Escape"&&(!r.hidden||a.value)&&(h.preventDefault(),h.stopPropagation(),a.value="",l())}function M(){a.value.trim()&&(r.hidden&&u(),f(Math.max(0,i)))}return a.oninput=u,a.onkeydown=b,r.onpointerdown=h=>h.preventDefault(),a.onblur=l,a.onfocus=()=>{a.value.trim()&&u()},{update:u,close:l,destroy(){a.oninput=a.onkeydown=a.onblur=a.onfocus=r.onpointerdown=null}}}function po(t,e){let a=new Map([[e,[]]]);for(let[r,n]of a)for(let o of t.get(r).nodes){let i=o.detail;i&&t.has(i)&&!a.has(i)&&(n.push(i),a.set(i,[]))}return a}function re(t,e){t.list.hidden=!e,t.button.setAttribute("aria-expanded",String(e)),t.button.setAttribute("aria-label",(e?"Collapse ":"Expand ")+t.title)}function uo(t,e,a){let r=t.createElement("button");r.type="button",r.dataset.fold="",r.setAttribute("aria-controls",e);let n=t.createElement("ul");n.id=e;let o={button:r,list:n,title:a};return r.onclick=()=>re(o,n.hidden),o}function Mo(t,e){let a=t.createElement("nav");a.id=e,a.dataset.views="",a.setAttribute("aria-label","Views");let r=t.createElement("div");r.dataset.viewsHead="";let n=t.createElement("h2");n.textContent="Views";let o=t.createElement("button");return o.type="button",o.dataset.close="",o.textContent="\\xD7",o.title="Close views",o.setAttribute("aria-label","Close views"),r.append(n,o),a.append(r),{sidebar:a,close:o}}function Ya(t,e,a,r,n){let{sidebar:o,close:i}=Mo(t,e),l=new Map,d=new Map,s=new Map,u=po(a,r);function p(c){let m=a.get(c),L=t.createElement("button");L.type="button",L.dataset.entry="";let w=t.createElement("span");w.textContent=m.title;let y=t.createElement("small");return y.textContent=`${m.nodes.length} components \\xB7 ${m.edges.length} links`,L.append(w,y),L.onclick=()=>n(c),l.set(c,L),L}function f(c){let m=t.createElement("li"),L=t.createElement("div");L.dataset.treeRow="",L.append(p(c)),m.append(L);let w=u.get(c);if(!w.length)return m;let y=uo(t,`${e}-branch-${d.size}`,a.get(c).title);d.set(c,y);for(let v of w)s.set(v,c),y.list.append(f(v));return re(y,c===r),L.prepend(y.button),m.append(y.list),m}let b=t.createElement("ul");b.append(f(r)),o.append(b);function M(c){for(let m=s.get(c);m!==void 0;m=s.get(m))re(d.get(m),!0)}function h(c){for(let[m,L]of l)m===c?L.setAttribute("aria-current","true"):L.removeAttribute("aria-current");M(c)}return{sidebar:o,close:i,mark:h,count:l.size,expanded(){return[...d].filter(([,c])=>!c.list.hidden).map(([c])=>c)},expand(c){for(let[m,L]of d)re(L,c.includes(m))}}}function fo(t){let e=Ua([...t.values()]);return()=>e}var ho=1100,mo=80,go=96,Ka=1.5;function tr(t,e,a,r,n){let o=()=>e.get(t.diagramId),i=o().root.ownerDocument,l=i.defaultView,d=new AbortController,s=Ba(i),u=Fa(i),p=Ke(o,()=>B()),f=ko(e,a),b=new Map([...f.keys()].map($=>[$,e.get($).diagram])),M=Ya(i,s.id+"-views",b,a,$=>Z({view:$,target:e.get($).selected})),h=$o(s),c=Zo(i,s,t,n.download),m=()=>s.mode.value,L=So(l,n.links,h,d.signal),w=xo(e.values(),d.signal),y=Lo(i,s,!!n.inspector),v=ja(i,o,()=>{s.inspectorToggle.click(),s.inspectorToggle.focus()},t.open,C),Q=Fo(s,t,o,n,y,p,C);function B(){let $=o();s.label.value=Math.round(100*p.scale($))+"%",Xe($,u.canvas,u.ctx,r)}function k(){let{diagram:$,selected:P,controls:N,svg:g}=o(),S=P?m():"",E=P&&S?Nt($,P,S):null,H=new Set(E?[...E.nodes,...E.edges].map(V=>V.id):[]);for(let[V,x]of N)x.toggleAttribute("data-faded",!!E&&!H.has(V)),x.toggleAttribute("data-dependency",H.has(V)&&P!==V);for(let V of g.querySelectorAll("[data-edge-label]"))V.toggleAttribute("data-faded",!!E&&!H.has(V.dataset.edgeLabel));return s.status.textContent=E?`${s.mode.selectedOptions[0].text} \\xB7 ${E.nodes.length} component${E.nodes.length===1?"":"s"} \\xB7 ${E.edges.length} connection${E.edges.length===1?"":"s"}`:"",c.refresh(!!P,$.nodes.some(V=>V.description)),s.fit.disabled=s.fit.hidden=!P,Ho(o(),s.direction,!!P),S}function C(){let{diagram:$,selected:P}=o(),N=k();v(y.open);let g=Q.reviewState();L.flags.restoring||h.remember({view:$.id,target:P,direction:N,...g}),L.write(),B()}function A($){let P=L.flags.fromUrl&&n.restoring||t;for(;P.back(););for(let N of $)P.open(N)}function Z($){let{view:P,target:N,direction:g}=$,S=f.get(P),E=e.get(P);if(!S||!E||N!==null&&!E.controls.has(N))return!1;if(g!==void 0){if(!er(g))return!1;s.mode.value=g}let H=P!==t.diagramId,V=E.selected===N&&(H||Xa(E)),x=L.flags.restoring;L.flags.restoring=!0;try{H&&A(S),t.select(N),Bo(E,$,y),(!V||H&&!w.restore(E))&&t.center()}finally{L.flags.restoring=x}return C(),!0}function j(){let $=o();if(!$.selected)return;let P=m(),N=P?Nt($.diagram,$.selected,P):Vt($.diagram,$.selected),g=new Set([...N.nodes,...N.edges].map(H=>H.id)),S=[...$.svg.querySelectorAll("[data-edge-label]")].filter(H=>g.has(H.dataset.edgeLabel)),E=[...g].map(H=>$.controls.get(H));p.frameItems([...E,...S])}function I($,P){let N=h.step($);N&&Z(N),(P.disabled?$<0?s.next:s.prev:P).focus({preventScroll:!0})}function R($){let P=o();if(!$||$.view!==P.diagram.id||$.target===null){P.preview(null);return}P.preview($.target);let N=P.controls.get($.target).getBoundingClientRect(),g=P.viewport.getBoundingClientRect();(N.right<g.left||N.left>g.right||N.bottom<g.top||N.top>g.bottom)&&P.center($.target)}function et($){let P=$.target??e.get($.view).selected;if(!Z({view:$.view,target:P}))return;let N=o();((P===null?void 0:N.controls.get(P))??N.viewport).focus({preventScroll:!0})}let F=Ga({doc:i,input:s.input,list:s.results,prefix:s.id,entries:fo(b),view:()=>t.diagramId,announce:$=>s.status.textContent=$,preview:R,choose:et}),W=Eo(i,s,d.signal,()=>B());function D($){let P=M.count>1,N=$&&P,g=s.viewsToggle;g.hidden=!P,!N&&M.sidebar.contains(i.activeElement)&&g.focus({preventScroll:!0}),M.sidebar.hidden=!N,g.setAttribute("aria-expanded",String(N)),g.title=N?"Hide the view list":"Show the view list"}function Y($){at.sidebarToggled(),D($)}function tt(){s.viewsToggle.onclick=()=>Y(M.sidebar.hidden),s.inspectorToggle.onclick=()=>{at.sidebarToggled(),y.set(!y.open,o()),C()},M.close.onclick=()=>{Y(!1),s.viewsToggle.focus({preventScroll:!0})},s.prev.onclick=()=>I(-1,s.prev),s.next.onclick=()=>I(1,s.next),s.mode.onchange=C,s.plus.onclick=()=>p.zoomTo(p.scale()*1.25),s.out.onclick=()=>p.zoomTo(p.scale()/1.25),s.overview.onclick=()=>p.frame(),s.fit.onclick=j,u.mini.onclick=$=>{_e(o(),u.canvas,$),B()},n.theme&&(bo(s.theme,n.theme.current),s.theme.onclick=n.theme.toggle),s.bar.onkeydown=$=>{if($.key==="Escape"){if(s.input.value&&$.target===s.input)s.input.value="",F.close(),C();else if(!W.closeAll())return;$.preventDefault(),$.stopPropagation()}},D(!1),yo(l,M.sidebar,()=>D(!1),d.signal)}tt();let rt=Ao(i,l,s,n.links,h),O=Co(n.links,{win:l,ui:s,sync:L,signal:d.signal,visit:Z,fitSelection:j,framedByHand:()=>Xa(o())}),at=vo(l,p,o,B);for(let $ of e.values())To($,{camera:p,ui:s,signal:d.signal,drawMap:B,fitSelection:j,toggleHelp:()=>W.toggle(s.help,s.keys)});function it(){let $=o();$.stage.append(s.controls,u.mini),y.apply($),at.observe($),$.root.hasAttribute("data-framed")||p.frame($),M.mark($.diagram.id),F.close(),C()}return{bar:s.bar,sidebar:M.sidebar,update:C,changed:it,restore:O,capture(){return{direction:s.mode.value,query:s.input.value,sidebar:!M.sidebar.hidden,inspector:y.open,expanded:M.expanded(),...h.capture()}},pause(){L.flags.restoring=!0},apply($){L.flags.restoring=!1,$&&(s.mode.value=$.direction,s.input.value=$.query,D($.sidebar),y.set($.inspector,o()),$.expanded&&M.expand($.expanded)),$&&h.load($.history,$.cursor),C(),L.start(!!$)},focusTheme(){s.theme.focus({preventScroll:!0})},destroy(){d.abort(),at.disconnect(),F.destroy(),rt?.destroy(),Q.releaseReview(),s.bar.remove(),s.controls.remove(),s.direction.remove(),M.sidebar.remove(),u.mini.remove()}}}function bo(t,e){let a=e==="manual";t.hidden=!1,t.removeAttribute("aria-pressed"),t.innerHTML=a?bt.moon:bt.sun;let r=t.ownerDocument.createElement("span");r.dataset.label="",r.textContent=a?"Dark":"Light",t.append(r),t.setAttribute("aria-label",a?"Switch to dark theme":"Switch to light theme"),t.title=a?"Switch from the Manual light theme to the Mission Control dark theme":"Switch from the Mission Control dark theme to the Manual light theme"}function Ho(t,e,a){e.hidden=!a;let r=t.root.querySelector(":scope > [data-inspector]"),n=r?.querySelector(":scope > [data-body]");r&&n&&e.nextElementSibling!==n&&r.insertBefore(e,n)}function Lo(t,e,a){let r=e.inspectorToggle,n=a;function o(i){let l=i.root.querySelector(":scope > [data-inspector]");l?(l.id||=e.id+"-inspector",!n&&l.contains(t.activeElement)&&r.focus({preventScroll:!0}),l.hidden=!n,r.setAttribute("aria-controls",l.id)):r.removeAttribute("aria-controls"),r.setAttribute("aria-expanded",String(n)),r.title=n?"Hide the inspector":"Show the inspector"}return{get open(){return n},set(i,l){n=i,o(l)},apply:o}}function Xa(t){return t.root.hasAttribute("data-framed")&&!t.root.hasAttribute("data-auto-frame")}function yo(t,e,a,r){let n=()=>Math.min(t.innerWidth,e.parentElement?.clientWidth??t.innerWidth)<ho,o=n();t.addEventListener("resize",()=>{let i=n();i&&!o&&a(),o=i},{signal:r})}function xo(t,e){let a=new WeakMap;for(let r of t){let n=r.viewport,o=()=>{r.root.isConnected&&a.set(r,{left:n.scrollLeft,top:n.scrollTop})};n.addEventListener("scroll",o,{passive:!0,signal:e})}return{restore(r){let n=a.get(r);return n?(r.viewport.scrollLeft=n.left,r.viewport.scrollTop=n.top,!0):!1}}}function wo(t,e){if(!t.hasAttribute("data-node"))return Math.max(e.width,e.height);let a=t.querySelector(":scope > rect");return a?a.getBoundingClientRect().width:e.width}function Vo(t,e){let a=t.selected===null?void 0:t.controls.get(t.selected);if(!a||!e.frame(t))return;let r=Xt(t.viewport),n=a.getBoundingClientRect(),o=wo(a,n)/r;if(o<mo){let i=t.viewport,l=Math.min((i.clientWidth-48)/Math.max(1,n.width/r),(i.clientHeight-48)/Math.max(1,n.height/r)),d=e.scale(t),s=d*Math.min(go/Math.max(1,o),l);Math.min(s,Ka)>d&&e.zoomTo(Math.min(s,Ka))}t.center(),t.root.dataset.autoFrame="selection"}function vo(t,e,a,r){let n=new WeakMap,o=0,i=0;function l(){let s=a(),{root:u,viewport:p}=s,f=p.offsetWidth+"x"+p.offsetHeight,b=n.get(p);n.set(p,f),u.hasAttribute("data-framed")?!u.hasAttribute("data-auto-frame")||b===f?r():i&&u.dataset.autoFrame===""?e.frame(s):b!==void 0&&s.selected!==null?o||=t.requestAnimationFrame(()=>{o=0;let M=a();M.root.hasAttribute("data-auto-frame")&&Vo(M,e),r()}):e.frame(s):e.frame(s)}let d=new ResizeObserver(l);return{observe(s){d.disconnect(),d.observe(s.viewport)},sidebarToggled(){t.cancelAnimationFrame(i),i=t.requestAnimationFrame(()=>{i=t.requestAnimationFrame(()=>{i=0})})},disconnect(){d.disconnect(),t.cancelAnimationFrame(o),t.cancelAnimationFrame(i),o=0,i=0}}}function ko(t,e){let a=new Map([[e,[]]]);for(let[r,n]of a)for(let o of t.get(r).diagram.nodes)o.detail&&t.has(o.detail)&&!a.has(o.detail)&&a.set(o.detail,[...n,o.id]);return a}function $o(t){let e=[],a=-1;function r(){t.prev.disabled=a<=0,t.next.disabled=a>=e.length-1}return{get entry(){return e[a]},remember(n){let o=e[a];o?.view===n.view&&o.target===n.target?e[a]=n:(e.splice(a+1),e.push(n),e.length>100&&e.shift(),a=e.length-1),r()},step(n){let o=a+n;if(!(o<0||o>=e.length))return a=o,r(),{...e[a]}},capture(){return{history:e.map(n=>({...n})),cursor:a}},load(n,o){e=n.map(i=>({...i})),a=Math.min(o,e.length-1),r()}}}function Zo(t,e,a,r){let n=t.createElement("button"),o=t.createElement("button"),i=t.createElement("input"),l=t.createElement("label");return r&&(n.type=o.type="button",n.textContent="Save SVG",n.title="Save the open view without highlights or live readings",o.textContent="Save highlighted SVG",o.title="Save the open view with the selection and its connections or path",i.type="checkbox",l.dataset.notes="",l.append(i,"Include notes"),n.onclick=()=>r(void 0,{notes:i.checked}),o.onclick=()=>{let d=e.mode.value;a.selected&&r(a.selected,{notes:i.checked,...d&&{direction:d}})},e.exports.append(n,o,l)),{refresh(d,s){o.hidden=!d,l.hidden=i.hidden=!s,s?l.style.removeProperty("display"):l.style.setProperty("display","none","important")}}}function Ao(t,e,a,r,n){if(!r)return;let o=t.createElement("button");o.type="button",o.textContent="Link to view",o.title="Create an address for this view, selection and direction";let i=t.createElement("input");return i.dataset.address="",i.setAttribute("aria-label","View address"),i.readOnly=i.hidden=!0,a.share.append(o,i),o.onclick=()=>{let l=new URL(e.location.href);l.hash="relay="+encodeURIComponent(JSON.stringify(n.entry)),i.value=l.href,i.hidden=!1,i.select()},i.onblur=()=>i.hidden=!0,{destroy(){o.onclick=i.onblur=null}}}function Ze(t){if(t.startsWith("#relay="))try{let e=JSON.parse(decodeURIComponent(t.slice(7)));if(typeof e!="object"||e===null)return;let{view:a,target:r,direction:n}=e;if(typeof a!="string"||r!==null&&typeof r!="string")return;let o=n??"";return er(o)?{view:a,target:r,direction:o,...Do(e)}:void 0}catch{return}}function er(t){return t===""||t==="upstream"||t==="downstream"}function So(t,e,a,r){let n={restoring:!1,fromUrl:!1},o=u=>"#relay="+encodeURIComponent(JSON.stringify(u)),i=!1,l=!1,d;function s(){let u=a.entry;d=u&&o(u)}return{flags:n,mark:s,start(u=!1){!e||i||(i=!0,queueMicrotask(()=>{if(!r.aborted){l=!0;let p=a.entry;if(u&&p?.theme&&t.location.hash.startsWith("#relay="))try{t.history.replaceState(t.history.state,"",o(p))}catch{}s()}}))},write(){let u=a.entry;if(!e||!l||n.restoring||n.fromUrl||!u)return;let p=o(u),f=t.location.hash;if(!(p===f||p===d)){try{!f.startsWith("#relay=")&&d&&t.history.replaceState(t.history.state,"",d),t.history.pushState(t.history.state,"",p)}catch{}d=p}},read(){let u=t.location.hash;if(!u.startsWith("#relay="))return null;let p=a.entry;return p&&u===o(p)?null:Ze(u)}}}function Co(t,e){if(!t)return;let{win:a,ui:r,sync:n,signal:o}=e,i=()=>{n.start();let l=n.read();if(l===null)return;n.flags.fromUrl=!0;let d=!1;try{d=!!l&&e.visit(l)}finally{n.flags.fromUrl=!1,n.mark()}d&&l?.direction&&!e.framedByHand()?e.fitSelection():d||(r.status.textContent="This view is unavailable.")};return a.addEventListener("popstate",i,{signal:o}),a.addEventListener("hashchange",i,{signal:o}),i}function Eo(t,e,a,r){let n=[[e.toggle,e.more],[e.help,e.keys]];function o(d,s,u){s.hidden=!u,d.setAttribute("aria-expanded",String(u))}function i(d,s){let u=s.hidden;for(let[p,f]of n)o(p,f,!1);o(d,s,u),u&&r()}function l(){for(let[d,s]of n)if(!s.hidden)return o(d,s,!1),d.focus(),!0;return!1}for(let[d,s]of n)d.onclick=()=>i(d,s);return t.addEventListener("pointerdown",d=>{for(let[s,u]of n){let p=d.target instanceof Node&&u.parentElement.contains(d.target);!u.hidden&&!p&&o(s,u,!1)}},{signal:a}),{toggle:i,closeAll:l}}function Qo(t,e){let{camera:a,ui:r}=e,n={"+":()=>a.zoomTo(a.scale()*1.25),"=":()=>a.zoomTo(a.scale()*1.25),"-":()=>a.zoomTo(a.scale()/1.25),0:()=>a.frame(),f:e.fitSelection,F:e.fitSelection,"?":e.toggleHelp,"/":()=>r.input.focus()},o=Object.hasOwn(n,t.key)?n[t.key]:void 0;t.ctrlKey||t.metaKey||t.altKey||!o||(o(),t.preventDefault())}function To(t,e){let{camera:a,signal:r}=e,n=t.viewport;n.tabIndex=0,n.setAttribute("aria-label","Map viewport. Scroll to zoom, drag to pan. Press ? for keyboard shortcuts."),n.setAttribute("role","group"),n.addEventListener("scroll",e.drawMap,{signal:r}),n.addEventListener("keydown",o=>Qo(o,e),{signal:r}),n.addEventListener("wheel",o=>Io(o,n,a),{passive:!1,signal:r}),jo(n,a,r),Ro(t,r)}var zo=16,_a=120;function Po(t,e){return t.deltaMode===1?t.deltaY*zo:t.deltaMode===2?t.deltaY*e.clientHeight:t.deltaY}function Io(t,e,a){let r=t.ctrlKey||t.altKey,n=Math.abs(t.deltaY)>Math.abs(t.deltaX);if(t.defaultPrevented||!t.deltaY||!r&&(t.shiftKey||!n))return;t.preventDefault();let o=e.getBoundingClientRect(),i=Math.exp(r?-Math.max(-60,Math.min(60,t.deltaY))/300:-Math.max(-_a,Math.min(_a,Po(t,e)))/400);a.zoomTo(a.scale()*i,(t.clientX-o.x)/o.width,(t.clientY-o.y)/o.height)}function jo(t,e,a){let r=0,n=o=>Math.hypot(o.touches[0].clientX-o.touches[1].clientX,o.touches[0].clientY-o.touches[1].clientY);t.addEventListener("touchstart",o=>{r=o.touches.length===2?n(o):0},{passive:!0,signal:a}),t.addEventListener("touchmove",o=>{if(!r||o.touches.length!==2)return;o.preventDefault();let i=n(o),l=t.getBoundingClientRect(),d=o.touches[0],s=o.touches[1];e.zoomTo(e.scale()*i/r,((d.clientX+s.clientX)/2-l.x)/l.width,((d.clientY+s.clientY)/2-l.y)/l.height),r=i},{passive:!1,signal:a})}var Oo=4;function No(t){let e=t.target;return(t.pointerType==="mouse"?t.button===0:t.pointerType==="touch"&&t.isPrimary)&&!e.closest("[role=button],[data-edge-label],[data-minimap]")}function Ja(t,e){return Math.hypot(e.clientX-t.x,e.clientY-t.y)>Oo}function Ro(t,e){let a=t.viewport,r;a.addEventListener("pointerdown",n=>{if(r){r=void 0;return}if(!No(n))return;let o=n.pointerType==="mouse";r={pointerId:n.pointerId,x:n.clientX,y:n.clientY,left:a.scrollLeft,top:a.scrollTop,mouse:o,moved:!1},o&&(a.setPointerCapture(n.pointerId),a.style.cursor="grabbing",n.preventDefault())},{signal:e}),a.addEventListener("pointermove",n=>{!r||n.pointerId!==r.pointerId||(r.moved||=Ja(r,n),!(!r.mouse||!r.moved)&&(a.scrollLeft=r.left+r.x-n.clientX,a.scrollTop=r.top+r.y-n.clientY,t.root.removeAttribute("data-auto-frame")))},{signal:e}),a.addEventListener("pointerup",n=>{let o=r;if(!o||n.pointerId!==o.pointerId)return;r=void 0,!o.moved&&!Ja(o,n)&&n.button===0&&!n.ctrlKey&&t.selected!==null&&t.select(null)},{signal:e}),a.addEventListener("pointercancel",()=>{r=void 0},{signal:e}),a.addEventListener("lostpointercapture",()=>{r=void 0,a.style.cursor=""},{signal:e})}function Do(t){let{layer:e,trace:a,inspector:r,theme:n}=t,o={};return(e==="map"||e==="notes"||e==="metrics")&&(o.layer=e),typeof a=="boolean"&&(o.trace=a),typeof r=="boolean"&&(o.inspector=r),(n==="manual"||n==="mission-control")&&(o.theme=n),o}function Bo(t,e,a){e.layer&&Bt(t.diagram).includes(e.layer)&&(t.layer=e.layer),e.inspector!==void 0&&a.set(e.inspector,t),e.trace===!1?t.traceId=void 0:e.trace&&t.layer==="metrics"&&(t.traceId=t.diagram.edges.find(r=>r.id===e.target)?.span?.traceId)}function Fo(t,e,a,r,n,o,i){let l=Ia(t.review,a,r.glyphs);t.review.hidden=!r.download;function d(){let p=a(),f=Bt(p.diagram).length>1;return t.investigate.hidden=t.mapTab.hidden=!f,t.mapTab.setAttribute("aria-pressed",String(!n.open)),t.investigate.setAttribute("aria-pressed",String(n.open)),t.bar.toggleAttribute("data-layered",f),{...f?{layer:p.layer,trace:!!p.traceId,inspector:n.open}:{},...f&&r.theme&&{theme:r.theme.current}}}function s(){let p=a(),f=p.diagram.edges,b=f.find(c=>c.metric?.warningAbove!==void 0&&c.metric.values.at(-1)>c.metric.warningAbove)||f.find(c=>c.span)||f.find(c=>c.metric)||f.find(c=>c.annotation);if(!b)return;let h=f.find(c=>c.id===p.selected)||b;p.layer=h.metric||h.span?"metrics":"notes",n.set(!0,p),e.select(h.id),i(),r.theme?.current==="manual"&&r.theme.toggle()}function u(){let p=a();p.traceId=void 0,p.layer=Bt(p.diagram).includes("notes")?"notes":"map",n.set(!1,p),e.select(null),o.frame(),i()}return t.mapTab.onclick=u,t.investigate.onclick=s,{reviewState:d,releaseReview:l}}function ar(t,e,a,r){let n=new Set([...t.nodes,...t.edges].map(p=>p.id)),o=new Map,i=new Map,l=!1;e.forEach((p,f)=>{let b={...p},M=(v,Q)=>{throw new X(t.id,`bindings[${f}].${v}`,Q)},{target:h,key:c,unit:m}=b;n.has(h)||M("target","expected a node or edge ID");for(let v of["key","label","unit"])(typeof b[v]!="string"||!b[v].trim())&&M(v,"expected a non-blank string");Wo(b,M);let L=o.get(c)??{unit:m,readings:[]};L.unit!==m&&M("unit","inconsistent units for the same key");let w=i.get(h)??[];w.some(v=>v.binding.key===c)&&M("key","duplicate key for this target");let y={binding:b,state:"unknown"};w.push(y),i.set(h,w),L.readings.push(y),o.set(c,L)});function d(p,f,b){let M=Math.max(0,Date.now()-f),h=2147483647;for(let c of p.readings){let{staleAfterMs:m,warningAbove:L,warningBelow:w}=c.binding,y=M>=m,v=y?"stale":L!==void 0&&b>L||w!==void 0&&b<w?"warning":"nominal",Q=Math.floor(M/1e3),B=f!==c.observedAt;c.observedAt=f,v!==c.state||b!==c.value||y&&Q!==c.ageSeconds?(c.value=b,c.state=v,c.ageSeconds=Q,a(c)):B&&r?.(c),h=Math.min(h,y?1e3-M%1e3:m-M)}p.timer=setTimeout(()=>d(p,f,b),h)}function s(p){if(l||!p)return!1;let{key:f,unit:b,value:M,observedAt:h}=p,c=o.get(f);return!c||c.unit!==b||!Number.isFinite(M)||!Number.isSafeInteger(h)||h<0||h>Date.now()||h<=(c.observedAt??-1)?!1:(clearTimeout(c.timer),c.observedAt=h,d(c,h,M),!0)}function u(){l=!0;for(let p of o.values())clearTimeout(p.timer)}return{byTarget:i,update:s,stop:u}}function Wo(t,e){let{warningAbove:a,warningBelow:r,staleAfterMs:n}=t;r!==void 0&&!Number.isFinite(r)&&e("warningBelow","expected a finite number"),a!==void 0&&!Number.isFinite(a)&&e("warningAbove","expected a finite number"),r!==void 0&&a!==void 0&&r>a&&e("warningBelow","must not exceed warningAbove"),t.scaleMax!==void 0&&(!Number.isFinite(t.scaleMax)||t.scaleMax<=0)&&e("scaleMax","expected a positive finite number"),(!Number.isSafeInteger(n)||n<=0)&&e("staleAfterMs","expected a positive integer in milliseconds")}var Zt="http://www.w3.org/2000/svg",or={unknown:"Unknown",nominal:"Nominal",warning:"Warning",stale:"Stale"};function Ae(t,e){return e==="HTTP"?`HTTP ${t}`:`${t} ${e}`}function rr(t){let e=t.state==="stale"?` \\xB7 ${t.ageSeconds}s old`:"",a=t.value===void 0?"":` \\xB7 ${Ae(t.value,t.binding.unit)}`;return`${t.binding.label} \\xB7 ${or[t.state]}${a}${e}`}function qo(t){if(t.value===void 0)return"Unknown";if(t.state==="stale")return`Stale ${t.ageSeconds}s`;let e=Ae(Number(t.value.toPrecision(4)),t.binding.unit);return t.state==="warning"?`! ${e}`:`\\u25CF ${e}`}function ir(t,e,a){let r=Uo(a.theme),n=ct[r],o=t.createElement("section"),i=new Map,l=new Map,d=new Map,s=null,u=null,p=null,f=!1,b=new AbortController,{labelGroups:M,preview:h,relate:c}=Ko(o,e,i),m=ar(e,a.bindings??[],g=>{let S=g.binding.target;m.byTarget.get(S)?.[0]===g&&d.get(S)(g),l.get(g)?.()},g=>l.get(g)?.());ti(o,e,n);let L=new Set(m.byTarget.keys()),{viewport:w,svg:y,fitWidth:v}=ri(o,e,a,L),Q=ei(t,w,!!a.compact),{items:B,links:k,inspect:C}=A();function A(){let g=t.createElement("div"),S=t.createElement("div"),E=ai(t,n),{name:H,description:V,links:x}=_(),T=a.compact?qa({doc:t,diagram:e,readings:S,hasDetail:a.hasDetail,detailTitle:a.detailTitle,enter:a.enter,follow:Ee,clear:K,preview:h}):void 0;function _(){g.style.cssText=`border-top:1px solid ${n.grid};background:${n.header};padding:14px 20px;overflow-wrap:anywhere`,g.setAttribute("aria-label","Selection"),g.setAttribute("role","group");let z=t.createElement("strong");z.setAttribute("role","status"),z.setAttribute("aria-atomic","true");let nt=t.createElement("div");nt.style.color=n.muted,S.dataset.readings="",S.style.cssText=a.compact?"display:flex;flex-direction:column;gap:6px;font:13px/1.6 monospace":"display:flex;flex-wrap:wrap;gap:6px 26px;font:13px/1.6 monospace";let q=t.createElement("div");return q.dataset.related="",q.style.cssText="display:flex;flex-wrap:wrap;gap:8px",g.append(z,nt,S,q),{name:z,description:nt,links:q}}function K(){if(s===null)return;let z=i.get(s);Z(null),z.focus({preventScroll:!0})}let ut=T?.panel??g;ut.addEventListener("keydown",z=>{z.key==="Escape"&&s!==null&&(z.stopPropagation(),K())},{signal:b.signal}),o.append(E,Q,ut);function pt(z){let{label:nt,unit:q,warningAbove:st,warningBelow:U,scaleMax:ot}=z.binding,Et=t.createElement("span"),xt=(lt,ce="")=>{let Mt=t.createElement("span");return Mt.dataset[lt]="",Mt.textContent=ce,Et.append(Mt),Mt};xt("label",nt),xt("separator"," \\xB7 ");let br=xt("indicator"),Hr=xt("separator"," \\xB7 "),Ft=t.createElement("b"),de=t.createTextNode("");function Lr(){let lt=t.createElement("span");q==="HTTP"?(lt.textContent="HTTP ",Ft.append(lt,de)):(lt.textContent=" "+q,Ft.append(de,lt))}if(Lr(),Et.append(Ft),U!==void 0){let lt=st===void 0?`Min ${U}`:`${U}\\u2013${st}`;xt("limit",q==="HTTP"?`HTTP ${lt}`:`${lt} ${q}`)}else st!==void 0&&xt("limit",q==="HTTP"?`Warning above ${st}`:`Limit ${st} ${q}`);let ft=ot===void 0?void 0:xt("scale","0");if(ft&&ot!==void 0){if(ft.setAttribute("aria-hidden","true"),ft.dataset.max=Ae(ot,q),U!==void 0&&U>=0&&U<=ot){let lt=t.createElement("span");lt.dataset.lower="",lt.style.setProperty("--lower",`${U/ot*100}%`),ft.append(lt)}st!==void 0&&st>=0&&st<=ot&&(ft.dataset.threshold="",ft.style.setProperty("--threshold",`${st/ot*100}%`))}let Te=xt("source",z.binding.key+" \\xB7 "),Qt=t.createElement("time");Qt.textContent="Awaiting sample",Te.append(Qt),Te.style.cssText="display:block;color:"+n.muted+";font:12px/1.6 monospace;overflow-wrap:anywhere";function ze(){let{state:lt,ageSeconds:ce,value:Mt}=z;if(z.observedAt!==void 0){let Wt=new Date(z.observedAt).toISOString();Qt.dateTime=Wt,Qt.title=Wt,Qt.textContent=Wt.slice(0,10)+" "+Wt.slice(11,23)+" UTC"}Et.dataset.reading=lt,Et.style.color=nr(z,n),br.textContent=or[lt]+(lt==="stale"?` \\xB7 ${ce}s old`:""),Hr.hidden=Ft.hidden=Mt===void 0,de.data=String(Mt??""),ft&&ot!==void 0&&(Mt===void 0||lt==="stale"||Mt<0||Mt>ot?ft.hidden=!0:(ft.hidden=!1,ft.style.setProperty("--level",`${Mt/ot*100}%`)))}l.set(z,ze),ze(),S.append(Et)}let Ht=new Map,yt=new Map(e.nodes.map(z=>[z.id,z.label]));function vt(z,nt){let q=t.createElement("button");return q.textContent=z,q.type="button",q.style.cssText=`border:1px solid ${n.muted};border-radius:3px;color:${n.trace};background:${n.board};padding:6px 10px;min-height:36px;font:600 13px/1.4 Arial,sans-serif;cursor:pointer;max-width:100%;overflow-wrap:anywhere;white-space:normal`,q.onclick=()=>{!f&&o.parentNode&&q.parentNode===x&&nt()},x.append(q),q}function Ee(z){Z(z),i.get(z).focus({preventScroll:!0}),it(z)}function se(z,nt){vt(z,()=>Ee(nt))}let le=new Set;function Qe(z){let nt=i.get(z);nt.dataset.connected="",le.add(nt)}function fr(z){let nt=Vt(e,z);for(let q of nt.nodes)q.id!==z&&Qe(q.id);for(let q of nt.edges)Qe(q.id)}function hr(z){if(a.hasDetail(z)){let U=vt(ne(a.detailTitle?.(z)),()=>a.enter(z));U.style.background=n.trace,U.style.color=n.board}let nt=Vt(e,z),q=new Map;function st(U){let ot=U.label??U.id;return U.from===U.to?"Loop \\xB7 "+ot:(U.from===z?"To "+yt.get(U.to):"From "+yt.get(U.from))+" \\xB7 "+ot}for(let U of nt.edges){let ot=st(U);q.set(ot,(q.get(ot)??0)+1)}for(let U of nt.edges){if(U.id===z){se("From "+yt.get(U.from)+" \\xB7 "+U.from,U.from),se("To "+yt.get(U.to)+" \\xB7 "+U.to,U.to);return}let ot=st(U);se(q.get(ot)>1?ot+" \\xB7 "+U.id:ot,U.id)}}function mr(){if(s!==null){hr(s);let nt=s,{saveTarget:q}=a;q&&vt("Save highlighted SVG",()=>q(nt));let st=vt("Clear selection",K);st.style.color=n.muted,st.style.borderColor="transparent",st.style.background="transparent",st.style.textDecoration="underline",st.style.textUnderlineOffset="3px"}x.style.marginTop=x.childElementCount?"12px":"0";let z=s===null?void 0:Ht.get(s);H.textContent=z?.name??"Select a component or connection",V.textContent=z?.description??""}function gr(){for(let z of le)delete z.dataset.connected;le.clear(),l.clear(),S.replaceChildren(),x.replaceChildren(),s!==null&&fr(s),T?T.render(s):mr();for(let z of s===null?[]:m.byTarget.get(s)??[])pt(z)}return{items:Ht,links:x,inspect:gr}}function Z(g){if(!(f||s===g)){if(g!==null&&!i.has(g))throw new RangeError(`Unknown target ${g}`);s!==null&&i.get(s).setAttribute("aria-pressed","false"),s=g,g!==null&&(i.get(g).setAttribute("aria-pressed","true"),j(g)),C(),a.onSelect(g)}}function j(g){!a.compact||u===g||(u!==null&&i.get(u)?.setAttribute("tabindex","-1"),u=g,i.get(g)?.setAttribute("tabindex","0"))}let{labels:I,nodes:R,edges:et}=Yo(y),F=_o({diagram:e,compact:!!a.compact,anchor:()=>p,reveal:g=>{i.get(g).focus(),it(g)}});function W(g,S,E){if(!(g.altKey||g.ctrlKey||g.metaKey)){if(F(S,g.key)){g.preventDefault();return}g.key==="Escape"&&s!==null&&(g.stopPropagation(),Z(null)),(g.key==="Enter"||g.key===" ")&&(g.preventDefault(),g.repeat||E(g.shiftKey,!0))}}function D(g,S,E){if(g.dataset.detail="",!a.compact){let x=t.createElementNS(Zt,"path");x.setAttribute("d","M33 -43h13v13M46 -43l-12 12"),x.setAttribute("stroke",n.text),x.setAttribute("stroke-width","2"),x.setAttribute("fill","none"),g.append(x),g.setAttribute("aria-keyshortcuts","Enter Space Shift+Enter"),g.setAttribute("aria-description",(E+" Press Shift and Enter to inspect this service in place.").trim());return}let H=a.detailTitle?.(S),V=Go(t,n,ne(H));V.addEventListener("click",x=>{x.stopPropagation(),a.enter(S)},{signal:b.signal}),V.addEventListener("dblclick",x=>x.stopPropagation(),{signal:b.signal}),g.append(V),g.setAttribute("aria-keyshortcuts","Enter Space"),g.setAttribute("aria-description",`${E} Press Enter to inspect. Press Enter again to explore inside ${H??"its nested diagram"}.`.trim())}function Y(g,S,E){let H=(x,T)=>{if(a.compact){if(!x&&(T&&s===S)&&E&&a.enter(S))return;Z(S);return}!x&&E&&a.enter(S)||Z(S===s?null:S)},V=b.signal;g.addEventListener("click",x=>H(x.shiftKey,!1),{signal:V}),g.addEventListener("keydown",x=>W(x,S,H),{signal:V}),a.compact&&(g.addEventListener("dblclick",()=>E&&a.enter(S),{signal:V}),g.addEventListener("focus",()=>{j(S),g.hasAttribute("data-node")&&(p=S),c(S)},{signal:V}),g.addEventListener("blur",()=>c(null),{signal:V}),g.addEventListener("pointerenter",()=>c(S),{signal:V}),g.addEventListener("pointerleave",()=>c(null),{signal:V}))}function tt(g,S,E,H,V){B.set(S,{name:E,description:H}),i.set(S,g),g.setAttribute("role","button"),g.setAttribute("tabindex",a.compact?"-1":"0"),g.setAttribute("aria-pressed","false"),H&&!g.hasAttribute("data-edge")&&g.setAttribute("aria-description",H);let x=a.hasDetail(S);x&&(D(g,S,H),E+=" \\xB7 "+ne(a.detailTitle?.(S))),g.hasAttribute("data-edge")&&H&&(E+=" \\xB7 "+H),g.setAttribute("aria-label",E),Y(g,S,x),rt(g,S,E,x,V)}function rt(g,S,E,H,V){let x=m.byTarget.get(S)?.[0];if(!x)return;let T=g.querySelector("title"),_=g.hasAttribute("data-node")?g.querySelector("text").textContent:null,K=g.getAttribute("aria-description")??"",ut=pt=>{g.dataset.state=pt.state;let Ht=`${E} \\xB7 ${rr(pt)}`;T.textContent=Ht;let yt=qo(pt);if(_?(g.setAttribute("aria-label",`${_} ${yt} \\xB7 ${S}${H?" \\xB7 "+ne(a.detailTitle?.(S)):""}`),g.setAttribute("aria-description",`${rr(pt)} ${K}`.trim())):g.setAttribute("aria-label",Ht),V){V.textContent=yt,V.setAttribute("fill",nr(pt,n));let vt=g.hasAttribute("data-edge");yt.length>(vt?8:15)?(V.setAttribute("textLength",vt?"62":"110"),V.setAttribute("lengthAdjust","spacingAndGlyphs")):V.removeAttribute("textLength")}};d.set(S,ut),ut(x)}e.nodes.forEach((g,S)=>{let E=R[S],H=t.createElementNS(Zt,"rect");H.setAttribute("x","-55"),H.setAttribute("y","-55"),H.setAttribute("width","110"),H.setAttribute("height","151"),H.setAttribute("fill",n.text),H.setAttribute("fill-opacity","0.05"),H.setAttribute("stroke",n.muted),H.setAttribute("opacity","0");let V=t.createElementNS(Zt,"path");V.dataset.corners="",V.setAttribute("d",xe),V.setAttribute("fill","none"),V.setAttribute("stroke",n.text),V.setAttribute("stroke-width","2.5"),V.setAttribute("opacity","0"),E.querySelector("title").after(H,V),tt(E,g.id,`${g.label} \\xB7 ${g.id}`,g.description??"",E.querySelectorAll("text")[1])});let O=new Map(Array.from(y.querySelectorAll("[data-delivery]"),g=>[g.dataset.delivery,g]));e.edges.forEach((g,S)=>{let E=et[S],H=I.get(g.id),V=E.querySelector("path").cloneNode();V.setAttribute("stroke","transparent"),V.setAttribute("stroke-width","24"),V.setAttribute("vector-effect","non-scaling-stroke"),E.append(V);let x=O.get(g.id);x&&ni(x,E,H,b.signal),H&&at(g,E,H),(g.kind==="stream"||g.kind==="replication")&&(E.dataset.twin=""),a.compact&&(E.dataset.flow=Wa(e,g));let T=H;H&&g.label&&L.has(g.id)&&(T=t.createElementNS(Zt,"tspan"),T.setAttribute("x",H.getAttribute("x")),T.setAttribute("dy","26"),H.append(T)),tt(E,g.id,`${g.from} ${mt(g)} ${g.to}`,[g.label,g.bundle,g.annotation,g.kind,g.waypoint,g.id].filter(Boolean).join(" \\xB7 "),T)});function at(g,S,E){let H=t.createElementNS(Zt,"g"),V=t.createElementNS(Zt,"rect"),x=Math.max(68,Pt(g)+8);V.setAttribute("x",String(Number(E.getAttribute("x"))-x/2)),V.setAttribute("y",String(Number(E.getAttribute("y"))-16)),V.setAttribute("width",String(x)),V.setAttribute("height",g.label&&(L.has(g.id)||g.annotation||g.span||g.metric)?"52":"24"),V.setAttribute("fill","transparent"),H.dataset.edgeLabel=g.id,H.toggleAttribute("data-marked",!!g.marker),E.removeAttribute("data-edge-label"),E.replaceWith(H),H.append(V,E),M.set(g.id,H);let T=b.signal;H.addEventListener("click",()=>{S.focus({preventScroll:!0}),Z(a.compact||s!==g.id?g.id:null)},{signal:T}),a.compact&&(H.addEventListener("pointerenter",()=>c(g.id),{signal:T}),H.addEventListener("pointerleave",()=>c(null),{signal:T}))}function it(g=s){let S=g===null?void 0:i.get(g);if(f||!S)return!1;let E=S.getBBox(),H=g===null?void 0:I.get(g),V=H?Number(H.getAttribute("x")):S.hasAttribute("data-node")?S.transform.baseVal.getItem(0).matrix.e:E.x+E.width/2,x=H?Number(H.getAttribute("y")):S.hasAttribute("data-node")?S.transform.baseVal.getItem(0).matrix.f:E.y+E.height/2;return w.scrollTop=(x-y.viewBox.baseVal.y)*y.clientHeight/y.viewBox.baseVal.height-w.clientHeight/2,w.scrollLeft=V*y.clientWidth/y.viewBox.baseVal.width-w.clientWidth/2,!0}let{pulse:$,clearPulses:P}=Jo(t,n,i,()=>f),N=[...e.nodes].sort((g,S)=>g.at[1]-S.at[1]||g.at[0]-S.at[0])[0];return N&&j(N.id),C(),{diagram:e,root:o,stage:Q,viewport:w,svg:y,controls:i,layer:a.layer??"map",traceId:void 0,labelGroups:M,live:L,preview:h,get rover(){return u},center:it,fitWidth:v,clearPulses:P,pulse:$,get selected(){return s},select:Z,update:m.update,destroy(){if(!f){f=!0,k.replaceChildren(),P(),m.stop(),b.abort();for(let g of o.getAnimations({subtree:!0}))g.cancel();o.remove()}}}}function Uo(t="mission-control"){if(t!=="manual"&&t!=="mission-control")throw new TypeError("Unknown Relay theme");return t}function nr(t,e){return t.state==="warning"?e.warning:t.state==="nominal"?e.trace:e.muted}function ne(t){return t?"Explore inside "+t:"Explore inside"}function Ct(t,e,a){let r=t.createElementNS(Zt,e);for(let[n,o]of Object.entries(a))r.setAttribute(n,o);return r}function Go(t,e,a){let r=Ct(t,"g",{"data-open":"",transform:"translate(36 -30)"}),n=Ct(t,"g",{"data-badge":""}),o=Ct(t,"title",{});return o.textContent=a,n.append(Ct(t,"circle",{cx:"16",cy:"-16",r:"16",fill:"transparent"}),Ct(t,"circle",{"data-disc":"",cx:"16",cy:"-16",r:"11",fill:e.background,stroke:e.shade,"stroke-width":"1.25"}),Ct(t,"path",{"data-arrow":"",d:"M11.5 -11.5l9 -9M14.5 -20.5h6v6",fill:"none",stroke:e.muted,"stroke-width":"2.4","stroke-linecap":"round","stroke-linejoin":"round"})),r.append(o,n),r}function Yo(t){let e=new Map(Array.from(t.querySelectorAll("[data-edge-label]"),n=>[n.dataset.edgeLabel,n])),a=t.querySelectorAll("[data-node]"),r=t.querySelectorAll("[data-edge]");return{labels:e,nodes:a,edges:r}}function Ko(t,e,a){let r=new Set,n=new Map,o=null;function i(d){o!==null&&a.get(o)?.removeAttribute("data-preview"),o=d!==null&&a.has(d)?d:null,o!==null&&a.get(o).setAttribute("data-preview","")}function l(d){for(let u of r)u.removeAttribute("data-related");if(r.clear(),t.toggleAttribute("data-hovering",d!==null),d===null)return;let s=Vt(e,d);for(let u of[...s.nodes,...s.edges])for(let p of[a.get(u.id),n.get(u.id)])p&&(p.setAttribute("data-related",""),r.add(p))}return{labelGroups:n,preview:i,relate:l}}function Xo(t,e,a){let[r,n]=e.at,o=a==="ArrowLeft"||a==="ArrowRight",i=a==="ArrowLeft"||a==="ArrowUp"?-1:1,l=1/0,d;for(let s of t.nodes){let u=s.at[0]-r,p=s.at[1]-n,f=i*(o?u:p);if(f<=0)continue;let b=Math.abs(o?p:u),M=f+2*b;M<l&&(l=M,d=s.id)}return d}function _o({diagram:t,compact:e,anchor:a,reveal:r}){function n(l){return l===void 0?!1:(r(l),!0)}function o(l,d){let s=t.nodes.find(p=>p.id===l);if(s)return n(Xo(t,s,d));let u=t.edges.find(p=>p.id===l);return!u||!["ArrowLeft","ArrowRight"].includes(d)?!1:n(d==="ArrowLeft"?u.from:u.to)}function i(l,d){let s=t.nodes.some(b=>b.id===l)?l:a(),u=t.edges.filter(b=>b.from===s||b.to===s);if(!u.length)return!1;let p=u.findIndex(b=>b.id===l),f=p<0?d>0?0:u.length-1:p+d;return n(u[(f+u.length)%u.length].id)}return function(d,s){return s==="Home"||s==="End"?n(t.nodes.at(s==="Home"?0:-1)?.id):s.startsWith("Arrow")?o(d,s):e&&(s==="]"||s==="[")?i(d,s==="]"?1:-1):!1}}function Jo(t,e,a,r){let n=new Map;function o(){for(let l of n.values())l()}function i(l){let d=a.get(l);if(r()||!d?.hasAttribute("data-edge"))return!1;if(n.has(l))return!0;let s=d.querySelector("path").cloneNode();s.setAttribute("stroke",e.text),s.setAttribute("stroke-width","4"),s.setAttribute("pointer-events","none"),s.setAttribute("pathLength","100"),d.append(s);let u=t.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;u||s.setAttribute("stroke-dasharray","12 100");let p=s.animate(u?[{opacity:1},{opacity:1}]:[{strokeDashoffset:"12"},{strokeDashoffset:"-100"}],{duration:750}),f=()=>{p.onfinish=p.oncancel=null,s.remove(),n.delete(l)};return p.onfinish=p.oncancel=f,n.set(l,()=>{f(),p.cancel()}),!0}return{pulse:i,clearPulses:o}}function ti(t,e,a){t.dataset.relay="",t.setAttribute("aria-label",e.title),t.style.cssText=`background:${a.background};color:${a.text};font:14px/1.5 Arial,sans-serif`,t.style.setProperty("--relay-focus",a.accent),t.style.setProperty("--relay-warning",a.warning),t.style.setProperty("--relay-muted",a.muted),t.style.setProperty("--relay-text",a.text),t.style.setProperty("--relay-grid",a.grid),t.style.setProperty("--relay-trace",a.trace),t.style.setProperty("--relay-board",a.board),t.style.setProperty("--relay-header",a.header),t.style.setProperty("--relay-background",a.background),t.style.setProperty("--relay-shade",a.shade)}function ei(t,e,a){if(!a)return e;let r=t.createElement("div");return r.dataset.stage="",r.append(e),r}function ai(t,e){let a=t.createElement("style");return a.textContent=Ra+`\n    @container (max-width:640px) { [data-relay-path] [data-counts] { display:none } }\n    @container (max-width:540px) {\n      [data-relay-path] [aria-current] ~ :is(button,select) { order:1 }\n      [data-relay-path] select { flex:1 1 144px }\n    }\n    @container (max-width:300px) {\n      [data-relay-path] [data-identifier] { display:none }\n      [data-relay-path] [aria-current] ~ :is(button,select) { padding-inline:4px !important }\n    }\n    /* SVG titles are tooltips. The interactive groups carry their own accessible names. */\n    [data-relay] [role=button] > title { display:none }\n    [data-relay] [role=button], [data-relay] [data-edge-label] { cursor:pointer }\n    [data-relay-path] :focus-visible, [data-relay] :focus-visible { outline:3px solid var(--relay-focus);outline-offset:2px }\n    @media (forced-colors:active) {\n      [data-relay] [aria-pressed=true] {outline:2px dashed Highlight}\n      [data-relay-path] :focus-visible, [data-relay] :focus-visible {outline:3px solid CanvasText}\n    }\n    [data-relay] [data-node]:is(:hover,[aria-pressed=true]) > rect { opacity:1 }\n    [data-relay] [data-node]:is([aria-pressed=true],[data-state=warning]) > [data-corners] { opacity:1 }\n    [data-relay] [data-node]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > [data-corners] {opacity:1;stroke:var(--relay-focus);stroke-width:1.75}\n    [data-relay] [data-node][data-state=warning] > [data-corners] { stroke:var(--relay-warning) }\n    [data-relay] [data-limit] { color:var(--relay-muted);margin-inline-start:.6em }\n    [data-relay] [data-scale]:not([hidden]) {\n      display:block;position:relative;height:8px;margin:10px 0 23px;\n      font:11px/34px monospace;letter-spacing:0;\n      background:\n        repeating-linear-gradient(to right,transparent 0 calc(5% - 1px),${e.header} calc(5% - 1px) 5%),\n        linear-gradient(to right,currentColor var(--level),var(--relay-grid) var(--level));\n    }\n    [data-relay] [data-threshold]::before, [data-relay] [data-lower]::before {\n      content:"";position:absolute;left:var(--threshold);top:-4px;\n      height:16px;border-left:2px solid var(--relay-text);box-shadow:0 0 0 1px ${e.background}\n    }\n    [data-relay] [data-lower]::before { left:var(--lower) }\n    [data-relay] [data-scale]::after {\n      content:attr(data-max);position:absolute;right:0;top:11px;\n      font:11px monospace;letter-spacing:0;text-transform:none;color:var(--relay-muted)\n    }\n    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) {fill:var(--relay-focus)}\n    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > rect {stroke:var(--relay-focus)}\n    [data-relay] [data-edge]:is([data-connected]:where(:not([data-faded])),[data-dependency]) > path:nth-of-type(2) {stroke:var(--relay-focus);stroke-width:3}\n    [data-relay] [data-edge]:is(:hover,[aria-pressed=true]) > path:nth-of-type(2) { stroke-width:4 }\n    [data-relay] [data-edge][aria-pressed=true] > rect {stroke-width:3}\n    [data-relay] [data-edge][aria-pressed=true] > path:first-of-type {stroke-width:9}\n  `,a}function ri(t,e,a,r){let n=t.ownerDocument.createElement("div");n.style.overflowX="auto",n.innerHTML=Rt(e,a,r);let o=n.querySelector("svg");o.setAttribute("role","group"),o.style.cssText="display:block;width:100%;height:auto",t.toggleAttribute("data-compact",!!a.compact),a.compact&&(n.dataset.viewport="");let i=Math.min(o.viewBox.baseVal.width,Math.max(760,o.viewBox.baseVal.width*.85))+"px";function l(d){t.toggleAttribute("data-fit",d),o.style.setProperty("min-width",d?"0":i,d?"important":"")}return l(!1),{viewport:n,svg:o,fitWidth:l}}function ni(t,e,a,r){function n(o){t.toggleAttribute("data-branch-hover",o)}for(let o of[e,a])o?.addEventListener("pointerenter",()=>n(!0),{signal:r}),o?.addEventListener("pointerleave",()=>n(!1),{signal:r});e.addEventListener("focus",()=>n(!0),{signal:r}),e.addEventListener("blur",()=>n(!1),{signal:r})}var sr="relay.theme";function oi(t){return t==="manual"||t==="mission-control"}function Se(t){try{let e=t?.localStorage.getItem(sr);return oi(e)?e:void 0}catch{return}}function lr(t,e){try{t?.localStorage.setItem(sr,e)}catch{}}function Ce(t){return t?.matchMedia?.("(prefers-color-scheme: light)")?.matches?"manual":"mission-control"}var oe=new WeakMap,ii=["data-fit","data-framed","data-auto-frame","data-detail-level"];function si(t,e){return e.themeToggle?(e.explorer==="links"&&t?Ze(t.location.hash)?.theme:void 0)??Se(t)??e.theme??Ce(t):e.theme??"mission-control"}function cr(t,e,a={}){let r=t.ownerDocument.defaultView,o=!!a.themeToggle&&!a.theme&&!Se(r)?r?.matchMedia?.("(prefers-color-scheme: light)"):void 0,i=si(r,a),l=!1,d=!1,s={...a,onSelect:(c,m)=>{l||a.onSelect?.(c,m)},onNavigate:c=>{l||a.onNavigate?.(c)}};function u(c){let m=a.themeToggle?()=>p(li(i),!0):void 0;return pi(t,e,{...s,theme:i},m,c)}function p(c,m){if(d||c===i)return;m&&(lr(r,c),o?.removeEventListener("change",f));let L=M.capture();l=!0;try{M.display.destroy(),i=c,M=u(L)}finally{l=!1}m&&M.focusTheme()}function f(){p(Ce(r),!1)}let b=oe.get(t),M=u();b?.destroy(),o?.addEventListener("change",f);let h={get diagramId(){return M.display.diagramId},get path(){return M.display.path},get selected(){return M.display.selected},exportSvg:c=>M.display.exportSvg(c),center:c=>M.display.center(c),clearPulses:()=>M.display.clearPulses(),select:c=>M.display.select(c),open:c=>M.display.open(c),back:()=>M.display.back(),pulse:c=>M.display.pulse(c),update:c=>M.display.update(c),updateMany:c=>M.display.updateMany(c),destroy(){d||(d=!0,o?.removeEventListener("change",f),M.display.destroy(),oe.get(t)===h&&oe.delete(t))}};return oe.set(t,h),h}function li(t){return t==="manual"?"mission-control":"manual"}function di(t){let e={};for(let a of ii)e[a]=t.root.getAttribute(a);return{selected:t.selected,layer:t.layer,traceId:t.traceId,style:t.svg.style.cssText,attributes:e,left:t.viewport.scrollLeft,top:t.viewport.scrollTop}}function ci(t,e){t.layer=e.layer,t.svg.style.cssText=e.style;for(let[a,r]of Object.entries(e.attributes))r===null?t.root.removeAttribute(a):t.root.setAttribute(a,r)}function dr(t,e){e&&(t.viewport.scrollLeft=e.left,t.viewport.scrollTop=e.top)}function pi(t,e,a,r,n){let{theme:o="mission-control",onSelect:i,onNavigate:l}=a,d=t.ownerDocument,s=d.createElement("div"),u=d.createElement("nav");u.setAttribute("aria-label","Diagram path"),s.style.overflow="clip";let p=ui(e,a),f=new Map,b=new Map,M=[],h,c,m=!1,L;function w(H){return V=>{let x=H.nodes.find(T=>T.id===V)?.detail;return x===void 0?void 0:p.get(x)?.diagram.title}}function y(){for(let{diagram:H,bindings:V=[]}of p.values()){let x=o==="manual"&&!a.manualTelemetry?[]:V,T=new Set(H.nodes.filter(K=>K.detail&&K.detail!==H.id&&p.has(K.detail)).map(K=>K.id)),_=ir(d,H,{theme:o,...a.glyphs?{glyphs:a.glyphs}:{},bindings:x,compact:!!a.explorer,layer:a.layer??"map",hasDetail:K=>T.has(K),detailTitle:w(H),enter:at,...a.showNavigator&&!a.explorer?{saveTarget:et}:{},onSelect:K=>{let ut=f.get(H.id);ut?.traceId&&H.edges.find(pt=>pt.id===K)?.span?.traceId!==ut.traceId&&(ut.traceId=void 0),h?.update(),i?.(K,H.id)}});f.set(H.id,_),a.explorer&&Ye(_),x.forEach(({key:K,unit:ut},pt)=>{let Ht=b.get(K)??{unit:ut,targets:new Set};if(Ht.unit!==ut)throw new X(H.id,`bindings[${pt}].unit`,"inconsistent units for the same key");Ht.targets.add(_),b.set(K,Ht)})}}y();let v=ct[o],{mark:Q,title:B,counts:k,identifier:C,picker:A,fit:Z,save:j}=fi(d,u,v),I=a.explorer?Mi(d,s,u,v,o):void 0,R;function et(H,V={}){let x=d.createElement("a"),T=N.exportSvg(H===void 0?V:{...V,target:H}),_=URL.createObjectURL(new Blob([T],{type:"image/svg+xml;charset=utf-8"})),K=H===void 0?c.diagram.id:c.diagram.id+"-"+H;x.href=_,x.download=(K.replace(/[^a-zA-Z0-9_-]+/g,"-")||"diagram")+".svg",x.click(),setTimeout(()=>URL.revokeObjectURL(_),1e3)}function F(){Z.hidden=!c.root.hasAttribute("data-fit")&&c.viewport.scrollWidth<=c.viewport.clientWidth}function W(){if(!a.showNavigator||a.explorer)return;let H=new WeakMap;R=new ResizeObserver(()=>{F();let x=c.viewport,T=H.get(x),_=x.clientWidth;H.set(x,_),T!==void 0&&T!==_&&!Z.hidden&&!c.root.hasAttribute("data-fit")&&c.center()}),A.setAttribute("aria-label","Find component or link"),Z.type="button",Z.textContent="Fit",Z.setAttribute("aria-label","Fit diagram to width"),Z.setAttribute("aria-pressed","false"),Z.title="Fit diagram to width";let V=`border:1px solid ${v.muted};border-radius:2px;background:${v.board};color:${v.text};font:600 12px Arial,sans-serif;cursor:pointer;min-height:36px;padding:4px 8px`;A.style.cssText=V+";max-width:min(100%,196px);min-width:0",Z.style.cssText=V,j.style.cssText=V,j.type="button",j.textContent="Save SVG",j.title="Save this diagram without live readings",j.onclick=()=>et(),A.onchange=()=>{let x=A.value;A.selectedIndex=0,x&&(c.select(x),c.center(x))},Z.onclick=()=>{let x=Z.getAttribute("aria-pressed")!=="true";Z.setAttribute("aria-pressed",String(x)),Z.style.background=x?v.trace:v.board,Z.style.color=x?v.background:v.text,c.fitWidth(x),F(),x||c.center()}}W();function D(){u.replaceChildren(Q),M.forEach(({view:H},V)=>{let x=d.createElement("button");x.type="button",x.dataset.crumb="",x.textContent=H.diagram.title,x.title="Back to "+H.diagram.title,x.onclick=()=>it(V);let T=d.createElement("span");T.dataset.separator="",T.setAttribute("aria-hidden","true"),T.textContent="\\u203A",u.append(x,T)}),B.textContent=c.diagram.title,B.title=c.diagram.title+" \\xB7 "+c.diagram.id,u.append(B)}function Y(){u.replaceChildren(),M.length||u.append(Q),M.forEach(({view:H},V)=>{let x=d.createElement("button");x.type="button",x.style.cssText=`padding:6px 0;max-width:100%;overflow-wrap:anywhere;white-space:normal;background:none;border:0;color:${v.trace};font:inherit;cursor:pointer`,x.textContent="\\u2039 "+H.diagram.title,x.onclick=()=>it(V),u.append(x)}),B.textContent=c.diagram.title,k.textContent=we(c.diagram),C.textContent=c.diagram.id,u.append(B),a.showNavigator?(hi(d,A,c),c.fitWidth(Z.getAttribute("aria-pressed")==="true"),R?.disconnect(),R?.observe(c.viewport),u.append(A,Z,j)):u.append(k),u.append(C),s.replaceChildren(u,c.root)}function tt(H){if(c?.clearPulses(),c=H,!I){Y();return}D(),I.place(h,c.root),h?.changed()}function rt(H,V,x){if(d.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches)return;let T=c.viewport.getBoundingClientRect(),_=`${H-T.left}px ${V-T.top}px`;c.viewport.animate([{transform:`scale(${x})`,transformOrigin:_,opacity:.35},{transform:"scale(1)",transformOrigin:_,opacity:1}],{duration:300,easing:"cubic-bezier(.2,.8,.2,1)"})}function O(H,V){if(m)return!1;let x=c.diagram.nodes.find(K=>K.id===H)?.detail,T=x&&f.get(x);if(!T||T===c||M.some(K=>K.view===T))return!1;let _=c.controls.get(H).getBoundingClientRect();return M.push({view:c,node:H,left:c.viewport.scrollLeft,top:c.viewport.scrollTop}),tt(T),V&&(u.querySelectorAll("button")[M.length-1].focus({preventScroll:!0}),rt(_.x+_.width/2,_.y+_.height/2,.2)),l?.(c.diagram.id),!0}function at(H){return O(H,!0)}function it(H,V=!0){if(m||H<0||H>=M.length)return!1;let{view:x,node:T,left:_,top:K}=M[H];if(M.length=H,tt(x),x.root.hasAttribute("data-fit")?x.viewport.scrollLeft=0:x.viewport.scrollLeft=_,x.viewport.scrollTop=K,V){let ut=x.controls.get(T);ut.focus({preventScroll:!0});let pt=ut.getBoundingClientRect();rt(pt.x+pt.width/2,pt.y+pt.height/2,1.8)}return l?.(c.diagram.id),!0}function $(H){if(m||!H)return!1;let V=!1;for(let x of b.get(H.key)?.targets??[])x.update(H)&&(V=!0);return V}let P=a.glyphs,N={get path(){return[...M.map(({view:H})=>H.diagram.id),c.diagram.id]},exportSvg(H={}){return Ea(c.diagram,{...P?{glyphs:P}:{},layer:c.layer,...c.traceId&&!H.target?{traceId:c.traceId}:{},...H,theme:H.theme??o})},center(H){return c.center(H)},clearPulses(){c.clearPulses()},get selected(){return c.selected},get diagramId(){return c.diagram.id},select(H){c.select(H)},open:at,back(){return it(M.length-1)},pulse(H){return c.pulse(H)},update:$,updateMany(H){if(m)return 0;let V=0;for(let x of H)$(x)&&V++;return V},destroy(){if(!m){m=!0;for(let H of f.values())H.destroy();u.replaceChildren(),R?.disconnect(),A.onchange=Z.onclick=j.onclick=null,s.onkeydown=null,h?.destroy(),s.remove(),L?.()}}};function g(){let H=new Map;for(let[V,x]of f)H.set(V,di(x));for(let V of M){let x=H.get(V.view.diagram.id);x.left=V.left,x.top=V.top}return{stack:M.map(V=>V.node),views:H,explorer:h?.capture()}}function S(H){h?.pause();for(let[V,x]of H.views){let T=f.get(V);T&&(ci(T,x),x.selected!==null&&T.controls.has(x.selected)&&T.select(x.selected),T.traceId=x.traceId)}for(let V of H.stack)if(dr(c,H.views.get(c.diagram.id)),!O(V,!1))break;dr(c,H.views.get(c.diagram.id)),h?.apply(H.explorer)}function E(){s.onkeydown=H=>{H.key==="Escape"&&!s.querySelector("dialog[open]")&&N.back()},c=f.get(e.id),I||tt(c);try{return b.size&&(L=a.source?.subscribe($)),t.replaceChildren(s),I&&(h=tr(N,f,e.id,v,{links:a.explorer==="links",glyphs:a.glyphs,inspector:!!a.inspector,download:a.showNavigator?et:void 0,theme:r?{current:o,toggle:r}:void 0,restoring:{open:H=>O(H,!1),back:()=>it(M.length-1,!1)}}),tt(c),n?S(n):h.restore?.()),{display:N,capture:g,focusTheme:()=>h?.focusTheme()}}catch(H){throw N.destroy(),H}}return E()}function ui(t,e){let a=new Map;for(let{diagram:r,bindings:n=[]}of[{diagram:t,bindings:e.bindings},...e.details??[]]){let o=kt(r);if(a.has(o.id))throw new RangeError(`Duplicate diagram ID: ${o.id}`);a.set(o.id,{diagram:o,bindings:n})}return a}function Mi(t,e,a,r,n){e.dataset.relayWorkspace="",e.dataset.relayTheme=n,e.style.overflow="visible",Na(e,r),a.style.cssText="";let o=t.createElement("div");o.dataset.header="";let i=t.createElement("div");return i.dataset.workspaceBody="",i.style.overflow="clip",{place(l,d){o.replaceChildren(a,...l?[l.bar]:[]),i.replaceChildren(...l?[l.sidebar]:[],d),(e.firstChild!==o||o.nextSibling!==i)&&e.replaceChildren(o,i)}}}function fi(t,e,a){e.dataset.relayPath="",e.style.cssText=`\n    display:flex;align-items:center;gap:8px clamp(6px,1vw,14px);flex-wrap:wrap;\n    padding:9px clamp(8px,2vw,16px);min-height:30px;box-sizing:content-box;\n    background:${a.header};color:${a.text};border-bottom:1px solid ${a.grid};\n    font:13px monospace;overflow-wrap:anywhere;container-type:inline-size\n  `,e.style.setProperty("--relay-focus",a.accent);let r=t.createElement("i");r.style.cssText=`flex:none;width:21px;height:16px;transform:skewX(-20deg);\n    background:linear-gradient(90deg,${a.stripe} 5px,transparent 5px 8px,${a.accent} 8px 13px,transparent 13px 16px,${a.gold} 16px)`;let n=t.createElement("strong");n.setAttribute("aria-current","page"),n.style.cssText="font:700 17px Arial,sans-serif;margin-right:auto;min-width:0;max-width:100%";let o=t.createElement("span");o.dataset.counts="",o.style.cssText=`font:11px monospace;color:${a.muted}`;let i=t.createElement("span");i.dataset.identifier="",i.style.cssText=`font:bold 12px monospace;padding:6px 9px;\n    background:${a.text};color:${a.background};clip-path:polygon(0 0,100% 0,100% 100%,5px 100%,0 calc(100% - 5px))`;let l=t.createElement("select"),d=t.createElement("button"),s=t.createElement("button");return{mark:r,title:n,counts:o,identifier:i,picker:l,fit:d,save:s}}function hi(t,e,a){let r=t.createElement("option");r.textContent="Find component or link",r.value="";let n=t.createElement("optgroup");n.label="Components",e.replaceChildren(r,n);for(let o of a.diagram.nodes){let i=t.createElement("option");i.value=o.id,i.textContent=o.label+" \\xB7 "+o.id,n.append(i)}if(a.diagram.edges.length){let o=t.createElement("optgroup");o.label="Connections";for(let i of a.diagram.edges){let l=t.createElement("option");l.value=i.id,l.textContent=[i.from+" \\u2192 "+i.to,i.label,i.id].filter(Boolean).join(" \\xB7 "),o.append(l)}e.append(o)}}var ie=document.querySelector("main"),Lt=JSON.parse(document.querySelector("#project").textContent);document.title=Lt.title;var pr=cr(ie,Lt,{...Lt.chosenTheme?{theme:Lt.chosenTheme}:{},explorer:"links",layer:Lt.layer,inspector:Lt.inspector,showNavigator:!0,themeToggle:!0,details:Lt.details.map(t=>({diagram:t}))});Lt.target!==void 0&&!location.hash.startsWith("#relay=")&&(pr.select(Lt.target),pr.center());var ur=new ResizeObserver(([t])=>{ie.style.setProperty("--relay-header-height",t.target.offsetHeight+"px")});function Mr(){let t=ie.querySelector("[data-header]");t&&(ur.disconnect(),ur.observe(t))}new MutationObserver(Mr).observe(ie,{childList:!0});Mr();})();\n'}</script></body></html>`;
}
var presets = {
  documentation: { theme: "manual", layer: "notes" },
  architecture: { theme: "manual", layer: "map" },
  interactive: { layer: "map" },
  presentation: { layer: "map" },
  operations: { theme: "mission-control", layer: "metrics" },
  investigation: { theme: "mission-control", layer: "metrics", inspector: true }
};
var presetNames = Object.keys(presets);
var layers = ["map", "notes", "metrics"];
function resolveOptions(options2) {
  if (options2.preset !== void 0 && !Object.hasOwn(presets, options2.preset)) {
    throw new Problem("ARGUMENT", "Unknown output preset.", "preset", presetNames);
  }
  const defaults = presets[options2.preset] ?? {};
  const layer = options2.layer ?? defaults.layer ?? "map";
  if (!layers.includes(layer)) {
    throw new Problem("ARGUMENT", "Choose map, notes or metrics.", "layer", layers);
  }
  return {
    ...options2,
    theme: options2.theme ?? defaults.theme,
    layer,
    inspector: defaults.inspector ?? false
  };
}
function render({ project, issues }, format, options2 = {}) {
  if (isPrint(options2)) {
    return printOutput(project, format, options2);
  }
  const {
    view: id2,
    target,
    theme: chosenTheme,
    direction,
    notes,
    layer,
    inspector
  } = resolveOptions(options2);
  const theme = chosenTheme ?? project.theme;
  if (format !== "svg" && (notes || direction !== void 0)) {
    throw new Problem(
      "ARGUMENT",
      "Use notes and direction only with SVG.",
      notes ? "notes" : "direction"
    );
  }
  if (direction !== void 0) {
    if (!["upstream", "downstream"].includes(direction)) {
      throw new Problem("ARGUMENT", "Choose upstream or downstream.", "direction", [
        "upstream",
        "downstream"
      ]);
    }
    if (!target) {
      throw new Problem("REQUIRED", "Supply a target for the dependency direction.", "target");
    }
  }
  const view = findView(project, id2);
  checkTarget(view, target);
  const output = format === "html" ? subtree(project, view) : view;
  const included = /* @__PURE__ */ new Set([view.id]);
  if (format === "html") {
    for (const detail of output.details) {
      included.add(detail.id);
    }
  }
  return {
    content: format === "html" ? html({ ...output, theme }, target, chosenTheme, layer, inspector) : renderSvg(view, { theme, target, direction, notes, layer }),
    issues: issues.filter((issue) => included.has(issue.diagram))
  };
}
function publication(project, { view, profile, width }) {
  const diagram2 = findView(project, view);
  try {
    return preparePublication(diagram2, {
      profile,
      width: width === void 0 ? void 0 : Number(width)
    });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new Problem(
        "ARGUMENT",
        error.message,
        error.message.includes("width") ? "width" : "profile"
      );
    }
    throw error;
  }
}
function printOutput(project, format, options2) {
  if (format !== "svg" || ["theme", "layer", "preset", "direction", "target", "notes"].some(
    (k) => options2[k] !== void 0
  )) {
    throw new Problem("ARGUMENT", "Use a print profile with SVG and a view only.", "profile");
  }
  const { svg, review } = publication(project, options2);
  return { content: svg, issues: review.issues, review };
}
function isPrint(options2) {
  return options2.profile !== void 0 || options2.width !== void 0;
}

// src/tools.mjs
import { statSync as statSync2 } from "node:fs";
import { join as join2 } from "node:path";

// src/edit.mjs
var connectionFields2 = [
  "kind",
  "fromPort",
  "toPort",
  "waypoint",
  "direction",
  "annotation",
  "marker",
  "bundle"
];
var actions = {
  broadcast: {
    description: "Publish one event to distinct receiving components. Choose a stable ID prefix.",
    required: ["from", "event", "targets", "id"],
    optional: []
  },
  annotate: {
    description: "Add or replace a short connection note.",
    required: ["id", "annotation"],
    optional: ["marker"]
  },
  bind: {
    description: "Attach a recorded metric or span to a link for offline inspection.",
    required: ["id"],
    optional: ["metric", "span"]
  },
  rename: {
    description: "Replace an ID in this view and keep its connections.",
    required: ["id", "name"],
    optional: []
  },
  layout: {
    description: "Set horizontal or vertical automatic placement.",
    required: ["direction"],
    optional: []
  },
  unpin: {
    description: "Return one component to automatic layout.",
    required: ["id"],
    optional: []
  },
  remove: {
    description: "Remove an isolated component or a connection.",
    required: ["id"],
    optional: []
  },
  detail: {
    description: "Open a new diagram from a parent. Give its first component an ID, label and symbol.",
    required: ["parent", "diagram", "title", "id", "label", "symbol"],
    optional: ["description"]
  },
  update: {
    description: "Change component fields or the label and endpoints of a link. The ID stays the same.",
    required: ["id"],
    optional: ["label", "symbol", "zone", "description", "at", "from", "to", ...connectionFields2]
  },
  connect: {
    description: "Connect components in flow order.",
    required: ["from", "to"],
    optional: ["id", "label", ...connectionFields2]
  },
  add: {
    description: "Add a component. Use from for an existing sender or to for an existing receiver. Use via for the link label.",
    required: ["id", "label", "symbol"],
    optional: ["zone", "description", "at", "from", "to", "via"]
  }
};
function single({ id: id2, title, node, symbol, label }) {
  return { version: "1.0", id: id2, title, nodes: [{ id: node, symbol, label }], edges: [] };
}
function edit(source, action, args, resolved) {
  validateEdit(action, args);
  const next = structuredClone(source);
  const { view: target, ...fields } = args;
  const view = findView(next, target);
  const before = findView(resolved, target);
  if ((action === "add" || action === "connect") && fields.id !== void 0 && [...before.nodes, ...before.edges].some((item) => item.id === fields.id)) {
    throw new Problem("DUPLICATE_ID", "This view already contains that ID.", "id");
  }
  switch (action) {
    case "rename":
      renameItem(view, before, fields);
      break;
    case "layout":
      view.layout = { ...view.layout, direction: fields.direction };
      break;
    case "unpin":
      delete requireNode(view, fields.id).at;
      break;
    case "remove":
      removeItem(view, before, fields);
      break;
    case "detail":
      addDetail(next, view, fields);
      break;
    case "broadcast":
      addBroadcast(view, before, fields);
      break;
    case "bind":
    case "annotate":
    case "update":
      updateItem(view, before, fields);
      break;
    case "connect":
      requireNode(view, fields.from, "from");
      requireNode(view, fields.to, "to");
      view.edges.push(fields);
      break;
    case "add":
      addNode(view, fields);
      break;
  }
  const result = readProject(next);
  const added = view.edges.length > before.edges.length;
  const connections = added ? findView(result.project, target).edges.slice(before.edges.length).map((e) => e.id) : [];
  const connection = added && connections.length === 1 ? findView(result.project, target).edges.at(-1).id : void 0;
  return { source: next, ...result, connection, connections };
}
function validateEdit(action, args) {
  if (!Object.hasOwn(actions, action)) {
    throw new Problem("USAGE", "Choose an edit action.", "action", Object.keys(actions));
  }
  const { required: required2, optional } = actions[action];
  for (const key2 of required2) {
    if (args[key2] === void 0) {
      throw new Problem("USAGE", "Supply --" + key2 + ".", key2);
    }
  }
  for (const key2 of Object.keys(args)) {
    if (key2 !== "view" && ![...required2, ...optional].includes(key2)) {
      throw new Problem("USAGE", "Unexpected option --" + key2 + " for " + action + ".", key2);
    }
  }
}
function requireNode(view, id2, field2 = "id") {
  const found = view.nodes.find((item) => item.id === id2);
  if (!found) {
    throw new Problem(
      "UNKNOWN_NODE",
      "Unknown component " + id2 + ".",
      field2,
      view.nodes.map((n) => n.id)
    );
  }
  return found;
}
function preserveEdgeIds(view, before) {
  view.edges.forEach((item, i) => {
    item.id = before.edges[i].id;
  });
}
function renameItem(view, before, fields) {
  const { id: id2, name } = fields;
  if ([...before.nodes, ...before.edges].some((item2) => item2.id === name)) {
    throw new Problem("DUPLICATE_ID", "Choose a new ID in this view.", "name");
  }
  const index = before.edges.findIndex((edge) => edge.id === id2);
  if (index !== -1) {
    preserveEdgeIds(view, before);
    view.edges[index].id = name;
    return;
  }
  const item = requireNode(view, id2);
  if (/^edge-[1-9]\d*$/.test(id2)) {
    preserveEdgeIds(view, before);
  }
  item.id = name;
  for (const edge of view.edges) {
    if (edge.from === id2) {
      edge.from = name;
    }
    if (edge.to === id2) {
      edge.to = name;
    }
  }
}
function removeItem(view, before, fields) {
  const { id: id2 } = fields;
  const index = view.nodes.findIndex((n) => n.id === id2);
  if (index !== -1) {
    const attached = before.edges.filter((edge) => edge.from === id2 || edge.to === id2);
    if (attached.length) {
      throw new Problem(
        "CONNECTED",
        "Remove or redirect these connections first.",
        "id",
        attached.map((edge) => edge.id)
      );
    }
    if (/^edge-[1-9]\d*$/.test(id2)) {
      preserveEdgeIds(view, before);
    }
    view.nodes.splice(index, 1);
  } else {
    const edge = before.edges.findIndex((e) => e.id === id2);
    if (edge === -1) {
      throw new Problem("UNKNOWN_TARGET", "Run relay describe to list IDs.", "id");
    }
    preserveEdgeIds(view, before);
    view.edges.splice(edge, 1);
  }
}
function addDetail(next, view, fields) {
  const { parent, diagram: diagram2, title, ...first } = fields;
  const owner = requireNode(view, parent, "parent");
  if (owner.detail) {
    throw new Problem("HAS_DETAIL", "This component already opens " + owner.detail + ".", "parent");
  }
  owner.detail = diagram2;
  next.details ??= [];
  next.details.push({ id: diagram2, title, nodes: [first], edges: [] });
}
function updateItem(view, before, fields) {
  if (Object.keys(fields).length === 1) {
    throw new Problem("USAGE", "Supply a field to update.");
  }
  const { id: id2, ...changes } = fields;
  const index = before.edges.findIndex((edge) => edge.id === id2);
  if (index < 0) {
    for (const key2 of ["from", "to", ...connectionFields2, "metric", "span"]) {
      if (changes[key2] !== void 0) {
        throw new Problem("ARGUMENT", "Choose a connection ID to change connection fields.", key2);
      }
    }
    Object.assign(requireNode(view, id2), changes);
  } else {
    for (const key2 of Object.keys(changes)) {
      if (key2 === "from" || key2 === "to") {
        requireNode(view, changes[key2], key2);
      } else if (!["label", ...connectionFields2, "metric", "span"].includes(key2)) {
        throw new Problem("ARGUMENT", "Choose a connection field.", key2);
      }
    }
    Object.assign(view.edges[index], changes);
  }
}
function addBroadcast(view, before, { from, id: id2, event, targets }) {
  if (!Array.isArray(targets) || targets.length < 2 || new Set(targets).size !== targets.length || targets.includes(from)) {
    throw new Problem(
      "ARGUMENT",
      "Supply at least two distinct receivers other than the sender.",
      "targets"
    );
  }
  requireNode(view, from, "from");
  for (const target of targets) {
    requireNode(view, target, "targets");
  }
  preserveEdgeIds(view, before);
  view.edges.push(...broadcast(from, { id: id2, event, targets }));
}
function addNode(view, fields) {
  const { from, to, via, ...item } = fields;
  if (via !== void 0 && from === void 0 && to === void 0) {
    throw new Problem("ARGUMENT", "Specify a sender or receiver for the link.", "via");
  }
  const link = via === void 0 ? {} : { label: via };
  if (from !== void 0 && to !== void 0) {
    throw new Problem("ARGUMENT", "Choose either from or to for one new connection.");
  }
  if (from !== void 0) {
    requireNode(view, from, "from");
  }
  if (to !== void 0) {
    requireNode(view, to, "to");
  }
  view.nodes.push(item);
  if (from !== void 0) {
    view.edges.push({ from, to: item.id, ...link });
  }
  if (to !== void 0) {
    view.edges.push({ from: item.id, to, ...link });
  }
}

// src/tools.mjs
function session(source, outputDir, workspace) {
  if (outputDir !== void 0 && (!outputDir.trim() || !statSync2(outputDir, { throwIfNoEntry: false })?.isDirectory())) {
    throw new Problem("DIRECTORY", "Supply an existing output directory.");
  }
  let current = source === void 0 ? void 0 : { source, ...readProject(source) };
  let previous;
  let revision = current ? 1 : 0;
  const guard = {
    type: "integer",
    minimum: 1,
    maximum: Number.MAX_SAFE_INTEGER,
    description: "Apply only if this is the current revision."
  };
  function check(expected) {
    if (expected !== void 0 && expected !== revision) {
      throw new Problem("CONFLICT", "Project changed. Read relay_describe and retry.", "revision");
    }
  }
  function commit(candidate) {
    revision++;
    previous = current;
    current = candidate;
    return { diagram: current.project.id, warnings: current.issues.length };
  }
  const handlers = /* @__PURE__ */ new Map();
  const list2 = [];
  function tool(name, description, required2, properties, handler) {
    const full = "relay_" + name;
    const inputSchema = { type: "object", properties, required: required2, additionalProperties: false };
    list2.push({ name: full, description, inputSchema });
    handlers.set(full, { inputSchema, handler });
  }
  tool(
    "symbols",
    "Find symbol IDs by name or role.",
    ["query"],
    { query: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 25 } },
    ({ query, limit = 8 }) => ({
      results: search(query).slice(0, limit).map(({ keywords: keywords2, ...match }) => match)
    })
  );
  const text2 = { type: "string", pattern: "\\S" };
  const hints = {
    name: "Replacement component or link ID.",
    zone: "Service or infrastructure boundary.",
    via: "Protocol or action for the new link.",
    view: "Target diagram ID. Defaults to the overview.",
    target: "Component or link ID in the selected diagram.",
    id: "Stable ID in the selected diagram.",
    symbol: "Built-in symbol ID from relay_symbols.",
    parent: "ID of the component that opens the detail.",
    diagram: "Unique ID for the new diagram.",
    from: "Sending component ID.",
    to: "Receiving component ID.",
    label: "Short display name or protocol.",
    node: "First component ID."
  };
  const fields = (names2) => Object.fromEntries(names2.map((name) => [name, { ...text2, description: hints[name] }]));
  const first = ["id", "title", "node", "symbol", "label"];
  tool(
    "start",
    "Create a session project with one component. id names the diagram and node names the component.",
    first,
    { ...fields(first), id: { ...text2, description: "Unique diagram ID." } },
    (args) => {
      if (current) {
        throw new Problem("EXISTS", "Use the open project or start a separate process.");
      }
      const source2 = single(args);
      return commit({ source: source2, ...readProject(source2) });
    }
  );
  if (workspace && workspace !== "-") {
    tool(
      "discover",
      "Start a project from the workspace or export supplied by the host.",
      [],
      { external: { type: "boolean" } },
      ({ external }) => {
        if (current) {
          throw new Problem("EXISTS", "Use a separate session for discovery.");
        }
        if (external !== void 0 && typeof external !== "boolean") {
          throw new Problem("ARGUMENT", "Use a boolean.", "external");
        }
        const source2 = discover(workspace, external);
        return commit({ source: source2, ...readProject(source2) });
      }
    );
  }
  tool(
    "dependencies",
    "Follow all upstream or downstream dependencies of a component or link.",
    ["target", "direction"],
    {
      ...fields(["view", "target"]),
      direction: { type: "string", enum: ["upstream", "downstream"] }
    },
    ({ view, target, direction }) => {
      const diagram2 = findView(opened().project, view);
      return dependencies(diagram2, target, direction);
    }
  );
  function opened() {
    if (!current) {
      throw new Problem("NO_PROJECT", "Use relay_start first.");
    }
    return current;
  }
  tool(
    "describe",
    "List diagram IDs and inspect a view. Supply target for one component and its direct connections or one link and its endpoints.",
    [],
    fields(["view", "target"]),
    ({ view, target }) => describe(opened(), view, target)
  );
  const printFields = {
    profile: { type: "string", enum: profiles },
    width: { type: "integer", minimum: 320, maximum: 16384 }
  };
  tool(
    "review",
    "Check the label size and layout of a print SVG at a target width.",
    [],
    { ...fields(["view"]), ...printFields },
    (args) => ({ review: publication(opened().project, args).review })
  );
  if (outputDir) {
    tool(
      "export",
      "Save a new file in the enabled directory. Use a simple name without extension. JSON saves the entire project. SVG and HTML highlight the optional target in its diagram.",
      ["name", "format"],
      {
        name: { ...text2, pattern: "^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$" },
        format: { type: "string", enum: ["json", "svg", "html"] },
        layer: { type: "string", enum: layers },
        ...printFields,
        preset: { type: "string", enum: presetNames },
        theme: { type: "string", enum: ["manual", "mission-control"] },
        notes: { type: "boolean", description: "Print component descriptions below the SVG." },
        direction: {
          type: "string",
          enum: ["upstream", "downstream"],
          description: "Follow all dependencies of target in an SVG. Requires target."
        },
        ...fields(["view", "target"]),
        revision: guard
      },
      ({
        name,
        format,
        view,
        theme,
        target,
        notes,
        direction,
        layer,
        preset,
        profile,
        width,
        revision: expected
      }) => {
        check(expected);
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(name)) {
          throw new Problem(
            "NAME",
            "Use a simple filename stem without a path or extension.",
            "name"
          );
        }
        if (format === "json" && [theme, view, target, direction, notes, layer, preset, profile, width].some(Boolean)) {
          throw new Problem("ARGUMENT", "JSON saves the complete project. Remove drawing options.");
        }
        const file = name + (format === "json" ? ".relay.json" : "." + format);
        const state = opened();
        const { content, issues } = format === "json" ? { content: JSON.stringify(state.source, null, 2), issues: state.issues } : render(state, format, {
          view,
          theme,
          target,
          direction,
          notes,
          layer,
          preset,
          profile,
          width
        });
        try {
          save(join2(outputDir, file), content);
        } catch (error) {
          if (error.issue?.code === "EEXIST") {
            throw new Problem("EEXIST", "Choose a new name. Existing files are protected.", "name");
          }
          throw error;
        }
        return { file, warnings: issues.length };
      }
    );
  }
  tool(
    "undo",
    "Undo the last successful edit once.",
    [],
    { revision: guard },
    ({ revision: expected }) => {
      check(expected);
      if (!previous) {
        throw new Problem("NO_UNDO", "No edit to undo.");
      }
      current = previous;
      previous = void 0;
      revision++;
      return { diagram: current.project.id };
    }
  );
  tool(
    "inspect",
    "Check for layout problems. Use target for the selected link or a component\u2019s connections. Omit both fields for all diagrams.",
    [],
    fields(["view", "target"]),
    ({ view, target }) => inspect(opened(), view, target)
  );
  tool(
    "project",
    "Get the full editable project. Prefer relay_describe for inspection.",
    [],
    {},
    () => ({ project: opened().source })
  );
  for (const [name, { description, required: required2, optional }] of Object.entries(actions)) {
    const properties = fields(["view", ...required2, ...optional]);
    if (name === "layout") {
      properties.direction.enum = ["horizontal", "vertical"];
    }
    configureFields(name, properties);
    if (properties.at) {
      properties.at = {
        description: "Fixed [column,row] with a zero origin.",
        type: "array",
        items: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
        minItems: 2,
        maxItems: 2
      };
    }
    tool(
      name,
      description,
      required2,
      { ...properties, revision: guard },
      ({ revision: expected, ...args }) => {
        check(expected);
        const { source: source2, project } = opened();
        const candidate = edit(source2, name, args, project);
        const view = findView(candidate.project, args.view);
        return {
          ...commit(candidate),
          ...name === "broadcast" && { connections: candidate.connections },
          view: view.id,
          id: name === "connect" ? candidate.connection : name === "rename" ? args.name : args.id,
          ...name === "add" && candidate.connection ? { connection: candidate.connection } : {}
        };
      }
    );
  }
  const variants = Object.keys(actions).map((action) => {
    const { inputSchema } = handlers.get("relay_" + action);
    const { revision: revision2, ...properties } = inputSchema.properties;
    return {
      type: "object",
      properties: { action: { const: action }, args: { ...inputSchema, properties } },
      required: ["action", "args"],
      additionalProperties: false
    };
  });
  tool(
    "batch",
    "Apply up to 50 edits in order as one undoable change. Each item uses an edit tool name without relay_ and its arguments.",
    ["edits"],
    {
      edits: { type: "array", minItems: 1, maxItems: 50, items: { oneOf: variants } },
      revision: guard
    },
    ({ edits, revision: expected }) => {
      check(expected);
      if (!Array.isArray(edits) || !edits.length || edits.length > 50) {
        throw new Problem("ARGUMENT", "Supply 1 to 50 edits.");
      }
      let candidate = opened();
      for (const step of edits) {
        if (!step || typeof step !== "object" || Object.keys(step).some((k) => k !== "action" && k !== "args")) {
          throw new Problem("ARGUMENT", "Expected action and args.");
        }
        const { action, args } = step;
        if (!args || typeof args !== "object" || Array.isArray(args)) {
          throw new Problem("ARGUMENT", "Supply edit arguments.");
        }
        candidate = edit(candidate.source, action, args, candidate.project);
      }
      return commit(candidate);
    }
  );
  return {
    list: list2,
    has: (name) => handlers.has(name),
    call(name, args) {
      const { inputSchema, handler } = handlers.get(name);
      const { properties, required: required2 } = inputSchema;
      for (const key2 of required2) {
        if (!Object.hasOwn(args, key2)) {
          throw new Problem("REQUIRED", "Supply " + key2 + ".", key2);
        }
      }
      for (const [key2, value] of Object.entries(args)) {
        if (!Object.hasOwn(properties, key2)) {
          throw new Problem("ARGUMENT", "Unknown argument " + key2 + ".", key2);
        }
        validateField(key2, value, properties[key2]);
      }
      const result = handler(args);
      return { revision, ...result };
    }
  };
}
function validateField(key2, value, field2) {
  if (field2.type === "boolean" && typeof value !== "boolean") {
    throw new Problem("ARGUMENT", "Supply true or false.", key2);
  }
  if (field2.enum && !field2.enum.includes(value)) {
    throw new Problem("ARGUMENT", "Choose an allowed value.", key2, field2.enum);
  }
  if (field2.type === "integer" && (!Number.isSafeInteger(value) || value < field2.minimum || value > field2.maximum)) {
    throw new Problem("ARGUMENT", "Integer out of range.", key2);
  }
  if (field2.type === "array" && key2 === "at" && !isGridPosition(value)) {
    throw new Problem("ARGUMENT", "Use [column,row] with nonnegative integers.", key2);
  }
  if (field2.type === "string" && (typeof value !== "string" || !value.trim())) {
    throw new Problem("ARGUMENT", "Supply nonblank text.", key2);
  }
}
function isGridPosition(value) {
  return Array.isArray(value) && value.length === 2 && !value.some((coordinate2) => !Number.isSafeInteger(coordinate2) || coordinate2 < 0);
}
function configureFields(name, properties) {
  if (name === "broadcast") {
    properties.targets = {
      type: "array",
      items: { type: "string", pattern: "\\S" },
      minItems: 2,
      uniqueItems: true
    };
    properties.id.description = "Delivery ID prefix. Each ID ends with a hyphen and its receiver ID.";
  }
  if (name === "layout") {
    return;
  }
  for (const key2 of [
    "kind",
    "fromPort",
    "toPort",
    "waypoint",
    "direction",
    "bundle",
    "annotation",
    "marker",
    "metric",
    "span"
  ]) {
    if (properties[key2]) {
      properties[key2] = schema.definitions.edge.properties[key2];
    }
  }
}

// src/mcp.mjs
import { createInterface } from "node:readline";
var versions = ["2025-11-25", "2025-06-18", "2025-03-26"];
var failure = (id2, code, message) => ({ jsonrpc: "2.0", id: id2, error: { code, message } });
var record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
async function serve(source, outputDir, workspace) {
  const tools = session(source, outputDir, workspace);
  let phase = "initial";
  function respond(request) {
    if (!isRequest(request)) {
      return failure(null, -32600, "Invalid request");
    }
    const { id: id2, method, params } = request;
    if (id2 === void 0) {
      if (method === "notifications/initialized" && phase === "starting") {
        phase = "ready";
      }
      return;
    }
    const ok = (result) => ({ jsonrpc: "2.0", id: id2, result });
    if (method === "ping") {
      return ok({});
    }
    if (method === "initialize") {
      if (phase !== "initial" || !record(params) || typeof params.protocolVersion !== "string") {
        return failure(id2, -32602, "Invalid initialization");
      }
      phase = "starting";
      return ok({
        protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name: "relay", version: package_default.version }
      });
    }
    if (phase !== "ready") {
      return failure(id2, -32002, "Initialize the session first");
    }
    if (method === "tools/list") {
      return ok({ tools: tools.list });
    }
    if (method === "tools/call") {
      return callTool(tools, id2, params, ok);
    }
    return failure(id2, -32601, "Unknown method");
  }
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    let response;
    try {
      response = respond(JSON.parse(line));
    } catch (error) {
      response = error instanceof SyntaxError ? failure(null, -32700, "Invalid JSON") : failure(null, -32603, "Internal error");
    }
    if (response && !process.stdout.write(JSON.stringify(response) + "\n")) {
      await once(process.stdout, "drain");
    }
  }
}
function isRequest(request) {
  return record(request) && request.jsonrpc === "2.0" && typeof request.method === "string" && (request.id === void 0 || typeof request.id === "string" || Number.isSafeInteger(request.id));
}
function callTool(tools, id2, params, ok) {
  if (!record(params) || !tools.has(params.name) || params.arguments !== void 0 && !record(params.arguments)) {
    return failure(id2, -32602, "Expected a listed tool and its arguments");
  }
  const result = (data2, isError = false) => ok({
    content: [{ type: "text", text: JSON.stringify(data2) }],
    structuredContent: data2,
    isError
  });
  try {
    return result(tools.call(params.name, params.arguments ?? {}));
  } catch (error) {
    return result({ error: error.issue ?? { code: "ERROR", message: error.message } }, true);
  }
}

// src/cli.mjs
import { parseArgs } from "node:util";

// skill/assets/routing.relay.json
var routing_relay_default = {
  version: "1.0",
  title: "Range telemetry \xB7 Signal routing",
  id: "GS-04",
  nodes: [
    {
      id: "SAT",
      label: "Orbiter",
      symbol: "satellite",
      at: [
        0,
        0
      ],
      zone: "Acquisition"
    },
    {
      id: "RX",
      label: "Ground station",
      symbol: "antenna",
      at: [
        1,
        0
      ],
      zone: "Ground segment"
    },
    {
      id: "DEC",
      label: "Frame decoder",
      symbol: "processor",
      at: [
        2,
        0
      ],
      zone: "Processing"
    },
    {
      id: "DSP",
      label: "Flight console",
      symbol: "monitor",
      at: [
        3,
        0
      ],
      zone: "Consumers"
    },
    {
      id: "ANT",
      label: "Tracking array",
      symbol: "array",
      at: [
        0,
        1
      ],
      zone: "Acquisition"
    },
    {
      id: "BUS",
      label: "Event relay",
      symbol: "bus",
      at: [
        1,
        1
      ],
      zone: "Ground segment"
    },
    {
      id: "ALM",
      label: "Alert engine",
      symbol: "alert",
      at: [
        3,
        1
      ],
      zone: "Consumers"
    },
    {
      id: "SIM",
      label: "Simulator",
      symbol: "server",
      at: [
        0,
        2
      ],
      zone: "Acquisition"
    },
    {
      id: "BUF",
      label: "Replay queue",
      symbol: "queue",
      at: [
        1,
        2
      ],
      zone: "Ground segment"
    },
    {
      id: "DB",
      label: "Frame archive",
      symbol: "database",
      at: [
        2,
        2
      ],
      zone: "Processing"
    },
    {
      id: "DR",
      label: "Mirror site",
      symbol: "storage",
      at: [
        3,
        2
      ],
      zone: "Consumers"
    }
  ],
  edges: [
    {
      id: "SAT-RX",
      from: "SAT",
      to: "RX",
      label: "Downlink",
      kind: "stream",
      annotation: "X-band"
    },
    {
      id: "RX-DEC",
      from: "RX",
      to: "DEC",
      label: "Frames",
      kind: "call",
      annotation: "Encrypted",
      waypoint: "encrypt"
    },
    {
      id: "DEC-DSP",
      from: "DEC",
      to: "DSP",
      label: "Telemetry",
      kind: "stream",
      annotation: "60 Hz"
    },
    {
      id: "ANT-BUS",
      from: "ANT",
      to: "BUS",
      label: "Tracking",
      kind: "call",
      annotation: "Azimuth + elevation"
    },
    {
      id: "BUS-ALM",
      from: "BUS",
      to: "ALM",
      label: "Loss of signal",
      kind: "event",
      annotation: "After 3 s"
    },
    {
      id: "DEC-DB",
      from: "DEC",
      to: "DB",
      label: "Store",
      kind: "call",
      annotation: "Lossless",
      waypoint: "compress",
      fromPort: "bottom",
      toPort: "top"
    },
    {
      id: "SIM-BUF",
      from: "SIM",
      to: "BUF",
      label: "Test feed",
      kind: "optional",
      annotation: "Lab only"
    },
    {
      id: "BUF-DB",
      from: "BUF",
      to: "DB",
      label: "Replay",
      kind: "fallback",
      annotation: "On timeout",
      waypoint: "retry"
    },
    {
      id: "DB-DR",
      from: "DB",
      to: "DR",
      label: "Replica",
      kind: "replication",
      annotation: "Async",
      fromPort: "right",
      toPort: "left"
    }
  ]
};

// skill/assets/distribution.relay.json
var distribution_relay_default = {
  version: "1.0",
  id: "distribution",
  title: "Telemetry distribution \xB7 Simulation",
  nodes: [
    {
      id: "SAT",
      label: "Satellite",
      symbol: "satellite",
      at: [
        0,
        1
      ],
      zone: "Space segment"
    },
    {
      id: "GS",
      label: "Ground station",
      symbol: "antenna",
      at: [
        1,
        1
      ],
      zone: "Ground segment"
    },
    {
      id: "RLY",
      label: "Frame relay",
      symbol: "bus",
      at: [
        2,
        1
      ],
      zone: "Ground segment"
    },
    {
      id: "ARC",
      label: "Frame archive",
      symbol: "database",
      at: [
        3,
        0
      ],
      zone: "Subscribers"
    },
    {
      id: "OPS",
      label: "Flight console",
      symbol: "monitor",
      at: [
        3,
        1
      ],
      zone: "Subscribers"
    },
    {
      id: "ALM",
      label: "Alert engine",
      symbol: "alert",
      at: [
        3,
        2
      ],
      zone: "Subscribers"
    }
  ],
  edges: [
    {
      id: "down",
      from: "SAT",
      to: "GS",
      annotation: "X-band \xB7 8.2 GHz",
      label: "Telemetry",
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          38,
          40,
          37,
          44,
          42
        ]
      }
    },
    {
      id: "up",
      from: "GS",
      to: "SAT",
      annotation: "S-band \xB7 2.1 GHz",
      label: "Commands",
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          63,
          65,
          62,
          69,
          67
        ]
      }
    },
    {
      id: "tunnel",
      from: "GS",
      to: "RLY",
      annotation: "Full duplex",
      label: "Secure tunnel",
      direction: "both",
      span: {
        traceId: "demo-042",
        durationMs: 12
      },
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          17,
          19,
          16,
          23,
          21
        ]
      },
      marker: "lock"
    },
    {
      id: "archive",
      from: "RLY",
      to: "ARC",
      annotation: "Retain 30 d",
      kind: "event",
      bundle: "Frame ready",
      span: {
        traceId: "demo-042",
        durationMs: 231,
        log: "Archive write retried once after a timeout."
      },
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          74,
          71,
          79,
          69,
          72,
          80,
          74,
          89,
          85,
          96,
          88,
          92,
          91,
          117,
          129,
          109,
          102,
          125,
          133,
          117,
          132,
          165,
          148,
          153,
          151,
          178,
          158,
          181,
          171,
          184
        ]
      },
      marker: "clock"
    },
    {
      id: "display",
      from: "RLY",
      to: "OPS",
      annotation: "1 s refresh",
      kind: "event",
      bundle: "Frame ready",
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          34,
          36,
          33,
          40,
          38
        ]
      },
      marker: "refresh"
    },
    {
      id: "alert",
      from: "RLY",
      to: "ALM",
      annotation: "Limit check",
      kind: "event",
      bundle: "Frame ready",
      metric: {
        label: "p95",
        unit: "ms",
        window: "5 min \xB7 simulated",
        warningAbove: 150,
        values: [
          22,
          24,
          21,
          28,
          26
        ]
      },
      marker: "limit"
    }
  ]
};

// src/templates.mjs
import { createInterface as createInterface2 } from "node:readline/promises";

// skill/assets/checkout.relay.json
var checkout_relay_default = {
  version: "1.0",
  id: "checkout",
  title: "Checkout platform",
  nodes: [
    { id: "WEB", label: "Browser", symbol: "browser" },
    { id: "GW", label: "Gateway", symbol: "gateway" },
    { id: "ORD", label: "Order service", symbol: "microservice", detail: "order-internals" },
    { id: "DB", label: "PostgreSQL", symbol: "database" },
    { id: "BUS", label: "Kafka", symbol: "broker" }
  ],
  edges: [
    { from: "WEB", to: "GW", label: "HTTPS" },
    { from: "GW", to: "ORD", label: "gRPC" },
    { from: "ORD", to: "DB", label: "SQL" },
    { from: "ORD", to: "BUS", label: "Publish" }
  ],
  details: [
    {
      id: "order-internals",
      title: "Order service",
      nodes: [
        { id: "API", label: "Order API", symbol: "api" },
        { id: "VAL", label: "Validator", symbol: "function" },
        { id: "TX", label: "Transaction", symbol: "worker" },
        { id: "OUT", label: "Outbox", symbol: "outbox" }
      ],
      edges: [
        { from: "API", to: "VAL" },
        { from: "VAL", to: "TX" },
        { from: "TX", to: "OUT", label: "Append" }
      ]
    }
  ]
};

// ../renderer/examples/telemetry.mjs
var telemetry = defineDiagram({
  id: "OT 01",
  title: "OpenTelemetry pipelines",
  nodes: [
    {
      id: "APP",
      zone: "Source",
      label: "Application",
      symbol: "container",
      at: [0, 1],
      description: "Send metrics, traces and logs over OTLP."
    },
    {
      id: "COL",
      zone: "Collection",
      label: "Collector",
      symbol: "collector",
      at: [1, 1],
      description: "Route each signal to its processing pipeline."
    },
    {
      id: "MET",
      zone: "Signal pipelines",
      label: "Metrics",
      symbol: "metrics",
      at: [2, 0],
      description: "Track request rates, latency and error counts."
    },
    {
      id: "TRC",
      zone: "Signal pipelines",
      label: "Traces",
      symbol: "traces",
      at: [2, 1],
      description: "Follow a request through its service calls."
    },
    {
      id: "LOG",
      zone: "Signal pipelines",
      label: "Logs",
      symbol: "logs",
      at: [2, 2],
      description: "Match events to requests by trace and span ID."
    },
    {
      id: "UI",
      zone: "Analysis",
      label: "Dashboard",
      symbol: "dashboard",
      at: [3, 1],
      description: "Compare trends with individual traces and log entries."
    }
  ],
  edges: [
    { id: "export", from: "APP", to: "COL", label: "OTLP" },
    { id: "metrics", from: "COL", to: "MET", label: "Gauge" },
    { id: "traces", from: "COL", to: "TRC", label: "Span" },
    { id: "logs", from: "COL", to: "LOG", label: "Record" },
    { id: "value", from: "MET", to: "UI" },
    { id: "duration", from: "TRC", to: "UI" },
    { id: "message", from: "LOG", to: "UI" }
  ]
});

// src/templates.mjs
var templates = {
  simple: {
    version: "1.0",
    id: "service",
    title: "Application service",
    nodes: [
      { id: "API", label: "Application", symbol: "api" },
      { id: "DB", label: "Database", symbol: "database" }
    ],
    edges: [{ from: "API", to: "DB", label: "SQL" }]
  },
  microservices: checkout_relay_default,
  distribution: distribution_relay_default,
  routing: routing_relay_default,
  telemetry: {
    version: "1.0",
    ...telemetry,
    // Column headings belong to the fixed drawing. Automatic layout uses zones for rows.
    nodes: telemetry.nodes.map(({ at, zone, ...node }) => node)
  }
};
var templateNames = Object.keys(templates);
function getTemplate(name) {
  if (!Object.hasOwn(templates, name)) {
    throw new Problem("USAGE", `Choose a template from ${templateNames.join(", ")}.`, "--template");
  }
  return templates[name];
}
async function starter(options2) {
  let { template = "simple", theme, title, output = "architecture.relay.json" } = options2;
  if (["id", "node", "symbol", "label"].some((key2) => options2[key2] !== void 0)) {
    return singleComponent(options2, theme, output);
  }
  if (options2.interactive) {
    if (options2.json || !process.stdin.isTTY || !process.stderr.isTTY) {
      throw new Problem("USAGE", "Use --template instead of --interactive for automation.");
    }
    const terminal = createInterface2({ input: process.stdin, output: process.stderr });
    async function ask(label, initial) {
      return (await terminal.question(`${label} [${initial}] `)).trim() || initial;
    }
    async function choose(label, choices, initial) {
      while (true) {
        const answer = await ask(`${label} (${choices.join(", ")})`, initial);
        if (choices.includes(answer)) {
          return answer;
        }
        process.stderr.write("Enter one of the listed names.\n");
      }
    }
    try {
      template = await choose("Template", templateNames, template);
      title = await ask("Diagram title", title ?? getTemplate(template).title);
      theme = await choose("Theme", schema.properties.theme.enum, theme ?? "mission-control");
      output = await ask("Project file", output);
    } finally {
      terminal.close();
    }
  }
  const source = { ...getTemplate(template) };
  if (theme !== void 0) {
    source.theme = theme;
  }
  if (title !== void 0) {
    source.title = title;
  }
  return { source, output, template };
}
function singleComponent(options2, theme, output) {
  if (options2.template || options2.interactive) {
    throw new Problem("USAGE", "Use a template, interactive setup or a single component.");
  }
  for (const key2 of ["id", "title", "node", "symbol", "label"]) {
    if (options2[key2] === void 0) {
      throw new Problem("USAGE", "Supply --" + key2 + " to create a single component.", key2);
    }
  }
  return {
    source: { ...single(options2), ...theme ? { theme } : {} },
    output,
    template: "single"
  };
}

// src/help.mjs
var write = "Use -o or --output to write a file. Use --force to replace a generated file.";
var input = "Supply - as the file to read JSON from stdin.";
var invocation = process.env.npm_lifecycle_event === "relay" ? "npm run relay --" : process.argv[1]?.endsWith(".mjs") ? 'node "' + process.argv[1] + '"' : "relay";
var commands = {
  discover: {
    options: ["output", "external"],
    usage: "discover <directory|file|-> [--external] [-o file]",
    description: "Build a project from package manifests, Compose JSON or OTLP traces.",
    notes: [
      "Use --external to include third-party package dependencies. Existing outputs are protected."
    ],
    example: "discover . -o packages.relay.json"
  },
  mcp: {
    options: ["output-dir", "workspace"],
    usage: "mcp [file] [--output-dir directory] [--workspace directory-or-file]",
    description: "Serve Relay tools to an MCP client over standard input and output.",
    notes: [
      "Use --workspace to allow discovery from one directory or export file.",
      "Supply an existing --output-dir to enable new JSON, SVG and HTML files.",
      "Use a separate process for each project. Close stdin to stop."
    ],
    example: "mcp"
  },
  init: {
    options: [
      "template",
      "title",
      "theme",
      "output",
      "interactive",
      "id",
      "node",
      "label",
      "symbol"
    ],
    usage: "init [--template name] [--title text] [--theme theme] [-o file] [--interactive]",
    description: "Create an editable JSON project.",
    notes: [
      "Choose " + templateNames.join(", ") + ". The default is simple.",
      "For a single component use init --id orders --title Orders --node API --label Entry --symbol api.",
      "Use --interactive for guided setup in a terminal.",
      "Use -o or --output to change architecture.relay.json. Existing projects are protected.",
      "Choose mission-control (default) or manual as the theme."
    ],
    example: "init --template microservices -o checkout.relay.json"
  },
  review: {
    options: ["view", "profile", "width"],
    description: "Check print label size and layout. Return a JSON report.",
    usage: "review <file> [--view id] [--profile manual|minimal|monochrome] [--width pixels]",
    notes: [input, "Use the same profile and width with render to save the reviewed SVG."],
    example: "review architecture.relay.json --profile manual --width 1120"
  },
  render: {
    options: [
      "output",
      "force",
      "theme",
      "format",
      "view",
      "target",
      "direction",
      "notes",
      "layer",
      "preset",
      "profile",
      "width"
    ],
    usage: "render <file> [-o file] [--view id] [--target id [--direction upstream|downstream]] [--layer map|notes|metrics] [--preset name] [--notes] [--format svg|html] [--theme mission-control|manual]",
    description: "Export a documentation SVG or interactive offline HTML.",
    notes: [
      input,
      write,
      "The .svg or .html extension sets the format. Without an output path, stdout defaults to SVG.",
      "Use --target to highlight a component or link. Other items remain visible.",
      "For SVG, add --direction upstream or --direction downstream to follow all dependencies of the target.",
      "For print SVG use --profile manual, minimal or monochrome with --width in pixels (default 1120).",
      "Use --layer map, notes or metrics for connection labels. Choose --preset documentation, architecture, interactive, operations, investigation or presentation.",
      "For SVG, use --notes to print component descriptions below the map.",
      "Use --view to start at a detail diagram. SVG contains only this view. --theme overrides the project theme."
    ],
    example: "render architecture.relay.json -o architecture.html"
  },
  edit: {
    options: [
      .../* @__PURE__ */ new Set([
        "output",
        "force",
        "view",
        ...Object.values(actions).flatMap((a) => [...a.required, ...a.optional])
      ])
    ],
    usage: "edit <file> <action> [--view id] [options] [-o file]",
    description: "Make one validated change to a project.",
    notes: [
      "Use --direction both for one two-way channel or --kind event for asynchronous delivery.",
      "Use --kind call, event, stream, replication, optional or fallback. Set --fromPort or --toPort to left, right, top or bottom.",
      "Use --waypoint encrypt, authenticate, compress, transform, retry or decision for one step on the line.",
      "For annotate, use --marker lock, clock, refresh or limit with the note.",
      "For broadcast, separate --targets with commas. For bind, supply --metric or --span as JSON.",
      input,
      write,
      "Use --at column,row for a fixed position, starting at zero.",
      "Without -o the new project goes to stdout. The input file stays unchanged.",
      ...Object.entries(actions).map(
        ([name, a]) => [
          name,
          ...a.required.map((k) => "--" + k),
          ...a.optional.map((k) => "[--" + k + "]"),
          a.description
        ].join(" ")
      )
    ],
    example: "edit architecture.relay.json add --id PAY --symbol api --label Payments --to DB --via SQL -o payments.relay.json"
  },
  describe: {
    options: ["view", "target"],
    usage: "describe <file> [--view id] [--target id]",
    description: "List views, components and connections.",
    notes: [
      input,
      "Use --view to inspect one diagram. Automatic edge IDs are included.",
      "Use --target for a component and its direct connections or a link and its endpoints."
    ],
    example: "describe architecture.relay.json --json"
  },
  validate: {
    options: ["strict"],
    usage: "validate <file> [--strict]",
    description: "Check project fields, IDs, symbols and detail links.",
    notes: [
      input,
      "Fix the reported field and run again. Use --strict to fail on layout warnings."
    ],
    example: "validate architecture.relay.json --json"
  },
  inspect: {
    options: ["view", "target"],
    usage: "inspect <file> [--view id] [--target id]",
    description: "Locate crossing edges and crowded labels.",
    notes: [
      input,
      "Use --target to check one link or the connections of one component.",
      "Each warning identifies the diagram and affected edges. Try changing the node order or pinning a position."
    ],
    example: "inspect architecture.relay.json"
  },
  layout: {
    options: ["output", "force"],
    usage: "layout <file> [-o file]",
    description: "Resolve automatic positions and edge IDs in a copy of the project.",
    notes: [
      input,
      write,
      "Without an output file, print the resolved JSON. Existing coordinates stay fixed."
    ],
    example: "layout architecture.relay.json -o positioned.relay.json"
  },
  symbols: {
    options: ["limit"],
    usage: "symbols [search <terms>] [--limit count]",
    description: "Browse symbols or search by name, ID, category or keyword.",
    notes: ["Use the first column as the symbol ID in your project."],
    example: 'symbols search "message broker"'
  },
  schema: {
    options: ["output", "force"],
    usage: "schema [-o file]",
    description: "Save or print the version 1.0 JSON Schema for your editor.",
    notes: [write, 'Add "$schema": "./relay.schema.json" to the project root for editor hints.'],
    example: "schema -o relay.schema.json"
  }
};
function help(command, json2) {
  if (command === void 0) {
    if (json2) {
      return JSON.stringify({ commands });
    }
    const list2 = Object.entries(commands).map(
      ([name, item2]) => "  " + name.padEnd(11) + item2.description
    );
    return [
      "Relay  \xB7  System diagrams",
      "",
      ...list2,
      "",
      "Start with a service map",
      `  ${invocation} init --template microservices`,
      `  ${invocation} render architecture.relay.json -o architecture.html`,
      "",
      "Run relay <command> --help for options and examples.",
      "Use --json for automation. Errors go to stderr."
    ].join("\n");
  }
  if (!Object.hasOwn(commands, command)) {
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`);
  }
  const item = commands[command];
  if (json2) {
    return JSON.stringify(item);
  }
  return [
    item.description,
    "",
    "  relay " + item.usage,
    "",
    ...item.notes,
    command === "mcp" ? "Use node directly to keep stdout clear for protocol messages." : "Use --json for structured results and errors.",
    "",
    "Example",
    `  ${invocation} ${item.example}`
  ].join("\n");
}

// src/cli.mjs
var json = (value) => JSON.stringify(value, null, 2);
var options = {
  kind: { type: "string" },
  fromPort: { type: "string" },
  toPort: { type: "string" },
  waypoint: { type: "string" },
  bundle: { type: "string" },
  annotation: { type: "string" },
  marker: { type: "string" },
  targets: { type: "string" },
  event: { type: "string" },
  metric: { type: "string" },
  span: { type: "string" },
  layer: { type: "string" },
  preset: { type: "string" },
  width: { type: "string" },
  profile: { type: "string" },
  workspace: { type: "string" },
  external: { type: "boolean" },
  name: { type: "string" },
  zone: { type: "string" },
  via: { type: "string" },
  target: { type: "string" },
  notes: { type: "boolean" },
  "output-dir": { type: "string" },
  direction: { type: "string" },
  at: { type: "string" },
  parent: { type: "string" },
  diagram: { type: "string" },
  from: { type: "string" },
  to: { type: "string" },
  id: { type: "string" },
  node: { type: "string" },
  symbol: { type: "string" },
  label: { type: "string" },
  description: { type: "string" },
  strict: { type: "boolean" },
  view: { type: "string" },
  limit: { type: "string" },
  json: { type: "boolean" },
  help: { type: "boolean", short: "h" },
  output: { type: "string", short: "o" },
  force: { type: "boolean" },
  format: { type: "string" },
  theme: { type: "string" },
  template: { type: "string" },
  title: { type: "string" },
  interactive: { type: "boolean" }
};
function argumentsForCommand() {
  let args;
  try {
    args = parseArgs({ options, allowPositionals: true });
  } catch (error) {
    throw new Problem("USAGE", error.message + " Run relay --help.");
  }
  const {
    values,
    positionals: [command, input2, ...terms]
  } = args;
  if (command === "help" || values.help || !command) {
    return { usage: help(command === "help" ? input2 : command, values.json) };
  }
  if (!Object.hasOwn(commands, command)) {
    throw new Problem("USAGE", `Unknown command ${JSON.stringify(command)}. Run relay --help.`);
  }
  const fail = (message) => {
    throw new Problem("USAGE", message + ` Run ${invocation} ${command} --help.`);
  };
  for (const key2 of Object.keys(values)) {
    if (key2 !== "json" && !commands[command].options.includes(key2)) {
      fail(`Unexpected option --${key2}.`);
    }
  }
  if (values.force && !values.output) {
    fail("--force requires --output.");
  }
  validateInput(command, input2, terms, fail);
  if (values.theme !== void 0 && !schema.properties.theme.enum.includes(values.theme)) {
    fail("Choose --theme manual or --theme mission-control.");
  }
  return { command, input: input2, terms, values };
}
function isSearch(input2, terms) {
  return input2 === "search" && Boolean(terms.join(" ").trim());
}
function validateInput(command, input2, terms, fail) {
  if (command === "mcp") {
    if (input2 === "" || input2 === "-" || terms.length) {
      fail("Supply one local project file or omit the path.");
    }
  } else if (command === "symbols") {
    if (input2 !== void 0 && !isSearch(input2, terms)) {
      fail("Expected symbols search <terms>.");
    }
  } else if (command === "edit") {
    if (!input2 || terms.length !== 1) {
      fail("Supply a project and one action.");
    }
  } else if (["init", "schema"].includes(command)) {
    if (input2 !== void 0) {
      fail("Use -o to specify the output file.");
    }
  } else if (!input2 || terms.length) {
    fail("Supply one project file or - for stdin.");
  }
}
function discoverProject(input2, values) {
  const source = discover(input2, values.external);
  const { issues } = readProject(source);
  if (values.output === void 0) {
    return json(source);
  }
  save(values.output, json(source));
  return values.json ? json({ output: values.output, issues }) : values.output;
}
function listSymbols(terms, values) {
  if (values.limit !== void 0 && !/^[1-9]\d*$/.test(values.limit)) {
    throw new Problem("USAGE", "Use a positive integer.", "--limit");
  }
  const results = search(terms.join(" ")).slice(
    0,
    values.limit === void 0 ? void 0 : Number(values.limit)
  );
  if (values.json) {
    return json({ results });
  }
  if (!results.length) {
    return "No matching symbols. Try a role such as broker or run relay symbols.";
  }
  return results.map((r) => [r.id, r.name, r.category, r.meaning].join("	")).join("\n");
}
async function createProject(values) {
  const { source, output, template } = await starter(values);
  readProject(source);
  save(output, json(source), { init: true });
  if (values.json) {
    return json({ output, template, format: "json" });
  }
  const next = /^[a-zA-Z0-9_./ -]+$/.test(output) && !output.startsWith("-") ? `
  ${invocation} render "${output}" -o preview.html` : "";
  return `Created ${output}. Edit the title or node labels, then render the project.${next}`;
}
function exportSchema(values) {
  if (values.output === void 0) {
    return json(schema);
  }
  save(values.output, json(schema), values);
  return values.json ? json({ format: "json", output: values.output }) : values.output;
}
function editProject(source, project, action, values) {
  const { json: machine, output, force, ...fields } = values;
  if (fields.at !== void 0) {
    if (!/^\d+,\d+$/.test(fields.at)) {
      throw new Problem("USAGE", "Use --at column,row.", "at");
    }
    fields.at = fields.at.split(",").map(Number);
  }
  if (fields.targets !== void 0) {
    fields.targets = fields.targets.split(",").map((target) => target.trim());
  }
  for (const key2 of ["metric", "span"]) {
    if (fields[key2] !== void 0) {
      try {
        fields[key2] = JSON.parse(fields[key2]);
      } catch {
        throw new Problem("USAGE", "Use a JSON object for --" + key2 + ".", key2);
      }
    }
  }
  const result = edit(source, action, fields, project);
  if (output === void 0) {
    return json(result.source);
  }
  save(output, json(result.source), { force });
  return machine ? json({
    output,
    issues: result.issues,
    connection: result.connection,
    ...action === "broadcast" && { connections: result.connections }
  }) : output;
}
function describeProject(project, source, values) {
  const info = describe({ project, source }, values.view, values.target);
  if (values.json) {
    return json(info);
  }
  return [
    [info.id, info.layout.mode, info.layout.direction].join(" \xB7 "),
    ...info.target ? ["Selected " + info.target] : [],
    ...info.views.map(
      (v) => [v.id === info.id ? "*" : " ", v.id, v.title, v.nodes + " nodes", v.edges + " links"].join(
        "  "
      )
    ),
    ...info.nodes.map(
      (n) => [n.id, n.label, n.symbol, n.at && "at " + n.at.join(","), n.detail && "opens " + n.detail].filter(Boolean).join("	")
    ),
    ...info.edges.map(
      (e) => [
        e.id,
        e.from + (e.direction === "both" ? " \u2194 " : " \u2192 ") + e.to,
        e.label,
        e.bundle,
        e.kind,
        e.annotation
      ].filter(Boolean).join("	")
    )
  ].join("\n");
}
function reportIssues(project, issues, command, values) {
  if (values.strict && issues.length) {
    throw new Problem(
      "LAYOUT",
      issues.length + " layout warning" + (issues.length === 1 ? "" : "s") + ". Run relay inspect for details."
    );
  }
  const report = { valid: true, ...inspect({ project, issues }, values.view, values.target) };
  if (values.json || command === "inspect" && !process.stdout.isTTY) {
    return json(report);
  }
  const warnings = report.issues;
  const summary = `Valid project. ${report.diagrams} diagram${report.diagrams === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"}.`;
  if (!warnings.length) {
    return summary;
  }
  if (command === "validate") {
    return summary + " Use relay inspect for details.";
  }
  return [
    summary,
    ...warnings.map(({ diagram: diagram2, edges, code }) => {
      const hint = code === "LABEL_COLLISION" ? "Shorten the label or move a node." : code === "WAYPOINT_COLLISION" ? "Leave more space for the inline step or change the connection ports." : "Reorder siblings or pin a node to another cell.";
      return `${diagram2} / ${edges.join(", ")}  ${code}  ${hint}`;
    })
  ].join("\n");
}
async function execute() {
  const { usage, command, input: input2, terms, values } = argumentsForCommand();
  if (usage) {
    return usage;
  }
  if (command === "mcp") {
    return serve(input2 ? readSource(input2) : void 0, values["output-dir"], values.workspace);
  }
  if (command === "discover") {
    return discoverProject(input2, values);
  }
  if (command === "symbols") {
    return listSymbols(terms, values);
  }
  if (command === "init") {
    return createProject(values);
  }
  if (command === "schema") {
    return exportSchema(values);
  }
  const source = readSource(input2);
  protectSource(input2, values);
  const format = command === "render" ? outputFormat(values) : "json";
  const { project, issues } = readProject(source);
  if (command === "edit") {
    return editProject(source, project, terms[0], values);
  }
  if (command === "describe") {
    return describeProject(project, source, values);
  }
  if (command === "review") {
    return json(publication(project, values).review);
  }
  if (command === "validate" || command === "inspect") {
    return reportIssues(project, issues, command, values);
  }
  return exportProject(project, issues, command, format, values);
}
function exportProject(project, issues, command, format, values) {
  const { content, issues: relevant } = format === "json" ? { content: json(project), issues } : render({ project, issues }, format, values);
  if (values.output === void 0) {
    if (command === "render" && values.json) {
      return json({ format, content, issues: relevant });
    }
    return content;
  }
  save(values.output, content, values);
  return values.json ? json({ format, output: values.output, issues: relevant }) : values.output;
}
try {
  const result = await execute();
  if (result !== void 0) {
    console.log(result);
  }
} catch (error) {
  const issue = error instanceof Problem ? error.issue : { code: error.code ?? "ERROR", path: "$", message: error.message };
  const suggestion = issue.suggestions?.length ? " Try " + issue.suggestions.join(", ") + "." : "";
  console.error(
    process.argv.includes("--json") ? json({ valid: false, errors: [issue] }) : (issue.path === "$" ? "" : issue.path + "  ") + issue.message + suggestion
  );
  process.exitCode = 1;
}
