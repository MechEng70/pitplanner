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

/** Runs a few lines of Python with scripts/dashboard.py imported as `d` and HANDOFF as `text`; returns stdout. */
function py(code) {
  const r = spawnSync(
    'python3',
    ['-c', `import sys, json\nsys.path.insert(0, "scripts")\nimport dashboard as d\ntext = sys.stdin.read()\n${code}`],
    { encoding: 'utf8', input: HANDOFF },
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
