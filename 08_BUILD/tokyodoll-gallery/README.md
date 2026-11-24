# TokyoDoll Gallery Index

This application is a metadata/link index for the source forum thread. It does not download, host, cache or republish image files.

## Development
```bash
npm install
npm run dev
```

## Build and tests
```bash
npm test
npm run build
```

## Crawler
```bash
npm run crawl -- --start 38 --end 38 --dry-run
npm run crawl -- --start 1 --end 39
```

The crawler reads allowed forum HTML pages only. It extracts thumbnail `img[src]`, the linked original URL from the enclosing anchor `a[href]`, post headings and source post links. It records a JSON catalog and page checkpoints under `data/`. It never downloads image bytes or attempts to bypass login, access restrictions, rate limits, CAPTCHAs, or anti-bot challenges.

If the host denies access or returns a challenge, the crawler checkpoints the stop and exits without evasion.
