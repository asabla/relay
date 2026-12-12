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
    if (!request.url().startsWith("file:")) errors.push(request.url())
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
