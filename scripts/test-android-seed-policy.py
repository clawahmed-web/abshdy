#!/usr/bin/env python3
"""Static contract checks for the emulator-only large-model staging path."""
from pathlib import Path
import unittest

SOURCE = Path(__file__).with_name("android-offline-ui-smoke.py").read_text(encoding="utf-8")

class ModelSeedPolicyTests(unittest.TestCase):
    def test_model_file_is_staged_only_through_run_as(self):
        self.assertIn('adb("shell","run-as",PKG,"sh","-c",command,timeout=900)', SOURCE)
        self.assertNotIn('adb("shell","run-as",PKG,"sh","-c","mkdir -p /data/data/', SOURCE)

    def test_private_file_and_selected_identity_are_verified(self):
        self.assertIn('test -s files/local-model.litertlm', SOURCE)
        self.assertIn('grep -q qwen3_4b_mixed_int4.litertlm shared_prefs/local_chat.xml', SOURCE)

    def test_candidate_digest_is_pinned_before_transfer(self):
        self.assertIn('expected_bytes=2659057664', SOURCE)
        self.assertIn('f0794bc77efeaaf4f7af815f04c483b19b8f2ae4a102cef1b7b760a25848a18e', SOURCE)
        self.assertIn('if digest.hexdigest()!=expected_hash:', SOURCE)

    def test_non_emulator_is_refused_before_data_clear(self):
        guard=SOURCE.index('if adb("shell","getprop","ro.kernel.qemu")!="1":')
        clear=SOURCE.index('adb("shell","pm","clear",PKG)')
        self.assertLess(guard,clear)

if __name__ == "__main__":
    unittest.main()
