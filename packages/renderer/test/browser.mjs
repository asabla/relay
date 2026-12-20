import assert from "node:assert/strict"
import { once } from "node:events"
import { test, before, after } from "node:test"
import { chromium } from "playwright-core"
import { exampleServer } from "../examples/server.mjs"

let server, browser, url
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  server = exampleServer().listen(0, "127.0.0.1")
  await once(server, "listening")
  url = "http://127.0.0.1:" + server.address().port
})
after(async () => {
  await browser?.close()
  server?.close()
})

async function open(t, view = "network", base = url + "/") {
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.setDefaultTimeout(4000)
  await page.goto(base + "#" + view)
  await page.locator("#host svg").waitFor()
  return page
}

test("clicks and keyboard selection work on components, paths and labels", async (t) => {
  const page = await open(t)
  const selected = page.locator("[aria-pressed=true][role=button]")
  await page.locator('[data-node="RX-01"]').click()
  assert.equal(await selected.getAttribute("data-node"), "RX-01")
  await page.locator('[data-edge-label="frames"]').click()
  assert.equal(await selected.getAttribute("data-edge"), "frames")
  assert.match(await page.locator('[aria-label="Selection"]').innerText(), /Queue depth/)
  await page.locator('[data-edge="link"]').click()
  assert.equal(await selected.getAttribute("data-edge"), "link")
  await selected.press("Escape")
  assert.equal(await selected.count(), 0)
  await page.locator('[data-node="ST-01"]').press("Enter")
  assert.equal(await selected.getAttribute("data-node"), "ST-01")
  await selected.press("Space")
  assert.equal(await selected.count(), 0)
})

test("the nested and standalone decoder use the same diagram", async (t) => {
  const page = await open(t)
  await page.locator('[data-scenario="slow"]').click()
  const service = page.locator('[data-node="DC-01"]')
  await service.click()
  const worker = page.locator('[data-node="DC-B"]')
  await worker.waitFor()
  assert.equal(await worker.getAttribute("data-state"), "warning")
  assert.match(await worker.textContent(), /475 ms/)
  await page.getByRole("button", { name: /Ground station network/ }).click()
  assert.ok(await service.evaluate((el) => document.activeElement === el))
  assert.equal(await service.getAttribute("aria-pressed"), "true")
  await page.locator('[data-view="decoder"]').click()
  await worker.waitFor()
  assert.equal(await page.getByRole("button", { name: /Ground station network/ }).count(), 0)
  await page.reload()
  await worker.waitFor()
  assert.equal(await worker.getAttribute("data-state"), "nominal")
  await page.locator('[data-view="manual"]').click()
  await page.locator('[data-node="DC-01"]').waitFor()
  assert.equal(await page.locator("[data-state]").count(), 0)
  assert.match(await page.locator('[aria-label="Selection"]').innerText(), /compressed frames/)
})

