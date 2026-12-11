# Production deployment route

Production uses the native Cloudflare Pages Git integration and does not use GitHub Actions.

Route:

1. Commit reviewed source and catalog changes to `Main`.
2. Cloudflare Pages observes the GitHub push directly.
3. Cloudflare builds from `08_BUILD/tokyodoll-gallery` with `npm run build`.
4. Cloudflare publishes `dist` to the Production environment.
5. Acceptance requires the same Git commit SHA on `Main` and on the successful Cloudflare Production deployment.

GitHub Actions is intentionally excluded from this route because no Actions credits are available. Preview deployments are not used for production acceptance.

Production import scripts must pass `node --check`, must not contain transformed or placeholder URLs, and must be idempotent. External imports use bounded sequential requests with retry rather than unbounded parallel requests. The long-term target is a reviewed offline batch artifact so production builds no longer depend on a live catalog API.
