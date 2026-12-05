# OQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | 2026-02-01 |
| Stage | OQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the OQ requirements in the Scope section.

## Scope

- REQ-A1: Seal holds, within "limits" | ok (risk: high, source: URS-EDGE-1)
- REQ-A9: Label is legible (risk: low, source: URS-EDGE-1)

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
| P-A1 | Temperature | degC | 148 | 152 | REQ-A1 |  |  |  |
| P-A4 | Legibility |  |  |  | REQ-A9 | Read label at 30 cm |  |  |
| P-A1 | Process capability |  |  |  | REQ-A1 |  | Cpk >= 1.33 | cpk 1.2, n = 29 |

## Test Procedure

### TC-A1

- Requirements: REQ-A1
- Method: scripted
- Parameter: P-A1 (Temperature): 148 to 152 degC
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 150 | Step done as written |  |  |  |
| 2 | Hold | Step done as written |  |  |  |
| 3 | Record | 148 to 152 degC |  |  |  |

### TC-A4

- Requirements: REQ-A9
- Method: unscripted
- Parameter: none
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Look at label | Step done as written |  |  |  |

### TC-A5

- Requirements: none
- Method: scripted
- Parameter: none
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Orphan test | Step done as written |  |  |  |

### TC-A8

- Requirements: REQ-A1
- Method: scripted
- Parameter: P-A1 (Temperature): 148 to 152 degC
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Step one, with a comma | Step done as written |  |  |  |
| 2 | Step two | 148 to 152 degC |  |  |  |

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
