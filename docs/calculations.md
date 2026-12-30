# Box Model calculations

`src/shared/box-model-calculation.ts` is the single implementation of the Box Model
formulas; `src/shared/box-model-calculation.test.ts` pins every rule below. Change
this document, the code and its tests together. Bump `CALCULATION_VERSION` when a
change alters results stored in a Purchase Order `snapshot_json`.

## Inputs and units

| Input                                              | Unit        | Rule                                                                      |
| -------------------------------------------------- | ----------- | ------------------------------------------------------------------------- |
| `lengthMm`, `widthMm`, `heightMm`, `flapMm`        | mm          | finite, greater than zero                                                 |
| `topPaper`, `flutePaper`, `bottomPaper`            | g/m²        | finite, greater than zero                                                 |
| `ply`                                              | count       | `3`, `5`, `7` or `9`                                                      |
| `ups`                                              | count       | finite, greater than zero (decimals allowed)                              |
| `paperRatePaise`, `linerRatePaise`, `boxRatePaise` | paise text  | non-negative whole digits; legacy leading zeros allowed                   |
| `conversionRate`                                   | ₹ per kg    | finite, zero or more                                                      |
| `printing`, `lamination`                           | ₹ per sheet | finite, zero or more                                                      |
| `calculationMode`                                  | —           | `auto` or `manual`                                                        |
| `manualDecalInch`, `manualCuttingInch`             | inch        | required positive finite in `manual` unless overridden; ignored in `auto` |
| `boxOrder` (argument, default `1`)                 | boxes       | positive whole number                                                     |
| `overrides` (argument)                             | inch        | optional positive finite values; take effect in either mode               |

Money rates stored as paise text convert through the shared money helpers straight
into `Decimal` rupees (`paise / 100`); they never pass through a JavaScript float.

`fluteType` is deliberately not an input: the `0.4` flute factor below is the only
flute effect in these formulas.

## Layers

`paperLayers` is always `1`. `linerLayers` is `(ply − 1) / 2`:

| Ply | `paperLayers` | `linerLayers` |
| --- | ------------- | ------------- |
| 3   | 1             | 1             |
| 5   | 1             | 2             |
| 7   | 1             | 3             |
| 9   | 1             | 4             |

## Formulas

All steps use full-precision `Decimal` arithmetic at library-default precision
until the final output step.

1. **Unrounded inches**
   - `decalInchRaw = (heightMm + flapMm + flapMm) / 25.4`
   - `cuttingInchRaw = (lengthMm + widthMm + 50) / 25.4`
2. **Rounded inches**
   - `decalInchCalculated = ceil((decalInchRaw) / 2) × 2` — up to the next even inch
   - `cuttingInchCalculated = ceil(cuttingInchRaw)` — up to the next whole inch
3. **Effective inches**
   - Per side: override value when supplied, else stored manual inch when
     `calculationMode === 'manual'`, else the rounded calculated inch.
   - An override applies even in `auto` mode. Stored manual inches are ignored in
     `auto` mode.
   - In `manual` mode, `decalInchRaw` and `cuttingInchRaw` in the result report the
     effective manual inch, not the unrounded formula value.
4. **Liner GSM**
   - `linerGsm = flutePaper × 0.4 + flutePaper + bottomPaper`
     (`1.4 × flutePaper + bottomPaper`)
   - `linerGsmWithPly = linerGsm × linerLayers`
5. **Weights (grams)**
   - `paperWeight = decalInch × cuttingInch × topPaper × paperLayers / 1550`
   - `linerWeightPerLayer = decalInch × cuttingInch × linerGsm / 1550`
   - `linerWeight = linerWeightPerLayer × linerLayers`
   - `boxTotalWeight = paperWeight + linerWeight`
   - Dividing in²·g/m² by `1550` yields grams.
6. **Values (₹)**
   - `paperRate = paperRatePaise / 100`, `linerRate = linerRatePaise / 100`,
     `boxRate = boxRatePaise / 100`
   - `paperValue = paperWeight × paperRate / 1000`
   - `linerValuePerLayer = linerWeightPerLayer × linerRate / 1000`
   - `linerValue = linerValuePerLayer × linerLayers`
   - `conversionValue = boxTotalWeight × conversionRate / 1000`
   - `boxTotalValue = paperValue + linerValue + conversionValue`
   - `calculatedFinalValue = (boxTotalValue + printing + lamination) / ups`
   - `effectiveRate = boxRate`
   - Dividing grams × ₹/kg by `1000` yields ₹.
