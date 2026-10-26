# Visual incident: pergola multi-view inconsistency
Date: 2026-10-26
Status: incident documented; image correction not yet released
Classification: geometry drift; constraint loss; inadequate reference-to-geometry control; method selection failure

## Observed failure
The first three generated patio-cover images do not represent one stable design: roof proportions and extension differ; the frame and support placements vary; beam and glazing divisions are inconsistent; the wall connection and drainage/edge details drift between views. The outputs were generated separately without a verified shared geometry representation.

## Root cause
Independent text-to-image generations were treated as if they guaranteed multi-view continuity. A prompt is not a geometric constraint solver, and visual plausibility is not evidence of matching geometry.

## Preventive controls
1. Freeze the original user photographs as the authoritative baseline. Failed generations are rejected references and must not become the next source.
2. Before output, create a versioned geometry lock: footprint/outline, attachment line, height, projection, slope direction, post coordinates, beam layout, roof panel count, gutter and downpipe route, material/color, prohibited changes, and unknown dimensions.
3. Build one accepted geometry first; derive all camera views from the same scene/model or use controlled edits anchored to the original photos. Do not make independent unconstrained generations for each angle.
4. Preserve all non-target house and garden content; local correction may not expand into other zones.
5. Verify each generated view separately against every hard constraint. Any mismatch blocks release.
6. After two failures on the same geometric constraint, stop using the same unconstrained image-generation method; switch to deterministic composition/3D or report the capability gap.
7. Do not state CRITIC/GUARDIAN PASS unless those reviews were actually executed and evidence exists.

## Project-specific design lock
- Dark graphite/black slim aluminium frame.
- Clear roof glazing for daylight retention.
- One consistent roof contour and outward fall.
- A continuous, properly flashed wall-side connection, never anchored to window frames, roller shutters, or guttering.
- A consistent outer beam, side beams, rafters/glazing divisions, post coordinates, discrete base plates, gutter and downpipe across all views.
- No extra side walls, screens, furniture, or lighting without explicit approval.
- Actual dimensions, substrate/foundation capacity, anchor specification and profile sizing remain unknown until measured and structurally calculated.

## Release gate
BLOCKED until the corrected images exist and each is inspected against the locked geometry and untouched-source requirements. The image tool's visual output is not a substitute for a buildable engineering calculation.
