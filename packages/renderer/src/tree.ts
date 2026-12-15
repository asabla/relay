import type { Diagram } from "@relay/core"

interface Fold {
  readonly button: HTMLButtonElement
  readonly list: HTMLUListElement
  readonly title: string
}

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

function setFold(fold: Fold, open: boolean) {
  fold.list.hidden = !open
  fold.button.setAttribute("aria-expanded", String(open))
  fold.button.setAttribute("aria-label", (open ? "Collapse " : "Expand ") + fold.title)
}

/** A chevron that shows or hides the views below one parent without opening it. */
function createFold(doc: Document, id: string, title: string): Fold {
  const button = doc.createElement("button")
  button.type = "button"
  button.dataset.fold = ""
  button.setAttribute("aria-controls", id)
  const list = doc.createElement("ul")
  list.id = id
  const fold = { button, list, title }
  button.onclick = () => setFold(fold, list.hidden)
  return fold
}

function createSidebar(doc: Document, id: string) {
  const sidebar = doc.createElement("nav")
  sidebar.id = id
  sidebar.dataset.views = ""
  sidebar.setAttribute("aria-label", "Views")
  const head = doc.createElement("div")
  head.dataset.viewsHead = ""
  const heading = doc.createElement("h2")
  heading.textContent = "Views"
  const close = doc.createElement("button")
  close.type = "button"
  close.dataset.close = ""
  close.textContent = "×"
  close.title = "Close views"
  close.setAttribute("aria-label", "Close views")
  head.append(heading, close)
  sidebar.append(head)
  return { sidebar, close }
}

/**
 * A nested list of views. Each parent lists the detail views opened from its components. The root
 * starts expanded and deeper parents start folded.
 */
export function createViewTree(
  doc: Document,
  id: string,
  diagrams: ReadonlyMap<string, Diagram>,
  root: string,
  visit: (view: string) => void,
) {
  const { sidebar, close } = createSidebar(doc, id)
  const buttons = new Map<string, HTMLButtonElement>()
  const folds = new Map<string, Fold>()
  const parents = new Map<string, string>()
  const branches = shortestBranches(diagrams, root)

  function entry(view: string) {
    const diagram = diagrams.get(view)!
    const button = doc.createElement("button")
    button.type = "button"
    button.dataset.entry = ""
    const title = doc.createElement("span")
    title.textContent = diagram.title
    const counts = doc.createElement("small")
    counts.textContent = `${diagram.nodes.length} components · ${diagram.edges.length} links`
    button.append(title, counts)
    button.onclick = () => visit(view)
    buttons.set(view, button)
    return button
  }

  function branch(view: string): HTMLLIElement {
    const item = doc.createElement("li")
    const row = doc.createElement("div")
    row.dataset.treeRow = ""
    row.append(entry(view))
    item.append(row)
    const children = branches.get(view)!
    if (!children.length) {
      return item
    }

    const fold = createFold(doc, `${id}-branch-${folds.size}`, diagrams.get(view)!.title)
    folds.set(view, fold)
    for (const child of children) {
      parents.set(child, view)
      fold.list.append(branch(child))
    }

    setFold(fold, view === root)
    row.prepend(fold.button)
    item.append(fold.list)
    return item
  }

  const list = doc.createElement("ul")
  list.append(branch(root))
  sidebar.append(list)

  /** Expand every parent above a view. Other folds stay as someone left them. */
  function reveal(view: string) {
    for (let parent = parents.get(view); parent !== undefined; parent = parents.get(parent)) {
      setFold(folds.get(parent)!, true)
    }
  }

  function mark(current: string) {
    for (const [view, button] of buttons) {
      if (view === current) {
        button.setAttribute("aria-current", "true")
      } else {
        button.removeAttribute("aria-current")
      }
    }

    reveal(current)
  }

  return {
    sidebar,
    close,
    mark,
    count: buttons.size,
    /** Parents whose views are shown. */
    expanded() {
      return [...folds].filter(([, fold]) => !fold.list.hidden).map(([view]) => view)
    },
    expand(open: readonly string[]) {
      for (const [view, fold] of folds) {
        setFold(fold, open.includes(view))
      }
    },
  }
}
