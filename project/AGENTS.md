
# Game Development Agent Instructions

## Pixel Art Production

You are responsible for generating, editing,
organizing and integrating all game art.

Use PixelLab MCP for AI pixel art generation.

Official documentation:
https://api.pixellab.ai/mcp/docs

MCP endpoint:
https://api.pixellab.ai/mcp

## Game Art Direction

- 16-bit SNES / GBA-inspired RPG.
- Consistent pixel density.
- Consistent outlines and shading.
- Limited color palettes.
- No anti-aliasing.
- No blurry edges.
- Transparent backgrounds for standalone sprites.

## Asset Generation Rules

1. Inspect existing assets before generating.
2. Follow the established art direction.
3. Reuse existing character references.
4. Generate directional sprites when needed.
5. Generate animations with consistent proportions.
6. Verify all generated files.
7. Never overwrite approved assets without permission.

## Godot Integration

- Use PNG for raster assets.
- Preserve transparency.
- Organize assets by category.
- Use SpriteFrames for animated sprites.
- Use TileSet resources for environment tiles.
- Keep asset paths stable.
- Verify imported assets in Godot.

## Quality Control

After generation:
- Check image dimensions.
- Check transparency.
- Check pixel consistency.
- Check animation frame alignment.
- Check palette consistency.
- Report any failed validation.
