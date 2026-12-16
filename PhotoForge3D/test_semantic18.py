import importlib.util
import unittest
from pathlib import Path

p = Path(__file__).parent / 'source/runtime_assets/semantic18.py'
spec = importlib.util.spec_from_file_location('semantic18', p)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

class TestSemanticLabels(unittest.TestCase):
    def test_human_groups(self):
        labels = ['Background', 'Hat', 'Hair', 'Sunglasses', 'Upper-clothes', 'Skirt', 'Pants', 'Dress', 'Belt', 'Left-shoe', 'Right-shoe', 'Face', 'Left-leg', 'Right-leg', 'Left-arm', 'Right-arm', 'Bag', 'Scarf']
        self.assertEqual(worker.groups_for(dict(enumerate(labels))), [0,5,1,5,3,3,3,3,5,4,4,2,2,2,2,2,5,5])
    def test_incompatible_labels(self):
        with self.assertRaises(ValueError):
            worker.groups_for({0:'background',1:'cat'})

if __name__ == '__main__':
    unittest.main()
