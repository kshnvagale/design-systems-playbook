<!-- Hand-written. generate-skill.mjs copies this into SKILL.md between the generated parts.
     It holds what no generator can: the visual philosophy, judgment calls and known traps. -->

## Visual philosophy

- One primary action per surface. If two actions look equally important, one of them is wrong.
- Colour marks the action, never decoration: the accent fill appears only on the primary Button and the focus ring.
- Type carries hierarchy by weight, not size jumps; labels are 15px semibold, sentence case, three words or fewer.

## Judgment calls

- A destructive action is not a primary Button in a brand colour. Until a danger variant exists, report it as a gap.
- Disabled is a last resort. Prefer an enabled Button that explains what is missing when pressed.

## Known traps

- `size.target.min` is the hit area, not the visual height. Do not set a 44px min-height on the Button to meet it; leave space around it.
- The focus ring width is fixed across brands (`border.width.focus`). Never remove or restyle the outline.
