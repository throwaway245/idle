import atlasUrl from "../assets/art/sprites.png?inline";
import rects from "../assets/art/sprites.json";
import forest from "../assets/art/forest.png?inline";
import cave from "../assets/art/cave.png?inline";
import astral from "../assets/art/astral.png?inline";
import canyon from "../assets/art/canyon.png?inline";
import ruins from "../assets/art/ruins.png?inline";
import space from "../assets/art/space.png?inline";

export const landscapes = { forest, cave, astral, canyon, ruins, space };
const frames = rects as Record<string, number[]>;
export const frameOf = (name: string) => frames[name] ?? frames.icon_spark;
export const atlasSize = [128, Math.max(...Object.values(frames).map(([, y, , h]) => y + h))];
export { atlasUrl };

const atlas = new Image();
atlas.src = atlasUrl;
const silhouettes = new Map<string, HTMLCanvasElement>();

export function blit(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  size = 1,
  outline?: string,
) {
  if (!atlas.complete || !atlas.naturalWidth) return;
  const [sx, sy, w, h] = frameOf(name);
  const left = Math.round(x - (w * size) / 2);
  const top = Math.round(y - h * size);
  const width = Math.round(w * size);
  const height = Math.round(h * size);
  if (outline) {
    const key = `${name}-${outline}`;
    let mask = silhouettes.get(key);
    if (!mask) {
      mask = document.createElement("canvas");
      mask.width = w;
      mask.height = h;
      const maskContext = mask.getContext("2d")!;
      maskContext.drawImage(atlas, sx, sy, w, h, 0, 0, w, h);
      maskContext.globalCompositeOperation = "source-in";
      maskContext.fillStyle = outline;
      maskContext.fillRect(0, 0, w, h);
      silhouettes.set(key, mask);
    }
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      ctx.drawImage(mask, left + dx, top + dy, width, height);
    }
  }
  ctx.drawImage(atlas, sx, sy, w, h, left, top, width, height);
}