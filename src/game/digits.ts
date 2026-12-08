const glyphs: Record<string, string> = {
  "0": "111101101101111", "1": "010110010010111", "2": "111001111100111", "3": "111001111001111",
  "4": "101101111001001", "5": "111100111001111", "6": "111100111101111", "7": "111001010010010",
  "8": "111101111101111", "9": "111101111001111", "+": "000010111010000", "-": "000000111000000",
};

export function drawNumber(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  const left = Math.round(x - (text.length * 4 - 1) / 2);
  const top = Math.round(y);
  for (const outline of [true, false]) {
    ctx.fillStyle = outline ? "#261d29" : color;
    for (let i = 0; i < text.length; i++) {
      const pattern = glyphs[text[i]];
      if (!pattern) continue;
      for (let j = 0; j < pattern.length; j++) {
        if (pattern[j] !== "1") continue;
        const xx = left + i * 4 + (j % 3);
        const yy = top + Math.floor(j / 3);
        if (outline) ctx.fillRect(xx - 1, yy - 1, 3, 3);
        else ctx.fillRect(xx, yy, 1, 1);
      }
    }
  }
}