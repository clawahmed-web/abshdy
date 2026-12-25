# Inserted PATCH-068-G1A — confirmed public article reading

G1A adds a separate confirmed Wikipedia article introduction lookup after search selection using the MediaWiki TextExtracts plain-text API, bounded by page ID and 1000 characters. Results display source title/link and untrusted excerpt; optional explicit insertion replaces the local chat draft without sending or executing it. Offline variant unchanged; direct lookups remain opt-in. Tests cover endpoint/opt-in, sanitized excerpt and draft limit. No general web crawler, automatic ChatGPT integration, or peer pairing implemented yet. G1A candidate [49621817211](https://github.com/clawahmed-web/abshdy/actions/runs/49621817211) passed Node, both Android variants and isolation checks; promoted 8437d1c to develop. Real phone/provider QA pending.

API reference: https://www.mediawiki.org/wiki/Extension:TextExtracts

Next: verify both variants; peer pairing and documented external assistant adapter, while retaining no paid inference.

G1A develop publication [49637591428](https://github.com/clawahmed-web/abshdy/actions/runs/49637591428) succeeded; both APKs and checksums exist at preview-8437d1ccf7bb.
