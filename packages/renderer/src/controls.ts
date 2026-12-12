import type { Drawings } from "./drawing.js"

export const controls = {
  // Automation
  plc: ({ side, top, line, board, detail, trace, lamp }) =>
    side("M14 25L31 15H106V68L90 79H14Z") +
    top("M14 25L31 15H106L90 25Z") +
    line("M90 25V79") +
    board("M21 31H45V72H21ZM51 31H63V72H51ZM69 31H81V72H69Z") +
    detail("M96 38L101 35M96 45L101 42M96 52L101 49M96 59L101 56") +
    trace("M27 39H39M27 48H34M57 37V42M75 37V42M57 50V55M75 50V55M57 63V66M75 63V66", 2.5) +
    lamp(31, 63),
  hmi: ({ side, top, line, board, detail, trace, lamp, node }) =>
    side("M14 20L25 13H106V68L95 78H14Z") +
    top("M14 20H95V78H14Z") +
    line("M95 20L106 13") +
    board("M20 26H89V58H20Z") +
    detail("M44 26V58M51 34H82M51 41H72") +
    trace("M32 51V34M26 41L32 34L38 41M51 50H67", 2.5) +
    lamp(27, 68) +
    lamp(40, 68) +
    lamp(53, 68) +
    node(79, 68, 6),
  actuator: ({ side, oval, board, top, trace, line }) =>
    side("M15 25H72V71H15Z") +
    oval(15, 48, 7, 23) +
    oval(72, 48, 10, 23) +
    board("M26 34H57V62H26Z") +
    top("M69 42H108V54H69Z") +
    oval(108, 48, 4, 6) +
    trace("M33 48H50L44 42M50 48L44 54") +
    line("M25 71V80M61 71V80"),
  robot: ({ side, top, board, line, node, trace }) =>
    side("M22 72H69L80 85H13Z") +
    top("M27 72L43 32L57 38L48 72Z") +
    side("M40 29L76 9L86 24L52 44Z") +
    board("M74 18L86 12L103 43L91 49Z") +
    line("M97 46V54L84 62V74M97 54L109 62V74") +
    node(48, 36, 11) +
    node(80, 17, 10) +
    node(38, 68, 9) +
    trace("M28 79H55M88 74V66M105 74V66", 2.5),
  encoder: ({ side, oval, line, trace }) =>
    side("M36 19H77A28 29 0 0 1 77 77H36Z") +
    oval(36, 48, 23, 29) +
    oval(36, 48, 17, 22, "board") +
    oval(36, 48, 7, 10) +
    line("M36 28V34M36 62V68M20 48H26M46 48H52M25 34L29 39M43 57L47 62M25 62L29 57M43 39L47 34") +
    trace("M64 47H71V37H79V57H87V47H96", 2.5),
  joystick: ({ base, side, oval, top, disc, trace, lamp }) =>
    base() +
    side("M37 64Q37 44 60 44T83 64Q60 78 37 64Z") +
    oval(60, 51, 18, 7) +
    top("M53 51L63 24L75 28L65 54Z") +
    disc(71, 21, 14, "side") +
    trace("M66 17L74 14M44 62Q60 70 76 62") +
    lamp(32, 64),
  scanner: ({ side, board, top, detail, trace }) =>
    side("M25 23L72 10L92 28L45 44Z") +
    board("M25 23L45 44V58L25 39Z") +
    top("M45 44L92 28V41L69 50L61 83L43 87L51 56L45 58Z") +
    detail("M54 78L61 56M47 29L67 23M52 34L72 28") +
    trace("M11 46L32 67M13 57L21 65M16 66L19 69M66 62L74 58", 2.5),
  hopper: ({ line, side, top, board, detail, trace }) =>
    line("M25 21V84M95 21V84M18 84H32M88 84H102M25 67H95") +
    side("M19 17H101V36L70 61V75H50V61L19 36Z") +
    top("M19 17L35 9H85L101 17Z") +
    board("M26 23H94V33H26Z") +
    detail("M37 40L55 56M83 40L65 56") +
    trace("M31 28H65M60 62V70"),
  crane: ({ side, top, board, line, trace, detail }) =>
    side("M21 25H34V83H21ZM86 25H99V83H86Z") +
    top("M11 12H109V28H11Z") +
    board("M44 9H76V33H44Z") +
    line("M53 33V52L60 59L67 52V33M14 83H40M80 83H106") +
    trace("M60 59V65Q41 75 58 83Q70 85 70 74M53 20H67") +
    detail("M23 38L32 47L23 56L32 65M88 38L97 47L88 56L97 65"),
  drive: ({ side, top, line, board, trace, node, detail }) =>
    side("M30 19L47 9H92V75L75 86H30Z") +
    top("M30 19H75V86H30Z") +
    line("M75 19L92 9") +
    board("M36 26H69V48H36ZM36 68H69V79H36Z") +
    trace("M41 37Q47 23 52 37T64 37M42 73H63", 2.5) +
    node(52, 58, 7) +
    detail("M81 32L87 28M81 39L87 35M81 46L87 42M81 53L87 49"),

  // Energy
  wind: ({ side, top, node, trace }) =>
    side("M55 40H65L70 84H50Z") +
    top("M60 39L47 16L48 6L63 28L64 39ZM60 39L90 31L103 36L75 44L60 43ZM60 39L38 65L26 68L46 42Z") +
    node(60, 39, 9) +
    trace("M34 85H86M60 56V75", 2),
  generator: ({ side, oval, board, top, trace, detail }) =>
    side("M23 28H84V75H23Z") +
    oval(84, 51, 18, 23) +
    oval(84, 51, 11, 15, "board") +
    board("M17 33H61V68H17Z") +
    top("M22 16H57V28H22ZM14 75H105V83H14Z") +
    trace("M23 50Q31 32 39 50T55 50M84 43V58") +
    detail("M30 21H47M65 34V67"),
  grid: ({ side, line, trace }) =>
    side("M57 7H63L81 86H72L60 32L48 86H39Z") +
    line("M24 26L56 16H64L96 26ZM15 48L51 38H69L105 48ZM47 56L73 76H47L73 56ZM31 86H89") +
    trace("M31 28V36M89 28V36M22 50V60M98 50V60"),
  ups: ({ side, top, line, board, detail, trace, node }) =>
    side("M29 19L44 10H91V76L76 86H29Z") +
    top("M29 19H76V86H29Z") +
    line("M76 19L91 10") +
    board("M36 26H69V48H36Z") +
    detail("M38 72H67M38 78H67M81 42L86 39M81 49L86 46M81 56L86 53") +
    trace("M43 32V42M50 32V42M57 32V42", 4) +
    node(52, 60, 7),
  charger: ({ side, top, board, line, trace }) =>
    side("M24 11H71V79H24Z") +
    top("M17 79H78V87H17Z") +
    board("M32 18H63V42H32Z") +
    line("M71 33Q90 31 89 53V67Q89 78 99 73Q104 71 104 61V36") +
    side("M93 20H109V36H93Z") +
    trace("M97 20V10M105 20V10M49 49L39 60H55L45 72M40 25V35M48 25V35M56 25V35"),
  substation: ({ line, side, board, trace }) =>
    line("M17 18H103V84H17ZM17 32H103M30 33V50M60 33V50M90 33V50") +
    side("M23 49H97V78H23Z") +
    board("M30 55H48V71H30ZM72 55H90V71H72Z") +
    trace("M24 12H36M54 12H66M84 12H96M30 8V24M60 8V24M90 8V24M62 54L54 64H65L58 72", 2.5),
  inverter: ({ side, top, line, board, trace, detail }) =>
    side("M18 24L33 13H102V66L87 79H18Z") +
    top("M18 24H87V79H18Z") +
    line("M87 24L102 13") +
    board("M25 31H80V72H25Z") +
    line("M25 72L80 31") +
    trace("M32 38H56M32 44H44M53 61Q58 50 63 61T74 61", 2.5) +
    detail("M92 43L97 39M92 51L97 47"),
  hydro: ({ side, top, board, trace }) =>
    side("M18 20L87 10L102 74L28 85Z") +
    top("M18 20L31 28L93 18L87 10Z") +
    board("M32 35L46 33L52 76L38 78ZM55 31L69 29L76 72L62 74ZM78 28L89 26L97 68L85 70Z") +
    trace("M12 56Q24 47 36 56M20 66Q30 60 39 66M43 83Q51 76 59 83T75 83T91 83T107 83", 2.5),
  fuel: ({ side, top, board, line, trace }) =>
    side("M21 15H70V77H21Z") +
    top("M15 77H77V86H15Z") +
    board("M28 22H63V42H28Z") +
    line("M70 41C91 41 72 75 94 75Q102 75 102 65V30L87 15") +
    side("M90 19L102 30V44L90 33Z") +
    trace("M36 32H55") +
    top("M46 48C44 55 36 59 36 64A10 10 0 0 0 56 64Q56 60 46 48Z"),
  ground: ({ base, side, oval, line, trace }) =>
    base() +
    side("M37 26H83V38H37Z") +
    oval(60, 26, 23, 8) +
    line("M60 7V26M60 38V52") +
    trace("M36 52H84M44 60H76M52 68H68", 4),
} satisfies Drawings
