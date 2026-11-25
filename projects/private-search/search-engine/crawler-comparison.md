# Crawler comparison — Apache Nutch 1.x vs targeted fetcher

Status: TEST PLAN / NO CRAWL EXECUTED

## Candidate A: Apache Nutch 1.23

Current candidate release (8 Sep 2026); requires JDK 17, and Hadoop 3.5.0 only when running on a Hadoop cluster.

Evaluate for:
- persistent crawl frontier and URL scheduling;
- large-scale distributed crawling;
- plugin-based parsing and indexing;
- host politeness, robots and crawl depth controls;
- operational overhead, Java dependencies and storage requirements.

## Candidate B: Private Search targeted fetcher

Prototype: `scripts/polite_crawler.py`.

Evaluate for:
- explicitly seeded, allowlisted sources;
- source registry and policy integration;
- bounded sequential fetching and response size;
- robots enforcement and fail-closed behavior;
- HTML/text/PDF ingestion roadmap;
- ease of operation and debugging.

## Required common tests

Both candidates must run against the same permitted synthetic/local corpus and the same source policy:
1. robots allow and disallow behavior;
2. redirects to allowed and disallowed hosts;
3. private, loopback and link-local address rejection;
4. per-host request delay and concurrency;
5. response size and MIME restrictions;
6. duplicate/canonical URL behavior;
7. malformed HTML, PDF and parser failure;
8. interruption/restart and checkpoint recovery;
9. crawl throughput and resource use;
10. provenance completeness.

## Decision rule

Do not choose by raw throughput alone. Score policy correctness and safety as hard gates, then compare throughput, recovery, operational complexity and index integration. Nutch is preferred only if its added scale and frontier capabilities justify its deployment cost. A targeted fetcher is preferred only if measured source volume and recovery requirements fit its simpler architecture.

No production crawling is authorized by this test plan.
