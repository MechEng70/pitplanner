#!/usr/bin/env python3
"""Counts the time and tokens spent on Pit Planner and writes the "Time and tokens" section of
docs/design/USAGE.md (Jason, 2026-12-01). The dashboard shows that section, and its headline near the top.

    python3 scripts/usage_count.py            print the section
    python3 scripts/usage_count.py --write    replace the section in docs/design/USAGE.md

Sources: this repo's commits (committer time, as the count of 2026-11-18 used) and Claude Code's transcripts of this project,
~/.claude/projects/-home-jason-Documents-git-pitplanner (main files, and <session>/subagents/ for agents).
Only that folder is read, so Bee Timer and other projects are not counted.

Method (the same as the count of 2026-11-18):
- Tokens: one count per message id. A reply is written on several lines and copied into a resumed session; it
  counts once. Input, cache write, cache read and output are kept apart.
- Active time: the time between one transcript line and the next, when that is 15 min or less. Every line
  with a time counts (messages, tool results, attachments). Main thread: all main files together, so a line
  copied into a resumed session counts once. Agents: each run by itself, so agents running together add up.
- Git hours: commits within 2 h of each other form a block; a block is its length plus 30 min.
- Weeks start on Monday, local time.

Standard library only. Nothing is sent anywhere."""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRANSCRIPTS = os.path.expanduser("~/.claude/projects/-home-jason-Documents-git-pitplanner")
USAGE_MD = os.path.join(ROOT, "docs", "design", "USAGE.md")
GAP = 15 * 60  # a longer silence is not active time
BLOCK_GAP = 2 * 3600  # commits further apart start a new block
BLOCK_EXTRA = 30 * 60  # added to every block
KINDS = ("input", "cache_write", "cache_read", "output")
USAGE_KEYS = {
    "input": "input_tokens",
    "cache_write": "cache_creation_input_tokens",
    "cache_read": "cache_read_input_tokens",
    "output": "output_tokens",
}
MODEL_ORDER = ["Fable", "Mythos", "Opus", "Sonnet", "Haiku"]


# ---- small helpers -------------------------------------------------------------------------------


def epoch(ts: str) -> float | None:
    """'2026-11-11T14:00:00.000Z' -> seconds since 1970."""
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00")).timestamp()
    except (ValueError, AttributeError):
        return None


def model_name(model_id: str) -> str:
    """'claude-opus-5-5' or 'claude-haiku-5-5-20261001' -> 'Opus 5.5', 'Haiku 5.5'."""
    parts = [p for p in model_id.split("-") if p and p != "claude"]
    words = [p for p in parts if not p.isdigit()]
    digits = [p for p in parts if p.isdigit() and len(p) < 8]  # an 8-digit part is a date
    name = " ".join(w.capitalize() for w in words) or model_id
    return f"{name} {'.'.join(digits)}".strip()


def week_of(t: float) -> str:
    """The Monday of the local week that holds t, as 'YYYY-MM-DD'."""
    d = datetime.fromtimestamp(t)
    return (d - timedelta(days=d.weekday())).strftime("%Y-%m-%d")


def local(t: float) -> str:
    return datetime.fromtimestamp(t).strftime("%Y-%m-%d %H:%M")


def dhm(seconds: float) -> str:
    """Days, hours and minutes; a day is 24 hours."""
    m = int(seconds) // 60
    return f"{m // 1440} d {m % 1440 // 60} h {m % 60} min"


def hm(seconds: float) -> str:
    m = int(seconds) // 60
    return f"{m // 60} h {m % 60} min"


def tok(n: int) -> str:
    if n < 1000:
        return str(n)
    if n < 1_000_000:
        return f"{n / 1000:.1f}K"
    if n < 1_000_000_000:
        return f"{n / 1_000_000:.2f}M"
    return f"{n / 1_000_000_000:.2f}B"


def plural(n: int, word: str) -> str:
    return f"{n} {word}" if n == 1 else f"{n} {word}s"


# ---- reading -------------------------------------------------------------------------------------


