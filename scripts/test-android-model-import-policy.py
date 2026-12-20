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

    def test_destroyed_activity_skips_candidate_allocation(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        guard = body.index('if(disposed) throw IllegalStateException("Import cancelled before model validation")')
        self.assertLess(guard, body.index("engine?.close(); engine=null"))
        self.assertLess(guard, body.index("candidate.initialize()"))

    def test_each_import_uses_an_isolated_temporary_candidate(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        self.assertIn('File.createTempFile("local-model-", ".import", filesDir)', body)
        self.assertNotIn('File(filesDir,"local-model.import")', body)
        self.assertIn("finally { temp.delete() }", body)

    def test_imports_are_serialized_across_activity_recreation(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        self.assertIn("private val localModelImportLock=Any()", SOURCE)
        self.assertIn("synchronized(localModelImportLock) { importModelLocked(uri) }", body)
        self.assertLess(SOURCE.index("private val localModelImportLock=Any()"), start)

    def test_large_import_reports_bounded_copy_progress_before_runtime_validation(self):
        start = SOURCE.index("private fun importModel(uri:Uri)")
        end = SOURCE.index("private fun ensureEngine", start)
        body = SOURCE[start:end]
        self.assertIn("nextProgressBytes=32L*1024*1024", body)
        self.assertIn("Copying model:", body)
        self.assertIn("جارٍ نسخ النموذج:", body)
        self.assertLess(body.index("Copying model:"), body.index("candidate.initialize()"))
        self.assertLess(body.index("candidate.initialize()"), body.index("Files.move(temp.toPath(),model.toPath()"))

if __name__ == "__main__":
    unittest.main()
