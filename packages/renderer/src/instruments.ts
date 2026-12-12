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
  histogram: ({ board, line, side, detail, trace }) =>
    board("M15 14H105V82H15Z") +
    line("M23 23V74H97") +
    side("M28 74V63H39V48H50V26H61V37H72V54H83V67H94V74Z") +
    detail("M39 63V74M50 48V74M61 37V74M72 54V74M83 67V74") +
    trace("M28 63H39V48H50V26H61V37H72V54H83V67H94", 2.5),
  latency: ({ side, disc, line, trace, node }) =>
    side("M56 9H70V19H56ZM82 24L89 17L96 24L89 31Z") +
    disc(63, 53, 34, "side") +
    disc(63, 53, 27, "board") +
    line("M63 31V36M84 53H79M63 75V70M42 53H47M50 40L46 36") +
    trace("M63 53L78 37M14 39H34M8 52H26M14 65H34") +
    node(63, 53, 5),
  throughput: ({ detail, box, disc, trace, lamp }) =>
    detail("M12 30H52M25 47H73M12 64H52") +
    box(14, 23, 14, 14, "side", 2) +
    box(34, 23, 14, 14, "side", 2) +
    box(26, 40, 14, 14, "side", 2) +
    box(46, 40, 14, 14, "side", 2) +
    box(14, 57, 14, 14, "side", 2) +
    box(34, 57, 14, 14, "side", 2) +
    disc(83, 48, 26, "top") +
    disc(83, 48, 20, "board") +
    trace("M83 34V48L93 55M51 18H72L63 9M72 18L63 27", 3) +
    lamp(83, 48),
  percentile: ({ board, line, side, trace, lamp, detail }) =>
    board("M13 16H107V81H13Z") +
    line("M22 24V72H99") +
    side("M24 70Q33 69 43 48T60 31Q68 31 77 51T96 70Z") +
    trace("M24 70Q33 69 43 48T60 31Q68 31 77 51L78 53", 2.5) +
    trace("M78 24V70", 3.5) +
    lamp(78, 53, 5) +
    detail("M84 28H98M84 34H94"),
  budget: ({ disc, top, trace, detail }) =>
    disc(60, 48, 38, "side") +
    disc(60, 48, 27, "board") +
    top("M60 10A38 38 0 0 1 98 48H87A27 27 0 0 0 60 21Z") +
    trace("M92 54A33 33 0 1 1 54 16", 4) +
    trace("M50 38L70 58M70 38L50 58", 4) +
    detail("M69 13L67 19M83 20L79 25M93 33L87 36"),
  span: ({ side, line, trace, node, detail }) =>
    side("M20 38H100V58H20Z") +
    line("M20 17V77M100 17V77M20 24H100") +
    trace("M30 17L20 24L30 31M90 17L100 24L90 31M30 48H90", 3) +
    node(20, 72, 5) +
    node(100, 72, 5) +
    detail("M32 72H88"),
  exemplar: ({ line, side, lamp, trace, board, detail }) =>
    line("M15 20V75H80") +
    side("M22 55H32V74H22ZM38 40H48V74H38ZM54 28H64V74H54ZM70 49H80V74H70Z") +
    lamp(59, 20, 5) +
    trace("M59 20H102V41M94 33L102 41L110 33", 2.5) +
    board("M64 46H111V83H64Z") +
    detail("M72 55V73H87M72 64H81") +
    trace("M72 55H103M81 64H92M88 73H100", 3),
  baggage: ({ side, box, top, board, lamp, trace, detail }) =>
    side("M41 31V17Q41 10 49 10H71Q79 10 79 17V31H71V18H49V31Z") +
    box(14, 26, 92, 53, "side", 7) +
    top("M26 26H36V79H26ZM84 26H94V79H84Z") +
    board("M42 44L54 33H75V58H54Z") +
    lamp(53, 46) +
    trace("M63 41H69M63 50H69", 2) +
    detail("M18 71H25M95 71H102"),
  heatmap: ({ box, detail, top, trace }) =>
    box(18, 13, 84, 70, "board", 3) +
    detail("M25 20H95V76H25ZM25 34H95M25 48H95M25 62H95M39 20V76M53 20V76M67 20V76M81 20V76") +
    top(
      "M25 48H39V62H25ZM39 34H53V48H39ZM53 20H67V34H53ZM67 48H81V62H67ZM81 34H95V48H81ZM53 62H67V76H53Z",
    ) +
    trace("M30 70H34M44 56H48M58 42H62M72 28H76", 8),
  // Diagnostics
  probe: ({ box, board, trace, lamp, line, node, side }) =>
    box(12, 18, 54, 57, "side", 4) +
    board("M18 25H60V56H18Z") +
    trace("M23 43H31L36 31L42 50L48 39H55", 2.5) +
    lamp(25, 66) +
    lamp(36, 66) +
    line("M51 67C51 91 85 91 85 68V60M85 28V12H105") +
    node(105, 12, 5) +
    side("M77 62V37L81 26H89L93 37V62Z") +
    trace("M73 38H97M85 46V54"),
  correlation: ({ side, detail, trace, node }) =>
    side("M12 19H61V36H12ZM59 60H108V77H59Z") +
    detail("M18 27H34M85 69H101") +
    trace("M47 27H76Q94 27 94 43V58M73 69H44Q26 69 26 53V38", 2.5) +
    node(47, 27, 6) +
    node(73, 69, 6) +
    trace("M50 52L69 43M47 43L42 46A7 7 0 0 0 49 58L54 56M65 39L70 37A7 7 0 0 1 77 49L72 52", 3),
  redaction: ({ side, top, detail, board, trace }) =>
    side("M30 9H76L91 24V86H30Z") +
    top("M76 9V24H91Z") +
    detail("M39 21H61M39 28H55M39 49H80M39 72H62M39 78H52") +
    board("M24 34H84V44H24ZM36 55H97V65H36Z") +
    trace("M32 39H57M64 60H89", 2),
  scraper: ({ box, board, detail, lamp, trace, side }) =>
    box(12, 15, 77, 55, "side", 4) +
    board("M18 29H83V64H18Z") +
    detail("M24 38H47M24 46H40M24 54H44") +
    lamp(21, 22, 2) +
    lamp(28, 22, 2) +
    trace("M34 22H40", 2) +
    side("M52 63H63V75H94V63H105V85H52Z") +
    trace("M78 41V68L68 58M78 68L88 58", 4),
  detector: ({ side, top, line, detail, trace, disc }) =>
    side("M33 32L53 21H80V59L60 70H33Z") +
    top("M33 32L53 21H80L60 32Z") +
    line("M60 32V70") +
    detail("M40 41H54M40 49H51") +
    trace("M19 30V12H37M83 12H101V30M19 65V83H37") +
    disc(78, 57, 17, "board") +
    trace("M89 70L104 85M70 56Q71 50 78 50", 3),
  connector: ({ side, top, trace, detail }) =>
    side("M12 35H29V23H49V73H29V61H12ZM108 35H91V23H71V73H91V61H108Z") +
    top("M39 19H49V77H39ZM71 19H81V77H71Z") +
    trace("M49 34H64M49 48H64M49 62H64") +
    detail("M86 35V61M33 35V61"),
  tailsample: ({ box, detail, trace, line, disc }) =>
    box(12, 16, 75, 63, "board", 3) +
    detail("M19 38H81M19 58H81") +
    trace("M22 26H70M31 34H45M22 46H55M35 54H47M22 66H79M37 74H66", 3) +
    line("M81 10V85") +
    disc(89, 65, 21, "top") +
    trace("M78 65L86 73L100 56", 4),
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