test("a silent source expires without moving the diagram or losing selection", async (t) => {
  const page = await open(t)
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") })
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"))
  await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station } = await import("/station.mjs")
    const host = document.createElement("div")
    host.id = "fixture"
    document.body.prepend(host)
    window.display = mount(host, station, {
      bindings: [
        {
          key: "latency",
          target: "DC-01",
          label: "P95 latency",
          unit: "ms",
          warningAbove: 200,
          scaleMax: 500,
          staleAfterMs: 30000,
        },
        { key: "errors", target: "DC-01", label: "Error rate", unit: "%", staleAfterMs: 60000 },
      ],
    })
    window.emit = (value) =>
      window.display.update({ key: "latency", value, unit: "ms", observedAt: Date.now() })
  })
  const decoder = page.locator('#fixture [data-node="DC-01"]')
  await decoder.press("Enter")
  const state = () => decoder.getAttribute("data-state")
  const panel = page.locator('#fixture [aria-label="Selection"]')
  const other = page.locator('#fixture [data-node="GW-01"]')
  const original = await other.innerHTML()
  const location = () => decoder.getAttribute("transform")
  const position = await location()
  const scale = panel.locator("[data-scale]")
  assert.equal(await scale.count(), 1)
  assert.equal(await scale.isVisible(), false)
  assert.equal(await state(), "unknown")
  await page.evaluate(() => window.emit(38))
  assert.equal(await state(), "nominal")
  await page.clock.runFor(1)
  await page.evaluate(() => window.emit(482))
  assert.equal(await state(), "warning")
  assert.ok(await scale.isVisible())
  assert.match(await panel.innerText(), /Warning · 482 ms/)
  assert.match(await panel.innerText(), /Error rate · Unknown/)
  await page.clock.fastForward(30000)
  assert.equal(await state(), "stale")
  assert.match(await panel.innerText(), /30s old/)
  assert.equal(await scale.isVisible(), false)
  for (const value of [-1, 501]) {
    await page.clock.runFor(1)
    await page.evaluate((sample) => window.emit(sample), value)
    assert.equal(await scale.isVisible(), false)
    assert.ok((await panel.innerText()).includes(value + " ms"))
  }

  await page.clock.runFor(1)
  await page.evaluate(() => window.emit(0))
  assert.equal(await state(), "nominal")
  assert.ok(await scale.isVisible())
  assert.equal(await location(), position)
  assert.equal(await other.innerHTML(), original)
  assert.equal(await decoder.getAttribute("aria-pressed"), "true")
  assert.ok(await decoder.evaluate((el) => document.activeElement === el))
})

test("replacement and repeated destruction release subscriptions and listeners", async (t) => {
  const page = await open(t)
  const result = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station } = await import("/station.mjs")
    const host = document.createElement("div")
    let stops = 0,
      calls = 0,
      emit
    const options = {
      bindings: [
        { target: "frames", key: "test", label: "<script>", unit: "ms", staleAfterMs: 1000 },
      ],
      source: {
        subscribe(fn) {
          emit = fn
          return () => stops++
        },
      },
      onSelect() {
        calls++
      },
    }
    const first = mount(host, station, options)
    first.select("frames")
    const detached = host.querySelector("[data-node]")
    const second = mount(host, station, { ...options, theme: "manual" })
    first.destroy()
    detached.dispatchEvent(new MouseEvent("click"))
    const late = emit({ key: "test", value: 0, unit: "ms", observedAt: Date.now() })
    const count = host.children.length
    second.destroy()
    second.destroy()
    return { late, stops, calls, count, remaining: host.children.length }
  })
  assert.deepEqual(result, { late: false, stops: 1, calls: 1, count: 1, remaining: 0 })
})

test("keyboard drill-down, playback and logs follow the selected request", async (t) => {
  const page = await open(t)
  await page.locator('[data-scenario="slow"]').click()
  const trace = await page.locator("#trace").textContent()
  const span = page.locator("#span")
  await page.locator("#play").click()
  assert.match(await page.locator("#step").textContent(), /1\/12 · RX-01 → GW-01/)
  assert.match(await span.textContent(), /route.frames/)
  await page.locator("#pause").click()
  assert.ok(await page.locator("#play").isEnabled())
  for (const operation of [
    /check.frames/,
    /GET \/policy/,
    /forward.frames/,
    /decode.frames · 482 ms/,
  ]) {
    await page.locator("#next").click()
    assert.match(await span.textContent(), operation)
  }

  await page.locator('[data-node="GW-01"]').press("Enter")
  await page.locator('[data-node="EXT-01"]').waitFor()
  assert.equal(await page.locator("#trace").textContent(), trace)
  assert.match(await span.textContent(), /GET \/policy/)
  const spanId = (await span.textContent()).split(" ")[0]
  assert.ok((await page.locator("#log").textContent()).includes(spanId))
  await page.keyboard.press("Escape")
  assert.equal(await page.locator('[data-edge="frames"]').getAttribute("aria-pressed"), "true")
})

