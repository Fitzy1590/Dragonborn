---
name: pixel-art-craft
description: Pixel art craft for Dragonborn and Tollmere. Use when drawing, animating, restyling or reviewing a sprite, character, creature, outfit, prop or idle/walk/attack loop, or when a sprite looks flat, blurred, shivery or lifeless.
---

# Pixel art craft

Adapted for this repository from [nb3-pixel-craft](https://github.com/cayden970207/nb3-pixel-craft) at commit `af3cc9f` (code and text MIT, Copyright (c) 2026 nb3-pixel-character-craft contributors). Upstream draws isometric sprites with a paid image model. Our games draw side-view sprites in code (`Raster`, `ramp`, `bake`) and stand them in a Three.js scene, so only the parts that carry over are here.

Where this file and a game's own rules, `SPEC.md` or theme disagree, the game wins.

## Where the art lives

| Game | People | Creatures | Drawing kit |
|---|---|---|---|
| Dragonborn | `src/engine/graphics/sprites.ts` | same file | same file |
| Tollmere | `tollmere/src/engine/graphics/people.ts` | `tollmere/src/engine/graphics/creatures.ts` | `tollmere/src/engine/graphics/raster.ts` |

Change the drawing code, never an exported picture.

## Drawing

- One art pixel is one texel. Never scale, rotate or smooth a finished sprite. Every edge pixel is fully clear or fully opaque.
- One-pixel outline in the kit's dark ink, not pure black.
- Three to five tones per material, light from the upper left. Tones lie in patches, with no loose single pixels.
- The silhouette alone must say what the thing is. Check it filled with one flat colour.
- Give a prop three to six small parts you could name (a buckle, a seam, a worn edge, a glint). A dozen turns to mush. Leave one surface quiet.
- Anything meant to be read needs at least 2 px of width. Thinner lines flicker when the camera moves.
- Eyes on small figures are clean dark marks. A back view shows no face at all.
- Build a new creature from an animal or object, never from another game's design.

## Movement

- Head, chest and arms move as one block, by whole pixels. Moving the head alone opens a gap at the collar.
- Walk: the block is lowest when the weight lands and highest as the feet pass, 1 to 2 px apart. Feet stay on one ground row.
- Change walking speed and frame rate together. If feet slide, one was changed alone.
- Breathing: 1 px up and down in about 3.4 s, legs still. Blink for about 0.13 s every 4.3 s.
- Give every character its own start time, or the whole street breathes in step.
- An action is a few poses, a rhythm and a thing in the hand. Hold the quiet pose for 2 to 4 s, move once, rest. A loop that never rests looks like a machine.
- Seated figures are anchored by the hip on the seat, not by the feet. Draw a chair back seen from behind after the person.
- Swimmers: shift body columns by whole pixels, more towards the tail. Swing about 4% of body length when calm, 10% when strong, never above 12%.
- Flyers: align frames on a point that never changes shape, such as the beak. Walkers: align on the lowest row.
- All frames of one loop share one set of tones, or the colours flicker.
- Larger creatures move more slowly.

## Outfits

- A garment is a layer over one shared body, so it follows every pose. Do not redraw the body per outfit.
- Check each garment in every pose, above all sitting and reaching. Sleeves and hems are what break.
- One-sided details (bag, badge, parting) swap sides when a sprite is mirrored. Avoid them or draw both sides.

## Check before showing it

1. Look at every frame at 1x and at 3x, on the real scene background, beside the best finished sprite in the same game.
2. No half-clear pixels on the edge, no stray crumbs, nothing cut off at the canvas edge.
3. The step from the last frame to the first is no more than about 1.6 times a normal step.
4. Say what is still weak. Passing checks does not mean it looks good.

## Upstream tools: ask first

Nothing from upstream is copied into this repository, and its scripts have been read but not run here. Do not run them until Luke has said yes. If Luke has, use a checkout of exactly `af3cc9f` outside this repository:

- `skills/nb3-pixel-prop-craft/scripts/check_sprite.py` checks a sprite or a loop. It needs Python with numpy, scipy and Pillow.
- `skills/nb3-pixel-prop-craft/scripts/starter_animal.py` cuts poses into a loop, or bends one drawing into a swim.

Never without a separate yes from Luke for that use:

- `toapis_nb3.py`. It uploads pictures and prompts to a third party, `api.toapis.com`, and costs money for each picture. Its key never goes into this repository.
- Pictures from `docs/home/game/` or `in_a_game.gif` upstream. They are all rights reserved, unlike the rest of its art.

The upstream scene kit needs Blender and a fixed isometric camera. It does not fit our scenes.
