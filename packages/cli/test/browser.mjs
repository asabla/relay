import { test } from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { chromium } from "playwright-core"

test("standalone HTML works offline, preserves text and opens detail views", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-browser-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
    colorScheme: "dark",
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("request", (request) => {
    if (!request.url().startsWith("file:")) {
      errors.push(request.url())
    }
  })
  const project = JSON.parse(
    readFileSync(new URL("../skill/assets/checkout.relay.json", import.meta.url), "utf8"),
  )
  project.nodes[0].label = "</script><script>window.injected=true</script>"
  project.details[0].title = "Order processing"
  const html = join(dir, "checkout.html")
  execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL("../dist/relay.mjs", import.meta.url)),
      "render",
      "-",
      "--target",
      "edge-3",
      "--theme",
      "manual",
      "--output",
      html,
    ],
    { input: JSON.stringify(project), cwd: dir },
  )
  await page.goto(pathToFileURL(html).href)
  assert.equal(await page.title(), project.title)
  assert.ok(await page.getByRole("button", { name: "Switch to dark theme" }).isVisible())
  assert.equal(await page.evaluate(() => window.injected), undefined)
  assert.equal(
    await page.locator('[data-node="WEB"] text').first().textContent(),
    project.nodes[0].label,
  )
  assert.equal(
    await page.locator("[data-edge][aria-pressed=true]").getAttribute("data-edge"),
    "edge-3",
  )
  const tools = page.getByRole("button", { name: "Map tools" })
  assert.equal(await tools.getAttribute("aria-expanded"), "false")
  await tools.click()
  const marked = page.waitForEvent("download")
  await page.getByRole("button", { name: "Save highlighted SVG" }).click()
  const highlighted = await marked
  assert.equal(highlighted.suggestedFilename(), "checkout-edge-3.svg")
  assert.match(readFileSync(await highlighted.path(), "utf8"), /<desc>Highlighted edge-3/)
  await page.locator('[data-node="ORD"]').click()
  assert.equal(
    await page.locator("[data-node][aria-pressed=true]").getAttribute("data-node"),
    "ORD",
  )
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  const inspector = page.locator("[data-inspector]")
  assert.ok(await inspector.getByText("Order processing", { exact: false }).isVisible())
  await inspector.getByRole("button", { name: /^Explore inside/ }).click()
  assert.equal(
    await page.locator("svg[data-diagram]").getAttribute("data-diagram"),
    "order-internals",
  )
  await tools.click()
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Save SVG" }).click()
  const file = await download
  assert.equal(file.suggestedFilename(), "order-internals.svg")
  const svg = readFileSync(await file.path(), "utf8")
  assert.match(svg, /data-diagram="order-internals"/)
  assert.doesNotMatch(svg, /data-node="WEB"|<script|aria-pressed/)
  await page.locator("[data-crumb]").filter({ hasText: "Checkout platform" }).click()
  assert.equal(await page.locator("svg[data-diagram]").getAttribute("data-diagram"), "checkout")
  const staticPage = await browser.newPage({ offline: true, javaScriptEnabled: false })
  await staticPage.goto(pathToFileURL(html).href)
  assert.match(await staticPage.locator("svg desc").textContent(), /^Highlighted edge-3/)
  assert.equal(await staticPage.locator("svg").getAttribute("data-diagram"), "checkout")
  assert.equal(
    await staticPage.locator('[data-node="WEB"] text').first().textContent(),
    project.nodes[0].label,
  )
  assert.deepEqual(errors, [])
})

async function openExplorer(t, viewport, { hasTouch = false, nested = false, wide = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "relay-explorer-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, "explore.html")
  const project = JSON.parse(
    readFileSync(new URL("../skill/assets/checkout.relay.json", import.meta.url), "utf8"),
  )
  project.details[0].nodes[1].description = "Check shipping address in orders.ts"
  if (nested) {
    project.details[0].nodes[1].detail = "validation"
    project.details.push({
      id: "validation",
      title: "Validation rules",
      nodes: [{ id: "RULE", label: "Address check", symbol: "function" }],
      edges: [],
    })
  }

  project.nodes.forEach((node, column) => {
    node.at = [wide ? column * 2 : column, column % 2]
  })
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL("../dist/relay.mjs", import.meta.url)), "render", "-", "-o", file],
    { input: JSON.stringify(project), cwd: dir },
  )

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
    viewport,
    hasTouch,
    colorScheme: "light",
  })
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL(file).href)
  return page
}

