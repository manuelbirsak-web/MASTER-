# SearXNG local prototype

This is a loopback-only smoke-test profile, not a public deployment.

## Start

From this directory:

```bash
cp .env.example .env
```

Replace `SEARXNG_SECRET` with a cryptographically random value (at least 32 random bytes, hex encoded), then:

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
- The image tag defaults to `latest` only for an initial local smoke test. Record the resolved image digest and pin an immutable version before reproducible benchmarks or release.
- SearXNG is licensed under AGPL-3.0. Review obligations before distributing a modified version or offering it as a network service.
- No service was started by committing these files. Docker execution and browser verification remain NOT TESTED.
