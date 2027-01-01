# Campaign JSON size-bound handoff

- Branch: `work/crossing-campaign-input-size-bound-20270101`
- Exact code/test SHA: `502d16bafa6ebc4e20aef4f20fde7a9aca206d2f`
- PR: [#70](https://github.com/clawahmed-web/abshdy/pull/70)
- Code: `Tools/validate_campaign_opening.py`
- Tests: `Tools/tests/test_campaign_opening_validation.py`

The strict campaign JSON parser enforces a 1,000,000-byte UTF-8 source limit before JSON decoding. ASCII and multibyte input tests cover the byte-based boundary. The campaign design itself is unchanged.

Verification: no CI workflow/run was available for this exact SHA; the tests were not executed in this run. No Unreal compile, PIE, map generation, Windows build, Android build, or playable demo is claimed.

Resume with the focused unittest command recorded in `PROGRESS.md`, then return to Opening Demo preflight. Preserve user-authored narrative and do not expand story content.
