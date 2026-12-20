import { checkoutDiagram } from "./projects.mjs"
import { repository, paymentHistory } from "./inputs.mjs"
import { execFileSync } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { examples } from "./examples.mjs"

const bundle = new URL("../dist/skill/relay/", import.meta.url)
const cli = fileURLToPath(new URL("scripts/relay.mjs", bundle))

function revise(name, project, history) {
  if (name === "routing") {
    const keep = new Set(["SAT", "RX", "DEC", "DSP", "DB"])
    project.nodes = project.nodes.filter((node) => keep.has(node.id))
    project.edges = project.edges.filter((edge) => keep.has(edge.from) && keep.has(edge.to))
    project.nodes.find((node) => node.id === "DB").at = [2, 1]
    project.title = "Ground station · Downlink"
  } else if (name === "checkout") {
    const to = (id) => project.edges.find((edge) => edge.to === id)
    Object.assign(to("ORD"), { waypoint: "retry", annotation: "2 retries" })
    to("DB").annotation = "Orders"
    Object.assign(to("BUS"), { kind: "event", annotation: "Order placed" })
  } else if (name === "distribution") {
    project.nodes = project.nodes.filter((node) => node.id !== "ALM")
    project.edges = project.edges.filter((edge) => edge.to !== "ALM")
    project.edges.find((edge) => edge.to === "ARC").annotation = "Retain 90 d"
  } else if (name === "traces") {
    const call = project.edges.find((edge) => edge.to === "payments")
    Object.assign(call, {
      waypoint: "retry",
      label: "Payment",
      annotation: history.spans
        .filter((span) => span.key === "payments")
        .sort((a, b) => a.startedAt - b.startedAt)
        .map((span) => span.httpStatus + " · " + span.durationMs + " ms")
        .join(" / "),
    })
  } else if (name === "compose") {
    Object.assign(
      project.nodes.find((node) => node.id === "db"),
      { label: "PostgreSQL", symbol: "database" },
    )
    Object.assign(
      project.nodes.find((node) => node.id === "cache"),
      { label: "Redis", symbol: "cache" },
    )
  } else {
    throw new Error("Missing follow-up for " + name)
  }
}

function run(...args) {
  return execFileSync(process.execPath, [cli, ...args], { encoding: "utf8" })
}

async function exportExample(directory, slug, project) {
  const name = fileURLToPath(new URL(slug, directory))
  const source = name + ".relay.json"
  await writeFile(source, JSON.stringify({ ...project, theme: "manual" }, null, 2) + "\n")
  run("validate", source)
  const print = ["--profile", "manual", "--width", "1024"]
  const review = JSON.parse(run("review", source, ...print, "--json"))
  if (!review.passed) {
    throw new Error("Review " + slug + " " + JSON.stringify(review))
  }

  run("render", source, ...print, "-o", name + ".svg")
  run("render", source, "--preset", "documentation", "-o", name + ".html")
}

function discover(path) {
  return JSON.parse(run("discover", path))
}

async function pair(directory, name) {
  if (name === "packages") {
    const projects = await repository(directory, discover)
    // Keep the packages in place so the new edge is the only change.
    const position = { web: [0, 0], orders: [1, 0], audit: [2, 1], storage: [2, 0] }
    for (const project of projects) {
      for (const node of project.nodes) {
        node.at = position[node.id]
        node.zone = ["Entry point", "Orders", "Dependencies"][node.at[0]]
        node.symbol = "package"
        node.label =
          { orders: "Orders", web: "Web", storage: "Storage", audit: "Audit" }[node.id] + " package"
      }
    }

    return projects
  }

  let original, history
  if (["traces", "compose"].includes(name)) {
    const input = new URL(name + ".json", directory)
    await writeFile(input, await readFile(new URL("./inputs/" + name + ".json", import.meta.url)))
    original = discover(fileURLToPath(input))
    if (name === "traces") {
      original.title = "Payments"
      const roles = {
        gateway: { symbol: "gateway", label: "API gateway", zone: "Ingress", at: [0, 0] },
        checkout: {
          symbol: "microservice",
          label: "Checkout service",
          zone: "Checkout",
          at: [1, 0],
        },
        payments: { symbol: "payment", label: "Payment service", zone: "Downstream", at: [2, 0] },
        ledger: { symbol: "server", label: "Ledger service", zone: "Downstream", at: [2, 1] },
      }
      for (const node of original.nodes) {
        Object.assign(node, roles[node.id])
      }

      history = paymentHistory(JSON.parse(await readFile(input, "utf8")))
      await writeFile(new URL("recording.json", directory), JSON.stringify(history))
    } else {
      const roles = {
        web: { label: "Web server", zone: "Web", at: [0, 0], symbol: "server" },
        api: { label: "API service", zone: "Application", at: [1, 0], symbol: "api" },
        db: { label: "Database", zone: "Data services", at: [2, 0] },
        cache: { label: "Cache service", zone: "Data services", at: [2, 1] },
      }
      for (const node of original.nodes) {
        Object.assign(node, roles[node.id])
      }
    }
  } else {
    original = JSON.parse(await readFile(new URL("assets/" + name + ".relay.json", bundle), "utf8"))
    if (name === "checkout") {
      original = checkoutDiagram(original)
    }
  }

  const edited = structuredClone(original)
  revise(name, edited, history)
  return [original, edited]
}

// Build from the same templates and executable that visitors download.
export async function generateExamples(output) {
  const directory = new URL("examples/", output)
  await mkdir(directory)
  const gallery = []
  for (const name of Object.keys(examples)) {
    const [initial, edited] = await pair(directory, name)
    await exportExample(directory, name, initial)
    const source = fileURLToPath(new URL(name + ".relay.json", directory))
    gallery.push([name, JSON.parse(run("layout", source))])
    const revision = name + "-edited"
    await exportExample(directory, revision, edited)
    const updated = fileURLToPath(new URL(revision + ".relay.json", directory))
    gallery.push([revision, JSON.parse(run("layout", updated))])
  }

  return gallery
}
