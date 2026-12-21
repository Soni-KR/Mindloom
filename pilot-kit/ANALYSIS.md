# Pilot analysis plan · ML-P1-2.1

Freeze the plan, code and model before the first real visit. This is a prospective, single-visit feasibility study. The question is whether probability forecasts for the next controlled answer improve on the previous version under the same task sequence. The pilot does not estimate learning, retention, clinical performance or long-term game effects.

## Protocol

The first pass covers six domains with three responses per domain. The second repeats the structure with an updated recommendation. Within each pass, select the highest-ranked unused domain under Balanced settings, then freeze the exercise level for that block. Predictions refresh before every answer. The 2.0 and 2.1 models see the same prior responses. The calibrated model chooses the exercise. Only unassisted answers update skill likelihoods. Time decay is inactive within the visit. Hints are permitted and counted but excluded from prediction metrics.

A forecast slider task and an optional harbor game follow the scored trials. Six optional 1–5 ratings cover ease, clarity, challenge, usefulness, access and willingness to return. They are custom questions, not a standardized scale. Each volunteer can decline to share a completed visit. The app saves no partial records.

## Review

Open /?review=1 on the same build. Select the complete set of agreed files in one import. Files are parsed in the browser. They are not added to the app’s local profile store. Each batch replaces the previous one. Close the review tab when finished.

The reviewer checks the exact fields, protocol version, bounds, duplicate participant codes and all 36 pairs of forecasts by replaying the answer stream. This catches inconsistent files, not falsified consent or repeated participation under different codes. The whole batch is rejected on one error. If necessary check files in smaller groups, resolve duplicated copies and reload the entire valid batch. Do not mix in classroom exercises, synthetic demos or automated browser runs.

**Primary outcome.** For each volunteer with at least one eligible answer, average (predicted probability − binary outcome)² separately for each version. Subtract the 2.0 average from the 2.1 average and average those differences equally across people. Negative favors 2.1. The dashboard displays a descriptive normal interval of ±1.96 standard errors across people from ten contributors. Small-sample uncertainty can be substantial. Do not claim statistical validation from this pilot.

**Secondary outcomes.** The two version rows pool eligible trials and may differ from the person-weighted summary when hint usage varies. Compare log loss, accuracy at 50%, and expected calibration error using ten equal-width bins weighted by trial count. Inspect the first and second halves separately, report denominators, and describe any degradation. Do not refit on these records and then use them to claim independent validation. Use a new cohort for that.

**Feasibility.** Use consented starts as the denominator for overall completion from the facilitator tally. The review tool only sees completed, shared files. Report slider use, loading a crate and optional item distributions among shared records. A skipped quest and a very short attempt can both yield zero seconds. Use observation notes for task interpretation. Avoid reporting small identifiable subgroups.

## Export dictionary

- protocol, code, lang — locked release, random 16-character code, en/fr/ar.
- rows — ordered task records. d and l are zero-based domain and difficulty indices. Domain order is memory, attention, flexibility, processing speed, reasoning and planning. raw and chance are 2.0 and 2.1 predictions made before the current answer. ok is correctness, hints is 0 or 1, seconds is rounded elapsed question time capped at an hour, including reading and interruptions.
- forecastUsed — whether the days slider changed.
- quest — last saved attempt's elapsed seconds, completed delivery steps, chart aids and wrong cargo errors. loaded indicates any observed cargo pickup. These fields do not alter practice forecasts.
- ratings — six integers from 1 to 5 or null when skipped. No prompts, exact responses, names, email addresses, dates or device identifiers are exported.
- The aggregate download omits codes and trial sequences. Keep it private until disclosure review.
