import type { Drawings } from "./drawing.js"

export const platform = {
  // Orchestration
  namespace: ({ side, board, line, trace, lamp }) =>
    side("M17 18H42L52 28H103V79H17Z") +
    board("M23 34H97V72H23Z") +
    line("M60 34V72") +
    trace("M32 44H49V61H32ZM70 44H87V61H70Z", 2) +
    lamp(41, 52) +
    lamp(79, 52),
  controlplane: ({ base, line, node, disc, trace }) =>
    base() +
    line("M30 59V39L60 23L90 39V59M60 23V66") +
    node(30, 55) +
    node(90, 55) +
    node(60, 66) +
    disc(60, 25, 19, "side") +
    trace("M60 11V39M48 18L72 32M48 32L72 18", 2) +
    node(60, 25, 6),
  sidecar: ({ side, top, line, trace, board }) =>
    side("M15 31L44 16L73 31V66L44 81L15 66Z") +
    top("M15 31L44 16L73 31L44 46Z") +
    line("M44 46V81") +
    trace("M23 44L36 51M23 52L36 59") +
    board("M64 48L85 38L106 48V69L85 80L64 69Z") +
    top("M64 48L85 38L106 48L85 58Z") +
    line("M85 58V80") +
    trace("M91 64L100 60"),
  replicaset: ({ base, side, line, board, top, trace }) =>
    base() +
    side("M21 22L37 14L53 22V47L37 55L21 47ZM67 22L83 14L99 22V47L83 55L67 47Z") +
    line("M21 22L37 30L53 22M37 30V55M67 22L83 30L99 22M83 30V55") +
    board("M40 43L60 33L80 43V64L60 74L40 64Z") +
    top("M40 43L60 33L80 43L60 53Z") +
    trace("M60 54V69M65 58L74 54"),
  daemon: ({ base, side, top, line, trace }) =>
    base() +
    side("M21 37L41 27H99V58L79 68H21Z") +
    top("M21 37L41 27H99L79 37Z") +
    line("M79 37V68") +
    trace("M30 51H42L47 44L54 59L60 51H71M41 23Q60 5 79 23M51 25Q60 17 69 25", 2.5),
  job: ({ side, top, board, detail, disc, trace }) =>
    side("M23 17H78L93 32V80H23Z") +
    top("M78 17V32H93Z") +
    board("M33 29H55V43H33Z") +
    detail("M33 52H57M33 62H50M33 72H44") +
    disc(79, 62, 22, "side") +
    trace("M73 51L89 62L73 73Z"),
  autoscaler: ({ panel, detail, trace }) =>
    panel(
      detail("M32 57H80M32 40H80") + trace("M34 53H45V46H56V38H68V31H77M68 52H78M73 47V57", 2.5),
    ),
  volume: ({ base, side, top, line, oval, trace }) =>
    base() +
    side("M28 28L60 13L92 28V55L60 70L28 55Z") +
    top("M28 28L60 13L92 28L60 43Z") +
    line("M60 43V70") +
    oval(60, 28, 17, 7, "board") +
    oval(60, 28, 6, 2, "side") +
    trace("M35 43L51 51M69 51L84 44M69 58L77 54", 2.5),
  rollout: ({ line, box, trace, detail }) =>
    line("M15 52H105M31 34Q56 5 87 28") +
    box(10, 39, 25, 30, "side") +
    box(47, 39, 25, 30, "board") +
    box(84, 39, 25, 30, "top") +
    trace("M76 29H89L86 16M17 49H28M54 49H65M54 58H65M91 49H102M91 58H102", 2.5) +
    detail("M18 77H102"),
  operator: ({ disc, trace, top, line }) =>
    disc(60, 48, 26, "side") +
    trace("M21 39A40 40 0 0 1 92 25L79 24M92 25L94 12M99 57A40 40 0 0 1 28 71L41 72M28 71L26 84") +
    top("M45 40L60 33L75 40V56L60 63L45 56Z") +
    line("M45 40L60 47L75 40M60 47V63"),

  // Patterns
  fanout: ({ side, top, detail, trace }) =>
    side("M18 29H41L68 12V84L41 67H18Z") +
    top("M41 29V67L68 84V12Z") +
    detail("M25 37V59M32 37V59") +
    trace("M76 48H105L98 41M105 48L98 55M76 35L96 15H84M96 15V27M76 61L96 81H84M96 81V69", 2.5),
  fanin: ({ line, node, side, trace }) =>
    line("M18 17H38L73 48L38 79H18M18 48H102") +
    node(18, 17) +
    node(18, 48) +
    node(18, 79) +
    side("M49 20L82 39V57L49 76Z") +
    trace("M57 36L71 48L57 60") +
    node(101, 48),
  saga: ({ line, box, trace }) =>
    line("M20 32H100M20 32V62H100V32") +
    box(9, 20, 22, 24, "side") +
    box(49, 20, 22, 24, "side") +
    box(89, 20, 22, 24, "side") +
    trace(
      "M100 50V68H21L28 60M21 68L28 76M15 31L20 36L26 27M55 31L60 36L66 27M95 27L105 37M105 27L95 37",
      2.5,
    ),
  outbox: ({ side, oval, line, board, top, trace }) =>
    side("M18 24V65A30 13 0 0 0 78 65V24Z") +
    oval(48, 24, 30, 13) +
    line("M18 45A30 13 0 0 0 78 45") +
    board("M51 51H105V83H51Z") +
    top("M51 51L78 69L105 51Z") +
    trace("M56 43H95V20L87 28M95 20L103 28"),
  inbox: ({ side, board, top, trace }) =>
    side("M28 31H92L105 58V80H15V58Z") +
    board("M37 39H83L92 58H28Z") +
    top("M15 58H45L51 67H69L75 58H105V80H15Z") +
    trace("M60 10V50L48 38M60 50L72 38M51 74H69"),
  dedup: ({ box, detail, trace }) =>
    box(12, 27, 33, 44, "side") +
    box(20, 19, 33, 44, "top") +
    box(28, 11, 33, 44, "board") +
    box(74, 42, 33, 44, "top") +
    detail("M36 20H52M36 28H46M82 51H99M82 59H92") +
    trace("M45 65L52 73L65 56M81 72H99"),
  partition: ({ side, board, trace }) =>
    side("M14 22H106V74H14Z") +
    board("M20 28H46V68H20ZM52 28H70V68H52ZM76 28H100V68H76Z") +
    trace("M26 37H40M26 48H40M26 59H40M59 37H63M59 48H63M83 37H93M83 48H93M83 59H93"),
  quorum: ({ line, disc, lamp }) =>
    line("M60 15L99 41L84 79H36L21 41ZM21 41H99L36 79L60 15L84 79Z") +
    disc(60, 15, 10, "side") +
    disc(99, 41, 10, "side") +
    disc(21, 41, 10, "side") +
    disc(84, 79, 10, "board") +
    disc(36, 79, 10, "board") +
    lamp(60, 15, 5) +
    lamp(21, 41, 5) +
    lamp(99, 41, 5),
  backoff: ({ panel, detail, trace }) =>
    panel(
      detail("M30 60H80M30 43H80") + trace("M33 56V51H39V56H44V47H50V56H59V40H65V56H74V31H80", 2.5),
    ),
  mirror: ({ side, board, trace, lamp }) =>
    side("M43 22L72 10V69L43 84Z") +
    board("M51 29L65 23V63L51 70Z") +
    trace("M12 47H55L32 20M55 47L32 74M74 47H105L96 38M105 47L96 56", 2.5) +
    lamp(13, 47, 5),
} satisfies Drawings
