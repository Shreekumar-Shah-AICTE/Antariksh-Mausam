# Accessibility

Target: **WCAG 2.2 AA**, in English, Hindi and Gujarati, on desktop and phone.

## What the app does

| Need | How | Where |
| --- | --- | --- |
| Keyboard | Everything is a real `button`, `a`, `input` or `select`; the first Tab reaches a skip link to the content; visible `:focus-visible` rings; presenter mode uses ← → | `src/app/App.tsx`, `src/styles/base.css` |
| Screen readers | One `h1`, one `h2` per section (focusable, so navigation can move focus to it), landmarks; live regions for the assistant's answers, the replay narration, the radio status, quiz verdicts and toasts | `src/features/assistant/Assistant.tsx`, `src/features/replay/ReplayPlayer.tsx`, `src/features/learn/Quiz.tsx` |
| Charts | The Kp chart has a caption and a real data table; the magnetometer traces are labelled images whose label states the swing in words and numbers; colour is never the only signal (levels are written as words: Quiet, Active, Storm) | `src/features/kp/KpChart.tsx`, `src/ui/DeltaChart.tsx` |
| Language | `lang` on `<html>` follows the chosen language (`en-IN`, `hi-IN`, `gu-IN`); English NOAA messages keep `lang="en"` inside Hindi or Gujarati pages | `src/state/prefs.tsx`, `src/features/alerts/LatestAlerts.tsx` |
| Reading level | Three explain levels (Kid, Student, Scientist) for the same data | `src/i18n/*.ts` |
| Listening | Read-aloud for answers and the radio bulletin, with a transcript shown as it plays | `src/features/radio/` |
| Motion | `prefers-reduced-motion` turns off animation; the replay only plays when asked | `src/styles/motion.css`, `src/features/replay/ReplayPlayer.tsx` |
| Touch | Targets are at least 44 × 44 px | `--target` in `src/styles/tokens.css` |
| Contrast | Every text/background pair is computed from the design tokens and must pass AA | `src/styles/contrast.test.ts` |
| Dialogs | The tour is a modal `dialog` that traps focus and closes with Esc | `src/features/tour/Tour.tsx` |

## How it is checked

- **axe-core** over the whole rendered app in each language (`src/app/a11y.test.tsx`) and in a real browser on desktop and phone, with colour contrast (`e2e/app.spec.ts`).
- **Keyboard** test in the browser: the first Tab lands on the skip link and Enter moves focus to the content (`e2e/app.spec.ts`).
- **jsx-a11y** lint rules with zero warnings allowed (`eslint.config.js`).
- **Contrast** maths in a unit test, so a token change that breaks AA fails CI.
