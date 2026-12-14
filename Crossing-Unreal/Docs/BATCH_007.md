# Batch 007
031: native scene anchor now has a transform root.
071,072: optional node-driven Level Sequence playback, cleanup and Blueprint skip API. Camera cuts must be authored in sequence assets; no assets supplied.
077,079: replaceable dialogue and music references, stop old dialogue on node change, retain identical music across nodes. No recordings, fade, lip sync or input lock yet.
Editor: place one CrossingScenePresentation actor in the level; assign unique node IDs, sequence and sound assets. Missing entries stop previous presentation. Do not place multiple directors. Verify camera restoration and audio on both market branches and save reload.
Executed independent source/data parity check: 13 node IDs and 17 choice/destination pairs match ChapterGraph.json exactly in order. No UE build or runtime test. No patch accepted.
