import unittest
from pathlib import Path
from android_smoke_policy import answer_for_turn

def user(s):
    return {"content-desc":"User message: "+s,"text":s}
def answer(s):
    return {"content-desc":"Assistant message: "+s,"text":s}

class TurnAnswerTests(unittest.TestCase):
    def test_current_turn(self):
        self.assertEqual(answer_for_turn([user("first"),answer("old"),user("new"),answer("correct")],"new"),"correct")
    def test_no_previous_answer_for_pending(self):
        self.assertIsNone(answer_for_turn([user("first"),answer("old"),user("new")],"new"))
    def test_same_prompt_pending(self):
        self.assertIsNone(answer_for_turn([user("repeat"),answer("old"),user("repeat")],"repeat"))
    def test_unicode(self):
        self.assertEqual(answer_for_turn([user("ما؟"),answer("ثمانية")],"ما؟"),"ثمانية")
    def test_orphan(self):
        self.assertIsNone(answer_for_turn([answer("old")],"missing"))

class ModelSeedSafetyTests(unittest.TestCase):
    def test_seed_streams_as_app_uid_without_relaxing_shared_tmp(self):
        source=Path(__file__).with_name("android-offline-ui-smoke.py").read_text(encoding="utf8")
        seed=source.split("def seed_candidate_model",1)[1].split("\ndef dump_failure",1)[0]
        self.assertIn('"exec-in","run-as",PKG',seed)
        self.assertIn('stdin=source',seed)
        self.assertIn('"/data/user/0/"+PKG',seed)
        self.assertIn('actual_bytes=$(wc -c < "+model_target+',seed)
        self.assertIn('sha256sum "+model_target+',seed)
        self.assertIn('preferences_target',seed)
        self.assertIn("verify_script",seed)
        self.assertIn('"sh","-c",verify_script',seed)
        self.assertIn("actual_bytes=$(wc -c",seed)
        # Ban actual shell permission changes, not explanatory comments.
        self.assertNotIn('adb("shell","chmod"',seed)
        self.assertNotIn('adb("push"',seed)

if __name__=="__main__":
    unittest.main()
