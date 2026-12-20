import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {FaCalendarCheck, FaExclamationTriangle, FaSlidersH} from 'react-icons/fa';
import './App.css';
import clinicData from './clinic_data.json';
import {computeOverbookingMetrics, findSafeSweetSpot} from './overbookingMath';

const BUCKETS = ['0 days', '1-7 days', '8-30 days', '30+ days'] as const;

interface MixPreset {
  id: string;
  label: string;
  noShowProb: number;
  description: string;
}

const MIX_PRESETS: MixPreset[] = [
  {
    id: 'overall',
    label: 'Clinic Overall Mix (20.2% no-show)',
    noShowProb: clinicData.train.overall.posterior_mean,
    description: 'Matches the full training clinic mix (35% same-day, 65% advance bookings).',
  },
  {
    id: 'sameday_heavy',
    label: 'Same-Day Heavy Mix (10.0% no-show)',
    noShowProb: 0.1,
    description: 'Walk-in or urgent-care clinic with mostly same-day bookings.',
  },
  {
    id: 'long_wait_sms',
    label: 'Long Wait (30+ days) + SMS (30.2% no-show)',
    noShowProb: clinicData.train.cells['30+ days|sms=1'].posterior_mean,
    description: 'Specialty clinic booking a month ahead with SMS reminders.',
  },
  {
    id: 'long_wait_no_sms',
    label: 'Long Wait (30+ days), No SMS (37.5% no-show)',
    noShowProb: clinicData.train.cells['30+ days|sms=0'].posterior_mean,
    description: 'Specialty clinic booking a month ahead without SMS reminders.',
  },
  {
    id: 'custom',
    label: 'Custom No-Show Rate',
    noShowProb: 0.2,
    description: 'Set any custom subgroup no-show probability with the parameter slider.',
  },
];

function pct(x: number, digits = 1): string {
  return `${(x * 100).toFixed(digits)}%`;
}

