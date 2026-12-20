# The SMS Paradox: Missed Appointments & Safe Clinic Overbooking

![The SMS Paradox: Safe Clinic Overbooking Thumbnail](./video-studio/out/thumbnail-6k.png)

[![Stanford Probability for AI](https://img.shields.io/badge/Stanford-Probability%20for%20AI-8C1515?style=flat-square)](https://online.stanford.edu/)
[![React + TypeScript](https://img.shields.io/badge/React-TypeScript%20%2B%20Vite-2563EB?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Remotion](https://img.shields.io/badge/Video-Remotion-0F172A?style=flat-square)](https://www.remotion.dev/)
[![Dataset CC0](https://img.shields.io/badge/Data-CC0%20Public%20Domain-10B981?style=flat-square)](https://www.kaggle.com/datasets/joniarroba/noshowappointments)

> **Research Question:** Given a patient's booking lead time and whether they received an SMS reminder, what is the probability they miss their appointment—and how many extra slots should a clinic overbook to keep overload risk under 5%?

Built as a final project for **Stanford's Probability for AI** course, this project analyzes **110,522 real medical appointments** (Vitória, Brazil, May 2016) using a stratified Beta-Binomial model and an exact Binomial overbooking simulator. It uncovers a textbook **Simpson's Paradox**, evaluates **once** on a locked 20% test set, and presents the results in both an **interactive React web app** and a **59-second animated Remotion video**.

---

## Key Highlights

- **Overall no-show rate:** **20.2%** (17,851 of 88,417 training appointments; 95% CI `[19.9%, 20.5%]`)
- **Simpson's Paradox uncovered:** Unstratified, SMS looks *harmful* (**27.6%** vs. **16.7%** no-shows). Once conditioned on booking lead time, SMS **reduces** no-shows in every multi-day bucket (by **6.4–7.3 percentage points** for 8+ day waits).
- **Safe overbooking sweet spot (N = 30, overall mix):** Booking **+3 extra slots** (33 total) keeps overload risk at **2.53%** (`< 5%` limit). At **+4 extra slots**, risk jumps to **6.66%**.
- **Locked test set calibration (n = 22,105):** Score ($\log_{10}$ likelihood) = **`-4333.31`**, Brier score = **`0.14678`**, weighted **average gap = `0.01%`** (`calibrated`).

---

## Video Explainer (59s)

A 60-second animated explainer built programmatically with **Remotion** walks through the problem, the Simpson's Paradox reveal, the interactive overbooking simulator, and locked test set calibration.

<!-- Replace the placeholder below with your GitHub Release link or drag-and-drop final-video-4k-max.mp4 into GitHub's README editor for an inline player! -->
> **Watch the Video Explainer:** *Upload `video-studio/out/final-video-4k-max.mp4` to a [GitHub Release](#) (or drag-and-drop it directly into the GitHub README editor so GitHub renders an inline `<video>` player).*

[![Watch Video Explainer Thumbnail](./video-studio/out/thumbnail-6k.png)](#video-explainer-59s)

---

## Pre-Registered Prior Guess vs. Actual Data

Before inspecting the dataset, I locked in three prior predictions (with 75% confidence):

| Prior Hypothesis (Before Looking) | What the Training Data Showed (`n = 88,417`) | Verdict |
| --- | --- | --- |
| Overall no-shows are **20%–25%** | **20.2%** (95% CI `[19.9%, 20.5%]`) | Confirmed |
| Longer booking lead times increase no-shows | **4.7%** (0 days) → **24.2%** (1–7d) → **31.7%** (8–30d) → **33.0%** (30+d) | Confirmed |
| SMS reminders cut no-shows roughly **in half** | **~18–20% relative reduction** (6.4–7.3 pp) for 8+ day waits; 0.6 pp for 1–7d | Partially right (smaller effect) |

### The Simpson's Paradox Reveal

Without conditioning on lead time, patients who received an SMS missed **27.6%** of visits versus **16.7%** without SMS—making SMS look harmful! The confounder is **same-day (0-day) walk-ins**, which make up **34.9%** of all visits, have only **4.7%** no-shows, and receive **0% SMS reminders**.

| Lead-Time Bucket | Share of Train | No SMS (n) | With SMS (n) | Difference |
| --- | ---: | ---: | ---: | ---: |
| **0 days** (same-day) | 34.9% | **4.65%** (30,851) | *n = 0* (no data) | — |
| **1–7 days** | 29.1% | **24.37%** (16,509) | **23.77%** (9,238) | `-0.60 pp` |
| **8–30 days** | 26.6% | **35.56%** (9,498) | **29.13%** (14,019) | `-6.43 pp` |
| **30+ days** | 9.4% | **37.53%** (3,174) | **30.21%** (5,128) | `-7.32 pp` |

---

## Probabilistic Models & Pipeline

```mermaid
flowchart LR
    A["Raw Kaggle CSV<br/>(110,527 rows)"] --> B["Clean Negative Lead Times<br/>(110,522 rows)"]
    B --> C["Stratified 80/20 Split"]
    C --> D["Training Set (88,417)<br/>Beta(1,1) → Beta-Binomial"]
    C --> E["Locked Test Set (22,105)<br/>Opened Once at End"]
    D --> F["Binomial Overbooking Simulator<br/>A ~ Binomial(N + k, 1 - p)"]
    D --> E
```

1. **No-Show Model (Beta-Binomial):** Each appointment in subgroup `(lead-time bucket, SMS status)` is an independent Bernoulli trial with unknown no-show probability $p_{b,s}$. Starting from a uniform $\text{Beta}(1, 1)$ prior, we update on the 88,417 training appointments to get exact posterior means and 95% credible intervals.
2. **Overbooking Risk Model (Binomial):** A clinic with capacity $N$ books $M = N + k$ appointments. Assuming each patient arrives independently with probability $q = 1 - p$, total arrivals follow $A \sim \text{Binomial}(N + k, q)$. Our TypeScript simulator computes exact log-space Binomial probabilities for overload risk $P(A > N)$, expected empty slots, and the maximum safe $k$ with risk `< 5%`.

---

## Locked Test Set Results (`n = 22,105`, Opened Once)

| Model | Score ($\log_{10}$ likelihood ↑) | Brier Score (↓) | Average Gap (↓) | Calibration Status |
| --- | ---: | ---: | ---: | --- |
| 1. Baseline (Overall 20.2%) | `-4829.08` | `0.16114` | `10.85%` | `underconfident` |
| 2. Naive SMS-Only (Confounded) | `-4755.05` | `0.15856` | `9.21%` | `underconfident` |
| **3. Stratified Beta-Binomial** | **`-4333.31`** | **`0.14678`** | **`0.01%`** | **`calibrated`** |

### What Didn't Work & Honest Uncertainty
- **Unstratified SMS analysis failed:** Ignoring lead time reversed the apparent effect of SMS reminders and hurt both Score and Brier score.
- **Prior SMS effect size was too optimistic:** SMS helped on multi-day bookings, but reduced no-shows by ~18–20% relative—not 50%.
- **Zero-data cell (`0 days | SMS = 1`):** With `n = 0` observations, the Beta(1, 1) posterior remains at 50.0% with a wide 95% CI `[2.5%, 97.6%]`.
- **Independence assumption:** Real-world shocks (heavy rain, transit strikes, holidays) can cause correlated no-shows that push true overload risk above 5%.

---

## Project Structure

```text
pai-final-project/
├── app/                          # Standalone React + TS web app (Stanford submission)
│   ├── App.tsx                   # 3-section interactive dashboard
│   ├── App.css                   # Clean accessible styles (>= 16px, high contrast)
│   ├── overbookingMath.ts        # Exact log-space Binomial overbooking calculator
│   └── clinic_data.json          # Compact summary JSON (14.2 KB)
├── scripts/                      # Reproducible Python 3.12 pipeline
│   ├── 01_clean_and_split.py     # Clean negative lead times & lock 80/20 split
│   ├── 02_train_analysis.py      # Beta-Binomial posteriors & Simpson's Paradox check
│   └── 03_evaluate_locked_test.py# One-time locked test evaluation & JSON export
├── video-studio/                 # Standalone Remotion video project (1920x1080, 30fps)
│   ├── src/                      # 4 animated scenes + Thumbnail still + captions
│   └── out/thumbnail-6k.png      # 16:9 project thumbnail
├── data/                         # train_summary.json (raw/split CSVs gitignored)
├── tools/check.mjs               # Stanford submission rule checker
├── SOURCES.md                    # Dataset citation & license
└── AI-NOTES.md                   # Transparent log of AI & human contributions
```

---

## Commands to Run Locally

### 1. Run the Interactive Web App
```powershell
npm install
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

### 2. Run the Stanford Rule Checks & Production Build
```powershell
node tools/check.mjs
npx vite build
```

### 3. Re-run the Python Analysis Pipeline *(Optional)*
Download `KaggleV2-May-2016.csv` from [Kaggle](https://www.kaggle.com/datasets/joniarroba/noshowappointments) into `data/`, then run:
```powershell
python scripts/01_clean_and_split.py
python scripts/02_train_analysis.py
python scripts/03_evaluate_locked_test.py
```

### 4. Preview & Render the Remotion Video *(Optional)*
Place `voiceover.wav` and `bgm.mp3` in `video-studio/public/`, then run:
```powershell
cd video-studio
npm install
npm start                                           # Interactive Remotion Studio preview
npx remotion render ClinicVideo out/final-video.mp4 # Render 1080p video
npx remotion still Thumbnail out/thumbnail.png      # Render 16:9 thumbnail
```

---

## Data Source & AI Transparency

- **Dataset:** Medical Appointment No Shows (Vitória, Brazil, May 2016) — [Kaggle Dataset](https://www.kaggle.com/datasets/joniarroba/noshowappointments), **CC0: Public Domain**. Full citation in [SOURCES.md](./SOURCES.md).
- **AI Transparency:** Following the course's [AI-POLICY.md](./AI-POLICY.md), all AI usage (**Gemini** for planning/review and **Antigravity** for coding, analysis, and verification) and my own decisions/verification are logged honestly in [AI-NOTES.md](./AI-NOTES.md).

---

## Author

**Ashutosh Kumar**  
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/ashuzzz151)
