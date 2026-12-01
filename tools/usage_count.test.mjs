// scripts/usage_count.py: the "Time and tokens" count of docs/design/USAGE.md (Jason, 2026-12-01). One count per
// message id; active time skips gaps over 15 min; git hours: commits within 2 h form a block, plus 30 min.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const dir = mkdtempSync(join(tmpdir(), 'usage-count-'));
after(() => rmSync(dir, { recursive: true, force: true })); // the temp folder made above, nothing else

const at = iso => Date.parse(iso) / 1000;
const user = ts => JSON.stringify({ type: 'user', timestamp: ts, message: { role: 'user', content: 'x' } });
const reply = (ts, id, model, [input, cacheWrite, cacheRead, output], sidechain = false) =>
  JSON.stringify({
    type: 'assistant',
    timestamp: ts,
    isSidechain: sidechain,
    message: {
      id,
      model,
      role: 'assistant',
      usage: {
        input_tokens: input,
        cache_creation_input_tokens: cacheWrite,
        cache_read_input_tokens: cacheRead,
        output_tokens: output,
      },
    },
  });

// A main session on Tuesday 2026-11-11 (the week of Monday 2026-11-09, New York time).
const root = join(dir, 'transcripts');
mkdirSync(join(root, 's1', 'subagents'), { recursive: true });
writeFileSync(
  join(root, 's1.jsonl'),
  [
    user('2026-11-11T14:00:00.000Z'),
    reply('2026-11-11T14:01:00.000Z', 'msg_A', 'claude-fable-5-2', [10, 100, 1000, 20]), // first block of the reply
    reply('2026-11-11T14:01:00.000Z', 'msg_A', 'claude-fable-5-2', [10, 100, 1000, 50]), // same id: counted once
    user('2026-11-11T14:10:00.000Z'),
    reply('2026-11-11T14:12:00.000Z', 'msg_B', 'claude-fable-5-2', [5, 0, 2000, 30]),
    '{"type":"attachment","timestamp":"2026-11-11T14:20:00.000Z"}', // every line with a time is activity
    user('2026-11-11T15:00:00.000Z'), // 40 min after the last line: the gap is not active time
    reply('2026-11-11T15:05:00.000Z', 'msg_C', 'claude-opus-5-5', [1, 2, 3, 4]),
    reply('2026-11-11T15:05:00.000Z', 'msg_S', '<synthetic>', [0, 0, 0, 0]), // not a model reply
    '{"type":"api-request-blob","note":"not json we count \\"type\\":\\"assistant\\""}',
    'not json at all',
  ].join('\n') + '\n',
);
// A resumed session the next Monday: it carries a copy of msg_A, then one new reply.
writeFileSync(
  join(root, 's2.jsonl'),
  [
    reply('2026-11-11T14:01:00.000Z', 'msg_A', 'claude-fable-5-2', [10, 100, 1000, 50]),
    user('2026-11-17T14:58:00.000Z'),
    reply('2026-11-17T15:00:00.000Z', 'msg_D', 'claude-opus-5-5', [7, 70, 700, 7000]),
  ].join('\n') + '\n',
);
// A transcript file with no reply is not a session.
writeFileSync(join(root, 's3.jsonl'), user('2026-11-17T16:00:00.000Z') + '\n');
// Two agents of the first session, running at the same time.
writeFileSync(
  join(root, 's1', 'subagents', 'agent-x.jsonl'),
  [
    reply('2026-11-11T14:02:00.000Z', 'msg_E', 'claude-opus-5-5', [1, 10, 100, 1000], true),
    reply('2026-11-11T14:06:00.000Z', 'msg_F', 'claude-opus-5-5', [1, 10, 100, 1000], true),
  ].join('\n') + '\n',
);
writeFileSync(
  join(root, 's1', 'subagents', 'agent-y.jsonl'),
  [
    user('2026-11-11T14:03:00.000Z'),
    reply('2026-11-11T14:05:00.000Z', 'msg_G', 'claude-haiku-5-5-20261001', [2, 0, 0, 8], true),
  ].join('\n') + '\n',
);

