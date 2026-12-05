# IQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | 2026-01-31 |
| Stage | IQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the IQ requirements in the Scope section.

## Scope

- REQ-005: HS-DEMO sealer is installed as shown on the layout drawing (risk: low, source: URS-DEMO-1 s2.1)
- REQ-006: Supply voltage is within the nameplate range (risk: low, source: URS-DEMO-1 s2.2)
- REQ-010: Temperature sensor calibration is current (risk: low, source: URS-DEMO-1 s2.3)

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
| P-04 | Supply voltage | V | 207 | 253 | REQ-006 |
| P-07 | Calibration age | days |  | 365 | REQ-010 |
| P-08 | Layout match |  |  |  | REQ-005 |

## Test Procedure

### TC-007

- Requirements: REQ-006, REQ-010
- Method: scripted
- Parameter: P-04 (Supply voltage): 207 to 253 V
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Measure supply voltage | Step done as written |  |  |  |
| 2 | Check calibration label date | 207 to 253 V |  |  |  |

### TC-012

- Requirements: REQ-010
- Method: scripted
- Parameter: P-07 (Calibration age): <= 365 days
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Read calibration certificate | Step done as written |  |  |  |
| 2 | Record calibration age | <= 365 days |  |  |  |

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
