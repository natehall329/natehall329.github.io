// The core attention model from Nathan T. Hall's dissertation (UNC-Chapel Hill, 2026):
// feature-based reinforcement learning with decay, fit jointly to gaze and choice.
// Equation numbers refer to the dissertation. Used by the home page simulation and
// by the "learning" research figure.

// Group medians, and the middle 90% of participants (Table 12).
export const PARAMS = {
  eta: 0.55, //  learning rate              [0.34, 0.75]
  lambda: 0.38, // decay of unchosen features [0.15, 0.68]
  beta: 26.1, // choice inverse temperature  [14.6, 46.6]
  omega: 0.072, // credit sharpness          [0.003, 1.489]
  bGaze: 2.51, // pull of value on gaze      [1.50, 4.21]
  bAr: 1.02, // carry-over from last feedback [0.32, 1.72]
  bCtr: 1.04, // central bias                [0.42, 1.66]
  rho: 23.3, // gaze precision               [4.8, 112]
};
export const TRIALS = 20;

const softmax = (x) => {
  const m = Math.max(...x), e = x.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b);
  return e.map((v) => v / s);
};
const sum = (x) => x.reduce((a, b) => a + b, 0);

export function makeLearner(random = Math.random) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const pick = (p) => {
    let u = random() * sum(p);
    for (let i = 0; i < p.length; i++) if ((u -= p[i]) < 0) return i;
    return p.length - 1;
  };
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  function gamma(k) { // Marsaglia and Tsang
    if (k < 1) return gamma(k + 1) * Math.pow(1 - random(), 1 / k);
    const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = normal(), v = (1 + c * x) ** 3;
      if (v > 0 && Math.log(1 - random()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
    }
  }
  // k fixations from a Dirichlet-multinomial centered on the weights (Eq. 17-18)
  const fixate = (w, rho, k) => {
    const p = w.map((x) => gamma(Math.max(rho * x, 1e-3)));
    return Array.from({ length: k }, () => pick(p));
  };
  // Rewards in permuted sets of 8, 8 and 4, so 20 choices match .75 or .25 exactly
  const schedule = (hits) => [[8, hits * 2], [8, hits * 2], [4, hits]].flatMap(([n, h]) => shuffle(Array.from({ length: n }, (_, i) => (i < h ? 1 : 0))));

  // One block of 20 trials. Features 0-2 are faces, 3-5 landmarks, 6-8 tools.
  return function* block(params = PARAMS) {
    const target = Math.floor(random() * 9);
    const good = schedule(3), bad = schedule(1);
    let nGood = 0, nBad = 0;
    const v = Array(9).fill(0); // values restart at zero in every block
    let carry = Array(9).fill(0);
    for (let t = 0; t < TRIALS; t++) {
      const q = typeof params === 'function' ? params() : params;
      // rows are dimensions, columns are the three options
      const rows = [0, 1, 2].map((d) => shuffle([3 * d, 3 * d + 1, 3 * d + 2]));
      const options = [0, 1, 2].map((s) => rows.map((r) => r[s]));
      const psi = v.map((x, j) => q.bGaze * x + q.bAr * carry[j] + (j === rows[1][1] ? q.bCtr : 0)); // Eq. 20
      const w = softmax(psi); // Eq. 11
      // The model takes the number of fixations as given; 2 to 4 matches the observed gaze entropy.
      const gaze = fixate(w, q.rho, 2 + Math.floor(random() * 3));
      const choice = pick(softmax(options.map((o) => q.beta * sum(o.map((j) => w[j] * v[j]))))); // Eq. 13-14
      const chosen = options[choice], correct = chosen.includes(target);
      const reward = correct ? good[nGood++] : bad[nBad++];
      // Feedback gaze is an observed input in the dissertation, not something the model
      // predicts. Here it is assumed to fall on the chosen option, in proportion to w.
      const back = fixate(chosen.map((j) => w[j]).map((x, _, a) => x / sum(a)), q.rho, 4);
      const f = [0, 1, 2].map((d) => back.filter((x) => x === d).length / back.length);
      const values = [...v];
      const delta = reward - sum(chosen.map((j) => v[j])); // Eq. 9
      const phi = softmax(f.map((x) => q.omega * x)); // Eq. 19
      for (let j = 0; j < 9; j++) { // Eq. 10
        const d = chosen.indexOf(j);
        v[j] = d >= 0 ? v[j] + q.eta * phi[d] * delta : (1 - q.lambda) * v[j];
      }
      carry = Array(9).fill(0);
      chosen.forEach((j, d) => (carry[j] = f[d]));
      yield { t, target, rows, w, gaze, choice, correct, reward, values, after: [...v] };
    }
  };
}

// Average many simulated blocks: chance of choosing the target, and share of gaze on it, by trial.
export function average(params, blocks = 500, random = Math.random) {
  const block = makeLearner(random), choice = Array(TRIALS).fill(0), gaze = Array(TRIALS).fill(0);
  for (let b = 0; b < blocks; b++)
    for (const s of block(params)) {
      choice[s.t] += s.correct / blocks;
      gaze[s.t] += s.gaze.filter((j) => j === s.target).length / s.gaze.length / blocks;
    }
  return { choice, gaze };
}
