const diagram = document.querySelector("#diagram")
const width = document.querySelector("#width")
const profile = document.querySelector("#profile")
const themes = document.querySelectorAll("[data-theme]")
const preview = document.querySelector(".paper img")
const copy = document.querySelector("#copy")
const markdown = document.querySelector("#markdown")
let timer

function show() {
  const params = new URLSearchParams(location.hash.slice(1))
  const match = Array.from(diagram.options).find((option) => option.value === params.get("diagram"))
  diagram.value = match?.value ?? diagram.options[0].value
  const theme = params.get("theme") === "mission-control" ? "mission-control" : "manual"
  for (const button of themes) {
    button.setAttribute("aria-pressed", button.dataset.theme === theme)
  }

  restore(width, params.get("width"))
  restore(profile, params.get("profile"))
  document.querySelector("#profile-control").hidden = !width.value
  document.querySelector(".switches").hidden = !!width.value
  const style = width.value ? profile.value + "-" + width.value : theme
  const file = diagram.value + "-" + style + ".svg"
  document.querySelector("#file").textContent = file
  preview.src = "./svg/" + file
  preview.alt = diagram.selectedOptions[0].text
  for (const link of document.querySelectorAll(".paper, .download, #open")) {
    link.href = preview.src
  }

  markdown.value = `![${preview.alt}](${preview.src})`
  copy.textContent = "Copy Markdown"
}

function select(theme) {
  const params = new URLSearchParams({ diagram: diagram.value, theme })
  if (width.value) {
    params.set("width", width.value)
    params.set("profile", profile.value)
  }

  location.hash = params.toString()
}

function restore(select, value) {
  select.value = value ?? ""
  if (select.selectedIndex < 0) {
    select.selectedIndex = 0
  }
}

diagram.onchange =
  width.onchange =
  profile.onchange =
    () => select(document.querySelector("[data-theme][aria-pressed=true]").dataset.theme)
for (const button of themes) {
  button.onclick = () => select(button.dataset.theme)
}

copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(markdown.value)
    copy.textContent = "Copied"
  } catch {
    markdown.select()
    copy.textContent = "Text selected"
  }

  clearTimeout(timer)
  timer = setTimeout(() => (copy.textContent = "Copy Markdown"), 2000)
}

window.addEventListener("hashchange", show)
show()