async function visibleNodes(page) {
  return page.locator("[data-node]").evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const frame = node.ownerSVGElement.parentElement.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        return (
          box.left >= frame.left - 1 &&
          box.right <= frame.right + 1 &&
          box.top >= frame.top - 1 &&
          box.bottom <= frame.bottom + 1
        )
      })
      .map((node) => node.dataset.node)
      .sort(),
  )
}

test("clicking empty space clears the selection while dragging keeps it", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const frame = page.getByLabel("Map viewport")
  const orders = page.locator('[data-node="ORD"]')
  const clear = page.getByRole("button", { name: "Clear selection" })
  await orders.click()
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  await page.getByLabel("Dependency direction").selectOption("upstream")
  await page.getByRole("button", { name: "Zoom in" }).click()
  const selected = page.url()
  const box = await frame.boundingBox()
  const x = box.x + 90
  const y = box.y + 20
  const before = await mapPosition(frame)

  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 60, y, { steps: 4 })
  assert.notEqual((await mapPosition(frame))[0], before[0])
  await page.mouse.move(x, y, { steps: 4 })
  await page.mouse.up()
  assert.equal(await orders.getAttribute("aria-pressed"), "true")
  assert.equal(page.url(), selected)
  assert.ok(await clear.isVisible())

  await page.mouse.click(x, y)
  assert.equal(await orders.getAttribute("aria-pressed"), "false")
  assert.equal(await clear.isVisible(), false)
  assert.equal(await frame.locator("[data-faded],[data-dependency]").count(), 0)
  assert.notEqual(page.url(), selected)
  await page.goBack()
  await page.locator('[data-node="ORD"][aria-pressed=true]').waitFor()
  assert.equal(await page.getByLabel("Dependency direction").inputValue(), "upstream")
})

test("a background tap clears a connection selected by its label", async (t) => {
  const page = await openExplorer(t, { width: 390, height: 844 }, { hasTouch: true })
  const frame = page.getByLabel("Map viewport")
  const edge = frame.locator('[data-edge="edge-2"]')
  await frame.locator('[data-edge-label="edge-2"]').tap()
  assert.equal(await edge.getAttribute("aria-pressed"), "true")
  await frame.tap({ position: { x: 20, y: 20 } })
  assert.equal(await edge.getAttribute("aria-pressed"), "false")
})

test("the mouse wheel zooms around the cursor only over the canvas", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const frame = page.getByLabel("Map viewport")
  const map = frame.locator("svg[data-diagram]")
  const box = await frame.boundingBox()
  const x = Math.round(box.x + box.width * 0.65)
  const y = Math.round(box.y + box.height / 2)
  await page.getByRole("button", { name: "Zoom in" }).click()
  const before = await map.boundingBox()
  const fraction = (x - before.x) / before.width

  await page.mouse.move(x, y)
  await page.mouse.wheel(0, -100)
  await page.waitForFunction(
    (width) => document.querySelector("svg[data-diagram]").getBoundingClientRect().width > width,
    before.width,
  )
  const after = await map.boundingBox()
  assert.ok(Math.abs(after.x + fraction * after.width - x) < 2)
  await page.mouse.wheel(0, 100)
  await page.waitForFunction(
    (width) => document.querySelector("svg[data-diagram]").getBoundingClientRect().width < width,
    after.width,
  )
  const restored = await map.boundingBox()
  assert.ok(Math.abs(restored.width - before.width) < 2)

  await frame.dispatchEvent("wheel", { deltaY: 120, shiftKey: true, clientX: x, clientY: y })
  await frame.dispatchEvent("wheel", { deltaX: 120, deltaY: 2, clientX: x, clientY: y })
  assert.equal((await map.boundingBox()).width, restored.width)
  await frame.dispatchEvent("wheel", { deltaMode: 1, deltaY: -3, clientX: x, clientY: y })
  const enlarged = await map.boundingBox()
  assert.ok(enlarged.width > restored.width)

  const views = page.getByRole("navigation", { name: "Views" })
  await page.getByRole("button", { name: "Views", exact: true }).click()
  await views.hover()
  await page.mouse.wheel(0, -100)
  await page.getByRole("button", { name: "Map tools" }).click()
  assert.equal((await map.boundingBox()).width, enlarged.width)
})

