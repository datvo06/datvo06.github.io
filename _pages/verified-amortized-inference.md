---
layout: page
title: "Verified Amortized Inference"
permalink: /verified-amortized-inference/
description: Formal verification and certified training for amortized neural Bayesian inference.
nav: false
---

<style>
  .vai-page figure.vai-fig {
    margin: 1.4rem 0;
    text-align: center;
  }
  .vai-page figure.vai-fig .vai-img-frame {
    background: #ffffff;
    border: 1px solid var(--global-divider-color);
    border-radius: 6px;
    padding: 0.75rem;
    display: inline-block;
    max-width: 100%;
  }
  .vai-page figure.vai-fig img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 0 auto;
  }
  .vai-page figure.vai-fig figcaption {
    font-size: 0.875rem;
    color: var(--global-text-color-light);
    margin-top: 0.55rem;
    text-align: center;
  }
  .vai-spec-card {
    border-left: 3px solid #2563eb;
    background: var(--global-card-bg-color);
    border-top: 1px solid var(--global-divider-color);
    border-right: 1px solid var(--global-divider-color);
    border-bottom: 1px solid var(--global-divider-color);
    border-radius: 0 6px 6px 0;
    padding: 0.75rem 1rem;
    margin: 0.9rem 0 1.2rem;
    font-size: 0.92rem;
  }
  .vai-spec-card ul {
    margin: 0;
    padding-left: 1.15rem;
  }
  .vai-spec-card li {
    margin: 0.35rem 0;
    line-height: 1.55;
  }
  .vai-table-wrap {
    overflow-x: auto;
    margin: 1rem 0 1.4rem;
  }
  .vai-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.92rem;
  }
  .vai-table th,
  .vai-table td {
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--global-divider-color);
    vertical-align: top;
    text-align: left;
  }
  .vai-table thead th {
    border-bottom: 2px solid var(--global-divider-color);
    font-weight: 600;
  }
  .vai-table tr.vai-highlight {
    background: rgba(31, 78, 121, 0.08);
  }
  .vai-num {
    text-align: right !important;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .vai-milestone-list {
    list-style: none;
    padding: 0;
    margin: 1.2rem 0 1.8rem;
  }
  .vai-milestone {
    border: 1px solid var(--global-divider-color);
    border-radius: 6px;
    padding: 0.9rem 1.05rem;
    margin-bottom: 0.85rem;
    background: var(--global-card-bg-color);
  }
  .vai-milestone-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.45rem;
  }
  .vai-milestone-title {
    font-weight: 600;
    font-size: 1rem;
  }
  .vai-badge {
    display: inline-block;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    padding: 0.12rem 0.5rem;
    border-radius: 999px;
    border: 1px solid transparent;
  }
  .vai-badge-done {
    color: #1b6b3a;
    background: rgba(27, 107, 58, 0.12);
    border-color: rgba(27, 107, 58, 0.35);
  }
  .vai-badge-progress {
    color: #9a5b00;
    background: rgba(154, 91, 0, 0.12);
    border-color: rgba(154, 91, 0, 0.35);
  }
  .vai-badge-planned {
    color: var(--global-text-color-light);
    background: rgba(128, 128, 128, 0.1);
    border-color: var(--global-divider-color);
  }
  html[data-theme='dark'] .vai-badge-done {
    color: #6ee7a0;
    background: rgba(110, 231, 160, 0.14);
    border-color: rgba(110, 231, 160, 0.35);
  }
  html[data-theme='dark'] .vai-badge-progress {
    color: #fbbf24;
    background: rgba(251, 191, 36, 0.14);
    border-color: rgba(251, 191, 36, 0.35);
  }
  .vai-milestone p {
    margin: 0.3rem 0 0;
    font-size: 0.94rem;
    line-height: 1.55;
  }
</style>

<div class="vai-page" markdown="1">

Recently, we have been working on a question that sits right between probabilistic inference and formal verification: when you train a neural network to amortize Bayesian inference, how do you know it will not break physical laws or hallucinate certainty on an unseen observation?

Right now, amortized neural inference networks (simulation-based inference, neural posterior estimation, learned filters) are evaluated almost exclusively on average-case held-out metrics: RMSE, negative log-likelihood (NLL), simulation-based calibration (SBC), and classifier two-sample tests (C2ST). Those metrics tell you how the network behaves on a typical test draw. They say nothing about worst-case behavior. A network with near-optimal test RMSE can still predict a ball teleporting through a floor during occlusion, shift its posterior when you wiggle an uninformative distractor dimension, or report 99% confidence before any informative contact has happened.

This page introduces **Verified Amortized Inference** and tracks our implementation progress across five milestones. The core idea is a two-stage verification chain: formalize the physical specification in Lean 4, then certify (and train) the neural posterior against that specification with `auto_LiRPA`, `alpha-beta-CROWN`, and exact MILP.

<p><strong>Companion slide deck:</strong> <a href="{{ '/assets/talks/verified-amortized-inference/' | relative_url }}">View the Verified Amortized Inference slides</a> (Reveal.js deck covering the two-stage pipeline, Cases 1 through 5, and the Belief-STL + Lean 4 infinite-horizon story).</p>

## The two-stage pipeline

If you hand-derive a physical reachable envelope on paper and type the inequalities into Python, you leave a fragile gap in the Trusted Computing Base (TCB). A single sign error or a missed multi-bounce corner case means the neural verifier ends up certifying the wrong spec.

So we split verification into two stages:

