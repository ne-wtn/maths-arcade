# Garden Blocks · how it works

**Topic:** Cambridge Stage 4 area (counting squares, rectangles as rows × columns) and perimeter (the distance around), including shapes with the same area but different perimeters.

**Play:** build a flower bed on a 12 × 8 garden by placing turf pieces from the tray. Slot 1 is always a single square; slots 2 and 3 are bigger pieces that refill after use. Click or Space to place, R or right-click to turn, Z to undo, C to clear. Press Plant (Enter) and Buzz the bee flies the fence, counting every edge out loud on screen, then counts the squares. If both numbers match the card, the bed blooms.

Nothing is counted for you while you build: the grid is the tool.

**Levels**
1. Seed Plot: area only (6–14 squares), easy pieces.
2. Neat Rows: rectangles with a given area (e.g. 12 → 3 × 4 or 2 × 6).
3. Fence It: rectangles with a given fence, or area and fence together (12 with fence 16 → 2 × 6, not 3 × 4).
4. Odd Shapes: any shape with both an area and a fence. Rocks in the way, awkward pieces (L, T, zig-zag).
5. Rush Hour: more rocks, a 50-second clock, mixed tasks.

A wrong bed costs a heart and shows what you built ("Area 13 · Fence 16"). Two misses → Buzz outlines one bed that works. A bed in two pieces just gets a reminder, with no heart lost.

**Code:** `src/garden.js` (area, perimeter, rectangle and connectivity checks, a solver that keeps every task buildable around the rocks; tested) · `src/play.js` · `src/art.js` · `src/main.js`. `?level=3`; debug `window.gb.play`.