test("deep navigation preserves each view and shares one subscription", async (t) => {
  const page = await open(t)
  await page.emulateMedia({ reducedMotion: "reduce" })
  const result = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station } = await import("/station.mjs")
    const host = document.createElement("div")
    host.style.width = "320px"
    document.body.prepend(host)
    const level = (id, detail) => ({
      diagram: {
        ...station,
        id,
        title: id,
        nodes: station.nodes.map((n) => (n.id === "DC-01" ? { ...n, detail } : n)),
      },
      bindings: [
        { target: "DC-01", key: "p95", label: "P95 latency", unit: "ms", staleAfterMs: 5000 },
      ],
    })
    let starts = 0,
      stops = 0,
      emit
    const visits = []
    const root = level("network", "service")
    const display = mount(host, root.diagram, {
      bindings: root.bindings,
      details: [level("service", "worker"), level("worker", "network")],
      source: {
        subscribe(fn) {
          starts++
          emit = fn
          return () => stops++
        },
      },
      onNavigate: (id) => visits.push(id),
    })
    const viewport = host.querySelector("svg").parentElement
    viewport.scrollLeft = 110
    display.select("RX-01")
    const navigation = [display.back(), display.open("GW-01"), display.open("DC-01")]
    display.select("frames")
    navigation.push(display.open("DC-01"), display.open("DC-01"))
    emit({ key: "p95", unit: "ms", value: 73, observedAt: Date.now() })
    const zoomCount = host.getAnimations({ subtree: true }).length
    const pulses = [display.pulse("missing"), display.pulse("DC-01"), display.pulse("frames")]
    const solid = !host
      .querySelector('[data-edge="frames"] path:last-of-type')
      .hasAttribute("stroke-dasharray")
    navigation.push(display.back())
    const restored = display.selected
    display.open("DC-01")
    host.querySelector("nav button").click()
    const focus = document.activeElement.getAttribute("data-node")
    const { selected, diagramId } = display
    const scroll = viewport.scrollLeft
    const value = host.querySelector('[data-node="DC-01"]').dataset.state
    display.destroy()
    return {
      starts,
      stops,
      visits,
      zoomCount,
      navigation,
      pulses,
      solid,
      restored,
      selected,
      diagramId,
      focus,
      scroll,
      value,
    }
  })
  assert.deepEqual(result, {
    starts: 1,
    stops: 1,
    visits: ["service", "worker", "service", "worker", "network"],
    zoomCount: 0,
    navigation: [false, false, true, true, false, true],
    pulses: [false, false, true],
    solid: true,
    restored: "frames",
    selected: "RX-01",
    diagramId: "network",
    focus: "DC-01",
    scroll: 110,
    value: "nominal",
  })
})

test("failed mounts keep the existing manual intact", async (t) => {
  const page = await open(t, "manual")
  const errors = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station, decoder } = await import("/station.mjs")
    const host = document.querySelector("#host")
    const binding = {
      target: "DC-01",
      key: "p95",
      label: "P95 latency",
      unit: "ms",
      staleAfterMs: 5000,
    }
    const attempts = [
      { details: [{ diagram: station }] },
      {
        bindings: [binding],
        details: [{ diagram: decoder, bindings: [{ ...binding, target: "DC-B", unit: "s" }] }],
      },
      {
        bindings: [binding],
        source: {
          subscribe() {
            throw new Error("offline")
          },
        },
      },
    ]
    return attempts.map((options) => {
      try {
        mount(host, station, options)
      } catch (e) {
        return e.message
      }
    })
  })
  assert.match(errors[0], /Duplicate diagram ID/)
  assert.match(errors[1], /inconsistent units/)
  assert.equal(errors[2], "offline")
  await page.locator('[data-node="GW-01"]').click()
  assert.match(await page.locator('[aria-label="Selection"]').innerText(), /Gateway/)
  assert.equal(await page.locator("[data-state]").count(), 0)
})

