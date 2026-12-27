# Mindloom

**ForgeHacks December 2026 · AI for Social Good**

[Open Mindloom](https://soni-kr.github.io/Mindloom/) · [Explore a sample Brain Twin](https://soni-kr.github.io/Mindloom/?demo=1#twin) · [Play Lantern Trail](https://soni-kr.github.io/Mindloom/?demo=1#trail) · [Evaluation lab](https://soni-kr.github.io/Mindloom/?demo=1#research)

**One-minute tour.** Open the sample profile and click a skill to inspect its estimate and uncertainty. In Quests, choose Lantern Trail. On the first island press **D E Q E A Q** one key at a time to collect the gem, then choose **Show shortest route**. Open Progress to see the result. The sample uses synthetic history in memory and resets on reload. The regular app stores answers in your browser.

**ForgeHacks contribution.** I built a standalone practice app, Bayesian recommender, forecast calibration, multilingual coach, adaptive gameplay integration, six arcade games, nine-island Lantern Trail campaign, puzzle workshop and evaluation lab. The six earlier Canvas worlds and selected exercise and design components came from my AI4Brain project. See [prior work](#prior-work-and-event-contributions) for details.

Mindloom helps people with limited time, connectivity or access to paid tools practice six cognitive skills. It offers short, adjustable sessions in English, French and Arabic. The app uses a Bayesian recommender to decide what to practice next and shows how much evidence supports each estimate.

[Download the early captioned walkthrough](https://raw.githubusercontent.com/Soni-KR/Mindloom/main/Mindloom-demo.mp4) · [Arabic mobile view](mobile.png) · [Simulation results](results.json)

![Mindloom home page](home.png)

[Skill radar](radar.png) · [Progress dashboard](progress.png) · Screenshots with activity show automated test sessions.

## Brain Twin 2.1

[Participant flow](https://soni-kr.github.io/Mindloom/?study=1) · [Local file review](https://soni-kr.github.io/Mindloom/?review=1) · [Facilitator guide](pilot-kit/START-HERE.md) · [Calibration report](calibration.json)

The volunteer pilot runs in a separate in-memory session. Its two 18-question passes, forecast task, optional harbor game and ratings take about 15–20 minutes. The volunteer decides whether to share a coded JSON file. Review accepts a batch only after replaying all predictions and checking duplicate codes. See [analysis plan](pilot-kit/ANALYSIS.md) and [handling checklist](pilot-kit/FACILITATOR.md). The consent screen commits the team to delete individual files within 30 days. Arrange the contact, private transfer and deletion process before inviting adults. No human data is included.

To produce both archives on Windows, use `npm run release` with Node 24. It writes `release/Mindloom-Pilot.zip` and `release/Mindloom-Web.zip`. The first includes blank templates and a local server requiring Node 24. The second contains only the deployable static application. Serve it at an HTTPS origin root. Open /?study=1 for participants and /?review=1 for local analysis. Never deploy a directory containing responses.

### Personalization

[Forecast](forecast.png) · [Evaluation lab](evaluation.png) · [Pocket arcade](arcade.png)

- Try [a temporary synthetic profile](https://soni-kr.github.io/Mindloom/?demo=1#twin) during judging. This mode uses an in-memory store and resets on reload. Real profile data stays separate.
- **Brain Twin** shows six ranking contributions, a forecast after 0–60 days without practice, and the change across the last six unassisted responses once nine are available. Each gap of at least a day mixes the posterior with its initial prior, retaining a fraction 2^(−days/45). This experimental half-life is uncalibrated. The forecast band maps the original mean ±1 standard deviation through the fitted probability transform. It is descriptive. Progress shows prospective forecast history for newly recorded, unassisted trials. Older records remain usable without invented predictions.
- **Weekly missions** rank skills from pre-Monday history and current preferences. Sunday revisits the first skill. The level adapts with current practice. A break suggestion compares recent answer times with at least six prior unassisted observations at the same level and skill. Interruptions can affect timing.
- **Progress** shows the latest 60 attempts per quest and mode. Snapshot updates replace the current attempt. Track chart help, order errors, missed ships, false alarms, rune shifts, signals, relic rotations, seals, rescue distance and fuel. Time to lane measures first alignment after packet visibility and can be zero. It is not reaction time. Two failures among the last three finished attempts activate Guided for the next new sector in that world and mode. Attempts never enter the skill likelihood. Download local quest data as JSON, print the practice report or save it as PDF.
- **Pocket arcade** adds six short games at #arcade. Each first win earns 20 XP. Finished runs appear on the activity calendar. Leaving a board ends that round. Clear practice also clears arcade records.
- **Offline** support is enabled in production builds on HTTPS or localhost, hosted at the domain root. Allow the first visit to finish caching before going offline. Only built assets are cached. Optional local AI routing requires an available server.
- **Volunteer feedback** under Progress is an optional six-item usability form for adults. Volunteers can save their ratings and language locally. Nothing is sent automatically. This custom form is not a standardized usability scale.

## Profiles and progress

Select your portrait in the header to create or switch local profiles. The [explorer editor](studio.png) saves a name, skin tone, hairstyle, hair color, glasses, headwear, jersey color and number per person. The first profile retains any previous Mindloom practice. Profiles are separate local records, accessible to everyone sharing this browser. Each submitted training round earns 10 participation XP and every 100 XP advances a level. A streak can continue through today if you practiced yesterday. These rewards do not affect the Bayesian model.

Select a colored region on the dashboard to open that domain. Switch to Radar for a six-axis view with optional uncertainty bars. A closed polygon appears only after all six domains have evidence. The [player card](player-card.png) shows a participation level and six task estimates. Change the card view to a finished checkpoint for fixed-level accuracy. Download either view as SVG. No overall cognitive rating is calculated.

Progress has a rolling 365-day activity grid and calendar-year views. Select a square or use arrow keys to inspect a day. Each training answer, completed checkpoint and distinct game and mode played that day contributes once. The four-week calendar, streak and weekly rhythm cover training answers only. Historical training and checkpoint dates are preserved. Older quest saves have no timestamps, so daily play tracking begins with this version. The history export covers training trials.

## Play and personalize

Choose **World map** in Quests to launch any world from the [progress map](map.png). Scarves unlock at 400, 900 and 1,400 XP. Equip them in Profiles to wear them on your card and in games.

Choose **Get started** on Home, or reopen **Guided setup** in Settings. Cheer on your explorer, take a break or catch three stars together. Jersey stars and card colors change at levels 1, 5, 10 and 15. The Focus, Arcade and Spark interfaces are independent of the explorer design.

### Lantern Trail and the island workshop

[Play view](trail.png) · [Island workshop](workshop.png)

Open **Quests → Lantern Trail** to play nine floating islands with your explorer. Tap a neighboring tile or use Q/E, A/D and Z/C for the three pairs of directions. Light the lanterns in order, then reach the arch. Gates reverse on each move. W waits and U undoes a step. Portals move you to their twin. Finishing earns a star and collecting the gem earns another. For a third, bring the gem within the move target without using hints on that run. The target is the shortest gem route plus 4, 2 or 0 moves from the planning tier when the run starts. The daily puzzle uses a local calendar date and zero extra moves for everyone.

Each best star adds 10 XP once per island or date. Progress shows the last 50 finishes, including moves above the shortest path for the goal achieved, hints and undos. Undo removes a move from the scored path. Reset starts a fresh attempt. The calendar estimates activity time from the intervals between moves, capped at 30 seconds per move. These are recreational records. Neither they nor the expedition medals update the Brain Twin.

Choose **Design an island** to swap tiles, change gaps and build a puzzle in one of three layouts. The workshop checks that you can finish with the gem before enabling a test run. The latest draft is saved per profile. Copy its code to keep other versions or exchange a layout. A code contains only a layout identifier and tile positions. Test runs are temporary and award no campaign XP. Clearing practice also removes the workshop draft and trail records.

### Expeditions

[Quest library](quests.png) · [Lighthouse Isles in play](isles.png) · [On foot in the Shifting Canopy](canopy.png)

Open **Quests** to steer a cargo boat, tow ships, navigate shifting forest gates, steer a courier, rotate temple relics or operate a Mars rescue rover. Junior has two sectors per game and Standard has three. Use WASD or arrows to move, E or Space to interact, Q for secondary actions and Escape to pause. Touch pads, a manual, optional sound and fullscreen are available. Menus, controls and field manuals support English, French and Arabic. French and Arabic also cover initial objectives across all six worlds, harbor chart items and several live messages. Some event text, game titles and in-world labels remain in English. Canvas exploration has no full screen-reader equivalent.

Your profile’s explorer walks through the forest and temple and pilots the vehicles in the other four worlds. Edit your appearance in Profiles. The game pauses while the editor is open. Progress includes a quest journal with scores and resume links for each local profile and mode.

The Brain Twin suggests a world and sets the challenge for each new sector using that skill’s practice estimate. Expand the tier above the game to compare the saved rules with the next recommendation. Guided offers more chart time, slower traffic, lower resource costs or temple clues. Stretch can shorten recall time, accelerate signals, remove the forest guide ring or reduce hearts. Resuming and retrying retain the current rules. Older saves keep their original settings until the next sector.

The [policy](src/adventure/game-runtime/challenge.ts) uses pilot thresholds on the model’s latent scale. Guided applies with fewer than three unassisted answers, standard deviation above 0.88 or mean below −0.35. Otherwise Stretch requires at least six answers and a mean minus half a standard deviation of at least 0.55. Other sectors use Steady. These settings have yet to be calibrated with players.

Each profile, game and mode has a separate local save. Each unique sector earns 30 XP and finishing a world for the first time adds 50 XP per mode. Replaying keeps the best score and never duplicates those rewards. Choose the linked controlled exercise to collect new evidence at the model's suggested level. Game performance never updates the posterior.

**Checkpoints** appear under Brain Twin and Progress. Compare completed 18-round runs, three rounds per domain at level 3 of 5. No hints, adaptation, XP or training updates apply. The comparison is descriptive. Item difficulty and test reliability remain unvalidated. The history export covers training trials. Clearing practice also removes the active profile’s quest saves and checkpoints.

Each sector has three goals and a debrief. Retry a cleared sector before advancing to improve its medal. Progress compares the two latest scored wins within the same world, audience, sector, tier and cruise-use category. Any use of cruise counts as one category. Elapsed time can still depend on how long a player used it.

Practice now varies number patterns, distributes targets across the full field, mixes rule sequences and uses similar route choices. Number patterns and routes include a worked answer. The checkpoint and study item generators remain unchanged. Earlier simulated calibration figures do not measure the difficulty of the new questions.

## Try it

The live app uses GitHub Pages. To reproduce that build under the /Mindloom/ path, run `node pages-build.mjs` after installing dependencies. The published branch is `codex/pages`. The optional local language service is unavailable on the public site.

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and visit http://localhost:5198. No account, database, API key or GPU is required for the core experience. For static hosting run `npm run build` and serve the contents of dist. Hash routes work without server rewrites.

1. Open Settings. Pick a language, session length, goal and optional focus. Large text, contrast, reduced motion and a simpler home view are available.
2. Start a session or pick one exercise under Training. Use Tab and Enter or Space. Each exercise has three rounds. Memory previews are self-paced. Hints reveal the solution and exclude that round from estimation.
3. Open Brain Twin to see which domains have evidence. Ask the coach why an exercise was selected. Use Progress to inspect sessions or clear answers.

Exercise responses, settings, timestamps and durations are stored in this browser's local storage. Anyone using the same browser profile may see the history. Clearing site data removes it. There is no account sync. Returning to another page during a session keeps submitted rounds and ends the session.

## What the AI does

```mermaid
flowchart LR
  A[Six exercises] --> B[Local trial log]
  B --> C[Difficulty-aware likelihood]
  C --> D[Six Bayesian posteriors]
  D --> E[Rank 30 choices]
  E --> F[Next exercise]
  F --> A
  E --> G[Evidence-based coach]
  D --> H[Brain Twin]
  B --> I[Progress]
  H --> J[Quest settings]
  J --> K[Six immersive quests]
  J --> L[Lantern Trail move target]
  K --> M[Attempt summaries]
  M --> J
  M --> I
```

- **Measurement.** Sequence recall, target search, changing classification rules, number matching, pattern completion and route ordering each have five levels. A round records its prompt, expected and actual answer, error category, assistance, elapsed time and settings. Time includes thinking, preview and interruptions. It never lowers a score. Speed practice therefore measures matching correctness in the model.
- **Estimation.** Each domain starts with a discretized standard normal prior on 81 points from −4 to 4. The success likelihood is sigmoid(ability − difficulty), with difficulties −2 through 2. Each unassisted observation reweights and normalizes that distribution. The display rescales its mean and standard deviation to a 0–100 scale. Blank domains have no unassisted observations. These are uncalibrated exercise estimates. They have no clinical interpretation.
- **Recommendation.** Expected information gain in bits is binary entropy of predicted success minus expected conditional entropy. We compare that gain, proximity to 75% predicted success, estimated practice need, chosen focus, variety over the last five responses and a repeat penalty. Explore, Practice and Balanced change their weights in [model.js](src/model.js). The system re-ranks after each exercise and avoids duplicate domains within a session. Duration assumes about 20 seconds per round. There is no countdown.
- **Coach.** The model determines the recommendation. Fixed multilingual templates display verified estimates, observed accuracy and the plan. Common questions route locally. In development or Vite preview, unmatched questions can use a local Ollama server at 127.0.0.1:11434 with gemma3:4b or MINDLOOM_MODEL. Only the question goes to this optional service. The server accepts one of four intent labels and drops other model output. There is no generated medical advice or model-authored score. Static hosting has no model endpoint. The local model timed out intermittently in testing, so the three topic buttons remain available.

## Evaluation

Run `npm run audit:boards` to rebuild [the board audit](sky-audit.json). A separate distance search cross-checks the game solver, and the test replays both routes on all nine campaign islands and 31 daily layouts dated December 2026. The evaluation lab shows move counts and checks when waiting or portals are essential to the shortest gem route. These measure puzzle properties only. With the dev server running, `npm run trail` plays the campaign and daily board, checks keyboard and touch controls, reloads saved progress, and imports and plays a custom island.

### Paired prediction audit

Run `npm run calibrate` to reproduce [the frozen coefficients](src/weights.js) and [the audit](calibration.json). The [calibration script](calibrate.mjs) fits regularized logistic regression using 36,000 synthetic responses from 600 learners. Features include the original log odds, exercise difficulty, an evidence-count term and interaction, plus the recent difficulty-adjusted residual across other skills. The calibrated chance drives level targeting, coach percentages and forecasts. The underlying domain posterior and information gain remain Bayesian. Quest results and hints do not train the calibrator.

Training uses a mixture of random and version 2.0 adaptive choices. Testing uses four independent seeds and 1,000 new synthetic learners from the same generator. Both predictors receive the same version 2.0 exercise sequence, with predictions refreshed before each answer. The simulated population has variable slopes, guessing and lapse rates, and five ability trajectories. This isolates probability quality on the original policy. It does not evaluate a new curriculum end to end.

| 60,000 held-out synthetic answers | 2.0 | 2.1 |
| --- | ---: | ---: |
| Brier score ↓ | 0.22364 | 0.22258 |
| Ten-bin expected calibration error ↓ | 2.95% | 1.05% |
| Mean log loss ↓ | 0.63921 | 0.63664 |
| Classification accuracy at 50% ↑ | 65.035% | 65.075% |

The paired mean Brier difference was −0.00106 (approximate 95% interval across learners −0.00145 to −0.00068). Classification accuracy increased by 0.04 percentage points. Simulation alone cannot establish how forecasts perform for real people. The live pilot uses the new policy and freezes the forecasts before displaying each exercise. The facilitator review compares both versions on that same sequence without fitting to volunteer data.

Run `npm run pilot` with the development server running for the consent-to-review browser test. It checks profile isolation, withdrawal, hints, downloads, duplicate rejection and local analysis.

### Earlier exercise selection benchmark

Run `npm run games` for the scene and physics suite. With the dev server running, `npm run adventure` plays all six games, checks save restoration and completes a Junior Orbit Interceptor run with keyboard inputs. It also checks onboarding, profile isolation, character edits, localized controls, checkpoints, journal links and changes in the recommended tier after practice. Use Node 24 with Playwright Chromium or set EDGE=1 for Microsoft Edge.

Run `npm test` for model, exercise, language and coach checks including 50 generated evidence profiles. These are deterministic tests, not 50 LLM conversations. Run `npm run evaluate` to reproduce [results.json](results.json). With the dev server running, install Playwright Chromium via `npx playwright install chromium` and run `npm run browser`. Set EDGE=1 to use installed Microsoft Edge. The browser script exercises all six domains and checks layout overflow at 375, 768, 1024 and 1440 pixels with enlarged text in all languages. The optional demo script uses the same browser and requires FFmpeg on PATH or FFMPEG set to its executable.

[Evaluation lab screenshot](evaluation.png) · [Reproducible experiment](simulate.mjs) · [Results and confidence intervals](results.json)

Run `npm run evaluate` to regenerate the frozen 2.0 strategy comparison. It explicitly uses the original probabilities. The dashboard at #research loads the bundled report on demand. Select a cohort, change metrics, select a strategy to inspect its ten-bin calibration table or download the entire report. The dashboard uses no personal data. Run `npm run insights` with the dev server running for browser checks. Run `npm run build` then `node offline-browser.mjs` to verify the production cache.

Five seeds × five scenarios × 40 independent learner draws give 1,000 simulated learners. Each strategy receives the same starting abilities and response draws per learner. Across seven strategies, 20 blocks of three answers produce 420,000 simulated responses. The selector re-ranks after each block, with no within-session domain exclusion. The simulator uses a guessing floor of .08, a .06 lapse floor and domain slopes of .85 or 1.2. Starting abilities are uniform on [−2, 2]. Two blocks occur per day. Stable ability stays fixed. Learning adds .055 per block. Returning introduces a 28-day gap and a .65 drop halfway through. Slowing subtracts .05 per block as a fatigue proxy. Variable adds independent uniform shifts of ±1 per block. These are assumptions, not measurements.

| Strategy | In target range | Final mean absolute error | Brier score | Accuracy | Within one SD |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed | 35.0% | 0.747 | 0.234 | 58.9% | 48.7% |
| Random | 26.9% | 0.826 | 0.203 | 69.2% | 50.0% |
| Heuristic | 31.6% | 0.730 | 0.246 | 54.7% | 50.7% |
| Static | 48.6% | 0.760 | 0.226 | 65.2% | 47.7% |
| No gain | 51.9% | 0.839 | 0.219 | 67.2% | 51.0% |
| No target | 30.0% | 0.740 | 0.247 | 53.2% | 50.4% |
| Adaptive | 48.3% | 0.763 | 0.226 | 65.1% | 51.4% |

Fixed rotates domains at level 3. Random samples a domain and level. Heuristic rotates domains and moves one level after a majority of successes or failures. Static uses the adaptive policy without time discounting. No gain and No target remove one ranking contribution each. The target band is a true success probability of 60–85%. Accuracy thresholds predictions at 50%. Brier scores average squared probability error. ECE weights absolute calibration gaps by bin size. Strategies select different tasks, which affects prediction comparisons. Mean absolute error is measured in latent units over six domains. Intervals are approximate normal 95% intervals on learner averages, with paired differences for the challenge comparison. They describe simulation variability only.

Adaptive exceeded the simple heuristic by 16.7 percentage points in the target band (95% interval 15.7–17.7). The heuristic estimated skill more accurately. Static narrowly beat adaptive on both pooled metrics. Removing information gain raised target coverage at the expense of estimation error. No overall superiority or cognitive improvement follows from these results.

The separate Lighthouse timing experiment uses a synthetic required reading time of 11 − 3 × final memory ability plus uniform noise from −3 to 3 seconds. After adaptive practice, 56.7% fit the selected chart time versus 40.1% with ten seconds fixed. The adaptive policy allowed 11.93 seconds on average. This checks the timing policy only. It does not simulate full game performance. No human study or formal accessibility audit has been completed.

## Prior work and event contributions

Mindloom builds on AI4Brain's cognitive practice concept, six-domain framing and earlier Brain Twin ideas. The first commit isolates four pre-existing TypeScript helpers from AI4Brain's src/games folders in [src/legacy](src/legacy). They supply the sequence bank and comparison, target positions, rule/card data and number puzzles. The restored dashboard also uses AI4Brain’s original BrainMap region paths, territory colors and cognitive-radar geometry. The personalized human portrait and six-stat card build on the ExplorerAvatar, ExplorerCard and V2 dashboard concepts. Earlier iterations used AI4Brain fox sprites, now retired. The dashboard and calendar adapt the earlier Focus and adventure design patterns to Mindloom’s measured trials.

The original AI4Brain project also supplied the six Canvas games, simulation engine, scene tests, terrain atlas, world landscapes, interruption and motion helpers and expedition mechanics. The Orbit Interceptor browser test adapts its keyboard playthrough helper. These pre-event assets and mechanics are reused. New integration work connects worlds to the recommender and controlled practice, separates saves by profile and mode, tracks unique sector rewards, and implements the Mindloom companion editor, interactions, themes, setup and fixed-level checkpoints.

For ForgeHacks we built a separate application, including the new interface and landscape illustration, multilingual and accessible controls, exercise runner and variants, quick matching and route puzzles, trial storage, Bayesian estimator, information-gain ranking, evidence-based coach, local intent integration, analytics, simulation, tests and demo. OpenAI Codex assisted with implementation, testing and documentation. The original project's database, credentials, Git history and application shell are excluded.
