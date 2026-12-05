# Golden files

Every file in `expected/` comes from a run of the original tool (`validation-kit`, Python) on the synthetic
inputs in `inputs/`. The port does not change them.

- `cases.json` lists each case: the command arguments, the exit code of the original, and a flag when the
  standard output is compared as JSON (numbers equal) instead of as text.
- `expected/<case>/stdout.txt` is the standard output of the original.
- `expected/<case>/tmp/` holds the files that the original wrote (for example a pack or a protocol).
  In `cases.json`, `{tmp}` stands for a temp folder. The tests replace it in the arguments and in the output.
- `samplesize-grid.json` has 441 rows `[confidence, reliability, failures, n]` from the original sample size function.

Input sets:

- `inputs/clean`: a small data set with no findings (clean case).
- `inputs/sample`: the synthetic data set of the original with one planted defect for each of VK001 to VK011
  (planted defects), plus the capability file and the CSA requirements file.
- `inputs/edge`: quoted CSV fields, short and long rows, a blank line, duplicate IDs, unknown values, run IDs
  R9 and R10, a limit with text and no bounds, very small and very large numbers, and a capability file
  that fires VK012 to VK018 (edge cases).
- `inputs/errors`: files that give exit code 2.

To make a case again, run the original in this folder, for example:

```
python -m vkit check --requirements inputs/sample/requirements.csv --limits inputs/sample/limits.csv --tests inputs/sample/tests.csv --results inputs/sample/results.csv
```

All data is synthetic.
