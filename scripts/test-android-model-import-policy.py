#!/usr/bin/env python3
"""Static safety checks for transactional local model import."""
from pathlib import Path
import unittest

SOURCE = (Path(__file__).parents[1] / "android/app/src/main/java/com/abshdy/app/LocalChatActivity.kt").read_text(encoding="utf-8")

class LocalModelImportPolicyTests(unittest.TestCase):
    def test_candidate_is_initialized_before_current_model_is_replaced(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        validate = body.index("modelPath=temp.absolutePath")
        replace = body.index("Files.move(temp.toPath(),model.toPath()")
        self.assertLess(validate, replace)
        self.assertIn("candidate.initialize()", body)
        self.assertIn("if(disposed) throw IllegalStateException", body)
        self.assertLess(body.index("if(disposed) throw IllegalStateException"), replace)
        self.assertIn("validating model compatibility locally", body)

    def test_import_is_bounded_and_integrity_checked_before_validation(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        self.assertIn("count<=maxModelBytes", body)
        self.assertIn("expected==null || expected==count", body)
        self.assertIn("MessageDigest.getInstance(\"SHA-256\")", body)
        self.assertLess(body.index("val sha256=digest.digest()"), body.index("candidate.initialize()"))

    def test_failed_import_preserves_existing_model_and_cleans_temp_file(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        self.assertIn("النموذج السابق لم يُستبدل", body)
        self.assertIn("finally { temp.delete() }", body)
        self.assertIn("StandardCopyOption.ATOMIC_MOVE", body)

if __name__ == "__main__":
    unittest.main()
