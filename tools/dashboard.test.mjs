// scripts/dashboard.py, the "Waiting on Jason" box (Jason, 2026-11-30): it lists only what blocks the current
// release; HANDOFF's "### Later (0.4.0 and up)" items are shown folded under it, with a count.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const HANDOFF = `# Handoff (test)

## Dashboard (read by scripts/dashboard.py)

- **Next:** something.

### Waiting on Jason

Only what blocks 0.3.1.

- **Google's review of the beta.** Tell Claude what Google
  says.
- **Three guide questions.**

### Later (0.4.0 and up)

Folded on the dashboard.

- **Home Assistant mockups.** 15 questions.
- **Fish.** Sources question 5 first.
- **A light theme (T-087).**

### Testing needed from you

Nothing owed today.

## Restart

- not a dashboard item
`;

/** Runs a few lines of Python with scripts/dashboard.py imported as `d` and HANDOFF (or `input`) as `text`; returns stdout. */
function py(code, input = HANDOFF) {
  const r = spawnSync(
    'python3',
    ['-c', `import sys, json\nsys.path.insert(0, "scripts")\nimport dashboard as d\ntext = sys.stdin.read()\n${code}`],
    { encoding: 'utf8', input },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}
const SECTIONS = `
waiting = d.bullets(d.handoff_section(text, "Waiting on Jason")[1])
later = d.bullets(d.handoff_section(text, d.LATER_HEADING)[1])
`;

test('Later is its own HANDOFF subsection: its items are not in Waiting on Jason', () => {
  const out = JSON.parse(py(`${SECTIONS}print(json.dumps([waiting, later]))`));
  assert.equal(out[0].length, 2);
  assert.match(out[0][0], /Google's review of the beta\.\*\* Tell Claude what Google says\./);
  assert.deepEqual(
    out[1].map(i => i.split('.')[0]),
    ['**Home Assistant mockups', '**Fish', '**A light theme (T-087)'],
  );
});

test('the Later items are folded under Waiting on Jason, with a count', () => {
  const html = py(`${SECTIONS}print(d.waiting_html(waiting, later))`);
  const fold = html.indexOf('<details');
  assert.ok(fold > 0, 'a folded block');
  assert.doesNotMatch(html, /<details[^>]*\sopen/, 'folded, not open');
  assert.match(html, /<summary class="sub">Later \(0\.4\.0 and up\): 3<\/summary>/);
  const shown = html.slice(0, fold);
  const folded = html.slice(fold);
  assert.match(shown, /review of the beta/);
  assert.match(shown, /Three guide questions/);
  for (const item of ['Home Assistant mockups', 'Fish', 'A light theme']) {
    assert.doesNotMatch(shown, new RegExp(item), `${item} is not in the open list`);
    assert.match(folded, new RegExp(item), `${item} is in the folded list`);
  }
});

test('with nothing waiting, the box says so and still offers Later', () => {
  const html = py(`${SECTIONS}print(d.waiting_html([], later))`);
  assert.match(html, /Nothing right now\./);
  assert.match(html, /Later \(0\.4\.0 and up\): 3/);
});

test('with no Later items there is no Later fold', () => {
  const html = py(`${SECTIONS}print(d.waiting_html(waiting, []))`);
  assert.doesNotMatch(html, /Later \(0\.4\.0 and up\)/);
});

// The "Testing needed from you" card (Jason, 2026-12-01): wrapped values are kept whole, and the summary
// shows only the amount of time, with the rest of Minutes on its own line.
const TESTS = `#### A phone test (T-121)

- **Minutes:** about 20, on your phone. Claude lists each step first.
- **When:** after beta.3 is live on the closed track
  (T-120), with your Google account under License testing.
- **Do:**
  - Buy Pro with the test card; close and reopen
    the app.
  - Restore purchase.
- **Judge:**
  - After buying: Pro is on; still on
    after a restart.
- **Not yours:** the fake states and the locked reboot: done on
  the emulators, all pass.

#### A short test

- **Minutes:** 5 min
- **When:** any time.

#### No minutes