export default function App() {
  // Simulator parameters
  const [capacityN, setCapacityN] = useState<number>(30);
  const [extraSlotsK, setExtraSlotsK] = useState<number>(4);
  const [mixId, setMixId] = useState<string>('overall');
  const [customNoShowPct, setCustomNoShowPct] = useState<number>(20);

  const activeNoShowProb = useMemo(() => {
    if (mixId === 'custom') {
      return customNoShowPct / 100;
    }
    const found = MIX_PRESETS.find(m => m.id === mixId);
    return found ? found.noShowProb : clinicData.train.overall.posterior_mean;
  }, [mixId, customNoShowPct]);

  const simMetrics = useMemo(
    () => computeOverbookingMetrics(capacityN, extraSlotsK, activeNoShowProb),
    [capacityN, extraSlotsK, activeNoShowProb],
  );

  const sweetSpotK = useMemo(
    () => findSafeSweetSpot(capacityN, activeNoShowProb, 0.05, 35),
    [capacityN, activeNoShowProb],
  );

  const riskCurveData = useMemo(() => {
    const maxK = Math.max(16, sweetSpotK + 6, extraSlotsK + 2);
    return Array.from({length: maxK + 1}, (_, k) => {
      const m = computeOverbookingMetrics(capacityN, k, activeNoShowProb);
      return {
        k,
        overloadPct: Number((m.overloadRisk * 100).toFixed(2)),
        emptySlots: Number(m.expectedEmptySlots.toFixed(2)),
      };
    });
  }, [capacityN, activeNoShowProb, sweetSpotK, extraSlotsK]);

  // Section 1 chart data: Unstratified SMS vs Stratified by Lead Bucket
  const unstratifiedChartData = [
    {
      group: 'No SMS (n=60,032)',
      noShowPct: Number((clinicData.train.sms_unstratified['0'].posterior_mean * 100).toFixed(2)),
    },
    {
      group: 'Received SMS (n=28,385)',
      noShowPct: Number((clinicData.train.sms_unstratified['1'].posterior_mean * 100).toFixed(2)),
    },
  ];

  const stratifiedChartData = BUCKETS.map(b => {
    const noSms = clinicData.train.cells[`${b}|sms=0` as keyof typeof clinicData.train.cells];
    const withSms = clinicData.train.cells[`${b}|sms=1` as keyof typeof clinicData.train.cells];
    return {
      bucket: b,
      noSmsPct: Number((noSms.posterior_mean * 100).toFixed(2)),
      withSmsPct: withSms.n > 0 ? Number((withSms.posterior_mean * 100).toFixed(2)) : null,
      noSmsN: noSms.n,
      withSmsN: withSms.n,
    };
  });

  // Section 3 calibration data on locked test set
  const calBins = clinicData.test_evaluation.stratified_beta_binomial.calibration_bins.map(bin => ({
    label: bin.label,
    predictedPct: Number((bin.predicted_prob * 100).toFixed(2)),
    observedPct: Number((bin.observed_rate * 100).toFixed(2)),
    n: bin.n,
    gapPct: Number((bin.gap * 100).toFixed(2)),
  }));

  const diagLine = [
    {predictedPct: 0, observedPct: 0},
    {predictedPct: 42, observedPct: 42},
  ];

  const defaultSweetSpot30 = findSafeSweetSpot(30, clinicData.train.overall.posterior_mean, 0.05, 35);

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">Stanford Probability for AI — Final Project</p>
        <h1>Missed Appointments &amp; Safe Clinic Overbooking</h1>
        <p className="lead">
          <strong>Question:</strong> Given a patient&apos;s booking lead time and whether they received an SMS
          reminder, what is the probability they miss their appointment—and how many extra slots should a clinic
          overbook to keep overload risk under 5%?
        </p>

        <div className="story-box">
          <h3>Probabilistic Story &amp; Parameters</h3>
          <p>
            <strong>1. No-Show Model (Beta-Binomial):</strong> Each appointment in subgroup (lead-time bucket, SMS
            status) is an independent Bernoulli trial with an unknown no-show probability parameter{' '}
            <em>p</em>. Starting from a uniform Beta(1, 1) prior (1 prior no-show, 1 prior arrival), we update{' '}
            <em>p</em> using the 88,417 training appointments—yielding a posterior mean and 95% credible interval for
            each subgroup.
          </p>
          <p style={{marginBottom: 0}}>
            <strong>2. Overbooking Model (Binomial Arrivals):</strong> A clinic with capacity <em>N</em> books{' '}
            <em>N + k</em> slots. Each booked patient arrives independently with probability <em>q = 1 &minus; p</em>,
            so total arrivals follow a Binomial(<em>N + k</em>, <em>q</em>) distribution. We lock away 20% of the
            cleaned data (22,105 rows) as a <strong>locked test set</strong> and open it once at the end.
          </p>
        </div>

        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Overall No-Show (Train)</div>
            <div className="kpi-value">{pct(clinicData.train.overall.posterior_mean)}</div>
            <div className="kpi-note">17,851 of 88,417 appointments</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Lead Time Effect</div>
            <div className="kpi-value">4.7% &rarr; 33.0%</div>
            <div className="kpi-note">0 days vs. 30+ days wait</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Safe Overbooking (N = 30)</div>
            <div className="kpi-value">+{defaultSweetSpot30} extra slots</div>
            <div className="kpi-note">Keeps overload risk under 5%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Locked Test Calibration</div>
            <div className="kpi-value">0.01% avg gap</div>
            <div className="kpi-note">Status: calibrated (n = 22,105)</div>
          </div>
        </div>
      </header>

      {/* SECTION 1 */}
      <section className="section" aria-labelledby="sec1-title">
        <h2 id="sec1-title">1. My Prior Guess vs. What the Data Actually Showed</h2>
        <p>
          Before looking at the data, I recorded three predictions with 75% confidence. Here is how they held up on the
          80% training set (88,417 appointments, after removing 5 rows with invalid negative lead times).
        </p>

        <div className="prior-grid">
          <div className="prior-card">
            <span className="badge badge-match">Confirmed</span>
            <h3>Overall No-Shows: 20–25%</h3>
            <p>
              <strong>My guess:</strong> 20% to 25% overall.
            </p>
            <p style={{marginBottom: 0}}>
              <strong>Training data:</strong> <strong>20.2%</strong> (95% CI [19.9%, 20.5%]). Right at the lower edge of
              my prior range.
            </p>
          </div>

          <div className="prior-card">
            <span className="badge badge-match">Confirmed</span>
            <h3>Longer Lead Time Increases No-Shows</h3>
            <p>
              <strong>My guess:</strong> Longer waits lead to more missed visits.
            </p>
            <p style={{marginBottom: 0}}>
              <strong>Training data:</strong> Massive jump from <strong>4.7%</strong> (0 days) to{' '}
              <strong>24.2%</strong> (1–7 days), <strong>31.7%</strong> (8–30 days), and <strong>33.0%</strong> (30+
              days).
            </p>
          </div>

          <div className="prior-card">
            <span className="badge badge-surprise">Simpson&apos;s Paradox!</span>
            <h3>SMS Cuts No-Shows in Half?</h3>
            <p>
              <strong>My guess:</strong> SMS reminders cut no-show probability by ~50%.
            </p>
            <p style={{marginBottom: 0}}>
              <strong>Training data:</strong> Unstratified, SMS=1 looks <em>worse</em> (27.6% vs 16.7%)! Once we
              condition on lead time, SMS reduces no-shows by <strong>~18–20% relative</strong> (6–7 percentage points)
              for 8+ day waits—helpful, not half.
            </p>
          </div>
        </div>

        <div className="two-col">
          <div className="chart-box">
            <h3>The Trap: Unstratified SMS Comparison</h3>
            <p>
              Without conditioning on lead time, patients who received an SMS missed <strong>27.6%</strong> of visits vs.{' '}
              <strong>16.7%</strong> without SMS. Why? Same-day appointments (34.9% of all visits) have only 4.7%
              no-shows and <strong>0% SMS reminders</strong>!
            </p>
            <div role="img" aria-label="Bar chart showing unstratified SMS no-show rates: 16.7% for No SMS and 27.6% for Received SMS" style={{width: '100%', height: 260}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unstratifiedChartData} margin={{top: 10, right: 16, bottom: 20, left: 8}}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="group" tick={{fontSize: 14}} />
                  <YAxis domain={[0, 40]} unit="%" tick={{fontSize: 14}} />
                  <Tooltip formatter={(val: number) => `${val}%`} />
                  <Bar dataKey="noShowPct" name="No-Show Rate (%)" fill="#b45309" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-box">
            <h3>The Reveal: Conditioned on Lead-Time Bucket</h3>
            <p>
              Inside every multi-day bucket, SMS helps—especially for 8–30 days (35.6% &rarr; 29.1%) and 30+ days
              (37.5% &rarr; 30.2%). Notice 0 days has no SMS=1 bar because <em>n = 0</em>.
            </p>
            <div role="img" aria-label="Grouped bar chart comparing No SMS versus SMS no-show rates across four lead-time buckets" style={{width: '100%', height: 260}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stratifiedChartData} margin={{top: 10, right: 16, bottom: 20, left: 8}}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bucket" interval={0} tick={{fontSize: 14}} />
                  <YAxis domain={[0, 42]} unit="%" tick={{fontSize: 14}} />
                  <Tooltip formatter={(val: number) => `${val}%`} />
                  <Legend wrapperStyle={{fontSize: 14}} />
                  <Bar dataKey="noSmsPct" name="No SMS" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="withSmsPct" name="Received SMS" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 */}
      <section className="section" aria-labelledby="sec2-title">
        <h2 id="sec2-title">
          <FaSlidersH aria-hidden="true" style={{marginRight: 8}} />
          2. Interactive Clinic Overbooking Simulator
        </h2>
        <p>
          Adjust the model parameters below—clinic capacity <strong>N</strong>, extra overbooked slots{' '}
          <strong>k</strong>, and the patient mix&apos;s no-show probability—to see the exact Binomial overload risk{' '}
          <em>P(arrivals &gt; N)</em> and expected empty slots.
        </p>

        <div className="controls-grid">
          <div className="control-group">
            <label htmlFor="capacity-slider">Clinic Capacity (N slots): {capacityN}</label>
            <input
              id="capacity-slider"
              type="range"
              min={5}
              max={80}
              step={1}
              value={capacityN}
              onChange={e => setCapacityN(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <label htmlFor="extra-slider">Extra Overbooked Slots (k): +{extraSlotsK} (Total {capacityN + extraSlotsK})</label>
            <input
              id="extra-slider"
              type="range"
              min={0}
              max={25}
              step={1}
              value={extraSlotsK}
              onChange={e => setExtraSlotsK(Number(e.target.value))}
            />
          </div>

          <div className="control-group">
            <label htmlFor="mix-select">Patient Mix Parameter</label>
            <select id="mix-select" value={mixId} onChange={e => setMixId(e.target.value)}>
              {MIX_PRESETS.map(preset => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          {mixId === 'custom' && (
            <div className="control-group">
              <label htmlFor="custom-noshow">Custom No-Show Rate: {customNoShowPct}%</label>
              <input
                id="custom-noshow"
                type="range"
                min={2}
                max={50}
                step={1}
                value={customNoShowPct}
                onChange={e => setCustomNoShowPct(Number(e.target.value))}
              />
            </div>
          )}
        </div>

        <div style={{display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 16}}>
          <button type="button" className="btn" onClick={() => setExtraSlotsK(sweetSpotK)}>
            <FaCalendarCheck aria-hidden="true" />
            Set k to Safe Sweet Spot (+{sweetSpotK} slots)
          </button>
          <span className={simMetrics.overloadRisk < 0.05 ? 'badge badge-safe' : 'badge badge-risk'}>
            {simMetrics.overloadRisk < 0.05
              ? `Safe: Overload risk ${(simMetrics.overloadRisk * 100).toFixed(2)}% (< 5%)`
              : `Warning: Overload risk ${(simMetrics.overloadRisk * 100).toFixed(2)}% (>= 5%)`}
          </span>
        </div>

        <div className="kpi-grid" style={{marginBottom: 20}}>
          <div className="kpi-card">
            <div className="kpi-label">Overload Risk P(A &gt; N)</div>
            <div className="kpi-value">{(simMetrics.overloadRisk * 100).toFixed(2)}%</div>
            <div className="kpi-note">Target: under 5.00%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Safe Sweet Spot (max k &lt; 5%)</div>
            <div className="kpi-value">+{sweetSpotK} slots</div>
            <div className="kpi-note">Book {capacityN + sweetSpotK} for {capacityN} capacity</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Expected Empty Slots</div>
            <div className="kpi-value">{simMetrics.expectedEmptySlots.toFixed(2)}</div>
            <div className="kpi-note">Avg unused capacity per session</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Expected Bumped Patients</div>
            <div className="kpi-value">{simMetrics.expectedBumpedPatients.toFixed(2)}</div>
            <div className="kpi-note">Avg arrivals above N</div>
          </div>
        </div>

        <div className="chart-box">
          <h3>Overload Risk Curve &amp; Expected Empty Slots (N = {capacityN}, No-Show = {pct(activeNoShowProb)})</h3>
          <div role="img" aria-label="Line chart of overload risk percentage and expected empty slots as extra booked slots k increases" style={{width: '100%', height: 310}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={riskCurveData} margin={{top: 24, right: 36, bottom: 32, left: 20}}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="k"
                  label={{value: 'Extra overbooked slots (k)', position: 'insideBottom', offset: -16, fontSize: 15}}
                  tick={{fontSize: 14}}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, 100]}
                  unit="%"
                  label={{
                    value: 'Overload risk (%)',
                    angle: -90,
                    position: 'insideLeft',
                    style: {textAnchor: 'middle'},
                    fontSize: 14,
                  }}
                  tick={{fontSize: 14}}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  label={{
                    value: 'Expected empty slots',
                    angle: 90,
                    position: 'insideRight',
                    style: {textAnchor: 'middle'},
                    fontSize: 14,
                  }}
                  tick={{fontSize: 14}}
                />
                <Tooltip />
                <Legend verticalAlign="top" wrapperStyle={{fontSize: 14, paddingBottom: 12}} />
                <ReferenceLine yAxisId="left" y={5} stroke="#b91c1c" strokeDasharray="4 4" label="5% limit" />
                <ReferenceLine yAxisId="left" x={extraSlotsK} stroke="#0f766e" strokeWidth={2} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="overloadPct"
                  name="Overload Risk (%)"
                  stroke="#b91c1c"
                  strokeWidth={3}
                  dot={{r: 3}}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="emptySlots"
                  name="Expected Empty Slots"
                  stroke="#1d4ed8"
                  strokeWidth={3}
                  dot={{r: 3}}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* SECTION 3 */}
      <section className="section" aria-labelledby="sec3-title">
        <h2 id="sec3-title">3. Locked Test Set Calibration &amp; &ldquo;What Didn&apos;t Work&rdquo;</h2>
        <p>
          We opened the locked 20% test set (<strong>22,105</strong> unseen appointments) <strong>once</strong> at the
          end. Here is how each model scored using <strong>Score</strong> (log&#8321;&#8320; likelihood, higher is
          better), <strong>Brier score</strong> (average squared probability error, lower is better), and{' '}
          <strong>average gap</strong> (weighted average difference between predicted probability and observed rate).
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th>Score (log&#8321;&#8320; likelihood)</th>
                <th>Brier Score</th>
                <th>Average Gap</th>
                <th>Calibration</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>1. Baseline (Overall 20.2%)</td>
                <td>{clinicData.test_evaluation.baseline_overall.log10_likelihood.toFixed(2)}</td>
                <td>{clinicData.test_evaluation.baseline_overall.brier_score.toFixed(5)}</td>
                <td>{(clinicData.test_evaluation.baseline_overall.average_gap * 100).toFixed(2)}%</td>
                <td>{clinicData.test_evaluation.baseline_overall.calibration_status}</td>
              </tr>
              <tr>
                <td>2. Naive SMS-Only (Confounded)</td>
                <td>{clinicData.test_evaluation.naive_sms_only.log10_likelihood.toFixed(2)}</td>
                <td>{clinicData.test_evaluation.naive_sms_only.brier_score.toFixed(5)}</td>
                <td>{(clinicData.test_evaluation.naive_sms_only.average_gap * 100).toFixed(2)}%</td>
                <td>{clinicData.test_evaluation.naive_sms_only.calibration_status}</td>
              </tr>
              <tr>
                <td>
                  <strong>3. Stratified Beta-Binomial (Lead Bucket &times; SMS)</strong>
                </td>
                <td>
                  <strong>{clinicData.test_evaluation.stratified_beta_binomial.log10_likelihood.toFixed(2)}</strong>
                </td>
                <td>
                  <strong>{clinicData.test_evaluation.stratified_beta_binomial.brier_score.toFixed(5)}</strong>
                </td>
                <td>
                  <strong>{(clinicData.test_evaluation.stratified_beta_binomial.average_gap * 100).toFixed(2)}%</strong>
                </td>
                <td>
                  <strong>{clinicData.test_evaluation.stratified_beta_binomial.calibration_status}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="chart-box">
          <h3>Reliability Calibration on Locked Test Set (n = 22,105)</h3>
          <p>
            Every subgroup&apos;s predicted no-show probability lands right on the diagonal (maximum gap across all 7
            populated subgroups is just 0.03 percentage points).
          </p>
          <div role="img" aria-label="Scatter plot comparing predicted no-show probability to observed test set no-show rate across 7 subgroups" style={{width: '100%', height: 290}}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{top: 12, right: 24, bottom: 32, left: 24}}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="predictedPct"
                  name="Predicted (%)"
                  domain={[0, 42]}
                  unit="%"
                  label={{value: 'Predicted No-Show (%)', position: 'insideBottom', offset: -16, fontSize: 15}}
                  tick={{fontSize: 14}}
                />
                <YAxis
                  type="number"
                  dataKey="observedPct"
                  name="Observed (%)"
                  domain={[0, 42]}
                  unit="%"
                  label={{
                    value: 'Observed No-Show (%)',
                    angle: -90,
                    position: 'insideLeft',
                    style: {textAnchor: 'middle'},
                    fontSize: 14,
                  }}
                  tick={{fontSize: 14}}
                />
                <Tooltip cursor={{strokeDasharray: '3 3'}} />
                <Scatter name="Perfect Calibration" data={diagLine} line={{stroke: '#94a3b8', strokeDasharray: '4 4'}} shape={() => <g />} />
                <Scatter name="Subgroups (Locked Test)" data={calBins} fill="#1d4ed8" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="callout-warn">
          <h3>
            <FaExclamationTriangle aria-hidden="true" style={{marginRight: 8}} />
            What Didn&apos;t Work &amp; Honest Uncertainty
          </h3>
          <ul style={{margin: '8px 0 0', paddingLeft: 20}}>
            <li>
              <strong>Unstratified SMS analysis failed:</strong> Looking at SMS alone without lead time reversed the
              real relationship (Simpson&apos;s Paradox) and gave a poor Score (&minus;4755.05 vs. &minus;4333.31).
            </li>
            <li>
              <strong>SMS did not cut no-shows in half:</strong> Even after stratifying, SMS only lowered no-shows by
              6.4–7.3 percentage points for 8+ day waits, and barely 0.6 points for 1–7 day waits.
            </li>
            <li>
              <strong>Zero-data cell (0 days + SMS):</strong> There were 0 same-day appointments with an SMS reminder,
              leaving the Beta(1, 1) posterior at 50.0% with a huge 95% credible interval [2.5%, 97.6%]. We cannot
              predict that combination from this data.
            </li>
            <li>
              <strong>Independence assumption in overbooking:</strong> Our Binomial model assumes patients miss
              independently. Heavy rain, transit strikes, or clinic-specific scheduling policies can cause correlated
              no-shows that raise overload risk above 5%.
            </li>
          </ul>
        </div>
      </section>

      <footer className="footer">
        <strong>Data:</strong> {clinicData.dataset.name},{' '}
        <a href={clinicData.dataset.source_url} target="_blank" rel="noreferrer">
          Kaggle Dataset
        </a>{' '}
        ({clinicData.dataset.license}). Cleaned to {clinicData.dataset.cleaned_rows.toLocaleString()} appointments (
        {clinicData.dataset.train_rows.toLocaleString()} train / {clinicData.dataset.test_rows.toLocaleString()} locked
        test).
      </footer>
    </main>
  );
}