test("OTLP keeps a request selected across drill-down and fresh gauges", async (t) => {
  const live = exampleServer({ otel: true }).listen(0, "127.0.0.1")
  await once(live, "listening")
  t.after(() => live.close())
  const endpoint = "http://127.0.0.1:" + live.address().port
  const { sendRequest } = await import("../examples/send.mjs")
  const page = await open(t, "network", endpoint + "/otel")
  await page.getByText(/Waiting for data/).waitFor()
  const service = page.locator('[data-node="DC-01"]')
  assert.equal(await service.getAttribute("data-state"), "unknown")
  assert.equal(await page.locator("#scenarios").isVisible(), false)
  const slow = await sendRequest(endpoint, true)
  await page.getByText(slow, { exact: true }).waitFor()
  await page.selectOption("#request", slow)
  assert.equal(await service.getAttribute("data-state"), "warning")
  await service.click()
  await page.getByText(/Second tile decoded after retry/).waitFor()
  const normal = await sendRequest(endpoint)
  await page.locator('[data-node="DC-B"][data-state="nominal"]').waitFor()
  assert.equal(await page.locator("#trace").textContent(), slow)
  assert.match(await page.locator("#log").textContent(), /WARN/)
  await page.selectOption("#request", "")
  assert.equal(await page.locator("#trace").textContent(), normal)
  assert.match(await page.locator("#log").textContent(), /INFO/)
  await page.locator('[data-view="manual"]').click()
  await page.locator('[data-node="DC-01"]').waitFor()
  assert.equal(await page.locator("#request").isVisible(), false)
  assert.equal(await page.locator("#evidence").isVisible(), false)
  assert.equal(await page.locator("[data-state]").count(), 0)
})

test("the simulation replays failed calls without revealing future results", async (t) => {
  const page = await open(t)
  await page.getByRole("link", { name: "Simulation" }).click()
  const orbit = page.locator('#rows [data-key="orbit"]')
  await orbit.first().waitFor()
  assert.equal(await orbit.count(), 2)
  assert.match(await page.locator("#log").innerText(), /Retry in 440 ms/)
  const trace = await page.locator("#trace").textContent()
  await orbit.first().click()
  assert.match(await page.locator("#log").innerText(), /Retry in 220 ms/)
  assert.equal(await page.locator("#parent").innerText(), "Parent · Resolver")
  await page.getByText("Trace and span IDs", { exact: true }).click()
  const parent = (await page.locator("#parent-id").innerText()).split(" ").at(-1)
  await page.locator("#parent").click()
  assert.match(await page.locator("#operation").innerText(), /Resolver/)
  assert.ok((await page.locator("#span").innerText()).endsWith(parent))
  await orbit.first().click()
  assert.equal(await page.locator("#frame").inputValue(), "2")
  await page.locator("#cues button", { hasText: "Complete" }).click()
  assert.equal(await page.locator("#trace").textContent(), trace)
  assert.equal(await orbit.count(), 3)
  assert.equal(await page.locator("#depth").innerText(), "00 jobs")
  assert.equal(await page.locator("#count").innerText(), "18 / 18")
  assert.equal(await page.locator("#phase").innerText(), "Recovered")
  await page.locator("#seek").fill("250")
  assert.equal(await orbit.count(), 1)
  assert.equal(await page.locator("#log").innerText(), "In progress")
  assert.equal(await page.locator('[data-node="orbit"]').getAttribute("data-state"), "nominal")
  await page.locator("#cues button", { hasText: "Baseline" }).click()
  assert.equal(await page.locator("#frame").inputValue(), "")
  await page.locator("#step").click()
  assert.match(await page.locator("#clock").innerText(), /0.180/)
  await page.locator("#cues button", { hasText: "Retry" }).click()
  assert.equal(await page.locator("#trace").textContent(), trace)
})

