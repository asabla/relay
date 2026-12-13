import { readFileSync, writeFileSync, statSync } from "node:fs"
import { extname } from "node:path"
import { Problem } from "./project.mjs"

export function outputFormat({ output, format }) {
  const extension = output && extname(output).slice(1).toLowerCase()
  if (format !== undefined && !["svg", "html"].includes(format)) {
    throw new Problem("USAGE", "Use --format svg or --format html.", "--format")
  }

  if (extension && !["svg", "html"].includes(extension)) {
    throw new Problem(
      "USAGE",
      `Unsupported output .${extension}. Choose a .svg or .html file.`,
      "--output",
    )
  }

  if (format && extension && format !== extension) {
    throw new Problem(
      "USAGE",
      `The .${extension} extension conflicts with --format ${format}. Remove --format or change the extension.`,
      "--format",
    )
  }

  return format || extension || "svg"
}

export function readSource(input) {
  let text
  try {
    text = readFileSync(input === "-" ? 0 : input, "utf8")
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Problem(
        error.code,
        `Cannot find ${JSON.stringify(input)}. Check the path or run relay init to create a project.`,
      )
    }

    if (error.code === "EISDIR") {
      throw new Problem(
        error.code,
        "Expected a project file. Supply the path to a .relay.json file.",
      )
    }

    throw error
  }

  if (!text.trim()) {
    throw new Problem("EMPTY", "The project is empty. Supply a project or run relay init.")
  }

  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""))
  } catch (error) {
    const location = error.message.match(/line \d+ column \d+/)?.[0]
    throw new Problem(
      "INVALID_JSON",
      `Invalid JSON${location ? " at " + location : ""}. Check quotes, commas and brackets.`,
    )
  }
}

// Check identity before inferring the format so an input path always gets the same diagnostic.
export function protectSource(input, { output, force }) {
  if (force && input && input !== "-") {
    const target = statSync(output, { throwIfNoEntry: false })
    const original = statSync(input)
    if (target && target.dev === original.dev && target.ino === original.ino) {
      throw new Problem(
        "USAGE",
        "Output would overwrite the source project. Choose a different path.",
        "--output",
      )
    }
  }
}

export function save(output, content, { force = false, init = false } = {}) {
  if (!output.trim()) {
    throw new Problem("USAGE", "Supply a file name.", "--output")
  }

  try {
    writeFileSync(output, content + "\n", { flag: force ? "w" : "wx" })
  } catch (error) {
    const path = JSON.stringify(output)
    if (error.code === "EEXIST") {
      const hint = init
        ? "Choose another path with -o."
        : "Choose a different path or use --force to replace the generated file."
      throw new Problem(error.code, `${path} already exists. ${hint}`, "--output")
    }

    if (error.code === "ENOENT") {
      throw new Problem(
        error.code,
        `Cannot write ${path}. Create the parent directory or choose another path.`,
        "--output",
      )
    }

    if (error.code === "EISDIR" || error.code === "EACCES") {
      throw new Problem(
        error.code,
        `Cannot write ${path}. Choose a writable file path.`,
        "--output",
      )
    }

    throw error
  }
}