1. **Stage 1 (Lean 4 physics-to-spec prover):** formalize the hybrid rigid-body axioms (gravity, unilateral non-penetration, passive restitution $e \in [0, 1]$, and bounded disturbance) in Lean 4, derive that every observation-consistent trajectory lies inside a convex safe envelope $\mathcal{R}(y)$, and export the linear inequalities for the neural verifier. (Our Lean 4 formalizations are written without `sorry`; running `lake build` is pending a local Lean 4 toolchain install.)
2. **Stage 2 (neural network verifier):** use `auto_LiRPA`, `alpha-beta-CROWN`, and exact MILP to certify that the amortized posterior $q_\phi(x_T \mid y)$ assigns at most $\epsilon$ probability mass outside $\mathcal{R}(y)$ over all physically valid latent realizations $z \in \mathcal{Z}$.

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/pipeline.svg' | relative_url }}" alt="Two-stage Lean 4 physics-to-spec prover and neural network verifier pipeline">
  </div>
  <figcaption>Target two-stage verification pipeline: Lean 4 formalizes the observation-consistent safe envelope, and Stage 2 certifies the neural posterior against those exported inequalities.</figcaption>
</figure>

For every specification, we also run random sampling and multi-start projected gradient descent (PGD) inside the exact same valid input set $\mathcal{Z}$, so every result reports the full lower-to-upper bracket:

$$
\max\big(\text{Empirical max},\; \text{PGD lower bound}\big) \;\le\; \text{True worst-case} \;\le\; \text{Certified upper bound}.
$$

Note that empirical random draws and independent PGD restarts are two separate lower bounds (occasionally $10^4$ random draws slightly edge out 128 unseeded PGD restarts, and both stay below exact MILP). That bracket keeps us honest: if a fast bound propagator is loose, the gap between the lower bound (or exact MILP) and the certified upper bound shows up immediately.

## Motivating example: an occluded bouncing ball

Let's start with a concrete physical system before any taxonomy. Take a 1D vertical ball falling under gravity ($g = 9.81\,\text{m/s}^2$) with timestep $\Delta t = 0.1\,\text{s}$ over $T = 8$ steps. You observe its height with bounded sensor noise for the first five frames ($t = 1, \dots, 5$), and then a wall occludes the ball for the remaining frames ($t = 6, 7, 8$; in our sweeps we vary the occlusion length $L \in \{0, 1, 2, 3, 5\}$).

In both figures below, the failing network (red **X**) is a **real standard-trained ReLU MLP** (`5 -> 32 -> 32 -> 2`, trained with ordinary MSE on 15,000 simulated trajectories, getting `0.107 m` held-out height RMSE), **not** an artificially constructed counterexample. Because it trained without our certification pipeline, exact HiGHS MILP finds a physically valid observation sequence $y^* = [0.681, 0.833, 1.091, 0.853, 0.920]$ where the standard MLP predicts $\hat{h}_8(y^*) = -0.176\,\text{m}$ (penetrating 17.6 cm below the rigid floor). On that exact same observation $y^*$, the same architecture trained with our **CROWN-IBP certified pipeline** (green diamond) predicts $\hat{h}_8(y^*) = +0.223\,\text{m}$, strictly inside the safe envelope.

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/bouncing_ball_occlusion.gif' | relative_url }}" alt="Animated 1D occluded bouncing ball showing real MILP counterexample for standard MLP vs CROWN-IBP certified MLP">
  </div>
  <figcaption>Animated real MILP counterexample $y^*$: visible observations on the left, hidden bounce branches behind the occluder, and the real Standard MSE MLP (red X, $h = -0.18\,\text{m}$) versus our CROWN-IBP certified MLP (green diamond, $h = +0.22\,\text{m}$).</figcaption>
</figure>

This simple setup already splits into two very different inference regimes:

1. **Free-flight linear-Gaussian (Spec 1, exact posterior fidelity):** without a floor, the dynamics and observation model are linear-Gaussian. For a fixed occlusion schedule, the Kalman gains are constant, so the exact Bayesian posterior mean at $t = 8$ is an affine function of the visible observations: $\mu_8^*(y) = c^\top y + d$. Subtracting $c^\top y + d$ as a linear skip layer turns worst-case Kalman discrepancy $\lvert \hat{h}_8(y) - (c^\top y + d) \rvert \le \epsilon$ into a single ReLU network output that `auto_LiRPA` and MILP can certify directly.
2. **Hybrid bouncing ball (Spec 2, physical reachability):** place a rigid floor at $h = 0$ with unilateral contact ($\lambda_n \ge 0$), passive restitution $e \in [0, 1]$ at impact ($v(t^+) = -e\, v(t^-)$), and bounded external disturbance $\lvert w(t) \rvert \le \bar{w}$. Now the Kalman filter is no longer exact, and amortized neural inference is genuinely needed.

During occlusion, we do not know when the ball hits the floor, what its restitution $e \in [0, 1]$ is, or even how many bounces $N \ge 0$ occur during $\tau = t_8 - t_5$. Instead of enumerating bounce modes, we formalize three **mode-agnostic convex invariants** in Lean 4 that hold across *any* finite number of hidden bounces:

1. **Non-penetration:** $h_8 \ge 0$.
2. **Passive mechanical energy decay:** with $E(t) = \frac{1}{2}v(t)^2 + g h(t)$, free flight obeys $\frac{d}{dt}\sqrt{2 E(t)} \le \bar{w}$, and every impact can only dissipate energy ($\sqrt{2 E(t^+)} = e \sqrt{2 E(t^-)} \le \sqrt{2 E(t^-)}$). By induction over $N$ bounces,

   $$
   \sqrt{2 E(t_8)} \;\le\; \sqrt{2 E(t_5)} + \bar{w}\tau, \qquad \text{so} \qquad \frac{1}{2}v_8^2 + g h_8 \;\le\; E_{\max}(y_{1:5}).
   $$

3. **Upward-only contact floor:** because the floor can only push upward ($\lambda_n \ge 0$), downward acceleration is bounded below by $-(g + \bar{w})$, giving explicit lower bounds on $v_8$ and $h_8$.

