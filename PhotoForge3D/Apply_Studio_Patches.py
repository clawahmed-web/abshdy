from pathlib import Path
p = Path(__file__).resolve().parent / 'source' / 'main_windows.go'
s = p.read_text(encoding='utf-8')
if 'func cutAt(' in s:
    raise SystemExit('Already patched')
def replace(a,b):
    global s
    if s.count(a)!=1: raise RuntimeError('Unexpected v0.4 source: '+a[:80])
    s=s.replace(a,b,1)
replace('func brushAt(x, y int) {','''func cutAt(x,y int) {
    if busy || len(mesh.F)==0 {return}
    center,ok:=PickSurface(mesh,camera,int(viewport.R-viewport.L),int(viewport.B-viewport.T),float64(x-int(viewport.L)),float64(y-int(viewport.T)))
    if !ok {setStatus("No surface selected");return}
    out,e:=RemoveRegion(mesh,center,brushRadius)
    if e!=nil {setStatus(e.Error());return}
    saveUndo();mesh=out;selected=-1;setStatus("Region removed and capped. Smooth the seam if needed.")
}
func brushAt(x, y int) {''')
replace('mesh.Sculpt(center, brushRadius, brushStrength, brush)','''switch brush {
        case "grow": mesh.ResizeRegion(center,brushRadius,1+brushStrength*3)
        case "shrink": mesh.ResizeRegion(center,brushRadius,1-brushStrength*3)
        default: mesh.Sculpt(center, brushRadius, brushStrength, brush)
        }''')
replace('strokeActive = m == 0x201 && (toolMode == "sculpt" || toolMode == "paint") && !busy','''if m == 0x201 && toolMode == "sculpt" && brush == "cut" { dragging=false;cutAt(x,y);return 0 }
            strokeActive = m == 0x201 && (toolMode == "sculpt" || toolMode == "paint") && !busy''')
replace('txt(dc, x, 434, "Left drag: brush | Right: orbit", 0xaab9ca, true)','''txt(dc, x, 434, "Left drag: brush | Right: orbit", 0xaab9ca, true)
            if toolMode == "sculpt" {
                button(dc,x,458,236,28,"Remove + cap (click)",brush=="cut",func(){brush="cut";invalidate()})
                button(dc,x,490,114,28,"Local grow",brush=="grow",func(){brush="grow";invalidate()})
                button(dc,x+120,490,116,28,"Local shrink",brush=="shrink",func(){brush="shrink";invalidate()})
                txt(dc,x,527,"Cut: small closed regions only",0xaab9ca,true)
            }''')
replace('STUDIO  |  V0.4','STUDIO  |  V0.5')
replace('PhotoForge 3D v0.4 | Color & Edit Studio','PhotoForge 3D v0.5 | Repair Studio')
p.write_text(s,encoding='utf-8')
