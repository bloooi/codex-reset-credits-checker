#!/usr/bin/env node

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const endpoint = "https://chatgpt.com/backend-api/wham/rate-limit-reset-credits";
const authPath = path.join(os.homedir(), ".codex", "auth.json");

function readAccessToken() {
  const auth = JSON.parse(fs.readFileSync(authPath, "utf8"));
  const token = auth && auth.tokens && auth.tokens.access_token;
  if (typeof token !== "string" || token.length === 0) {
    throw new Error("tokens.access_token not found in ~/.codex/auth.json");
  }
  return token;
}

function findAvailableCount(value, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return undefined;
  seen.add(value);

  if (Object.prototype.hasOwnProperty.call(value, "available_count")) {
    return value.available_count;
  }

  for (const child of Object.values(value)) {
    const found = findAvailableCount(child, seen);
    if (found !== undefined) return found;
  }

  return undefined;
}

function looksLikeCredit(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return ["status", "title", "granted_at", "expires_at"].some((key) =>
    Object.prototype.hasOwnProperty.call(value, key)
  );
}

function findCreditArrays(value, seen = new Set(), arrays = []) {
  if (!value || typeof value !== "object" || seen.has(value)) return arrays;
  seen.add(value);

  if (Array.isArray(value)) {
    const credits = value.filter(looksLikeCredit);
    if (credits.length > 0) arrays.push(credits);
    for (const item of value) findCreditArrays(item, seen, arrays);
    return arrays;
  }

  for (const child of Object.values(value)) findCreditArrays(child, seen, arrays);
  return arrays;
}

function parseUtcDate(input) {
  if (input === null || input === undefined || input === "") return null;

  if (typeof input === "number") {
    return new Date(input < 100000000000 ? input * 1000 : input);
  }

  if (typeof input !== "string") return null;

  const trimmed = input.trim();
  const numeric = Number(trimmed);
  if (/^\d+(\.\d+)?$/.test(trimmed) && Number.isFinite(numeric)) {
    return new Date(numeric < 100000000000 ? numeric * 1000 : numeric);
  }

  const hasTimezone = /(?:z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  return new Date(hasTimezone ? trimmed : `${trimmed}Z`);
}

function toLocalTime(input) {
  const date = parseUtcDate(input);
  if (!date || Number.isNaN(date.getTime())) {
    return input === null || input === undefined ? null : String(input);
  }

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  })
    .formatToParts(date)
    .reduce((acc, part) => {
      if (part.type !== "literal") acc[part.type] = part.value;
      return acc;
    }, {});

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second} ${parts.timeZoneName}`;
}

async function main() {
  const accessToken = readAccessToken();
  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: "application/json",
    },
  });

  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }

  if (response.status === 401) {
    console.log(
      JSON.stringify(
        {
          status_code: 401,
          message:
            "Credentials are expired, or the correct Authorization header is missing/invalid.",
        },
        null,
        2
      )
    );
    return;
  }

  if (!response.ok) {
    console.log(
      JSON.stringify(
        {
          status_code: response.status,
          message: `Request failed with HTTP ${response.status}.`,
        },
        null,
        2
      )
    );
    return;
  }

  const creditArrays = body ? findCreditArrays(body) : [];
  const credits = creditArrays.length
    ? creditArrays.sort((a, b) => b.length - a.length)[0]
    : [];

  console.log(
    JSON.stringify(
      {
        available_count: body ? findAvailableCount(body) ?? null : null,
        credits: credits.map((credit) => ({
          status: credit.status ?? null,
          title: credit.title ?? null,
          granted_at: toLocalTime(credit.granted_at),
          expires_at: toLocalTime(credit.expires_at),
        })),
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.log(
    JSON.stringify(
      {
        status_code: null,
        message: error instanceof Error ? error.message : String(error),
      },
      null,
      2
    )
  );
  process.exitCode = 1;
});
