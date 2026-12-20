import assert from "node:assert/strict"
import { once } from "node:events"
import { readdir, readFile } from "node:fs/promises"
import { before, after, test } from "node:test"
import { chromium } from "playwright-core"
import { renderSvg, renderSymbol, symbols, symbolGroups } from "@relay/renderer"
import { station } from "../packages/renderer/examples/station.mjs"
import { meanings } from "./meanings.mjs"
import { preview } from "./preview.mjs"

let server, browser, base
before(async () => {
  server = preview().listen(0, "127.0.0.1")
  await once(server, "listening")
  base = "http://127.0.0.1:" + server.address().port + "/relay/"
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
})
after(async () => {
  await browser?.close()
  server?.close()
})

async function open(t, path = "", options = {}) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(5000)
  const problems = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("response", (response) => {
    if (!response.ok()) {
      problems.push(response.url())
    }
  })
  page.on("request", (request) => {
    if (!request.url().startsWith(base) || request.method() !== "GET") {
      problems.push(request.url())
    }
  })
  t.after(async () => {
    await page.close()
    assert.deepEqual(problems, [])
  })
  await page.goto(base + path)
  return page
}

async function skipToContent(page) {
  const selected = page.url()
  await page.locator(".skip").press("Enter")
  assert.ok(await page.locator("#main:focus").count())
  assert.equal(page.url(), selected)
}

test("the artifact contains browser assets, standalone exports and the skill archive", async () => {
  const files = await readdir(new URL("../dist/pages/", import.meta.url), { recursive: true })
  assert.equal(
    files.filter((name) => name.startsWith("svg/") && name.endsWith(".svg")).length,
    19 * 11,
  )
  const icons = Object.keys(symbols).flatMap((id) =>
    ["manual", "mission-control"].map((theme) => `symbols/${id}-${theme}.svg`),
  )
  assert.deepEqual(files.filter((file) => file.startsWith("symbols/")).sort(), icons.sort())
  assert.ok(
    !files.some((name) =>
      /(?:^|\/)(?:live|receiver|server|send)\.(?:mjs|js)$|node_modules|\.d\.ts|\.env|\.png/.test(
        name,
      ),
    ),
  )
  for (const path of [
    "snapshot",
    "v1/logs",
    "v1/traces",
    "v1/metrics",
    "otel",
    "server.mjs",
    "../index.html",
  ]) {
    assert.equal((await fetch(base + path)).status, 404)
  }

  for (const theme of ["manual", "mission-control"]) {
    const response = await fetch(base + "svg/ground-station-" + theme + ".svg")
    assert.equal(await response.text(), renderSvg(station, { theme }))
  }
})

test("all six views offer the same downloadable Relay skill", async (t) => {
  const page = await open(t, "map.html")
  for (const name of [
    "",
    "map.html",
    "exports.html",
    "symbols.html",
    "simulation.html",
    "lab.html",
  ]) {
    await page.goto(base + name)
    const link = page.getByRole("link", { name: "Download agent skill" })
    assert.equal(await link.getAttribute("href"), "./relay-skill.zip")
    assert.equal(await link.getAttribute("download"), "")
  }

  const response = await fetch(base + "relay-skill.zip")
  assert.equal(response.headers.get("content-type"), "application/zip")
  assert.deepEqual(
    Buffer.from(await response.arrayBuffer()),
    await readFile(new URL("../dist/relay-skill.zip", import.meta.url)),
  )
})

test("map navigation, service details and replay work under the project prefix", async (t) => {
  const page = await open(t, "map.html")
  const map = page.locator("#host svg")
  await map.waitFor()
  assert.deepEqual(await page.locator(".legend span").allTextContents(), [
    "One-way",
    "Event",
    "Stream",
  ])
  await page.locator('[data-scenario="slow"]').click()
  assert.match(await page.locator("#log").textContent(), /WARN/)
  await page.locator('[data-node="DC-01"]').press("Enter")
  await page.locator('[data-node="DC-B"][data-state="warning"]').waitFor()
  assert.match(await page.locator("#span").innerText(), /475 ms/)
  await page.getByRole("button", { name: /Ground station network/ }).click()
  await page.locator("#next").click()
  assert.match(await page.locator("#step").innerText(), /1\/12/)
  await page.locator('[data-view="manual"]').click()
  await page.locator(".manual-note").waitFor()
  const connections = page.locator("#connections li")
  assert.equal(await connections.count(), 2)
  assert.match(await connections.first().innerText(), /GW-01 → DC-01/)
  await page.locator('[data-node="GW-01"]').press("Enter")
  assert.equal(await connections.count(), 3)
  assert.equal(await page.locator("#feed").isVisible(), false)
  assert.equal(await page.locator("[data-reading]").count(), 0)
  assert.equal(await page.locator("#evidence").isVisible(), false)
  await page.getByRole("link", { name: "Simulation" }).click()
  await page.locator("#phase", { hasText: "API outage" }).waitFor()
  await page.locator("#cues button", { hasText: "Complete" }).click()
  assert.equal(await page.locator("#count").innerText(), "18 / 18")
  await page.getByRole("link", { name: "System map" }).click()
  await map.waitFor()
  assert.equal(page.url(), base + "map.html")
})

test("SVG selection, share links and the download use the same rendered image", async (t) => {
  const page = await open(t, "exports.html")
  const slugs = await page
    .locator("#diagram option")
    .evaluateAll((options) => options.map((o) => o.value))
  assert.equal(slugs.length, 19)
  for (const slug of slugs) {
    await page.selectOption("#diagram", slug)
    for (const theme of ["manual", "mission-control"]) {
      await page.locator(`[data-theme="${theme}"]`).click()
      const name = slug + "-" + theme + ".svg"
      const src = base + "svg/" + name
      await page.waitForFunction((url) => document.querySelector("img").src === url, src)
      await page.locator("img").evaluate((img) => img.decode())
      assert.equal(await page.locator(".download").getAttribute("href"), src)
      assert.equal(await page.locator("#open").getAttribute("href"), src)
      assert.ok((await page.locator("#markdown").inputValue()).endsWith("(" + src + ")"))
    }
  }

  await page.reload()
  const download = page.waitForEvent("download")
  await page.locator(".download").click()
  const saved = await download
  assert.equal(saved.suggestedFilename(), "processor-mission-control.svg")
  const image = await readFile(await saved.path(), "utf8")
  assert.equal(image, await (await fetch(base + "svg/processor-mission-control.svg")).text())
  assert.match(image, /Image processor/)
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await skipToContent(page)
  await page.locator("#copy").click()
  await page.getByText("Copied", { exact: true }).waitFor()
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    await page.locator("#markdown").inputValue(),
  )
})

test("all original sizes are available without JavaScript", async (t) => {
  const page = await open(t, "exports.html", { javaScriptEnabled: false })
  const links = page.locator(".static-list a")
  assert.equal(await links.count(), 38)
  assert.ok(await links.first().isVisible())
  await links.last().click()
  assert.equal(page.url(), base + "svg/processor-mission-control.svg")
  assert.equal(await page.locator("svg").getAttribute("data-diagram"), "PR 02")
})

