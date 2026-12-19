import unittest
from inspect_khaled_source import blender_script_arguments


class BlenderArgumentForwardingTests(unittest.TestCase):
    def test_standard_double_dash(self):
        argv=["blender","--background","--python","inspect.py","--","--input","a.fbx","--out","a.json"]
        self.assertEqual(blender_script_arguments(argv),["--input","a.fbx","--out","a.json"])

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
