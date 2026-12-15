# Opening audio prototype (P076/P079)
 
The opening uses three independent 2D layers: regional ambience, weather and score. The mix is derived from saved stage, relationship flags and absolute time, so checkpoint v5 requires no migration. Crossfade is 0.65 seconds, with a maximum of three current and three outgoing components. F7 mutes/unmutes; HUD reports the actual count of playing layers. No external audio libraries are needed.

## Local setup (UE5.9)
1. From Crossing-Unreal run `python Tools/Generate-OpeningAudio.py`. Fourteen original synthetic 8-second mono PCM16 loops are written to Saved/GeneratedOpeningAudio. Existing WAVs are preserved unless --overwrite is passed.
2. Enable the Unreal Editor Python plugin if needed. Open the project and run Tools/Import-OpeningAudio.py from the editor's Execute Python Script command. The script creates looping SoundWave assets under /Game/Generated/Audio/Opening and preserves existing assets. Editor import is not yet runtime-verified.
3. Play the OpeningDemo map; choose New Game. Verify the HUD reports playing layers, F7 fades them out/in, and the farm/canal/city/prison changes the mix. Check day/night, rain/dust and F9 restore.
4. For packaging, include /Game/Generated/Audio/Opening (and any override assets) under Project Settings > Packaging > Additional Asset Directories to Cook. Default paths are dynamically resolved and otherwise may not be cooked.
5. Replace synthetic placeholders with licensed or original looping SoundWaves/SoundCues by using OpeningAudioOverrides in a GameMode Blueprint, or by replacing the named assets. Ensure loops are enabled. The prototype is not a final sound design or voice-over system.

## Standalone regression
From Crossing-Unreal: `g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningAudio.cpp -o audio-test && ./audio-test`.

Missing sounds log once per name, remain silent, and do not block gameplay. No WAV or uasset binary is committed; generation is local. UE build, import, playback, packaged audio and audible quality need acceptance.
