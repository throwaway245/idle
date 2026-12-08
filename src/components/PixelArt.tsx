import type { CSSProperties } from "react";
import { atlasSize, atlasUrl, frameOf } from "../game/art";

export function PixelSprite({
  name,
  scale = 1,
  className = "",
  style,
}: {
  name: string;
  scale?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const [x, y, w, h] = frameOf(name);
  return (
    <span
      aria-hidden="true"
      className={`pixel-sprite ${className}`}
      style={{
        width: w * scale,
        height: h * scale,
        backgroundImage: `url(${atlasUrl})`,
        backgroundPosition: `${-x * scale}px ${-y * scale}px`,
        backgroundSize: `${atlasSize[0] * scale}px ${atlasSize[1] * scale}px`,
        ...style,
      }}
    />
  );
}