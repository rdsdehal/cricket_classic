// Original 48-colour house palette for Browser Cricket.
//
// Every channel is a multiple of 0x11 (12-bit safe), which is what gives the art
// its late-80s/early-90s home-computer character without resorting to filters or
// fake CRT overlays. Nothing here is sampled from any existing game.

export const PALETTE = {
  ink: {
    outline: '#221122',
    shadow: '#224422',
    night: '#111122',
  },
  sky: {
    high: '#3377cc',
    mid: '#66aadd',
    low: '#99ccee',
    haze: '#bbddee',
  },
  turf: {
    light: '#77bb55',
    mid: '#66aa44',
    dark: '#559933',
    deep: '#448822',
    shade: '#337722',
  },
  pitch: {
    light: '#ddbb77',
    mid: '#ccaa66',
    dark: '#bb9955',
    worn: '#aa8844',
    crease: '#ffeecc',
  },
  kit: {
    white: '#eeeedd',
    whiteShade: '#ccccbb',
    whiteDark: '#aaaa99',
    trouser: '#eeeedd',
    trouserShade: '#bbbbaa',
    boot: '#ffffff',
    bootShade: '#667777',
    pad: '#ffffdd',
    padShade: '#ddddbb',
    glove: '#ffffee',
    gloveShade: '#ccccaa',
  },
  skin: {
    light: '#ffccaa',
    lightShade: '#dd9977',
    mid: '#dd9966',
    midShade: '#aa7744',
    deep: '#885533',
  },
  ball: {
    red: '#cc2222',
    redDark: '#991111',
    redLight: '#ee5544',
    seam: '#ffeecc',
  },
  bat: {
    willow: '#ffeebb',
    willowShade: '#ddaa66',
    willowEdge: '#885522',
    grip: '#333344',
  },
  helmet: {
    navy: '#223377',
    navyShade: '#112255',
    grille: '#778899',
  },
  team: {
    red: '#cc3344',
    redShade: '#992233',
    blue: '#3366bb',
    blueShade: '#224488',
    gold: '#ddaa33',
    goldShade: '#aa7722',
    green: '#227755',
    greenShade: '#115544',
  },
  stand: {
    dark: '#445566',
    mid: '#556677',
    light: '#667788',
    roof: '#334455',
    sightscreen: '#eeeedd',
  },
  crowd: ['#ee8855', '#7799dd', '#ddcc66', '#cc6699', '#eeeeee', '#55bb99', '#dd5544', '#9977cc'],
  ui: {
    panel: '#112233',
    panelHi: '#224466',
    panelLow: '#001122',
    border: '#334466',
    ink: '#ffddaa',
    inkDim: '#bb9966',
    accent: '#ffcc44',
    good: '#66dd77',
    warn: '#ff6655',
    cool: '#66ccff',
    white: '#ffffff',
  },
};

/** Flattened `group.name -> hex` map, exported alongside the art for tooling. */
export function flattenPalette() {
  /** @type {Record<string, string>} */
  const flat = {};
  for (const [group, entries] of Object.entries(PALETTE)) {
    if (Array.isArray(entries)) {
      entries.forEach((hex, index) => {
        flat[`${group}.${index}`] = hex;
      });
    } else {
      for (const [name, hex] of Object.entries(entries)) flat[`${group}.${name}`] = hex;
    }
  }
  return flat;
}

/**
 * Uniform kits. Sprites are drawn once in white-kit tones and re-emitted per team
 * by swapping these values, which keeps pixel work reusable (master plan §67).
 */
export const KITS = {
  batting: {
    shirt: PALETTE.kit.white,
    shirtShade: PALETTE.kit.whiteShade,
    trouser: PALETTE.kit.trouser,
    trouserShade: PALETTE.kit.trouserShade,
    skin: PALETTE.skin.mid,
    skinShade: PALETTE.skin.midShade,
    boot: PALETTE.kit.boot,
    bootShade: PALETTE.kit.bootShade,
    pad: PALETTE.kit.pad,
    padShade: PALETTE.kit.padShade,
    glove: PALETTE.kit.glove,
    gloveShade: PALETTE.kit.gloveShade,
    helmet: PALETTE.helmet.navy,
    helmetShade: PALETTE.helmet.navyShade,
    grille: PALETTE.helmet.grille,
    accent: PALETTE.team.blue,
    outline: PALETTE.ink.outline,
  },
  fielding: {
    shirt: PALETTE.kit.white,
    shirtShade: PALETTE.kit.whiteShade,
    trouser: PALETTE.kit.trouser,
    trouserShade: PALETTE.kit.trouserShade,
    // Deeper than the batter's tone on purpose: bare arms have to separate from a
    // white shirt without an outline between them.
    skin: PALETTE.skin.mid,
    skinShade: PALETTE.skin.midShade,
    boot: PALETTE.kit.boot,
    bootShade: PALETTE.kit.bootShade,
    pad: null,
    padShade: null,
    glove: null,
    gloveShade: null,
    helmet: null,
    helmetShade: null,
    grille: null,
    accent: PALETTE.team.red,
    outline: PALETTE.ink.outline,
  },
  umpire: {
    shirt: '#223344',
    shirtShade: '#112233',
    trouser: '#334455',
    trouserShade: '#223344',
    skin: PALETTE.skin.light,
    skinShade: PALETTE.skin.lightShade,
    boot: '#221122',
    bootShade: '#110011',
    pad: null,
    padShade: null,
    glove: null,
    gloveShade: null,
    helmet: null,
    helmetShade: null,
    grille: null,
    accent: '#ffffff',
    outline: PALETTE.ink.outline,
  },
};

/** Team colourways applied to the fielding kit at export time. */
export const TEAMS = [
  { id: 'navy', accent: PALETTE.team.blue, accentShade: PALETTE.team.blueShade },
  { id: 'crimson', accent: PALETTE.team.red, accentShade: PALETTE.team.redShade },
  { id: 'gold', accent: PALETTE.team.gold, accentShade: PALETTE.team.goldShade },
  { id: 'forest', accent: PALETTE.team.green, accentShade: PALETTE.team.greenShade },
];
