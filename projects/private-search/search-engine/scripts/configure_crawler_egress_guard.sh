#!/usr/bin/env bash
set -euo pipefail

CRAWLER_USER="${PRIVATE_SEARCH_CRAWLER_USER:-private-search-crawler}"
V4_CHAIN="PS_CRAWLER_EGRESS"
V6_CHAIN="PS_CRAWLER_EGRESS"

if [[ "${EUID}" -ne 0 ]]; then echo "Run as root; no firewall changes were made." >&2; exit 2; fi
command -v iptables >/dev/null || { echo "iptables is required; failing closed." >&2; exit 2; }
command -v ip6tables >/dev/null || { echo "ip6tables is required; failing closed." >&2; exit 2; }
getent group "${CRAWLER_USER}" >/dev/null 2>&1 || groupadd --system "${CRAWLER_USER}"
id "${CRAWLER_USER}" >/dev/null 2>&1 || useradd --system --gid "${CRAWLER_USER}" --no-create-home --shell /usr/sbin/nologin "${CRAWLER_USER}"
CRAWLER_UID="$(id -u "${CRAWLER_USER}")"
RESOLV_CONF="${PRIVATE_SEARCH_RESOLV_CONF:-/etc/resolv.conf}"
if [[ ! -r "${RESOLV_CONF}" ]]; then echo "Resolver configuration is unreadable; failing closed." >&2; exit 2; fi
READY_FILE="/run/private-search-crawler-egress.ready"
rm -f "${READY_FILE}"
# Install temporary deny-all rules first. They remain active if any later setup step fails.
iptables -C OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j REJECT 2>/dev/null || iptables -I OUTPUT 1 -m owner --uid-owner "${CRAWLER_UID}" -j REJECT
ip6tables -C OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j REJECT 2>/dev/null || ip6tables -I OUTPUT 1 -m owner --uid-owner "${CRAWLER_UID}" -j REJECT

iptables -N "${V4_CHAIN}" 2>/dev/null || true
iptables -F "${V4_CHAIN}"
# Permit only the local Tika parser port required for bounded PDF extraction.
iptables -A "${V4_CHAIN}" -d 127.0.0.1/32 -p tcp --dport 9998 -j ACCEPT
ip6tables -N "${V6_CHAIN}" 2>/dev/null || true
ip6tables -F "${V6_CHAIN}"
for resolver in $(awk '$1 == "nameserver" {print $2}' "${RESOLV_CONF}"); do
  resolver="${resolver%%\%*}"
  if [[ "${resolver}" == *:* ]]; then
    ip6tables -A "${V6_CHAIN}" -d "${resolver}/128" -p udp --dport 53 -j ACCEPT
    ip6tables -A "${V6_CHAIN}" -d "${resolver}/128" -p tcp --dport 53 -j ACCEPT
  elif [[ "${resolver}" == *.* ]]; then
    iptables -A "${V4_CHAIN}" -d "${resolver}/32" -p udp --dport 53 -j ACCEPT
    iptables -A "${V4_CHAIN}" -d "${resolver}/32" -p tcp --dport 53 -j ACCEPT
  fi
done
for range in 0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 192.0.0.0/24 192.0.2.0/24 192.168.0.0/16 198.18.0.0/15 198.51.100.0/24 203.0.113.0/24 224.0.0.0/4 240.0.0.0/4; do
  iptables -A "${V4_CHAIN}" -d "${range}" -j REJECT
done
iptables -A "${V4_CHAIN}" -j RETURN
for range in ::/128 ::1/128 ::ffff:0:0/96 64:ff9b:1::/48 100::/64 2001::/23 2001:db8::/32 fc00::/7 fe80::/10 ff00::/8; do
  ip6tables -A "${V6_CHAIN}" -d "${range}" -j REJECT
done
ip6tables -A "${V6_CHAIN}" -j RETURN
# Put both filtered chains ahead of the temporary deny-all rules.
while iptables -C OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j "${V4_CHAIN}" 2>/dev/null; do iptables -D OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j "${V4_CHAIN}"; done
while ip6tables -C OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j "${V6_CHAIN}" 2>/dev/null; do ip6tables -D OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j "${V6_CHAIN}"; done
iptables -I OUTPUT 1 -m owner --uid-owner "${CRAWLER_UID}" -j "${V4_CHAIN}"
ip6tables -I OUTPUT 1 -m owner --uid-owner "${CRAWLER_UID}" -j "${V6_CHAIN}"
iptables -D OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j REJECT
ip6tables -D OUTPUT -m owner --uid-owner "${CRAWLER_UID}" -j REJECT

install -d -o "${CRAWLER_USER}" -g "${CRAWLER_USER}" -m 0750 /var/lib/private-search-crawler
touch "${READY_FILE}"
chmod 0644 "${READY_FILE}"
echo "PASS: egress deny-rules installed for UID ${CRAWLER_UID}. Run crawler only through run_crawler_sandbox.sh."
echo "NOTE: rules are runtime firewall state; configure persistence and verify after every host reboot before crawling."
