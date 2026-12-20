import { keywords, normalize } from "./keywords.mjs"

const get = (selector) => document.querySelector(selector)
const items = Array.from(document.querySelectorAll("#symbols a"))
const groups = document.querySelectorAll("#symbols section")
const themes = document.querySelectorAll("[data-theme]")
const filter = get("#filter")
const category = get("#category")
const copy = get("#copy")
const property = get("#property")
let timer

const search = new Map(
  items.map((item) => {
    const id = item.dataset.symbol
    const group = item.parentElement.dataset.group
    const otel = ["Observability", "Pipelines", "Measurements", "Diagnostics"].includes(group)
      ? "otel opentelemetry otlp"
      : ""
    return [item, normalize([id, item.textContent, group, keywords[id], otel].join(" "))]
  }),
)

function matches() {
  const query = normalize(filter.value)
  const words = query.split(/\s+/)
  const visible = []
  for (const link of items) {
    const group = link.parentElement.dataset.group
    link.hidden =
      (category.value !== "" && category.value !== group) ||
      (query === "ai" ? group !== "AI" : !words.every((word) => search.get(link).includes(word)))
    if (!link.hidden) {
      visible.push(link)
    }
  }

  for (const group of groups) {
    const count = group.querySelectorAll("a:not([hidden])").length
    group.hidden = count === 0
    group.querySelector("h2").dataset.total = count + (count === 1 ? " SYMBOL" : " SYMBOLS")
  }

  get("#matches").textContent = visible.length + " / " + items.length
  get("#no-results").hidden = visible.length !== 0
  return visible
}

function hash(item, theme) {
  const params = new URLSearchParams({ symbol: item.dataset.symbol, theme })
  if (category.value) {
    params.set("group", category.value)
  }

  return "#" + params
}

function preview(item, theme) {
  const id = item.dataset.symbol
  const catalog = get(".catalog")
  if (catalog.dataset.theme !== theme || catalog.dataset.category !== category.value) {
    for (const link of items) {
      if (catalog.dataset.theme !== theme) {
        link.querySelector("img").src = "./symbols/" + link.dataset.symbol + "-" + theme + ".svg"
      }

      link.href = hash(link, theme)
    }

    catalog.dataset.theme = theme
    catalog.dataset.category = category.value
  }

  for (const button of themes) {
    button.setAttribute("aria-pressed", button.dataset.theme === theme)
    button.onclick = () => {
      const next = button.dataset.theme
      if (next === theme) {
        return
      }

      history.pushState(null, "", hash(item, next))
      preview(item, next)
    }
  }

  get("#symbols [data-symbol][aria-current]")?.removeAttribute("aria-current")
  item.setAttribute("aria-current", "true")
  const spec = get("#spec")
  if (item.parentElement.nextElementSibling !== spec) {
    item.parentElement.after(spec)
  }

  get("#spec img").src = item.querySelector("img").src
  get("#spec img").alt = item.textContent.trim() + " symbol"
  get("#spec h2").textContent = item.textContent.trim()
  get("#meaning").textContent = item.getAttribute("aria-description")
  get("#part").textContent = "SYM / " + String(items.indexOf(item) + 1).padStart(3, "0")
  get(".download").href = get("#spec img").src
  updateReference(item, theme)
}

function show() {
  const params = new URLSearchParams(location.hash.slice(1))
  const theme = params.get("theme") === "mission-control" ? "mission-control" : "manual"
  category.value = params.get("group") ?? ""
  if (category.selectedIndex < 0) {
    category.value = ""
  }

  const requested = items.find((el) => el.dataset.symbol === params.get("symbol"))
  if (requested && category.value && requested.parentElement.dataset.group !== category.value) {
    category.value = ""
  }

  let visible = matches()
  if (!visible.length || requested?.hidden) {
    filter.value = ""
    visible = matches()
  }

  preview(requested ?? visible[0], theme)
  if (
    requested &&
    (requested.getBoundingClientRect().top < get(".top").getBoundingClientRect().bottom ||
      get("#spec").getBoundingClientRect().bottom > innerHeight)
  ) {
    requested.parentElement.scrollIntoView({ block: "start" })
  }
}

