import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from opening_preview import plan, execute


class PreviewTests(unittest.TestCase):
    def test_plan(self):
        root, ue = Path('Project folder'), Path('Engine folder')
        basic = plan(root, ue)
        full = plan(root, ue, Path('blender.exe'))
        self.assertEqual(len(basic), 9)
        self.assertEqual(len(full), 13)
        self.assertEqual(basic[-1][0], 'opening_tests')
        self.assertLess([n for n,_ in basic].index('audio_import'), [n for n,_ in basic].index('environment_asset_tests'))
        self.assertNotIn('-RequireAnimationAssets', basic[-1][1])
        self.assertIn('-RequireAnimationAssets', full[-1][1])
        self.assertLess([n for n,_ in full].index('retarget'), [n for n,_ in full].index('animation_import'))
        self.assertFalse(any('-Package' in args for _,args in full))
        self.assertEqual(len({n for n,_ in full}), len(full))

    def test_success_receipt(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            called = []
            def run(args, **kwargs):
                called.append(args)
                self.assertTrue(kwargs['check'])
                self.assertEqual(kwargs['cwd'], root)
            out = root/'report'
            self.assertTrue(execute([('one',['a']),('two',['b'])],root,out,run))
            receipt = json.loads((out/'receipt.json').read_text())
            self.assertEqual(called,[['a'],['b']])
            self.assertEqual(receipt['status'],'automation_commands_passed_review_required')
            self.assertFalse(receipt['visual_acceptance'])
            self.assertFalse(receipt['packaged_build'])
            with self.assertRaises(FileExistsError):
                execute([],root,out,run)

    def test_failure_stops(self):
        for error in (OSError('missing executable'),subprocess.CalledProcessError(7,['a'])):
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                called = []
                def run(args, **kwargs):
                    called.append(args)
                    raise error
                out = root/'report'
                self.assertFalse(execute([('one',['a']),('two',['b'])],root,out,run))
                receipt = json.loads((out/'receipt.json').read_text())
                self.assertEqual(called,[['a']])
                self.assertEqual(receipt['status'],'blocked')
                self.assertEqual(receipt['steps'][0]['status'],'failed')
                self.assertFalse((out/'two.log').exists())


if __name__ == '__main__':
    unittest.main()
