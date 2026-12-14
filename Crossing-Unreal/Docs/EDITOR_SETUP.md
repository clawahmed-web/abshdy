# Editor integration (not yet tested)
1. Open Crossing.uproject using UE 5.9. Build Development Editor.
2. Create a level in Content/Maps/Market. Add floor collision, PlayerStart, lighting, and a MarketEncounter actor. Set world game mode to CrossingGameMode or derived BP.
3. Create BP_Khaled derived from CrossingCharacter. Set a compatible skeletal mesh, mesh transform and animation blueprint. Set this BP as the default pawn on a derived game mode. Do not use a block model as final art. MetaHuman may need its own component hierarchy and retargeting; ApplyAppearance only supports a single compatible skeletal mesh.
4. Place Yemen and Aseel actor assets; assign to encounter references. Implement OnEncounterStage in encounter BP to play route-specific sequences and activate actors; references alone do not trigger movement or cinematics.
5. PIE: move WASD / left stick, mouse / right stick look, shift sprint, approach encounter, E/X, then 1/D-pad left for Yemen or 2/D-pad right for Aseel. Restart PIE to test both. HUD is diagnostic English text, not final dialogue UI.
6. Configure the actual map as game default and packaging map only after saving it. Verify 1080p/30fps target on RTX3050; adjust scalability. Current settings disable Lumen, ray tracing and virtual shadow maps. No cooked build yet.

## Optional rigged NPC integration
Create a CrossingAppearanceProfile data asset for each character (CharacterId exactly Khaled, Yemen, Aseel or Merchant). Assign a skeletal mesh, matching animation blueprint, transform and LOD. Place CrossingNPC or derived Blueprint actors and assign profiles; set the MarketEncounter participants. OnMarketReaction exposes stage changes to custom animation/sequence logic. The runtime greybox uses procedural proxies by default and is not final art. No third-party meshes have been bundled.