function applyFilters() {
  const visible = matches()
  const query = normalize(filter.value)
  const theme = get(".catalog").dataset.theme
  // Retain a valid link for the selected category even when search hides the preview.
  const item =
    visible.find((link) => link.dataset.symbol === query) ??
    visible.find((link) => link.hasAttribute("aria-current")) ??
    visible[0] ??
    items.find((el) => el.parentElement.dataset.group === category.value) ??
    items[0]
  history.replaceState(null, "", hash(item, theme))
  preview(item, theme)
  if (get(".catalog").getBoundingClientRect().top < get(".top").offsetHeight) {
    window.scrollTo(0, 0)
  }
}

// A category can end in a partial row, especially when search is active.
function adjacentRow(visible, index, step) {
  const origin = visible[index]
  let i = index + step
  while (visible[i]?.offsetTop === origin.offsetTop) {
    i += step
  }

  const next = visible[i]
  if (!next) {
    return origin
  }

  let nearest = next
  const distance = (item) => Math.abs(item.offsetLeft - origin.offsetLeft)
  while (visible[i]?.offsetTop === next.offsetTop) {
    if (distance(visible[i]) < distance(nearest)) {
      nearest = visible[i]
    }

    i += step
  }

  return nearest
}

get("#symbols").onkeydown = (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return
  }

  const link = event.target.closest("[data-symbol]")
  if (!link) {
    return
  }

  const visible = items.filter((item) => !item.hidden)
  const index = visible.indexOf(link)
  const move = {
    ArrowLeft: () => visible[index - 1],
    ArrowRight: () => visible[index + 1],
    ArrowUp: () => adjacentRow(visible, index, -1),
    ArrowDown: () => adjacentRow(visible, index, 1),
    Home: () => visible[0],
    End: () => visible.at(-1),
  }
  if (!Object.hasOwn(move, event.key)) {
    return
  }

  event.preventDefault()
  move[event.key]()?.focus()
}

filter.oninput = category.onchange = applyFilters
get("#reset").onclick = () => {
  filter.value = ""
  category.value = ""
  applyFilters()
  filter.focus()
}

copy.onclick = async () => {
  const text = property.textContent
  try {
    await navigator.clipboard.writeText(text)
    if (property.textContent !== text) {
      return
    }

    copy.textContent = "Copied"
  } catch {
    if (property.textContent !== text) {
      return
    }

    window.getSelection().selectAllChildren(property)
    copy.textContent = "Selected"
  }

  clearTimeout(timer)
  timer = setTimeout(() => (copy.textContent = "Copy"), 2000)
}

window.addEventListener("hashchange", show)
show()

function updateReference(item, theme) {
  const { symbol, example } = item.dataset
  const link = get("#example-link")
  link.hidden = !example
  link.href = "./exports.html#" + new URLSearchParams({ diagram: example, theme })
  const peers = items.filter((link) => link !== item && link.parentElement === item.parentElement)
  get("#context-links").hidden = !peers.length
  get("#related").replaceChildren(
    ...peers.slice(0, 6).map((peer) => {
      const reference = document.createElement("a")
      reference.textContent = peer.textContent.trim()
      reference.href = hash(peer, theme)
      return reference
    }),
  )
  const buttons = document.querySelectorAll("[data-code]")

  function format(code) {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(code === button.dataset.code))
    }

    property.textContent = code === "ts" ? 'symbol: "' + symbol + '"' : JSON.stringify({ symbol })
    copy.textContent = "Copy"
  }

  for (const button of buttons) {
    button.onclick = () => format(button.dataset.code)
  }

  format(get("[data-code][aria-pressed=true]").dataset.code)
}
