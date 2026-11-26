#!/usr/bin/env bash
set -euo pipefail
CRAWLER_USER="${PRIVATE_SEARCH_CRAWLER_USER:-private-search-crawler}"
if [[ "${EUID}" -eq 0 ]]; then echo "Do not run crawler as root." >&2; exit 2; fi
if [[ "$(id -un)" != "${CRAWLER_USER}" ]]; then
  echo "Run this command as ${CRAWLER_USER}; use sudo -u ${CRAWLER_USER} -- $0 ... after configuring the firewall." >&2
  exit 2
fi
if [[ ! -f /run/private-search-crawler-egress.ready ]]; then echo "Crawler egress firewall is not verified; run blocked." >&2; exit 2; fi
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec python3 "${ROOT}/scripts/polite_crawler.py" "$@"
