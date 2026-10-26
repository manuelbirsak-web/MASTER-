# Visual incident: pergola multi-view inconsistency
Date: 2026-10-26
Status: incident documented; image correction not yet released
Classification: geometry drift; constraint loss; inadequate reference-to-geometry control; method selection failure

## Observed failure
The first three generated patio-cover images do not represent one stable design: roof proportions and extension differ; the frame and support placements vary; beam and glazing divisions are inconsistent; the wall connection and drainage/edge details drift between views. The outputs were generated separately without a verified shared geometry representation.

## Root cause
Independent text-to-image generations were treated as if they guaranteed multi-view continuity. A prompt is not a geometric constraint solver, and visual plausibility is not evidence of matching geometry.

## Source correction — red markup is authoritative
The user explicitly marked the red lines on plan IMG_4262.jpeg. Those marks are geometry instructions for the three design variants, not decorative annotations. The earlier design lock incorrectly invented a generic rectangular canopy and therefore did not follow the primary source geometry. That lock is superseded by this section.

- Canonical source: IMG_4262.jpeg with the user's red outline.
- The red trace indicates a multi-segment, stepped/raised roof outline in plan, not a simple rectangle.
- Preserve the red trace's overall footprint, step/offsets and transitions as the authoritative baseline for all three designs.
- Each design may vary its roof concept/material only as explicitly allowed, while the red-marked footprint and contour remain controlling.
- The red annotation does not itself provide exact measurable coordinates in the roof's physical plane. Derive a provisional outline from the drawing only; do not claim exact measured dimensions without a usable scaled CAD/PDF or survey.
- Do not reinterpret the red line as permission to add unrelated posts, side walls, or change the house footprint.

## Preventive controls
1. Freeze the original user photographs and the annotated plan IMG_4262.jpeg as authoritative baselines. Failed generations are rejected references and must not become the next source.
2. Before output, create a versioned geometry lock: footprint/outline exactly tracing the red-marked stepped contour; attachment/transition points; height; roof projection; slope direction; post coordinates; beam layout; roof panel/louver divisions; gutter and downpipe route; materials/colors; prohibited changes; and unknown dimensions.
3. Build one source-linked geometry model for the red contour, then apply each of the three roof concepts to that same outline. Do not make independent unconstrained text-to-image generations for each angle.
4. For each concept, derive front and two oblique views from the same model/camera coordinates or deterministically composite them into the original photographs. Do not alter contour between views.
5. Preserve all non-target house and garden content; local correction may not expand into other zones.
6. Verify each generated view separately against every hard constraint. Any mismatch blocks release.
7. After two failures on the same geometric constraint, stop using the same unconstrained image-generation method; switch to deterministic composition/3D or report the capability gap.
8. Do not state CRITIC/GUARDIAN PASS unless those reviews were actually executed and evidence exists.

## Project-specific design concepts
Three alternatives share exactly the same red-marked roof footprint and stepped contour:
1. Clear safety-glass roof: slim aluminium support system; maximize daylight.
2. Adjustable louvered roof: louver segments must fit the same stepped contour; confirm whether the system can physically accommodate the non-rectangular/raised step before presenting as buildable.
3. Clear multiwall polycarbonate roof: lightweight translucent panels, cut/terminated to the same contour; verify system edge/flashings.

Materials, posts, structural spans, roof slope, drainage and wall anchorage are provisional until site dimensions and structural conditions are measured and calculated. Never anchor to window frames, roller shutters or a gutter.

## Release gate
BLOCKED until corrected images visibly reproduce the user-marked red contour and each view is checked against the locked geometry and untouched-source requirements. The image tool's visual output is not a substitute for a buildable engineering calculation.
