const diagram = document.querySelector("#diagram")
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

  const file = diagram.value + "-" + theme + ".svg"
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
  location.hash = new URLSearchParams({ diagram: diagram.value, theme })
}

diagram.onchange = () =>
  select(document.querySelector("[data-theme][aria-pressed=true]").dataset.theme)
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
