export const themes = {
  "mission-control": {
    background: "#101b1e",
    header: "#162327",
    grid: "#304346",
    text: "#f1f0df",
    muted: "#a1b7b9",
    trace: "#79daca",
    stripe: "#ef5125",
    accent: "#ff7942",
    gold: "#f6bb56",
    warning: "#ffb55f",
    ink: "#e0e5d9",
    top: "#344e51",
    side: "#1c3035",
    board: "#152428",
    shade: "#819a99",
  },
  manual: {
    background: "#f5f2e7",
    header: "#e4e3d8",
    grid: "#c5c6ba",
    text: "#1f3033",
    muted: "#4d6263",
    trace: "#2f6063",
    stripe: "#8c2915",
    accent: "#bc4016",
    gold: "#d88819",
    warning: "#963407",
    ink: "#263c40",
    top: "#fdfbf4",
    side: "#d8dace",
    board: "#eeeadd",
    shade: "#71857f",
  },
} as const

export type Theme = keyof typeof themes
export type Palette = { readonly [K in keyof typeof themes.manual]: string }
