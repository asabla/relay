const setup = document.getElementById("startBox")
const mine = document.getElementById("mine")

// Fragment identifiers select examples, components and symbols.
document.querySelector(".skip").onclick = (event) => {
  event.preventDefault()
  const main = document.getElementById("main")
  main.tabIndex = -1
  main.focus()
}

export async function copyPrompt(label, text) {
  try {
    await navigator.clipboard.writeText(text)
    label.textContent = "Prompt copied"
  } catch {
    window.prompt("Copy the prompt", text)
  }
}

document.getElementById("start").onclick = (event) => {
  event.preventDefault()
  mine.textContent = "Copy repository prompt"
  const use = document.getElementById("use")
  if (!use.hidden) {
    use.textContent = use.dataset.label
  }

  setup.showModal()
}

mine.onclick = () => copyPrompt(mine, document.getElementById("personal").innerText.trim())
for (const button of document.querySelectorAll("dialog .close")) {
  button.onclick = () => button.closest("dialog").close()
}
