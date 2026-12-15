"""Static regression checks; run with Python 3, no Unreal required."""
from pathlib import Path
import re
import unittest
ROOT=Path(__file__).resolve().parents[1]
class OpeningIsolation(unittest.TestCase):
    def test_legacy_actions_guarded(self):
        source=(ROOT/"Source/Crossing/Private/CrossingCharacter.cpp").read_text(encoding="utf-8")
        for name in ("ChooseIntervene","ChooseLeave","ChooseThird","Interact","RestartAdventure","QuickSave","QuickLoad"):
            self.assertRegex(source, r"void ACrossingCharacter::"+name+r"\(\)\s*\{\s*if\(GetWorld\(\)&&GetWorld\(\)->GetAuthGameMode<ACrossingOpeningGameMode>\(\)\)return;")
    def test_targets(self):
        for name in ("Crossing.Target.cs","CrossingEditor.Target.cs"):
            source=(ROOT/"Source"/name).read_text(encoding="utf-8")
            self.assertIn("BuildSettingsVersion.V8",source)
            self.assertIn("Unreal5_9",source)
if __name__=="__main__":
    unittest.main()
