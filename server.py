import json, os, platform, urllib.request, urllib.error
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from lib.local_ollama import local_ollama_url, open_local_ollama
BASE=Path(__file__).parent
URL=local_ollama_url()
def call(path,body=None):
    req=urllib.request.Request(URL+path,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json'})
    with open_local_ollama(req,timeout=300) as r:return json.load(r)
def ram():
    try:return round(os.sysconf('SC_PHYS_PAGES')*os.sysconf('SC_PAGE_SIZE')/2**30,1)
    except (AttributeError,ValueError,OSError):return None
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**k):super().__init__(*a,directory=str(BASE/'web'),**k)
    def out(self,data,status=200):
        b=json.dumps(data,ensure_ascii=False).encode();self.send_response(status);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if self.path=='/api/status':
            try: models=[m['name'] for m in call('/api/tags').get('models',[])]; online=True
            except Exception:models=[];online=False
            return self.out(dict(online=online,models=models,system=platform.system(),cpu=os.cpu_count(),ram_gb=ram()))
        super().do_GET()
    def do_POST(self):
        if self.path!='/api/chat':return self.out({'error':'Not found'},404)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if n>20_000_000:return self.out({'error':'Request too large'},413)
            d=json.loads(self.rfile.read(n)); mode=d.get('mode','chat'); model=d['model']; messages=d['messages']
            instructions={'chat':'You are Abshdy, a helpful assistant. Respond in the user language, including Egyptian colloquial Arabic. Be accurate and disclose uncertainty.', 'code':'You are Abshdy coding assistant. Cover programming, SQL and database administration. Explain assumptions, provide tests and warn before destructive operations. Never claim code was run.', 'vision':'You are Abshdy. Describe visible image details, extract text when possible and disclose uncertainty.'}
            result=call('/api/chat',{'model':model,'messages':[{'role':'system','content':instructions.get(mode,instructions['chat'])}]+messages,'stream':False})
            self.out({'content':result['message']['content']})
        except Exception as e:self.out({'error':str(e)},502)
if __name__=='__main__':
    print('Abshdy: http://127.0.0.1:8765');ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
