# Deep Dive Sonar · how it works

**Topics:** Cambridge Stage 4 negative numbers (depth below sea level, temperatures below zero, counting across 0), first-quadrant coordinates, reflection in a horizontal or vertical mirror line.

**Levels 1–2 (free dive):** steer the submarine with the arrows and grab with Space. A depth gauge (0 to −12 m) runs down the left.
1. Shallow Reef: grab the pearl at a depth ("−4 m"), then relative moves ("Rise 5 m"). The wrong-direction answer is always one of the clams. Jellyfish drift about.
2. Cold Layers: six water layers with temperatures crossing zero (e.g. 6, 3, 0, −3, −6 °C). "Probe reads 3 °C. Find water 6 degrees colder." Grab the crystal in that layer.

**Levels 3–5 (sonar grid):** x 0–10 across, y 0–8 up. Move one point at a time, Space drops a beacon, and 1/2/3 answers.
3. Sonar Grid: "Go to (6, 4)" alternates with "Where is the wreck?", where the options include the swapped pair. Your position shows next to the sub.
4. Mirror Reef: a wreck plus a mirror line (x = 5 or y = 3). Find its reflected twin. One shark patrols, and your position is no longer shown.
5. Shark Hunt: mixed tasks, two sharks, 30 s of air per task.

Mistakes cost a heart and say where you went ("You're at (4, 6). Across first, then up!"). Two misses on a grid task → guide lines to the target.

**Code:** `src/deep.js` (tasks, reflection, shark patrol; tested) · `src/play.js` · `src/art.js` · `src/main.js`. `?level=2`; debug `window.dd.play`.
