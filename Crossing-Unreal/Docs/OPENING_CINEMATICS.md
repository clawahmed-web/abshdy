# Opening cinematics — P071/P072 (partial)

The opening now has twelve authored code-driven camera shot profiles, selected by the existing stage IDs. New Game and each successful main route choice start the corresponding short shot; optional dialogue retains the current camera. Checkpoint restore returns directly to gameplay. The camera actor uses eased offsets relative to Khaled, a collision sphere query with a safe cancellation fallback, and a short view-target blend. World time pauses during the shot; the existing narration may begin with the shot. The subtitle HUD and Skip button replace the normal choice UI while the shot is active.

F11 or the clickable Skip button ends the shot. Movement/look input are restored on finish, skip, load, and recovery. Choices are blocked while a cinematic is active. No branch IDs, save format, or legacy market route changed.

## Local acceptance (UE5.9)

- Compile the project with the existing target settings, open OpeningDemo, start New Game.
- Check the camera moves smoothly, framing is usable and no geometry obscures the view. Check farm/canal/desert, city entry/arrest, prison/king and each ending.
- Check F11 and mouse/touch Skip, input recovery after finish/skip, and F9 restore during a shot.
- Confirm HUD subtitle and optional imported voice are coherent; verify Arabic font rendering separately.
- Verify obstruction fallback in tight interiors; check that choices do not fire during the shot.
- Recheck legacy market gameplay unchanged.

## Independent test

Run from Crossing-Unreal:
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningCinematics.cpp -o cinematic-test && ./cinematic-test`

The standalone regression was compiled and executed: 2,892 camera interpolation samples, eight input gate combinations and twelve profiles passed. The test header and source Git blob hashes matched the tested files. The UE camera actor, collision behavior, blend, input restoration, voice playback, and HUD require real engine acceptance. These are code-driven prototype shots, not authored Level Sequence assets, a cinematic animation system or rendered scenes.
