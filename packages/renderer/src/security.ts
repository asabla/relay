import type { Drawings } from "./drawing.js"

export const security = {
  firewall: ({ side, top, board, line, trace }) =>
    side("M18 24L36 14H102V72L84 82H18Z") +
    top("M18 24L36 14H102L84 24Z") +
    board("M18 24H84V82H18Z") +
    line(
      "M18 38H84L102 28M18 53H84L102 43M18 68H84L102 58M40 24V38M62 24V38M29 38V53M51 38V53M73 38V53M40 53V68M62 53V68M29 68V82M51 68V82M73 68V82",
    ) +
    trace("M45 31H57M34 46H46M67 60H79M56 75H68"),
  lock: ({ top, box, disc, trace, detail }) =>
    top("M35 43V31A25 25 0 0 1 85 31V43H75V31A15 15 0 0 0 45 31V43Z") +
    box(27, 38, 66, 47, "side", 6) +
    box(33, 44, 54, 35, "board") +
    disc(60, 57, 7, "trace") +
    trace("M60 62V70", 5) +
    detail("M39 49H47M73 74H81"),
  key: ({ side, disc, trace }) =>
    side("M57 57A25 25 0 1 1 62 44L106 44V58H97V67H86V58H78V63H69V57Z") +
    disc(32, 43, 9, "board") +
    trace("M54 51H98M22 30Q29 21 41 23", 2.5),
  vault: ({ side, top, box, line, disc, trace, node }) =>
    side("M22 17L37 9H98V76L84 86H22Z") +
    top("M22 17H84V86H22Z") +
    box(28, 24, 50, 54, "board", 4) +
    line("M84 17L98 9M24 33H32V41H24ZM24 61H32V69H24Z") +
    disc(54, 51, 18, "side") +
    trace("M54 35V67M40 43L68 59M40 59L68 43", 2) +
    node(54, 51, 6),
  certificate: ({ side, board, detail, trace, top, disc }) =>
    side("M25 10H90V76H25Z") +
    board("M31 16H84V70H31Z") +
    detail("M38 46H72M38 52H57M38 62H48") +
    trace("M39 26H76M39 35H64") +
    top("M67 68L62 89L73 84L84 89L80 68Z") +
    disc(73, 62, 15) +
    trace("M66 62L71 67L80 57"),
  shield: ({ side, top, detail, trace }) =>
    side("M60 7L94 20V43Q94 69 60 89Q26 69 26 43V20Z") +
    top("M60 15L86 25V43Q86 65 60 79Q34 65 34 43V25Z") +
    detail("M60 15V79") +
    trace("M44 44L56 56L77 34", 5),
  identity: ({ box, side, lamp, disc, top, trace }) =>
    box(23, 22, 74, 61, "top", 5) +
    box(29, 29, 62, 47, "board", 2) +
    side("M54 7H66V30H54Z") +
    lamp(60, 15) +
    disc(46, 45, 8) +
    top("M33 67Q33 55 46 55T59 67Z") +
    trace("M66 42H84M66 51H80M66 60H75"),
  fingerprint: ({ line, trace }) =>
    line("M21 32V15H38M82 15H99V32M21 64V81H38M82 81H99V64") +
    trace(
      "M35 32Q59 7 82 30M29 53C29 20 85 13 89 47M33 67C42 58 30 39 55 35S78 58 89 65M41 74C52 59 38 42 60 42C78 42 65 63 84 74M49 78C61 63 49 51 59 50C68 49 56 70 73 81M58 76L61 70",
      2.7,
    ),
  token: ({ side, board, disc, lamp, trace, detail }) =>
    side("M19 26L37 10H83L101 26V70L83 86H37L19 70Z") +
    board("M26 30L41 17H79L94 30V66L79 79H41L26 66Z") +
    disc(48, 47, 12, "top") +
    lamp(48, 47, 4) +
    trace("M60 47H82M78 47V56M69 47V53", 4) +
    detail("M47 68H73"),
  vpn: ({ side, top, board, detail, trace }) =>
    side("M16 71V51A35 35 0 0 1 51 16H70A35 35 0 0 1 105 51V71Z") +
    top("M16 71V51A34 34 0 0 1 84 51V71Z") +
    board("M26 71V51A24 24 0 0 1 74 51V71Z") +
    detail("M89 31H77M84 48H105M84 60H105") +
    trace("M9 60H45L37 52M45 60L37 68M64 42H37L45 34M37 42L45 50"),
} satisfies Drawings
