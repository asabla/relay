import type { Drawings } from "./drawing.js"

export const environment = {
  // Climate
  cooling: ({ side, oval, detail, trace }) =>
    side("M34 19H86Q71 48 97 76Q60 94 23 76Q49 48 34 19Z") +
    oval(60, 19, 26, 9) +
    oval(60, 19, 18, 5, "board") +
    detail("M42 32Q50 55 35 73M78 32Q70 55 85 73M60 33V75") +
    trace("M32 65Q60 78 88 65M41 39Q60 45 79 39", 2.5),
  radiator: ({ side, board, line, trace }) =>
    side("M13 26H107V70H13Z") +
    board("M23 19H97V77H23Z") +
    line("M34 19V77M47 19V77M60 19V77M73 19V77M86 19V77") +
    trace("M10 34H89V48H31V62H110", 3.5),
  chiller: ({ side, top, line, disc, trace, detail }) =>
    side("M18 24L33 13H102V70L87 82H18Z") +
    top("M18 24H87V82H18Z") +
    line("M87 24L102 13") +
    disc(52, 53, 24, "board") +
    trace("M52 35V71M36 44L68 62M36 62L68 44M47 39L52 44L57 39M47 67L52 62L57 67", 2.5) +
    detail("M92 39L97 35M92 46L97 42M92 53L97 49"),
  vent: ({ side, board, line, detail, trace }) =>
    side("M12 24L36 12H107V46L83 58H12Z") +
    board("M12 24H83V58H12Z") +
    line("M83 24L107 12") +
    detail("M20 32H74M20 39H74M20 46H74M20 53H74") +
    trace("M31 63Q31 76 17 78M48 63V84M65 63Q65 76 79 78"),
  heater: ({ box, detail, trace }) =>
    box(14, 49, 92, 32, "side") +
    box(21, 55, 78, 20, "board") +
    detail("M32 56V74M46 56V74M60 56V74M74 56V74M88 56V74") +
    trace("M36 41C18 27 50 24 33 11M61 41C43 27 75 24 58 11M86 41C68 27 100 24 83 11"),
  rain: ({ top, detail, trace }) =>
    top("M31 50C12 50 8 24 32 23C42 4 72 3 82 25C110 21 110 50 90 50Z") +
    detail("M24 40Q20 32 34 29M44 21Q59 7 73 24") +
    trace("M35 58L27 72M54 58L42 82M73 58L61 82M92 58L84 72", 3.5),
  anemometer: ({ base, line, side, top, node, trace }) =>
    base() +
    line("M60 67V14M60 37L28 21M60 37L94 28M60 37L48 60") +
    side("M13 14Q13 38 38 27L35 11Z") +
    side("M82 15Q78 38 104 31L105 14Z") +
    top("M32 52Q29 74 55 70L56 52Z") +
    node(60, 37) +
    trace("M18 18H30M88 20H99M38 57H50", 2.5),
  air: ({ side, top, line, board, trace, lamp }) =>
    side("M20 24L33 13H97V70L84 83H20Z") +
    top("M20 24H84V83H20Z") +
    line("M84 24L97 13") +
    board("M26 31H78V63H26Z") +
    trace("M31 43H56Q65 43 62 37Q59 33 55 38M31 49H67Q75 49 71 55Q68 59 64 54M31 55H49", 2.5) +
    lamp(36, 72, 3) +
    lamp(52, 72, 3) +
    lamp(68, 72, 3),
  leak: ({ side, top, line, trace, box }) =>
    side("M9 16H55V40H9ZM65 16H111V40H65Z") +
    top("M44 9H55V47H44ZM65 9H76V47H65Z") +
    line("M55 25H65M55 32H65") +
    side("M60 39C57 48 48 54 48 61A12 12 0 0 0 72 61Q72 55 60 39Z") +
    trace(
      "M54 60Q54 66 61 66M27 57Q16 68 27 79M93 57Q104 68 93 79M36 62Q30 68 36 74M84 62Q90 68 84 74",
      2.5,
    ) +
    box(38, 79, 44, 8, "top", 2),
  thermostat: ({ disc, line, trace, lamp }) =>
    disc(60, 48, 39, "side") +
    disc(60, 48, 31, "board") +
    line("M35 48H40M80 48H85M60 23V28M43 31L47 35M77 31L73 35") +
    trace("M45 44Q51 38 57 44L45 56H57M64 44L69 40V56M65 56H73M50 66H70", 2.5) +
    lamp(76, 40),

  // Research
  microscope: ({ side, top, board, node, trace }) =>
    side("M21 82L29 72H91L99 82V87H21Z") +
    top("M63 28Q111 44 74 77H56Q97 55 57 39Z") +
    side("M29 43L53 11L71 24L47 56Z") +
    board("M51 13L58 5L74 17L68 25ZM29 43L43 53L37 60L23 50Z") +
    node(68, 39, 9) +
    trace("M18 64H61M41 39L52 24", 2.5),
  flask: ({ side, board, line, lamp }) =>
    side("M45 11H75V18H69V37Q95 45 91 69Q89 86 60 86T29 69Q25 45 51 37V18H45Z") +
    board("M36 56Q48 48 60 55T84 56Q89 79 60 79T36 56Z") +
    line("M51 18H69M61 26H69M61 33H69") +
    lamp(49, 63, 4) +
    lamp(68, 69) +
    lamp(63, 48),
  spectrometer: ({ side, board, top, trace, line }) =>
    side("M14 19H106V77H14Z") +
    board("M21 26H99V70H21Z") +
    top("M39 62L55 32L71 62Z") +
    trace("M7 48H50L60 45L93 30M50 48H93M50 48L60 51L93 66", 2.5) +
    line("M94 31V65"),
  sample: ({ side, box, detail, board, trace }) =>
    side("M38 22H82V74Q82 87 60 87T38 74Z") +
    box(34, 10, 52, 15, "top", 2) +
    detail("M41 13V22M50 13V22M59 13V22M68 13V22M77 13V22") +
    board("M44 49Q52 42 60 49T76 49V73Q60 85 44 73Z") +
    trace("M49 34H59M49 42H55M49 57H59M49 65H55", 2),
  waveform: ({ box, detail, trace, node }) =>
    box(10, 19, 100, 58, "side", 6) +
    box(17, 26, 63, 44, "board", 3) +
    detail("M19 48H78M49 28V68M33 28V68M65 28V68M19 37H78M19 59H78") +
    trace("M21 48H30L36 34L43 62L50 34L57 62L64 48H76", 2.5) +
    node(95, 36) +
    node(95, 59),
  magnet: ({ side, top, trace, detail }) =>
    side("M24 16H45V53A15 15 0 0 0 75 53V16H96V53A36 36 0 0 1 24 53Z") +
    top("M24 16H45V33H24ZM75 16H96V33H75Z") +
    trace("M31 25H38M82 25H89M85 21V29M54 12V24M66 12V24", 2.5) +
    detail("M31 47Q30 72 52 80"),
  lens: ({ oval, detail, trace, lamp }) =>
    oval(60, 48, 19, 39, "side") +
    detail("M60 12V84M13 48H106") +
    trace("M12 23H46L99 48L46 73H12M12 48H99", 2.5) +
    lamp(99, 48, 5),
  prism: ({ side, top, board, detail, line, trace, lamp }) =>
    side("M47 19L65 9L75 15V75L57 86L47 79Z") +
    top("M47 19L57 25L75 15L65 9Z") +
    board("M57 25L75 15V75L57 86Z") +
    detail("M62 28L70 23M62 36L70 31M62 64L70 59M62 72L70 67") +
    line("M8 31H45M8 65H45") +
    trace("M8 48H107L96 37M107 48L96 59", 3) +
    lamp(37, 31) +
    lamp(37, 65),
  experiment: ({ side, line, trace, detail }) =>
    side("M21 16H47V24H42V65Q42 80 34 80T26 65V24H21ZM73 16H99V24H94V65Q94 80 86 80T78 65V24H73Z") +
    line("M16 83H104M26 24H42M78 24H94") +
    trace("M34 48V68M86 35V68", 7) +
    detail("M54 36H66M54 46H66M54 56H66"),
  calibration: ({ base, disc, trace, lamp }) =>
    base() +
    disc(60, 37, 29, "side") +
    disc(60, 37, 21, "board") +
    disc(60, 37, 10, "top") +
    trace("M24 37H45M75 37H96M60 5V21M60 53V70", 2.5) +
    lamp(60, 37, 4),
} satisfies Drawings
