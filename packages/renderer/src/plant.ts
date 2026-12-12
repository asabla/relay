import type { Drawings } from "./drawing.js"

export const plant = {
  // Facilities
  factory: ({ side, top, board, detail, trace }) =>
    side("M15 81V42L40 27V42L65 27V42L88 29V81Z") +
    top("M81 34L84 11H97L102 81H88V29Z") +
    board("M23 51H35V62H23ZM44 51H56V62H44ZM65 51H77V62H65Z") +
    detail("M83 19H98M82 24H98M22 72H80") +
    trace("M28 56H31M49 56H52M70 56H73M94 61V72"),
  pump: ({ side, top, disc, trace, node }) =>
    side("M35 81L42 61H77L85 81ZM58 17H99V34H77V45H58Z") +
    top("M94 12H102V39H94ZM28 81H91V87H28Z") +
    disc(54, 46, 30, "side") +
    disc(54, 46, 23, "board") +
    trace("M54 27Q70 32 54 46Q40 30 35 46M73 46Q68 62 54 46Q38 60 54 65", 2) +
    node(54, 46, 6),
  valve: ({ side, top, oval, line, node, trace }) =>
    side("M10 47H110V69H10ZM55 21H65V58H55Z") +
    top("M19 38L60 58L101 38V78L60 58L19 78Z") +
    oval(60, 20, 26, 10) +
    line("M34 20H86M60 10V30M14 41V75M106 41V75") +
    node(60, 58, 10) +
    trace("M26 51V65M94 51V65"),
  tank: ({ side, oval, line, board, trace, detail }) =>
    side("M30 25V71A30 12 0 0 0 90 71V25Z") +
    oval(60, 25, 30, 12) +
    side("M49 13H71V24Q60 30 49 24Z") +
    oval(60, 13, 11, 4) +
    line("M30 47Q60 63 90 47") +
    board("M47 40H62V74H47Z") +
    trace("M54 53V68", 6) +
    detail("M68 42H77M68 50H74M68 58H77M68 66H74"),
  motor: ({ side, oval, top, board, detail, trace }) =>
    side("M27 22H78V74H27ZM35 74H69V83H35Z") +
    oval(27, 48, 13, 26) +
    oval(78, 48, 15, 26) +
    oval(78, 48, 9, 18, "side") +
    top("M79 42H106V54H79Z") +
    oval(106, 48, 4, 6) +
    board("M36 12H61V24H36Z") +
    detail("M33 29H64M33 35H60M33 62H60M33 68H64") +
    trace("M44 44H58M44 51H58"),
  fan: ({ box, disc, side, node, lamp }) =>
    box(22, 10, 76, 76, "top", 7) +
    disc(60, 48, 33, "board") +
    side(
      "M60 48C31 33 60 8 73 25L60 48C75 19 100 48 83 61L60 48C89 63 60 88 47 71L60 48C45 77 20 48 37 35Z",
    ) +
    node(60, 48, 9) +
    lamp(30, 18, 2) +
    lamp(90, 18, 2) +
    lamp(30, 78, 2) +
    lamp(90, 78, 2),
  power: ({ base, top, trace }) =>
    base() + top("M63 7L32 46H55L47 76L90 29H65L77 7Z") + trace("M63 19L49 39H64L60 51", 2.5),
  battery: ({ side, top, board, line, trace, detail }) =>
    side("M16 27L29 19H96V36H106V59H96V69L83 77H16Z") +
    top("M16 27L29 19H96L83 27Z") +
    board("M16 27H83V77H16Z") +
    line("M90 39V62M96 36V59") +
    trace("M29 39V65M43 39V65M57 39V65", 8) +
    detail("M68 37H75V67H68Z"),
  solar: ({ side, top, board, trace, disc }) =>
    side("M57 50H65V80H57ZM37 81L49 75H73L85 81V86H37Z") +
    top("M31 23L108 35L89 74L12 62Z") +
    board("M34 28L101 38L86 69L19 59Z") +
    trace("M50 31L36 61M67 33L52 64M84 36L69 66M29 38L96 48M24 49L91 59", 1.6) +
    disc(18, 17, 6, "top") +
    trace("M18 6V7M18 27V28M7 17H8M28 17H29M10 9L11 10M25 24L26 25M10 25L11 24M25 10L26 9", 2),
  transformer: ({ side, top, line, trace, detail }) =>
    side("M25 36L43 27H95V72L76 81H25Z") +
    top("M25 36L43 27H95L76 36Z") +
    line("M76 36V81M42 31V11M60 31V11M78 31V11") +
    trace("M36 17H48M36 23H48M54 17H66M54 23H66M72 17H84M72 23H84") +
    detail(
      "M33 42V74M40 42V74M47 42V74M54 42V74M61 42V74M68 42V74M82 45L90 41M82 52L90 48M82 59L90 55",
    ),
} satisfies Drawings
