import type { Drawings } from "./drawing.js"

export const hardware = {
  // Compute
  rack: ({ top, side, board, trace, detail, line }) =>
    top("M30 14L47 6H89V77L72 88H30Z") +
    side("M30 14H72V88H30Z") +
    line("M72 14L89 6") +
    [20, 35, 50, 65]
      .map((y) => board(`M36 ${y}h30v11H36Z`) + trace(`M41 ${y + 5}h7m10 0h3`, 2))
      .join("") +
    detail("M77 26L84 22M77 32L84 28M77 38L84 34M77 44L84 40M77 50L84 46M77 56L84 52M77 62L84 58"),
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
  pod: ({ board, side, top, line, trace }) =>
    board("M60 7L97 27V67L60 88L23 67V27Z") +
    side("M31 34L56 46V75L31 62ZM64 46L89 34V62L64 75Z") +
    top("M31 27L60 14L89 27L60 40Z") +
    line("M60 40V86M23 27L31 34M97 27L89 34") +
    trace("M38 43V58M45 47V62M52 51V66M71 51V65M78 47V61M85 43V57", 2),
  vm: ({ top, side, board, line, detail, trace }) =>
    top("M19 27L60 7L101 27V68L60 89L19 68Z") +
    side("M19 27L60 47L101 27V68L60 89L19 68Z") +
    line("M60 47V89") +
    detail("M27 37V63L52 76M68 76L93 63V37") +
    board("M39 36L60 26L81 36V57L60 67L39 57Z") +
    trace("M39 36L60 46L81 36M60 46V66", 2.5),
  gpu: ({ side, top, board, disc, trace, detail }) =>
    side("M15 20H29V79H21V25H15ZM33 61H85V73H33Z") +
    top("M27 31L36 24H107V57L99 65H27Z") +
    board("M27 31H99V65H27Z") +
    detail("M41 66V72M47 66V72M53 66V72M59 66V72M70 66V72M76 66V72M99 31L107 24") +
    [46, 80]
      .map(
        (x) =>
          disc(x, 48, 13, "side") +
          trace(`M${x} 48q-7 -5 -2 -9m2 9q5 -7 9 -2m-9 2q7 5 2 9m-2 -9q-5 7 -9 2`, 2) +
          disc(x, 48, 3),
      )
      .join(""),
  memory: ({ top, board, detail, trace }) =>
    top("M10 28L102 13L110 52L68 59L67 54L59 55L60 60L17 68Z") +
    [18, 39, 60, 81]
      .map(
        (x, i) =>
          board(`M${x} ${34 - i * 3.5}l15 -2.5 4 20 -15 2.5Z`) +
          detail(`M${x + 4} ${38 - i * 3.5}l7 -1`),
      )
      .join("") +
    trace("M21 61L53 56M74 52L103 47M21 73L56 68M77 65L104 60", 2.5),
  edge: ({ top, side, board, detail, trace, lamp }) =>
    top("M23 32L49 19H97V68L71 81H23Z") +
    side("M71 32L97 19V68L71 81Z") +
    board("M23 32H71V81H23Z") +
    detail("M78 35V70M84 32V67M90 29V64M30 70H63M30 75H63") +
    trace("M32 43H48M32 51H42M54 23V12M66 23V7M78 23V12") +
    lamp(59, 47, 4),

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