test("mobile navigation keeps overflow inside the diagrams", async (t) => {
  const page = await open(t, "map.html", {
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  })
  for (const section of ["Simulation", "Symbols", "SVG exports", "System map"]) {
    await page.getByRole("link", { name: section, exact: true }).click()
    await page
      .locator(
        section === "SVG exports"
          ? ".paper img"
          : section === "Symbols"
            ? "#property"
            : "#host svg",
      )
      .waitFor()
    assert.equal(
      await page.locator('nav[aria-label="Showcase"] [aria-current]').textContent(),
      section,
    )
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
})

test("scale markers stay at the configured limits in both warning directions", async (t) => {
  const page = await open(t, "map.html")
  for (const [id, marker, fraction] of [
    ["DC-01", "[data-threshold]", 200 / 500],
    ["ST-01", "[data-lower]", 900 / 1200],
  ]) {
    await page.getByRole("combobox", { name: "Find component or link" }).selectOption(id)
    const scale = page.locator("[data-scale]")
    await scale.waitFor()
    const { left, height } = await page.locator(marker).evaluate((element) => {
      const style = getComputedStyle(element, "::before")
      return { left: parseFloat(style.left), height: parseFloat(style.height) }
    })
    const bounds = await scale.boundingBox()
    assert.ok(Math.abs(left - bounds.width * fraction) < 1)
    assert.ok(height > bounds.height)
  }
})

test("pausing preserves the scenario and sample age across views", async (t) => {
  const page = await open(t, "map.html")
  await page.clock.install()
  await page.locator('[data-scenario="slow"]').click()
  const feed = page.locator("#feed")
  await feed.click()
  assert.equal(await feed.innerText(), "Resume feed")
  assert.equal(await page.locator('[data-scenario="slow"]').getAttribute("aria-pressed"), "true")
  assert.ok(await page.locator('[data-scenario="nominal"]').isDisabled())
  await page.locator("#next").click()
  assert.match(await page.locator("#step").innerText(), /1\/12/)
  await page.clock.fastForward(6000)
  await page.locator('[data-view="decoder"]').click()
  await page.locator('[data-node="DC-B"][data-state="stale"]').waitFor()
  const scale = page.locator("[data-scale]")
  assert.equal(await scale.isVisible(), false)
  assert.match(await page.locator("[data-reading]").innerText(), /475 ms/)
  await feed.click()
  await page.locator('[data-node="DC-B"][data-state="warning"]').waitFor()
  assert.equal(await scale.evaluate((el) => el.style.getPropertyValue("--level")), "95%")
  assert.equal(await scale.evaluate((el) => el.style.getPropertyValue("--threshold")), "40%")
  await page.locator('[data-scenario="nominal"]').click()
  await page.locator('[data-node="DC-B"][data-state="nominal"]').waitFor()
  assert.match(await page.locator("#log").innerText(), /INFO/)
})

test("pinned trace time stays distinct from replay time", async (t) => {
  const page = await open(t, "simulation.html")
  assert.match(await page.locator('[data-node="orbit"]').textContent(), /HTTP 503/)
  const time = page.locator("#trace-time")
  assert.match(await time.innerText(), /Following/)
  await page.locator('#rows [data-key="orbit"]').first().click()
  const pinned = await time.innerText()
  assert.match(pinned, /Pinned .*T\+0.180 s/)
  await page.locator("#cues button", { hasText: "Complete" }).click()
  assert.equal(await time.innerText(), pinned)
  assert.equal(await page.locator("#phase").innerText(), "Recovered")
  await page.locator("#cues button", { hasText: "Baseline" }).click()
  assert.match(await time.innerText(), /Following .*T\+0.000 s/)
})

test("an earlier failure stays inspectable after recovery and the log time restores its map", async (t) => {
  const page = await open(t, "simulation.html", { reducedMotion: "reduce" })
  const menu = page.getByRole("combobox", { name: "Inspect an issue" })
  const clock = page.locator("#clock")
  const orbit = page.locator('[data-node="orbit"]')
  await page.locator("#cues button", { hasText: "Complete" }).click()
  const finish = await clock.innerText()
  assert.match(await orbit.textContent(), /HTTP 200/)
  await menu.press("ArrowDown")
  assert.equal(await page.locator("#operation").innerText(), "Orbit EXT #1")
  await menu.press("ArrowDown")
  assert.equal(await page.locator("#operation").innerText(), "Orbit EXT #2")
  await menu.press("ArrowUp")
  assert.equal(await page.locator("#frame").inputValue(), "2")
  assert.equal(await clock.innerText(), finish)
  assert.match(await page.locator("#log").innerText(), /Retry in 220 ms/)
  assert.match(await orbit.textContent(), /HTTP 200/)
  await page.getByRole("button", { name: "Show map at log time T+0.265 s" }).click()
  assert.equal(await clock.innerText(), "T+0.265 s")
  assert.equal(await page.locator("#host time").innerText(), "Latest sample T+0.265 s")
  assert.match(await orbit.textContent(), /HTTP 503/)
  assert.ok(await orbit.evaluate((el) => el === document.activeElement))
  assert.equal(await menu.locator("optgroup option").count(), 1)
  await page.locator("#seek").press("ArrowLeft")
  assert.ok(await menu.isHidden())
  assert.equal(await page.locator("#log").innerText(), "In progress")
  assert.ok(await page.locator("#log-time").isHidden())
})

test("the issue menu keeps its keyboard position when an operation opens a service", async (t) => {
  const page = await open(t, "simulation.html", { reducedMotion: "reduce" })
  const menu = page.locator("#issues")
  await menu.selectOption({ label: "Frame 02 · Processor" })
  await menu.press("ArrowDown")
  assert.equal(await page.locator("#operation").innerText(), "Loader")
  await menu.press("ArrowDown")
  assert.equal(await page.locator("#operation").innerText(), "Resolver")
  assert.ok(await menu.evaluate((el) => document.activeElement === el))
  assert.equal(await page.locator("#host svg").getAttribute("data-diagram"), "NET 07")
})

test("a replay link restores the exact retry and excludes unrelated URL data", async (t) => {
  const page = await open(t, "simulation.html?unused=123")
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await page.locator('#rows [data-key="orbit"]').first().click()
  await page.locator("#cues button", { hasText: "Complete" }).click()
  await page.locator("#evidence summary").click()
  const span = await page.locator("#span").innerText()
  const trace = await page.locator("#trace").innerText()
  const time = await page.locator("#seek").inputValue()
  await page.getByRole("button", { name: "Copy replay link" }).click()
  await page.getByText("Copied", { exact: true }).waitFor()
  const url = new URL(await page.evaluate(() => navigator.clipboard.readText()))
  assert.equal(url.search, "")
  assert.equal(url.pathname, "/relay/simulation.html")
  assert.deepEqual([...new URLSearchParams(url.hash.slice(1)).keys()], ["scenario", "at", "span"])
  await page.goto(url.href)
  await page.locator("#evidence summary").click()
  assert.equal(await page.locator("#trace").innerText(), trace)
  assert.equal(await page.locator("#span").innerText(), span)
  assert.equal(await page.locator("#seek").inputValue(), time)
  assert.equal(await page.locator("#operation").innerText(), "Orbit EXT #1")
  assert.equal(await page.locator("#phase").innerText(), "Recovered")
  assert.match(await page.locator("#log").innerText(), /Retry in 220 ms/)
  assert.ok(await page.locator("#play").isVisible())
})

test("mobile navigation, clipboard fallback and linked service details preserve the selected worker", async (t) => {
  const page = await open(t, "simulation.html", {
    viewport: { width: 320, height: 740 },
    reducedMotion: "reduce",
  })
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }))
  await page.locator("#scenario").selectOption("slow")
  await page.locator("#to-trace").click()
  const menu = page.locator("#issues")
  assert.ok(await menu.evaluate((el) => el === document.activeElement))
  await menu.selectOption({ label: "Frame 02 · Worker B" })
  assert.equal(await page.locator("#duration").innerText(), "520 ms")
  assert.ok(await page.locator("#log-time").isHidden())
  await page.locator("#evidence summary").click()
  await page.locator("#copy-replay").click()
  const input = page.getByLabel("Replay link", { exact: true })
  const url = await input.inputValue()
  assert.ok(
    await input.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length),
  )
  await page.locator("#parent").click()
  assert.ok(await input.isHidden())
  await page.goto(url)
  await page.locator('#rows [data-key="east"][aria-pressed=true]').waitFor()
  assert.equal(await page.locator("#duration").innerText(), "520 ms")
  assert.equal(await page.locator("#log").innerText(), "In progress")
  assert.equal(await page.locator("#scenario").inputValue(), "slow")
  await page.locator("#to-map").click()
  const worker = page.locator('[data-node="east"]')
  assert.ok(await worker.evaluate((el) => el === document.activeElement))
  const box = await worker.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= 740)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test("invalid replay links cannot select future spans or stop the simulator", async (t) => {
  const page = await open(t, "simulation.html")
  const id = await page.locator('#rows [data-key="orbit"]').last().getAttribute("data-id")
  for (const hash of [
    "scenario=unknown",
    "scenario=outage&at=99999&span=missing",
    "scenario=outage&at=129&span=" + id,
  ]) {
    await page.goto(base + "simulation.html#" + hash)
    await page.reload()
    assert.equal(await page.locator("#frame").inputValue(), "")
    assert.equal(await page.locator("#operation").innerText(), "Orbit EXT #2")
    await page.locator("#cues button", { hasText: "Baseline" }).click()
    assert.ok(await page.locator("#issues").isHidden())
  }
})