7. **Sheet counts**
   - `paperCount = boxOrder × paperLayers / ups`
   - `linerCount = boxOrder × linerLayers / ups`
   - Counts are not rounded up; fractional sheets are preserved.

## Precision and output

- Each numeric result is **truncated toward zero to two decimal places** at the
  moment it is returned (`ROUND_DOWN`). Intermediates are never truncated, and
  results are never rounded up.
- Values are computed from the untruncated weights, so displayed components need
  not add up to the displayed total.
- Result fields are JavaScript numbers (`1.4`, not `"1.40"`); formatting for
  display is a presentation concern.
- `paperLayers` and `linerLayers` are whole counts and are not truncated.

## Validation

Invalid input throws `BoxModelCalculationError` with the offending `field` instead
of returning `NaN` or `Infinity`. Numeric preconditions are listed in the table
above. Malformed paise text and unsupported `ply` or `calculationMode` values are
rejected. An explicitly `undefined` override is treated as absent.

## Worked examples

Both examples are asserted in `box-model-calculation.test.ts`.

### Auto, 5 ply

Inputs: 305 × 205 × 150 mm, flap 45 mm; paper 180 / flute 120 / bottom 180;
UPS 4; paper ₹52.50/kg, liner ₹48/kg, box ₹135; conversion ₹2.50/kg; printing
₹3.25; lamination ₹1.25; auto mode; `boxOrder` 100.

- Inches: decal raw `240 / 25.4 = 9.4488...` → even ceiling **10**;
  cutting raw `560 / 25.4 = 22.0472...` → ceiling **23**.
- Liner GSM: `120 × 0.4 + 120 + 180 = 348`; with 2 layers `696`.
- Weights (g): paper `10 × 23 × 180 × 1 / 1550 = 26.7096...` → **26.7**;
  liner per layer `10 × 23 × 348 / 1550 = 51.6387...` → **51.63**;
  liner `103.2774...` → **103.27**; total `129.9870...` → **129.98**.
- Values (₹): paper `1.4022...` → **1.4**; liner per layer `2.4786...` →
  **2.47**; liner `4.9573...` → **4.95**; conversion `0.3249...` → **0.32**;
  box total `6.6845...` → **6.68**; final `(6.6845... + 3.25 + 1.25) / 4 =
2.7961...` → **2.79** (truncated, not 2.80).
- Counts: paper `100 × 1 / 4 = 25`; liner `100 × 2 / 4 = 50`.
- Notice `1.40 + 4.95 + 0.32 = 6.67` while `boxTotalValue` is `6.68`, because
  values use untruncated intermediates.

### Manual, 5 ply with fractional UPS

Inputs: 400 × 300 × 200 mm, flap 40 mm; paper 180 / flute 140 / bottom 180;
UPS 2.5; paper ₹52.50/kg, liner ₹48/kg, box ₹135; conversion ₹2.50/kg; printing
₹3.25; lamination ₹1.25; manual decal 96.5 in, manual cutting 82.25 in;
`boxOrder` 7.

- Effective inches: **96.5** and **82.25** (raw fields also report these).
- Liner GSM: `140 × 0.4 + 140 + 180 = 376`; with 2 layers `752`.
- Weights (g): paper `921.7306...` → **921.73**; liner per layer `1925.3929...`
  → **1925.39**; liner `3850.78...` → **3850.78**; total `4772.5164...` →
  **4772.51**.
- Values (₹): paper `48.3908...` → **48.39**; liner per layer `92.4188...` →
  **92.41**; liner `184.8377...` → **184.83**; conversion `11.9312...` →
  **11.93**; box total `245.1598...` → **245.15**; final `99.8639...` →
  **99.86**.
- Counts: paper `7 × 1 / 2.5 = 2.8`; liner `7 × 2 / 2.5 = 5.6`.

## Change policy

1. Update this document and `src/shared/box-model-calculation.test.ts` with any
   formula change; keep the header comment in `box-model-calculation.ts`.
2. Bump `CALCULATION_VERSION` when a formula change alters stored results.
   Purchase Order snapshots carry the version beside their copied calculation so
   old documents stay explainable.
3. Recompute in Main at save time; renderer results are a live preview only.
