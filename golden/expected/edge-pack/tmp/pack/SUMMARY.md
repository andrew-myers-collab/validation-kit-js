# Evidence pack summary

Date: 2026-02-01

Requirements: 6  Tests: 8

## Trace status

| Status | Count |
|---|---|
| PASS | 5 |
| FAIL | 3 |
| NOT RUN | 1 |
| NO TEST | 0 |

## Findings by severity

| Severity | Count |
|---|---|
| ERROR | 13 |
| WARN | 3 |

## Findings

- VK002 ERROR TC-A5  test names unknown req_id: (none)
- VK003 ERROR TC-A3  latest run R1 failed
- VK004 WARN TC-A5  test has no result row
- VK004 WARN TC-A8  test has no result row
- VK006 ERROR P-A5  limit lower 10 > upper 5
- VK007 ERROR TC-A1  run R10 measured 152.5 is outside 148 to 152 degC but outcome is pass
- VK007 ERROR TC-A6  run R1 measured 4 is outside 10 to 5 mm but outcome is pass
- VK008 ERROR TC-A2  90 samples tested with 1 failures; REQ-A2 (medium risk) needs 93
- VK008 ERROR TC-A6  5 samples tested with 0 failures; REQ-C1 (high risk) needs 299
- VK008 ERROR TC-A7  2 samples tested with 0 failures; REQ-C1 (high risk) needs 299
- VK009 ERROR REQ-A2  duplicate ID in requirements file
- VK009 ERROR TC-A6/R1  duplicate ID in results file
- VK010 ERROR REQ-B1  unknown value: risk='severe'
- VK010 ERROR TC-A7  unknown value: method='manual'
- VK010 ERROR TC-A7/R1  unknown value: outcome='ok'
- VK011 WARN TC-A3  test stage IQ differs from REQ-A9 stage OQ

This pack does not make a process validated or compliant. It checks file consistency and calculates numbers. A qualified person must review all output.
