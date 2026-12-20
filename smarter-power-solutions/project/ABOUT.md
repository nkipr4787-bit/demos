# Does the report match the run?

Check a battery’s recovery after a grid fault and export a report checklist.

## Review a run

1. Select PSSe, PSCAD or PowerFactory. Each represents a separate simulated run with a neutral ID. Switch between power and voltage, then drag across the chart or focus it and use the arrow keys. The red dashed line marks the selected upper limit. The horizontal blue dashed line marks 90% of pre-fault power.
2. Edit any GPS limit to recheck all three runs. The upper limits for recovery and peak voltage and the lower limit for power at 500 ms are inclusive. These are invented settings for battery study 07. They carry no regulatory or engineering approval.
3. Press **Check report**. In B-02 the draft quotes 230 ms and the trace reaches 90% at 320 ms. **Use run figures** updates the draft and rechecks it. The underlying breach remains. **Restore draft** returns to the original wording. You can edit the numbers yourself. Changing other words or units may prevent the check.
4. **Export checklist (CSV)** saves a row for each metric in all three runs, including measured and reported values, limit, comparison, report status and next action. A draft stays unchecked until reviewed. **Reset study** restores the limits and all drafts.

## Data and calculations

[Python source](repo/study.py) reads [normalised traces](repo/traces.csv), validates the whole batch, writes a SQLite table and exports [the measurements and traces](study.json) for the browser. The CSV uses a shared format for simulated outputs. It has no dependency on proprietary solvers or native file formats. The three runs have different inputs and do not measure solver accuracy.

Time starts at fault clearance. Recovery is the first recorded reading at or above 90% of pre-fault power, with no interpolation. The other measures are the highest recorded voltage in per unit and active power at 500 ms as a percentage of pre-fault power. The 20 ms time grid and all thresholds belong only to this exercise.

The browser checks three numeric statements with a fixed grammar and writes the findings locally. No model, external service or uploads are involved. Once loaded, all controls work offline. Changes last until the page reloads. The proposed offline language model in the plan is a separate future step requiring evaluation by engineers.

## Rebuild and test

From this directory, serve the site through a local HTTP server. Rebuild the published data and run the checks with Python 3.10+ and Node.js 20+.

```sh
cd repo
python3 study.py
python3 -B -m unittest -v
node --test checks.test.mjs
```

The importer uses an in-memory SQLite database by default. Pass `--database` with a dedicated file path to keep the latest batch in the study_runs table.