test("the compact replay controls follow the current event across scenario and width changes", async (t) => {
  const page = await open(t, "simulation.html", { viewport: { width: 390, height: 844 } })
  const scenario = page.getByRole("combobox", { name: "Scenario" })
  const event = page.getByRole("combobox", { name: "Jump to event" })
  const selectedEvent = event.locator("option:checked")
  assert.equal(await scenario.inputValue(), "outage")
  assert.match(await selectedEvent.innerText(), /^Retry/)
  await scenario.selectOption("cascade")
  assert.match(await selectedEvent.innerText(), /^Surge/)
  await event.press("ArrowDown")
  assert.match(await selectedEvent.innerText(), /^Tile B late/)
  assert.equal(await page.locator("#phase").innerText(), "Slow worker")
  await page.locator("#play").click()
  await event.selectOption({ index: 1 })
  assert.ok(await page.locator("#play").isVisible())
  assert.ok(await page.locator("#pause").isHidden())
  assert.match(await selectedEvent.innerText(), /^Baseline/)
  assert.equal(
    await page.locator("#seek").getAttribute("aria-valuetext"),
    await page.locator("#clock").innerText(),
  )
  await page.setViewportSize({ width: 1440, height: 900 })
  assert.ok(await event.isHidden())
  assert.match(await page.locator("#cues [aria-current]").innerText(), /Baseline/)
  assert.equal(await page.locator("[data-scenario][aria-pressed=true]").innerText(), "Cascade")
})

