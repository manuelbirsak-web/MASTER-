#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ "${EUID}" -ne 0 ]]; then echo "Run as root." >&2; exit 2; fi
bash "${ROOT}/scripts/configure_crawler_egress_guard.sh"
test -f /run/private-search-crawler-egress.ready
python3 -m http.server 18765 --bind 127.0.0.1 >/tmp/private-search-loopback-fixture.log 2>&1 &
SERVER_PID=$!
trap 'kill "${SERVER_PID}" 2>/dev/null || true' EXIT
sleep 1
CRAWLER_USER="${PRIVATE_SEARCH_CRAWLER_USER:-private-search-crawler}"
sudo -u "${CRAWLER_USER}" -- python3 - <<'PY'
import socket
import urllib.request
try:
    socket.create_connection(("127.0.0.1", 18765), timeout=2)
except OSError:
    print("PASS: dedicated crawler UID cannot connect to loopback services")
else:
    raise SystemExit("FAIL: crawler UID reached a loopback listener")
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
with opener.open("https://example.com/", timeout=10) as response:
    if response.status < 200 or response.status >= 400:
        raise SystemExit("FAIL: approved public HTTPS egress did not work")
print("PASS: dedicated crawler UID can reach public HTTPS")
PY
iptables -C OUTPUT -m owner --uid-owner "$(id -u "${CRAWLER_USER}")" -j PS_CRAWLER_EGRESS
iptables -S PS_CRAWLER_EGRESS | grep -F -- "169.254.0.0/16" >/dev/null
ip6tables -S PS_CRAWLER_EGRESS | grep -F -- "fc00::/7" >/dev/null
echo "PASS: IPv4 metadata and IPv6 ULA deny rules are installed."
