const get = (selector) => document.querySelector(selector)
const items = Array.from(document.querySelectorAll("#symbols a"))
const themes = document.querySelectorAll("[data-theme]")
const filter = get("#filter")
const copy = get("#copy")
const property = get("#property")
let timer

function select(id, theme) {
  location.hash = new URLSearchParams({ symbol: id, theme })
}

function show() {
  const params = new URLSearchParams(location.hash.slice(1))
  const theme = params.get("theme") === "manual" ? "manual" : "mission-control"
  const item = items.find((el) => el.dataset.symbol === params.get("symbol")) ?? items[0]
  if (item.hidden) {
    filter.value = ""
    filter.oninput()
  }
  const id = item.dataset.symbol
  document.querySelector(".catalog").dataset.theme = theme
  for (const button of themes) {
    button.setAttribute("aria-pressed", button.dataset.theme === theme)
    button.onclick = () => select(id, button.dataset.theme)
  }
  for (const link of items) {
    const name = link.dataset.symbol
    if (link === item) link.setAttribute("aria-current", "true")
    else link.removeAttribute("aria-current")
    const src = "./symbols/" + name + "-" + theme + ".svg"
    link.querySelector("img").src = src
    link.href = "#" + new URLSearchParams({ symbol: name, theme })
  }
  get("#spec img").src = item.querySelector("img").src
  get("#spec h2").textContent = item.textContent.trim()
  get("#part").textContent = "SYM / " + String(items.indexOf(item) + 1).padStart(2, "0")
  get(".download").href = get("#spec img").src
  property.textContent = 'symbol: "' + id + '"'
  copy.textContent = "Copy"
}

filter.oninput = () => {
  const query = filter.value.trim().toLowerCase()
  let count = 0
  for (const link of items) {
    link.hidden = !(link.dataset.symbol + " " + link.textContent.toLowerCase()).includes(query)
    if (!link.hidden) count++
  }
  get("#matches").textContent = count + " / " + items.length
  get("#no-results").hidden = count !== 0
  if (count && get("#symbols [aria-current]")?.hidden) {
    const symbol = items.find((el) => !el.hidden).dataset.symbol
    const theme = get(".catalog").dataset.theme
    history.replaceState(null, "", "#" + new URLSearchParams({ symbol, theme }))
    show()
  }
}
get("#reset").onclick = () => {
  filter.value = ""
  filter.oninput()
  filter.focus()
}
copy.onclick = async () => {
  const text = property.textContent
  try {
    await navigator.clipboard.writeText(text)
    if (property.textContent !== text) return
    copy.textContent = "Copied"
  } catch {
    if (property.textContent !== text) return
    window.getSelection().selectAllChildren(property)
    copy.textContent = "Selected"
  }
  clearTimeout(timer)
  timer = setTimeout(() => (copy.textContent = "Copy"), 2000)
}
window.addEventListener("hashchange", show)
show()
filter.oninput()
