import type { Drawings } from "./drawing.js"

export const links = {
  // Connectivity
  ethernet: ({ side, top, line, board, trace, lamp, detail }) =>
    side("M14 27L34 16H106V65L87 78H14Z") +
    top("M14 27L34 16H106L87 27Z") +
    line("M87 27V78") +
    board("M23 36H78V61H64V70H37V61H23Z") +
    trace("M29 38V49M35 38V49M41 38V49M47 38V49M53 38V49M59 38V49M65 38V49M71 38V49", 2.5) +
    lamp(27, 68) +
    lamp(74, 68) +
    detail("M93 40L101 35M93 47L101 42M93 54L101 49"),
  fiber: ({ side, oval, detail, trace, node }) =>
    side("M12 60L50 31L74 57L36 86Z") +
    oval(62, 44, 14, 18, "board") +
    detail("M21 62L46 43M27 68L46 53M32 75L51 62") +
    trace("M61 43Q60 18 83 11M61 43Q75 26 101 29M61 43Q82 42 100 54M61 43Q76 48 81 73", 2) +
    node(83, 11, 5) +
    node(101, 29, 5) +
    node(100, 54, 5) +
    node(81, 73, 5),
  modem: ({ side, top, board, detail, trace, lamp }) =>
    side("M12 41L39 26H108V55L82 70H12Z") +
    top("M12 41L39 26H108L82 41Z") +
    board("M18 47H76V64H18Z") +
    detail("M41 31H82M34 36H75M88 51L102 43M88 58L102 50") +
    trace("M24 56Q30 44 36 56T48 56", 2) +
    lamp(59, 55) +
    lamp(69, 55),
  bridge: ({ box, line, trace, lamp }) =>
    box(8, 21, 21, 54, "board", 3) +
    box(91, 21, 21, 54, "board", 3) +
    box(40, 33, 40, 30, "top", 4) +
    line("M18 32V65M102 32V65M18 48H40M80 48H102") +
    trace("M47 43H72L67 38M72 43L67 48M73 54H48L53 49M48 54L53 59", 2) +
    lamp(18, 32, 4) +
    lamp(18, 64, 4) +
    lamp(102, 32, 4) +
    lamp(102, 64, 4),
  repeater: ({ side, board, trace, lamp }) =>
    side("M47 24H73V72H47Z") +
    board("M53 30H67V66H53Z") +
    trace(
      "M12 48H28M36 36Q48 48 36 60M28 40Q36 48 28 56M60 38V58M54 48H66M81 40Q89 48 81 56M89 31Q106 48 89 65M97 22Q123 48 97 74",
      3,
    ) +
    lamp(12, 48, 5),
  patch: ({ box, line, trace }) =>
    box(10, 18, 100, 46, "side") +
    box(16, 24, 88, 34, "board") +
    line("M18 41H102M37 24V58M60 24V58M83 24V58") +
    trace(
      "M23 32H31M45 32H53M68 32H76M91 32H99M28 49V66Q28 85 48 85T68 66V49M49 49V63Q49 73 60 73H85Q96 73 96 60V49",
      2.5,
    ),
  socket: ({ box, line, lamp, trace, node }) =>
    box(10, 8, 49, 34, "side") +
    box(61, 54, 49, 34, "side") +
    line("M10 18H59M61 64H110") +
    lamp(17, 13, 2) +
    lamp(24, 13, 2) +
    lamp(68, 59, 2) +
    lamp(75, 59, 2) +
    trace("M20 24L26 30L20 36M31 36H39M72 70L78 76L72 82M83 82H91", 2.5) +
    trace("M59 29H79Q93 29 93 38Q93 48 79 48H40Q27 48 27 61Q27 75 40 75H61") +
    node(59, 29, 6) +
    node(61, 75, 6),
  nat: ({ box, board, line, trace }) =>
    box(31, 12, 58, 72, "side", 4) +
    board("M37 19H83V77H37Z") +
    line("M60 19V77M37 38H83M37 58H83") +
    trace(
      "M44 28H53M44 48H53M44 68H53M68 28H76M68 48H76M68 68H76M9 48H27L20 41M27 48L20 55M93 48H111L104 41M111 48L104 55",
      2.5,
    ),
  uplink: ({ base, board, trace, lamp }) =>
    base() +
    board("M45 58L60 43L75 58L60 67Z") +
    trace(
      "M60 58V16L49 27M60 16L71 27M41 33Q26 43 41 53M31 25Q6 43 31 61M79 33Q94 43 79 53M89 25Q114 43 89 61",
      2.5,
    ) +
    lamp(60, 59, 4),
  downlink: ({ base, side, oval, trace }) =>
    base() +
    side("M38 55Q60 89 82 55Z") +
    oval(60, 55, 22, 6, "board") +
    trace(
      "M60 10V47L49 36M60 47L71 36M40 17Q26 29 40 41M30 10Q7 29 30 48M80 17Q94 29 80 41M90 10Q113 29 90 48",
      2.5,
    ),

  // Electronics
  board: ({ side, top, line, board, trace, node, detail }) =>
    side("M15 28L37 13H105V68L83 83H15Z") +
    top("M15 28L37 13H105L83 28Z") +
    line("M83 28V83") +
    board("M34 41H65V69H34Z") +
    trace("M23 38V52H34M65 48H74V34M65 61H76V76M44 41V33M55 69V77", 2) +
    node(49, 55, 8) +
    detail("M89 38L99 30M89 44L99 36M89 50L99 42"),
  resistor: ({ line, side, board, trace }) =>
    line("M7 48H26M94 48H113") +
    side("M28 33Q35 28 42 35H78Q85 28 92 33Q102 48 92 63Q85 68 78 61H42Q35 68 28 63Q18 48 28 33Z") +
    board("M32 32V64L39 63V33ZM77 35V61L84 64V32Z") +
    trace("M52 36V60M64 36V60", 5),
  capacitor: ({ side, oval, line, board, trace }) =>
    side("M31 23V62A29 10 0 0 0 89 62V23Z") +
    oval(60, 23, 29, 10) +
    line("M47 71V86M73 71V80M49 19L71 27M49 27L71 19") +
    board("M68 33L80 30V69L68 72Z") +
    trace("M72 44H76M72 54H76M72 64H76M43 48H57M50 41V55", 2.5),
  oscillator: ({ base, side, top, line, trace }) =>
    base() +
    side("M31 24Q31 10 45 10H75Q89 10 89 24V59H31Z") +
    top("M26 55H94V63H26Z") +
    line("M44 63V74M76 63V74") +
    trace("M38 33Q45 11 53 33T68 33T82 33", 3),
  diode: ({ side, oval, line, top, trace }) =>
    side("M32 30H88V66H32Z") +
    oval(32, 48, 7, 18) +
    oval(88, 48, 7, 18) +
    line("M8 48H32M88 48H112") +
    top("M71 31H78V65H71Z") +
    trace("M43 37L62 48L43 59ZM62 36V60M62 48H69", 2.5),
  led: ({ top, side, line, trace, detail }) =>
    top("M34 53V35A26 26 0 0 1 86 35V53Z") +
    side("M28 53H92V64H28Z") +
    line("M48 64V87M72 64V79") +
    trace("M46 46V34H54L62 43H74M28 26L15 19M92 26L105 19M24 39H10M96 39H110", 2.5) +
    detail("M44 27Q49 17 61 17"),
  relay: ({ side, top, board, line, trace, lamp, detail }) =>
    side("M17 18L29 10H102V66L90 76H17Z") +
    top("M17 18H90V76H17Z") +
    board("M23 24H84V70H23Z") +
    line("M90 18L102 10M29 76V86M46 76V86M63 76V86M80 76V86M30 37H38M68 37H77M30 58H38M69 58H77") +
    trace("M38 37L64 27M38 59Q42 47 46 59Q50 47 54 59Q58 47 62 59Q66 47 70 59", 2.5) +
    lamp(38, 37) +
    lamp(68, 37) +
    detail("M54 36V48"),
  fuse: ({ line, board, side, oval, trace, detail }) =>
    line("M7 48H15M105 48H113") +
    board("M28 36H92V60H28Z") +
    side("M15 31H33V65H15ZM87 31H105V65H87Z") +
    oval(15, 48, 6, 17) +
    oval(105, 48, 6, 17) +
    trace("M34 48H46Q60 36 74 48H86", 2.5) +
    detail("M40 55H80M23 35V61M95 35V61"),
  usb: ({ side, top, board, trace, lamp }) =>
    side("M18 34L43 12L99 62L76 84Z") +
    top("M18 34L43 12L62 29L37 51Z") +
    board("M28 32L34 26L41 32L35 38ZM39 22L44 18L51 24L46 28Z") +
    trace("M53 48L78 71M68 62L69 48L63 43M62 56H51", 2) +
    lamp(78, 71) +
    lamp(51, 56),
  accelerator: ({ side, board, line, trace }) =>
    side("M26 14H94V82H26Z") +
    board("M34 22H86V74H34Z") +
    line(
      "M36 8V14M48 8V14M60 8V14M72 8V14M84 8V14M36 82V88M48 82V88M60 82V88M72 82V88M84 82V88M18 25H26M18 40H26M18 55H26M18 70H26M94 25H102M94 40H102M94 55H102M94 70H102",
    ) +
    trace("M44 34L56 48L44 62M61 34L73 48L61 62", 4),
} satisfies Drawings
