import atlasUrl from "../assets/art/sprites.png?inline";
import rects from "../assets/art/sprites.json";
import temple from "../assets/art/arena_temple.png?inline";
import burrow from "../assets/art/arena_burrow.png?inline";
import hive from "../assets/art/arena_hive.png?inline";
import rotwood from "../assets/art/arena_rotwood.png?inline";
import titleArt from "../assets/art/title.png?inline";
import type { ArenaId } from "./data";

/** The whole game is drawn on this pixel grid; nothing is ever scaled within it. */
export const GAME_W = 480;
export const GAME_H = 270;

export const arenas: Record<ArenaId, string> = { temple, burrow, hive, rotwood };
export { titleArt };

const frames = rects as unknown as Record<string, number[]>;
export const atlasSize = frames._size;
export const frameOf = (name: string) => frames[name] ?? frames.icon_star;

// One shared atlas for every DOM sprite, referenced from CSS as var(--atlas).
document.documentElement.style.setProperty("--atlas", `url(${atlasUrl})`);

const atlas = new Image();
atlas.src = atlasUrl;
const whites = new Map<string, HTMLCanvasElement>();

/** Draw a sprite with its feet centred on (x, y). `white` draws the hit-flash silhouette. */
export function blit(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, white = false) {
  if (!atlas.complete || !atlas.naturalWidth) return;
  const [sx, sy, w, h] = frameOf(name);
  const left = Math.round(x - w / 2);
  const top = Math.round(y - h);
  if (!white) {
    ctx.drawImage(atlas, sx, sy, w, h, left, top, w, h);
    return;
  }
  let mask = whites.get(name);
  if (!mask) {
    mask = document.createElement("canvas");
    mask.width = w;
    mask.height = h;
    const m = mask.getContext("2d")!;
    m.drawImage(atlas, sx, sy, w, h, 0, 0, w, h);
    m.globalCompositeOperation = "source-in";
    m.fillStyle = "#ffffff";
    m.fillRect(0, 0, w, h);
    whites.set(name, mask);
  }
  ctx.drawImage(mask, left, top);
}
