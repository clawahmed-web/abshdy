# PATCH-068-R12 — Qwen3-4B offline inference and CI reconciliation

## Change
- Updated `scripts/test-android-seed-policy.py` to assert the exact model artifact size and SHA-256 already pinned and verified by `preview.yml` and `android-offline-ui-smoke.py`.
- No runtime, model, or network-policy behavior was changed in this patch.

## Verification
- [V120 run 50598189705](https://github.com/clawahmed-web/abshdy/actions/runs/50598189705): all jobs green.
- Node syntax, full Node tests, Android static policy tests, backup verification, and source packaging passed.
- Debug and unified APK builds passed. Bundled model, package identity, and no-Internet-permission checks passed.
- Strict-offline and unified fresh-emulator smoke jobs passed.
- [Run 50589202799](https://github.com/clawahmed-web/abshdy/actions/runs/50589202799) provides detailed runtime evidence: Qwen3-4B candidate staged and hash-verified in app-private storage; actual offline model answers passed for English arithmetic, Arabic capital/factual questions, Arabic arithmetic, and Egyptian Arabic. Restart/history and cancellation/recovery checks passed.

## Limitations
- English TTS completion callback only; acoustic quality not assessed.
- Arabic TTS not verified: the emulator has no installed offline Arabic voice.
- Physical ARM64 handset, microphone, production import UX, and human quality review remain pending.
- Candidate only; no merge to `develop` and no release promotion.

## Next
Improve model/voice setup and capability messaging, then perform physical ARM64 handset acceptance before considering promotion.
