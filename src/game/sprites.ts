// Original hand-authored pixel art. Each sprite is a grid of palette letters ('.' = transparent).
// Rendered once to an offscreen canvas (1px per cell) and drawn scaled with image smoothing disabled.

type Pal = Record<string, string>;
interface SpriteSrc {
  rows: string[];
  pal: Pal;
}

const BASE: Pal = {
  O: "#1a1220",
  S: "#f1c9a5",
  A: "#6d7b8f",
  B: "#c8a24a",
  C: "#3b4a7a",
  H: "#8b1e2d",
  W: "#e8ecf2",
  D: "#8b5a2b",
  E: "#7cf5ff",
  M: "#8b5a2b",
  L: "#4a3b2a",
  P: "#ff5a5a",
  G: "#5a9e3a",
  F: "#8a8f99",
  K: "#e8e4d0",
  R: "#3a5a3a",
  T: "#c2a14a",
  Q: "#9ff0c8",
  I: "#000000",
};

export const SPRITES: Record<string, SpriteSrc> = {
  // ---------------- UNITS (facing right) ----------------
  warrior: {
    pal: { A: "#6d7b8f", B: "#c8a24a", C: "#8b2a2a", H: "#b8232e", W: "#e8ecf2" },
    rows: [
      "...W................",
      "...W................",
      "..OWO....OOOO.......",
      "..OWO...OHHHHO......",
      "..OWO..OHHHHHHO.....",
      "..OWO..OAAAAAAO.....",
      "..ODO..OASSSSAO.....",
      "..ODO..OASOSOAO.....",
      "...OO..OASSSSAO.....",
      "....OOOOAAAAAAOOO...",
      "...OBAAAAAAAAAABBO..",
      "...OSOAAAAAAAAOBBBO.",
      "...OSO.AAAAAA.OBWBO.",
      "....O..ACCCCA.OBBBO.",
      ".......ACCCCA.OBBBO.",
      ".......OCCCCO..OBO..",
      ".......OCOOCO...O...",
      ".......OLO.OLO......",
      ".......OLO.OLO......",
      "......OOOO.OOOO.....",
    ],
  },
  archer: {
    pal: { H: "#2f6b3a", C: "#5a8a46", L: "#5a3e2b", D: "#8b5a2b", W: "#e8ecf2", A: "#8a94a8" },
    rows: [
      ".......OOOOO.......",
      "......OHHHHHO......",
      ".....OHHHHHHHO.....",
      ".....OHHSSSSHO..O..",
      ".....OHSSOSOHO..OD.",
      ".....OHHSSSSHO..OD.",
      "......OOCCCOO..O.D.",
      ".....OCCCCCCCO.O.D.",
      "....OCCCCCCCCCOO.D.",
      "....OSOCCCCCCOSOWD.",
      "....OO.OCCCCCO.OW..",
      ".......OCCCCCO..W..",
      ".......OCCCCCO.OW..",
      ".......OLLOLLO.O.D.",
      ".......OLO.OLO.O.D.",
      ".......OLO.OLO..OD.",
      "......OOOO.OOOO.O..",
    ],
  },
  spearman: {
    pal: { H: "#b8860b", A: "#6d7b8f", C: "#7a2d2d", W: "#e8ecf2", D: "#8b5a2b" },
    rows: [
      "...............W...",
      "..............WWW..",
      ".......OOO.....W...",
      "......OHHHO....D...",
      ".....OHHHHHO...D...",
      ".....OAAAAAO...D...",
      ".....OASSSAO...D...",
      ".....OASOSAO...D...",
      "......OSSSO....D...",
      ".....OOAAAOO...D...",
      "....OAAAAAAAO..D...",
      "...OSOAAAAAOSOOD...",
      "...OO.AAAAA.OSOD...",
      "......ACCCA..O.D...",
      "......OCCCO....D...",
      "......OCOCO....D...",
      "......OLOLO....D...",
      "......OLOLO....D...",
      ".....OOO.OOO...D...",
    ],
  },
  mage: {
    pal: { H: "#5b3fa0", C: "#3a2a6a", E: "#7cf5ff", D: "#8b5a2b", A: "#5b3fa0" },
    rows: [
      "........O..........",
      ".......OHO.........",
      ".......OHO.....E...",
      "......OHHHO...EEE..",
      "......OHHHO....E...",
      ".....OHHHHHO...D...",
      "....OHHHHHHHO..D...",
      "..OOHHHHHHHHHOOD...",
      "..OHHHHHHHHHHHOD...",
      "...OOOSSSSSOOO.D...",
      ".....OSOSOSO...D...",
      ".....OSSSSSO...D...",
      "....OOCCCCCOO..D...",
      "...OCCCCCCCCCO.D...",
      "...OSOCCCCCCOSOD...",
      "...OO.CCCCCCC.O.D..",
      "......CCCCCCC..D...",
      ".....OCCCCCCCO.D...",
      ".....OCCCCCCCO.D...",
      ".....OOOOOOOOO.D...",
    ],
  },
  cavalry: {
    pal: { M: "#8b5a2b", A: "#6d7b8f", H: "#b8232e", C: "#2c3e50", W: "#e8ecf2", D: "#8b5a2b", E: "#1a1220", B: "#c8a24a" },
    rows: [
      "............OOO..........",
      "...........OHHHO.........",
      "...........OAAAO.........",
      "...........OASSO.....W...",
      "...........OASOO....W....",
      "............OSO....W.....",
      "...........OAAAOO.W......",
      "..........OAAAAAOW.......",
      "..........OSAAAAD........",
      "..........OOAAAO.........",
      "..........OCCCCO..OOOO...",
      ".....OOOOOOCBBCOOOMMMMO..",
      "....OMMMMMMMMMMMMMMMEMO..",
      "...OMMMMMMMMMMMMMMMMMOO..",
      "..OMMMMMMMMMMMMMMMMMMO...",
      "..OMMMMMMMMMMMMMMMMOMMO..",
      "..OMOMMMMMMMMMMMMMO.OMO..",
      "..OO.OMMOMMMMMOMMO..OMO..",
      ".....OMO.OMO.OMO....OO...",
      ".....OMO.OMO.OMO.........",
      ".....OOO.OOO.OOO.........",
    ],
  },
  duelist: {
    pal: { H: "#2b2b40", P: "#ff5a5a", C: "#5a2d82", W: "#e8ecf2", L: "#3b2a1a", A: "#5a2d82" },
    rows: [
      "..........PP..........",
      "........PPP...........",
      ".....OOOHOOO..........",
      "...OOHHHHHHHOO........",
      "...OHHHHHHHHHHO.......",
      "...OOOOSSSSOOO........",
      "......OSOSOO..........",
      "......OSSSSO..........",
      ".....OOCCCOO..........",
      "....OCCCCCCCO.........",
      "...OSOCCCCCCOSOWWWWWWW",
      "...OO.OCCCCCO.O.......",
      "......OCCCCCO.........",
      "......OCLOLCO.........",
      "......OLO.OLO.........",
      "......OLO.OLO.........",
      ".....OOOO.OOOO........",
    ],
  },
  jester: {
    pal: { H: "#c0392b", A: "#7c3aed", B: "#ffd93d", E: "#ffd93d", L: "#2b2b40" },
    rows: [
      "..E.........E......",
      ".OHO.......OHO.....",
      ".OHHO.....OHHO.....",
      "..OHHO...OHHO......",
      "...OHHHOHHHO.......",
      "....OHHHHHO........",
      "....OSSSSSO........",
      "....OSOSOSO........",
      ".....OSSSO.........",
      "....OOABAOO........",
      "...OSOBABOSO.......",
      "...OO.ABABO.O..E...",
      "......BABA.....O...",
      "......OABAO........",
      "......OLOLO........",
      "......OLO.OLO......",
      ".....OOO...OOO.....",
    ],
  },

  // ---------------- ENEMIES (facing right, flipped at draw time) ----------------
  goblin: {
    pal: { G: "#5a9e3a", E: "#ff3b3b", C: "#6b4a2b", D: "#8b5a2b" },
    rows: [
      "..O.......O.....",
      ".OGO....OGGO....",
      ".OGGOOOOGGO.....",
      "..OGGGGGGO......",
      "..OGEGGEGO......",
      "..OGGGGGGO..D...",
      "...OGOOOGO..D...",
      "....OGGGO..ODO..",
      "...OCCCCCO.OD...",
      "..OGOCCCCOGD....",
      "..OO.OCCCOOO....",
      ".....OCCCO......",
      ".....OGOGO......",
      ".....OGOGO......",
      "....OOO.OOO.....",
    ],
  },
  wolf: {
    pal: { F: "#8a8f99", G: "#5a5f69", E: "#ffcc33", W: "#ffffff" },
    rows: [
      "...............OO...",
      ".O............OFFO..",
      "OFO....OOOOOOOFFFFO.",
      "OFFOOOOFFFFFFFFFFFFO",
      ".OFFFFFFFFFFFFFFEFFO",
      "..OFGGGFFFFFFFFFFFFO",
      "..OFFFFFFFFFFFFOOWWO",
      "...OFFFFFFFFFFFO.OO.",
      "...OFOFFOOOFFOFO....",
      "...OFO.OFO.OFOFO....",
      "...OFO.OFO.OFO.OFO..",
      "...OO..OO..OO...OO..",
    ],
  },
  orc: {
    pal: { G: "#4a7a3a", H: "#4a4a55", A: "#5a4634", C: "#6b2d2d", E: "#ff3b3b", W: "#f0e6d0", B: "#8a8f99", S: "#4a7a3a" },
    rows: [
      "........OOOOO.......",
      ".......OHHHHHO......",
      "......OHHHHHHHO.....",
      "......OSSSSSSSO.....",
      "......OSESSSESO.....",
      "......OSSSSSSSO.....",
      "......OSSWSWSSO.....",
      ".......OOSSSOO......",
      ".....OOAAAAAAAOO....",
      "....OABAAAAAAABAO...",
      "...OSAOAAAAAAAOASO..",
      "...OSSOAAAAAAAOSSO..",
      "...OSO.AAAAAAA.OSO..",
      "...OO..OCCCCCO..OO..",
      ".......OCCCCCO......",
      ".......OCOOOCO......",
      "......OSSO.OSSO.....",
      "......OSSO.OSSO.....",
      "......OSSO.OSSO.....",
      ".....OOOOO.OOOOO....",
    ],
  },
  shaman: {
    pal: { R: "#3a5a3a", T: "#c2a14a", G: "#5a9e3a", E: "#7cf5ff", D: "#8b5a2b" },
    rows: [
      "......OOO....E..",
      ".....OTTTO...E..",
      "....OTTTTTO.EEE.",
      "...OTTTTTTTO.D..",
      "...OTGGGGGTO.D..",
      "...OTGEGEGTO.D..",
      "....OGGGGGO..D..",
      "....ORRRRRO..D..",
      "...ORRRRRRRO.D..",
      "..OGORRRRRROGD..",
      "..OO.RRRRRRR.D..",
      ".....RRRRRRR.D..",
      "....ORRTRTRRO.D.",
      "....ORRRRRRRO.D.",
      "....ORRRRRRRO...",
      "....OOOOOOOOO...",
    ],
  },
  bat: {
    pal: { P: "#5b3a7a", E: "#ff3b3b", W: "#ffffff" },
    rows: [
      "OO..............OO..",
      "OPPO....OO....OPPO..",
      "OPPPPO.OPPO.OPPPPO..",
      ".OPPPPPPPPPPPPPPO...",
      "..OPPPPPEPPEPPPO....",
      "...OPPPPPPPPPPO.....",
      "....OPPPWPWPPO......",
      ".....OPPPPPPO.......",
      "......OOPPOO........",
      "........OO..........",
    ],
  },
  slime: {
    pal: { P: "#3fb58a", Q: "#9ff0c8", E: "#1a1220" },
    rows: [
      "......OOOOOO......",
      "....OOPPPPPPOO....",
      "...OPPPPPPPPPPO...",
      "..OPPPQPPPPQPPPO..",
      "..OPPPEPPPPEPPPO..",
      ".OPPPPPPPPPPPPPPO.",
      ".OPPPPPPPPPPPPPPO.",
      ".OPPPPPPPPPPPPPPO.",
      ".OPPPQPPPPPPPQPPO.",
      "..OPPPPPPPPPPPPO..",
      "...OOPPPPPPPPOO...",
      ".....OOOOOOOO.....",
    ],
  },
  lizard: {
    pal: { A: "#4e8a5a", B: "#b8d49a", E: "#ffd93d", W: "#ffffff", D: "#8b5a2b" },
    rows: [
      ".......OOOO.........",
      "......OAAAAOO.......",
      ".....OAAEAAAAOO.....",
      ".....OAAAAAAAAAO....",
      "......OAAWAWAAO.....",
      ".......OOAAOO.......",
      ".....OOBBBBBOO..D...",
      "....OBBBBBBBBBO.D...",
      "...OAOBBBBBBBOAOD...",
      "...OO.BBBBBBB.ODO...",
      "......OBBBBBO..D....",
      ".OO..OAAOOOAAO.D....",
      "OAAOOAAO...OAAO.....",
      ".OAAAAO....OAAO.....",
      "..OOOOO....OOOO.....",
    ],
  },
  eye: {
    pal: { P: "#8a3a8a", W: "#f5f5f5", E: "#3bd1ff", I: "#000000" },
    rows: [
      ".....OOOOOO.....",
      "...OOPPPPPPOO...",
      "..OPPPWWWWPPPO..",
      ".OPPPWWEEWWPPPO.",
      ".OPPWWEEEEWWPPO.",
      ".OPPWWEEIEWWPPO.",
      ".OPPWWEEEEWWPPO.",
      ".OPPPWWEEWWPPPO.",
      "..OPPPWWWWPPPO..",
      "...OOPPPPPPOO...",
      "....OPOPOPOPO...",
      "...OP.OP.OP.PO..",
      "...O..O..O...O..",
    ],
  },
  skeleton: {
    pal: { K: "#e8e4d0", E: "#7cf5ff", W: "#c9ced8", D: "#5a3e2b", A: "#e8e4d0", B: "#7a7a88" },
    rows: [
      ".....OOOOO......",
      "....OKKKKKO.....",
      "...OKKKKKKKO....",
      "...OKEKKKEKO....",
      "...OKKKKKKKO....",
      "....OKOKOKO...W.",
      ".....OKKKO....W.",
      "....OOKOKOO...W.",
      "...OKOKKKOKO..W.",
      "..OKOOKKKOOKO.W.",
      "..OKO.OKOKOKOOD.",
      "..OO..OKKKO..O..",
      "......OKOKO.....",
      ".....OKO.OKO....",
      ".....OKO.OKO....",
      "....OOOO.OOOO...",
    ],
  },

  // ---------------- SLOT SYMBOLS ----------------
  sym_shield: {
    pal: { A: "#3f7de8", B: "#f3cf5a", W: "#ffffff" },
    rows: [
      ".OOOOOOOOOOOOOO.",
      "OBBBBBBBBBBBBBBO",
      "OBAAAAAAAAAAAABO",
      "OBAAAAAWWAAAAABO",
      "OBAAAAAWWAAAAABO",
      "OBAAWWWWWWWWAABO",
      "OBAAWWWWWWWWAABO",
      "OBAAAAAWWAAAAABO",
      ".OBAAAAWWAAAABO.",
      ".OBAAAAAAAAAABO.",
      "..OBAAAAAAAABO..",
      "...OBAAAAAABO...",
      "....OBAAAABO....",
      ".....OBAABO.....",
      "......OBBO......",
      ".......OO.......",
    ],
  },
  sym_bow: {
    pal: { D: "#9a6a3a", W: "#f0f0f0", B: "#f3cf5a", E: "#5ad46a" },
    rows: [
      "....OO..........",
      "...ODDO.........",
      "..ODOODO........",
      ".ODO..ODO.......",
      ".ODO...ODO......",
      "ODO.....OWO.....",
      "ODO......OW.EO..",
      "ODO...WWWWWWWWWO",
      "ODO......OW.EO..",
      "ODO.....OWO.....",
      ".ODO...ODO......",
      ".ODO..ODO.......",
      "..ODOODO........",
      "...ODDO.........",
      "....OO..........",
    ],
  },
  sym_spear: {
    pal: { W: "#e6e9f0", D: "#9a6a3a", B: "#f3cf5a" },
    rows: [
      "...........OOOOO",
      "...........OWWWO",
      "...........OWWWO",
      "..........OWWWWO",
      ".........OWWWWO.",
      "........OBWWWO..",
      ".......ODOOOO...",
      "......ODO.......",
      ".....ODO........",
      "....ODO.........",
      "...ODO..........",
      "..ODO...........",
      ".ODO............",
      "OOO.............",
    ],
  },
  sym_hat: {
    pal: { H: "#8b4fe0", B: "#f3cf5a", E: "#fff3b0" },
    rows: [
      ".......OO.......",
      "......OHHO......",
      "......OHHO......",
      ".....OHHHHO.....",
      ".....OHHHHO.....",
      "....OHHHHHHO....",
      "....OHHEHHHO....",
      "...OHHHHHHHHO...",
      "...OHHHHHHHHO...",
      "..OBBBBBBBBBBO..",
      "..OBBBBBBBBBBO..",
      "OOHHHHHHHHHHHHOO",
      "OHHHHHHHHHHHHHHO",
      ".OOOOOOOOOOOOOO.",
    ],
  },
  sym_horse: {
    pal: { M: "#d9893a", G: "#7a3e1a", E: "#1a1220", W: "#fff3b0" },
    rows: [
      "......OOO.......",
      ".....OMMMOO.....",
      "....OMMMMMMO....",
      "...OMMGMMMMMO...",
      "..OMMMGMMEMMMO..",
      "..OMMMMGMMMMMMO.",
      ".OMMMMMMGMMMOMO.",
      ".OMMMMMMMMMMOWO.",
      ".OMMOMMMMMMMOO..",
      ".OMO.OMMMMMO....",
      ".OO...OMMMMO....",
      ".......OMMMO....",
      ".......OMMMO....",
      "......OMMMMMO...",
      ".....OMMMMMMMO..",
      ".....OOOOOOOOO..",
    ],
  },
  sym_sword: {
    pal: { W: "#e6e9f0", B: "#f3cf5a", D: "#7a3e1a", P: "#ff5a5a" },
    rows: [
      ".......OO.......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "......OWWO......",
      "..OOOOOBBOOOOO..",
      "..OBBBBBBBBBBO..",
      "..OOOOODDOOOOO..",
      "......ODDO......",
      "......ODDO......",
      ".....OBPPBO.....",
      ".....OOOOOO.....",
    ],
  },
  sym_joker: {
    pal: { H: "#c23b8a", E: "#ffd93d", S: "#f7f2e8", R: "#ff3b3b" },
    rows: [
      ".O..........O...",
      "OEO........OEO..",
      "OHHO......OHHO..",
      ".OHHO....OHHO...",
      "..OHHOOOOHHO....",
      "...OHHHHHHO.....",
      "...OHHHHHHO.....",
      "..OSSSSSSSSO....",
      "..OSOSSSSOSO....",
      "..OSSSSSSSSO....",
      "..OSRSSSSRSO....",
      "..OSSRRRRSSO....",
      "...OSSSSSSO.....",
      "....OOOOOO......",
    ],
  },

  // ---------------- UI ICONS (12x12) ----------------
  ic_coin: { pal: { B: "#f3cf5a", D: "#b8860b", W: "#fff3b0" }, rows: ["...OOOOOO...", "..OBBBBBBO..", ".OBWBBBBBBO.", "OBWBBDDBBBBO", "OBBBBDBBBBBO", "OBBBBDDDBBBO", "OBBBBBBDBBBO", "OBBBBBBDBBBO", "OBBBBDDDBBDO", ".OBBBBBBBDO.", "..ODDDDDDO..", "...OOOOOO..."] },
  ic_heart: { pal: { P: "#ff4d5a", W: "#ffb3b8" }, rows: ["............", ".OOO....OOO.", "OPPPO..OPPPO", "OPWPPOOPPPPO", "OPPPPPPPPPPO", "OPPPPPPPPPPO", ".OPPPPPPPPO.", "..OPPPPPPO..", "...OPPPPO...", "....OPPO....", ".....OO.....", "............"] },
  ic_gem: { pal: { P: "#b06cf5", W: "#e9d5ff", D: "#6d28d9" }, rows: ["............", "...OOOOOO...", "..OWWPPPPO..", ".OWPPPPPPDO.", "OPPPPPPPPPDO", "OOOOOOOOOOOO", ".OPPPPPPPPO.", "..OPPPPPDO..", "...OPPPDO...", "....OPDO....", ".....OO.....", "............"] },
  ic_skull: { pal: { K: "#f0ece0", E: "#1a1220" }, rows: ["...OOOOOO...", "..OKKKKKKO..", ".OKKKKKKKKO.", "OKKEEKKEEKKO", "OKKEEKKEEKKO", "OKKKKKKKKKKO", ".OKKKOOKKKO.", "..OKKKKKKO..", "..OKOKOKKO..", "...OKKKKO...", "....OOOO....", "............"] },
  ic_bag: { pal: { D: "#9a6a3a", B: "#f3cf5a", L: "#5a3e2b" }, rows: ["....OOOO....", "...ODDDDO...", "...OLLLLO...", "..ODDDDDDO..", ".ODDDDDDDDO.", "ODDDDBBDDDDO", "ODDDBBBBDDDO", "ODDDDBBDDDDO", "ODDDDDDDDDDO", ".ODDDDDDDDO.", "..OOOOOOOO..", "............"] },
  ic_star: { pal: { B: "#f3cf5a", W: "#fff3b0" }, rows: [".....OO.....", ".....OBO....", "....OBWBO...", "OOOOOBBBOOOO", "OBBBBBBBBBBO", ".OBBBBBBBBO.", "..OBBBBBBO..", "..OBBBBBBO..", ".OBBBOOBBBO.", ".OBBO..OBBO.", "OBBO....OBBO", "OOO......OOO"] },
  ic_clock: { pal: { W: "#f0ece0", B: "#f3cf5a", E: "#1a1220" }, rows: ["...OOOOOO...", "..OBBBBBBO..", ".OBWWWWWWBO.", "OBWWWEWWWWBO", "OBWWWEWWWWBO", "OBWWWEEEWWBO", "OBWWWWWWWWBO", "OBWWWWWWWWBO", ".OBWWWWWWBO.", "..OBBBBBBO..", "...OOOOOO...", "............"] },
  ic_lever: { pal: { W: "#c9ced8", P: "#ff4d5a", D: "#5a3e2b" }, rows: ["........OO..", ".......OPPO.", ".......OPPO.", "........OO..", ".......OWO..", "......OWO...", ".....OWO....", "....OWO.....", "...OWO......", "..ODDDDO....", "..ODDDDO....", "..OOOOOO...."] },
  ic_flag: { pal: { P: "#ff4d5a", D: "#9a6a3a", B: "#f3cf5a" }, rows: ["OO..........", "ODO.........", "ODPPPPPPPO..", "ODPPBBPPPPO.", "ODPPBBPPPPPO", "ODPPPPPPPPO.", "ODPPPPPPPO..", "ODPPPPPPO...", "ODO.........", "ODO.........", "ODO.........", "OOO........."] },
  ic_ban: { pal: { P: "#ff4d5a", W: "#ffd1d4" }, rows: ["...OOOOOO...", "..OPPPPPPO..", ".OPPWWWPPPO.", "OPPPWWWWPPPO", "OPPPPWWWWPPO", "OPPPPPWWWPPO", "OPPPPPPWWWPO", "OPPPPPPPWWPO", ".OPPPPPPPPO.", "..OPPPPPPO..", "...OOOOOO...", "............"] },
  ic_clover: { pal: { G: "#4ec46a", Q: "#9ff0c8", D: "#2f6b3a" }, rows: ["..OOO..OOO..", ".OGQGOOGQGO.", ".OGGGGGGGGO.", "..OGGGGGGO..", "OOOGGGGGGOOO", "OGGGGGGGGGGO", "OGGGGGGGGGGO", ".OGGGOOGGGO.", "..OOODDOOO..", ".....ODO....", ".....ODO....", "......O....."] },
  ic_vial: { pal: { P: "#b06cf5", W: "#e9d5ff", D: "#9a6a3a" }, rows: ["....ODDO....", "....OOOO....", "....OWWO....", "....OWWO....", "...OWWWWO...", "..OWWPPWWO..", ".OWPPPPPPWO.", ".OPPPPPPPPO.", ".OPPPPPPPPO.", ".OPPPPPPPPO.", "..OPPPPPPO..", "...OOOOOO..."] },
  ic_gear: { pal: { W: "#c9ced8", D: "#6d7b8f" }, rows: ["....OO.OO...", "..OOOWOWOOO.", "..OWWWWWWWO.", "OOWWWOOOWWOO", "OWWWODDOWWWO", ".OWWODDOWWO.", ".OWWODDOWWO.", "OWWWODDOWWWO", "OOWWWOOOWWOO", "..OWWWWWWWO.", "..OOOWOWOOO.", "....OO.OO..."] },
  ic_anvil: { pal: { D: "#4a5568", W: "#8a94a8" }, rows: ["............", "OOOOOOOOOOO.", "ODWWWWWWWWDO", "ODDDDDDDDDDO", ".OOODDDDOOO.", "....ODDO....", "....ODDO....", "...ODDDDO...", "..ODDDDDDO..", ".ODDDDDDDDO.", ".OOOOOOOOOO.", "............"] },
  ic_dice: { pal: { W: "#f0ece0", E: "#1a1220" }, rows: ["OOOOOOOOOOOO", "OWWWWWWWWWWO", "OWEEWWWWEEWO", "OWEEWWWWEEWO", "OWWWWWWWWWWO", "OWWWWEEWWWWO", "OWWWWEEWWWWO", "OWWWWWWWWWWO", "OWEEWWWWEEWO", "OWEEWWWWEEWO", "OWWWWWWWWWWO", "OOOOOOOOOOOO"] },
  ic_arrow: { pal: { B: "#f3cf5a", W: "#fff3b0" }, rows: ["....OOOO....", "....OBBO....", "....OBBO....", "....OBBO....", "....OBBO....", "OOOOOBBOOOOO", "OBBBBBBBBBBO", ".OBBBBBBBBO.", "..OBBBBBBO..", "...OBBBBO...", "....OBBO....", ".....OO....."] },
  ic_pot: { pal: { D: "#5a3e2b", W: "#c9ced8", P: "#f0a24a" }, rows: ["............", "...OOOOOO...", "..OPPPPPPO..", "OOOPPPPPPOOO", "ODDDDDDDDDDO", ".ODDDDDDDDO.", ".ODDDDDDDDO.", ".ODDDDDDDDO.", ".ODDDDDDDDO.", "..ODDDDDDO..", "...OOOOOO...", "............"] },
  ic_boot: { pal: { D: "#9a6a3a", L: "#5a3e2b", W: "#f3cf5a" }, rows: ["...OOOO.....", "...ODDO.....", "...ODDO.....", "...ODDO.....", "...OWWO.....", "...ODDO.....", "...ODDOOO...", "...ODDDDDO..", "..ODDDDDDDO.", ".OLLLLLLLLLO", ".OOOOOOOOOOO", "............"] },
  ic_herb: { pal: { G: "#4ec46a", Q: "#9ff0c8", D: "#2f6b3a" }, rows: ["......OO....", ".....OGGO...", "....OGQGGO..", "...OGGGGGO..", "..OGQGGGO...", "..OGGGGO....", "OOOGGGO.....", "OGGGGO......", ".OGGOD......", "..OODDO.....", "....ODO.....", ".....O......"] },
  ic_flame: { pal: { P: "#ff6a00", B: "#ffd93d", W: "#fff3b0" }, rows: [".....O......", "....OPO.....", "....OPO..O..", "...OPPPOOPO.", "...OPPPPPPO.", "..OPPBBPPPO.", "..OPBBBBPPO.", ".OPPBWWBBPO.", ".OPPBWWBBPO.", ".OPPBBBBPPO.", "..OPPPPPPO..", "...OOOOOO..."] },
  ic_thorn: { pal: { G: "#2f6b3a", D: "#5a3e2b", W: "#c9ced8" }, rows: ["O....O....O.", "OW..OWO..OW.", ".OO.ODO.OO..", "..OGGGGGO...", ".OGGGGGGGO..", "OGGGGGGGGGO.", "OGGGGGGGGGO.", ".OGGGGGGGO..", "..OGGGGGO...", "..OO.ODO.OO.", ".OW..OWO..WO", ".O....O....O"] },
  ic_lens: { pal: { W: "#c9ced8", E: "#7cf5ff", D: "#5a3e2b" }, rows: ["...OOOOO....", "..OWWWWWO...", ".OWEEEEEWO..", "OWEEWEEEEWO.", "OWEEEEEEEWO.", "OWEEEEEEEWO.", ".OWEEEEEWO..", "..OWWWWWO...", "...OOOOODO..", "........ODO.", ".........ODO", "..........O."] },
  ic_drum: { pal: { D: "#9a6a3a", W: "#f0ece0", P: "#ff4d5a" }, rows: ["............", "..OOOOOOOO..", ".OWWWWWWWWO.", "OPPPPPPPPPPO", "ODDPDDDDPDDO", "ODDDPDDPDDDO", "ODDDDPPDDDDO", "ODDDPDDPDDDO", "ODDPDDDDPDDO", "OPPPPPPPPPPO", ".OOOOOOOOOO.", "............"] },
  ic_snow: { pal: { W: "#e0f7ff", E: "#7cf5ff" }, rows: [".....OO.....", "..O..OWO..O.", ".OWO.OWO.OWO", "..OWOOWOOWO.", "...OWWEWWO..", "OOOOWEEEWOOO", "OWWWWEEEWWWO", "...OWWEWWO..", "..OWOOWOOWO.", ".OWO.OWO.OWO", "..O..OWO..O.", ".....OO....."] },
  ic_charm: { pal: { B: "#f3cf5a", E: "#7cf5ff", W: "#fff3b0" }, rows: ["....OOOO....", "...OB..BO...", "...OB..BO...", "..OOBBBBOO..", ".OBBBEEBBBO.", "OBBBEEEEBBBO", "OBBBEWEEBBBO", "OBBBEEEEBBBO", ".OBBBEEBBBO.", "..OBBBBBBO..", "...OOOOOO...", "............"] },
  ic_echo: { pal: { E: "#7cf5ff", W: "#e0f7ff" }, rows: ["............", "OO.......OO.", "OEO.....OEO.", "OEEO...OEEO.", "OEWEO.OEWEO.", "OEEEEOEEEEO.", "OEWEO.OEWEO.", "OEEO...OEEO.", "OEO.....OEO.", "OO.......OO.", "............", "............"] },
  ic_magnet: { pal: { P: "#ff4d5a", W: "#c9ced8" }, rows: ["............", ".OOO....OOO.", "OWWWO..OWWWO", "OWWWO..OWWWO", "OPPPO..OPPPO", "OPPPO..OPPPO", "OPPPOOOOPPPO", "OPPPPPPPPPPO", ".OPPPPPPPPO.", "..OPPPPPPO..", "...OOOOOO...", "............"] },
  ic_sword: { pal: { W: "#e6e9f0", B: "#f3cf5a", D: "#7a3e1a" }, rows: [".........OO.", "........OWWO", ".......OWWO.", "......OWWO..", ".....OWWO...", "..O.OWWO....", "..OBOWO.....", "...OBO......", "..OBOBO.....", ".ODO.OBO....", "ODO...O.....", "OO.........."] },
  ic_shield: { pal: { A: "#3f7de8", B: "#f3cf5a", W: "#ffffff" }, rows: [".OOOOOOOOOO.", "OBBBBBBBBBBO", "OBAAAWWAAABO", "OBAAAWWAAABO", "OBAWWWWWWABO", "OBAAAWWAAABO", ".OBAAWWAAABO", ".OBAAAAAABO.", "..OBAAAABO..", "...OBAABO...", "....OBBO....", ".....OO....."] },
  ic_joker: { pal: { H: "#c23b8a", E: "#ffd93d", S: "#f7f2e8" }, rows: ["O........O..", "OEO.....OEO.", "OHHO...OHHO.", ".OHHOOOHHO..", "..OHHHHHO...", "..OHHHHHO...", ".OSSSSSSSO..", ".OSOSSSOSO..", ".OSSSSSSSO..", ".OSSOOOSSO..", "..OSSSSSO...", "...OOOOO...."] },
};

