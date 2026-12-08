import { useMemo, type ReactNode } from "react";
import { spriteUrl } from "@/game/sprites";
import { cn } from "@/utils/cn";

export function PixelIcon({ icon, size = 24, className, pal, flip }: { icon: string; size?: number; className?: string; pal?: Record<string, string>; flip?: boolean }) {
  const key = icon.startsWith("ic_") || icon.startsWith("sym_") || !["coin", "heart", "gem", "skull", "bag", "star", "clock", "lever", "flag", "ban", "clover", "vial", "gear", "anvil", "dice", "arrow", "pot", "boot", "herb", "flame", "thorn", "lens", "drum", "snow", "charm", "echo", "magnet", "sword", "shield", "joker"].includes(icon)
    ? icon
    : `ic_${icon}`;
  const url = useMemo(() => spriteUrl(key, pal, 4, flip), [key, pal, flip]);
  return <img src={url} alt="" draggable={false} className={cn("pixelated select-none", className)} style={{ width: size, height: size, objectFit: "contain" }} />;
}

export function Sprite({ sprite, pal, size = 48, className, flip }: { sprite: string; pal?: Record<string, string>; size?: number; className?: string; flip?: boolean }) {
  const url = useMemo(() => spriteUrl(sprite, pal, 4, flip), [sprite, pal, flip]);
  return <img src={url} alt="" draggable={false} className={cn("pixelated select-none", className)} style={{ height: size, width: "auto", maxWidth: size * 1.4, objectFit: "contain" }} />;
}

export function Stat({ label, value, color, delta }: { label: string; value: string | number; color?: string; delta?: number }) {
  return (
    <div className="flex items-baseline justify-between gap-2 leading-none">
      <span className="font-pixel text-[8px] text-[#9a8a7a]">{label}</span>
      <span className="font-body text-[15px] font-bold" style={{ color: color ?? "#fff3d6" }}>
        {value}
        {delta !== undefined && delta !== 0 && (
          <span className={cn("ml-1 text-[12px]", delta > 0 ? "text-[#4ec46a]" : "text-[#ff6b6b]")}>
            {delta > 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </span>
    </div>
  );
}

export function Tag({ children, color = "#8a6a3a", className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center px-1.5 py-0.5 font-pixel text-[7px] leading-none text-[#0b0810]", className)} style={{ background: color, boxShadow: "0 0 0 1px #0b0810" }}>
      {children}
    </span>
  );
}

export function Tooltip({ title, body, color, children, className }: { title: string; body: ReactNode; color?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("group relative", className)}>
      {children}
      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-56 -translate-x-1/2 group-hover:block">
        <div className="panel p-2 text-left">
          <div className="font-pixel text-[8px]" style={{ color: color ?? "#f3cf5a" }}>
            {title}
          </div>
          <div className="mt-1 font-body text-[13px] leading-tight text-[#e8dcc8]">{body}</div>
        </div>
      </div>
    </div>
  );
}

export function Modal({ children, width = 720, className }: { children: ReactNode; width?: number; className?: string }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70">
      <div className={cn("panel-gold popin relative p-5", className)} style={{ width }}>
        {children}
      </div>
    </div>
  );
}

export function Header({ children, sub, color = "#f3cf5a" }: { children: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <div className="text-center">
      <div className="font-pixel text-outline text-[16px]" style={{ color }}>
        {children}
      </div>
      {sub && <div className="mt-2 font-body text-[14px] text-[#cbbfae]">{sub}</div>}
    </div>
  );
}
