"""
Step 1: Clean invalid lead times (negative days), create a stratified 80/20
train/test split, and lock the 20% test set aside.
"""
import csv
import random
from collections import defaultdict
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "data" / "KaggleV2-May-2016.csv"
TRAIN_CSV = ROOT / "data" / "train.csv"
TEST_CSV = ROOT / "data" / "locked_test.csv"

SEED = 42


def get_lead_bucket(days: int) -> str:
    if days == 0:
        return "0 days"
    if days <= 7:
        return "1-7 days"
    if days <= 30:
        return "8-30 days"
    return "30+ days"


def main() -> None:
    total_rows = 0
    invalid_lead_rows = 0
    cleaned_rows = []

    with RAW_CSV.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            total_rows += 1
            sched_date = datetime.strptime(row["ScheduledDay"][:10], "%Y-%m-%d").date()
            appt_date = datetime.strptime(row["AppointmentDay"][:10], "%Y-%m-%d").date()
            lead_days = (appt_date - sched_date).days
            if lead_days < 0:
                invalid_lead_rows += 1
                continue

            sms = int(row["SMS_received"])
            no_show = 1 if row["No-show"].strip() == "Yes" else 0
            bucket = get_lead_bucket(lead_days)
            cleaned_rows.append({
                "PatientId": row["PatientId"],
                "AppointmentID": row["AppointmentID"],
                "Gender": row["Gender"],
                "Age": row["Age"],
                "Neighbourhood": row["Neighbourhood"],
                "Scholarship": row["Scholarship"],
                "Hipertension": row["Hipertension"],
                "Diabetes": row["Diabetes"],
                "Alcoholism": row["Alcoholism"],
                "Handcap": row["Handcap"],
                "ScheduledDay": row["ScheduledDay"],
                "AppointmentDay": row["AppointmentDay"],
                "lead_days": str(lead_days),
                "lead_bucket": bucket,
                "SMS_received": str(sms),
                "no_show": str(no_show),
            })

    # Stratified 80/20 split by (lead_bucket, SMS_received, no_show)
    rng = random.Random(SEED)
    strata = defaultdict(list)
    for r in cleaned_rows:
        key = (r["lead_bucket"], r["SMS_received"], r["no_show"])
        strata[key].append(r)

    train_rows = []
    test_rows = []
    for key in sorted(strata.keys()):
        group = strata[key]
        rng.shuffle(group)
        n_test = round(len(group) * 0.20)
        test_rows.extend(group[:n_test])
        train_rows.extend(group[n_test:])

    rng.shuffle(train_rows)
    rng.shuffle(test_rows)

    fieldnames = list(cleaned_rows[0].keys())
    for path, rows in [(TRAIN_CSV, train_rows), (TEST_CSV, test_rows)]:
        with path.open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(rows)

    print(f"Total raw rows: {total_rows}")
    print(f"Removed negative lead time rows: {invalid_lead_rows}")
    print(f"Cleaned rows: {len(cleaned_rows)}")
    print(f"Train rows (80%): {len(train_rows)}")
    print(f"Locked test rows (20%): {len(test_rows)}")


if __name__ == "__main__":
    main()
