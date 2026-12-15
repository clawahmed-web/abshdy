# Opening Settings — P081 (partial)

Open the settings from the startup screen or gameplay with F4, the Settings hitbox, or Gamepad Special Right (Start/Menu). The settings cannot open over a map or cinematic. The world clock pauses in the overlay and movement, look and story choices are blocked. Close with F4, Escape, B, or the Close button.

Seven persisted fields:
- Graphics: Low/Medium/High on desktop, Low/Medium on Android. Requests Unreal GameUserSettings scalability and 30/60 FPS (Android remains capped at 30).
- Volume: 0, 25, 50, 75, 100 percent; scales opening ambience, weather, score and voice, independent mute.
- Language: EN/AR, affects dialogue/choice text, optional voice language and settings values. The Arabic font remains optional; shaping and clipping require PIE verification.
- Touch controls: activate the built-in Unreal virtual joystick asset; hidden during menus, map and cinematics. Default on Android, off on desktop.
- Look sensitivity: 0.6x/1x/1.5x for opening camera axes including gamepad and touch axes.
- Rain detail: standard/reduced.
- Mute: independent of the volume level.

Use mouse/touch +/- buttons, or D-pad up/down to select and left/right to change (A advances). Y/R resets all preferences. Existing F6/F7/F8 shortcuts use the same persistent fields. Changes save immediately into Saved/CrossingOpeningPreferences.txt via a temporary file. This is separate from checkpoint v5 and New Game preserves it. Invalid files fall back to platform defaults. No remapping editor or independent per-channel volume is implemented.

Scalability requests no longer have fixed sg.* overrides in the project device profiles. Existing platform texture pools, Android cap and other lower-level rendering restrictions remain. GameUserSettings is also saved; effective CVars depend on UE precedence and device selection.

## Test
From Crossing-Unreal:
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningSettings.cpp -o settings-test && ./settings-test`

Executed locally: 1,440 preference round trips with all seven field cycles, ranges, volume and camera scale assertions; malformed input rejected. Git blob hashes matched uploaded files. UE file I/O, graphics application, virtual joystick activation/cooking, actual input routing, sound volume, and small-screen/Arabic rendering require engine acceptance. No EXE/APK, real device benchmark or completed patch acceptance claimed.