test("waterfall and map navigation show the same active worker", async (t) => {
  const page = await open(t, "", url + "/simulation")
  await page.locator('[data-scenario="slow"]').click()
  await page.locator('[data-node="processor"]').press("Enter")
  const worker = page.locator('[data-node="east"]')
  await worker.waitFor()
  assert.match(await worker.textContent(), /520 ms/)
  assert.equal(await worker.getAttribute("data-state"), "warning")
  assert.equal(await page.locator("#log").innerText(), "In progress")
  const id = await page.locator("#span").innerText()
  await page.locator('#rows [data-key="verify"]').press("Enter")
  assert.equal(await page.locator('[data-node="verify"]').getAttribute("aria-pressed"), "true")
  await page.locator('#rows [data-key="east"]').click()
  await page.locator("#cues button", { hasText: "Complete" }).click()
  assert.equal(await page.locator("#span").innerText(), id)
  assert.match(await page.locator("#log").innerText(), /exceeded 200 ms/)
  assert.equal(await worker.getAttribute("data-state"), "nominal")
  await page.locator('[data-scenario="nominal"]').click()
  assert.equal(await page.locator("#cues button", { hasText: "Retry" }).isVisible(), false)
  assert.equal(await page.locator("#frame").inputValue(), "")
  assert.equal(await page.locator("#host svg").getAttribute("data-diagram"), "NET 07")
})

test("playback pauses, loops and keeps the selected service visible on narrow screens", async (t) => {
  const page = await open(t, "", url + "/simulation")
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator("#scenario").selectOption("slow")
  await page.locator("#scenario").selectOption("outage")
  const target = await page.locator('[data-node="orbit"]').boundingBox()
  assert.ok(target.x > 0 && target.x + target.width < 390)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator("#play").click()
  await page.waitForFunction(() => document.querySelector("#seek").valueAsNumber > 780)
  await page.locator("#pause").click()
  assert.ok(await page.locator("#play").isEnabled())
  const seek = page.locator("#seek")
  await seek.fill(String(Number(await seek.getAttribute("max")) - 10))
  await page.locator("#play").click()
  await page.getByText("Cycle 02", { exact: true }).waitFor()
  assert.ok(await page.locator("#pause").isEnabled())
  await page.locator("#step").click()
  assert.ok(await page.locator("#pause").isDisabled())
})

test("centering and pulse cleanup work across navigation and destruction", async (t) => {
  const page = await open(t)
  const result = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station, decoder } = await import("/station.mjs")
    const host = document.createElement("div")
    host.style.width = "310px"
    document.body.append(host)
    const display = mount(host, station, { details: [{ diagram: decoder }] })
    const count = () => host.querySelectorAll("path[pathLength]").length
    const centered = [display.center(), display.center("missing"), display.center("UI-01")]
    const scrolled = host.querySelector("svg").parentElement.scrollLeft > 0
    display.select("frames")
    centered.push(display.center())
    display.pulse("frames")
    display.pulse("frames")
    const counts = [count()]
    display.clearPulses()
    counts.push(count())
    display.pulse("frames")
    display.open("DC-01")
    const path = display.path
    display.back()
    counts.push(count())
    display.destroy()
    centered.push(display.center("RX-01"))
    return { centered, scrolled, counts, path }
  })
  assert.deepEqual(result, {
    centered: [false, false, true, true, false],
    scrolled: true,
    counts: [1, 0, 0],
    path: ["SYS 01", "frame-decoder"],
  })
})