def read_transcript(path: str) -> tuple[list[float], list[dict]]:
    """The time of every line of one transcript that carries one (messages, tool results, attachments,
    system lines: the count of 2026-11-18 did the same), and its model replies
    ({id, model, t, input, cache_write, cache_read, output}, one entry per line that carries usage)."""
    stamps: list[float] = []
    replies: list[dict] = []
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            if '"timestamp"' not in line:
                continue
            try:
                o = json.loads(line)
            except ValueError:
                continue
            if not isinstance(o, dict) or not isinstance(o.get("timestamp"), str):
                continue
            t = epoch(o["timestamp"])
            if t is None:
                continue
            stamps.append(t)
            msg = o.get("message")
            if o.get("type") != "assistant" or not isinstance(msg, dict):
                continue
            usage, mid, model = msg.get("usage"), msg.get("id"), msg.get("model") or ""
            if not isinstance(usage, dict) or not mid or model.startswith("<"):
                continue  # '<synthetic>' lines are written by Claude Code, not by a model
            replies.append({"id": mid, "model": model_name(model), "t": t,
                            **{k: int(usage.get(key) or 0) for k, key in USAGE_KEYS.items()}})
    return stamps, replies


def git_commit_times(repo: str) -> list[int]:
    out = subprocess.run(["git", "-C", repo, "log", "--format=%ct"], capture_output=True, text=True, check=True).stdout
    return [int(x) for x in out.split()]


def active(stamps: list[float]) -> list[tuple[float, float]]:
    """(start, seconds) for every step between two lines that is 15 min or less."""
    s = sorted(set(stamps))
    return [(a, b - a) for a, b in zip(s, s[1:]) if b - a <= GAP]


# ---- counting ------------------------------------------------------------------------------------


def count(root: str, commit_times: list[int], now: float) -> dict:
    weeks: dict[str, dict] = {}

    def week(t: float) -> dict:
        return weeks.setdefault(week_of(t), {"commits": 0, "git_seconds": 0, "sessions": 0, "main_seconds": 0,
                                             "agent_seconds": 0, "agent_runs": 0, "tokens": 0})

    # Commits and git blocks.
    commits = sorted(commit_times)
    blocks: list[list[int]] = []
    for c in commits:
        if blocks and c - blocks[-1][-1] <= BLOCK_GAP:
            blocks[-1].append(c)
        else:
            blocks.append([c])
        week(c)["commits"] += 1
    git_seconds = 0
    for b in blocks:
        length = b[-1] - b[0] + BLOCK_EXTRA
        git_seconds += length
        week(b[0])["git_seconds"] += length

    # Transcripts. Main files first, oldest first, so a copied reply belongs to the session that made it.
    seen: dict[str, dict] = {}  # message id -> the reply, each kind at its highest value
    tokens: dict[str, dict[str, dict[str, int]]] = {"main": {}, "agents": {}}
    all_stamps: list[float] = []

    def take(replies: list[dict], thread: str) -> int:
        """Counts the replies not seen before; returns how many were new. A reply's lines can carry a
        running count, so the highest value of each kind is the reply's count."""
        new = 0
        for r in replies:
            old = seen.get(r["id"])
            if old is None:
                old = seen[r["id"]] = {"thread": thread, "model": r["model"], "t": r["t"], **{k: 0 for k in KINDS}}
                new += 1
            per_model = tokens[old["thread"]].setdefault(old["model"], {k: 0 for k in KINDS})
            for k in KINDS:
                if r[k] > old[k]:
                    per_model[k] += r[k] - old[k]
                    week(old["t"])["tokens"] += r[k] - old[k]
                    old[k] = r[k]
        return new

    main_files = [read_transcript(p) for p in sorted(glob.glob(os.path.join(root, "*.jsonl")))]
    main_files = sorted((f for f in main_files if f[0]), key=lambda f: min(f[0]))
    main_stamps: list[float] = []
    sessions = 0
    for stamps, replies in main_files:
        main_stamps += stamps
        before = {r["id"] for r in replies if r["id"] in seen}
        if take(replies, "main"):
            sessions += 1
            week(min(r["t"] for r in replies if r["id"] not in before))["sessions"] += 1
    main_seconds = 0.0
    for start, seconds in active(main_stamps):
        main_seconds += seconds
        week(start)["main_seconds"] += seconds
    all_stamps += main_stamps

    agent_seconds, runs = 0.0, 0
    for path in sorted(glob.glob(os.path.join(root, "*", "subagents", "*.jsonl"))):
        stamps, replies = read_transcript(path)
        if not stamps:
            continue
        all_stamps += stamps
        if take(replies, "agents"):
            runs += 1
            week(min(stamps))["agent_runs"] += 1
        for start, seconds in active(stamps):
            agent_seconds += seconds
            week(start)["agent_seconds"] += seconds

    first = commits[0] if commits else None
    # Every week from the first to now has a row, also a week with nothing in it.
    week(now)
    names = sorted(weeks)
    d, last = datetime.strptime(names[0], "%Y-%m-%d"), datetime.strptime(names[-1], "%Y-%m-%d")
    while d <= last:
        weeks.setdefault(d.strftime("%Y-%m-%d"), {"commits": 0, "git_seconds": 0, "sessions": 0, "main_seconds": 0,
                                                  "agent_seconds": 0, "agent_runs": 0, "tokens": 0})
        d += timedelta(days=7)
    return {
        "now": now,
        "first_commit": first,
        "calendar_seconds": int(now - first) if first is not None else 0,
        "commits": len(commits),
        "commit_days": len({datetime.fromtimestamp(c).strftime("%Y-%m-%d") for c in commits}),
        "git_blocks": len(blocks),
        "git_seconds": git_seconds,
        "main": {"active_seconds": int(main_seconds), "sessions": sessions},
        "agents": {"active_seconds": int(agent_seconds), "runs": runs},
        "tokens": tokens,
        "weeks": [{"week": w, **{k: int(v) for k, v in weeks[w].items()}} for w in sorted(weeks)],
        "oldest_transcript": min(all_stamps) if all_stamps else None,
        "newest_transcript": max(all_stamps) if all_stamps else None,
    }


