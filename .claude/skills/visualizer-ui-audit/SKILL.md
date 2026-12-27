---
name: visualizer-ui-audit
description: Audit how an Algora visualizer actually LOOKS and reads in the browser - measure overlaps, clipping, text size and canvas size at five viewports, then read the screenshots and list defects. Use after building or changing any visualizer or player layout, when the user says the UI looks bad or "AI slop", or before declaring an animation done.
argument-hint: "[practice-slug or /algorithms/slug]"
allowed-tools: Read, Grep, Glob, Bash
---

# Audit a visualizer visually

Automated sweeps prove the numbers are right. They found **none** of these defects, which were all
caught only by opening the page: grid running under the controls, land and water the same colour,
chips overflowing, a bracket through the index digits, a success flash drawn red, half-linked and
finished edges looking identical, a legend label that was false in the second phase.

Target: **$ARGUMENTS** (default: the question or algorithm just changed).

## Procedure

1. Start from the rules in `docs/visualizer-quality-bar.md` section 2 (C, B and D especially).
2. Write a **throwaway** spec `e2e/zz-audit.spec.ts` (template in `measure-template.md` in this
   folder). Run: `bunx playwright test e2e/zz-audit.spec.ts --reporter=line`. The dev server starts
   itself (port 5187); clicks before hydration are lost, so the template retries them.
3. Viewports: 1440x900 (primary), 1280x720 (13" laptop), 390x844 (phone). Add 2560x1440 and
   820x1180 when layout changed. Step to the first third, the middle and the final frame.
4. **Read every screenshot** with the Read tool (images are in the OS temp dir, names in the spec).
   Do not summarise numbers instead of looking.
5. Write the findings as a list: for each defect, *what you see*, *where*, *which rule it breaks*,
   *the fix*. Use these questions for each screenshot:
   - Is the drawing the biggest thing? Would a student's eye land on it first?
   - Does the sentence match what is highlighted right now?
   - Is any label touching a node, a cell, a badge, a bracket, another label, or the card below?
   - Is anything cut off (controls, panel text, chips)?
   - Does every legend entry describe this question and stay true in this phase?
   - Does any colour mean the opposite of the event (red for a good thing)?
   - Is the same number shown twice? Is anything decorative?
   - Could a half-done state be mistaken for a finished one?
6. Fix, re-run, **look again**. Repeat until a full pass finds nothing.
7. Delete `e2e/zz-audit.spec.ts` and `test-results/` before finishing.

## Pass criteria (1440x900 unless noted)
- 0 clipped controls at all 5 viewports; no horizontal overflow.
- 0 drawn shapes overlapping the sentence card or the stage header.
- 0 label-on-label, label-on-node, bracket-on-digit overlaps.
- Text in drawings >= 12 px everywhere; node/cell labels 14-18 px at 1440x900.
- Array cells >= 55 px wide (<= 8 values); graph canvas >= 340 px tall.
- Controls visible without scrolling at 1440x900.

Report what you saw and what you changed, and say plainly if any criterion is not met.
