# Batch 005
009/056/091: director save/load bridge, restore market stage from replayed choice history, suppress recursive market events, replay and validate saved history before accepting. No native save test run.
031/085: scene anchor/router actors for existing loaded levels, optional teleport off by default, duplicate/missing anchor event. Not level streaming or actual maps.
Editor setup: place one router and one anchor per scene ID in loaded map. Enable teleport only after checking collision and spawn points. Use OnSceneEntered to trigger presentation. No deferred dimensions added.
Limitations: no UE build or PIE, no actual scene assets. Save path identity remains version 1. Narrative node event precedes market stage restoration on load. No acceptance claim.
