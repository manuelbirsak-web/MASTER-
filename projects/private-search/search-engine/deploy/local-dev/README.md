# SearXNG local prototype

This is a loopback-only smoke-test profile, not a public deployment.

## Start

From this directory:

```bash
cp .env.example .env
```

The Compose file pins SearXNG to `2026.11.23-a7163d091@sha256:a7fc607aa6723f5a8982105bcc5ffba4d1b9fc7c6922a31a88d6e4cba49ef12a` and Valkey to `9.2.0-alpine3.24@sha256:c8e2d17498838af5d91e12eb7c11220b3434a7b7131a333e3af52ad5e0b80882`. These are the exact digests observed from the successful CI pull; update only through a documented compatibility/security review and regenerate the SBOM. Replace `SEARXNG_SECRET` with a cryptographically random value (at least 32 random bytes, hex encoded), then:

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
- SearXNG and Valkey use version-and-digest-pinned image references. CI records the resolved runtime digests; production SBOM capture remains required.
- SearXNG is licensed under AGPL-3.0. Review obligations before distributing a modified version or offering it as a network service.
- GitHub Actions workflow #410 started SearXNG and Valkey and passed readiness, search API opt-in and browser integration checks on a disposable runner. This does not mean the user's host has been deployed.
