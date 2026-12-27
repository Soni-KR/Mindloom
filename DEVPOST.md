# Mindloom · AI for Social Good

[Live app](https://soni-kr.github.io/Mindloom/) · [Sample profile](https://soni-kr.github.io/Mindloom/?demo=1#twin) · [Source](https://github.com/Soni-KR/Mindloom)

**Short description**

Free, multilingual cognitive practice that adapts to your answers, shows uncertainty and explains each recommendation.

**Who it serves**

People who want brief practice sessions may face subscription costs, language barriers or rigid timers. Mindloom supports English, French and right-to-left Arabic, with adjustable sessions, keyboard controls, contrast, text size and motion settings.

**How it works**

Six exercises collect evidence about performance at different difficulty levels. A Bayesian model estimates a distribution for each domain. A recommender compares 30 exercise and level combinations using expected information gain, challenge, practice need, preference and variety. The coach explains its decision with verified data. Optional local language processing routes questions to those explanations. Personal answers remain in the browser.

Players take their customized explorer into all six games. Each new sector uses the matching Brain Twin estimate and its uncertainty to adjust mechanics such as chart time, convoy speed or lantern use. Players can inspect the recommendation, practice the skill and resume from their quest journal. Saved sectors keep their rules. Only controlled practice changes the estimates. The game difficulty thresholds are experimental.

**Access and impact**

A learner sharing a device can choose a local profile, follow a seven-day practice plan, play six short arcade games or explore six longer expeditions and a nine-island planning game. The production build supports repeat visits offline. A forecast shows the effect of a practice gap, and recent game failures can activate extra support without changing skill estimates. Progress reports can be printed. The optional feedback form saves ratings locally.

**What we learned**

In the original simulation across 1,000 synthetic learners and seven strategies, 48.3% of adaptive trials fell inside the target difficulty range versus 31.6% with a simple rule. The simple rule estimated skill more accurately. Time discounting did not beat the static adaptive model overall. The evaluation dashboard shows calibration, uncertainty and five simulated scenarios. These simulations do not establish benefits for real learners. I then calibrated Brain Twin 2.1 using a separate set of 600 simulated learners. On 60,000 paired responses from 1,000 held-out synthetic learners, expected calibration error fell from 2.95% to 1.05%. Brier score improved from 0.22364 to 0.22258. Classification accuracy changed by only 0.04 percentage points. The volunteer pilot and local review dashboard are ready for human testing. There are no human results yet.

**Prior work disclosure**

I built on the AI4Brain concept, six domains and four small exercise helpers for sequences, targets, rules and patterns. I also reused the six-region brain artwork, radar geometry and earlier explorer and player-card concepts. I adapted these into personalized human avatars, downloadable six-stat cards and an interactive annual activity calendar. The six playable worlds, Canvas engine, landscape and terrain artwork, and game tests originated in AI4Brain. I integrated them with the new recommender, profile-specific saves, companion customization, one-time sector XP, onboarding, themes and independent checkpoints. During ForgeHacks I created the standalone Mindloom application, new exercise variants, Bayesian model, adaptive ranking, multilingual dashboard, evidence-based coach, local storage, time-aware forecasts, gameplay telemetry, six new arcade games, offline support, evaluation dashboard, multi-seed simulator, probability calibration model, volunteer study workflow, Lantern Trail, the daily puzzle, a solvability-checked island designer and demonstration. Codex assisted with development and testing.