In $(h_8, v_8)$ phase space, the intersection of these three invariants is a convex paraboloid slice $\mathcal{R}(y)$. We outer-approximate the quadratic energy curve with linear tangent halfspaces ($g h_8 + v_0 v_8 \le E_{\max} + \frac{1}{2} v_0^2$) so linear bound propagators like `auto_LiRPA` and MILP solvers can certify it directly.

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/bouncing_ball_envelope.svg' | relative_url }}" alt="Real MILP counterexample trajectories and terminal phase space for Standard MSE MLP vs CROWN-IBP certified MLP">
  </div>
  <figcaption>Real HiGHS MILP witness $y^*$ (left) and terminal phase space $(h_8, v_8)$ (right): the standard-trained MLP penetrates the floor ($h = -0.18\,\text{m}$), while the CROWN-IBP certified MLP stays strictly inside the Lean-formalized envelope $\mathcal{R}$.</figcaption>
</figure>

### Posterior support versus posterior mean

Here is a subtle point that trips up naive physics-informed specs. Under multimodal contact (say the ball might either still be falling or have already bounced during occlusion), the exact Bayesian posterior mean $\mathbb{E}[x_T \mid y]$ can sit in an empty gap between modes and follow *no* single physical trajectory.

That means physical laws constrain the **support of the posterior distribution** $q_\phi(x_T \mid y)$, not point-trajectory equality. Only *convex* invariants (such as non-penetration $h_8 \ge 0$ and the convex energy sublevel set $\frac{1}{2}v_8^2 + g h_8 \le E_{\max}$) transfer directly to the posterior mean by Jensen's inequality. For full distributional posteriors (such as our categorical histogram MLP), we certify directly that total probability mass placed outside the reachable bin set $\mathcal{R}(y)$ is bounded by $\epsilon_{\text{mass}}$.

## Property classes and benchmarks

Formal verification of amortized inference does not require a tractable closed-form posterior. We organize verifiable specifications into four property classes across two regimes:

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Regime</th>
        <th>Property class</th>
        <th>What we certify</th>
        <th>Exact posterior needed?</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Model-exact</td>
        <td>Posterior fidelity</td>
        <td>Worst-case closeness of $q_\phi(\cdot \mid y)$ or $\hat{\mu}_\phi(y)$ to a known analytical or enumerable posterior over $y \in \mathcal{Y}$.</td>
        <td>Yes</td>
      </tr>
      <tr>
        <td>Likelihood-free</td>
        <td>Physical reachability</td>
        <td>Posterior assigns at most $\epsilon_{\text{mass}}$ mass outside the Lean-formalized reachable set $\mathcal{R}(y)$ under hybrid dynamics and bounded noise.</td>
        <td>No</td>
      </tr>
      <tr>
        <td>Likelihood-free</td>
        <td>Invariance and prior preservation</td>
        <td>Posterior stays invariant to uninformative distractors, symmetries, or pre-contact observations.</td>
        <td>No</td>
      </tr>
      <tr>
        <td>Likelihood-free</td>
        <td>Evidence sensitivity</td>
        <td>Posterior concentrates ($\ge 1 - \epsilon$) on the true hypothesis once observations cross a physically decisive contact threshold.</td>
        <td>No</td>
      </tr>
    </tbody>
  </table>
</div>

## Cases, specifications, and verified results

For each case below, we spell out the exact **input spec**, **output spec**, and **model architecture** alongside our verified measurements.

### Case 1a: 1D ballistic free flight (Spec 1, exact Kalman fidelity)

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 11D pre-occlusion latent box $z = (h_1, v_1, w_{1:4}, \nu_{1:5}) \in \mathcal{Z}$ with $h_1 \in [0.7, 1.3]\,\text{m}$, $v_1 \in [1.5, 2.5]\,\text{m/s}$, $\lvert w_t \rvert \le 0.30\,\text{m/s}^2$, $\lvert \nu_t \rvert \le 0.10\,\text{m}$, mapped linearly via $y = M_y z + b_y \in \mathbb{R}^5$ so only physically realizable observation histories are checked.</li>
    <li><strong>Output spec:</strong> scalar worst-case deviation from the exact affine Kalman posterior mean at $t = 5 + L$: $\max_{z \in \mathcal{Z}} \lvert \hat{h}_T(M_y z + b_y) - (c^\top (M_y z + b_y) + d) \rvert \le \epsilon$, swept over occlusion lengths $L \in \{0, 1, 2, 3, 5\}$.</li>
    <li><strong>Model architecture:</strong> <code>PointMLP</code> ReLU MLP <code>Linear(5, 32) -&gt; ReLU -&gt; Linear(32, 32) -&gt; ReLU -&gt; Linear(32, 1)</code> trained with MSE on $2 \times 10^4$ linear-Gaussian trajectories.</li>
  </ul>
</div>

Sweeping $L \in \{0, 1, 2, 3, 5\}$ shows how tightly a small ReLU MLP tracks the exact Kalman posterior on average versus in the worst case. At **$L = 5$** occluded frames, the neural estimator gets held-out RMSE **0.1921 m**, right next to the exact Kalman filter at **0.1827 m**, while exact HiGHS MILP certifies a worst-case discrepancy of **0.0720 m** in **0.17 s** (`auto_LiRPA` CROWN upper bound: **0.0743 m**).

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/m1_occlusion_sweep.svg' | relative_url }}" alt="Milestone 1 occlusion sweep comparing held-out RMSE against worst-case Kalman discrepancy">
  </div>
  <figcaption>Case 1a sweep across occlusion lengths: held-out RMSE stays close to the exact Kalman filter while HiGHS MILP and CROWN certify the worst-case discrepancy.</figcaption>
