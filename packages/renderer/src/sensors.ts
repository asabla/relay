import type { Drawings } from "./drawing.js"

export const sensors = {
  sensor: ({ base, side, oval, trace, detail }) =>
    base() +
    side("M40 29H80V60Q60 76 40 60Z") +
    oval(60, 29, 20, 9) +
    oval(60, 29, 10, 4, "board") +
    trace("M32 31Q25 23 37 15M23 37Q8 21 29 8M88 31Q95 23 83 15M97 37Q112 21 91 8M60 47V57") +
    detail("M46 41V56M51 43V58"),
  temperature: ({ side, disc, trace, lamp, line }) =>
    side("M43 54V19A12 12 0 0 1 67 19V54A20 20 0 1 1 43 54Z") +
    disc(55, 69, 14, "board") +
    trace("M55 34V69", 6) +
    lamp(55, 69, 8) +
    line("M76 17H88M76 29H83M76 41H88M76 53H83"),
  pressure: ({ side, disc, line, trace, lamp }) =>
    side("M52 54H68V87H52Z") +
    disc(60, 38, 31) +
    disc(60, 38, 25, "board") +
    line("M41 38H46M60 19V24M74 24L70 28M79 38H74M46 24L50 28M49 73H71M49 79H71") +
    trace("M45 30L65 41M52 52H68") +
    lamp(60, 38, 4),
  flow: ({ side, box, line, trace }) =>
    side("M10 46H110V71H10ZM53 45V31H67V45Z") +
    box(35, 10, 50, 26, "top") +
    box(41, 15, 38, 16, "board") +
    line("M19 40V77M25 40V77M95 40V77M101 40V77") +
    trace("M34 58H53L47 52M53 58L47 64M64 58H83L77 52M83 58L77 64M48 23H57L61 19L65 27L70 23", 2.5),
  meter: ({ box, disc, trace, detail }) =>
    box(29, 8, 62, 80, "top", 8) +
    box(35, 14, 50, 59, "side") +
    box(41, 21, 38, 19, "board") +
    disc(60, 56, 11, "board") +
    trace("M48 28V34M56 28V34M64 28V34M72 28V34M60 56L66 50") +
    detail("M40 80H48M55 80H63M70 80H78"),
  camera: ({ side, top, disc, trace, lamp }) =>
    side("M17 27H36L43 17H70L78 27H103V78H17Z") +
    top("M17 27H103V42H17Z") +
    disc(60, 52, 27, "side") +
    disc(60, 52, 20, "board") +
    disc(60, 52, 12) +
    trace("M54 51Q54 46 61 46M88 34H96") +
    lamp(26, 35),
  radar: ({ disc, detail, line, top, trace, lamp }) =>
    disc(60, 48, 39, "side") +
    disc(60, 48, 32, "board") +
    detail("M60 10V86M22 48H98M33 21L87 75M33 75L87 21") +
    line("M39 48A21 21 0 1 1 81 48A21 21 0 1 1 39 48Z") +
    top("M60 48L60 16A32 32 0 0 1 87 31Z") +
    trace("M60 48L87 31") +
    lamp(60, 48) +
    lamp(76, 30) +
    lamp(40, 53) +
    lamp(68, 72),
  gps: ({ side, detail, top, disc, node }) =>
    side("M11 73L39 49L79 59L108 38L102 70L82 85L41 75L11 87Z") +
    detail("M41 75L39 49M82 85L79 59") +
    top("M60 72C54 61 33 49 33 34A27 27 0 0 1 87 34C87 49 66 61 60 72Z") +
    disc(60, 34, 16, "board") +
    node(60, 34, 8),
  tower: ({ side, line, node, trace }) =>
    side("M56 30H64L82 85H74L60 48L46 85H38Z") +
    line("M50 55L71 73H49L70 55ZM32 86H88") +
    node(60, 28, 9) +
    trace("M42 14Q29 28 42 42M34 7Q13 28 34 49M78 14Q91 28 78 42M86 7Q107 28 86 49"),
  humidity: ({ side, detail, trace, node }) =>
    side("M60 7C54 21 30 43 30 57A30 30 0 0 0 90 57C90 43 66 21 60 7Z") +
    detail("M37 62Q41 76 55 79M83 50Q82 42 68 27") +
    trace("M49 67L71 39") +
    node(49, 45, 5) +
    node(71, 61, 5),
} satisfies Drawings
