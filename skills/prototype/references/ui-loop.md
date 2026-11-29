# The improvement loop

After every UI change on a clickable prototype, and whenever the user says "haz el loop" or "el bucle" on a screen,
the agent drives the page like the user, looks at every state, asks itself "would I change something?", fixes what
it finds and goes again, until a whole round finds nothing. Only then does it write the test and report. It was
earned on the closet prototype (2026-11, versions 160 to 168): almost every round 1 found something a green test
had missed.

## One round

1. **Drive it with a script, one tag per round.** Playwright at 393x700 (the iPhone's 393 pt width), screenshot
   the phone frame after each step, and tap the real buttons with `locator.click()` along the path the user takes,
   not `eval` shortcuts: a tap checks that the thing is on top and clickable. Collect `pageerror` events and print
   them. Keep the script (`gen/loop<name>.py <tag>`) so the next round is one command.
2. **Read the screens as contact sheets.** Stitch about six screenshots side by side with PIL and read one image,
   which costs far fewer tokens than six. Crop and zoom a strip (the dock, a row) when a detail matters.
3. **Ask "would I change something?" on every screen.** What the closet rounds actually found:
   - An element a few pixels off the screen. Measure it (`getBoundingClientRect` against its container: a
     button ending at 374 in a 370 frame) instead of judging the picture.
   - The same fact twice on one screen (a count in the filter and again in a sub line), a title that repeats the
     page's own title, a button that does what the back arrow already does.
   - Copy that contradicts the data ("goes with your five trousers" next to "1 new look"), wrong singular or plural.
   - A number that is the same for every option: the metric measures the wrong thing. Fix the metric, not the label.
   - A toast or overlay that lands on the next screen and covers its back arrow or its last row.
   - A raw, unstyled input or control next to the app's own.
   - An icon that no longer matches what its tab holds; a two-tap path where one tap would do.
4. **Fix, then run the same script with a new tag.** Say in one line per round what it found. Stop when a round
   finds nothing; a round that only confirms is the proof.

## Then prove it

- **One test file per change**, each check named for the behavior the user sees, plus the loop's own findings
  (the overflow measured, the duplicate gone), so they cannot come back.
- **Every new check must go red once.** Back up the file, break one rule, run, expect red, restore, and confirm
  with `cmp`. Also run the test against the previous published version. Count failures with `grep -c '^FAIL '`
  (with the space): `^FAIL` also matches a closing `FAILS []` line. A traceback with 0 FAIL lines is still red:
  read the exit code.
- **When a mutation stays green, the data never reaches that rule.** Change the data inside the test (remove the
  layers so two layer suggestions compete) until the check can fail, then mutate again.
- Run the whole suite, publish, and report: what changed for the user, what each round found, the evidence, and
  what was not checked (the real phone). Report it in one line; give mutation detail only when one stayed green.

## How much to run (user, 2026-11-23: "is necessary to do all of that every time??")

| Change | Run |
|---|---|
| Small (a word, a button, a link) | the test file, and only the new mutations |
| Changes how something looks | the above, plus one loop round, and read the screenshots it touched |
| A rewrite (two screens merged, a model change) | all of it, including every mutation |

On Lupa that day, the test and the loop rounds found every product bug; full mutation runs found only stale
mutations whose anchor text the rewrite had moved.

## The mutation runner

Keep one script that holds the list `(name, anchor, replacement, name of the check that must fail)` and:
- checks every anchor first and lists all that no longer match exactly once, instead of stopping at the first;
- runs about 6 mutants at a time, each on its own file (`mutant-<k>.html`), never one shared file;
- passes the target check's name to the test (`STOP_ON`), which exits on that check's FAIL instead of running the
  rest. Together these took a 94-mutant run from over 10 minutes to 134 s.
- counts a crashed test as not red (CRASH), never as red: a test that dies before the target check proves nothing.

Never edit the page while a run is going (each mutant is built from the page read at the start), and check `ps`
before starting a run so two never share files.

## Gotchas

- A CSS class name a new screen reuses is already styled elsewhere in the one-file prototype (`.more`, `.steps`,
  `.now`, `.wrow`, `.md` all clashed on Lupa; three in one session). Grep `^\.<name>` before naming a class, and
  keep a check that measures the new element (its width, its padding), so the clash goes red.

- `P.locator('#phone .x')` inside `P = page.locator('#phone')` never matches: drop the outer id.
- A scrim under an open sheet: click it with `position={'x': 20, 'y': 20}`, or the sheet intercepts the click.
- An undo toast lasts 5 s; a script that moves on at once shows it on the next screen. That is the script's pace,
  not a bug, unless the toast is the screen's own.
