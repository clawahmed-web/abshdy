import unittest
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

if __name__=="__main__":
    unittest.main()
