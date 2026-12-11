export const themes = {
  "mission-control": {
    background: "#101b1e",
    header: "#162327",
    grid: "#304346",
    text: "#f1f0df",
    muted: "#a1b7b9",
    trace: "#79daca",
    accent: "#ff905a",
    ink: "#d3dcd4",
    top: "#2a4145",
    side: "#1c3035",
    board: "#152428",
    shade: "#627e80",
  },
  manual: {
    background: "#f5f2e7",
    header: "#eae7db",
    grid: "#c5c6ba",
    text: "#1f3033",
    muted: "#4d6263",
    trace: "#2f6063",
    accent: "#b83d10",
    ink: "#263c40",
    top: "#fdfbf4",
    side: "#d8dace",
    board: "#eeeadd",
    shade: "#71857f",
  },
} as const

export type Theme = keyof typeof themes
export type Palette = (typeof themes)[Theme]
