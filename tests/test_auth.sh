#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
SESSION_NAME="${SESSION_NAME:-auth-test}"
EMAIL="${EMAIL:-test.$(date +%s)@example.com}"
PASSWORD="${PASSWORD:-Password123!}"
FIRST_NAME="${FIRST_NAME:-Robert}"
LAST_NAME="${LAST_NAME:-Mueller}"

# Access token TTL in seconds (used for expiry test)
ACCESS_TOKEN_TTL="${ACCESS_TOKEN_TTL:-5}"

echo "BASE_URL           = $BASE_URL"
echo "SESSION_NAME       = $SESSION_NAME"
echo "EMAIL              = $EMAIL"
echo "ACCESS_TOKEN_TTL   = $ACCESS_TOKEN_TTL seconds"
echo "PASSWORD           = $PASSWORD"

# try to delete user if existing
http  --session="$SESSION_NAME" POST "$BASE_URL/auth/login" \
  email="$EMAIL" \
  password="$PASSWORD"

http  --session="$SESSION_NAME" GET "$BASE_URL/auth/delete"



echo "== Register =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/register" \
  firstName="$FIRST_NAME" \
  lastName="$LAST_NAME" \
  email="$EMAIL" \
  password="$PASSWORD" \
  confirmPassword="$PASSWORD"

echo
echo "== /me after register =="
http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"

echo
echo "== Logout after register =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/logout"

echo
echo "== /me after logout (should fail) =="
if http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"; then
  echo "ERROR: /me should fail after logout"
  exit 1
else
  echo "OK: /me failed after logout as expected"
fi

echo
echo "== Login =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/login" \
  email="$EMAIL" \
  password="$PASSWORD"

echo
echo "== /me after login =="
http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"

echo
echo "== Refresh =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/refresh"

echo
echo "== /me after refresh =="
http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"

echo
echo "== Logout =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/logout"

echo
echo "== /me after final logout (should fail) =="




if http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"; then
  echo "ERROR: /me should fail after final logout, but didnt"
  exit 1
else
  echo "OK: /me failed after final logout as expected"
fi

echo
echo "== Login for expiry test =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/login" \
  email="$EMAIL" \
  password="$PASSWORD"

echo
echo "== Waiting for access token to expire =="
SLEEP_TIME=$((ACCESS_TOKEN_TTL + 2))
echo "Sleeping for $SLEEP_TIME seconds..."
sleep "$SLEEP_TIME"

echo
echo "== /me with expired token (should fail with 401 and WWW-Authenticate header) =="
if http --check-status --print=Hhb --session="$SESSION_NAME" GET "$BASE_URL/auth/me"; then
  echo "ERROR: /me should fail with expired token"
  exit 1
else
  echo "OK: /me failed with expired token as expected"
fi

echo
echo "== Refresh after expiry =="
http --check-status --session="$SESSION_NAME" POST "$BASE_URL/auth/refresh"

echo
echo "== /me after refresh (should succeed again) =="
http --check-status --session="$SESSION_NAME" GET "$BASE_URL/auth/me"

echo
echo "All auth flow tests completed successfully."
