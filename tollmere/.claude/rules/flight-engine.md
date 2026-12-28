---
paths:
  - "src/engine/graphics/FlightEngine.ts"
  - "src/engine/sport/**"
  - "src/data/flight.ts"
  - "tests/unit/sport/**"
---

# Flight and Steeplering

- Only `FlightEngine` imports `cannon-es`. Call `world.step(1 / 60)` from our own fixed-step loop, with at most 3 steps per frame. Do not use `world.fixedStep()`: it reads the wall clock, so replays would differ.
- Riders steer by setting target velocity with limits on acceleration. Do not apply raw forces from input: it feels like ice.
- Colliders are spheres for riders and the clapper, and boxes for the castle and masts. Never collide with visual meshes.
- Bells are trigger bodies (`isTrigger`). A strike counts once until the clapper leaves the trigger.
- Wind is one world vector plus seeded gusts from `src/data/flight.ts`. The HUD, scarves and physics all read it.
- Interpolate rendered positions between physics steps. Snap ground sprites to texels, never riders.
- `Steeplering` is pure rules. It receives "bell struck by team" and "toll" events and returns ownership and score.
- At the ceiling and the edge of the flats, turn the rider with wind. No invisible walls.
- Pause physics when nobody is flying or the tab is hidden, and drop the leftover time on return.
- Steeplering is a contest to hold bells. Do not add goals, hoops, a second ball or a catch that ends the match.