test("batches count each accepted sample once and update hidden views", async (t) => {
  const page = await open(t)
  const data = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station, decoder } = await import("/station.mjs")
    const binding = {
      target: "DC-01",
      key: "rate",
      label: "Throughput",
      unit: "tiles/s",
      warningBelow: 900,
      warningAbove: 1100,
      scaleMax: 1200,
      staleAfterMs: 5000,
    }
    const host = document.querySelector("#host")
    const display = mount(host, station, {
      bindings: [binding],
      details: [{ diagram: decoder, bindings: [{ ...binding, target: "DC-B" }] }],
    })
    const sample = { key: "rate", unit: "tiles/s", value: 812, observedAt: Date.now() }
    const accepted = display.updateMany([
      sample,
      sample,
      { ...sample, unit: "ms" },
      { ...sample, key: "missing" },
    ])
    display.open("DC-01")
    display.select("DC-B")
    const result = [
      accepted,
      host.querySelector("[data-reading]").dataset.reading,
      host.querySelector("[data-limit]").textContent,
      host.querySelector("[data-lower]").style.getPropertyValue("--lower"),
    ]
    display.destroy()
    return [...result, display.updateMany([sample])]
  })
  assert.deepEqual(data, [1, "warning", "900–1100 tiles/s", "75%", 0])
})

test("arrows move focus without selecting and modified activation inspects in place", async (t) => {
  const page = await open(t)
  const selected = page.locator("[data-node][aria-pressed=true]")
  const current = () => page.evaluate(() => document.activeElement.dataset.node)
  await page.locator('[data-node="RX-01"]').press("ArrowRight")
  assert.equal(await current(), "GW-01")
  assert.equal(await selected.getAttribute("data-node"), "DC-01")
  await page.keyboard.press("Shift+Enter")
  assert.equal(await selected.getAttribute("data-node"), "GW-01")
  await page.keyboard.press("ArrowRight")
  assert.equal(await current(), "DC-01")
  await page.keyboard.press("ArrowDown")
  assert.equal(await current(), "MQ-01")
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("Enter")
  await page.locator('[data-node="DC-B"]').waitFor()
  await page.keyboard.press("Escape")
  assert.equal(await current(), "DC-01")
})

test("inspect the latest observation and follow a connection by keyboard", async (t) => {
  const page = await open(t)
  await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station, decoder } = await import("/station.mjs")
    const host = document.createElement("main")
    host.id = "fixture"
    document.body.prepend(host)
    const display = mount(host, station, {
      showNavigator: true,
      details: [{ diagram: decoder }],
      bindings: [
        { target: "DC-01", key: "worker.p95", label: "P95", unit: "ms", staleAfterMs: 60000 },
      ],
    })
    display.select("DC-01")
    const sample = { key: "worker.p95", value: 481, unit: "ms", observedAt: Date.now() - 4000 }
    display.update(sample)
    display.update({ ...sample, observedAt: sample.observedAt + 1 })
    window.expected = new Date(sample.observedAt + 1).toISOString()
    window.svg = display.exportSvg({ theme: "manual" })
  })
  const host = page.locator("#fixture")
  assert.equal(
    await host.locator("time").getAttribute("datetime"),
    await page.evaluate(() => window.expected),
  )
  const svg = await page.evaluate(() => window.svg)
  assert.match(svg, /#f5f2e7/)
  assert.doesNotMatch(svg, /481 ms|worker.p95|aria-pressed/)
  assert.match(
    await host.locator('[data-node="DC-01"]').getAttribute("aria-description"),
    /compressed frames/,
  )
  const focus = () => host.locator(":focus").evaluate((el) => el.dataset.node ?? el.dataset.edge)
  await host.getByRole("button", { name: /From Gateway/ }).click()
  assert.equal(await focus(), "frames")
  await page.keyboard.press("ArrowRight")
  assert.equal(await focus(), "DC-01")
  await page.keyboard.press("Home")
  assert.equal(await focus(), "RX-01")
  await page.keyboard.press("End")
  assert.equal(await focus(), "UI-01")
  await host.getByRole("button", { name: /To Decoder/ }).click()
  assert.equal(await focus(), "DC-01")
  await host.getByRole("button", { name: /^Explore inside/ }).click()
  assert.equal(await host.locator("svg").getAttribute("data-diagram"), "frame-decoder")
  await host.locator('[data-node="DC-A"]').click()
  await host.getByRole("button", { name: "Clear selection" }).press("Escape")
  assert.equal(await focus(), "DC-A")
  assert.equal(await host.locator("[data-node][aria-pressed=true]").count(), 0)
})

