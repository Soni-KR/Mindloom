# Mindloom

**ForgeHacks December 2026 · AI for Social Good**

Mindloom helps people with limited time, connectivity or access to paid tools practice six cognitive skills. It offers short, adjustable sessions in English, French and Arabic. The app uses a Bayesian recommender to decide what to practice next and shows how much evidence supports each estimate.

[Watch the captioned demo](Mindloom-demo.mp4) · [Arabic mobile view](mobile.png) · [Simulation results](results.json)

![Mindloom home page](home.png)

[Skill radar](radar.png) · [Progress dashboard](progress.png) · Screenshots with activity show automated test sessions.

## Profiles and progress

Select your portrait in the header to create or switch local profiles. The [explorer editor](studio.png) saves a name, skin tone, hairstyle, hair color, glasses, headwear, jersey color and number per person. The first profile retains any previous Mindloom practice. Profiles are separate local records, accessible to everyone sharing this browser. Each submitted training round earns 10 participation XP and every 100 XP advances a level. A streak can continue through today if you practiced yesterday. These rewards do not affect the Bayesian model.

Select a colored region on the dashboard to open that domain. Switch to Radar for a six-axis view with optional uncertainty bars. A closed polygon appears only after all six domains have evidence. The [player card](player-card.png) shows a participation level and six task estimates. Change the card view to a finished checkpoint for fixed-level accuracy. Download either view as SVG. No overall cognitive rating is calculated.

Progress has a rolling 365-day activity grid and calendar-year views. Select a square or use arrow keys to inspect a day. Each training answer, completed checkpoint and distinct game and mode played that day contributes once. The four-week calendar, streak and weekly rhythm cover training answers only. Historical training and checkpoint dates are preserved. Older quest saves have no timestamps, so daily play tracking begins with this version. The history export covers training trials.

## Play and personalize

Choose **Get started** on Home, or reopen **Guided setup** in Settings. Cheer on your explorer, take a break or catch three stars together. Jersey stars and card colors change at levels 1, 5, 10 and 15. The Focus, Arcade and Spark interfaces are independent of the explorer design.

[Quest library](quests.png) · [Lighthouse Isles in play](isles.png) · [On foot in the Shifting Canopy](canopy.png)

Open **Quests** to steer a cargo boat, tow ships, navigate shifting forest gates, steer a courier, rotate temple relics or operate a Mars rescue rover. Junior has two sectors per game and Standard has three. Use WASD or arrows to move, E or Space to interact, Q for secondary actions and Escape to pause. Touch pads, a manual, optional sound and fullscreen are available. Menus, controls and field manuals support English, French and Arabic. Some live objectives, titles and in-world labels remain in English. Canvas exploration has no full screen-reader equivalent.

Your profile’s explorer walks through the forest and temple and pilots the vehicles in the other four worlds. Edit your appearance in Profiles. The game pauses while the editor is open. Progress includes a quest journal with scores and resume links for each local profile and mode.

The Brain Twin suggests a world and sets the challenge for each new sector using that skill’s practice estimate. Expand the tier above the game to compare the saved rules with the next recommendation. Guided offers more chart time, slower traffic, lower resource costs or temple clues. Stretch can shorten recall time, accelerate signals, remove the forest guide ring or reduce hearts. Resuming and retrying retain the current rules. Older saves keep their original settings until the next sector.

The [policy](src/adventure/game-runtime/challenge.ts) uses pilot thresholds on the model’s latent scale. Guided applies with fewer than three unassisted answers, standard deviation above 0.88 or mean below −0.35. Otherwise Stretch requires at least six answers and a mean minus half a standard deviation of at least 0.55. Other sectors use Steady. These settings have yet to be calibrated with players.

Each profile, game and mode has a separate local save. Each unique sector earns 30 XP and finishing a world for the first time adds 50 XP per mode. Replaying keeps the best score and never duplicates those rewards. Choose the linked controlled exercise to collect new evidence at the model's suggested level. Game performance never updates the posterior.

**Checkpoints** appear under Brain Twin and Progress. Compare completed 18-round runs, three rounds per domain at level 3 of 5. No hints, adaptation, XP or training updates apply. The comparison is descriptive. Item difficulty and test reliability remain unvalidated. The history export covers training trials. Clearing practice also removes the active profile’s quest saves and checkpoints.