# ---- writing -------------------------------------------------------------------------------------


def model_key(name: str) -> tuple[int, str]:
    family = name.split(" ")[0]
    return (MODEL_ORDER.index(family) if family in MODEL_ORDER else len(MODEL_ORDER), name)


def retention() -> str | None:
    try:
        with open(os.path.expanduser("~/.claude/settings.json"), encoding="utf-8") as f:
            days = json.load(f).get("cleanupPeriodDays")
    except (OSError, ValueError):
        return None
    return f"cleanupPeriodDays set to {days}" if days else None


def render(d: dict) -> str:
    now, first = d["now"], d["first_commit"]
    out = [f"## Time and tokens (counted {local(now)} by `scripts/usage_count.py`)", ""]
    out += [
        "From the first commit to now, Pit Planner only. Rerun: `python3 scripts/usage_count.py --write`. "
        "Transcripts: main and subagent files, one count per message id. Active time skips gaps over 15 min. "
        "Git hours: commits within 2 h form a block, plus 30 min. Local time. A day is 24 hours. "
        "Sessions are main transcript files that hold replies of their own.",
        "",
    ]

    def total(rows: list[dict[str, int]]) -> dict[str, int]:
        return {k: sum(r[k] for r in rows) for k in KINDS}

    main_all = total(list(d["tokens"]["main"].values()))
    agents_all = total(list(d["tokens"]["agents"].values()))
    everything = total([main_all, agents_all])
    grand = sum(everything.values())

    out += ["| Measure | Value |", "|---|---|"]
    if first is not None:
        out.append(f"| Calendar time | {dhm(d['calendar_seconds'])}, from the first commit ({local(first)}) to {local(now)} |")
    out.append(f"| Git-estimated hours | {dhm(d['git_seconds'])} ({hm(d['git_seconds'])}) in {plural(d['git_blocks'], 'block')} "
               f"on {plural(d['commit_days'], 'day')}, {plural(d['commits'], 'commit')} |")
    out.append(f"| Main thread active | {dhm(d['main']['active_seconds'])} ({hm(d['main']['active_seconds'])}) "
               f"in {plural(d['main']['sessions'], 'session')} |")
    out.append(f"| Agents active | {dhm(d['agents']['active_seconds'])} ({hm(d['agents']['active_seconds'])}) "
               f"in {plural(d['agents']['runs'], 'agent run')}; agents overlap, so this is more than time on the clock |")
    out.append(f"| Tokens, main and agents | {tok(grand)}: input {tok(everything['input'])}, cache write "
               f"{tok(everything['cache_write'])}, cache read {tok(everything['cache_read'])}, output {tok(everything['output'])} |")
    out.append("")

    out += ["Tokens by model. Input is new text sent, cache write is text stored for reuse, cache read is stored "
            "text sent again, output is what the model wrote. The count of 2026-11-18 put all three kinds of input "
            'under "in".', ""]
    out += ["| Thread | Model | Input | Cache write | Cache read | Output | Total |", "|---|---|---|---|---|---|---|"]

    def row(thread: str, model: str, r: dict[str, int]) -> str:
        return f"| {thread} | {model} | " + " | ".join(tok(r[k]) for k in KINDS) + f" | {tok(sum(r.values()))} |"

    for thread, key, summed in (("Main", "main", main_all), ("Agents", "agents", agents_all)):
        for model in sorted(d["tokens"][key], key=model_key):
            out.append(row(thread, model, d["tokens"][key][model]))
        out.append(row(thread, "all models", summed))
    out.append(row("All", "all models", everything))
    out.append("")

    out += ["| Week or item | Value |", "|---|---|"]
    this_week = week_of(now)
    for w in d["weeks"]:
        label = f"{w['week']} (so far)" if w["week"] == this_week else w["week"]
        out.append(f"| {label} | {plural(w['commits'], 'commit')}, git {hm(w['git_seconds'])}, "
                   f"{plural(w['sessions'], 'session')}, main {hm(w['main_seconds'])}, agents {hm(w['agent_seconds'])} "
                   f"in {plural(w['agent_runs'], 'run')}, {tok(w['tokens'])} tokens |")
    if d["oldest_transcript"] is not None:
        out.append(f"| Oldest transcript | {local(d['oldest_transcript'])} |")
    if first is not None:
        out.append(f"| First commit | {local(first)} |")
    kept = retention()
    if kept:
        out.append(f"| Retention | {kept} |")
    out.append("")

    missing = ["What is missing."]
    if d["oldest_transcript"] is None:
        missing.append("No transcripts were found, so there is no active time and no tokens here.")
    elif first is not None and d["oldest_transcript"] > first:
        missing.append(f"Commits start {local(first)} and the transcripts start {local(d['oldest_transcript'])}: "
                       "the work before that has commits but no active time and no tokens here.")
    elif first is not None:
        missing.append(f"The transcripts start {local(d['oldest_transcript'])}, before the first commit "
                       f"({local(first)}), so no commit is older than the transcripts. A transcript deleted "
                       "since would be missing; none is known.")
    missing.append("The reviewer chat on claude.ai is not counted: it leaves no transcript on this computer. "
                   "Bee Timer and other projects are not counted: only Pit Planner's transcript folder is read. "
                   "Time Jason spent away from Claude Code (the phone, Play Console, cooking) is not counted. "
                   "Tokens are counts, not cost.")
    out += [" ".join(missing)]
    return "\n".join(out)


