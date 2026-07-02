---
name: codex-reset-credits-checker
description: Safely check ChatGPT/Codex rate-limit reset credits using the local Codex auth file. Use when the user asks to inspect rate-limit reset credits, reset credit availability, available reset counts, or the ChatGPT backend wham/rate-limit-reset-credits endpoint with ~/.codex/auth.json credentials.
---

# Codex Reset Credits Checker

## Overview

Check rate-limit reset credits through the ChatGPT backend endpoint using the local Codex access token, while preventing credential or identifier leakage.

Use `scripts/check_reset_credits.js` for the request whenever possible. The script reads `~/.codex/auth.json`, extracts `tokens.access_token`, sends it as a Bearer token, and prints only a sanitized summary.

## Safety Rules

- Never print `access_token`, `refresh_token`, cookies, authorization headers, or raw `auth.json` contents.
- Never print the raw API response body.
- Never print IDs or unknown object fields from credits.
- Summarize only `available_count` and each credit's `status`, `title`, `granted_at`, and `expires_at`.
- Convert `granted_at` and `expires_at` from UTC to the machine's local timezone before reporting.
- If the endpoint returns `401`, report that credentials are expired or the Authorization header is missing/invalid.

## Workflow

1. Run the helper script:

```bash
node ~/.codex/skills/codex-reset-credits-checker/scripts/check_reset_credits.js
```

2. Read the sanitized JSON output.
3. Report the same sanitized fields to the user in a compact table or bullet list.
4. If the script reports an error status, explain only the status and safe message.

## Endpoint

Use this endpoint unless the user explicitly provides a replacement:

```text
https://chatgpt.com/backend-api/wham/rate-limit-reset-credits
```

## Output Contract

For successful responses, report:

- `available_count`
- For each credit:
  - `status`
  - `title`
  - `granted_at`
  - `expires_at`

For `401`, report:

```text
Credentials are expired, or the correct Authorization header is missing/invalid.
```
