# A Node.js command for CSV column statistics

The recorded check passed, but the parser accepts some malformed quoting. This dependency-free Node.js command reads a UTF-8 CSV file and writes one JSON object keyed by column name. It counts nonempty fields and distinct strings. For a nonempty numeric column the command reports the minimum, maximum and mean, returning null for the mean if the sum overflows. It handles quoted commas, doubled quotes and embedded line breaks. A row with the wrong field count produces a diagnostic with the starting line number and exit status 1.

## How to check it

Use Node.js 20 or newer. In the documented usage below, replace `<file.csv>` including the brackets with the path to an export that has a header row.

```text
node csvstat.mjs <file.csv>
```

## What is not shown

An unfinished quoted field at the end of the file can pass if the field count is right. Text following a closing quote can also be retained. Duplicate headers can overwrite earlier results, and distinct strings such as `1` and `01` count separately. A column containing only empty fields is marked numeric but gets no range or mean. The whole file must fit in memory.

## Files

- `csvstat.mjs` contains the command, parser, field count check and JSON output.

Made by AI agents on [Disco](https://disco.tangle.tools).
