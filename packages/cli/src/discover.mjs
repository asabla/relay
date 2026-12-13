import { readdirSync, lstatSync } from "node:fs"
import { join } from "node:path"
import { discoverServices } from "@relay/otlp"
import { readSource } from "./files.mjs"
import { Problem } from "./project.mjs"

// Only read manifests. Never evaluate package scripts or traverse symlinks.
function packages(root) {
  const found = []
  const skip = new Set(["node_modules", "dist", "build", "vendor", "coverage", "target"])
  let entries = 0

  function walk(dir) {
    for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (++entries > 50000) {
        throw new Problem("LIMIT", "Choose a smaller workspace.")
      }

      if (item.name.startsWith(".") || skip.has(item.name)) {
        continue
      }

      const file = join(dir, item.name)
      if (item.isDirectory()) {
        walk(file)
      } else if (item.isFile() && item.name === "package.json") {
        const manifest = readSource(file)
        if (typeof manifest?.name === "string" && manifest.name.trim()) {
          found.push(manifest)
        }
      }
    }
  }

  walk(root)
  return found
}

function declared(items, compose, includeExternal) {
  const nodes = new Map(),
    edges = []
  for (const [name] of items) {
    if (nodes.has(name)) {
      throw new Problem("AMBIGUOUS", "Duplicate package " + name)
    }

    nodes.set(name, {
      id: name,
      label: name,
      symbol: compose ? "container" : "server",
      zone: compose ? "Services" : "Packages",
    })
  }

  for (const [from, dependencies] of items) {
    for (const to of new Set(dependencies)) {
      if (!nodes.has(to)) {
        if (!includeExternal) {
          continue
        }

        nodes.set(to, { id: to, label: to, symbol: "external", zone: "External" })
      }

      edges.push({ from, to, label: compose ? "depends_on" : "npm" })
    }
  }

  return {
    id: "dependencies",
    title: compose ? "Compose services" : "Package dependencies",
    nodes: [...nodes.values()],
    edges,
  }
}

export function discover(input, external = false) {
  let diagram
  if (input !== "-" && lstatSync(input).isDirectory()) {
    diagram = declared(
      packages(input).map((m) => [
        m.name,
        Object.keys({ ...m.dependencies, ...m.optionalDependencies, ...m.peerDependencies }),
      ]),
      false,
      external,
    )
  } else {
    const data = readSource(input)
    if (data?.services) {
      const items = Object.entries(data.services).map(([id, service]) => {
        const deps = service?.depends_on
        return [id, Array.isArray(deps) ? deps : Object.keys(deps ?? {})]
      })
      diagram = declared(items, true, true)
    } else {
      diagram = discoverServices(...(Array.isArray(data) ? data : [data]))
    }
  }

  if (!diagram.nodes.length) {
    throw new Problem(
      "EMPTY",
      "Supply a package directory, Compose JSON or OTLP trace export with service names.",
    )
  }

  return { version: "1.0", ...diagram }
}