</figure>

### Case 1b: 1D hybrid bouncing ball (Spec 2, physical reachability, $L = 3$)

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 11D pre-occlusion latent box $z = (h_1, v_1, w_{1:4}, \nu_{1:5}) \in \mathcal{Z}$ with $h_1 \in [0.78, 0.92]\,\text{m}$, $v_1 \in [1.6, 2.0]\,\text{m/s}$, $\lvert w_t \rvert \le 0.30\,\text{m/s}^2$, $\lvert \nu_t \rvert \le 0.10\,\text{m}$, mapped via $y = M_y z + b_y \in \mathbb{R}^5$ (unknown restitution $e \in [0, 1]$ and unknown bounce count during $\tau = 0.3\,\text{s}$ occlusion).</li>
    <li><strong>Output spec (Point head):</strong> 14 linear halfspaces $A [\hat{h}_8(y), \hat{v}_8(y)]^\top \le b$ encoding non-penetration ($h_8 \ge h_{\min}$), upward-only contact floor ($v_8 \ge v_{\min}$), and 12 linear tangent halfspaces outer-approximating $\frac{1}{2}v_8^2 + g h_8 \le E_{\max}$; verified margin $\le 0$ certifies strict interiority.</li>
    <li><strong>Output spec (Histogram head):</strong> worst-case probability mass outside the reachable phase-space bin mask $\mathcal{R}$ over an $8 \times 8$ $(h_8, v_8)$ grid: $\max_{z \in \mathcal{Z}} \sum_{k \notin \mathcal{R}} \mathrm{softmax}(z_\phi(y))_k \le \epsilon_{\text{mass}}$, certified via the logit-margin identity $\mathrm{sigmoid}(\mathrm{logsumexp}_{k \notin \mathcal{R}} \overline{z_k - z_{j^*}})$.</li>
    <li><strong>Model architectures:</strong> Point head is <code>PointMLP</code> (<code>5 -&gt; 32 -&gt; 32 -&gt; 2</code>, ReLU); Histogram head is <code>CategoricalHistogramMLP</code> (<code>5 -&gt; 32 -&gt; 32 -&gt; 64</code>, ReLU logits + softmax).</li>
  </ul>
</div>

For the **Point MLP**, values $\le 0$ mean strictly inside the Lean-formalized safe envelope across the entire continuous latent box:

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (Point MLP, $L=3$)</th>
        <th class="vai-num">Exact MILP violation</th>
        <th class="vai-num">CROWN upper bound</th>
        <th>Verdict</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard training</td>
        <td class="vai-num">+0.1763</td>
        <td class="vai-num">+9.39</td>
        <td>Violates physical envelope</td>
      </tr>
      <tr>
        <td>PGD-AT</td>
        <td class="vai-num">-0.0733</td>
        <td class="vai-num">+14.76</td>
        <td>Safe under MILP, uncertifiable by CROWN</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN-IBP certified</strong></td>
        <td class="vai-num"><strong>-0.1789</strong></td>
        <td class="vai-num"><strong>-0.1268</strong></td>
        <td><strong>Provably inside envelope ($\le 0$)</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Notice the PGD-AT row: adversarial training pushes the exact MILP violation negative (`-0.0733`), yet the fast `CROWN` upper bound blows up to **`+14.76`**, so the network remains uncertifiable by bound propagation. CROWN-IBP certified training pushes *both* below zero (**`MILP = -0.1789`**, **`CROWN = -0.1268`**).

For the **Categorical Histogram MLP (64 bins)**, we bound worst-case unreachable probability mass alongside held-out NLL:

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (Categorical Histogram MLP, 64 bins, $L=3$)</th>
        <th class="vai-num">CROWN unreachable mass</th>
        <th class="vai-num">Held-out NLL</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard training</td>
        <td class="vai-num">0.5615</td>
        <td class="vai-num">1.5578</td>
      </tr>
      <tr>
        <td>PGD-AT</td>
        <td class="vai-num">0.0489</td>
        <td class="vai-num">1.5719</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN-IBP certified</strong></td>
        <td class="vai-num"><strong>0.0000</strong></td>
        <td class="vai-num"><strong>1.5533</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Standard training lets up to **56.15%** probability mass leak into physically impossible phase-space bins in the worst case. CROWN-IBP certified training drives the certified unreachable mass all the way to **0.0000** while achieving a *better* held-out NLL (**1.5533**) than standard training.

### Case 2: 100D SLCP with 92 distractors ($\delta = 1.0$)

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 100D observation vector $y = [x_{\text{inf}}, x_{\text{dist}}] \in \mathbb{R}^{100}$. Hold the 8 informative coordinates $x_{\text{inf}}$ fixed at each test draw and perturb the 92 independent distractor coordinates inside the $\ell_\infty$ box $x_{\text{dist}} \in [x_{\text{dist}}^{(0)} - \delta, x_{\text{dist}}^{(0)} + \delta]^{92}$ ($\delta = 1.0$).</li>
    <li><strong>Output spec:</strong> worst-case marginal probability swing $\max_{x_d} \sigma(f_\phi(x_{\text{inf}}, x_d)) - \min_{x_d} \sigma(f_\phi(x_{\text{inf}}, x_d)) \le \epsilon$ for the posterior query $P(\theta_0 > 0 \mid y)$, certified via monotonicity of $\sigma$ on the CROWN logit interval $[\underline{z}, \bar{z}]$.</li>
    <li><strong>Model architecture:</strong> <code>PointMLP</code> ReLU MLP <code>Linear(100, 32) -&gt; ReLU -&gt; Linear(32, 32) -&gt; ReLU -&gt; Linear(32, 1)</code> outputting the binary logit, trained with BCE on $1.2 \times 10^4$ draws.</li>
  </ul>