test("map controls stay reachable beside the minimap on a phone", async (t) => {
  const page = await openExplorer(t, { width: 320, height: 800 })
  const viewport = page.getByLabel("Map viewport")
  const zoom = page.getByRole("button", { name: "Zoom in" })
  const fit = page.getByRole("button", { name: "Fit selection" })
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  const direction = page.getByLabel("Dependency direction")
  assert.equal(await fit.isVisible(), false)
  assert.equal(await direction.isVisible(), false)
  await page.locator('[data-node="ORD"]').click()
  assert.ok(await direction.isVisible())
  await zoom.click()
  await zoom.click()
  const frame = await viewport.boundingBox()
  const mini = await page.getByRole("button", { name: /Minimap/ }).boundingBox()
  for (const control of [zoom, fit, page.getByRole("button", { name: "Fit map" })]) {
    const rect = await control.boundingBox()
    assert.ok(rect.x >= frame.x && rect.x + rect.width <= frame.x + frame.width)
    assert.ok(rect.y >= frame.y && rect.y + rect.height <= frame.y + frame.height)
    assert.ok(rect.x + rect.width <= mini.x || rect.y + rect.height <= mini.y)
  }

  await fit.click()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
})

test("initial framing and focus include dependencies on a wide map", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  assert.deepEqual(await visibleNodes(page), ["BUS", "DB", "GW", "ORD", "WEB"])
  await page.locator('[data-node="ORD"]').click()
  await page.getByRole("button", { name: "Fit selection" }).click()
  const visible = await visibleNodes(page)
  for (const id of ["GW", "ORD", "DB", "BUS"]) {
    assert.ok(visible.includes(id), id)
  }
})

test("search previews descriptions without navigating and browser history restores selection", async (t) => {
  const page = await openExplorer(t, { width: 390, height: 844 })
  const search = page.getByRole("combobox", { name: "Search all views" })
  await page.locator('[data-node="GW"]').click()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await search.fill("ORD")
  const list = page.getByRole("listbox", { name: "Search results" })
  const popup = await list.boundingBox()
  assert.ok(popup.x >= 0 && popup.x + popup.width <= page.viewportSize().width)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const results = list.getByRole("option")
  const total = await results.count()
  assert.ok(total > 2)
  for (let i = 0; i < total; i++) {
    await search.press("ArrowDown")
    assert.equal(await results.nth(i).getAttribute("aria-selected"), "true")
  }

  await search.press("Escape")
  assert.equal(await search.inputValue(), "")
  await search.press("Enter")
  assert.equal(await page.locator("[data-node][aria-pressed=true]").getAttribute("data-node"), "GW")
  await search.fill("orders.ts")
  await search.press("ArrowDown")
  assert.equal(await page.locator("[data-node][aria-pressed=true]").getAttribute("data-node"), "GW")
  await search.press("Enter")
  const selected = page.locator('[data-node="VAL"][aria-pressed=true]')
  await selected.waitFor()
  await page.reload()
  await selected.waitFor()
  await page.goBack()
  await page.locator('[data-node="GW"][aria-pressed=true]').waitFor()
  await page.goForward()
  await selected.waitFor()
})

function mapPosition(viewport) {
  return viewport.evaluate((frame) => [
    frame.scrollLeft,
    frame.scrollTop,
    frame.querySelector("svg").clientWidth,
  ])
}

