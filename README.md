# Codex Reset Credits Checker

Codex Reset Credits Checker is a Codex skill that safely checks ChatGPT/Codex rate-limit reset credits using the local Codex credential file at `~/.codex/auth.json`.

The skill reads `tokens.access_token`, calls the ChatGPT backend endpoint, and reports only a sanitized summary:

- `available_count`
- each credit's `status`
- each credit's `title`
- each credit's `granted_at`
- each credit's `expires_at`

It must not print access tokens, refresh tokens, cookies, authorization headers, raw API responses, or full unique IDs. Timestamps are converted from UTC to the local machine timezone before reporting.

## Skill Location

The installable skill is in this repository at:

```text
codex-reset-credits-checker/
```

That directory contains:

- `SKILL.md`
- `agents/openai.yaml`
- `scripts/check_reset_credits.js`

## Install With Codex

If you want another Codex agent to install this skill, you can give it only this repository URL and say:

```text
Install the Codex skill from https://github.com/bloooi/codex-reset-credits-checker
```

The agent should install the skill from the `codex-reset-credits-checker/` path inside the repo.

## Manual Install Command

From an environment that has the Codex system `skill-installer` skill available, run:

```bash
python3 ~/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py \
  --repo bloooi/codex-reset-credits-checker \
  --path codex-reset-credits-checker
```

Then restart Codex so the new skill is discovered.

## Usage

After installation and restart, ask Codex:

```text
$codex-reset-credits-checker 로 reset credits 확인해줘
```

The skill runs:

```bash
node ~/.codex/skills/codex-reset-credits-checker/scripts/check_reset_credits.js
```

## Requirements

- Node.js with built-in `fetch` support
- A local Codex auth file at `~/.codex/auth.json`
- A valid `tokens.access_token` in that auth file
- Network access to `https://chatgpt.com/backend-api/wham/rate-limit-reset-credits`

If the endpoint returns HTTP `401`, the credentials are expired or the correct Authorization header is missing/invalid.

## Safety Notes

This skill is designed to avoid credential leakage. Do not modify it to print:

- `access_token`
- `refresh_token`
- cookies
- authorization headers
- raw `~/.codex/auth.json`
- raw backend API responses
- unknown ID fields from the response