</div>

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (100D SLCP, $\delta=1.0$, 32 test points)</th>
        <th class="vai-num">Test Acc</th>
        <th class="vai-num">Test BCE</th>
        <th class="vai-num">Mean PGD swing</th>
        <th class="vai-num">Mean CROWN swing</th>
        <th class="vai-num">Max CROWN swing</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard training</td>
        <td class="vai-num">79.43%</td>
        <td class="vai-num">0.5770</td>
        <td class="vai-num">0.9945</td>
        <td class="vai-num">1.0000</td>
        <td class="vai-num">1.0000</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN-IBP certified</strong></td>
        <td class="vai-num"><strong>83.80%</strong></td>
        <td class="vai-num"><strong>0.3759</strong></td>
        <td class="vai-num"><strong>0.0014</strong></td>
        <td class="vai-num"><strong>0.0014</strong></td>
        <td class="vai-num"><strong>0.0041</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Standard training gets **79.43%** accuracy, yet perturbing only the 92 uninformative distractor dimensions flips its posterior from 0 to 1 (mean PGD swing **0.9945**, mean CROWN swing **1.0000**). CROWN-IBP certified training locks the distractor swing down to **0.0014** on average (max **0.0041**), tight with PGD to four decimal places, while improving held-out test accuracy to **83.80%** (+4.4%) and cutting test BCE by 35% (**0.3759**). Note that in this first sweep, untuned PGD-AT at `lambda = 2.5` collapsed to a constant 50.2% predictor; we will tune PGD-AT fairly in the ablation runs.

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/m2_certified_comparison.svg' | relative_url }}" alt="Milestone 2 comparison of standard training, PGD adversarial training, and CROWN-IBP certified training across the hybrid bouncing ball and 100D SLCP distractors">
  </div>
  <figcaption>Case 1b (hybrid bouncing ball, $L = 3$) and Case 2 (100D SLCP with 92 distractors, $\delta = 1.0$) comparing standard, PGD-AT, and CROWN-IBP certified training (note: Panel B PGD-AT is the untuned collapsed 50.2% baseline).</figcaption>
</figure>

### Case 3: Masked dSprites discrete visual posterior ($\epsilon_{\text{pix}} = 0.05$)

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 2-channel $32 \times 32$ tensor $x = [x_{\text{img}}, m] \in [0, 1]^{2 \times 32 \times 32}$ where channel 0 is the masked sprite image and channel 1 is the known binary rectangular occlusion mask. On each ambiguous scene ($P^* \in [0.15, 0.85]$), visible pixels in channel 0 are perturbed within $\ell_\infty$ ball $\pm 0.05$ (clipped to $[0, 1]$) while the mask channel $m$ stays fixed.</li>
    <li><strong>Output spec:</strong> worst-case calibration error against the exact 1,024-state enumerated Bayesian posterior: $\max_{\lVert \delta \rVert_\infty \le 0.05} \lvert \sigma(f_\phi(x_{\text{img}} + \delta, m)) - P^*(\text{left} \mid x_{\text{img}}, m) \rvert \le \epsilon$, plus probability swing across the pixel ball. All models train <em>only</em> on sampled binary labels <code>(masked_img, 1[left])</code>, never peeking at $P^*$ during training.</li>
    <li><strong>Model architecture:</strong> <code>SmallPosteriorCNN</code>: <code>Conv2d(2, 8, k=4, s=2, p=1) -&gt; ReLU -&gt; Conv2d(8, 16, k=4, s=2, p=1) -&gt; ReLU -&gt; Conv2d(16, 16, k=4, s=2, p=1) -&gt; ReLU -&gt; Flatten(256) -&gt; Linear(256, 32) -&gt; ReLU -&gt; Linear(32, 1)</code>.</li>
  </ul>
</div>

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (Masked dSprites, $\epsilon_{\text{pix}} = 0.05$, 20 ambiguous scenes)</th>
        <th class="vai-num">Test Acc</th>
        <th class="vai-num">Clean MAE vs $P^*$</th>
        <th class="vai-num">PGD Err LB</th>
        <th class="vai-num">CROWN Err UB</th>
        <th class="vai-num">CROWN Swing</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard CNN</td>
        <td class="vai-num">97.87%</td>
        <td class="vai-num">0.1434</td>
        <td class="vai-num">0.6859</td>
        <td class="vai-num">0.6859</td>
        <td class="vai-num">1.0000</td>
      </tr>
      <tr>
        <td>PGD-AT</td>
        <td class="vai-num">98.53%</td>
        <td class="vai-num">0.1909</td>
        <td class="vai-num">0.1911</td>
        <td class="vai-num">0.2016</td>
        <td class="vai-num">0.0200</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN-IBP certified</strong></td>
        <td class="vai-num"><strong>98.00%</strong></td>
        <td class="vai-num"><strong>0.0773</strong></td>
        <td class="vai-num"><strong>0.0775</strong></td>
        <td class="vai-num"><strong>0.0775</strong></td>
        <td class="vai-num"><strong>0.0004</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Even with **97.87%** held-out accuracy, the standard CNN suffers a **0.6859** worst-case error against exact Bayes (full **1.0000** swing) under $\pm 0.05$ visible-pixel noise on ambiguous occluded sprites. CROWN-IBP certified training (trained purely on simulated binary labels plus pixel-interval stability) cuts clean calibration MAE nearly in half (**0.0773**) and certifies a razor-tight **0.0775** worst-case error (`PGD = 0.0775`, `CROWN = 0.0775`, **0.0004** swing) with **98.00%** test accuracy.