test("inspecting a retry pauses the clock and keeps keyboard focus through service changes", async (t) => {
  const page = await open(t, "simulation.html", { reducedMotion: "reduce" })
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") })
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"))
  const seek = page.locator("#seek")
  const operation = page.locator("#operation")
  assert.equal(await operation.innerText(), "Orbit EXT #2")
  await page.locator("#play").click()
  await page.clock.runFor(100)
  const first = page.getByRole("button", { name: /Orbit EXT #1 45 ms/ })
  await first.press("Enter")
  const frozen = await seek.inputValue()
  await page.clock.runFor(500)
  assert.equal(await seek.inputValue(), frozen)
  assert.equal(await operation.innerText(), "Orbit EXT #1")
  assert.match(await page.locator("#log").innerText(), /Retry in 220 ms/)
  await page.locator("#parent").press("Enter")
  assert.equal(await operation.innerText(), "Resolver")
  const worker = page.locator('#rows [data-key="verify"]')
  await worker.press("Enter")
  assert.ok(await worker.evaluate((row) => row === document.activeElement))
  await first.press("Enter")
  assert.ok(await first.evaluate((row) => row === document.activeElement))
  await page.locator("#cues button", { hasText: "Complete" }).click()
  assert.equal(await operation.innerText(), "Orbit EXT #1")
  await page.getByRole("button", { name: /Orbit EXT #3/ }).click()
  assert.match(await page.locator("#log").innerText(), /returned 200/)
  await seek.fill("250")
  assert.equal(await operation.innerText(), "Orbit EXT #1")
  assert.equal(await page.locator("#duration").innerText(), "30 ms")
  assert.equal(await page.locator("#log").innerText(), "In progress")
  assert.equal(await page.locator('#rows [data-key="orbit"]').count(), 1)
})

test("the standard navigator keeps the selection in view after rotation", async (t) => {
  const page = await open(t, "map.html", {
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  })
  for (const path of ["map.html", "simulation.html"]) {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(base + path)
    const selected = page.locator("[data-node][aria-pressed=true]")
    await selected.waitFor()
    await page.getByRole("button", { name: "Fit diagram to width" }).waitFor({ state: "hidden" })
    await page.setViewportSize({ width: 320, height: 740 })
    await page.waitForFunction(() => {
      const node = document.querySelector("[data-node][aria-pressed=true]")
      const box = node.getBoundingClientRect()
      const frame = node.closest("svg").parentElement.getBoundingClientRect()
      return box.left >= frame.left && box.right <= frame.right
    })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
})

test("the selected component and path remain visible on narrow screens", async (t) => {
  const page = await open(t, "map.html", {
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  })
  const title = page.locator("[data-relay-path] strong")
  const selection = page.locator('[data-node][aria-pressed="true"]')
  const visible = async (target) => {
    const box = await target.boundingBox()
    assert.ok(box && box.x >= 0 && box.x + box.width <= 360)
  }

  await visible(title)
  await visible(selection)
  const before = await title.boundingBox()
  await page.locator("#host svg").evaluate((svg) => (svg.parentElement.scrollLeft = 0))
  assert.deepEqual(await title.boundingBox(), before)
  await page.locator('[data-node="DC-01"]').press("Enter")
  await visible(selection)
  assert.equal(await selection.getAttribute("data-node"), "DC-B")
  await visible(title)
  await visible(page.getByRole("button", { name: /Ground station network/ }))
})

test("the guided route loops across both services and keeps keyboard control", async (t) => {
  const page = await open(t, "map.html", { reducedMotion: "reduce" })
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") })
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"))
  const step = page.locator("#step")
  const pause = page.locator("#pause")
  const segments = page.locator("#legs i")

  async function checkPosition(position) {
    const states = await segments.evaluateAll((items) => items.map((i) => i.dataset.position))
    assert.equal(states.filter((s) => s === "current").length, 1)
    assert.equal(states.indexOf("current"), position - 1)
    assert.ok(states.slice(0, position - 1).every((s) => s === "past"))
    assert.ok(states.slice(position).every((s) => s === "ahead"))
  }

  assert.equal(await segments.count(), 12)
  await page.locator("#play").click()
  await page.clock.runFor(1500)
  await checkPosition(2)
  assert.match(await step.innerText(), /2\/12 · GW-IN/)
  assert.equal(await page.locator("[data-relay-path] strong").innerText(), "Frame gateway")
  assert.ok(await pause.evaluate((button) => document.activeElement === button))
  await page.clock.runFor(7000)
  await checkPosition(7)
  assert.match(await step.innerText(), /7\/12 · DC-IN → DC-B/)
  assert.equal(await page.locator("[data-relay-path] strong").innerText(), "Frame decoder")
  await page.clock.runFor(8400)
  await checkPosition(1)
  assert.match(await step.innerText(), /1\/12 · RX-01/)
  await pause.click()
  const stopped = await step.innerText()
  await page.clock.runFor(3000)
  assert.equal(await step.innerText(), stopped)
  await page.locator("#legs button", { hasText: "Decode" }).click()
  await checkPosition(6)
  assert.match(await step.innerText(), /6\/12/)
  await page.locator('[data-view="decoder"]').click()
  await page.locator("#play").click()
  await page.clock.runFor(5700)
  assert.match(await step.innerText(), /1\/4/)
  assert.ok(await pause.isEnabled())
})

test("continuous playback clears the previous cycle, resumes, and switches scenarios", async (t) => {
  const page = await open(t, "simulation.html", { reducedMotion: "reduce" })
  await page.clock.install({ time: new Date("2026-01-01T10:00:00Z") })
  await page.clock.pauseAt(new Date("2026-01-01T10:00:01Z"))
  const seek = page.locator("#seek")
  const pause = page.locator("#pause")
  const play = page.locator("#play")
  await page.locator('#rows [data-key="orbit"]').first().click()
  await page.locator("#speed").selectOption("1")
  await play.click()
  await page.clock.runFor(2460)
  assert.equal(await page.locator("#count").innerText(), "18 / 18")
  assert.ok(await pause.isEnabled())
  await page.clock.runFor(3740)
  assert.equal(await page.locator("#cycle").innerText(), "CYCLE 03")
  assert.equal(await page.locator("#frame").inputValue(), "")
  assert.ok(await pause.isEnabled())
  await pause.click()
  assert.ok(
    await page
      .locator("#host")
      .evaluate((host) => host.getAnimations({ subtree: true }).length === 0),
  )
  const position = await seek.inputValue()
  await page.clock.runFor(4000)
  assert.equal(await seek.inputValue(), position)
  await play.click()
  await page.clock.runFor(110)
  assert.ok(Number(await seek.inputValue()) > Number(position))
  await page.locator('[data-scenario="cascade"]').click()
  assert.ok(await pause.isEnabled())
  await page.locator("#cues button", { hasText: "Tile B late" }).click()
  assert.ok(await pause.isDisabled())
  assert.equal(await page.locator("#phase").innerText(), "Slow worker")
  assert.equal(await page.locator("#retries").innerText(), "02")
  await page.locator("#cues button", { hasText: "Complete" }).click()
  await page.locator("#step").click()
  assert.equal(await seek.inputValue(), await seek.getAttribute("min"))
  assert.equal(await page.locator("#retries").innerText(), "00")
  assert.equal(await page.locator("#count").innerText(), "01 / 18")
})

test("the library serves both themes for each symbol with and without scripts", async (t) => {
  const page = await open(t, "symbols.html", { javaScriptEnabled: false })
  const links = page.locator("#symbols [data-symbol]")
  assert.equal(await links.count(), Object.keys(symbols).length)
  for (const name of Object.keys(symbols)) {
    for (const theme of ["manual", "mission-control"]) {
      const response = await fetch(base + "symbols/" + name + "-" + theme + ".svg")
      assert.equal(await response.text(), renderSymbol(name, { theme }))
    }
  }

  await links.first().click()
  assert.equal(page.url(), base + "symbols/antenna-manual.svg")
})

test("each symbol explains its role in the catalog and selected preview", async (t) => {
  const page = await open(t, "symbols.html#group=Patterns&symbol=fanout")
  const descriptions = await page
    .locator("#symbols [data-symbol]")
    .evaluateAll((links) =>
      Object.fromEntries(
        links.map((link) => [link.dataset.symbol, link.getAttribute("aria-description")]),
      ),
    )
  assert.deepEqual(Object.keys(meanings).sort(), Object.keys(symbols).sort())
  assert.deepEqual(descriptions, meanings)
  const meaning = page.locator("#meaning")
  assert.equal(await meaning.innerText(), "Splits one input across parallel paths.")
  await page.getByLabel("Find a symbol").fill("gather")
  assert.equal(await meaning.innerText(), "Combines results from parallel paths.")
  await page.getByRole("button", { name: "Manual" }).click()
  assert.equal(await meaning.innerText(), meanings.fanin)
})

test("symbol search, deep links, copying and downloads use the visible selection", async (t) => {
  const page = await open(t, "symbols.html#symbol=bus&theme=manual")
  const filter = page.locator("#filter")
  assert.equal(await page.locator("#spec h2").innerText(), "Event bus")
  await filter.fill("SATELLITE")
  assert.equal(await page.locator("#property").textContent(), 'symbol: "satellite"')
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await skipToContent(page)
  await page.locator("#copy").click()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'symbol: "satellite"')
  await page.reload()
  const download = page.waitForEvent("download")
  await page.locator(".download").click()
  assert.equal((await download).suggestedFilename(), "satellite-manual.svg")
  await filter.fill("unlisted")
  assert.equal(await page.locator("#spec").isVisible(), false)
  await page.locator("#reset").click()
  assert.equal(
    await page.locator("#symbols [data-symbol]:visible").count(),
    Object.keys(symbols).length,
  )
})

test("the component picker inspects services without drilling in and fit is reversible", async (t) => {
  const page = await open(t, "map.html", {
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  })
  const picker = page.getByRole("combobox", { name: "Find component" })
  const fit = page.getByRole("button", { name: "Fit diagram to width" })
  const width = () => page.locator("#host svg").evaluate((el) => el.clientWidth)
  const initial = await width()
  assert.ok(initial > 360)
  await picker.selectOption("GW-01")
  assert.equal(await page.locator('[data-node="GW-01"]').getAttribute("aria-pressed"), "true")
  await fit.click()
  assert.ok((await width()) <= 360)
  await page.locator('[data-node="DC-01"]').click()
  await picker.selectOption("DC-B")
  assert.equal(await picker.locator('optgroup[label="Components"] option').count(), 4)
  assert.equal(await picker.locator('optgroup[label="Connections"] option').count(), 4)
  await picker.selectOption("in-b")
  assert.equal(await page.locator('[data-edge="in-b"]').getAttribute("aria-pressed"), "true")
  await picker.selectOption("DC-B")
  assert.ok((await width()) <= 360)
  await fit.click()
  assert.ok((await width()) > 360)
  const box = await page.locator('[data-node="DC-B"]').boundingBox()
  assert.ok(box.x > 0 && box.x + box.width < 360)
})

test("categories, keywords and keyboard selection work together on narrow screens", async (t) => {
  const page = await open(t, "symbols.html#group=Compute&theme=manual", {
    viewport: { width: 320, height: 720 },
  })
  const select = page.getByLabel("Category")
  const filter = page.getByLabel("Find a symbol")
  const visible = page.locator("#symbols [data-symbol]:visible")
  const preview = page.locator("#spec h2")
  assert.equal(await visible.count(), symbolGroups.Compute.length)
  await filter.fill("K8S")
  assert.equal(await visible.count(), 2)
  await visible.last().focus()
  await page.keyboard.press("Enter")
  await page.waitForURL(/symbol=pod&theme=manual&group=Compute/)
  await page.reload()
  assert.equal(await select.inputValue(), "Compute")
  assert.equal(await preview.innerText(), "Pod")
  await filter.fill("otel")
  assert.ok(await page.locator("#no-results").isVisible())
  await page.getByRole("button", { name: "Mission control" }).click()
  assert.equal(await filter.inputValue(), "otel")
  assert.equal(await visible.count(), 0)
  await page.getByRole("button", { name: "Manual" }).click()
  await page.locator("#reset").click()
  assert.equal(await select.inputValue(), "")
  await filter.fill("OTLP")
  assert.equal(
    await visible.count(),
    symbolGroups.Observability.length +
      symbolGroups.Pipelines.length +
      symbolGroups.Measurements.length +
      symbolGroups.Diagnostics.length,
  )
  await select.selectOption("Pipelines")
  await filter.fill("otel exporter")
  assert.equal(await visible.count(), 1)
  assert.equal(await preview.innerText(), "Exporter")
  await page.getByRole("button", { name: "Mission control" }).click()
  await page.waitForURL(/symbol=exporter&theme=mission-control&group=Pipelines/)
  assert.match(
    await page.locator(".download").getAttribute("href"),
    /exporter-mission-control.svg$/,
  )
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
})

test("all symbols have distinct thumbnails and clear the SVG frame in both themes", async (t) => {
  const page = await open(t, "symbols.html")
  const failures = await page.evaluate(async () => {
    const thumbnails = new Map()
    const canvas = document.createElement("canvas")
    canvas.width = 120
    canvas.height = 96
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    const failures = []
    for (const link of document.querySelectorAll("#symbols [data-symbol]")) {
      for (const theme of ["manual", "mission-control"]) {
        const image = new Image()
        image.src = "./symbols/" + link.dataset.symbol + "-" + theme + ".svg"
        await image.decode()
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(image, 0, 0)
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        let ink = 0
        let clipped = false
        for (let i = 3; i < pixels.length; i += 4) {
          if (!pixels[i]) {
            continue
          }

          ink++
          const x = Math.floor(i / 4) % canvas.width
          const y = Math.floor(i / 4 / canvas.width)
          if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) {
            clipped = true
          }
        }

        if (!ink || clipped) {
          failures.push(image.src)
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(image, 0, 0, 50, 40)
        const thumbnail = canvas.toDataURL()
        if (thumbnails.has(thumbnail)) {
          failures.push([image.src, thumbnails.get(thumbnail)])
        }

        thumbnails.set(thumbnail, image.src)
      }
    }

    return failures
  })
  assert.deepEqual(failures, [])
})

test("keyboard browsing follows the filtered grid and the selected theme", async (t) => {
  const page = await open(t, "symbols.html#group=Mission&theme=manual")
  const visible = page.locator("#symbols [data-symbol]:visible")
  const focus = () => page.locator("#symbols :focus").getAttribute("data-symbol")
  await visible.first().focus()
  await page.keyboard.press("ArrowDown")
  assert.equal(await focus(), symbolGroups.Mission[5])
  await page.setViewportSize({ width: 390, height: 900 })
  await page.keyboard.press("ArrowUp")
  assert.equal(await focus(), symbolGroups.Mission[3])
  await page.keyboard.press("End")
  assert.equal(await focus(), "chronometer")
  await page.keyboard.press("Enter")
  await page.waitForSelector("#symbols [data-symbol=chronometer][aria-current]")
  assert.match(await page.locator(".download").getAttribute("href"), /chronometer-manual\.svg$/)
  await page.getByLabel("Category").selectOption("")
  await page.locator("#filter").fill("OTEL span")
  assert.equal(await page.locator("[data-symbol=span]").isVisible(), true)
  await visible.last().focus()
  await page.keyboard.press("Home")
  assert.equal(await focus(), await visible.first().getAttribute("data-symbol"))
  await page.keyboard.press("ArrowDown")
  assert.equal(await focus(), await visible.last().getAttribute("data-symbol"))
  await page.locator("#filter").fill("AI")
  assert.equal(await visible.count(), symbolGroups.AI.length)
})

test("flight lab edits, searches, navigates, rewinds and separates demo readings", async (t) => {
  const p = await open(t, "lab.html", { reducedMotion: "reduce" })
  const host = p.locator("#drawing")
  await host.locator("[data-viewport]").press("/")
  const search = p.getByRole("combobox", { name: "Search all views" })
  assert.ok(await search.evaluate((el) => el === document.activeElement))
  await search.fill("validator")
  await search.press("Enter")
  await host.locator('[data-node="VAL"][aria-pressed=true]').waitFor()
  const tools = p.getByRole("button", { name: "Map tools" })
  await tools.click()
  await p.getByRole("button", { name: "Previous selection" }).click()
  await host.locator('[data-node="ORD"][aria-pressed=true]').waitFor()
  await host.getByLabel("Include notes").check()
  const drawing = p.waitForEvent("download")
  await host.getByRole("button", { name: "Save SVG", exact: true }).click()
  assert.match(await readFile(await (await drawing).path(), "utf8"), /data-note="ORD"/)
  await p.getByRole("button", { name: "Next selection" }).click()
  await host.locator('[data-node="VAL"]').waitFor()
  assert.equal(await host.getByLabel("Include notes").isVisible(), false)
  await p.getByRole("button", { name: "Inspector", exact: true }).click()
  await p.getByRole("combobox", { name: "Dependency direction" }).selectOption("upstream")
  assert.equal(await host.locator("[data-node][data-faded]").count(), 2)
  const diagram = host.locator("svg[data-diagram]")
  const width = () => diagram.evaluate((e) => e.clientWidth)
  const initial = await width()
  await p.getByRole("button", { name: "Zoom in", exact: true }).click()
  assert.ok((await width()) > initial)
  await p.getByRole("button", { name: "Fit selection" }).click()
  await p.getByRole("button", { name: "Fit map" }).click()
  assert.equal(await tools.getAttribute("aria-expanded"), "false")
  await tools.click()
  await p.keyboard.press("Escape")
  assert.equal(await tools.getAttribute("aria-expanded"), "false")
  assert.equal(await diagram.getAttribute("data-diagram"), "order-internals")
  await p.getByRole("button", { name: "Edit", exact: true }).click()
  await p.locator("#caption").fill("Inspection")
  await p.locator("#apply").click()
  assert.match(await host.locator('[data-node="VAL"]').textContent(), /Inspection/)
  await p.locator("#undo").click()
  await p.getByRole("button", { name: "Replay", exact: true }).click()
  await p.locator("#filters summary").click()
  await p.locator("#request").selectOption({ index: 20 })
  await p.locator("#filter-log").fill("WARN")
  assert.equal(await p.locator("#waterfall button").count(), 3)
  await p.locator("#waterfall button").first().click()
  assert.match(await p.locator("#evidence-log").textContent(), /WARN/)
  await p.locator("#seek").press("Home")
  assert.equal(await p.locator("#waterfall button").count(), 0)
  assert.equal(await p.locator("#evidence-log").textContent(), "")
  const upload = async (id, value) =>
    p.locator(id).setInputFiles({
      name: "local.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(value)),
    })
  await p.getByRole("button", { name: "Project", exact: true }).click()
  await upload("#project-file", {
    version: "1.0",
    id: "app",
    title: "App",
    nodes: [{ id: "A", symbol: "server", label: "Entry" }],
    edges: [],
  })
  await host.locator('[data-node="A"]').waitFor()
  assert.ok(await p.locator("#playback").isDisabled())
  await upload("#data-file", {
    samples: [{ key: "A", value: 12, unit: "ms", observedAt: 1000 }],
    spans: [],
  })
  await p.locator("#meters svg").first().waitFor()
  assert.match(await p.locator("#meters").textContent(), /12 ms/)
  await upload("#project-file", {})
  await p.locator("#problem:not(:empty)").waitFor()
  assert.equal(await host.locator('[data-node="A"]').count(), 1)
})

test("the lab opens on the selected service on a narrow phone and loops the demo", async (t) => {
  const page = await open(t, "lab.html", {
    viewport: { width: 320, height: 900 },
    reducedMotion: "reduce",
  })
  const box = await page.locator('[data-node="ORD"][aria-pressed=true]').boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 320)
  await page.locator("#seek").press("End")
  await page.locator("#seek").press("ArrowLeft")
  await page.locator("#playback").click()
  await page.waitForFunction(() => Number(document.querySelector("#seek").value) < 5000)
  assert.equal(await page.locator("#playback").textContent(), "Pause")
  await page.locator("#playback").click()
  assert.equal(await page.locator("#playback").textContent(), "Play")
})

test("the lab keeps editing, files and map tools out of the default reading view", async (t) => {
  const page = await open(t, "lab.html", {
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  })
  const edit = page.getByRole("button", { name: "Edit", exact: true })
  const files = page.getByRole("button", { name: "Project", exact: true })
  for (const id of ["#edit", "#files", "#source", "#request", "#filter-log", "[data-more]"]) {
    assert.ok(await page.locator(id).isHidden())
  }

  assert.ok(await page.locator("[data-header]").isHidden())
  await page.locator("#show-tools").click()
  assert.ok(await page.getByRole("combobox", { name: "Search all views" }).isVisible())
  await page.locator("#show-tools").click()
  assert.ok(await page.locator("#waterfall button").first().isVisible())
  const frame = await page.getByLabel("Map viewport").boundingBox()
  assert.ok(frame.y < 330, `Map starts at ${frame.y}px on a phone`)
  await files.press("Enter")
  assert.ok(await page.locator("#open-project").evaluate((el) => el === document.activeElement))
  await edit.press("Space")
  assert.ok(await page.locator("#files").isHidden())
  await page.locator("#caption").press("Escape")
  assert.ok(await edit.evaluate((el) => el === document.activeElement))
  assert.ok(await page.locator("#edit").isHidden())
  for (const kind of ["dial", "segments", "scope"]) {
    await page.locator("#instrument").selectOption(kind)
    assert.equal(await page.locator("#meters svg").count(), 1)
    assert.match(await page.locator("#meters svg").getAttribute("aria-label"), /438 ms/)
  }
})

test("the recorder follows the selected component and clears unrelated evidence", async (t) => {
  const p = await open(t, "lab.html", { reducedMotion: "reduce" })
  const line = p.locator("#waterfall button").filter({ hasText: "insert" })
  assert.equal(await line.getAttribute("aria-description"), "WARN")
  await line.click()
  assert.equal(await p.locator("#signal").inputValue(), "DB")
  assert.match(await p.locator("#evidence-log").textContent(), /WARN/)
  assert.match(await p.locator("#meters").textContent(), /433 ms/)
  await p.locator('[data-node="WEB"]').click()
  assert.match(await p.locator("#meters").textContent(), /No recorded signal/)
  assert.equal(await p.locator("#evidence-log").textContent(), "")
  assert.equal(await p.locator("#waterfall [aria-pressed=true]").count(), 0)
  await p.locator("#seek").press("Home")
  assert.equal(await p.locator("#seek").getAttribute("aria-valuetext"), "0.00 s")
  await p.locator("#seek").press("ArrowRight")
  assert.equal(await p.locator("#seek").inputValue(), "978")
  await p.locator("#seek").press("End")
  await p.locator("#waterfall button").first().focus()
  assert.equal(await p.locator("#playback").textContent(), "Play")
})

test("inspector follows endpoints and keeps the selected item on screen after resizing", async (t) => {
  const p = await open(t, "lab.html", {
    viewport: { width: 1440, height: 950 },
    reducedMotion: "reduce",
  })
  await p.locator("#show-tools").click()
  await p.getByRole("button", { name: "Inspector", exact: true }).click()
  const links = p.getByRole("button", { name: /^(Incoming from|Outgoing to) / })
  assert.equal(await links.count(), 3)
  await links.filter({ hasText: "SQL" }).click()
  assert.equal(await p.locator("[data-edge]:focus").getAttribute("data-edge"), "edge-3")
  assert.match(await p.locator("[data-edge]:focus").getAttribute("aria-label"), /SQL/)
  await p.getByRole("button", { name: "To PostgreSQL · DB" }).click()
  await p.setViewportSize({ width: 320, height: 800 })
  await p.waitForFunction(() => {
    const box = document.querySelector('[data-node="DB"]').getBoundingClientRect()
    const frame = document.querySelector('[aria-label^="Map viewport"]').getBoundingClientRect()
    return (
      box.width > 75 &&
      box.x >= frame.x &&
      box.right <= frame.right &&
      box.y >= frame.y &&
      box.bottom <= frame.bottom
    )
  })
  const search = p.getByRole("combobox", { name: "Search all views" })
  await search.fill("order")
  await search.press("ArrowDown")
  await search.press("ArrowDown")
  assert.equal(await p.locator("[data-node][aria-pressed=true]").getAttribute("data-node"), "DB")
  await search.press("Escape")
  assert.equal(await search.inputValue(), "")
  await search.fill("ORD")
  await search.press("Enter")
  assert.equal(await p.locator("[data-node][aria-pressed=true]").getAttribute("data-node"), "ORD")
})

test("every skill prompt pairs the saved preview with its project, map and download", async (t) => {
  const page = await open(t)
  const names = ["routing", "checkout", "distribution", "traces", "compose", "packages"]
  for (const name of names) {
    await page.selectOption("#example", name)
    for (const suffix of ["", "-edited"]) {
      const slug = name + suffix
      await page.locator('#json[download="' + slug + '.relay.json"]').waitFor()
      assert.equal(
        await page.locator("#image").getAttribute("src"),
        "./examples/" + slug + "-preview.svg",
      )
      await page.locator("#image").evaluate((img) => img.decode())
      assert.equal(await page.locator("#lab").getAttribute("href"), "./lab.html?example=" + slug)
      for (const [id, extension] of Object.entries({
        json: "relay.json",
        html: "html",
        svg: "svg",
      })) {
        const link = page.locator("#" + id)
        const file = slug + "." + extension
        assert.equal(await link.getAttribute("download"), file)
        const path = await link.getAttribute("href")
        assert.equal(path, "./examples/" + file)
        const result = await fetch(new URL(path, base))
        assert.ok(result.ok)
        const body = await result.text()
        assert.ok(body.includes(id === "html" ? "<html" : id === "svg" ? "<svg" : '"nodes"'))
      }

      if (!suffix) {
        await page.locator("#next").press("Enter")
      }
    }
  }

  await page.reload()
  await page.locator("#heading", { hasText: "Review a dependency change" }).waitFor()
  await page.locator("#initial").click()
  await page.locator("#heading", { hasText: "Map a repository" }).waitFor()
})

test("the setup and SVG dialogs restore focus and the map opens the same revision", async (t) => {
  const page = await open(t, "#routing/edit")
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  await skipToContent(page)
  await page.locator("#copy").click()
  const prompt = await page.locator("#prompt").innerText()
  await page.getByText("Prompt copied", { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), prompt)
  await page.locator("#start").press("Enter")
  assert.equal(
    await page.locator("#startBox a[download]").getAttribute("href"),
    "./relay-skill.zip",
  )
  await page.locator("#use").click()
  await page.locator("#use", { hasText: "Prompt copied" }).waitFor()
  const both = await page.evaluate(() => navigator.clipboard.readText())
  assert.ok(both.startsWith("Use $relay") && both.endsWith(prompt))
  await page.keyboard.press("Escape")
  assert.ok(await page.locator("#start:focus").count())
  await page.locator("#enlarge").press("Enter")
  await page.locator("#zoom").click()
  await page.locator("#content .zoom").waitFor()
  await page.keyboard.press("Escape")
  assert.ok(await page.locator("#enlarge:focus").count())
  await page.locator("#open").press("Enter")
  await page.waitForURL(base + "map.html?example=routing-edited")
  await page.locator('[data-node="SAT"]').first().waitFor()
  assert.equal(await page.locator('[data-node="ALM"]').count(), 0)
  await page.getByRole("link", { name: "View prompt →" }).click()
  await page.waitForURL(base + "#routing/edit")
})

test("the skill examples remain downloadable without scripts", async (t) => {
  const page = await open(t, "", { javaScriptEnabled: false })
  const links = page.locator("main noscript a")
  assert.equal(await links.count(), 36)
  assert.ok(await links.first().isVisible())
  assert.equal(await page.locator(".demo").isVisible(), false)
})

test("a skill example can be edited in the Lab without adding demo telemetry", async (t) => {
  const page = await open(t, "#routing")
  await page.locator("#lab").click()
  await page.locator('[data-node="RX"]').first().waitFor()
  assert.ok(await page.locator("#playback").isDisabled())
  await page.locator('[aria-controls="edit"]').click()
  await page.locator("#edges").click()
  await page.selectOption("#edge", "RX-DEC")
  assert.equal(await page.locator("#waypoint").inputValue(), "encrypt")
  await page.selectOption("#waypoint", "transform")
  await page.locator("#annotation").fill("Convert format")
  await page.locator("#apply").click()
  await page.locator('[data-waypoint="transform"]').first().waitFor()
  const source = JSON.parse(await page.locator("#editor").inputValue())
  const edge = source.edges.find((e) => e.id === "RX-DEC")
  assert.ok(await page.locator("#unsaved").isVisible())
  assert.equal(edge.annotation, "Convert format")
  assert.equal(edge.waypoint, "transform")
  assert.equal(source.nodes.length, 11)
  await page.locator("#undo").click()
  await page.locator('[data-waypoint="encrypt"]').first().waitFor()
  assert.ok(await page.locator("#unsaved").isHidden())
  await page.locator('[aria-controls="files"]').click()
  const download = page.waitForEvent("download")
  await page.locator("#save-project").click()
  assert.deepEqual(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
    await (await fetch(base + "examples/routing.relay.json")).json(),
  )
})

test("the trace example follows both payment attempts into the recorder", async (t) => {
  const page = await open(t, "#traces/edit")
  await page.locator("#lab").click()
  await page.locator("#origin", { hasText: "Synthetic trace" }).waitFor()
  const first = page.locator("#waterfall button", { hasText: "payments 503" })
  const second = page.locator("#waterfall button", { hasText: "payments 200" })
  assert.match(await first.textContent(), /80 ms/)
  assert.match(await second.textContent(), /45 ms/)
  await first.click()
  assert.match(await page.locator("#evidence-log").innerText(), /3333333333333333/)
  assert.match(await page.locator("#evidence-log strong").innerText(), /HTTP 503 · 80 ms/)
  assert.equal(await first.getAttribute("aria-description"), "HTTP 503")
  await second.click()
  assert.match(await page.locator("#evidence-log").innerText(), /4444444444444444/)
  assert.equal(await page.locator("#signal").inputValue(), "payments")
})

test("the diagram guide starts collapsed and legacy service links still work", async (t) => {
  const page = await open(t, "map.html")
  assert.equal(await page.locator("#inspect").getAttribute("aria-expanded"), "false")
  assert.ok(await page.locator(".inspector").isHidden())
  await page.locator("#inspect").press("Enter")
  assert.ok(await page.locator(".inspector").isVisible())
  await page.goto(base + "#decoder")
  await page.waitForURL(base + "map.html#decoder")
  await page.locator('[data-node="DC-B"]').waitFor()
})

test("code and publication controls preserve the selected symbol and diagram", async (t) => {
  const page = await open(t, "symbols.html#symbol=antenna")
  await page.locator("[data-code=json]").click()
  assert.deepEqual(JSON.parse(await page.locator("#property").textContent()), { symbol: "antenna" })
  await page.locator("#example-link").click()
  await page.selectOption("#width", "1120")
  await page.selectOption("#profile", "monochrome")
  await page.waitForURL(/profile=monochrome/)
  await page.reload()
  assert.equal(await page.locator("#width").inputValue(), "1120")
  const url = base + "svg/ground-station-monochrome-1120.svg"
  assert.equal(await page.locator(".download").getAttribute("href"), url)
  assert.ok((await page.locator("#markdown").inputValue()).includes(url))
  assert.equal(
    await page.locator(".paper img").evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth
    }),
    1120,
  )
})

test("the skill demo keeps its diagram and file controls together on desktop", async (t) => {
  const page = await open(t, "", { viewport: { width: 1440, height: 900 } })
  await page.evaluate(() => document.fonts.ready)
  await page.locator("#image").evaluate((image) => image.decode())
  const image = await page.locator("#image").boundingBox()
  assert.ok(image.width > 850)
  const explore = await page.locator("#open").boundingBox()
  const json = await page.locator("#json").boundingBox()
  assert.ok(explore.y + explore.height <= image.y)
  assert.ok(json.y >= image.y + image.height - 1)
  assert.ok(image.width > 1300)
  const prompt = await page.locator(".request").boundingBox()
  assert.ok(prompt.y > json.y && prompt.y + prompt.height <= 900)
  assert.ok(json.y + json.height <= 900)
  assert.ok(json.x + json.width <= 1440)
})

test("an unknown project link opens the Lab with a clear fallback", async (t) => {
  const page = await open(t, "lab.html?example=unknown")
  await page
    .getByText(/Unknown example/)
    .first()
    .waitFor()
  assert.ok(await page.locator("#playback").isEnabled())
  assert.equal(await page.locator("#origin").textContent(), "Demo · 30 s")
})

test("the selected revision follows the reader through the shared navigation", async (t) => {
  const page = await open(t, "#routing/edit")
  const nav = page.getByRole("navigation", { name: "Showcase" })
  const visit = (name) => nav.getByRole("link", { name, exact: true }).click()
  await visit("System map")
  await page.locator('#drawing [data-node="SAT"]').waitFor()
  assert.equal(await page.locator('[data-node="ALM"]').count(), 0)
  await page.locator("#locate").click()
  assert.equal(await page.locator("#paths [aria-pressed=true]").getAttribute("data-path"), "DEC-DB")
  await visit("Lab")
  await page.locator('#drawing [data-node="SAT"]').waitFor()
  assert.equal(JSON.parse(await page.locator("#editor").inputValue()).nodes.length, 5)
  await visit("SVG exports")
  await page.locator(".paper img[src$='routing-edited-manual.svg']").waitFor()
  assert.equal(await page.locator("#diagram").inputValue(), "routing-edited")
  await page.locator("[data-preset=runbook]").click()
  await page.locator(".paper img[src$='routing-edited-monochrome-1120.svg']").waitFor()
  await page.locator("#revision").click()
  await page.locator(".paper img[src$='routing-monochrome-1120.svg']").waitFor()
  await visit("Skill demo")
  await page.locator("#heading", { hasText: "Route satellite telemetry" }).waitFor()
})

test("all project maps show their real connections and support drill-down", async (t) => {
  const page = await open(t, "map.html")
  for (const name of ["checkout", "distribution", "routing", "compose", "packages", "traces"]) {
    for (const suffix of ["", "-edited"]) {
      const slug = name + suffix
      await page.goto(base + "map.html?example=" + slug)
      const model = await (await fetch(base + "examples/" + slug + ".relay.json")).json()
      await page.locator("#paths button").first().waitFor()
      assert.equal(await page.locator("#paths button").count(), model.edges.length)
      await page.locator("#locate").click()
      if (slug === "checkout") {
        await page.locator('[data-node="VAL"]').waitFor()
        continue
      }

      await page.locator("#drawing [data-edge][aria-pressed=true]").first().waitFor()
      await page.locator("#paths button").last().click()
      const current = await page.locator("#paths button").last().getAttribute("data-path")
      assert.equal(
        await page
          .locator("#drawing [data-edge][aria-pressed=true]")
          .first()
          .getAttribute("data-edge"),
        current,
      )
    }
  }
})

test("the simulation keeps the complete diagram and controls in view on desktop", async (t) => {
  const page = await open(t, "simulation.html", { viewport: { width: 1440, height: 900 } })
  await page.evaluate(() => document.fonts.ready)
  const frame = await page.locator("#host svg").boundingBox()
  assert.ok(frame.x > 0 && frame.x + frame.width <= 1440)
  const timeline = await page.locator("#cues").boundingBox()
  assert.ok(timeline.y + timeline.height <= 900)
  await page.locator("[data-scenario=slow]").click()
  await page.locator("#scenario-title", { hasText: "Slow worker" }).waitFor()
  const time = await page.locator("#seek").inputValue()
  await page.locator(".jump-trace").click()
  assert.equal(await page.locator("#seek").inputValue(), time)
  assert.ok(await page.locator("#operations:focus").count())
})

test("expanding the workspace preserves the service and selected connection", async (t) => {
  const page = await open(t, "map.html?example=checkout", {
    viewport: { width: 1440, height: 900 },
  })
  await page.locator("#paths button").first().waitFor()
  await page.locator("#locate").click()
  await page.locator('[data-node="VAL"]').waitFor()
  await page.locator("#paths button").first().click()
  const edge = page.locator("#drawing [data-edge][aria-pressed=true]").first()
  const selected = await edge.getAttribute("data-edge")
  const height = async () => (await page.locator("#drawing").boundingBox()).height
  const normal = await height()
  await page.locator(".expand").click()
  assert.ok((await height()) > normal + 160)
  assert.equal(await edge.getAttribute("data-edge"), selected)
  await page.keyboard.press("Escape")
  assert.equal(await height(), normal)
  assert.equal(await edge.getAttribute("data-edge"), selected)
})

test("the project map opens as a drawing and reveals tools on demand", async (t) => {
  const page = await open(t, "map.html?example=routing", { viewport: { width: 1440, height: 900 } })
  const frame = page.locator("#drawing svg[data-diagram]")
  await frame.waitFor()
  assert.ok((await frame.boundingBox()).width > 900)
  const search = page.getByRole("combobox", { name: "Search all views" })
  assert.ok(await page.locator("[data-header]").isHidden())
  await page.locator('[data-edge="RX-DEC"]').first().press("Enter")
  await page.locator("#map-hint", { hasText: "encrypts" }).waitFor()
  await page.locator("[data-viewport]").press("/")
  assert.ok(await search.evaluate((element) => element === document.activeElement))
  await page.locator("#show-tools").click()
  assert.ok(await search.isHidden())
  await page.locator("[data-summary]").getByRole("button", { name: "Inspect" }).click()
  assert.ok(await search.isVisible())
  await page.selectOption("#example", "")
  await page.locator("#tour #host svg").waitFor()
})

test("all views put the main drawing or symbol grid below the heading", async (t) => {
  const page = await open(t, "", { viewport: { width: 1440, height: 900 } })
  for (const [path, selector] of [
    ["", "#enlarge"],
    ["map.html?example=distribution", "#drawing"],
    ["simulation.html", "#host svg[data-diagram]"],
    ["lab.html?example=traces", "#drawing"],
    ["symbols.html", "[data-group]"],
    ["exports.html", ".proof"],
  ]) {
    await page.goto(base + path)
    const area = page.locator(selector).first()
    await area.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const box = await area.boundingBox()
    const heading = await page.locator("main h1").boundingBox()
    assert.ok(
      box.width >= 1300 && box.x < 65 && box.y > heading.y + heading.height && box.y < 285,
      path,
    )
    assert.equal(
      await page.locator("html").evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(245, 242, 231)",
    )
  }
})

test("linked exports restore their settings before accepting size changes", async (t) => {
  const page = await open(t, "#distribution")
  const { promise, resolve } = Promise.withResolvers()
  await page.route(/exports-[^/]+\.js$/, async (route) => {
    await promise
    await route.continue()
  })
  const load = page.goto(
    base + "exports.html#diagram=routing&theme=manual&width=1440&profile=manual",
  )
  try {
    await page.locator("#width").waitFor({ state: "attached" })
    assert.ok(await page.locator("#width").isHidden())
  } finally {
    resolve()
    await load
  }

  assert.equal(await page.locator("#width").inputValue(), "1440")
  await page.selectOption("#width", "1120")
  await page.selectOption("#profile", "monochrome")
  await page.locator(".paper img[src$='routing-monochrome-1120.svg']").waitFor()
})

test("every downloadable map opens offline in Manual with the published components and notes", async (t) => {
  const page = await browser.newPage({
    offline: true,
    colorScheme: "dark",
    reducedMotion: "reduce",
  })
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("request", (request) => {
    if (!request.url().startsWith("file:")) {
      errors.push(request.url())
    }
  })
  t.after(() => page.close())
  const directory = new URL("../dist/pages/examples/", import.meta.url)
  const files = await readdir(directory)
  const projects = files.filter((name) => name.endsWith(".relay.json"))
  assert.equal(projects.length, 12)
  for (const file of projects) {
    const slug = file.replace(".relay.json", "")
    const project = JSON.parse(await readFile(new URL(file, directory), "utf8"))
    assert.equal(project.theme, "manual", slug)
    await page.goto(new URL(slug + ".html", directory).href)
    const workspace = page.locator("[data-relay-workspace]")
    assert.equal(await workspace.getAttribute("data-relay-theme"), "manual", slug)
    assert.equal(
      await workspace.locator("[data-inspector]:visible,[data-views]:visible").count(),
      0,
      slug,
    )
    const drawing = workspace.locator("svg[data-diagram]")
    assert.equal(await drawing.getAttribute("data-diagram"), project.id)
    assert.equal(await drawing.locator("[data-node]").count(), project.nodes.length)
    assert.equal(await drawing.locator("[data-edge]").count(), project.edges.length)
    assert.ok((await drawing.locator("[data-zone]").count()) >= 2, slug)
    const notes = await drawing.locator("text tspan").allTextContents()
    for (const edge of project.edges) {
      if (edge.annotation) {
        assert.ok(notes.includes(edge.annotation), slug + " / " + edge.annotation)
      }
    }
  }

  assert.deepEqual(errors, [])
})

test("screen and print drawings keep the same section headings and connection notes as the project", async (t) => {
  const page = await open(t, "exports.html")
  const slugs = await page
    .locator("#diagram option")
    .evaluateAll((options) => options.map((o) => o.value))
  for (const slug of slugs) {
    const manual = await (await fetch(base + "svg/" + slug + "-manual.svg")).text()
    assert.ok((manual.match(/data-zone=/g) ?? []).length >= 2, slug)
    assert.ok(manual.includes('fill="#f5f2e7"'), slug)
  }

  const directory = new URL("../dist/pages/examples/", import.meta.url)
  for (const name of (await readdir(directory)).filter((file) => file.endsWith(".relay.json"))) {
    const slug = name.replace(".relay.json", "")
    const model = JSON.parse(await readFile(new URL(name, directory), "utf8"))
    const paths = [
      "examples/" + slug + "-preview.svg",
      "examples/" + slug + ".svg",
      "svg/" + slug + "-manual.svg",
      "svg/" + slug + "-mission-control.svg",
    ]
    for (const path of paths) {
      const svg = await (await fetch(base + path)).text()
      for (const zone of new Set(model.nodes.map((node) => node.zone))) {
        assert.ok(svg.includes('data-zone="' + zone + '"'), path + " / " + zone)
      }

      for (const edge of model.edges) {
        if (edge.annotation) {
          assert.ok(
            svg.includes(">" + edge.annotation + "</tspan>"),
            path + " / " + edge.annotation,
          )
        }
      }
    }
  }
})

test("export links open the corresponding station or simulation detail", async (t) => {
  const page = await open(t, "exports.html")
  for (const [slug, id] of [
    ["gateway", "frame-gateway"],
    ["decoder", "frame-decoder"],
    ["intake", "IN 01"],
    ["processor", "PR 02"],
  ]) {
    await page.goto(base + "exports.html#diagram=" + slug)
    await page.locator("#explore").click()
    await page.locator('#host svg[data-diagram="' + id + '"]').waitFor()
    assert.ok(await page.locator(".legend").isHidden())
    if (slug === "gateway" || slug === "decoder") {
      await page.locator("#station-export").click()
      await page.locator("main[data-ready]").waitFor()
      assert.equal(await page.locator("#diagram").inputValue(), slug)
    }
  }
})
