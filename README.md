# RunTally CI Rerun Audit

**Check for double-counted GitHub Actions minutes after a rerun.**

The GitHub job summary shows the corrected sum and ranks jobs by time running alone. Read one completed workflow run, including every attempt. No checkout, external dashboard, dependency install or write permission required. The action only calls the GitHub.com REST API.

**[Inspect 77 repeated job intervals in a Next.js run](https://runtally-ci.bdelpech.chatgpt.site/cases/49665807778?src=github)** · [Install from GitHub Marketplace](https://github.com/marketplace/actions/runtally-ci-rerun-audit)

Checking **one workflow run**? Use the free Action below. Comparing **a month of runs**? [Open the interactive multi-run report](https://runtally-ci.bdelpech.chatgpt.site/demo?src=github) and select **Repeat evidence** to compare the job timestamps. The sample uses synthetic data. The local report covers up to 30 days and 1,000 completed runs and includes JSON export. [CI Pro](https://github.com/benjiidelpech-ctrl/runtally-ci-pro) does the same check across 30 days of runs, for US$9 once.

### Check an example before installing

In this Next.js run, adding every successful job across attempts counts **9 h 30 min 04 s** of job time twice. Compare the earlier and later job IDs and their timestamps. Parallel jobs overlap, so the sum can exceed the elapsed workflow time.

| Public workflow | Matched intervals | Time repeated in the sum |
| --- | ---: | ---: |
| [CPython](https://runtally-ci.bdelpech.chatgpt.site/cases/49668238822?src=github) | 1 | 00:00:07 |
| [Deno](https://runtally-ci.bdelpech.chatgpt.site/cases/49460152362?src=github) | 130 | 04:30:14 |
| [Next.js](https://runtally-ci.bdelpech.chatgpt.site/cases/49665807778?src=github) | 77 | 09:30:04 |
| [Airflow](https://runtally-ci.bdelpech.chatgpt.site/cases/49662941068?src=github) | 31 | 04:24:57 |

[Read the sampling method and limits](https://runtally-ci.bdelpech.chatgpt.site/?src=github) · [See the VS Code example](https://runtally-ci.bdelpech.chatgpt.site/vscode?src=github)

These projects are public examples. They have no affiliation with RunTally.

**When this helps.** Check your data source first. A dashboard summing successful jobs from every attempt (`filter=all`) can include the same intervals twice. GitHub's default `latest` response selects the most recent execution. RunTally cannot infer duplicate billing. The Action is free and works on its own.

### Before you optimize a slow workflow

Try a check with the built-in numbers, then change them to match your run. These tools run locally in your browser. No sign-in or log upload.

| Symptom | Start here | What to check |
| --- | --- | --- |
| The workflow took 18 minutes but the runner worked for six | [Queue vs execution](https://runtally-tools.bdelpech.chatgpt.site/chrono-ci/queue-time?via=github) | Dependencies, approvals and available runners |
| A cache hit still feels slow | [Net cache savings](https://runtally-tools.bdelpech.chatgpt.site/ci-oee-doctor/cache?via=github) | Restore and save overhead |
| Tests dominate the PR wait | [Test sharding calculator](https://runtally-tools.bdelpech.chatgpt.site/chrono-ci/split-tests?via=github) | Setup on every runner and the slowest shard |
| A green retry hides an earlier failure | [Previous attempt](https://runtally-tools.bdelpech.chatgpt.site/runtally-ci/previous-attempt?via=github) | First failed job and attempt number |
| A runner disappeared before step one | [Runner timeline](https://runtally-tools.bdelpech.chatgpt.site/arc-healer?via=github) | Pod loss, missing logs and active ownership |
| The suite is green but a test went missing | [Compare test IDs](https://runtally-tools.bdelpech.chatgpt.site/ghosttests?via=github) | A new test can replace an old one without changing the count |
| An agent keeps rerunning the same failed step | [Retry budget](https://runtally-tools.bdelpech.chatgpt.site/agent-guard?via=github) | Cost of the next attempt on the same revision |
| Claude Code kept running after the tests passed | [Compare session and subagent logs](https://runtally-agents.bdelpech.chatgpt.site/claude-code-token-usage?src=github) | Try the free example with 12 successful calls in 19 seconds. Check whether a repeated command was intentional polling. Your logs stay local. |

[Browse all 44 checks and guides](https://runtally-tools.bdelpech.chatgpt.site/?via=github#tools) · [Compare the two $9 Pro downloads](https://runtally-tools.bdelpech.chatgpt.site/?via=github#pro)

## Try the offline CLI
[Download the free ZIP](https://runtally-ci.bdelpech.chatgpt.site/free) and unzip it, or use this repository. From the project folder with Node.js 22 or later, run

    node local.cjs --demo
    node local.cjs --help

The demo uses a saved CPython run. One repeated interval changes the total from 21 to 14 job-seconds. It needs no GitHub token or network access. The difference is a correction to the report. It does not imply a billing error.

## Run locally right away

With Node.js 22+, inspect a public workflow without signing in. The example uses a public Next.js run and works while GitHub retains it.

    node local.cjs vercel/next.js 49665807778 --public

For private repositories, use GitHub CLI signed in to GitHub.com with read access to Actions.

    node local.cjs OWNER/REPO RUN_ID > summary.md

Replace both arguments. Use the numeric run ID from the Actions URL, or append the path to one complete GitHub job list JSON file with all attempts for offline use. The resulting Markdown may contain private job names and links.

## When the result is uncertain

Use `node local.cjs --public https://github.com/OWNER/REPO/actions/runs/RUN_ID` for a public run. RunTally compares the latest attempt with the job list. An offline export requires a JSON object with `total_count` and `jobs`. Include the latest `run_attempt` from the run metadata to detect a missing final attempt. Without it, you must check that the export actually covers every attempt.

The CLI exits with 0 for a result or demo, 1 for invalid input or an API error and 2 when the evidence is insufficient. If it says “Hold this total”, fetch all attempts and check again. Do not treat missing data as zero.

## Run inside GitHub Actions

The pinned v1.0.0 example predates the decision output and the incomplete-history guard. To use these safeguards, pin the reviewed commit from main instead.

Save this as `.github/workflows/runtally.yml` on your default branch. Open Actions → RunTally → Run workflow and paste the numeric run ID from the workflow URL.

```yaml
name: RunTally
on:
  workflow_dispatch:
    inputs:
      target:
        description: Completed workflow run ID from this repository
        required: true
        type: string
permissions:
  actions: read
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: benjiidelpech-ctrl/runtally-ci@v1.0.0
        with:
          run-id: ${{ inputs.target }}
```

For routine checks, replace the trigger with this one and remove the entire `with` block. Replace `Build` with your workflow's exact name. Do not select the auditing workflow itself. Pin the action to the reviewed commit SHA for production use.

```yaml
on:
  workflow_run:
    workflows: [Build]
    types: [completed]
```

## Example summary

Synthetic build with two attempts. Tests finished before the second attempt was created. GitHub lists the same two successful time windows again with new job IDs.

| Successful job sum | Repeated | Adjusted |
|---:|---:|---:|
| 00:15:19 | 00:06:50 | 00:08:29 |

The integration tests ran for 5m 03s. They ran alone for 3m 16s. Inspect this step and its dependencies first. The summary links the earlier and later job records so you can verify the match.

## How to interpret it

- A copy requires a successful record on an earlier attempt with the same job name and identical nonzero start and end times. The later record must have been created after the interval ended. Ambiguous evidence withholds the total.
- The calculation stays inside one run. A separate merge queue run can test a different commit and is never merged into the PR.
- Solo time counts seconds when just one observed job ran within an attempt. A sweep across intervals includes failures. Skipped and unusable intervals are omitted. Missing data can inflate solo time.
- Parallel work counts toward job sums. Check runner logs, the graph and billing data before inferring waste or avoidable delay.

## Interface

The optional `token` input defaults to the current job's GitHub token. The optional `run-id` defaults to the source ID of a workflow_run event. Requires GitHub.com and a runner supporting Node 24 actions. Maximum 10,000 job records per run. Incomplete pages stop the audit.

Read the decision output first. An unknown decision suppresses all numeric outputs. The Action can finish successfully while withholding a total.

Numeric outputs are `duplicate-count`, `duplicate-seconds`, `corrected-seconds` and `solo-seconds` (largest observed solo duration). All are informational. No approval or rerun is triggered.

[GitHub job API](https://docs.github.com/en/rest/actions/workflow-jobs) · [Community report about rerun timestamps](https://github.com/orgs/community/discussions/161557)


## Working with Claude Code or Codex?

[Try the free subagent checker](https://runtally-agents.bdelpech.chatgpt.site/subagents?src=github) with three built-in examples. Select **Unconfirmed** and **Activity observed** to see how a missing child log differs from a recorded tool result. No login or upload is needed.

[Open the eight-session sample report](https://runtally-agents.bdelpech.chatgpt.site/report?src=github). In this synthetic example, the folder scan found one launch error, two unconfirmed delegations and five with tool activity. The eight individual free checks showed the same results. [Agents Pro](https://runtally-agents.bdelpech.chatgpt.site/subagents?src=github#pro) scans a folder and saves the evidence as a local HTML file for US$9 once. It is sold separately.

If an agent reports a clean run, check the [previous GitHub Actions attempt](https://runtally-agents.bdelpech.chatgpt.site/github-actions-previous-attempt) before retrying. [RunTally Agents](https://runtally-agents.bdelpech.chatgpt.site/) is a separate companion with a free local JSONL checker and [VS Code extension](https://runtally-agents.bdelpech.chatgpt.site/#install). It shows whether a child tool returned a result. It never uploads the logs or restarts an agent.
