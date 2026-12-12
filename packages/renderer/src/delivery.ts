import type { Drawings } from "./drawing.js"

export const delivery = {
  git: ({ side, board, trace, node }) =>
    side("M27 12H91V84H27Z") +
    board("M36 12H91V84H36Z") +
    trace("M52 25V70M52 58L75 42V25") +
    node(52, 25, 6) +
    node(52, 46, 6) +
    node(52, 70, 6) +
    node(75, 25, 6),
  branch: ({ base, side, trace, node }) =>
    base() +
    side("M31 17H40V68H31Z") +
    trace("M36 53Q36 38 60 38T84 20", 4) +
    node(36, 16, 10) +
    node(36, 66, 10) +
    node(84, 17, 10) +
    node(36, 46, 6),
  build: ({ side, top, line, trace, node }) =>
    side("M32 10Q18 14 18 32T43 53L76 85Q84 91 91 84T91 68L57 37Q64 15 44 10L47 28L36 36L25 27Z") +
    top("M69 24L86 9L101 24L62 60L48 46Z") +
    line("M77 17L92 32M81 13L96 28") +
    trace("M75 31L59 46") +
    node(82, 76, 5),
  test: ({ side, top, line, trace, lamp }) =>
    side("M45 13H75V20H70V40L94 78Q96 85 87 85H33Q24 85 26 78L50 40V20H45Z") +
    top("M35 77L50 53Q60 45 70 53L85 77Z") +
    line("M50 20H70M62 28H70M62 35H70") +
    trace("M49 64L57 71L70 57") +
    lamp(56, 40, 2),
  deploy: ({ base, side, top, line, trace }) =>
    base() +
    side("M31 39L60 26L89 39V61L60 74L31 61Z") +
    top("M31 39L60 26L89 39L60 52Z") +
    line("M60 52V74") +
    trace("M60 39V8L47 21M60 8L73 21M69 58L80 53"),
  package: ({ side, top, line, board, trace }) =>
    side("M21 29L60 10L99 29V68L60 87L21 68Z") +
    top("M21 29L60 10L99 29L60 48Z") +
    line("M60 48V87") +
    board("M37 21L47 16L86 35V50L76 55V40Z") +
    trace("M30 48L47 56M30 56L40 61"),
  registry: ({ side, top, board, line, trace, detail }) =>
    side("M18 14H92L102 25V83H18Z") +
    top("M18 14H92V83H18Z") +
    board("M25 21H85V47H25ZM25 53H85V76H25Z") +
    line("M55 21V47M55 53V76") +
    trace("M35 29H45M65 29H75M35 61H45M65 61H75") +
    detail("M32 38H48M62 38H78M32 69H48M62 69H78"),
  config: ({ box, line, node }) =>
    box(22, 12, 76, 72, "side", 6) +
    box(28, 18, 64, 60, "board") +
    line("M36 32H84M36 48H84M36 64H84") +
    node(50, 32, 7) +
    node(71, 48, 7) +
    node(58, 64, 7),
  code: ({ side, top, trace, detail }) =>
    side("M30 9H73L90 26V87H30Z") +
    top("M73 9V26H90Z") +
    trace("M49 38L38 50L49 62M71 38L82 50L71 62M65 34L55 66") +
    detail("M38 19H55M38 75H81M38 80H62"),
  flag: ({ base, side, top, detail, trace, lamp }) =>
    base() +
    side("M35 10H41V72H35Z") +
    top("M41 17Q56 5 71 17T101 17V51Q86 63 71 51T41 51Z") +
    detail("M47 22Q56 14 71 24T94 25") +
    trace("M52 36Q59 32 70 39T92 42") +
    lamp(38, 10),
} satisfies Drawings
