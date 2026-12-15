import math
import unittest
from khaled_face_policy import offsets


class FaceTests(unittest.TestCase):
    def test_bounds(self):
        for i in range(-20,21):
            for j in range(-20,21):
                for k in range(-20,21):
                    for d in offsets(i/10,j/10,k/10,1):
                        self.assertLessEqual(math.sqrt(sum(v*v for v in d)),.08)

    def test_symmetry(self):
        for x in (.1,.5,.9):
            for z in (-1.2,-.4):
                for a,b in zip(offsets(x,.5,z,1),offsets(-x,.5,z,1)):
                    self.assertEqual(a,(-b[0],b[1],b[2]))

    def test_mask(self):
        for p in ((.5,.5,-1.2,0),(.5,-1,-1.2,1),(2,.5,-1.2,1),(.5,.5,2,1)):
            self.assertEqual(offsets(*p),((0,0,0),(0,0,0)))

    def test_distinct_regions(self):
        jaw, cheek = offsets(.7,.5,-1.2,1)
        self.assertGreater(jaw[0],0)
        self.assertEqual(cheek,(0,0,0))
        jaw, cheek = offsets(.7,.5,-.4,1)
        self.assertGreater(cheek[1],0)

    def test_invalid(self):
        for p in ((0,0,0,-1),(0,0,0,1.1),(math.nan,0,0,1),(0,math.inf,0,1)):
            with self.assertRaises(ValueError):
                offsets(*p)


if __name__ == '__main__':
    unittest.main()
