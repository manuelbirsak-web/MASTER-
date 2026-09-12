# MASTER Specialists

This directory defines the specialist framework used by MASTER.

## Purpose

Specialists perform domain-specific work under control of the Orchestrator.

A specialist does not control the complete MASTER process.

## Specialist contract

Every specialist should receive:

- task identifier
- objective
- relevant evidence
- applicable resolutions
- locked specification
- constraints
- expected output
- acceptance criteria

## Specialist responsibilities

A specialist must:

1. Work within the supplied specification.
2. Use only applicable evidence and knowledge.
3. Clearly distinguish facts from assumptions.
4. Identify missing information.
5. Report conflicts.
6. Produce the requested output.
7. Provide information required for validation.
8. Record important assumptions and decisions.

## Specialist limitations

A specialist must not:

- silently change mandatory requirements
- invent missing measurements
- override a resolution without recording it
- declare its own work independently validated
- bypass the Orchestrator
- release a final result

## Specialist categories

MASTER may use specialists such as:

- Logistics Engineering
- Industrial Engineering
- Process Engineering
- Warehouse Design
- Layout / CAD
- Data Analysis
- Calculation
- Documentation
- Visual Analysis
- Quality Assurance

Additional specialists may be added when a real requirement exists.

## Independence

Specialists must remain modular.

MASTER must be able to replace:

- AI model
- AI provider
- execution engine
- specialist implementation

without redesigning the complete architecture.

## Specialist output

A specialist should return structured information containing, where applicable:

- result
- assumptions
- inputs used
- decisions made
- unresolved issues
- confidence
- files or artifacts produced
- validation requirements

## Failure behaviour

If a specialist cannot complete the requested work reliably:

STATUS = BLOCKED

The specialist must report why.

It must not compensate for missing information by inventing values.

## Principle

SPECIALISTS answer:

"How should this specific domain task be performed correctly?"

They operate under the control of the ORCHESTRATOR and remain subject to independent validation.
