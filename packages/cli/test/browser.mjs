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
  const page = await browser.newPage({ offline: true, reducedMotion: "reduce" })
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
  const html = join(dir, "checkout.html")
  execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL("../dist/relay.mjs", import.meta.url)),
      "render",
      "-",
      "--target",
      "edge-3",
      "--output",
      html,
    ],
    { input: JSON.stringify(project), cwd: dir },
  )
  await page.goto(pathToFileURL(html).href)
  assert.equal(await page.title(), project.title)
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
  assert.equal(await page.locator("svg").getAttribute("data-diagram"), "order-internals")
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Save SVG" }).click()
  const file = await download
  assert.equal(file.suggestedFilename(), "order-internals.svg")
  const svg = readFileSync(await file.path(), "utf8")
  assert.match(svg, /data-diagram="order-internals"/)
  assert.doesNotMatch(svg, /data-node="WEB"|<script|aria-pressed/)
  await page.getByRole("button", { name: /Checkout platform/ }).click()
  assert.equal(await page.locator("svg").getAttribute("data-diagram"), "checkout")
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
  await p.locator('[data-node="ORD"]').click()
  await p.locator('[data-node="VAL"]').click()
  const tools = p.getByRole("button", { name: "Map tools" })
  await tools.click()
  await p.getByRole("button", { name: "Link to view" }).click()
  const url = await p.getByLabel("View address").inputValue()
  await p.goto("about:blank")
  await p.goto(url)
  await p.locator('[data-node="VAL"][aria-pressed=true]').waitFor()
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
  const direction = page.getByLabel("Dependency direction")
  await click("Map tools")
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
  await click("Link to view")
  const url = await page.getByLabel("View address").inputValue()
  await page.goto("about:blank")
  await page.goto(url)
  await click("Map tools")
  assert.equal(await direction.inputValue(), "upstream")
  assert.equal(await page.locator('[data-edge="edge-1"][data-dependency]').count(), 1)
  await page.locator('[data-node="GW"]').click()
  await direction.selectOption("downstream")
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