test("Inspector frees the map width without clearing the selected path", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const toggle = page.getByRole("button", { name: "Inspector", exact: true })
  const panel = page.getByRole("complementary", { name: "Selection" })
  const frame = page.getByLabel("Map viewport")
  const orders = page.locator('[data-node="ORD"]')
  const direction = page.getByLabel("Dependency direction")
  assert.equal(await toggle.getAttribute("aria-expanded"), "false")
  assert.equal(await panel.isVisible(), false)
  await orders.click()
  assert.equal(await panel.isVisible(), false)
  await page.getByRole("button", { name: "Inspect", exact: true }).click()
  assert.ok(await panel.isVisible())
  const width = (await frame.boundingBox()).width
  await orders.click()
  await direction.selectOption("upstream")
  const selected = page.url()
  await toggle.press("Enter")
  assert.equal(await toggle.getAttribute("aria-expanded"), "false")
  assert.equal(await panel.isVisible(), false)
  assert.ok((await frame.boundingBox()).width > width)
  assert.equal(page.url(), selected)
  assert.equal(await orders.getAttribute("aria-pressed"), "true")
  assert.deepEqual(await visibleNodes(page), ["BUS", "DB", "GW", "ORD", "WEB"])

  await page.getByRole("button", { name: "Views", exact: true }).click()
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  assert.equal(await panel.isVisible(), false)
  await toggle.click()
  assert.ok(await page.getByRole("navigation", { name: "Views" }).isVisible())
  assert.equal(await direction.inputValue(), "upstream")
  assert.equal(page.url(), selected)
})

test("a hidden Inspector follows navigation on a phone", async (t) => {
  const page = await openExplorer(t, { width: 320, height: 800 }, { hasTouch: true })
  const toggle = page.getByRole("button", { name: "Inspector", exact: true })
  const panel = page.locator("[data-inspector]")
  const frame = page.getByLabel("Map viewport")
  await toggle.tap()
  const height = (await frame.boundingBox()).height
  await toggle.tap()
  assert.ok((await frame.boundingBox()).height > height)
  await page.locator('[data-node="ORD"] [data-open]').tap()
  await page.locator('[data-node="VAL"]').tap()
  assert.equal(await panel.isVisible(), false)
  assert.equal(await toggle.getAttribute("aria-controls"), await panel.getAttribute("id"))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await toggle.tap()
  assert.ok(await panel.isVisible())
  assert.equal((await frame.boundingBox()).height, height)
  assert.equal(await panel.locator("[data-name]").textContent(), "Validator")
})

test("Views folds branches independently and reveals a linked diagram", async (t) => {
  const page = await openExplorer(t, { width: 1440, height: 900 }, { nested: true })
  const toggle = page.getByRole("button", { name: "Views", exact: true })
  const views = page.getByRole("navigation", { name: "Views" })
  const branch = views.getByRole("button", { name: /^(Expand|Collapse) Order service/ })
  const child = views.getByRole("button", { name: /^Validation rules/ })
  assert.equal(await toggle.getAttribute("aria-expanded"), "false")
  assert.equal(await views.isVisible(), false)
  await toggle.click()
  assert.equal(await branch.getAttribute("aria-expanded"), "false")
  assert.equal(await child.isVisible(), false)
  const overview = page.url()
  await branch.press("Enter")
  assert.ok(await child.isVisible())
  assert.equal(page.url(), overview)
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  assert.ok(await child.isVisible())
  await child.click()
  await page.locator('svg[data-diagram="validation"]').waitFor()
  await page.reload()
  await toggle.click()
  assert.equal(await branch.getAttribute("aria-expanded"), "true")
  assert.equal(await child.getAttribute("aria-current"), "true")
  await branch.click()
  assert.equal(await child.isVisible(), false)
  assert.ok(await page.locator('svg[data-diagram="validation"]').isVisible())
  await views.getByRole("button", { name: /Close views/i }).click()
  assert.equal(await views.isVisible(), false)
  assert.ok(await toggle.evaluate((button) => button === document.activeElement))
})

