# AI notes

## What the student decided & did
- **Research question:** Given a patient's booking lead time and whether they received an SMS reminder, what is the probability they miss their appointment—and how many extra slots should a clinic overbook to keep overload risk under 5%?
- **Dataset:** `data/KaggleV2-May-2016.csv` (Medical Appointment No Shows, Vitória, Brazil, May 2016).
- **Pre-registered prior guess:** 75% sure overall no-shows are 20–25%, longer booking lead times increase no-shows, and SMS reminders cut no-show probability roughly in half.
- **Modeling & evaluation workflow:**
  - Clean invalid negative lead times and lock away a stratified 80/20 train/test split.
  - Fit Beta-Binomial posterior no-show probabilities conditioned on lead-time buckets (`0 days`, `1-7 days`, `8-30 days`, `30+ days`) and SMS status on the training set only, checking for Simpson's paradox.
  - Build a Binomial overbooking risk model to compute overload risk $P(\text{arrivals} > N)$ and expected empty slots.
  - Evaluate once on the locked 20% test set using Score ($\log_{10}$ likelihood), Brier score, and reliability calibration (average gap).
- **Review & verification:** Reviewed the running app visually, spotted chart label/legend clipping issues, and verified results and final pre-submission checks.

## AI tools used & what they did
- **Gemini:** Used for planning and review (structuring the workflow, checking statistical framing, and reviewing final deliverables).
- **Antigravity:** Used for coding, data analysis, and verification:
  - Wrote `scripts/01_clean_and_split.py` to remove 5 negative lead-time rows and create a deterministic stratified 80/20 split (`88,417` train / `22,105` locked test).
  - Wrote `scripts/02_train_analysis.py` to compute Beta(1, 1) -> Beta-Binomial posteriors on the training set only and identify Simpson's paradox between SMS reminders and lead time.
  - Wrote `scripts/03_evaluate_locked_test.py` to evaluate the Baseline, Naive SMS-only, and Stratified Beta-Binomial models once on the locked test set and export `app/clinic_data.json` (14.2 KB).
  - Built the interactive React app in `app/App.tsx`, `app/App.css`, and `app/overbookingMath.ts` with three sections (Prior Guess vs. Data & Simpson's Paradox, Interactive Overbooking Simulator, and Locked Test Calibration & "What Didn't Work").
  - Fixed chart layout and label spacing in `app/App.tsx` (moved Section 2 legend to top, added margins and centered Y-axis labels, and set `interval={0}` on Section 1's lead-time bucket X-axis).
  - Updated `SOURCES.md` and `AI-NOTES.md`, ran `node tools/check.mjs` and `npx vite build`, and performed the final pre-submission audit.
