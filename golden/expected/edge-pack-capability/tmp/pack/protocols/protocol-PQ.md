# PQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | 2026-02-01 |
| Stage | PQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the PQ requirements in the Scope section.

## Scope

- REQ-A2: Peel strength meets limit (risk: medium, source: URS-EDGE-1)
- REQ-B1: Unknown risk value (risk: severe, source: URS-EDGE-1)
- REQ-C1: Needs many samples (risk: high, source: )

## Responsibilities

| Role | Responsibility |
|---|---|
| Validation Engineer | Write the protocol, run or direct the tests, and record results. |
| Test Lead | Assign testers and make sure tests follow the written steps. |
| Tester | Do the steps and record actual results, initials, and date. |
| Quality Engineer | Review the protocol, deviations, and results. |

## Acceptance Criteria

| Param | Name | Unit | Lower | Upper | Linked req | Limit text | Target | Prior evidence |
|---|---|---|---|---|---|---|---|---|
| P-A2 | Peel strength | N |  |  | REQ-A2 | Pass per DEMO-WI-9, section "4" |  |  |
| P-A5 | Inverted | mm | 10 | 5 | REQ-C1 |  |  |  |
| P-A6 | Tiny and huge | mm | 1e-05 | 1e+17 | REQ-C1 |  |  |  |
| P-A2 | Process capability |  |  |  | REQ-A2 |  | Cpk >= 1.33 | cpk 1.7, n = 40 |

## Test Procedure

### TC-A2

- Requirements: REQ-A2
- Method: scripted
- Parameter: P-A2 (Peel strength): Pass per DEMO-WI-9, section "4"
- Samples planned: 93

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Run lot | Step done as written |  |  |  |
| 2 | Peel test each | Pass per DEMO-WI-9, section "4" |  |  |  |

### TC-A6

- Requirements: REQ-B1, REQ-C1
- Method: scripted
- Parameter: P-A5 (Inverted): 10 to 5 mm
- Samples planned: 5

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Check | Step done as written |  |  |  |
| 2 | Record | 10 to 5 mm |  |  |  |

### TC-A7

- Requirements: REQ-C1
- Method: manual
- Parameter: P-A6 (Tiny and huge): 1e-05 to 1e+17 mm
- Samples planned: 2

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Weird method | 1e-05 to 1e+17 mm |  |  |  |

## Deviations

| No. | Description | Impact | Resolution |
|---|---|---|---|
|  |  |  |  |
|  |  |  |  |

## Approval

| Function | Role | Signature | Date |
|---|---|---|---|
| Prepared by |  |  |  |
| Reviewed by |  |  |  |
| Approved by |  |  |  |