test("nested map arrows stand out only on the active component", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const orders = page.locator('[data-node="ORD"]')
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  const gateway = page.locator('[data-node="GW"]')
  const fill = () => orders.locator("[data-disc]").evaluate((disc) => getComputedStyle(disc).fill)

  for (const theme of ["light", "dark"]) {
    if (theme === "dark") {
      await page.getByRole("button", { name: "Switch to dark theme" }).click()
    }

    const idle = await fill()
    await orders.hover()
    const active = await fill()
    assert.notEqual(active, idle)
    await gateway.hover()
    assert.equal(await fill(), idle)
    await orders.click()
    await gateway.hover()
    assert.equal(await fill(), active)
    await page.getByRole("button", { name: "Clear selection" }).click()
    await gateway.click()
    assert.equal(await fill(), idle)
  }
})

test("the corner badge opens the nested map directly at overview zoom", async (t) => {
  const page = await openExplorer(t, { width: 390, height: 844 }, { hasTouch: true, wide: true })
  const map = page.getByLabel("Map viewport")
  const badge = map.locator('[data-node="ORD"] [data-open]')
  assert.equal(await map.locator("[data-open]").count(), 1)
  const box = await badge.boundingBox()
  assert.ok(box.width >= 19 && box.height >= 19, `Badge target is ${box.width}px wide`)
  const disc = await badge.locator("[data-disc]").boundingBox()
  assert.ok(disc.width >= 13, `Visible arrow is ${disc.width}px wide`)
  await badge.tap()
  await page.locator('svg[data-diagram="order-internals"]').waitFor()
})

test("view navigation restores the parent zoom, pan and selection", async (t) => {
  const page = await openExplorer(t, { width: 1440, height: 900 })
  const toggle = page.getByRole("button", { name: "Views", exact: true })
  const views = page.getByRole("navigation", { name: "Views" })
  const orders = page.locator('[data-node="ORD"]')
  const viewport = page.getByLabel("Map viewport")
  await orders.click()
  await toggle.click()
  await page.waitForFunction(() => {
    const frame = document.querySelector("[data-viewport]")
    return frame.scrollWidth <= frame.clientWidth + 1
  })
  assert.deepEqual(await visibleNodes(page), ["BUS", "DB", "GW", "ORD", "WEB"])
  await page.getByRole("button", { name: "Zoom in" }).click()
  await viewport.evaluate((frame) => {
    frame.scrollLeft = 47
  })
  const original = await mapPosition(viewport)
  assert.equal(original[0], 47)
  await views.getByRole("button", { name: /Order service/ }).click()
  await page.locator('svg[data-diagram="order-internals"]').waitFor()
  await page.goBack()
  await orders.waitFor()
  assert.equal(await orders.getAttribute("aria-pressed"), "true")
  assert.deepEqual(await mapPosition(viewport), original)
})

test("theme follows the system until changed and preserves the current map", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const light = "rgb(245, 242, 231)"
  const dark = "rgb(16, 27, 30)"
  assert.equal(await background(), light)
  await page.locator('[data-node="ORD"]').click()
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  const direction = page.getByLabel("Dependency direction")
  await direction.selectOption("upstream")
  const zoom = page.getByRole("button", { name: "Zoom in" })
  await zoom.click()
  await zoom.click()
  const viewport = page.getByLabel("Map viewport")
  await viewport.evaluate((frame) => {
    frame.scrollLeft = 83
  })
  const before = await mapPosition(viewport)
  assert.equal(before[0], 83)
  const url = page.url()
  const toggle = page.getByRole("button", { name: /Switch to (light|dark) theme/i })
  await toggle.click()
  assert.equal(await background(), dark)
  assert.equal(page.url(), url)
  assert.deepEqual(await mapPosition(viewport), before)
  assert.equal(await direction.inputValue(), "upstream")
  assert.equal(await page.locator('[data-node="ORD"]').getAttribute("aria-pressed"), "true")
  await page.reload()
  assert.equal(await background(), dark)
  await toggle.click()
  assert.equal(await background(), light)
})

