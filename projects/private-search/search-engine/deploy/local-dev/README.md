# SearXNG local prototype

This is a loopback-only smoke-test profile, not a public deployment.

## Start

From this directory:

```bash
cp .env.example .env
```

The example pins SearXNG to `2026.11.23-a7163d091` and Valkey to `9.2.0-alpine3.24`. Keep those versions pinned; update them only after a documented compatibility/security review. Record the resolved platform-specific image digests and SBOM before production use. Replace `SEARXNG_SECRET` with a cryptographically random value (at least 32 random bytes, hex encoded), then:

```bash
docker compose up -d
docker compose ps
```

Open `http://127.0.0.1:8080`. The JSON search endpoint can be checked with a POST request to `/search` using form fields `q` and `format=json`.

Stop:

```bash
docker compose down
```

Persistent named volumes are retained by default. Add `-v` only when intentionally deleting local test data.

## Safety and scope

- The host port is bound to 127.0.0.1 only.
- Do not change the bind address to 0.0.0.0 on the host or expose the port through a router, tunnel or reverse proxy.
- The initial profile keeps only the Wikipedia engine enabled. This validates the SearXNG UI and API without activating a broad set of external providers before source-policy review.
- Do not put API keys, user credentials or real crawl targets in this folder.
- SearXNG and Valkey use version-pinned tags; the exact platform image digests still need to be captured in the production SBOM.
- SearXNG is licensed under AGPL-3.0. Review obligations before distributing a modified version or offering it as a network service.
- GitHub Actions workflow #410 started SearXNG and Valkey and passed readiness, search API opt-in and browser integration checks on a disposable runner. This does not mean the user's host has been deployed.