### Case 4: Blind peg-in-hole proprioceptive robotics in MuJoCo

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 30D proprioceptive history window (6 control steps $\times$ 5 features: scaled joint positions $q_x, q_z$, velocities $\dot{q}_x, \dot{q}_z$, and vertical command $z_{\text{cmd}}$) from a 2-DOF MuJoCo peg probing a rigid plate with one hole on either the left ($x = -0.05\,\text{m}$) or right ($x = +0.05\,\text{m}$), perturbed within bounded encoder/velocity noise $\lvert \nu_q \rvert \le 1.5\,\text{mm}$, $\lvert \nu_{\dot{q}} \rvert \le 0.015\,\text{m/s}$ (command channel fixed).</li>
    <li><strong>Output spec:</strong> (1) <strong>pre-contact prior preservation</strong> $\lvert P_\phi(\text{left} \mid \tau) - 0.5 \rvert \le 0.05$ over the sensor-noise box while above the plate (formalized via causal non-interference in Lean 4); (2) <strong>post-contact evidence sensitivity</strong> $\min P_\phi(\text{left} \mid \tau) \ge 0.95$ once downward probe descent exceeds plate compliance plus sensor error ($z_{\text{tip}} < -5.5\,\text{mm}$); (3) MuJoCo actuated work-energy passivity ($E_{\text{end}} - E_{\text{start}} \le W_{\text{act}}$, verified across 120 rollouts with $\max(\Delta E - W_{\text{act}}) = -0.0062\,\text{J}$).</li>
    <li><strong>Model architecture:</strong> <code>PointMLP</code> ReLU MLP <code>Linear(30, 24) -&gt; ReLU -&gt; Linear(24, 24) -&gt; ReLU -&gt; Linear(24, 1)</code> outputting the binary hole-left logit.</li>
  </ul>
</div>

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (MuJoCo Peg-in-Hole, 16 pre / 16 decisive)</th>
        <th class="vai-num">Post Acc</th>
        <th class="vai-num">Pre MILP err</th>
        <th class="vai-num">Pre CROWN err</th>
        <th class="vai-num">Pre $\le 0.05$</th>
        <th class="vai-num">Dec MILP min P</th>
        <th class="vai-num">Dec CROWN min P</th>
        <th class="vai-num">Dec $\ge 0.95$</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard training</td>
        <td class="vai-num">100.0%</td>
        <td class="vai-num">0.0376</td>
        <td class="vai-num">0.0455</td>
        <td class="vai-num">68.8%</td>
        <td class="vai-num">0.9507</td>
        <td class="vai-num">0.9302</td>
        <td class="vai-num">18.8%</td>
      </tr>
      <tr>
        <td>PGD-AT</td>
        <td class="vai-num">100.0%</td>
        <td class="vai-num">0.0022</td>
        <td class="vai-num">0.0022</td>
        <td class="vai-num">100.0%</td>
        <td class="vai-num">0.9875</td>
        <td class="vai-num">0.9844</td>
        <td class="vai-num">100.0%</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN-IBP certified</strong></td>
        <td class="vai-num"><strong>100.0%</strong></td>
        <td class="vai-num"><strong>0.0000</strong></td>
        <td class="vai-num"><strong>0.0000</strong></td>
        <td class="vai-num"><strong>100.0%</strong></td>
        <td class="vai-num"><strong>0.9883</strong></td>
        <td class="vai-num"><strong>0.9883</strong></td>
        <td class="vai-num"><strong>100.0%</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Even with **100.0%** post-contact accuracy, the standard MLP certifies only **68.8%** of pre-contact windows (`CROWN = 0.0455`, with individual windows swinging up to `[0.398, 0.605]`) and only **18.8%** of decisive post-contact windows (`CROWN min P = 0.9302`). CROWN-IBP certified training keeps **100.0%** post-contact accuracy while certifying **100.0%** of both pre-contact windows (**`CROWN = 0.0000`**) and decisive post-contact windows (**`CROWN min P = 0.9883`**, matching exact MILP to four decimals).

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/peg_in_hole_rollout.gif' | relative_url }}" alt="Animated MuJoCo blind peg-in-hole rollouts for hole left and hole right with live Standard vs CROWN-IBP certified posterior curves">
  </div>
  <figcaption>Animated real MuJoCo blind peg-in-hole rollouts (Panels A and B) and live sliding-window posterior $P_\phi(\text{left} \mid \tau_t)$ with certified sensor-noise bands (Panel C): CROWN-IBP stays pinned at 0.500 throughout pre-contact ($t \le 0.22\,\text{s}$) and snaps cleanly to $\ge 0.987$ (left) or $\le 0.001$ (right) upon contact.</figcaption>
</figure>

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/m4_peg_in_hole.svg' | relative_url }}" alt="MuJoCo blind peg-in-hole probing trajectories and certified pre-contact and post-contact verification results">
  </div>
  <figcaption>Case 4 MuJoCo blind peg-in-hole trajectories (left) and certified worst-case bounds for pre-contact prior preservation (middle) and post-contact evidence sensitivity (right).</figcaption>
</figure>

### Long-horizon specifications: Belief-STL plus Lean 4 induction

Many sequential state-estimation requirements are naturally temporal: global safety ($\mathbf{G}\,\varphi$), prior preservation until evidence ($\varphi_{\text{prior}} \mathbin{\mathbf{U}} \psi_{\text{contact}}$), and recovery after occlusion ($\mathbf{G}(\text{exit\_occ} \to \mathbf{F}\,\text{calibrated})$). Plain LTL alone is not enough for four reasons: (1) amortized inference specs constrain continuous probabilities, energies, and timed deadlines $\mathbf{F}_{[0, \tau_r]}$ (requiring **Belief-STL** rather than Boolean LTL); (2) distractor invariance and pre-contact non-interference compare two traces $y$ vs. $y'$ (requiring **HyperSTL**); (3) unbounded stochastic noise breaks deterministic $\mathbf{G}\,\varphi$ over long horizons without bounded-disturbance or supermartingale assumptions; and (4) directly unrolling a recurrent neural network for $T = 50$ or $100$ steps inside `auto_LiRPA` blows up exponentially via the wrapping effect.

