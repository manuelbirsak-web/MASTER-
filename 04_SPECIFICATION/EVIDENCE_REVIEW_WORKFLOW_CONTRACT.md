# Evidence Review Workflow Contract

**Status:** Candidate implementation detail · private Control Center only
**Branch:** `feature/evidence-review-workflows`

## Purpose

Allow an authenticated owner to review and enrich an existing evidence object without replacing its provenance or erasing prior evidence. The database audit trigger remains the authoritative append-only change history.

## PATCH contract

Route: `PATCH /api/evidence/{id}`

Every request must:
- originate from the configured exact `CONTROL_CENTER_ORIGIN`;
- carry a valid Supabase session for `CONTROL_CENTER_OWNER_USER_ID`;
- include a non-empty `change_rationale`;
- optionally include `expected_updated_at` for optimistic concurrency;
- address an existing evidence object owned by the authenticated user.

Supported changes:
- status, but only within the vocabulary allowed for that object's type;
- label and statement;
- append-only additions to `source_refs`, `evidence_refs`, and aliases;
- partial updates to the distinct assessment dimensions.

Existing references and aliases are unioned with additions. This endpoint has no remove/replace operation. Rejected or superseded evidence remains stored and auditable.

## Raw rating preservation

An uncalibrated source rating such as 4/5 is stored verbatim as a structured observation in an append-only `raw_ratings` array. Each new observation is appended; earlier ratings are retained. Legacy single `raw_rating` observations are carried forward when the first array entry is created:
- `value`: source-reported numerator;
- `scale_max`: source-reported denominator;
- `source_text`: original wording or transcription;
- `source_ref`: optional pointer to the source;
- `recorded_at`: timestamp at which the observation was registered;
- `calibration_status`: always `UNVALIDATED` at ingestion.

The endpoint does not convert a raw rating into a percentage, probability, or confidence score. Numeric probability/confidence fields are rejected unless a separate calibrated model and validation contract are introduced.

## Concurrency and audit

If `expected_updated_at` differs from the stored version, the API returns HTTP 409 and makes no change. Every successful update includes `change_rationale`; the database trigger appends the before/after states to the audit log. The audit log is not writable through this endpoint.

## Release boundary

This is a source-level workflow improvement only. It does not prove live Supabase configuration, real owner authorization, deployment security, browser acceptance, independent CRITIC review, or GUARDIAN release approval. No production release is authorized by this contract.