## Try it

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
```

- **Measurement.** Sequence recall, target search, changing classification rules, number matching, pattern completion and route ordering each have five levels. A round records its prompt, expected and actual answer, error category, assistance, elapsed time and settings. Time includes thinking, preview and interruptions. It never lowers a score. Speed practice therefore measures matching correctness in the model.
- **Estimation.** Each domain starts with a discretized standard normal prior on 81 points from −4 to 4. The success likelihood is sigmoid(ability − difficulty), with difficulties −2 through 2. Each unassisted observation reweights and normalizes that distribution. The display rescales its mean and standard deviation to a 0–100 scale. Blank domains have no unassisted observations. These are uncalibrated exercise estimates. They have no clinical interpretation.
- **Recommendation.** Expected information gain in bits is binary entropy of predicted success minus expected conditional entropy. We compare that gain, proximity to 75% predicted success, estimated practice need, chosen focus, variety over the last five responses and a repeat penalty. Explore, Practice and Balanced change their weights in [model.js](src/model.js). The system re-ranks after each exercise and avoids duplicate domains within a session. Duration assumes about 20 seconds per round. There is no countdown.
- **Coach.** The model determines the recommendation. Fixed multilingual templates display verified estimates, observed accuracy and the plan. Common questions route locally. In development or Vite preview, unmatched questions can use a local Ollama server at 127.0.0.1:11434 with gemma3:4b or MINDLOOM_MODEL. Only the question goes to this optional service. The server accepts one of four intent labels and drops other model output. There is no generated medical advice or model-authored score. Static hosting has no model endpoint. The local model timed out intermittently in testing, so the three topic buttons remain available.

## Evaluation

Run `npm run games` for the scene and physics suite. With the dev server running, `npm run adventure` plays all six games, checks save restoration and completes a Junior Orbit Interceptor run with keyboard inputs. It also checks onboarding, profile isolation, character edits, localized controls, checkpoints, journal links and changes in the recommended tier after practice. Use Node 24 with Playwright Chromium or set EDGE=1 for Microsoft Edge.

Run `npm test` for model, exercise, language and coach checks including 50 generated evidence profiles. These are deterministic tests, not 50 LLM conversations. Run `npm run evaluate` to reproduce [results.json](results.json). With the dev server running, install Playwright Chromium via `npx playwright install chromium` and run `npm run browser`. Set EDGE=1 to use installed Microsoft Edge. The browser script exercises all six domains and checks layout overflow at 375, 768, 1024 and 1440 pixels with enlarged text in all languages. The optional demo script uses the same browser and requires FFmpeg on PATH or FFMPEG set to its executable.

One hundred simulated users each answered 60 trials grouped in threes. Shared uniform ability profiles and response draws, domain-specific slopes, a guessing floor and a lapse ceiling deliberately differ from the estimator. The fixed strategy rotates domains at level 3. The heuristic moves one level after each block based on majority success. The adaptive strategy re-ranks in Balanced mode after each block with no within-session exclusions. MAE is mean absolute error in latent ability units. The raw baseline uses smoothed log odds of accuracy without difficulty adjustment.

| Selection | Raw MAE | Bayesian MAE after 18 | Bayesian MAE after 60 | RMSE after 60 | Within one SD | True success chance 60–85% |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Random | .784 | .828 | .641 | .790 | 56.5% | 27.7% |
| Fixed | .567 | .758 | .560 | .692 | 57.7% | 38.4% |
| Heuristic | .705 | .758 | .540 | .682 | 58.7% | 34.1% |
| Adaptive | .920 | .774 | .578 | .727 | 59.3% | 57.4% |

Adaptive selection spent the most trials in the challenge band. The heuristic had the lowest final estimation error. Uncertainty coverage suggests a need for calibration. The simulation cannot demonstrate real-world cognitive improvement. No volunteer study or formal accessibility audit has been completed.

## Prior work and event contributions

Mindloom builds on AI4Brain's cognitive practice concept, six-domain framing and earlier Brain Twin ideas. The first commit isolates four pre-existing TypeScript helpers from AI4Brain's src/games folders in [src/legacy](src/legacy). They supply the sequence bank and comparison, target positions, rule/card data and number puzzles. The restored dashboard also uses AI4Brain’s original BrainMap region paths, territory colors and cognitive-radar geometry. The personalized human portrait and six-stat card build on the ExplorerAvatar, ExplorerCard and V2 dashboard concepts. Earlier iterations used AI4Brain fox sprites, now retired. The dashboard and calendar adapt the earlier Focus and adventure design patterns to Mindloom’s measured trials.

The original AI4Brain project also supplied the six Canvas games, simulation engine, scene tests, terrain atlas, world landscapes, interruption and motion helpers and expedition mechanics. The Orbit Interceptor browser test adapts its keyboard playthrough helper. These pre-event assets and mechanics are reused. New integration work connects worlds to the recommender and controlled practice, separates saves by profile and mode, tracks unique sector rewards, and implements the Mindloom companion editor, interactions, themes, setup and fixed-level checkpoints.

For ForgeHacks we built a separate application, including the new interface and landscape illustration, multilingual and accessible controls, exercise runner and variants, quick matching and route puzzles, trial storage, Bayesian estimator, information-gain ranking, evidence-based coach, local intent integration, analytics, simulation, tests and demo. OpenAI Codex assisted with implementation, testing and documentation. The original project's database, credentials, Git history and application shell are excluded.




