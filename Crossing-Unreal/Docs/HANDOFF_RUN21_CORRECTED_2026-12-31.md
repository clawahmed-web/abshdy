# Run 21 — Campaign Opening validator (corrected)
- Added a read-only CampaignOpening.json validator with duplicate-key rejection and graph-reference checks.
- Corrected the unittest import path to load the sibling Tools module and the fixture from Crossing-Unreal/Design.
- Seven regression tests are present; Python execution has not been performed in this environment.
- Resume by running unittest discovery from Crossing-Unreal/Tools/tests and then the CLI against Design/CampaignOpening.json on this exact commit.
- No narrative content changed; no Unreal compile or PIE run occurred.