const COMMITS = [
  at('2026-11-11T14:00:00Z'),
  at('2026-11-11T15:00:00Z'), // 1 h after: same block
  at('2026-11-11T18:30:00Z'), // 3.5 h after: a new block
  at('2026-11-17T15:00:00Z'),
];
const NOW = at('2026-11-18T14:30:00Z');

/** Runs Python with scripts/usage_count.py imported as `u`, the fixture as `root`, `commits` and `now`; returns stdout. */
function py(code) {
  const r = spawnSync(
    'python3',
    [
      '-c',
      `import sys, json\nsys.path.insert(0, "scripts")\nimport usage_count as u\n` +
        `root, commits, now = ${JSON.stringify(root)}, ${JSON.stringify(COMMITS)}, ${NOW}\n${code}`,
    ],
    { encoding: 'utf8', env: { ...process.env, TZ: 'America/New_York' } },
  );
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}
const count = () => JSON.parse(py('print(json.dumps(u.count(root, commits, now)))'));

test('calendar time runs from the first commit to now', () => {
  const d = count();
  assert.equal(d.first_commit, COMMITS[0]);
  assert.equal(d.calendar_seconds, 7 * 86400 + 30 * 60);
});

test('git hours: commits within 2 h form a block, each block gets 30 min more', () => {
  const d = count();
  assert.equal(d.commits, 4);
  assert.equal(d.git_blocks, 3);
  assert.equal(d.commit_days, 2);
  assert.equal(d.git_seconds, 3600 + 1800 + 1800 + 1800); // 1 h block, then two single commits
});

test('main thread active time skips gaps over 15 min and counts a copied line once', () => {
  const d = count();
  // s1: 14:00 to 14:20 (20 min), then 15:00 to 15:05 (5 min); s2: 14:58 to 15:00 (2 min); the copy of msg_A adds nothing.
  assert.equal(d.main.active_seconds, (20 + 5 + 2) * 60);
  assert.equal(d.main.sessions, 2); // s3 holds no reply
});

test('agents: each run is counted by itself, so agents running together add up', () => {
  const d = count();
  assert.equal(d.agents.runs, 2);
  assert.equal(d.agents.active_seconds, (4 + 2) * 60); // x: 14:02 to 14:06; y: 14:03 to 14:05, inside x
});

test('tokens: one count per message id, the four kinds kept apart, per model, main and agents', () => {
  const t = count().tokens;
  assert.deepEqual(t.main['Fable 5.2'], { input: 15, cache_write: 100, cache_read: 3000, output: 80 });
  assert.deepEqual(t.main['Opus 5.5'], { input: 8, cache_write: 72, cache_read: 703, output: 7004 });
  assert.deepEqual(t.agents['Opus 5.5'], { input: 2, cache_write: 20, cache_read: 200, output: 2000 });
  assert.deepEqual(t.agents['Haiku 5.5'], { input: 2, cache_write: 0, cache_read: 0, output: 8 });
  assert.equal(Object.keys(t.main).includes('<synthetic>'), false);
});

test('weekly rows start on Monday, from the first week to now', () => {
  const w = count().weeks;
  assert.deepEqual(
    w.map(x => x.week),
    ['2026-11-09', '2026-11-16'],
  );
  assert.deepEqual(
    [w[0].commits, w[0].git_seconds, w[0].sessions, w[0].main_seconds, w[0].agent_seconds, w[0].agent_runs],
    [3, 3600 + 1800 + 1800, 1, 25 * 60, 6 * 60, 2],
  );
  assert.deepEqual(
    [w[1].commits, w[1].git_seconds, w[1].sessions, w[1].main_seconds, w[1].agent_seconds, w[1].agent_runs],
    [1, 1800, 1, 2 * 60, 0, 0],
  );
  assert.equal(w[0].tokens, 15 + 100 + 3000 + 80 + (1 + 2 + 3 + 4) + 2222 + 10);
  assert.equal(w[1].tokens, 7 + 70 + 700 + 7000);
});

