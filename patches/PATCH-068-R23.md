# PATCH-068-R23 — skip over-budget recent pairs without losing usable context

## Gap
The bounded Android context selector stopped at the first newest pair that exceeded the remaining character budget. A single large recent exchange could suppress every older complete exchange, returning no context even when older pairs fit.

## Change
- Skip an over-budget pair and continue scanning older complete pairs.
- Keep the maximum pair count and aggregate character budget.
- Preserve complete user/assistant pairs and chronological output order.
- Never truncate message text or include pending, failed, or orphan turns.
- Add a focused JVM regression for an oversized newest pair with an older eligible pair.

## Verification
- Focused JVM regression added; exact-head GitHub Actions is pending.
- No physical handset, LiteRT-LM inference, durable semantic memory, or third-party assistant integration is claimed.

## Safety
No new permissions, network access, app-control behavior, or external routing. Banking, wallet and payment apps remain excluded; no lock/accessibility bypass; unreviewed apps remain fail-closed.
