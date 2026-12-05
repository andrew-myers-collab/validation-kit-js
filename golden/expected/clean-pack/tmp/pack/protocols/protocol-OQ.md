# OQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | UNDATED |
| Stage | OQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the OQ requirements in the Scope section.

## Scope

- REQ-001: Heater holds temperature (risk: high, source: URS-TEST s1)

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
| P-01 | Temperature | degC | 148 | 152 | REQ-001 |

## Test Procedure

### TC-001

- Requirements: REQ-001
- Method: scripted
- Parameter: P-01 (Temperature): 148 to 152 degC
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 150 | Step done as written |  |  |  |
| 2 | Record | 148 to 152 degC |  |  |  |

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
