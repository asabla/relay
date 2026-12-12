import type { Drawings } from "./drawing.js"

export const infrastructure = {
  // Network boundaries
  region: ({ side, top, detail, trace, node }) =>
    side("M12 30L39 16L80 30L108 15V67L81 82L39 68L12 83Z") +
    top("M39 16L80 30L81 82L39 68Z") +
    detail("M19 38L32 32M19 45L32 39M87 71L101 64M87 63L101 56") +
    trace("M24 63L52 41L72 55L96 34", 2) +
    node(24, 63, 6) +
    node(52, 41, 6) +
    node(72, 55, 6) +
    node(96, 34, 6),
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
    side("M45 13H99V83H45V62H55V73H89V23H55V34H45Z") +
    detail("M62 29H82V67H62") +
    trace("M16 22L39 48L16 74M16 48H75L64 37M75 48L64 59") +
    node(16, 22, 7) +
    node(16, 48, 7) +
    node(16, 74, 7),
  egress: ({ side, detail, trace, node }) =>
    side("M21 13H75V34H65V23H31V73H65V62H75V83H21Z") +
    detail("M58 29H38V67H58") +
    trace("M45 48H104L96 40M104 48L96 56M78 48L104 21M78 48L104 75") +
    node(45, 48, 6) +
    node(104, 21, 7) +
    node(104, 75, 7),
  peering: ({ disc, detail, trace }) =>
    disc(34, 48, 27, "side") +
    disc(86, 48, 27, "side") +
    detail("M22 34Q34 24 46 34M74 62Q86 72 98 62") +
    trace("M27 40H93L85 32M93 40L85 48M93 56H27L35 48M27 56L35 64", 2.5),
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
  drone: ({ side, oval, trace, disc, box, node }) =>
    side("M24 23L60 39L96 23L101 30L76 48L101 66L96 73L60 57L24 73L19 66L44 48L19 30Z") +
    oval(23, 25, 17, 10) +
    oval(97, 25, 17, 10) +
    oval(23, 71, 17, 10) +
    oval(97, 71, 17, 10) +
    trace("M12 25H34M86 25H108M12 71H34M86 71H108", 2) +
    disc(23, 25, 4, "side") +
    disc(97, 25, 4, "side") +
    disc(23, 71, 4, "side") +
    disc(97, 71, 4, "side") +
    box(44, 29, 32, 38, "board", 8) +
    trace("M54 36H66") +
    node(60, 52, 10),
  aircraft: ({ side, top, detail, trace }) =>
    side("M32 42V32Q37 27 42 32V47ZM78 47V32Q83 27 88 32V42Z") +
    top(
      "M53 32Q53 6 60 6Q67 6 67 32L105 53V61L67 49L65 72L79 82V88L60 83L41 88V82L55 72L53 49L15 61V53Z",
    ) +
    detail("M24 55L53 40M96 55L67 40M60 43V76") +
    trace("M57 22Q60 18 63 22M60 28V33"),
  vessel: ({ side, top, board, line, detail, trace, lamp }) =>
    side("M9 52H111L94 76H31Z") +
    top("M19 52V34H43V18H75V52Z") +
    board("M49 24H69V35H49ZM81 37H102V52H81Z") +
    line("M59 18V8H72M27 43H36") +
    detail("M86 41V49M92 41V49M97 41V49M28 66H79") +
    trace("M24 60H95M12 83Q20 77 28 83T44 83T60 83T76 83T92 83T108 83", 2.5) +
    lamp(89, 68),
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
