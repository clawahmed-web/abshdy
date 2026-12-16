import importlib.util, sys, tempfile, unittest, json
from pathlib import Path
p=Path(__file__).parent/'source/runtime_assets/quality.py';sys.path.insert(0,str(p.parent));spec=importlib.util.spec_from_file_location('quality16',p);q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
class TestImportCoordinates(unittest.TestCase):
    def test_preserve_obj(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'fixture.obj'; out=p.with_suffix('.json');p.write_text('v 1 2 3\nv 2 2 3\nv 1 3 3\nv 1 2 4\nf 1 3 2\nf 1 2 4\nf 2 3 4\nf 3 1 4\n')
            q.import_mesh(p,out,True);v=json.loads(out.read_text())['V']; self.assertEqual({tuple(k[a] for a in ('X','Y','Z')) for k in v},{(1,2,3),(2,2,3),(1,3,3),(1,2,4)})
            q.import_mesh(p,out);v=json.loads(out.read_text())['V'];self.assertLessEqual(max(abs(k[a]) for k in v for a in ('X','Y','Z')), .90001)
if __name__=='__main__':unittest.main()
