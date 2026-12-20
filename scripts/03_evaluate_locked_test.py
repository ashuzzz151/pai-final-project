"""
Step 3: Open the locked 20% test set ONCE at the end, evaluate:
  - Log10 likelihood (the course's "Score", higher is better)
  - Brier score (lower is better)
  - Reliability calibration (bins, average gap, calibrated/overconfident/underconfident)
  - Compare Baseline (overall), Naive SMS-only, and Stratified Beta-Binomial models
  - Export compact summary JSON to app/clinic_data.json
"""
import csv
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEST_CSV = ROOT / "data" / "locked_test.csv"
TRAIN_SUMMARY_JSON = ROOT / "data" / "train_summary.json"
APP_DATA_JSON = ROOT / "app" / "clinic_data.json"

BUCKETS = ["0 days", "1-7 days", "8-30 days", "30+ days"]


def evaluate_predictions(rows: list[dict], pred_fn) -> dict:
    n = len(rows)
    log10_lik = 0.0
    brier_sum = 0.0
    bins = defaultdict(lambda: [0, 0, 0.0])  # key -> [n, sum_y, sum_p]

    for r in rows:
        y = int(r["no_show"])
        p = pred_fn(r)
        p_clipped = min(1.0 - 1e-12, max(1e-12, p))
        log10_lik += math.log10(p_clipped) if y == 1 else math.log10(1.0 - p_clipped)
        brier_sum += (p - y) ** 2
        key = f"{r['lead_bucket']}|sms={r['SMS_received']}"
        bins[key][0] += 1
        bins[key][1] += y
        bins[key][2] += p

    # Calibration across the 7 populated (lead_bucket, SMS) subgroups
    cal_bins = []
    weighted_abs_gap = 0.0
    for b in BUCKETS:
        for sms in [0, 1]:
            key = f"{b}|sms={sms}"
            cnt, sum_y, sum_p = bins[key]
            if cnt == 0:
                continue
            pred_mean = sum_p / cnt
            obs_rate = sum_y / cnt
            gap = abs(pred_mean - obs_rate)
            weighted_abs_gap += cnt * gap
            cal_bins.append({
                "key": key,
                "label": f"{b}, {'SMS' if sms == 1 else 'No SMS'}",
                "lead_bucket": b,
                "sms_received": sms,
                "n": cnt,
                "observed_no_shows": sum_y,
                "predicted_prob": round(pred_mean, 5),
                "observed_rate": round(obs_rate, 5),
                "gap": round(gap, 5),
            })

    avg_gap = weighted_abs_gap / n
    # Determine calibration status using a 0.01 (1 percentage point) threshold
    if avg_gap < 0.01:
        cal_status = "calibrated"
    else:
        # Check if extreme predictions are systematically too far from 0.5
        signed_extremeness = sum(
            c["n"] * ((c["predicted_prob"] - c["observed_rate"]) if c["predicted_prob"] >= 0.5 else (c["observed_rate"] - c["predicted_prob"]))
            for c in cal_bins
        ) / n
        cal_status = "overconfident" if signed_extremeness > 0 else "underconfident"

    return {
        "n": n,
        "log10_likelihood": round(log10_lik, 2),
        "mean_log10_likelihood": round(log10_lik / n, 5),
        "brier_score": round(brier_sum / n, 5),
        "average_gap": round(avg_gap, 5),
        "calibration_status": cal_status,
        "calibration_bins": cal_bins,
    }


def main() -> None:
    train_summary = json.loads(TRAIN_SUMMARY_JSON.read_text(encoding="utf-8"))

    test_rows = []
    with TEST_CSV.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            test_rows.append(row)

    p_overall = train_summary["overall"]["posterior_mean"]
    p_sms = {
        "0": train_summary["sms_unstratified"]["0"]["posterior_mean"],
        "1": train_summary["sms_unstratified"]["1"]["posterior_mean"],
    }
    p_cells = {
        k: v["posterior_mean"]
        for k, v in train_summary["cells"].items()
    }

    eval_overall = evaluate_predictions(test_rows, lambda r: p_overall)
    eval_sms_naive = evaluate_predictions(test_rows, lambda r: p_sms[r["SMS_received"]])
    eval_stratified = evaluate_predictions(
        test_rows,
        lambda r: p_cells[f"{r['lead_bucket']}|sms={r['SMS_received']}"],
    )

    print(f"=== LOCKED TEST SET EVALUATION (n = {len(test_rows)}) ===")
    for name, res in [
        ("1. Baseline (Overall Rate)", eval_overall),
        ("2. Naive SMS-Only (Confounded)", eval_sms_naive),
        ("3. Stratified Beta-Binomial (Lead Bucket x SMS)", eval_stratified),
    ]:
        print(
            f"{name:48s} | Score (log10): {res['log10_likelihood']:10.2f} "
            f"| Brier: {res['brier_score']:.5f} "
            f"| Avg Gap: {res['average_gap']*100:.2f}% ({res['calibration_status']})"
        )

    print("\n--- Stratified Model Calibration Bins (Locked Test Set) ---")
    for c in eval_stratified["calibration_bins"]:
        print(
            f"{c['label']:20s} | n={c['n']:5d} | Pred={c['predicted_prob']*100:5.2f}% "
            f"| Obs={c['observed_rate']*100:5.2f}% | Gap={c['gap']*100:4.2f}%"
        )

    # Compact export for the React app
    app_payload = {
        "dataset": {
            "name": "Medical Appointment No Shows (Vitória, Brazil, May 2016)",
            "source_url": "https://www.kaggle.com/datasets/joniarroba/noshowappointments",
            "license": "CC0: Public Domain",
            "raw_rows": 110527,
            "removed_negative_lead_days": 5,
            "cleaned_rows": 110522,
            "train_rows": train_summary["train_n"],
            "test_rows": len(test_rows),
        },
        "prior_guess": {
            "confidence_pct": 75,
            "overall_range": [0.20, 0.25],
            "lead_time_direction": "Longer booking lead times increase no-shows",
            "sms_effect": "SMS reminders cut no-show probability roughly in half",
        },
        "train": {
            "overall": train_summary["overall"],
            "sms_unstratified": train_summary["sms_unstratified"],
            "buckets": train_summary["buckets"],
            "cells": train_summary["cells"],
        },
        "test_evaluation": {
            "baseline_overall": eval_overall,
            "naive_sms_only": eval_sms_naive,
            "stratified_beta_binomial": eval_stratified,
        },
    }

    APP_DATA_JSON.write_text(json.dumps(app_payload, indent=2), encoding="utf-8")
    size_kb = APP_DATA_JSON.stat().st_size / 1024
    print(f"\nWrote {APP_DATA_JSON} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