test("keyboard users can inspect, follow a connection and open a detail", async (t) => {
  const page = await openExplorer(t, { width: 1280, height: 720 })
  const orders = page.locator('[data-node="ORD"]')
  const focused = page.locator("[data-node]:focus, [data-edge]:focus")
  assert.equal(await page.locator('[data-diagram] [tabindex="0"]').count(), 1)
  await orders.press("Enter")
  assert.equal(await orders.getAttribute("aria-pressed"), "true")
  await page.keyboard.press("]")
  assert.equal(await focused.getAttribute("data-edge"), "edge-2")
  await page.keyboard.press("ArrowRight")
  assert.equal(await focused.getAttribute("data-node"), "ORD")
  await page.keyboard.press("Enter")
  await page.locator('svg[data-diagram="order-internals"]').waitFor()
})

test("standalone links restore nested selections without a server", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-share-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, "view.html")
  execFileSync(process.execPath, [
    fileURLToPath(new URL("../dist/relay.mjs", import.meta.url)),
    "render",
    fileURLToPath(new URL("../skill/assets/checkout.relay.json", import.meta.url)),
    "-o",
    file,
  ])
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const p = await browser.newPage({ offline: true, reducedMotion: "reduce" })
  p.setDefaultTimeout(3000)
  await p.goto(pathToFileURL(file).href)
  await p.locator('[data-node="ORD"]').dblclick()
  await p.locator('[data-node="VAL"]').click()
  const tools = p.getByRole("button", { name: "Map tools" })
  await tools.click()
  await p.getByRole("button", { name: "Link to view" }).click()
  const url = await p.getByLabel("View address").inputValue()
  await p.goto("about:blank")
  await p.emulateMedia({ reducedMotion: "no-preference" })
  await p.goto(url)
  await p.locator('[data-node="VAL"][aria-pressed=true]').waitFor()
  const scale = await p.getByLabel("Map viewport").evaluate(async (frame) => {
    await Promise.all(frame.getAnimations().map((animation) => animation.finished))
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const svg = frame.querySelector("svg[data-diagram]")
    return svg.clientWidth / svg.viewBox.baseVal.width
  })
  assert.ok(scale <= 1.5, `Restored selection zoomed to ${Math.round(scale * 100)}%`)
  await tools.click()
  await p.getByRole("button", { name: "Previous selection" }).click()
  await p.locator('[data-node="ORD"]').waitFor()
})

test("offline map tools frame, share and export the complete dependency path", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-route-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({
    offline: true,
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 1000 },
    colorScheme: "dark",
  })
  page.setDefaultTimeout(4000)
  const project = JSON.parse(
    readFileSync(new URL("../skill/assets/checkout.relay.json", import.meta.url), "utf8"),
  )
  project.nodes[0].description = "Inspect <request> & response.\n" + "W".repeat(200)
  project.nodes[3].description = "Order records"
  const html = join(dir, "route.html")
  execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL("../dist/relay.mjs", import.meta.url)),
      "render",
      "-",
      "--target",
      "DB",
      "-o",
      html,
    ],
    { input: JSON.stringify(project), cwd: dir },
  )
  await page.goto(pathToFileURL(html).href)
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  await page.getByRole("button", { name: "Inspector", exact: true }).click()
  const direction = page.getByLabel("Dependency direction")
  await direction.selectOption("upstream")
  await click("Zoom in")
  await click("Zoom in")
  await click("Fit selection")
  const visible = await page.locator("[data-node]:not([data-faded])").evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const rect = node.ownerSVGElement.parentElement.getBoundingClientRect()
        const box = node.getBoundingClientRect()
        return (
          box.left >= rect.left &&
          box.top >= rect.top &&
          box.right <= rect.right &&
          box.bottom <= rect.bottom
        )
      })
      .map((node) => node.dataset.node),
  )
  assert.deepEqual(visible.sort(), ["DB", "GW", "ORD", "WEB"])
  assert.equal(await page.locator('[data-node="BUS"][data-faded]').count(), 1)
  await click("Map tools")
  await click("Link to view")
  const url = await page.getByLabel("View address").inputValue()
  await page.goto("about:blank")
  await page.goto(url)
  await click("Inspector")
  assert.equal(await direction.inputValue(), "upstream")
  assert.equal(await page.locator('[data-edge="edge-1"][data-dependency]').count(), 1)
  await page.locator('[data-node="GW"]').click()
  await direction.selectOption("downstream")
  await click("Map tools")
  await click("Previous selection")
  assert.equal(await direction.inputValue(), "upstream")
  await click("Next selection")
  assert.equal(await direction.inputValue(), "downstream")
  await click("Previous selection")
  const notes = page.getByLabel("Include notes")
  assert.ok((await notes.locator("..").boundingBox()).height <= 40)
  await notes.check()

  async function save(name) {
    const pending = page.waitForEvent("download")
    await click(name)
    return readFileSync(await (await pending).path(), "utf8")
  }

  const svg = await save("Save highlighted SVG")
  assert.match(svg, /data-edge="edge-1" fill="#ff7942"/)
  assert.doesNotMatch(svg, /data-edge="edge-4" fill="#ff7942"/)
  assert.match(svg, /data-direction="upstream"/)
  assert.match(svg, /Inspect &lt;request&gt; &amp; response/)
  await notes.uncheck()
  assert.doesNotMatch(await save("Save SVG"), /data-direction|data-note|Highlighted DB/)
  await page.setContent(svg)
  assert.equal(await page.locator("[data-note]").count(), 2)
  assert.ok(
    await page.locator("[data-note] text").evaluateAll((lines) =>
      lines.every((line) => {
        const box = line.getBoundingClientRect()
        const frame = line.ownerSVGElement.getBoundingClientRect()
        const rule = line.parentNode.querySelector("path").getBoundingClientRect()
        return box.left >= frame.left && box.right <= rule.right && box.bottom <= frame.bottom
      }),
    ),
  )
})

