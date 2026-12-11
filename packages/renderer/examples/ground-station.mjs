import { writeFile } from "node:fs/promises"
import { renderSvg } from "@relay/renderer"

import { station } from "./station.mjs"

for (const theme of ["manual", "mission-control"]) {
  await writeFile(`ground-station-${theme}.svg`, renderSvg(station, { theme }))
}
