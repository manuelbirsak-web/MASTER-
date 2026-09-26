# MASTER Local Image Edit Scope Lock v1.0

For constrained image-edit tasks, scope is locked before execution.

## Rules

1. Define the editable region from the authoritative source image/mask.
2. The requested region is the only permitted modification zone.
3. Outside-zone content is NO-TOUCH.
4. Preserve all non-target geometry, dimensions, perspective, materials and surrounding content unless explicitly specified otherwise.
5. Use the original source as restoration baseline.
6. Validate target-zone changes separately from outside-zone preservation.
7. Any scope drift is a CRITICAL failure and blocks release.
8. After correction, rerun VALIDATION, CRITIC and GUARDIAN.

This policy is a specialized validation constraint under MASTER vNext, not an exception to MASTER governance.
