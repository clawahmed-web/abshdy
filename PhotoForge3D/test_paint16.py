import importlib.util, os, sys, tempfile, types, unittest
from pathlib import Path
from unittest.mock import patch
p=Path(__file__).parent/'source/runtime_assets/paint_existing.py'
spec=importlib.util.spec_from_file_location('paint_existing',p); worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)
class TestPaintAdapter(unittest.TestCase):
    def test_existing_mesh_no_remesh(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); (root/'hy3dpaint').mkdir(); (root/'hy3dpaint'/'textureGenPipeline.py').touch()
            mesh=root/'source.obj'; mesh.write_text('test'); photo=root/'ref.png'; photo.touch(); out=root/'painted.obj'; calls={}
            class Config:
                def __init__(self,**kw): calls['config']=kw
            class Pipeline:
                def __init__(self,c): pass
                def __call__(self,**kw): calls['paint']=kw; Path(kw['output_mesh_path']).write_text('fixture')
            original=os.getcwd(); saved=list(sys.path)
            try:
                with patch.dict(sys.modules, {'textureGenPipeline':types.SimpleNamespace(Hunyuan3DPaintConfig=Config,Hunyuan3DPaintPipeline=Pipeline)}): worker.paint(root,mesh,photo,out)
            finally: os.chdir(original); sys.path[:]=saved
            self.assertEqual(calls['paint']['mesh_path'],str(mesh)); self.assertEqual(calls['paint']['image_path'],str(photo)); self.assertFalse(calls['paint']['use_remesh']); self.assertFalse(calls['paint']['save_glb']); self.assertEqual(calls['config']['max_num_view'],6)
    def test_missing_repo(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):worker.paint(tmp,'a.obj','b.png','c.obj')
if __name__=='__main__': unittest.main()
