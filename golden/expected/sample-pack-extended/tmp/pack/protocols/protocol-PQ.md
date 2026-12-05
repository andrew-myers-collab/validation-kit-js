# PQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | 2026-01-31 |
| Stage | PQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the PQ requirements in the Scope section.

## Scope

- REQ-007: Production seals meet the peel strength limit (risk: high, source: URS-DEMO-1 s5.1)
- REQ-008: Production seals meet the visual defect limit (risk: medium, source: URS-DEMO-1 s5.2)

## Responsibilities

| Role | Responsibility |
|---|---|
| Validation Engineer | Write the protocol, run or direct the tests, and record results. |
| Test Lead | Assign testers and make sure tests follow the written steps. |
| Tester | Do the steps and record actual results, initials, and date. |
| Quality Engineer | Review the protocol, deviations, and results. |

## Acceptance Criteria

| Param | Name | Unit | Lower | Upper | Linked req |
|---|---|---|---|---|---|
| P-05 | Seal peel strength | N/15mm | 12 |  | REQ-007 |
| P-06 | Visual defect rate | % |  | 0.5 | REQ-008 |

## Test Procedure

### TC-008

- Requirements: REQ-007
- Method: scripted
- Parameter: P-05 (Seal peel strength): >= 12 N/15mm
- Samples planned: 299

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Run production lot | Step done as written |  |  |  |
| 2 | Peel test each sample | Step done as written |  |  |  |
| 3 | Record minimum strength | >= 12 N/15mm |  |  |  |

### TC-009

- Requirements: REQ-008
- Method: scripted
- Parameter: P-06 (Visual defect rate): <= 0.5 %
- Samples planned: 59

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Run production lot | Step done as written |  |  |  |
| 2 | Inspect each seal | Step done as written |  |  |  |
| 3 | Record defect rate | <= 0.5 % |  |  |  |

### TC-010

- Requirements: REQ-007
- Method: scripted
- Parameter: P-05 (Seal peel strength): >= 12 N/15mm
- Samples planned: 30

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Run short lot | Step done as written |  |  |  |
| 2 | Peel test each sample | Step done as written |  |  |  |
| 3 | Record minimum strength | >= 12 N/15mm |  |  |  |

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
