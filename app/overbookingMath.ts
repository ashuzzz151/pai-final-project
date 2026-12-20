/**
 * Exact Binomial overbooking math in log-space so it stays numerically stable
 * for any clinic capacity N and extra booked slots k.
 *
 * Probabilistic story:
 *   Given M = N + k booked appointments, each patient arrives independently
 *   with probability q = 1 - p_no_show.
 *   Total arrivals A ~ Binomial(M, q).
 */

export interface OverbookingMetrics {
  capacityN: number;
  extraSlotsK: number;
  bookedM: number;
  noShowProb: number;
  showProb: number;
  overloadRisk: number;
  expectedEmptySlots: number;
  expectedBumpedPatients: number;
  expectedArrivals: number;
}

/** Compute exact Binomial(M, q) PMF array [P(A=0), ..., P(A=M)] via log-gamma. */
function logFactorial(n: number): number {
  let sum = 0;
  for (let i = 2; i <= n; i += 1) {
    sum += Math.log(i);
  }
  return sum;
}

export function binomialPmf(m: number, q: number): number[] {
  if (q <= 0) {
    return Array.from({length: m + 1}, (_, a) => (a === 0 ? 1 : 0));
  }
  if (q >= 1) {
    return Array.from({length: m + 1}, (_, a) => (a === m ? 1 : 0));
  }
  const logMFac = logFactorial(m);
  const logQ = Math.log(q);
  const logOneMinusQ = Math.log(1 - q);

  const pmf: number[] = new Array(m + 1);
  let logAFac = 0;
  let logMMinusAFac = logMFac;

  for (let a = 0; a <= m; a += 1) {
    if (a > 0) {
      logAFac += Math.log(a);
      logMMinusAFac -= Math.log(m - a + 1);
    }
    const logP = logMFac - logAFac - logMMinusAFac + a * logQ + (m - a) * logOneMinusQ;
    pmf[a] = Math.exp(logP);
  }
  return pmf;
}

export function computeOverbookingMetrics(
  capacityN: number,
  extraSlotsK: number,
  noShowProb: number,
): OverbookingMetrics {
  const bookedM = capacityN + extraSlotsK;
  const showProb = 1 - noShowProb;
  const pmf = binomialPmf(bookedM, showProb);

  let overloadRisk = 0;
  let expectedEmptySlots = 0;
  let expectedBumpedPatients = 0;

  for (let a = 0; a <= bookedM; a += 1) {
    const probA = pmf[a];
    if (a > capacityN) {
      overloadRisk += probA;
      expectedBumpedPatients += (a - capacityN) * probA;
    } else {
      expectedEmptySlots += (capacityN - a) * probA;
    }
  }

  return {
    capacityN,
    extraSlotsK,
    bookedM,
    noShowProb,
    showProb,
    overloadRisk,
    expectedEmptySlots,
    expectedBumpedPatients,
    expectedArrivals: bookedM * showProb,
  };
}

export function findSafeSweetSpot(
  capacityN: number,
  noShowProb: number,
  maxOverloadRisk = 0.05,
  maxSearchK = 35,
): number {
  let bestK = 0;
  for (let k = 0; k <= maxSearchK; k += 1) {
    const metrics = computeOverbookingMetrics(capacityN, k, noShowProb);
    if (metrics.overloadRisk < maxOverloadRisk) {
      bestK = k;
    } else {
      break;
    }
  }
  return bestK;
}