test("inspect one delivery offline and keep the active trace across theme changes", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-layers-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cli = fileURLToPath(new URL("../dist/relay.mjs", import.meta.url))
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd: dir })
  run("init", "--template", "distribution", "-o", "radio.relay.json")
  run("render", "radio.relay.json", "-o", "radio.html")
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({
    offline: true,
    colorScheme: "light",
    reducedMotion: "reduce",
  })
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL(join(dir, "radio.html")).href)
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  const label = page.locator('[data-edge-label="archive"]')
  const archive = page.locator('[data-edge="archive"]')
  const panel = page.locator("[data-inspector]")
  assert.equal(await panel.isVisible(), false)
  assert.equal(await label.isVisible(), false)
  const initial = await archive.boundingBox()
  await click("Notes")
  assert.match(await label.textContent(), /Retain 30 d/)
  await click("Metrics")
  assert.deepEqual(await archive.boundingBox(), initial)
  assert.match(await label.textContent(), /! p95 184 ms/)
  assert.equal(await page.locator("[data-over-limit]").count(), 1)
  await label.click()
  assert.equal(await panel.isVisible(), false)
  await click("Inspect")
  assert.match(await panel.textContent(), /Above limit · 150 ms/)
  await click("Show trace")
  assert.equal(await page.locator("[data-edge][data-in-trace]").count(), 2)
  assert.equal(
    await page.locator('[data-delivery][visibility="visible"]').getAttribute("data-delivery"),
    "archive",
  )
  assert.match(await label.textContent(), /231 ms/)
  await click("Switch to dark theme")
  assert.equal(await page.locator("[data-edge][data-in-trace]").count(), 2)
  assert.ok(!decodeURIComponent(page.url()).includes("demo-042"))
  await page.reload()
  await page.locator("[data-inspector]:visible").waitFor()
  assert.equal(await page.locator("[data-edge][data-in-trace]").count(), 2)
  assert.equal(
    await page.locator("[data-relay-workspace]").getAttribute("data-relay-theme"),
    "mission-control",
  )
  assert.match(await panel.textContent(), /Archive write retried/)
  await click("Hide trace")
  assert.equal(await page.locator("[data-outside-trace]").count(), 0)
  await click("Map")
  assert.equal(await label.isVisible(), false)
  assert.equal(await page.locator("[data-over-limit]").count(), 0)
})

