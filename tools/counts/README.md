# Optional daily counts

GitHub Pages stays static. No GA property or third-party browser tag is used. The empty endpoint in counts.js disables collection and leaves the privacy link visible. No past traffic can be recovered.

## Activation after review

Use an authorized, dedicated Cloudflare **Workers Free** account with workers.dev enabled. Do not upgrade or add a paid subscription. Review [Worker limits](https://developers.cloudflare.com/workers/platform/pricing/) and [D1 limits](https://developers.cloudflare.com/d1/platform/pricing/). An entry writes four counters, subsequent views and demo events one each. Counts may be lost to quotas, blockers and network failures. No retries or fallback providers.

1. From tools/counts with Node 24, run `npx wrangler@4 login`, `npx wrangler@4 whoami` and confirm the intended Free account. Run `npx wrangler@4 d1 create o3chords-counts`. Keep account credentials out of Git.
2. In a private working copy create wrangler.toml here, replacing the database_id with the returned UUID. Do not commit this file.

```toml
name = "o3chords-counts"
main = "worker.mjs"
compatibility_date = "2025-10-01"
workers_dev = true
preview_urls = false

[observability]
enabled = false

[[d1_databases]]
binding = "DB"
database_name = "o3chords-counts"
database_id = "<returned UUID>"
```

3. Run `npx wrangler@4 d1 execute o3chords-counts --remote --file schema.sql`, then `npx wrangler@4 deploy`. Check that Worker logs and traces are disabled. Do not enable request logging or export raw requests. Use the printed HTTPS workers.dev origin with /count appended as the endpoint in counts.js through a reviewed Pages change. No DNS edits. Check the privacy notice before enabling.
4. On https://o3chords.com/ use a clean profile. Check Network for zero collector requests before consent. Allow in the footer and expect one 204 for the page. Try each instrument and check one demo per page load. Decline, reload and verify silence. Check aggregate totals in the private D1 console with the query below. These tests add counts. To stop collection disable the Worker and restore the empty endpoint.

## Read totals

In Cloudflare D1 → o3chords-counts → Console run

```sql
SELECT metric, bucket, sum(total) AS hits
FROM counts WHERE day >= date('now','-29 days')
GROUP BY metric, bucket ORDER BY metric, hits DESC;
```

Days use UTC. Sum entry rows for estimated visits and view rows for page loads. An entry starts on first consented view in a tab, after 30 minutes between views or on a recognized external arrival (including other). Reloading an external landing page can repeat a referral. Direct includes withheld referrers. Internal can appear when consent starts mid-visit. Only listed domains are named. Other domains collapse to other. Country comes from Cloudflare edge metadata, XX when missing. These independent totals cannot identify unique people, join visits to demo use or attribute a demo to a country or referral. Keep results private. Remove older buckets as needed with `DELETE FROM counts WHERE day < date('now','-90 days')`.

Demo counts cover the first active o3Chords pad or phrase, running ZERO-OS audio on either synth page, rpi-audio panel interaction or guided tour, and Together audio separately. No audio, note, preset or control values are sent. A public write endpoint can receive spoofed events even with origin checks. Counts are indicative only.

## Local checks

Serve the repo on loopback port 8210 as in the root README. From the root run `node tools/counts/test.mjs` (Node 24), `python tools/counts/test.py` and `python tools/test_agents.py`. The counts browser test substitutes a reserved invalid hostname and intercepts every collector call locally. The Worker test uses SQLite in memory. Neither needs a Cloudflare account.
