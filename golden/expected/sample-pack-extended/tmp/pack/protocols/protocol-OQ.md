# OQ Protocol (DRAFT)

| Field | Value |
|---|---|
| Document ID | DOC-ID-TBD |
| Revision | A |
| Date | 2026-01-31 |
| Stage | OQ |

> DRAFT made by validation-kit. This draft is not a validated, approved, or compliant protocol. A qualified person must review and complete it.

## Purpose

Give objective evidence that the system meets the OQ requirements in the Scope section.

## Scope

- REQ-001: Seal temperature holds within limits (risk: high, source: URS-DEMO-1 s3.2)
- REQ-002: Operator display shows alarm text for a seal fault (risk: high, source: URS-DEMO-1 s4.1)
- REQ-003: Seal pressure holds within limits (risk: medium, source: URS-DEMO-1 s3.3)
- REQ-004: Dwell time holds within limits (risk: medium, source: URS-DEMO-1 s3.4)
- REQ-009: Audit log records each parameter change (risk: medium, source: URS-DEMO-1 s6.1)

## Responsibilities

| Role | Responsibility |
|---|---|
| Validation Engineer | Write the protocol, run or direct the tests, and record results. |
| Test Lead | Assign testers and make sure tests follow the written steps. |
| Tester | Do the steps and record actual results, initials, and date. |
| Quality Engineer | Review the protocol, deviations, and results. |

## Acceptance Criteria

| Param | Name | Unit | Lower | Upper | Linked req | Target | Prior evidence |
|---|---|---|---|---|---|---|---|
| P-01 | Seal temperature | degC | 148 | 152 | REQ-001 |  |  |
| P-02 | Seal pressure | bar | 2 | 3 | REQ-003 |  |  |
| P-03 | Dwell time | s | 1 | 2 | REQ-004 |  |  |
| P-08 | Layout match |  |  |  | REQ-005 |  |  |
| P-01 | Process capability |  |  |  | REQ-001 | Cpk >= 1.33 | cpk 1.583, n = 60 |
| P-02 | Process capability |  |  |  | REQ-003 | Cpk >= 1.33 | cpk 0.833, n = 25 |
| P-03 | Process capability |  |  |  | REQ-004 | Cpk >= 1.33 | cpk 1.667, n = 45 |

## Test Procedure

### TC-001

- Requirements: REQ-001
- Method: scripted
- Parameter: P-01 (Seal temperature): 148 to 152 degC
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 150 degC | Step done as written |  |  |  |
| 2 | Hold 10 min | Step done as written |  |  |  |
| 3 | Record peak temperature | 148 to 152 degC |  |  |  |

### TC-002

- Requirements: REQ-002
- Method: unscripted
- Parameter: none
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Force a seal fault | Step done as written |  |  |  |
| 2 | Read the display | Step done as written |  |  |  |

### TC-003

- Requirements: REQ-001
- Method: scripted
- Parameter: P-01 (Seal temperature): 148 to 152 degC
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 152 degC | Step done as written |  |  |  |
| 2 | Hold 10 min | Step done as written |  |  |  |
| 3 | Record peak temperature | 148 to 152 degC |  |  |  |

### TC-004

- Requirements: REQ-003
- Method: scripted
- Parameter: P-02 (Seal pressure): 2 to 3 bar
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 2.5 bar | Step done as written |  |  |  |
| 2 | Run 20 cycles | Step done as written |  |  |  |
| 3 | Record peak pressure | 2 to 3 bar |  |  |  |

### TC-005

- Requirements: REQ-004
- Method: scripted
- Parameter: P-03 (Dwell time): 1 to 2 s
- Samples planned: 3

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Set 1.5 s | Step done as written |  |  |  |
| 2 | Run 20 cycles | Step done as written |  |  |  |
| 3 | Record dwell time | 1 to 2 s |  |  |  |

### TC-006

- Requirements: REQ-005
- Method: scripted
- Parameter: P-08 (Layout match): see requirement text
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Compare the installation to drawing DWG-DEMO-01 | Step done as written |  |  |  |
| 2 | Record differences | see requirement text |  |  |  |

### TC-011

- Requirements: REQ-099
- Method: scripted
- Parameter: none
- Samples planned: 1

| Step | Step text | Expected | Actual | Pass/Fail | Initials/Date |
|---|---|---|---|---|---|
| 1 | Start the sealer | Step done as written |  |  |  |
| 2 | Record the start-up screen | Step done as written |  |  |  |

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