test("parallel protocols, loops and selection cleanup remain unambiguous", async (t) => {
  const page = await open(t)
  await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station } = await import("/station.mjs")
    const host = document.createElement("main")
    host.id = "fixture"
    document.body.prepend(host)
    const edge = station.edges[0]
    const display = mount(
      host,
      {
        ...station,
        edges: [
          edge,
          { ...edge, id: "backup" },
          { id: "loop", from: edge.from, to: edge.from, label: "Retry" },
        ],
      },
      { showNavigator: true },
    )
    display.select(edge.from)
  })
  const host = page.locator("#fixture")
  const buttons = host.locator("[data-related] button")
  assert.equal(await buttons.filter({ hasText: "Loop · Retry" }).count(), 1)
  assert.equal(await buttons.filter({ hasText: "UDP · link" }).count(), 1)
  await buttons.filter({ hasText: "UDP · backup" }).click()
  assert.equal(await host.locator("[data-edge][data-connected]").count(), 1)
  assert.equal(await host.locator("[data-node][data-connected]").count(), 2)
  assert.equal(
    await host.locator("[data-edge][aria-pressed=true]").getAttribute("data-edge"),
    "backup",
  )
  await host.getByRole("button", { name: "Clear selection" }).click()
  assert.equal(await host.locator("[data-connected]").count(), 0)
})

test("the web component releases and restores its source on reconnect", async (t) => {
  const p = await open(t)
  const result = await p.evaluate(async () => {
    const { registerRelayMap } = await import("/renderer/browser.js")
    const { station } = await import("/station.mjs")
    registerRelayMap()
    const map = document.createElement("relay-map")
    let count = 0
    map.model = {
      diagram: station,
      options: {
        bindings: [
          { key: "latency", target: "DC-01", label: "P95", unit: "ms", staleAfterMs: 5000 },
        ],
        source: {
          subscribe() {
            count++
            return () => count--
          },
        },
      },
    }
    document.body.append(map)
    const values = [count, map.display.diagramId]
    map.remove()
    values.push(count)
    document.body.append(map)
    values.push(count)
    map.model = undefined
    return [...values, count]
  })
  assert.deepEqual(result, [1, "SYS 01", 0, 1, 0])
})

test("manual telemetry is opt-in and readings stay out of exported diagrams", async (t) => {
  const page = await open(t)
  const result = await page.evaluate(async () => {
    const { mount } = await import("@relay/renderer/browser")
    const { station } = await import("/station.mjs")
    const host = document.createElement("div")
    document.body.prepend(host)
    const options = {
      theme: "manual",
      bindings: [
        {
          key: "latency",
          target: "DC-01",
          label: "P95",
          unit: "ms",
          staleAfterMs: 60000,
          warningAbove: 200,
        },
      ],
    }
    const sample = { key: "latency", unit: "ms", observedAt: Date.now(), value: 478 }
    const paper = mount(host, station, options)
    const ignored = paper.update(sample)
    paper.destroy()
    const live = mount(host, station, { ...options, manualTelemetry: true })
    live.select("DC-01")
    const accepted = live.update(sample)
    const status = host.querySelector('[data-node="DC-01"]').dataset.state
    const text = host.querySelector('[aria-label="Selection"]').innerText
    const svg = live.exportSvg()
    live.destroy()
    return { ignored, accepted, status, text, svg }
  })
  assert.equal(result.ignored, false)
  assert.equal(result.accepted, true)
  assert.equal(result.status, "warning")
  assert.match(result.text, /478 ms/)
  assert.match(result.svg, /#f5f2e7/)
  assert.doesNotMatch(result.svg, /478 ms/)
})