Instead of multi-step neural unrolling, we pair **1-step neural verification** (Stage 2) with **Lean 4 induction and dwell-time composition** (Stage 1) to discharge infinite-horizon Belief-STL safety and timed recovery:

$$
\mathbf{G}\big(V(e_t) \le R_{\text{occ}}\big) \;\land\; \mathbf{G}\Big(\text{exit\_occ} \to \mathbf{F}_{[0, T_{\text{vis}}]}\big(V(e_t) \le R_{\text{vis}}\big)\Big).
$$

### Case 5: Infinite-horizon recurrent filter and repeated occlusion-recovery

<div class="vai-spec-card">
  <ul>
    <li><strong>Input spec:</strong> 6D one-step verification box $u = (e_h, e_v, h_{\text{pred}}, v_{\text{pred}}, w_t, \nu_{t+1})$ for a discrete-time 1D kinematics plant ($\Delta t = 0.1\,\text{s}$) with known shared control acceleration $u_t$, operating state envelope $h_{\text{pred}} \in [0, 4]\,\text{m}$, $v_{\text{pred}} \in [-5, 5]\,\text{m/s}$, bounded acceleration disturbance $\lvert w_t \rvert \le 0.20\,\text{m/s}^2$, bounded sensor noise $\lvert \nu_{t+1} \rvert \le 0.05\,\text{m}$, and weighted $\ell_\infty$ Lyapunov error shell $V(e_t) = \max(\lvert e_h \rvert, 0.06 \lvert e_v \rvert) \le r_{\text{in}}$ across nested radii $r_{\text{in}} \in [R_{\text{vis}}, R_{\text{occ}}] = [0.120, 0.729]$.</li>
    <li><strong>Output spec:</strong> (1) <strong>one-step forward invariance</strong> at the steady-state ball $V(e_{t+1}) \le R_{\text{vis}} = 0.120$; (2) <strong>nested-shell contraction</strong> from the exact 3-step open-loop occlusion bound $R_{\text{occ}} = 0.729$ back down to $R_{\text{vis}}$ in $K$ visible frames ($R_0 = R_{\text{occ}} > R_1 > \dots > R_K \le R_{\text{vis}}$); (3) <strong>infinite-horizon switched-system safety and recovery</strong> formalized in Lean 4 (<code>lean/InfiniteHorizonISS.lean</code>, zero <code>sorry</code>, pending <code>lake build</code>): whenever every occlusion burst has length $L \le 3$ and every visible window has dwell time $T_{\text{vis}} \ge K$, induction over all cycles $n \in \mathbb{N}$ lifts the 1-step neural certificates to global safety $\mathbf{G}(V(e_t) \le R_{\text{occ}})$ and timed recovery to $R_{\text{vis}}$ within $K$ frames after every occlusion.</li>
    <li><strong>Model architecture:</strong> KalmanNet-style residual filter $\hat{x}_{t+1} = F\hat{x}_t + b + G u_t + g_\phi(h_{\text{pred}}, v_{\text{pred}}, r_{t+1})$ where $r_{t+1} = y_{t+1} - h_{\text{pred}}$ is the innovation and $g_\phi$ is a <code>PointMLP</code> ReLU MLP <code>Linear(3, 24) -&gt; ReLU -&gt; Linear(24, 24) -&gt; ReLU -&gt; Linear(24, 2)</code>.</li>
  </ul>
</div>

<div class="vai-table-wrap">
  <table class="vai-table">
    <thead>
      <tr>
        <th>Training regime (Recurrent Filter, $R_{\text{vis}}=0.120$, $R_{\text{occ}}=0.729$)</th>
        <th class="vai-num">Clean RMSE $h$</th>
        <th class="vai-num">$R_{\text{vis}}$ MILP</th>
        <th class="vai-num">$R_{\text{vis}}$ CROWN</th>
        <th class="vai-num">$R_{\text{occ}}$ MILP</th>
        <th class="vai-num">$R_{\text{occ}}$ CROWN</th>
        <th class="vai-num">Certified dwell $K$</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Standard 1-step MSE</td>
        <td class="vai-num">0.0667 m</td>
        <td class="vai-num">0.2060</td>
        <td class="vai-num">2.3733</td>
        <td class="vai-num">0.5260</td>
        <td class="vai-num">4.7114</td>
        <td class="vai-num">Fails invariance</td>
      </tr>
      <tr class="vai-highlight">
        <td><strong>CROWN 1-step ISS certified</strong></td>
        <td class="vai-num"><strong>0.0299 m</strong></td>
        <td class="vai-num"><strong>0.1038</strong></td>
        <td class="vai-num"><strong>0.1038</strong></td>
        <td class="vai-num"><strong>0.4842</strong></td>
        <td class="vai-num"><strong>0.4977</strong></td>
        <td class="vai-num"><strong>6 frames</strong></td>
      </tr>
    </tbody>
  </table>
</div>

Even when trained on the same 1-step distribution, the standard MSE recurrent filter fails steady-state invariance on a single visible step (**exact $\text{MILP} = 0.2060 > 0.1200$**, with **$\text{CROWN} = 2.3733$**). Training with CROWN 1-step ISS shell contraction cuts clean position RMSE more than in half (**0.0667 m** to **0.0299 m**), certifies steady-state invariance to four decimals (**$\text{CROWN} = \text{MILP} = 0.1038 \le 0.1200$**), and certifies a **6-step** nested contraction chain (`0.7290 -> 0.4977 -> 0.3398 -> 0.2411 -> 0.1794 -> 0.1409 -> 0.1168`, ending below $0.1200$), satisfying the dwell-time hypotheses of `lean/InfiniteHorizonISS.lean` for $t \to \infty$ without multi-step neural unrolling.

