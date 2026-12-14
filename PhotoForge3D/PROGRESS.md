# V1.0 progress — 4/200
001: region cut and simple-loop cap, UV retention, safe rejection, orphan vertex removal; unit tests passed, including protrusion removal.
002: frontmost triangle picking; unit test passed.
003: local grow/shrink with smooth falloff; unit test passed.
004: sculpt UI buttons and undo for accepted cut; cross-compiled Windows x64.
Local Go suite: 27/27 named tests passed. V0.5 ZIP built. Windows runtime, real duck, AI generation untested. Python unchanged.
Next: seam relaxation, brush cursor and selection preview; then clone and texture layers. Reordered early patches to prioritize cleanup. Cut is approximate, accepts only simple repairable loops, rejects some cuts; no general Boolean or self-intersection guarantee. Clone and independent texture layer editing not implemented.
BLOCKER: GitHub has actual patch source/tests and integration script, not full V0.4 baseline. The local V0.5 ZIP contains all source and EXE. Direct git connection from container failed DNS; GitHub connector accepts text files. Import baseline without overwriting patches when possible. No standalone build from branch yet. 