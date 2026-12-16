import importlib.util, tempfile, unittest, sys, types
from pathlib import Path
from unittest.mock import patch

p=Path(__file__).parent/'source/runtime_assets/quality.py'
spec=importlib.util.spec_from_file_location('quality',p); q=importlib.util.module_from_spec(spec); spec.loader.exec_module(q)

class MockClient:
    def __init__(self, files): self.files=files;self.calls=[]
    def view_api(self, **kw):
        def param(name, default=None, has=False): return dict(parameter_name=name,parameter_has_default=has,parameter_default=default)
        return {'named_endpoints':{'/preprocess_image':{'parameters':[param('input')]},'/generate_glb':{'parameters':[param('image'),param('seed'),param('resolution'),param('texture_size'),param('decimation_target'),param('ss_guidance_strength',7.5,True)]}}}
    def predict(self,*args,api_name):
        self.calls.append((api_name,args));return str(self.files[api_name])

class TestBridge(unittest.TestCase):
    def test_trellis_route(self):
        with tempfile.TemporaryDirectory() as d:
            d=Path(d); img=d/'prep.png'; img.write_bytes(b'fixture'); glb=d/'cloud.glb';glb.write_bytes(b'fixture'); c=MockClient({'/preprocess_image':img,'/generate_glb':glb})
            fake=types.SimpleNamespace(Client=lambda *a,**kw:c,handle_file=lambda v:v)
            with patch.dict(sys.modules,{'gradio_client':fake}):
                result=q.fetch_trellis('input.png',d/'out.glb',320)
            self.assertEqual(result.read_bytes(),b'fixture');self.assertEqual(c.calls[0],('/preprocess_image',('input.png',)));self.assertEqual(c.calls[1],('/generate_glb',(str(img),1234,'1024',2048,100000,7.5)))
    def test_missing_endpoint(self):
        with self.assertRaisesRegex(RuntimeError,'endpoint unavailable'):q.endpoint_call(None,{},'/generate_glb',{})
    def test_unknown_required_param(self):
        with self.assertRaisesRegex(RuntimeError,'API changed'):q.endpoint_call(None,{'named_endpoints':{'/generate_glb':{'parameters':[{'parameter_name':'unknown'}]}}},'/generate_glb',{})
    def test_no_download(self):
        with self.assertRaises(RuntimeError):q.downloaded_file(None)
    def test_webp_atlas_import(self):
        import trimesh, numpy as np, json
        from PIL import Image
        sys.path.insert(0,str(p.parent))
        try:
            with tempfile.TemporaryDirectory() as d:
                d=Path(d); m=trimesh.creation.box(); m.visual=trimesh.visual.TextureVisuals(uv=np.tile([[0,0],[1,0],[1,1],[0,1]],(2,1)),image=Image.new('RGB',(32,32),(230,30,40)))
                src=d/'webp.glb';src.write_bytes(trimesh.exchange.gltf.export_glb(m,extension_webp=True));before=src.read_bytes()
                q.import_mesh(src,d/'mesh.json'); mesh=json.loads((d/'mesh.json').read_text());self.assertTrue(mesh['Textures']);self.assertEqual(src.read_bytes(),before);self.assertTrue(all(v['Texture']>=0 for v in mesh['UV']))
        finally: sys.path.remove(str(p.parent))
if __name__=='__main__': unittest.main()
