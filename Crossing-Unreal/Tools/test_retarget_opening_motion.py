"""Standalone retarget parser and role mapping regression."""
import retarget_opening_motion as r
import unittest

class RetargetTests(unittest.TestCase):
    def test_sources(self):
        root = r.Path(__file__).resolve().parents[1]
        frames = sum(len(r.parse_bvh((root/'ArtSource/OpeningMotion'/f'{state}.bvh').read_text(encoding='utf-8'))) for state in r.STATES)
        self.assertEqual(frames, 300)

    def test_fixture(self):
        names=list(r.BONES)
        header='ROOT Hips\nCHANNELS 6 Xposition Yposition Zposition Zrotation Xrotation Yrotation\n'+''.join(f'JOINT {n}\nCHANNELS 3 Zrotation Xrotation Yrotation\n' for n in names[1:])
        row=' '.join(['0']*54)
        base=header+'\nMOTION\nFrames: 2\nFrame Time: 0.041666667\n'+row+'\n'+row+'\n'
        self.assertEqual(len(r.parse_bvh(base)), 2)
        for bad in [base.replace('JOINT Spine\n','JOINT Other\n'),base.replace('Frames: 2','Frames: 3'),base.replace('0.041666667','0.05'),base.replace(row,'1 '+row[2:],1),base.replace(row,'nan '+row[4:],1),base.replace(row,row+' 0',1)]:
            with self.assertRaises(ValueError):
                r.parse_bvh(bad)

    def test_mapping(self):
        r.validate_target(r.BONES.values())
        with self.assertRaises(ValueError):
            r.validate_target(list(r.BONES.values())[1:])
        self.assertEqual(len(r.ROLES)*len(r.STATES),72)

if __name__=='__main__':
    unittest.main()
