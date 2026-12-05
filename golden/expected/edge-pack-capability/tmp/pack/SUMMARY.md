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
| ERROR | 15 |
| WARN | 8 |

## Capability

Minimum cpk: 1.33

| Param | n | Cpk | Below minimum |
|---|---|---|---|
| P-A1 | 29 | 1.2 | yes |
| P-A2 | 40 | 1.7 | no |
| P-ZZ | 50 | 2 | no |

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
- VK012 ERROR P-ZZ  capability file names a param_id that is not in limits.csv
- VK013 WARN P-A1  cpk 1.2 is below the minimum 1.33
- VK014 WARN P-A1  control limits lie outside the spec limits
- VK015 WARN P-A1  n = 29 is below 30
- VK016 ERROR P-A1  usl 153 in the capability file differs from limits.csv upper 152
- VK017 WARN P-A1  control chart rules fired: rule 1, rule 4
- VK018 WARN P-A1  reported cpk 1.2 differs from calculated 1.333

This pack does not make a process validated or compliant. It checks file consistency and calculates numbers. A qualified person must review all output.
