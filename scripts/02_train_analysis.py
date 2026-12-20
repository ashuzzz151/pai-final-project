"""
Step 2: On the 80% training set ONLY, compute Beta-Binomial posterior no-show
probabilities conditioned on lead-time buckets (0 days, 1-7 days, 8-30 days,
30+ days) and SMS status. Check for Simpson's paradox / confounding between
SMS and lead time.
"""
import csv
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TRAIN_CSV = ROOT / "data" / "train.csv"
TRAIN_SUMMARY_JSON = ROOT / "data" / "train_summary.json"

BUCKETS = ["0 days", "1-7 days", "8-30 days", "30+ days"]


def beta_cdf(x: float, a: float, b: float, steps: int = 400) -> float:
    """Numerical integration (Simpson's rule) of Beta(a, b) PDF from 0 to x."""
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    log_norm = math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b)
    h = x / steps
    total = 0.0
    for i in range(steps + 1):
        t = i * h
        if t <= 0.0 or t >= 1.0:
            val = 0.0
        else:
            val = math.exp(log_norm + (a - 1.0) * math.log(t) + (b - 1.0) * math.log(1.0 - t))
        weight = 1.0 if (i == 0 or i == steps) else (4.0 if i % 2 == 1 else 2.0)
        total += weight * val
    return min(1.0, max(0.0, (h / 3.0) * total))


def beta_quantile(q: float, a: float, b: float) -> float:
    """Find x in [0, 1] such that Beta(a, b) CDF(x) = q using bisection."""
    # Narrow bracket around mean +/- 6 std for speed & precision
    mean = a / (a + b)
    std = math.sqrt((a * b) / ((a + b) ** 2 * (a + b + 1.0)))
    lo = max(0.0, mean - 8.0 * std)
    hi = min(1.0, mean + 8.0 * std)
    for _ in range(50):
        mid = 0.5 * (lo + hi)
        if beta_cdf(mid, a, b) < q:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def beta_posterior_stats(k: int, n: int, alpha_prior: float = 1.0, beta_prior: float = 1.0) -> dict:
    alpha = alpha_prior + k
    beta = beta_prior + (n - k)
    mean = alpha / (alpha + beta)
    ci_low = beta_quantile(0.025, alpha, beta)
    ci_high = beta_quantile(0.975, alpha, beta)
    return {
        "n": n,
        "no_shows": k,
        "shows": n - k,
        "raw_rate": (k / n) if n > 0 else 0.0,
        "alpha": alpha,
        "beta": beta,
        "posterior_mean": mean,
        "ci_95_low": ci_low,
        "ci_95_high": ci_high,
    }


def main() -> None:
    overall_n = 0
    overall_k = 0
    by_sms = defaultdict(lambda: [0, 0])  # sms -> [n, k]
    by_bucket = defaultdict(lambda: [0, 0])  # bucket -> [n, k]
    by_cell = defaultdict(lambda: [0, 0])  # (bucket, sms) -> [n, k]

    with TRAIN_CSV.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            bucket = row["lead_bucket"]
            sms = int(row["SMS_received"])
            y = int(row["no_show"])
            overall_n += 1
            overall_k += y
            by_sms[sms][0] += 1
            by_sms[sms][1] += y
            by_bucket[bucket][0] += 1
            by_bucket[bucket][1] += y
            by_cell[(bucket, sms)][0] += 1
            by_cell[(bucket, sms)][1] += y

    overall = beta_posterior_stats(overall_k, overall_n)
    sms_unstratified = {
        str(sms): beta_posterior_stats(by_sms[sms][1], by_sms[sms][0])
        for sms in [0, 1]
    }
    bucket_summary = {
        b: {
            **beta_posterior_stats(by_bucket[b][1], by_bucket[b][0]),
            "share": by_bucket[b][0] / overall_n,
            "sms_rate": by_cell[(b, 1)][0] / by_bucket[b][0] if by_bucket[b][0] > 0 else 0.0,
        }
        for b in BUCKETS
    }
    cells = {}
    for b in BUCKETS:
        for sms in [0, 1]:
            n, k = by_cell[(b, sms)]
            cells[f"{b}|sms={sms}"] = {
                "lead_bucket": b,
                "sms_received": sms,
                "share_of_train": n / overall_n,
                **beta_posterior_stats(k, n),
            }

    summary = {
        "train_n": overall_n,
        "overall": overall,
        "sms_unstratified": sms_unstratified,
        "buckets": bucket_summary,
        "cells": cells,
    }
    TRAIN_SUMMARY_JSON.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(f"=== TRAINING SET (n = {overall_n}) ===")
    print(f"Overall no-show: {overall['no_shows']}/{overall['n']} = {overall['posterior_mean']:.4f} "
          f"(95% CI [{overall['ci_95_low']:.4f}, {overall['ci_95_high']:.4f}])")
    print("\n--- Unstratified SMS (Simpson's Paradox check) ---")
    for sms in [0, 1]:
        s = sms_unstratified[str(sms)]
        print(f"SMS={sms}: {s['no_shows']}/{s['n']} = {s['posterior_mean']:.4f} "
              f"(95% CI [{s['ci_95_low']:.4f}, {s['ci_95_high']:.4f}])")

    print("\n--- By Lead Time Bucket ---")
    for b in BUCKETS:
        bs = bucket_summary[b]
        print(f"{b:10s}: n={bs['n']:5d} ({bs['share']*100:5.1f}%), SMS rate={bs['sms_rate']*100:5.1f}%, "
              f"no-show={bs['posterior_mean']*100:5.2f}%")

    print("\n--- Stratified Cells (Lead Bucket x SMS) ---")
    for b in BUCKETS:
        for sms in [0, 1]:
            c = cells[f"{b}|sms={sms}"]
            print(f"{b:10s} | SMS={sms}: n={c['n']:5d}, no-show={c['posterior_mean']*100:5.2f}% "
                  f"(95% CI [{c['ci_95_low']*100:5.2f}%, {c['ci_95_high']*100:5.2f}%])")


if __name__ == "__main__":
    main()
