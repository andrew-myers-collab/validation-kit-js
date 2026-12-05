# Evidence pack summary

Date: 2026-01-31

Requirements: 10  Tests: 12

## Trace status

| Status | Count |
|---|---|
| PASS | 10 |
| FAIL | 1 |
| NOT RUN | 1 |
| NO TEST | 1 |

## Findings by severity

| Severity | Count |
|---|---|
| ERROR | 5 |
| WARN | 7 |

## Capability

Minimum cpk: 1.33

| Param | n | Cpk | Below minimum |
|---|---|---|---|
| P-01 | 60 | 1.583 | no |
| P-02 | 25 | 0.833 | yes |
| P-03 | 45 | 1.667 | no |

## Findings

- VK001 ERROR REQ-009  requirement has no test
- VK002 ERROR TC-011  test names unknown req_id: REQ-099
- VK003 ERROR TC-004  latest run R2 failed
- VK004 WARN TC-012  test has no result row
- VK005 WARN REQ-002  high risk requirement has only unscripted tests
- VK007 ERROR TC-003  run R1 measured 153.1 is outside 148 to 152 degC but outcome is pass
- VK008 ERROR TC-010  30 samples tested with 0 failures; REQ-007 (high risk) needs 299
- VK011 WARN TC-006  test stage OQ differs from REQ-005 stage IQ
- VK013 WARN P-02  cpk 0.833 is below the minimum 1.33
- VK014 WARN P-02  control limits lie outside the spec limits
- VK015 WARN P-02  n = 25 is below 30
- VK017 WARN P-02  control chart rules fired: rule 1

This pack does not make a process validated or compliant. It checks file consistency and calculates numbers. A qualified person must review all output.
