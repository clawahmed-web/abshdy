import unittest
from inspect_khaled_source import classify_names


class SourceMeshClassificationTests(unittest.TestCase):
    def test_polo_material_identifies_clothing(self):
        self.assertIn("clothing", classify_names("Mesh_04", ["Polo_Shirt"]))

    def test_skin_and_hair_can_be_separate(self):
        result = classify_names("Head_Hair", ["Skin_Base"])
        self.assertIn("hair", result)
        self.assertIn("body", result)

    def test_unknown_is_not_guessed_as_clothing(self):
        self.assertEqual(classify_names("Object_17", ["Material_01"]), ["unclassified"])

    def test_case_insensitive(self):
        self.assertIn("clothing", classify_names("MESH", ["UPPERBOOT"]))


if __name__ == "__main__":
    unittest.main()
