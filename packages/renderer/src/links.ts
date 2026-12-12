import type { Drawings } from "./drawing.js"

export const links = {
  // Connectivity
  ethernet: ({ side, top, line, board, trace, detail }) =>
    side("M26 23L41 13H95V60L80 72H26Z") +
    top("M26 23L41 13H95L80 23Z") +
    line("M80 23V72") +
    board("M33 32H73V53H63V61H43V53H33Z") +
    trace("M39 33V43M46 33V43M53 33V43M60 33V43M67 33V43", 2.5) +
    detail("M86 35L91 31M86 41L91 37M86 47L91 43"),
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
  bridge: ({ base, side, top, line, trace }) =>
    base() +
    side("M22 53V28H34V57H22ZM86 53V28H98V57H86Z") +
    top("M16 49H104V57H16Z") +
    line("M12 46L28 21Q60 61 92 21L108 46M41 34V49M51 40V49M69 40V49M79 34V49") +
    trace("M40 18H80L72 10M80 18L72 26"),
  repeater: ({ side, top, line, node, trace }) =>
    side("M35 68L49 50H71L85 68V77H35Z") +
    top("M31 61H89L99 70H21Z") +
    line("M60 61V36") +
    node(60, 33, 11) +
    trace("M38 20Q25 33 38 46M29 12Q8 33 29 54M82 20Q95 33 82 46M91 12Q112 33 91 54M47 70H73"),
  patch: ({ box, line, trace }) =>
    box(10, 18, 100, 46, "side") +
    box(16, 24, 88, 34, "board") +
    line("M18 41H102M37 24V58M60 24V58M83 24V58") +
    trace(
      "M23 32H31M45 32H53M68 32H76M91 32H99M28 49V66Q28 85 48 85T68 66V49M49 49V63Q49 73 60 73H85Q96 73 96 60V49",
      2.5,
    ),
  socket: ({ side, top, line, disc, lamp, detail }) =>
    side("M30 17L45 8H91V70L76 85H30Z") +
    top("M30 17L45 8H91L76 17Z") +
    line("M76 17V85") +
    disc(53, 51, 18, "board") +
    lamp(46, 48) +
    lamp(60, 48) +
    lamp(53, 58) +
    detail("M37 25H69M37 76H69M82 36L87 31M82 42L87 37"),
  nat: ({ side, board, trace, node, lamp }) =>
    side("M43 12H77V84H43Z") +
    board("M49 18H71V78H49Z") +
    trace("M16 24H36L58 47H102L93 38M102 47L93 56M16 70H36L58 47M16 47H36", 2.5) +
    node(16, 24, 6) +
    node(16, 47, 6) +
    node(16, 70, 6) +
    lamp(60, 47, 5),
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
  resistor: ({ side, oval, line, trace, detail }) =>
    side("M28 33H92V63H28Z") +
    oval(28, 48, 9, 15) +
    oval(92, 48, 9, 15) +
    line("M8 48H28M92 48H112M44 33V63M53 33V63M73 33V63") +
    trace("M63 35V61", 5) +
    detail("M38 25V17H82V25"),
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
  diode: ({ base, side, oval, line, trace }) =>
    base() +
    side("M23 28H93V55H23Z") +
    oval(23, 41, 7, 13) +
    oval(93, 41, 7, 13) +
    line("M10 41H23M93 41H110M76 28V55M81 28V55") +
    trace("M38 34L56 41L38 48ZM57 33V49M57 41H68", 2.5),
  led: ({ top, side, line, trace, detail }) =>
    top("M34 53V35A26 26 0 0 1 86 35V53Z") +
    side("M28 53H92V64H28Z") +
    line("M48 64V87M72 64V79") +
    trace("M46 46V34H54L62 43H74M28 26L15 19M92 26L105 19M24 39H10M96 39H110", 2.5) +
    detail("M44 27Q49 17 61 17"),
  relay: ({ side, top, line, board, trace, lamp }) =>
    side("M20 23L36 14H100V63L84 74H20Z") +
    top("M20 23L36 14H100L84 23Z") +
    line("M84 23V74M33 74V84M52 74V84M71 74V84") +
    board("M26 30H78V67H26Z") +
    trace("M35 56L54 37M62 36V60M69 36V60", 2.5) +
    lamp(35, 56, 4) +
    lamp(52, 56, 4),
  fuse: ({ side, board, oval, line, trace, detail }) =>
    side("M17 33H103V63H17Z") +
    board("M36 33H84V63H36Z") +
    oval(17, 48, 7, 15) +
    oval(103, 48, 7, 15) +
    line("M27 33V63M93 33V63") +
    trace("M37 48H48L55 41L65 55L72 48H83", 3) +
    detail("M44 25H76M44 71H76"),
  usb: ({ side, top, board, trace, lamp }) =>
    side("M18 34L43 12L99 62L76 84Z") +
    top("M18 34L43 12L62 29L37 51Z") +
    board("M28 32L34 26L41 32L35 38ZM39 22L44 18L51 24L46 28Z") +
    trace("M53 48L78 71M68 62L69 48L63 43M62 56H51", 2) +
    lamp(78, 71) +
    lamp(51, 56),
  accelerator: ({ base, top, side, line, trace }) =>
    base() +
    top("M25 29L60 11L95 29L60 47Z") +
    side("M25 29L60 47L95 29V51L60 69L25 51Z") +
    line("M60 47V69") +
    trace("M43 29L60 20L77 29L60 38ZM32 40V48M40 44V52M48 48V56M72 48V56M80 44V52M88 40V48", 2.5),
} satisfies Drawings
