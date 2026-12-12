import type { Drawings } from "./drawing.js"

export const instruments = {
  // Measurements
  counter: ({ box, detail, trace }) =>
    box(12, 23, 96, 53, "side", 4) +
    box(19, 30, 55, 39, "board", 2) +
    detail("M46 31V68") +
    trace("M28 39H38V60H28ZM55 43L61 39V60M55 60H67M82 49H100M91 40V58"),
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
  throughput: ({ box, trace, disc, line, detail, lamp }) =>
    box(11, 19, 13, 13, "top", 2) +
    box(11, 41, 13, 13, "top", 2) +
    box(11, 63, 13, 13, "top", 2) +
    trace("M31 25H55M48 18L55 25L48 32M31 47H43M31 69H43") +
    disc(77, 53, 28, "side") +
    box(70, 13, 14, 7, "top", 1) +
    line("M77 20V25M96 32L102 25") +
    detail("M57 53H60M77 73V70M97 53H94M77 33V36") +
    trace("M77 38V53L88 60") +
    lamp(77, 53, 4),
  percentile: ({ line, top, detail, trace, node }) =>
    line("M14 14V79H107") +
    top("M21 72C40 71 38 19 58 19C69 19 72 43 80 55V72Z") +
    detail("M80 55Q88 71 104 72M20 55H73") +
    trace("M80 13V73", 3) +
    node(80, 55, 6),
  budget: ({ disc, trace, detail }) =>
    disc(60, 48, 36, "side") +
    disc(60, 48, 25, "board") +
    trace("M60 17A31 31 0 1 0 91 48", 5) +
    detail("M66 17L65 22M76 21L73 26M86 31L81 34M91 41L86 42") +
    trace("M49 60L71 36", 3) +
    disc(51, 39, 4, "top") +
    disc(69, 57, 4, "top"),
  span: ({ line, box, trace, node, detail }) =>
    line("M20 19V77M100 19V77") +
    box(20, 34, 80, 28, "side", 3) +
    trace("M31 48H89M39 40L31 48L39 56M81 40L89 48L81 56") +
    node(20, 19, 5) +
    node(100, 19, 5) +
    detail("M36 70V75M52 70V75M68 70V75M84 70V75"),
  exemplar: ({ line, box, trace, node }) =>
    line("M14 16V77H64") +
    box(22, 53, 10, 18, "side", 1) +
    box(38, 38, 10, 33, "top", 1) +
    box(54, 48, 10, 23, "side", 1) +
    trace("M43 32V20H83V33M77 27L83 33L89 27", 2.5) +
    node(43, 32, 5) +
    box(72, 41, 35, 9, "top", 1) +
    line("M75 50V72H84M75 58H84") +
    trace("M84 58H95M84 72H104"),
  baggage: ({ side, top, line, board, lamp, trace }) =>
    side("M18 29H102V79H18Z") +
    top("M44 29V15H76V29H69V21H51V29Z") +
    line("M28 29V79M92 29V79") +
    board("M38 46L49 39H81V68H49L38 60Z") +
    lamp(48, 53, 3) +
    trace("M57 49H73M57 57H67", 2.5),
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
  scraper: ({ box, line, lamp, trace, side }) =>
    box(12, 17, 61, 54, "side", 4) +
    line("M12 30H73") +
    lamp(19, 23, 2) +
    lamp(26, 23, 2) +
    trace("M21 52H30L35 39L42 61L48 46H57", 2.5) +
    trace("M82 46H95V69M87 61L95 69L103 61") +
    side("M72 73V81H110V73"),
  detector: ({ side, top, line, trace, disc, lamp }) =>
    side("M27 21L55 9L83 21V53L55 66L27 53Z") +
    top("M27 21L55 9L83 21L55 34Z") +
    line("M55 34V66") +
    trace("M35 33V46L46 51") +
    side("M89 65L96 58L111 73L104 80Z") +
    disc(80, 50, 18, "board") +
    trace("M71 50H89M80 41V59", 2.5) +
    lamp(80, 50, 4),
  connector: ({ side, top, trace, detail }) =>
    side("M12 35H29V23H49V73H29V61H12ZM108 35H91V23H71V73H91V61H108Z") +
    top("M39 19H49V77H39ZM71 19H81V77H71Z") +
    trace("M49 34H64M49 48H64M49 62H64") +
    detail("M86 35V61M33 35V61"),
  tailsample: ({ box, line, trace, disc }) =>
    box(13, 16, 72, 13, "top", 2) +
    line("M18 29V72H31M18 42H31M18 57H31") +
    box(31, 36, 33, 11, "side", 2) +
    box(31, 51, 24, 11, "side", 2) +
    box(31, 66, 29, 11, "side", 2) +
    trace("M20 22H78", 3) +
    disc(88, 61, 21, "board") +
    trace("M77 61L85 69L100 52", 4),
  annotation: ({ board, trace, line, node, detail }) =>
    board("M17 12H78V46H53L40 58V46H17Z") +
    trace("M26 23H68M26 34H51") +
    line("M12 74H108M51 58V67") +
    node(51, 74, 7) +
    detail("M20 69V79M34 69V79M68 69V79M84 69V79M100 69V79"),
  breakpoint: ({ panel, detail, trace, lamp }) =>
    panel(
      detail("M42 27V65M49 33H70M49 40H62M49 53H75M49 60H66") +
        trace("M49 46H76") +
        lamp(35, 46, 5),
    ),
  audit: ({ box, disc, line, trace, lamp }) =>
    box(16, 15, 69, 67, "side", 3) +
    box(35, 9, 31, 12, "top", 2) +
    disc(37, 39, 8, "top") +
    line("M24 59Q37 43 50 59V62H24Z") +
    trace("M54 34H75M54 43H67M26 71H57") +
    disc(87, 62, 21, "board") +
    trace("M87 49V62L98 67") +
    lamp(87, 62, 3),
} satisfies Drawings