export const SYMBOL_SPRITE: Record<string, string> = {
  shield: "sym_shield",
  bow: "sym_bow",
  spear: "sym_spear",
  hat: "sym_hat",
  horse: "sym_horse",
  sword: "sym_sword",
  joker: "sym_joker",
};

const cache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

export function spriteSize(key: string): { w: number; h: number } {
  const s = SPRITES[key];
  if (!s) return { w: 16, h: 16 };
  return { w: Math.max(...s.rows.map((r) => r.length)), h: s.rows.length };
}

function render(key: string, pal: Pal | undefined, flip: boolean, tint?: string): HTMLCanvasElement {
  const src = SPRITES[key] ?? SPRITES.ic_star;
  const { w, h } = spriteSize(key);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const palette: Pal = { ...BASE, ...src.pal, ...(pal ?? {}) };
  for (let y = 0; y < h; y++) {
    const row = src.rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const col = tint ?? palette[ch] ?? "#ff00ff";
      ctx.fillStyle = col;
      ctx.fillRect(flip ? w - 1 - x : x, y, 1, 1);
    }
  }
  return c;
}

export function getSprite(key: string, pal?: Pal, flip = false, tint?: string): HTMLCanvasElement {
  const id = `${key}|${pal ? JSON.stringify(pal) : ""}|${flip ? 1 : 0}|${tint ?? ""}`;
  let c = cache.get(id);
  if (!c) {
    c = render(key, pal, flip, tint);
    cache.set(id, c);
  }
  return c;
}

