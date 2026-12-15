# Inserted PATCH-068-D3 — interactive character movement and placement

Adds locally persisted small/medium/large avatar size, left/right/center header placement, gentle/normal/lively motion speed, and optional touch reactions. The five vector characters now use state-dependent eye/brow/mouth poses, periodic blinking, bounded gaze tracking during touch, brief reaction highlights, and subtle movement; no actual emotion detection, audio phoneme lip-sync, 3D rig or system overlay. Layout caps size and falls back from center on short screens; system/user motion disablement is honored. Customization previews size, placement, speed and state before save. Four JVM policy test groups cover defaults, bounds, reduced motion and state poses. CI and physical visual/touch validation pending. No additional permissions or memory work.

## Verification
Code and JVM tests added; Android build and UI runtime QA not yet verified. Touch is limited to the app avatar, not external screens. Next: D4 settings/navigation polish, D5 web UI, D6 visual/responsive QA. E remains on hold.
