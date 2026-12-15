import type { Diagram } from "@relay/core"

// Breadth-first order places each view once, under the parent on its shortest path from the root.
function shortestBranches(diagrams: ReadonlyMap<string, Diagram>, root: string) {
  const children = new Map<string, string[]>([[root, []]])
  for (const [view, list] of children) {
    for (const node of diagrams.get(view)!.nodes) {
      const child = node.detail
      if (child && diagrams.has(child) && !children.has(child)) {
        list.push(child)
        children.set(child, [])
      }
    }
  }

  return children
}

/** A nested list of views. Each parent lists the detail views opened from its components. */
export function createViewTree(
  doc: Document,
  id: string,
  diagrams: ReadonlyMap<string, Diagram>,
  root: string,
  visit: (view: string) => void,
) {
  const sidebar = doc.createElement("nav")
  sidebar.id = id
  sidebar.dataset.views = ""
  sidebar.setAttribute("aria-label", "Views")
  const heading = doc.createElement("h2")
  heading.textContent = "Views"
  const buttons = new Map<string, HTMLButtonElement>()
  const branches = shortestBranches(diagrams, root)

  function branch(view: string): HTMLLIElement {
    const diagram = diagrams.get(view)!
    const item = doc.createElement("li")
    const button = doc.createElement("button")
    button.type = "button"
    const title = doc.createElement("span")
    title.textContent = diagram.title
    const counts = doc.createElement("small")
    counts.textContent = `${diagram.nodes.length} components · ${diagram.edges.length} links`
    button.append(title, counts)
    button.onclick = () => visit(view)
    buttons.set(view, button)
    item.append(button)

    const children = branches.get(view)!
    if (children.length) {
      const list = doc.createElement("ul")
      list.append(...children.map(branch))
      item.append(list)
    }

    return item
  }

  const list = doc.createElement("ul")
  list.append(branch(root))
  sidebar.append(heading, list)

  function mark(current: string) {
    for (const [view, button] of buttons) {
      if (view === current) {
        button.setAttribute("aria-current", "true")
      } else {
        button.removeAttribute("aria-current")
      }
    }
  }

  return { sidebar, mark, count: buttons.size }
}