test('durations read in days, hours and minutes', () => {
  const out = JSON.parse(
    py('print(json.dumps([u.dhm(7 * 86400 + 30 * 60), u.dhm(19 * 60), u.dhm(90061), u.hm(90061)]))'),
  );
  assert.deepEqual(out, ['7 d 0 h 30 min', '0 d 0 h 19 min', '1 d 1 h 1 min', '25 h 1 min']);
});

test('the section: the headline table, the token table with a total, the weekly rows, what is missing', () => {
  const md = py('print(u.render(u.count(root, commits, now)))');
  assert.match(md, /^## Time and tokens \(counted 2026-11-18 09:30 by `scripts\/usage_count\.py`\)\n/);
  assert.match(
    md,
    /\| Calendar time \| 7 d 0 h 30 min, from the first commit \(2026-11-11 09:00\) to 2026-11-18 09:30 \|/,
  );
  assert.match(md, /\| Git-estimated hours \| 0 d 2 h 30 min \(2 h 30 min\) in 3 blocks on 2 days, 4 commits \|/);
  assert.match(md, /\| Main thread active \| 0 d 0 h 27 min \(0 h 27 min\) in 2 sessions \|/);
  assert.match(md, /\| Agents active \| 0 d 0 h 6 min \(0 h 6 min\) in 2 agent runs; agents overlap/);
  assert.match(md, /\| Thread \| Model \| Input \| Cache write \| Cache read \| Output \| Total \|/);
  assert.match(md, /\| Main \| Fable 5\.2 \| 15 \| 100 \| 3\.0K \| 80 \| 3\.2K \|/);
  assert.match(md, /\| Agents \| all models \| 4 \| 20 \| 200 \| 2\.0K \| 2\.2K \|/);
  assert.match(md, /\| All \| all models \| 27 \| 192 \| 3\.9K \| 9\.1K \| 13\.2K \|/);
  assert.match(
    md,
    /\| 2026-11-09 \| 3 commits, git 2 h 0 min, 1 session, main 0 h 25 min, agents 0 h 6 min in 2 runs, 5\.4K tokens \|/,
  );
  assert.match(
    md,
    /\| 2026-11-16 \(so far\) \| 1 commit, git 0 h 30 min, 1 session, main 0 h 2 min, agents 0 h 0 min in 0 runs, 7\.8K tokens \|/,
  );
  assert.match(md, /claude\.ai is not counted/);
  assert.match(md, /Bee Timer/);
});

test('--write replaces only the Time and tokens section of the usage log', () => {
  const file = join(dir, 'USAGE.md');
  writeFileSync(
    file,
    '# Usage log\n\n| Task | Model |\n|---|---|\n| T-001 | Opus |\n\n## Time and tokens (counted 2026-11-18; old)\n\nold text\n\n| Measure | Value |\n|---|---|\n| Git-estimated hours | 55.0 h |\n',
  );
  const r = spawnSync(
    'python3',
    ['scripts/usage_count.py', '--root', root, '--commits', COMMITS.join(','), '--now', String(NOW), '--write', file],
    { encoding: 'utf8', env: { ...process.env, TZ: 'America/New_York' } },
  );
  assert.equal(r.status, 0, r.stderr);
  const text = readFileSync(file, 'utf8');
  assert.match(
    text,
    /^# Usage log\n\n\| Task \| Model \|\n\|---\|---\|\n\| T-001 \| Opus \|\n\n## Time and tokens \(counted 2026-11-18 09:30/,
  );
  assert.doesNotMatch(text, /old text|55\.0 h/);
  assert.equal(text.match(/^## Time and tokens/gm).length, 1);
  assert.ok(text.endsWith('\n') && !text.endsWith('\n\n'));
});
