import type { Drawings } from "./drawing.js"

export const hardware = {
  // Compute
  rack: ({ side, top, board, box, detail, trace, lamp }) =>
    side("M29 16L45 7H91V78L75 88H29Z") +
    top("M29 16L45 7H91L75 16Z") +
    board("M29 16H75V88H29Z") +
    box(35, 22, 34, 15) +
    box(35, 42, 34, 15) +
    box(35, 62, 34, 15) +
    detail(
      "M81 28L86 25M81 34L86 31M81 40L86 37M81 46L86 43M81 52L86 49M81 58L86 55M81 64L86 61M81 70L86 67M41 82H64",
    ) +
    trace("M41 29H51M41 49H51M41 69H51") +
    lamp(62, 29) +
    lamp(62, 49) +
    lamp(62, 69),
  cluster: ({ side, top, line, trace }) =>
    (
      [
        [60, 7],
        [32, 41],
        [88, 41],
      ] as const
    )
      .map(
        ([x, y]) =>
          side(`M${x} ${y}l22 10v24l-22 10-22-10V${y + 10}Z`) +
          top(`M${x} ${y}l22 10-22 10-22-10Z`) +
          line(`M${x} ${y + 20}v24`) +
          trace(`M${x + 6} ${y + 26}l10 -5m-10 12l10 -5`, 2),
      )
      .join(""),
  pod: ({ side, board, top, trace, detail }) =>
    side("M39 10H81L104 32V64L81 86H39L16 64V32Z") +
    board("M42 17H78L96 35V61L78 79H42L24 61V35Z") +
    top("M33 40L68 25L87 34L52 49Z") +
    side("M33 40L52 49V70L33 61Z") +
    board("M52 49L87 34V55L52 70Z") +
    trace("M59 51V61M66 48V58M73 45V55M80 42V52", 2.5) +
    detail("M42 46V65"),
  vm: ({ side, board, line, detail, top, trace }) =>
    side("M14 22L30 12H91V57L75 67H14Z") +
    board("M14 22H75V67H14Z") +
    line("M75 22L91 12") +
    detail("M22 30H43M22 37H36M22 58H29") +
    top("M38 38L53 29H105V74L90 83H38Z") +
    board("M38 38H90V83H38Z") +
    line("M90 38L105 29") +
    trace("M49 53L64 46L79 53V68L64 75L49 68ZM49 53L64 60L79 53M64 60V75", 2.5),
  gpu: ({ side, top, board, disc, trace, lamp }) =>
    side("M14 18H27V76H18V25H14ZM28 26L40 19H107V59L96 67H28Z") +
    top("M28 26L40 19H107L96 26Z") +
    board("M28 26H96V67H28Z") +
    top("M36 67H58V75H36ZM63 67H88V75H63Z") +
    disc(46, 46, 14, "side") +
    disc(78, 46, 14, "side") +
    trace(
      "M46 46Q37 44 42 37M46 46Q48 37 55 42M46 46Q55 48 50 55M46 46Q44 55 37 50M78 46Q69 44 74 37M78 46Q80 37 87 42M78 46Q87 48 82 55M78 46Q76 55 69 50",
      2.5,
    ) +
    lamp(46, 46, 3) +
    lamp(78, 46, 3),
  memory: ({ side, top, trace, detail }) =>
    side("M11 34L100 13L110 52L69 62L67 56L60 58L62 64L20 74Z") +
    top(
      "M16 40L31 36L36 55L21 59ZM37 35L52 31L57 50L42 54ZM58 30L73 26L78 45L63 49ZM79 25L94 21L99 40L84 44Z",
    ) +
    trace("M24 66L55 59M73 54L103 47") +
    detail("M22 46L28 44M43 41L49 39M64 36L70 34M85 31L91 29"),
  edge: ({ base, side, top, board, detail, line, trace, lamp }) =>
    base() +
    side("M26 29L49 17H95V55L72 67H26Z") +
    top("M26 29L49 17H95L72 29Z") +
    board("M26 29H72V67H26Z") +
    detail("M78 34V56M84 31V53M90 28V50M33 59H65") +
    line("M43 22V9M79 22V9") +
    trace("M34 43H48L43 38M48 43L43 48M63 51H52") +
    lamp(60, 39),
  // Clients
  browser: ({ box, trace, line, lamp, detail }) =>
    box(17, 14, 86, 67, "top", 6) +
    box(22, 32, 76, 43, "board", 1) +
    lamp(27, 23, 2) +
    lamp(35, 23, 2) +
    lamp(43, 23, 2) +
    detail("M56 23H92M47 33V74M28 42H40M28 50H37M28 58H40") +
    line("M54 40H91V50H54Z") +
    trace("M56 58H84M56 66H72"),
  laptop: ({ board, side, top, detail, trace }) =>
    side("M21 15H99V64L110 78V83H10V78L21 64Z") +
    board("M26 20H94V59H26Z") +
    top("M21 64H99L110 78H10Z") +
    detail("M28 68H92M24 72H96M51 78L53 75H67L69 78") +
    trace("M46 31L37 40L46 49M74 31L83 40L74 49M64 28L56 51"),
  phone: ({ box, trace, line, lamp, detail }) =>
    box(37, 7, 46, 82, "top", 8) +
    box(41, 17, 38, 59, "board", 2) +
    line("M54 12H66") +
    lamp(60, 82, 2.5) +
    detail("M47 24H73V43H47ZM47 65H73M47 70H63") +
    trace("M48 51H69M48 58H59"),
  tablet: ({ box, line, trace, lamp, detail }) =>
    box(13, 17, 94, 62, "top", 6) +
    box(20, 22, 74, 52, "board", 2) +
    lamp(100, 48, 2.5) +
    line("M47 22V74") +
    detail("M26 30H40M26 37H36M26 44H40M26 51H39M54 61H87M54 67H74") +
    trace("M54 51L63 41L71 46L86 31"),
  terminal: ({ side, top, board, trace, detail }) =>
    side("M18 18L31 11H102V66L89 75H18Z") +
    top("M18 18H89V75H18Z") +
    board("M24 24H83V62H24Z") +
    detail("M89 18L102 11M94 30L98 27M94 36L98 33M94 42L98 39M27 69H43") +
    trace("M34 33L44 43L34 53M51 53H67M73 69H79"),
  user: ({ top, side, disc, line, trace, detail }) =>
    side("M26 75V65Q26 48 60 48Q94 48 94 65V75Q60 93 26 75Z") +
    top("M45 50L60 64L75 50") +
    disc(60, 30, 19) +
    line("M39 67V80M81 67V80") +
    trace("M60 65V74M68 68H75") +
    detail("M47 29Q49 18 58 17"),
  team: ({ disc, side, top, trace, detail }) =>
    [32, 88]
      .map((x) => side(`M${x - 21} 65v-9q0 -13 21 -13t21 13v9Z`) + disc(x, 30, 13, "side"))
      .join("") +
    top("M31 77V68Q31 54 60 54T89 68V77Q60 91 31 77Z") +
    disc(60, 37, 17) +
    trace("M48 58L60 68L72 58M60 68V76") +
    detail("M40 69V79M80 69V79"),
  kiosk: ({ top, side, board, trace, detail }) =>
    side("M37 9H83L92 15V82L82 88H37Z") +
    top("M37 9H82V88H37Z") +
    board("M43 16H76V45H43ZM42 53H77V61H42Z") +
    detail("M82 34L92 27M82 57L92 50M43 70H76V82H43Z") +
    trace("M50 30H69M60 22L69 30L60 38M49 57H70", 2.5),
  watch: ({ top, box, trace, detail, line }) =>
    top("M44 6H76L80 25V72L76 90H44L40 72V25Z") +
    box(32, 21, 56, 54, "side", 10) +
    box(38, 27, 44, 42, "board", 7) +
    line("M88 37H93V49H88") +
    trace("M60 35V48L71 54") +
    detail("M50 13H70M50 82H70M60 62V64M43 48H46M74 48H77"),
} satisfies Drawings
