# MatchMyBills

Matches uploaded receipt files to bank-statement transactions using two
local Ollama LLMs — one for expense classification, one for verifying that
each match is real.

## What it does

1. Reads receipt files from an input folder.
2. Reads bank transactions from an Excel file.
3. For each receipt: classifies the expense category and finds the unique
   matching transaction by date + amount, with the description as a
   tiebreaker.
4. Re-attempts orphaned receipts with a ±2 day window to absorb timezone
   drift between receipt time and bank posting time.
5. Verifies every match with a second LLM agent.
6. Writes results to an Excel file with two sheets.

## Prerequisites

- Node.js 18+
- [Ollama](https://ollama.com) running locally with the models you plan to use:
  ```
  ollama pull llama3.2     # default classifier
  ollama pull qwen2.5      # default verifier
  ```

## Setup

```
cp .env.example .env
npm install
npm start
```

By default the script looks for receipts in `./input/` and transactions in
`./transactions.xlsx`. To point it elsewhere, set the path variables in
`.env` (see below).

## Configuration

All variables are optional. See [.env.example](.env.example).

| Variable | Default | Purpose |
| --- | --- | --- |
| `INPUT_DIR` | `./input` | Folder containing receipt files |
| `TRANSACTIONS_FILE` | `./transactions.xlsx` | Bank-statement spreadsheet |
| `OUTPUT_FILE` | `./output/results.xlsx` | Results spreadsheet (parent dir auto-created) |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_CLASSIFIER_MODEL` | `llama3.2` | Model for category classification |
| `OLLAMA_VERIFIER_MODEL` | `qwen2.5` | Model for match verification |
| `OLLAMA_MODEL` | — | Single-knob fallback for both per-agent models |

Path variables accept:
- absolute paths — `/Users/jane/receipts`
- `~` expansion — `~/Documents/receipts`
- relative paths — `./my-input` (resolved against the project root)

## Receipt filename convention

Receipts must follow:

```
DD.MM-[Category]-Vendor[-Token...]-CurrencyAmount[.ext]
```

| Part | Required | Notes |
| --- | --- | --- |
| `DD.MM` | yes | Purchase date; year is inferred as the current year |
| `Category` | no | One of `PerDiem`, `Business`, `Misc` |
| `Vendor` | yes | Primary vendor name. Use CamelCase to keep it one token (`MakeMyTrip`, `BurgerKing`) |
| `Token...` | no | Extra hint tokens — checked against the bank description |
| `Currency` | yes | One of `INR`, `USD`, `HKD`, `EUR`, `GBP`, `SGD` |
| `Amount` | yes | Decimal allowed (`9.50`, `4250.75`) |
| extension | no | Files without extensions are processed too |

Examples:
- `12.05-MakeMyTrip-INR4250.75.pdf`
- `03.04-PerDiem-Subway-USD8.50.jpg`
- `17.04-Uber-INR320`

## How it works

Three passes run sequentially:

1. **Match pass** ([src/matching/matchPass.js](src/matching/matchPass.js)) —
   for each receipt: parse filename → classify category (keyword rule →
   vendor cache → LLM) → find a unique transaction by date+amount, with
   description as tiebreaker.
2. **Drift-rescue pass** ([src/matching/driftRescuePass.js](src/matching/driftRescuePass.js)) —
   re-runs matching for orphans with a ±2 day window.
3. **Verify pass** ([src/matching/verifyPass.js](src/matching/verifyPass.js)) —
   asks the verifier LLM whether the filename and the bank description
   actually refer to the same vendor. Result lands in the `Verified` column.

The classifier is short-circuited by keyword rules
([src/categoryRules.js](src/categoryRules.js)) and a per-run vendor cache,
so the LLM is only called for vendors it hasn't seen before.

## Output

`OUTPUT_FILE` contains two sheets:

- **Results** — one row per bank transaction. Matched rows include receipt
  details, predicted category, reasoning, and a `Verified and Approved /
  Rejected` verdict.
- **Unmatched Receipts** — receipts that couldn't be matched (no candidate,
  multiple candidates, duplicate, or description mismatch).

## FX and amount tolerances

Foreign-currency receipts are converted to INR at fixed rates and matched
against the bank amount with a per-unit tolerance:

| Currency | Rate (INR) | Tolerance |
| --- | --- | --- |
| USD | 99.85 | ±10 INR per USD |
| HKD | 12.76 | ±5 INR per HKD |
| INR | 1.00 | ±5 INR fixed |

Edit [src/matching/matcher.js](src/matching/matcher.js) to adjust.

## Project layout

```
index.js                       # entry — bootstraps dotenv, runs the pipeline
src/
  config.js                    # paths + Ollama config (env-driven)
  pipeline.js                  # orchestrates the 3 passes
  decideForFile.js             # per-receipt decision: classify + match
  filenameParser.js            # parses DD.MM-Vendor-CurrencyAmount.ext
  categoryRules.js             # keyword → category fast-path
  io/                          # file listing, Excel reader/writer, date formatting
  matching/                    # matcher + three pass modules
  reporting/                   # output row builders + console summary
  agents/                      # LLM agents (classifier, verifier)
  prompts/                     # system + user prompts per agent
```