- **When:** later.
`;
const PARSE = `tests = d.handoff_tests(text)\n`;

test('a wrapped field value is joined to the line it continues', () => {
  const f = JSON.parse(py(`${PARSE}print(json.dumps(tests[0]["fields"]))`, TESTS));
  assert.deepEqual(f.When, [
    'after beta.3 is live on the closed track (T-120), with your Google account under License testing.',
  ]);
  assert.deepEqual(f['Not yours'], ['the fake states and the locked reboot: done on the emulators, all pass.']);
});

test('a wrapped sub-bullet is joined to the sub-bullet it continues', () => {
  const f = JSON.parse(py(`${PARSE}print(json.dumps(tests[0]["fields"]))`, TESTS));
  assert.deepEqual(f.Do, ['Buy Pro with the test card; close and reopen the app.', 'Restore purchase.']);
  assert.deepEqual(f.Judge, ['After buying: Pro is on; still on after a restart.']);
});

test('the summary shows only the time; the rest of Minutes is its own line', () => {
  const html = py(`${PARSE}print(d.tests_html(tests))`, TESTS);
  const cards = html.split('<details').slice(1);
  assert.match(cards[0], /<span class="sub">\(about 20 minutes of your time\)<\/span><\/summary>/);
  assert.match(cards[0], /<div class="sub">on your phone\. Claude lists each step first\.<\/div>/);
  assert.match(
    cards[0],
    /When: after beta\.3 is live on the closed track \(T-120\), with your Google account under License testing\./,
  );
  assert.match(cards[0], /<li>the fake states and the locked reboot: done on the emulators, all pass\.<\/li>/);
  assert.match(cards[1], /\(5 min of your time\)/);
  assert.doesNotMatch(cards[1], /minutes/);
  assert.equal((cards[1].match(/<div class="sub">/g) || []).length, 1, 'only the When line');
  assert.match(cards[2], /\(\? of your time\)/);
});

test('Releases at a glance starts folded, like the other sections below Today (CLAUDE.md)', () => {
  const html = py('print(d.render())');
  assert.match(html, /<details class="sec"><summary>Releases at a glance<\/summary>/);
});

const USAGE = `# Usage log

## Time and tokens (counted 2026-12-01 09:13 by \`scripts/usage_count.py\`)

Method text.

| Measure | Value |
|---|---|
| Calendar time | 19 d 23 h 45 min, from the first commit (2026-11-11 09:28) to 2026-12-01 09:13 |
| Git-estimated hours | 3 d 9 h 44 min (81 h 44 min) in 25 blocks on 14 days, 499 commits |
| Main thread active | 2 d 19 h 22 min (67 h 22 min) in 35 sessions |
| Agents active | 0 d 17 h 27 min (17 h 27 min) in 113 agent runs; agents overlap, so this is more than time on the clock |
`;

test('the usage log headline is shown: calendar, git hours and commits, main and agents active', () => {
  const html = py('print(d.time_headline(text))', USAGE);
  assert.match(html, /Project so far \(counted 2026-12-01 09:13\)/);
  assert.match(html, /calendar <span class="?num"?>19 d 23 h 45 min<\/span>/);
  assert.match(
    html,
    /git-estimated <span class="?num"?>3 d 9 h 44 min<\/span>, <span class="?num"?>499<\/span> commits/,
  );
  assert.match(html, /main thread active <span class="?num"?>2 d 19 h 22 min<\/span>/);
  assert.match(html, /agents active <span class="?num"?>0 d 17 h 27 min<\/span> \(agents overlap\)/);
});

test('a usage log without the counted headline shows no headline', () => {
  assert.equal(
    py(
      'print(d.time_headline(text))',
      '# Usage log\n\n## Time and tokens (old)\n\n| Measure | Value |\n|---|---|\n| Git-estimated hours | 55.0 h |\n',
    ).trim(),
    '',
  );
});

test('regression: the Time and tokens heading is one line, also when the section is the last of the file', () => {
  const [title, body] = JSON.parse(py('print(json.dumps(d.time_tokens_section(text)))', USAGE));
  assert.equal(title, 'Time and tokens (counted 2026-12-01 09:13 by `scripts/usage_count.py`)');
  assert.match(body, /^\s*Method text\.\n\n\| Measure \| Value \|/);
  assert.match(body, /\| Agents active \|/);
});

const NESTED = `## Dashboard

### Waiting on Jason

- **1. Around 2026-12-08, five things:**
  - **License testing:** your own account only.
  - **Store listing:** it ends with "Free." Replace that
    and keep the rest.
- **2. Send beta.3 for review.** Wrapped
  onto a second line.

### Later (0.4.0 and up)

- **Fish.**
`;

test('sub-lines of a Waiting on Jason item are shown as a list under it, not run together', () => {
  const html = py(
    'w = d.bullets(d.handoff_section(text, "Waiting on Jason")[1], nested=True)\nprint(d.waiting_html(w, []))',
    NESTED,
  );
  const items = html.split('<ul class="items">');
  assert.equal(items.length, 3); // the outer list and one inner list
  assert.match(items[1], /^<li><(b|strong)>1\. Around 2026-12-08, five things:<\/(b|strong)>$/);
  assert.match(items[2], /^<li><(b|strong)>License testing:<\/(b|strong)> your own account only\.<\/li>/);
  assert.match(
    items[2],
    /<li><(b|strong)>Store listing:<\/(b|strong)> it ends with (&quot;|")Free\.(&quot;|") Replace that and keep the rest\.<\/li><\/ul><\/li>/,
  );
  assert.match(
    items[2],
    /<li><(b|strong)>2\. Send beta\.3 for review\.<\/(b|strong)> Wrapped onto a second line\.<\/li><\/ul>/,
  );
});

test('without nested, sub-lines are joined to their item as before (Today and other lists)', () => {
  const out = JSON.parse(py('print(json.dumps(d.bullets(d.handoff_section(text, "Waiting on Jason")[1])))', NESTED));
  assert.equal(out.length, 2);
  assert.match(out[0], /five things:\*\* - \*\*License testing:\*\* your own account only\. - \*\*Store listing/);
});