<figure class="vai-fig">
  <div class="vai-img-frame">
    <img src="{{ '/assets/img/verified-amortized-inference/m5_infinite_horizon_iss.svg' | relative_url }}" alt="One-step ISS Lyapunov contraction certificates and 200-step repeated-occlusion rollout for standard vs CROWN-certified recurrent filters">
  </div>
  <figcaption>Case 5 infinite-horizon recurrent filter: (A) 1-step Lyapunov contraction curve showing the standard MSE filter violating $R_{\text{vis}}$ (MILP = 0.206) while the CROWN-certified filter contracts from $R_{\text{occ}} = 0.729$ back to $R_{\text{vis}} = 0.120$ in $K = 6$ certified steps; (B) 200-step repeated-occlusion rollout ($L = 3$ blind, $T_{\text{vis}} = 6$ visible) inside the Lean-formalized stepwise envelope (pending <code>lake build</code>).</figcaption>
</figure>

## Progress tracker

This is an active build. Below is where each milestone currently stands:

<ul class="vai-milestone-list">
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-done">Done</span>
      <span class="vai-milestone-title">Milestone 1: 1D ballistic and hybrid bouncing ball</span>
    </div>
    <p>
      Implemented the 1D affine Kalman solver, event-driven hybrid bouncing-ball simulator, tangent-halfspace envelope, and <code>auto_LiRPA</code> CROWN, HiGHS MILP, and multi-start PGD verifiers. Formalized the hybrid bouncing-ball envelope in Lean 4 without <code>sorry</code> (pending <code>lake build</code>).
    </p>
  </li>
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-done">Done</span>
      <span class="vai-milestone-title">Milestone 2: Certified training and 100D SLCP distractors</span>
    </div>
    <p>
      Implemented Standard, PGD-AT, and CROWN-IBP certified trainers plus the 100D <code>sbibm</code> SLCP-Distractors benchmark. CROWN-IBP certifies strict interiority on the hybrid bouncing-ball point MLP ($\text{CROWN} = -0.1268 \le 0$), drives histogram unreachable mass to <strong>0.0000</strong> with improved NLL (<strong>1.5533</strong>), and reduces 100D SLCP distractor swing from <strong>1.0000</strong> to <strong>0.0014</strong> while lifting accuracy from <strong>79.43%</strong> to <strong>83.80%</strong>.
    </p>
  </li>
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-done">Done</span>
      <span class="vai-milestone-title">Milestone 3: Masked dSprites discrete visual posterior</span>
    </div>
    <p>
      Implemented the 32x32 masked dSprites generator with exact 1,024-state enumeration and <code>SmallPosteriorCNN</code>. CROWN-IBP cuts worst-case error vs. exact Bayes under $\pm 0.05$ pixel noise from <strong>0.6859</strong> to <strong>0.0775</strong> (tight with PGD, <strong>0.0004</strong> swing) at <strong>98.00%</strong> test accuracy.
    </p>
  </li>
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-done">Done</span>
      <span class="vai-milestone-title">Milestone 4: Blind peg-in-hole proprioceptive robotics in MuJoCo</span>
    </div>
    <p>
      Implemented the 2-DOF blind peg-in-hole task in MuJoCo starting above the plate and formalized pre-contact non-interference, decisive probe elimination, and actuated work-energy passivity in Lean 4 (without <code>sorry</code>, pending <code>lake build</code>). CROWN-IBP certifies <strong>100%</strong> of pre-contact prior-preservation checks vs. standard <strong>68.8%</strong> (<code>CROWN = 0.0000</code> vs. <code>0.0455</code>) and <strong>100%</strong> of decisive post-contact windows vs. standard <strong>18.8%</strong> (<code>CROWN min P = 0.9883</code> vs. <code>0.9302</code>) at <strong>100%</strong> post-contact accuracy.
    </p>
  </li>
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-done">Done</span>
      <span class="vai-milestone-title">Milestone 5a: Infinite-horizon 1-step ISS contraction and repeated-occlusion dwell time</span>
    </div>
    <p>
      Implemented the KalmanNet-style recurrent neural filter with CROWN and HiGHS MILP 1-step weighted $\ell_\infty$ Lyapunov shell verification and formalized infinite-horizon ISS induction and switched-system repeated occlusion-recovery dwell time in <code>lean/InfiniteHorizonISS.lean</code> (without <code>sorry</code>, pending <code>lake build</code>). CROWN-certified training verifies steady-state invariance ($\text{CROWN} = \text{MILP} = 0.1038 \le 0.1200$ vs. standard $\text{MILP} = 0.2060$) and 6-frame nested-shell recovery from 3-step occlusion ($R_{\text{occ}} = 0.7290$) while cutting clean position RMSE from <strong>0.0667 m</strong> to <strong>0.0299 m</strong>.
    </p>
  </li>
  <li class="vai-milestone">
    <div class="vai-milestone-head">
      <span class="vai-badge vai-badge-planned">Planned</span>
      <span class="vai-milestone-title">Milestone 5b: Solver scalability, ONNX/vnnlib artifacts, and manuscript</span>
    </div>
    <p>
      Run solver scalability and tightness sweeps (<code>Gurobi</code> MILP/MIQCP vs. <code>alpha-beta-CROWN</code> with and without branch-and-bound across width, depth, and tangent halfspace count), export reproducible <code>ONNX</code> and <code>vnnlib</code> verification benchmarks, and draft the paper.
    </p>
  </li>
</ul>

</div>
