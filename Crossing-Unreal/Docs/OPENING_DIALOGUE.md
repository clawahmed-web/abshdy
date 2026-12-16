# Opening voice, subtitles and facial cue (P077/P078/P080)

The existing opening route is unchanged. Sixteen lines cover the twelve stages and four optional responses. F8 or the HUD language button switches subtitle/voice language (session-only); F10 replays the current line when the player is within interaction range. F7 mutes both voice and ambient audio. Only one voice plays at a time. Missing assets do not prevent text or gameplay.

## Local setup
1. Install a compatible offline eSpeak/eSpeak NG executable if synthetic speech is desired. From Crossing-Unreal run `python Tools/Generate-OpeningVoice.py --language EN`. For Arabic run with `--language AR` only with an installed Arabic voice. Existing WAVs are preserved; an unavailable voice fails before generation.
2. In Unreal Editor import the files from Saved/GeneratedOpeningVoice to /Game/Generated/Audio/Opening/Voice. Keep the names Voice_EN_<key> and Voice_AR_<key>, and keep looping disabled. Alternatively assign the same keys in OpeningAudioOverrides. Include this directory in Additional Asset Directories to Cook.
3. Assign an Arabic-capable UFont to ArabicSubtitleFont on the opening GameMode Blueprint. Verify shaping, direction and wrapping in PIE. Canvas HUD Arabic shaping and fallback glyph coverage are not yet verified; this is not whole-game localization.
4. A rigged NPC mesh may expose a morph target named jawOpen. The current voice timeline drives a bounded approximate jaw envelope while speech plays, and resets it on stop. A missing morph is harmless. This is not phoneme/viseme alignment or a final facial animation asset.
5. Verify F8, F10, F7, choice transitions, optional responses, F9 restore and New Game. Missing voice should leave subtitles visible. Test Arabic RTL and clipping, voice playback and jaw animation before acceptance.

## Independent regression
`g++ -std=c++17 -Wall -Wextra -Werror Tools/Test-OpeningDialogue.cpp -o dialogue-test && ./dialogue-test`
 
No recorded voice assets or rigged animation binaries are committed. English synthetic WAV generation was verified locally; Arabic generation was blocked because the installed engine lacks an Arabic voice.

## Integrated choice and route contract P051–P060; start P061–P069 (partial)
CampaignOpening.json remains unchanged. OpeningChoiceLabels.json records the explicit native-stage mapping and existing bilingual choice labels. Generated CrossingOpeningChoicePlan.h is shared by HUD labels, runtime choice validation and the read-only decision history. Runtime rejects invalid relationship memory and unexpected graph drift before changing the scene. Home ending is distinguished from four continuation-pending demo endpoints; restart remains available. Run `node Tools/verify_opening_choice_plan.cjs` to verify eleven native edges, five existing paths, stage ID order, localization presence and ten rejected invalid fixture graphs/labels. JS graph/parity tests executed in this session. Added standalone C++ relationship/choice parity test, not yet compiled, and wired it into run_regression.py. No new dialogue plot, guard truth/lie outcome, dimension transitions, finished four chapters or five completed campaign endings claimed. UE HUD/input/save/load still untested. Review Arabic shaping in engine.

## Executed C++ verification and next workstream P069
Compiled and ran the exact choice plan and its test locally using g++ C++17, -Wall -Wextra -Werror -UNDEBUG. All four input blobs matched GitHub after retrieving the choice header in base64. 37 valid relationship states and 30 legal transitions passed. Started decision replay by reconstructing legal optional actions and canonical parent edges before accepting a saved stage/memory pair. Standalone replay suite passed all 448 combinations (37 accepted, 411 rejected); equivalent to existing allowed memory for all currently valid opening stages, so no checkpoint schema or intended compatibility changes. Hooked into checkpoint writer and reader; actual UE file I/O still pending. Replay reconstructs the canonical history, not arbitrary chronological timestamps or a complete nonlinear campaign. No unapproved ending added.
