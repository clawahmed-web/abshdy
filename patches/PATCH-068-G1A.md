# Inserted PATCH-068-G1A — confirmed public article reading

G1A adds a separate confirmed Wikipedia article introduction lookup after search selection using the MediaWiki TextExtracts plain-text API, bounded by page ID and 1000 characters. Results display source title/link and untrusted excerpt; optional explicit insertion replaces the local chat draft without sending or executing it. Offline variant unchanged; direct lookups remain opt-in. Tests cover endpoint/opt-in, sanitized excerpt and draft limit. No general web crawler, automatic ChatGPT integration, or peer pairing implemented yet. Candidate CI and live-device QA pending.

API reference: https://www.mediawiki.org/wiki/Extension:TextExtracts

Next: verify both variants; peer pairing and documented external assistant adapter, while retaining no paid inference.
