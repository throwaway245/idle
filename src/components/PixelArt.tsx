import { atlasSize, frameOf } from "../game/art";

/** A sprite from the shared atlas, always at its native 1:1 pixel size. */
export function PixelSprite({ name, className = "" }: { name: string; className?: string }) {
  const [x, y, w, h] = frameOf(name);
  return (
    <span
      className={`pixel-sprite ${className}`}
      aria-hidden="true"
      style={{ width: w, height: h, backgroundPosition: `-${x}px -${y}px`, backgroundSize: `${atlasSize[0]}px ${atlasSize[1]}px` }}
    />
  );
}
