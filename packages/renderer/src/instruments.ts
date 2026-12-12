import type { Drawings } from "./drawing.js"

export const instruments = {
  // Measurements
  counter: ({ base, side, top, board, line, trace }) =>
    base() +
    side("M15 31L31 20H104V54L88 65H15Z") +
    top("M15 31L31 20H104L88 31Z") +
    board("M21 37H82V59H21Z") +
    line("M88 31V65M41 37V59M62 37V59") +
    trace("M28 42H34V54H28ZM48 42H54V54H48ZM70 44L73 42V54M95 38L99 35", 2),
  histogram: ({ panel, detail, trace }) =>
    panel(
      detail("M31 60H79M31 49H79M31 38H79") +
        trace("M36 56V51M45 56V42M54 56V33M63 56V38M72 56V47", 6),
    ),
  latency: ({ side, disc, line, trace, node }) =>
    side("M56 9H70V19H56ZM82 24L89 17L96 24L89 31Z") +
    disc(63, 53, 34, "side") +
    disc(63, 53, 27, "board") +
    line("M63 31V36M84 53H79M63 75V70M42 53H47M50 40L46 36") +
    trace("M63 53L78 37M14 39H34M8 52H26M14 65H34") +
    node(63, 53, 5),
  throughput: ({ side, oval, board, trace, detail }) =>
    side("M20 24H95L103 32V65L95 73H20Z") +
    oval(20, 48, 10, 24) +
    board("M37 30H92V66H37Z") +
    trace("M45 40H81L75 34M81 40L75 46M45 56H81L75 50M81 56L75 62", 2.5) +
    detail("M18 36V60"),
  percentile: ({ panel, detail, trace, lamp }) =>
    panel(
      detail("M32 31V60H79M32 44H79") +
        trace("M34 57Q59 56 65 44L74 32M66 31V59", 2) +
        lamp(66, 43, 4),
    ),
  budget: ({ base, disc, top, trace }) =>
    base() +
    disc(60, 41, 34, "side") +
    disc(60, 41, 26, "board") +
    top("M60 7A34 34 0 0 1 92 30L85 33A26 26 0 0 0 60 15Z") +
    trace("M80 34A21 21 0 1 1 60 20", 4) +
    trace("M52 42H68M60 34V50"),
  span: ({ base, board, top, line, trace, detail }) =>
    base() +
    board("M17 25L30 15H102V48L89 58H17Z") +
    top("M17 25L30 15H102L89 25Z") +
    line("M89 25V58M26 31V52M80 31V52") +
    trace("M32 41H74", 6) +
    detail("M42 47V51M53 47V51M64 47V51"),
  exemplar: ({ panel, detail, trace, node }) =>
    panel(
      detail("M31 57L39 49L45 53L55 41L64 52L77 44") +
        trace("M31 57L39 49L45 53L60 34L75 56", 2) +
        node(60, 34, 6),
    ),
  baggage: ({ side, box, top, board, lamp, trace, detail }) =>
    side("M41 31V17Q41 10 49 10H71Q79 10 79 17V31H71V18H49V31Z") +
    box(14, 26, 92, 53, "side", 7) +
    top("M26 26H36V79H26ZM84 26H94V79H84Z") +
    board("M42 44L54 33H75V58H54Z") +
    lamp(53, 46) +
    trace("M63 41H69M63 50H69", 2) +
    detail("M18 71H25M95 71H102"),
  heatmap: ({ panel, detail, trace }) =>
    panel(
      detail("M31 38H79M31 47H79M31 56H79M42 30V62M55 30V62M68 30V62") +
        trace("M34 60H38M47 52H50M60 52H63M60 43H63M73 34H76", 5),
    ),

  // Diagnostics
  probe: ({ side, top, board, line, trace, node }) =>
    side("M15 32L40 12L77 48L52 69Z") +
    top("M15 32L40 12L49 21L24 41Z") +
    board("M45 56L67 34L85 52L63 74Z") +
    line("M69 69L87 86L94 79L77 62M94 79L106 89") +
    trace("M38 42L51 29M72 20L88 36M77 12L97 32", 2.5) +
    node(65, 54, 7),
  correlation: ({ disc, top, trace, node }) =>
    disc(45, 47, 30, "side") +
    disc(75, 47, 30, "board") +
    top("M60 21A30 30 0 0 1 60 73A30 30 0 0 1 60 21Z") +
    trace("M26 47H94") +
    node(29, 47, 6) +
    node(91, 47, 6) +
    node(60, 47, 9),
  redaction: ({ side, top, detail, board, trace }) =>
    side("M30 9H76L91 24V86H30Z") +
    top("M76 9V24H91Z") +
    detail("M39 21H61M39 28H55M39 49H80M39 72H62M39 78H52") +
    board("M24 34H84V44H24ZM36 55H97V65H36Z") +
    trace("M32 39H57M64 60H89", 2),
  scraper: ({ side, top, detail, board, trace }) =>
    side("M19 12H81V77H19Z") +
    top("M26 19H74V68H26Z") +
    detail("M33 29H65M33 39H56M33 49H46") +
    board("M40 71L70 42L91 63L64 85Z") +
    top("M76 48L97 27L106 36L85 57Z") +
    trace("M50 69L68 51M56 75L71 60", 2.5),
  detector: ({ base, side, top, line, trace }) =>
    base() +
    side("M47 26L61 19L75 26V43L61 50L47 43Z") +
    top("M47 26L61 19L75 26L61 33Z") +
    line("M61 33V50") +
    trace("M28 26V12H43M77 12H92V26M28 42V56H43M77 56H92V42M36 36H84", 2.5),
  connector: ({ side, top, trace, detail }) =>
    side("M12 35H29V23H49V73H29V61H12ZM108 35H91V23H71V73H91V61H108Z") +
    top("M39 19H49V77H39ZM71 19H81V77H71Z") +
    trace("M49 34H64M49 48H64M49 62H64") +
    detail("M86 35V61M33 35V61"),
  tailsample: ({ board, top, detail, trace, node, line }) =>
    board("M17 15H96V73H17Z") +
    top("M17 15L30 8H105V64L96 73V15Z") +
    detail("M26 28H50M34 38H68M46 48H73M29 58H51") +
    trace("M82 21V66M58 28H82M62 58H82", 3) +
    node(82, 48, 6) +
    line("M96 15L105 8"),
  annotation: ({ side, detail, top, line, trace }) =>
    side("M18 15H89V65H49L31 81V65H18Z") +
    detail("M28 26H67M28 34H58M28 42H49") +
    top("M51 77L56 61L94 23L106 35L68 73Z") +
    line("M56 61L68 73M86 31L98 43") +
    trace("M68 59L87 40", 2),
  breakpoint: ({ panel, detail, trace, lamp }) =>
    panel(
      detail("M42 27V65M49 33H70M49 40H62M49 53H75M49 60H66") +
        trace("M49 46H76") +
        lamp(35, 46, 5),
    ),
  audit: ({ side, top, detail, disc, trace }) =>
    side("M22 10H75L91 26V83H22Z") +
    top("M75 10V26H91Z") +
    detail("M32 23H63M32 31H58M32 41H49M32 57H49M32 72H49") +
    disc(78, 59, 22, "board") +
    trace("M67 58L75 67L90 50"),
} satisfies Drawings
