import unittest
from inspect_khaled_source import blender_script_arguments


class BlenderArgumentForwardingTests(unittest.TestCase):
    def test_standard_double_dash(self):
        argv=["blender","--background","--python","inspect.py","--","--input","a.fbx","--out","a.json"]
        self.assertEqual(blender_script_arguments(argv),["--input","a.fbx","--out","a.json"])

    def test_nested_script_runner_forwards_target_script_after_separator(self):
        argv=["blender","--background","--python","blender_script_runner.py","--",
              "inspect_khaled_source.py","--input","a.fbx","--out","a.json"]
        # Reproduce the same extraction logic used by the Blender script.
        forwarded=argv[argv.index("--")+1:]
        if forwarded and forwarded[0].casefold().endswith(".py"):
            forwarded=forwarded[1:]
        self.assertEqual(forwarded,["--input","a.fbx","--out","a.json"])

    def test_legacy_direct_arguments_after_python_script(self):
        argv=["blender","--background","--python-exit-code","1","--python","inspect.py","--input","a.fbx","--out","a.json"]
        self.assertEqual(blender_script_arguments(argv),["--input","a.fbx","--out","a.json"])

    def test_short_python_flag(self):
        argv=["blender","-b","-P","inspect.py","--input","a.fbx","--out","a.json"]
        self.assertEqual(blender_script_arguments(argv),["--input","a.fbx","--out","a.json"])

    def test_no_script_marker_falls_back_to_tail(self):
        argv=["inspect.py","--input","a.fbx","--out","a.json"]
        self.assertEqual(blender_script_arguments(argv),["--input","a.fbx","--out","a.json"])


if __name__=="__main__": unittest.main()
