"""Standalone design and native graph parity; does not run UE."""
import json,re
from pathlib import Path
from scene_layouts import validate,load
ROOT=Path(__file__).resolve().parents[1]
def check():
    graph=load("ChapterGraph.json")
    nodes={n["id"]:n for n in graph["nodes"]}
    assert len(nodes)==13
    paths=[]
    def walk(node,trail,visited):
        assert node not in visited
        n=nodes[node]
        if n.get("ending"):
            paths.append((node,tuple(trail)))
        else:
            for choice,dest in n["choices"]:
                walk(dest,trail+[choice],visited|{node})
    walk(graph["start"],[],set())
    expected=load("RouteRegressionCases.json")["cases"]
    assert set(paths)=={(x["ending"],tuple(x["choices"])) for x in expected}
    assert len(paths)==24 and len({e for e,_ in paths})==5
    result=validate(load("SceneLayouts.json"),load("WorldGraph.json"),graph)
    source=(ROOT/"Source/Crossing/Private/CrossingChapterDirector.cpp").read_text(encoding="utf-8")
    actual={}
    for block in re.split(r'\{ FCrossingNode N;',source)[1:]:
        node=re.search(r'N\.Id=TEXT\("([^"]+)"\)',block).group(1)
        actual[node]=re.findall(r'C\.Id=TEXT\("([^"]+)"\).*?C\.NextNode=TEXT\("([^"]+)"\)',block)
    assert set(actual)==set(nodes)
    assert all(actual[k]==[tuple(c) for c in n["choices"]] for k,n in nodes.items())
    bindings=(ROOT/"Config/DefaultInput.ini").read_text(encoding="utf-8")
    for path in ("CrossingCharacter.cpp","CrossingPlayerController.cpp"):
        cpp=(ROOT/"Source/Crossing/Private"/path).read_text(encoding="utf-8")
        for name in re.findall(r'BindAction\("([^"]+)"',cpp):
            assert 'ActionName="'+name+'"' in bindings,name
    print(json.dumps({"result":"standalone design and source parity passed","routes":len(paths),**result,"ue_acceptance":"pending"},indent=2))
if __name__=="__main__":
    check()