def write_section(path: str, section: str) -> None:
    with open(path, encoding="utf-8") as f:
        text = f.read()
    m = re.search(r"^## Time and tokens.*?(?=^## |\Z)", text, re.M | re.S)
    if m:
        rest = text[m.end():]
        text = text[:m.start()] + section + "\n" + ("\n" + rest if rest.strip() else "")
    else:
        text = text.rstrip("\n") + "\n\n" + section + "\n"
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def main() -> int:
    ap = argparse.ArgumentParser(description="Count Pit Planner's time and tokens for docs/design/USAGE.md.")
    ap.add_argument("--root", default=TRANSCRIPTS, help="the transcript folder of this project")
    ap.add_argument("--repo", default=ROOT, help="the git repo to read commits from")
    ap.add_argument("--commits", help="commit times as comma-separated epoch seconds, instead of reading git (tests)")
    ap.add_argument("--now", type=float, default=None, help="epoch seconds, instead of the clock (tests)")
    ap.add_argument("--write", nargs="?", const=USAGE_MD, default=None, metavar="FILE",
                    help="replace the Time and tokens section of FILE (default docs/design/USAGE.md)")
    a = ap.parse_args()
    commits = [int(float(x)) for x in a.commits.split(",") if x] if a.commits else git_commit_times(a.repo)
    section = render(count(a.root, commits, a.now if a.now is not None else time.time()))
    if a.write:
        write_section(a.write, section)
        print(f"Wrote the Time and tokens section of {os.path.relpath(a.write)}")
    else:
        print(section)
    return 0


if __name__ == "__main__":
    sys.exit(main())
