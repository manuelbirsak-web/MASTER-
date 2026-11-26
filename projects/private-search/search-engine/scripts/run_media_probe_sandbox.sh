#!/usr/bin/env bash
set -euo pipefail
CRAWLER_USER="${PRIVATE_SEARCH_CRAWLER_USER:-private-search-crawler}"
if [[ "${EUID}" -eq 0 || "$(id -un)" != "${CRAWLER_USER}" ]]; then
  echo "Run as the dedicated unprivileged ${CRAWLER_USER} account; do not run as root." >&2
  exit 2
fi
if [[ ! -f /run/private-search-crawler-egress.ready ]]; then echo "Crawler egress firewall is not verified; media probe blocked." >&2; exit 2; fi
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "${ROOT}/scripts/media_probe.py" "$@"
