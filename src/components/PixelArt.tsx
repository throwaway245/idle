import { useMemo } from "react";
import { getSprite, spriteSize } from "../game/sprites";

export function PixelSprite({
  name,
  scale = 2,
  className = "",
  style = {},
}: {
  name: string;
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const src = useMemo(() => getSprite(name).toDataURL(), [name]);
  const size = spriteSize(name);
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={className}
      style={{
        width: size.w * scale,
        height: size.h * scale,
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}
