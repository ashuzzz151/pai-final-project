// Exact numbers from app/clinic_data.json (Vitória, Brazil, May 2016)
// Raw: 110,527 | Removed negative lead times: 5 | Cleaned: 110,522
// Train (80%): 88,417 | Locked Test (20%): 22,105

export const FPS = 30;
export const TOTAL_FRAMES = 1761; // Matches voiceover.wav (58.680s at 30fps, <= 1800)

export const DATASET_STATS = {
  cleanedRows: 110522,
  trainRows: 88417,
  testRows: 22105,
  overallNoShowPct: 20.2,
  avgCalibrationGapPct: 0.01,
  stratifiedBrier: 0.14678,
  stratifiedScore: -4333.31,
};

export const UNSTRATIFIED_SMS = [
  {label: 'No SMS', pct: 16.7, n: '60,032'},
  {label: 'Received SMS', pct: 27.6, n: '28,385'},
];

export const SAME_DAY_WALKIN = {
  label: '0-Day Walk-Ins',
  noShowPct: 4.7,
  smsRatePct: 0,
  sharePct: 34.9,
  n: '30,851',
};

export const STRATIFIED_BUCKETS = [
  {bucket: '1–7 days', noSmsPct: 24.4, smsPct: 23.8, diff: '-0.6 pp'},
  {bucket: '8–30 days', noSmsPct: 35.6, smsPct: 29.1, diff: '-6.4 pp'},
  {bucket: '30+ days', noSmsPct: 37.5, smsPct: 30.2, diff: '-7.3 pp'},
];

// Exact Binomial overload curve for N = 30, p_no_show = 0.2019023
export const OVERBOOKING_CURVE: Array<{k: number; overloadPct: number; emptySlots: number}> = [
  {k: 0, overloadPct: 0.0, emptySlots: 6.06},
  {k: 1, overloadPct: 0.09, emptySlots: 5.26},
  {k: 2, overloadPct: 0.67, emptySlots: 4.47},
  {k: 3, overloadPct: 2.53, emptySlots: 3.69},
  {k: 4, overloadPct: 6.66, emptySlots: 2.96},
  {k: 5, overloadPct: 13.75, emptySlots: 2.28},
  {k: 6, overloadPct: 23.77, emptySlots: 1.7},
  {k: 7, overloadPct: 35.9, emptySlots: 1.21},
  {k: 8, overloadPct: 48.86, emptySlots: 0.83},
  {k: 9, overloadPct: 61.28, emptySlots: 0.54},
  {k: 10, overloadPct: 72.15, emptySlots: 0.34},
  {k: 11, overloadPct: 80.93, emptySlots: 0.21},
  {k: 12, overloadPct: 87.53, emptySlots: 0.12},
  {k: 13, overloadPct: 92.2, emptySlots: 0.07},
  {k: 14, overloadPct: 95.32, emptySlots: 0.04},
  {k: 15, overloadPct: 97.29, emptySlots: 0.02},
  {k: 16, overloadPct: 98.49, emptySlots: 0.01},
];

// Locked test set calibration bins (n = 22,105)
export const CALIBRATION_BINS = [
  {label: '0d, No SMS', predicted: 4.65, observed: 4.64, n: 7712},
  {label: '1–7d, SMS', predicted: 23.77, observed: 23.77, n: 2310},
  {label: '1–7d, No SMS', predicted: 24.37, observed: 24.37, n: 4128},
  {label: '8–30d, SMS', predicted: 29.13, observed: 29.13, n: 3505},
  {label: '30+d, SMS', predicted: 30.21, observed: 30.19, n: 1282},
  {label: '8–30d, No SMS', predicted: 35.56, observed: 35.55, n: 2374},
  {label: '30+d, No SMS', predicted: 37.53, observed: 37.53, n: 794},
];