test("check the manual at publication size and download the reviewed SVG offline", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-publication-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cli = fileURLToPath(new URL("../dist/relay.mjs", import.meta.url))
  const source = fileURLToPath(new URL("../skill/assets/distribution.relay.json", import.meta.url))
  const file = join(dir, "review.html")
  execFileSync(process.execPath, [cli, "render", source, "--preset", "documentation", "-o", file])
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL(file).href)
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  const legend = await page.locator("[data-legend]").boundingBox()
  assert.ok(legend.y + legend.height <= 901)
  await click("Investigate")
  await page.locator("[data-investigation]:visible").waitFor()
  assert.equal(await page.locator("[data-duration]").count(), 2)
  await click("Show trace")
  await click("Export")
  const svg = page.locator("[data-paper] svg")
  assert.equal(await svg.evaluate((el) => getComputedStyle(el).textTransform), "none")
  assert.equal(await svg.getAttribute("width"), "1120")
  const status = page.locator("[data-checks] section")
  await page.evaluate(() => document.fonts.ready)
  assert.match(await status.textContent(), /Ready to export/)
  await click("Reset label sizes")
  assert.match(await status.textContent(), /Review needed/)
  await click("Optimize labels")
  await page.locator("[data-profile]").selectOption("monochrome")
  await page.locator("[data-width]").selectOption("1440")

  async function save(name) {
    const pending = page.waitForEvent("download")
    await click(name)
    return readFileSync(await (await pending).path(), "utf8")
  }

  const report = JSON.parse(await save("Save review JSON"))
  assert.equal(report.passed, true)
  assert.equal(report.textOverlaps, 0)
  assert.equal(report.profile, "monochrome")
  assert.equal(report.width, 1440)
  const actual = await save("Save SVG")
  const expected = execFileSync(
    process.execPath,
    [cli, "render", source, "--profile", "monochrome", "--width", "1440"],
    { encoding: "utf8" },
  )
  assert.ok(actual.trim() === expected.trim())
  await page.keyboard.press("Escape")
  assert.equal(await page.locator("dialog").isVisible(), false)
  assert.equal(await page.locator("[data-edge][data-in-trace]").count(), 2)
})

test("the routing template keeps the steps clear and selectable in both themes", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "relay-routing-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const cli = fileURLToPath(new URL("../dist/relay.mjs", import.meta.url))
  const run = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd: dir })
  run("init", "--template", "routing", "-o", "radio.json")
  run("render", "radio.json", "--preset", "documentation", "-o", "radio.html")
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  t.after(() => browser.close())
  const page = await browser.newPage({ offline: true, viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(4000)
  await page.goto(pathToFileURL(join(dir, "radio.html")).href)
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  const step = page.locator('[data-waypoint="encrypt"]')
  const diagram = page.locator("svg[data-diagram]")
  for (const theme of ["manual", "mission-control"]) {
    assert.equal(
      await page.locator("[data-relay-workspace]").getAttribute("data-relay-theme"),
      theme,
    )
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.locator("[data-legend] span").count(), 6)
    assert.equal(await diagram.locator("[data-waypoint]").count(), 3)
    const overlaps = await diagram.evaluate((svg) => {
      const labels = [...svg.querySelectorAll("text")].map((e) => e.getBoundingClientRect())
      return [...svg.querySelectorAll("[data-waypoint]")].some((el) => {
        const a = el.getBoundingClientRect()
        return labels.some(
          (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
        )
      })
    })
    assert.equal(overlaps, false)
    if (theme === "manual") {
      await click("Switch to dark theme")
    }
  }

  await step.evaluate((el) => el.closest("[data-edge]").focus())
  await page.keyboard.press("Enter")
  await click("Inspect")
  assert.match(await page.locator("[data-inspector]").textContent(), /Encryption/)
  await click("Export")
  const sheet = page.locator("[data-paper]")
  for (const profile of ["manual", "minimal", "monochrome"]) {
    await page.locator("[data-profile]").selectOption(profile)
    for (const width of ["960", "1120", "1440", "1920"]) {
      await page.locator("[data-width]").selectOption(width)
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await sheet.locator("[data-waypoint]").count(), 3)
      assert.match(
        await page.locator("[data-checks] section").textContent(),
        /Ready to export/,
        profile + " " + width,
      )
    }
  }
})
