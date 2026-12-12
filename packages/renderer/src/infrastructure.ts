import type { Drawings } from "./drawing.js"

export const infrastructure = {
  // Network boundaries
  region: ({ side, top, detail, trace, node }) =>
    side("M10 34L38 19L80 31L110 15V67L81 82L39 70L10 86Z") +
    top("M38 19L80 31L81 82L39 70Z") +
    detail("M16 44L33 35M17 51L33 42M87 71L103 62M87 63L103 54") +
    trace("M22 65L52 46L73 56L97 33", 2) +
    node(22, 65, 6) +
    node(52, 46, 7) +
    node(73, 56, 6) +
    node(97, 33, 6),
  zone: ({ side, top, line, detail, trace, lamp }) =>
    side("M14 41L60 17L106 41V56L60 80L14 56Z") +
    top("M14 41L60 17L106 41L60 65Z") +
    line("M60 65V80") +
    detail("M25 41L60 23L95 41L60 59Z") +
    trace("M45 41L60 33L75 41L60 49Z") +
    lamp(60, 41),
  datacenter: ({ side, top, board, detail, trace }) =>
    side("M12 35H45V80H12ZM73 23H107V80H73Z") +
    top("M36 10H80V80H36Z") +
    board("M43 17H73V57H43ZM49 64H67V80H49Z") +
    detail(
      "M19 43H30M19 51H30M19 59H30M19 67H30M87 32H100M87 40H100M87 48H100M87 56H100M87 64H100",
    ) +
    trace("M50 24H66M50 32H66M50 40H66M50 48H66"),
  subnet: ({ box, line, node, lamp }) =>
    box(14, 29, 92, 55, "side", 8) +
    line("M60 13V46H30V64M60 46H90V64M60 46V64") +
    node(60, 14, 9) +
    box(21, 55, 18, 18, "top") +
    box(51, 55, 18, 18, "top") +
    box(81, 55, 18, 18, "top") +
    lamp(30, 64) +
    lamp(60, 64) +
    lamp(90, 64),
  ingress: ({ side, detail, trace, node }) =>
    side("M43 14H100V82H43V63H54V71H89V25H54V33H43Z") +
    detail("M61 31H82V65H61") +
    trace("M13 26L38 48L13 70M13 48H76L64 36M76 48L64 60") +
    node(13, 26, 6) +
    node(13, 48, 6) +
    node(13, 70, 6),
  egress: ({ side, detail, trace, node }) =>
    side("M20 14H77V33H66V25H31V71H66V63H77V82H20Z") +
    detail("M59 31H38V65H59") +
    trace("M44 48H105L94 37M105 48L94 59M73 48L95 25M73 48L95 71") +
    node(44, 48, 6) +
    node(95, 25, 6) +
    node(95, 71, 6),
  peering: ({ disc, detail, trace }) =>
    disc(36, 48, 28, "side") +
    disc(84, 48, 28, "side") +
    detail("M24 34Q36 24 48 34M72 62Q84 72 96 62") +
    trace("M29 43H86L78 35M86 43L78 51M91 55H34L42 47M34 55L42 63", 2.5),
  tunnel: ({ side, top, board, line, trace, detail }) =>
    side("M14 74V51A32 32 0 0 1 46 19H75A32 32 0 0 1 107 51V74Z") +
    top("M14 74V51A32 32 0 0 1 78 51V74Z") +
    board("M24 74V51A22 22 0 0 1 68 51V74Z") +
    line("M81 37H103M78 52H107M78 66H107") +
    trace("M34 74L49 50H61L56 74") +
    detail("M45 74L55 52"),
  endpoint: ({ base, side, top, line, trace, node }) =>
    base() +
    side("M35 25L60 11L85 25V55L60 69L35 55Z") +
    top("M35 25L60 11L85 25L60 39Z") +
    line("M60 39V69") +
    trace("M11 48H45M75 48H109") +
    node(45, 48, 6) +
    node(75, 48, 6),
  private: ({ side, top, box, lamp, trace }) =>
    side("M29 60C9 59 8 29 31 27C37 4 73 3 81 26C107 18 116 60 90 60Z") +
    top("M43 58V49A17 17 0 0 1 77 49V58H70V49A10 10 0 0 0 50 49V58Z") +
    box(36, 54, 48, 32, "board") +
    lamp(60, 67, 5) +
    trace("M60 68V76"),

  // Transport
  drone: ({ side, oval, trace, box, node }) =>
    side("M26 23L60 40L94 23L101 30L76 48L101 66L94 73L60 56L26 73L19 66L44 48L19 30Z") +
    oval(23, 25, 18, 10) +
    oval(97, 25, 18, 10) +
    oval(23, 71, 18, 10) +
    oval(97, 71, 18, 10) +
    trace("M13 25H33M87 25H107M13 71H33M87 71H107") +
    box(45, 32, 30, 32, "board", 8) +
    node(60, 50),
  aircraft: ({ top, detail, trace }) =>
    top(
      "M53 32Q53 6 60 6Q67 6 67 32L105 53V61L67 49L65 72L79 82V88L60 83L41 88V82L55 72L53 49L15 61V53Z",
    ) +
    detail("M24 55L53 40M96 55L67 40M60 43V76") +
    trace("M57 22Q60 18 63 22M40 40V32M80 40V32"),
  vessel: ({ side, top, board, line, trace }) =>
    side("M10 52H110L95 76H31Z") +
    top("M20 52V36H49V19H77V52Z") +
    board("M52 25H72V35H52ZM82 39H99V52H82Z") +
    line("M63 19V9H77M30 43H40") +
    trace("M25 61H94M11 83Q19 77 27 83T43 83T59 83T75 83T91 83T107 83", 2.5),
  truck: ({ side, top, board, detail, trace, node }) =>
    side("M9 22H72V69H9Z") +
    top("M72 36H94L109 55V69H72Z") +
    board("M78 42H91L100 54H78Z") +
    detail("M17 30V57M25 30V57M33 30V57M41 30V57M49 30V57M57 30V57M65 30V57") +
    trace("M79 62H86") +
    node(28, 69, 11) +
    node(57, 69, 11) +
    node(93, 69, 11),
  train: ({ box, line, trace, node }) =>
    box(28, 8, 64, 64, "side", 12) +
    box(34, 22, 52, 25, "board") +
    line("M60 22V47M42 72L27 88M78 72L93 88M36 80H84M32 85H88") +
    trace("M48 15H72M54 60H66") +
    node(42, 59, 6) +
    node(78, 59, 6),
  car: ({ side, board, top, detail, trace }) =>
    side("M21 42L30 22H85L97 42L107 49V68H13V49Z") +
    board("M30 42L36 28H80L89 42Z") +
    top("M19 68V77H33V68ZM87 68V77H101V68Z") +
    detail("M43 55H77M43 60H77M60 29V42") +
    trace("M23 54H33M87 54H97", 5),
  depot: ({ top, side, detail, board, trace }) =>
    top("M12 35L60 11L108 35V81H12Z") +
    side("M19 40H55V81H19ZM65 40H101V81H65Z") +
    detail("M20 48H54M66 48H100M20 55H54M66 55H100") +
    board("M19 62H55V81H19ZM65 62H101V81H65Z") +
    trace("M31 72H43M77 72H89M49 29H71"),
  port: ({ side, top, line, box, trace }) =>
    side("M18 80L38 25H51L70 80H58L44 43L30 80Z") +
    top("M12 22L103 10V23L12 34Z") +
    line("M16 81H76M87 26V50M96 26V50") +
    box(76, 48, 31, 24, "side", 1) +
    trace("M82 54V66M91 54V66M100 54V66M42 18L52 28", 2),
  beacon: ({ side, top, board, line, trace }) =>
    side("M32 82L46 33H74L88 82Z") +
    top("M39 34V17L60 7L81 17V34Z") +
    board("M39 17H81V34H39Z") +
    line("M26 83H94M42 47L79 53M38 61L84 68") +
    trace("M28 20L11 14M28 29L11 35M92 20L109 14M92 29L109 35M60 22V29", 3),
  conveyor: ({ box, node, top, line, trace }) =>
    box(9, 49, 102, 26, "side", 13) +
    node(23, 62) +
    node(48, 62) +
    node(72, 62) +
    node(97, 62) +
    top("M21 17H53V49H21ZM61 27H92V49H61Z") +
    line("M28 75V84M92 75V84") +
    trace("M37 18V29M76 28V37M65 15H89L82 9M89 15L82 21"),
} satisfies Drawings
