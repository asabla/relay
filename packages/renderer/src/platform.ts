import type { Drawings } from "./drawing.js"

export const platform = {
  // Orchestration
  namespace: ({ side, board, line, top, trace }) =>
    side("M14 16H45L55 26H104V79H14Z") +
    board("M14 33H104V79H14Z") +
    line("M23 23H40") +
    top("M29 44H45L53 52V63L45 71H29L21 63V52ZM72 44H88L96 52V63L88 71H72L64 63V52Z") +
    trace("M30 52H44V63H30ZM73 52H87V63H73Z", 2),
  controlplane: ({ line, board, trace, node, box }) =>
    line("M60 47V56H22V67M60 56H98V67M60 56V67") +
    board("M37 9H83L92 18V40L83 49H37L28 40V18Z") +
    trace("M38 21H82M38 36H82", 2) +
    node(52, 21, 6) +
    node(68, 36, 6) +
    box(9, 67, 26, 18, "side") +
    box(47, 67, 26, 18, "side") +
    box(85, 67, 26, 18, "side") +
    trace("M16 76H28M54 76H66M92 76H104", 2),
  sidecar: ({ side, board, top, trace, box }) =>
    side("M32 12H88L108 32V64L88 84H32L12 64V32Z") +
    board("M35 19H85L101 35V61L85 77H35L19 61V35Z") +
    top("M27 38L49 28L63 35L41 45Z") +
    side("M27 38L41 45V65L27 58ZM41 45L63 35V55L41 65Z") +
    trace("M47 47V56M53 44V53M59 41V50", 2) +
    box(72, 42, 21, 21, "top") +
    trace("M64 52H79M82 48V56M87 48V56", 2.5),
  replicaset: ({ side, top, board, trace }) =>
    side("M55 8H91L106 23V52L91 67H55L40 52V23Z") +
    top("M42 18H78L93 33V62L78 77H42L27 62V33Z") +
    board("M29 28H65L80 43V72L65 87H29L14 72V43Z") +
    top("M25 53L54 40L69 47L40 60Z") +
    side("M25 53L40 60V75L25 68ZM40 60L69 47V62L40 75Z") +
    trace("M47 61V68M54 58V65M61 55V62", 2),
  daemon: ({ side, board, lamp, trace, disc }) =>
    side("M13 16H83V67H13Z") +
    board("M19 29H77V61H19Z") +
    lamp(23, 22, 2) +
    lamp(31, 22, 2) +
    trace("M29 37L38 45L29 53M44 53H54") +
    disc(83, 61, 24, "board") +
    trace(
      "M68 59A15 15 0 0 1 95 52L86 52M95 52L96 43M98 63A15 15 0 0 1 71 70L80 70M71 70L70 79",
      2.5,
    ),
  job: ({ side, top, board, detail, disc, trace }) =>
    side("M23 17H78L93 32V80H23Z") +
    top("M78 17V32H93Z") +
    board("M33 29H55V43H33Z") +
    detail("M33 52H57M33 62H50M33 72H44") +
    disc(79, 62, 22, "side") +
    trace("M73 51L89 62L73 73Z"),
  autoscaler: ({ box, trace }) =>
    box(12, 55, 25, 25, "side") +
    box(47, 55, 25, 25, "side") +
    box(82, 55, 25, 25, "top") +
    trace("M21 67H28M56 67H63M88 67H101M95 61V74") +
    trace("M15 42H35V32H55V22H75V12H104L96 5M104 12L96 19", 2.5),
  volume: ({ side, oval, line, detail, board, trace }) =>
    side("M26 21V63A34 15 0 0 0 94 63V21Z") +
    oval(60, 21, 34, 12) +
    oval(60, 21, 22, 7, "board") +
    oval(60, 21, 7, 3, "top") +
    line("M26 44A34 13 0 0 0 94 44") +
    detail("M34 35V64M40 39V68") +
    board("M60 45H94L106 57V76L94 88H72L60 76Z") +
    trace("M74 56H92L88 64L95 72H71L78 64ZM83 72V81", 2.5),
  rollout: ({ line, box, detail, trace }) =>
    line("M19 30V67M60 30V67M101 30V67") +
    box(7, 13, 25, 22, "side") +
    box(48, 13, 25, 22, "side") +
    box(88, 13, 25, 22, "side") +
    box(7, 60, 25, 22, "top") +
    box(48, 60, 25, 22, "top") +
    box(88, 60, 25, 22, "side") +
    detail("M13 24H26M54 24H67M94 24H107M94 71H107") +
    trace("M12 71L17 76L27 65M53 71L58 76L68 65M19 48H101L94 41M101 48L94 55", 2.5),
  operator: ({ disc, trace, top, line }) =>
    disc(60, 48, 26, "side") +
    trace("M21 39A40 40 0 0 1 92 25L79 24M92 25L94 12M99 57A40 40 0 0 1 28 71L41 72M28 71L26 84") +
    top("M45 40L60 33L75 40V56L60 63L45 56Z") +
    line("M45 40L60 47L75 40M60 47V63"),

  // Patterns
  fanout: ({ trace, node, board, lamp }) =>
    trace(
      "M19 48H39Q52 48 59 34T78 20H102L93 11M102 20L93 29M39 48Q52 48 59 62T78 76H102L93 67M102 76L93 85",
      3.5,
    ) +
    node(19, 48, 10) +
    board("M43 37L54 48L43 59L32 48Z") +
    lamp(43, 48, 4),
  fanin: ({ trace, node, board, lamp }) =>
    trace("M19 20H39Q51 20 57 34T77 48H101L92 39M101 48L92 57M19 76H39Q51 76 57 62T77 48", 3.5) +
    node(19, 20, 9) +
    node(19, 76, 9) +
    board("M77 37L88 48L77 59L66 48Z") +
    lamp(77, 48, 4),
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
  dedup: ({ box, trace }) =>
    box(10, 34, 31, 43, "side", 2) +
    box(17, 26, 31, 43, "top", 2) +
    box(24, 18, 31, 43, "board", 2) +
    box(80, 26, 31, 43, "board", 2) +
    trace("M32 31H47M32 39H47M32 47H41M88 39H103M88 47H103M88 55H97", 2.5) +
    trace("M58 47H74L67 40M74 47L67 54"),
  partition: ({ box, line, trace, lamp }) =>
    box(13, 39, 18, 18, "top", 3) +
    line("M31 48H62M45 48V23H62M45 48V73H62") +
    box(62, 13, 42, 20, "side", 2) +
    box(62, 38, 42, 20, "side", 2) +
    box(62, 63, 42, 20, "side", 2) +
    trace("M69 23H89M69 48H76M69 73H97", 4) +
    lamp(22, 48, 4),
  quorum: ({ line, disc, trace, detail }) =>
    line("M27 27L60 16L93 27L81 73H39ZM27 27L81 73M93 27L39 73") +
    disc(27, 31, 15, "side") +
    disc(60, 19, 15, "side") +
    disc(93, 31, 15, "side") +
    disc(40, 73, 14, "board") +
    disc(80, 73, 14, "board") +
    trace("M20 31L25 36L34 25M53 19L58 24L67 13M86 31L91 36L100 25", 3.5) +
    detail("M34 73H46M74 73H86"),
  backoff: ({ line, detail, node, trace }) =>
    line("M14 62H106M18 57V67M33 57V67M58 57V67M102 57V67") +
    detail("M18 50V40M33 50V40M58 50V40M102 50V40") +
    node(18, 32, 6) +
    node(33, 32, 6) +
    node(58, 32, 6) +
    node(102, 32, 6) +
    trace("M21 77H99L90 69M99 77L90 85", 3),
  mirror: ({ trace, node, box }) =>
    trace("M13 30H102L93 21M102 30L93 39M42 30L68 66H102L93 57M102 66L93 75") +
    node(14, 30) +
    node(42, 30, 6) +
    box(66, 19, 14, 22, "side", 1) +
    box(66, 55, 14, 22, "side", 1) +
    trace("M71 26H75M71 32H75M71 62H75M71 68H75", 2),
} satisfies Drawings