export function spriteUrl(key: string, pal?: Pal, scale = 4, flip = false): string {
  const id = `${key}|${pal ? JSON.stringify(pal) : ""}|${scale}|${flip ? 1 : 0}`;
  let u = urlCache.get(id);
  if (!u) {
    const s = getSprite(key, pal, flip);
    const c = document.createElement("canvas");
    c.width = s.width * scale;
    c.height = s.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(s, 0, 0, c.width, c.height);
    u = c.toDataURL();
    urlCache.set(id, u);
  }
  return u;
}

/** Draw a sprite anchored at bottom-center (x, y) */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  key: string,
  x: number,
  y: number,
  scale: number,
  opts: { pal?: Pal; flip?: boolean; tint?: string; alpha?: number; outline?: string } = {}
) {
  const s = getSprite(key, opts.pal, !!opts.flip, opts.tint);
  const w = s.width * scale;
  const h = s.height * scale;
  const dx = Math.round(x - w / 2);
  const dy = Math.round(y - h);
  ctx.imageSmoothingEnabled = false;
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.outline) {
    const sil = getSprite(key, opts.pal, !!opts.flip, opts.outline);
    const o = Math.max(1, Math.round(scale * 0.7));
    ctx.drawImage(sil, dx - o, dy, w, h);
    ctx.drawImage(sil, dx + o, dy, w, h);
    ctx.drawImage(sil, dx, dy - o, w, h);
    ctx.drawImage(sil, dx, dy + o, w, h);
  }
  ctx.drawImage(s, dx, dy, w, h);
  if (opts.alpha !== undefined) ctx.globalAlpha = 1;
}
