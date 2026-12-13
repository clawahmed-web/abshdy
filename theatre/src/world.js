import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const V=(...a)=>new T.Vector3(...a),tau=2*Math.PI
export function theatre(view,change){
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 const dom=renderer.domElement;view.prepend(dom)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,100),controls=new OrbitControls(cam,dom)
 scene.background=new T.Color(0x0b1322)
 controls.target.set(0,1.45,0);controls.enablePan=false;controls.enableDamping=true
 controls.minPolarAngle=.32;controls.maxPolarAngle=1.54;controls.minAzimuthAngle=-1.22;controls.maxAzimuthAngle=1.22
 const amber=0xffbb57,ice=0x5bfde0,pale=0xe4e8de,red=0xdb4650,blue=0x264864,ink=0x111f30,gold=0xb98544,copper=0xb95d32
 let mode=0,root=scene,angle=0,rig,update=()=>{},tick=()=>{},picked=[]
 const caches=new Map()
 function paint(color){
  if(color.isMaterial)return color
  if(!caches.has(color))caches.set(color,new T.MeshStandardMaterial({color,roughness:.4,metalness:[copper,gold].includes(color)?.62:.18}))
  return caches.get(color)
 }
 const lit=color=>new T.MeshBasicMaterial({color})
 function add(geometry,color,x=0,y=0,z=0){
  const item=new T.Mesh(geometry,paint(color));item.position.set(x,y,z);root.add(item);return item
 }
 const box=(x,y,z,w,h,d,col,r=.06)=>add(new RoundedBoxGeometry(w,h,d,2,r),col,x,y,z)
 const ball=(x,y,z,r,c)=>add(new T.SphereGeometry(r,24,16),c,x,y,z)
 const cyl=(x,y,z,r,h,c)=>add(new T.CylinderGeometry(r,r,h,48),c,x,y,z)
 const ring=(x,y,z,r,d,c)=>add(new T.TorusGeometry(r,d,8,80),c,x,y,z)
 const cable=(p,c,r=.044)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),64,r,8,false),c)
 function label(text,x,y,z,size=1.8){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;const g=cv.getContext('2d')
  g.font='bold 64px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fbe2af';g.fillText(text,256,50,504)
  let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));o.position.set(x,y,z);o.scale.set(size,size*96/512,1);root.add(o);return o
 }
 function shadow(x,z,w,h){
  const o=add(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({color:0x060910,transparent:true,opacity:.48}),x,.013,z);o.scale.set(w,h,1);o.rotation.x=-tau/4
 }
 const sky=new T.HemisphereLight(0xd7eeff,0x7b5343,1.55);scene.add(sky)
 const spot=new T.DirectionalLight(0xffe3b9,2.65);spot.position.set(-3,6,4);scene.add(spot)
 const rim=new T.DirectionalLight(0x57baf7,2.3);rim.position.set(3,3,-4);scene.add(rim)
 box(0,-.36,0,13,.64,7.9,ink,.22)
 for(let i=-6;i<=6;i++)box(i,-.055,0,.987,.11,7.5,i%2?0x51312b:0x633d31,.02)
 box(0,-.25,3.93,12.78,.048,.04,gold)
 box(0,2.8,-4,17,9,.12,0x132738)
 for(let j=0;j<3;j++)ring(0,1.9,-3.85,2.9+j*.26,.022,j==1?gold:blue)
 for(let i=-4;i<=4;i++)box(i,2.9,-3.9,.009,7,.03,blue)
 for(let side of [-1,1]){
  for(let i=0;i<13;i++){
   const f=cyl(side*(4.25+i*.31),3,-3.35+.18*Math.cos(2*i),.25,8,i%2?0x651127:0x951939)
   f.rotation.z=-side*.09
  }
  cyl(side*4.66,1.88,-3.01,.75,.15,gold)
  for(let j=-3;j<=3;j++)ball(side*5.73,.06,j,.065,lit(amber))
 }
 for(let j=0;j<17;j++)ball(j*.61-4.88,5.2,-3.4,.084,lit(amber))
 function position(which=angle){
  angle=which
  const w=view.clientWidth,h=view.clientHeight
  cam.aspect=w/h;cam.fov=2*Math.atan(Math.max(.295,.46/cam.aspect))*360/tau
  renderer.setSize(w,h,false);cam.updateProjectionMatrix()
  cam.position.copy([V(.1,4.15,11),V(5.55,5,9.1),V(.1,10.9,4)][which])
  controls.minDistance=5.3;controls.maxDistance=17;controls.update()
 }
 new ResizeObserver(()=>position()).observe(view);position()
 function prepare(n){
  if(rig){
   scene.remove(rig);rig.traverse(o=>{o.geometry?.dispose();if(o.material&&![...caches.values()].includes(o.material)){o.material.map?.dispose();o.material.dispose()}})
  }
  mode=n;root=rig=new T.Group();scene.add(root);picked=[];tick=()=>{};update=()=>{}
  const teal=lit(ice),yellow=lit(amber)
  function feet(x,z,w=2,d=1.5){
   shadow(x,z,w*.59,d*.65);box(x,.16,z,w,.29,d,blue);box(x,.31,z,w-.12,.045,d-.12,gold)
  }
  function coil(x,y,z,len,rad,turns){
   const pts=Array.from({length:turns*22+1},(_,i)=>V(x+len*(i/(turns*22)-.5),y+rad*Math.sin(i*tau/22),z+rad*Math.cos(i*tau/22)))
   return add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),turns*24,.045,8,false),copper)
  }
  function meter(x,z,title){
   feet(x,z,2.1,1.4);box(x,1.2,z,2,1.75,.68,ink);box(x,1.29,z+.35,1.8,1.32,.04,0xffdda3)
   for(let i=-6;i<=6;i++){let a=i*.17;let r=box(x+.84*Math.sin(a),.91+.84*Math.cos(a),z+.4,.028,.13,.02,ink);r.rotation.z=-a}
   const needle=box(x,.91,z+.44,.042,.82,.028,red);needle.geometry.translate(0,.41,0)
   ball(x,.91,z+.47,.079,ink);label(title,x,2.39,z,1.85);return needle
  }
  function wave(x,y,z,w,h){
   box(x,y,z,w+.45,h+.4,.25,blue);box(x,y,z+.14,w+.14,h+.13,.04,ink)
   for(let i=-3;i<=3;i++)box(x,y+i*h/6,z+.175,w,.012,.009,blue)
   for(let i=-5;i<=5;i++)box(x+i*w/10,y,z+.175,.01,h,.009,blue)
   const g=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(241*3),3)
   g.setAttribute('position',points);const line=new T.Line(g,new T.LineBasicMaterial({color:ice}));line.frustumCulled=false;root.add(line)
   return (freq,amp,t)=>{for(let i=0;i<=240;i++)points.setXYZ(i,x+w*(i/240-.5),y+amp*.47*h*Math.sin(i/240*tau*freq-t),z+.2);points.needsUpdate=true}
  }
  if(n===0){
   feet(-2.6,0,1.9,1.55);box(-2.6,1.15,0,1.66,1.62,1.3,ink)
   for(const s of [-1,1]){cyl(-2.6+.48*s,2,0,.16,.3,s<0?blue:red);label(s<0?'−':'+',-2.6+.48*s,1.63,.71,1.9)}
   label('DC',-2.6,1.04,.71,2)
   feet(2.35,0,2,1.8);cyl(2.35,.63,0,.41,.57,ink)
   for(let j=0;j<4;j++)cyl(2.35,.52+j*.14,0,.45,.055,gold)
   const glow=new T.MeshStandardMaterial({emissive:0xffa231,color:0xffde9b,roughness:.21})
   const bulb=ball(2.35,1.71,0,.81,glow);bulb.scale.y=1.14
   const light=new T.PointLight(0xff9c38,3,5);light.position.set(2.35,1.42,.7);root.add(light)
   const paths=[[[-2.12,2.15,0],[-1.66,2,0],[-1.04,.24,.14],[.37,.14,.28],[1.12,.35,.22],[2.13,.82,.1]],[[2.5,.45,0],[3.5,.2,1.28],[1.5,.17,2],[-2.9,.19,2],[-3.83,.66,.6],[-3.08,2.15,0]]]
   const wires=paths.map((p,i)=>cable(p,i?ink:red,.07).geometry.parameters.path)
   const dots=Array.from({length:18},()=>ball(0,0,0,.095,teal));let speed=1
   update=(a,b)=>{const p=a*a/b;glow.emissiveIntensity=.03+1.45*p/(p+18);light.intensity=19*p/(p+18);speed=Math.sqrt(a/b)*.25}
   tick=t=>dots.forEach((dot,i)=>dot.position.copy(wires[i%2].getPointAt((Math.floor(i/2)/9+t*speed)%1)))
   label('R',2.4,3.06,0)
  }else if(n===1){
   feet(-1.5,0);cyl(-1.5,1.98,0,.14,3.28,copper)
   add(new T.ConeGeometry(.27,.59,20),yellow,-1.5,3.82,0)
   const circles=[.68,1.4,2.13,2.85].map(r=>{ring(-1.5,1.63,0,r,.024,teal).rotation.x=tau/4;return ball(0,0,0,.085,teal)})
   const sensor=cyl(0,1.64,0,.32,.12,gold),pointer=add(new T.ConeGeometry(.15,.82,20),yellow);pointer.rotation.x=-tau/4
   const txt=label('B',0,2.32,0);let speed
   update=(a,b)=>{pointer.position.set(-1.5+b*.145,1.8,-.17);sensor.position.x=txt.position.x=pointer.position.x;speed=.3+a/15}
   tick=t=>circles.forEach((o,i)=>o.position.set(-1.5+(.68+i*.72)*Math.cos(t*speed),1.63,-(.68+i*.72)*Math.sin(t*speed)))
  }else if(n===2){
   feet(.58,0,2.1,2.3);const sol=coil(.58,1.44,0,1.9,.93,14)
   const m=meter(3.22,0,'EMF');cable([[1.5,.6,0],[2,.13,1.4],[3,.38,.5]],red)
   const mg=new T.Group();root.add(mg);root=mg;box(-.52,0,0,1.04,.81,.8,blue);box(.52,0,0,1.04,.81,.8,red)
   label('N',.52,0,.41);label('S',-.52,0,.41);root=rig
   let speed,peak
   update=(a,b)=>{sol.scale.y=sol.scale.z=1;sol.scale.x=.6+a*.004;speed=55/b;peak=Math.atan(2*a/b*.5)*.72}
   tick=t=>{const p=t*speed%2;mg.position.set(-3.43+1.7*(1-Math.abs(1-p)),1.4,0);m.rotation.z=peak*(p<1?1:-1)}
  }else if(n===3){
   feet(-2.6,0,2.6,2);coil(-2.6,1.2,0,2.1,.67,12)
   for(let j=0;j<2;j++)box(-2.78+j*.36,1.2,1.2,.1,1.55,.65,gold)
   cable([[-1.57,1.2,.65],[-.86,.6,.8],[-.3,.23,.7],[.48,.63,.1]],red)
   feet(1.69,0,4.66,1.57);const plot=wave(1.69,1.73,0,4.15,2.31);label('I (t)',1.69,3.44,0,2.1)
   let f,h
   update=(a,b,val)=>{f=a/25;h=val[0]/2}
   tick=t=>plot(f,h,t*f*2)
  }else if(n===4||n===6){
   const color=lit(0xff4433),detector=lit(0x111111)
   feet(-3.09,0,1.76,2.1);feet(2.82,0,1.65,2.15)
   const rays=[]
   for(let j=0;j<(n===4?1:2);j++){
    const y=n===4?1.6:1.6+(j?-.69:.69)
    cyl(-3.09,y,0,.37,1.52,blue).rotation.z=tau/4;cyl(-2.32,y,0,.27,.11,gold).rotation.z=tau/4
    rays.push(cable([[-2.27,y,0],[.3,(y+1.6)/2,0],[2.55,1.6,0]],color,.044))
   }
   cyl(-3.09,.98,0,.13,1.56,gold);cyl(2.82,.9,0,.13,1.48,gold)
   box(2.8,1.6,0,.3,2.3,2.02,blue);box(2.6,1.6,0,.1,2,1.8,gold)
   const dot=ball(2.47,1.6,0,.24,detector)
   const particles=Array.from({length:13},()=>ball(0,0,0,.085,teal))
   label(n===4?'METAL':'SCREEN',2.7,3.2,0,2.45)
   let speed
   update=(a,b,val)=>{
    color.color.setHSL(n===4?.77*(750-a)/370:0,1,.58)
    const active=val[0]!==null
    speed=.35+Math.sqrt(val[0]||0)
    particles.forEach(o=>o.visible=n===4&&active)
    detector.color.copy(color.color).multiplyScalar(n===4?1:val[0]/6)
    dot.scale.setScalar(n===4?1:.7+val[0]/18)
    if(n===6)rays.forEach(o=>o.scale.z=.7+b/9)
   }
   tick=t=>particles.forEach((o,i)=>{const u=(t*speed*.43+i/particles.length)%1;o.position.set(2.44-2*u,1.6+Math.sin(i*5)*1.2*u,2*u)})
  }else if(n===5){
   const orbits=Array.from({length:8},(_,i)=>ring(-.91,1.91,0,.38+(i+1)*.174,.022,lit(blue)))
   ball(-.91,1.91,0,.23,yellow);const electron=ball(0,0,0,.108,teal),photon=ball(0,0,0,.13,lit(red))
   label('H',-.91,1.91,.32,1.8)
   let inner,outer
   update=(a,b,val)=>{
    inner=.38+a*.174;outer=inner+b*.174
    orbits.forEach((o,j)=>o.material.color.set(j+1===a?ice:j+1===a+b?amber:blue))
    const w=val[0];photon.material.color.setHSL(w>750||w<380?0:.77*(750-w)/370,w>750||w<380?0:1,.6)
   }
   tick=t=>{const u=t%3,r=u<1?outer:inner;electron.position.set(-.91+r*Math.cos(t-1),1.91+r*Math.sin(t-1),0);photon.visible=u>=1;photon.position.set(-.91+inner+2.6*(u-1),1.91,0)}
  }else{
   feet(0,0,8,3);box(0,.41,0,7.85,.17,2.85,0x104735)
   const switches=[],lights=[]
   for(let i=0;i<2;i++){
    const x=i?1.95:-1.95
    box(x,.64,.58,1.14,.25,1,ink);const lever=box(x,.86,.58,.86,.31,.83,red)
    switches.push(lever);picked.push(lever)
    label(i?'B':'A',x,.65,1.41,2.4)
    box(x,1.46,-.67,1.45,1.9,.36,ink)
    cyl(x,1.66,-.43,.5,.12,gold).rotation.x=tau/4
    lights.push(ball(x,1.66,-.35,.38,lit(ink)))
    label(i?'S • XOR':'C • AND',x,2.85,-.6,2.36)
    for(let j=0;j<2;j++)cable([[x,.67,.5],[x*.42,.59,.17+j*.18],[j?2:-2,.68,-.68]],gold,.04)
   }
   update=(a,b)=>{switches.forEach((o,j)=>{o.rotation.x=(j?b:a)?.38:-.38;o.material=paint((j?b:a)?0x12b58b:red)});lights.forEach((o,j)=>o.material.color.set((j?(a^b):(a&b))?ice:0x1d313c))}
  }
  position(0)
 }
 let origin
 dom.addEventListener('pointerdown',e=>origin=[e.clientX,e.clientY])
 dom.addEventListener('pointerup',e=>{
  if(mode!==7||!origin||Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>6)return
  const b=dom.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
  const hit=ray.intersectObjects(picked)[0];if(hit)change(picked.indexOf(hit.object))
 })
 let last=0,clock=0,running=!matchMedia('(prefers-reduced-motion: reduce)').matches
 renderer.setAnimationLoop(now=>{
  if(now-last<32)return
  if(running)clock+=Math.min(.08,(now-last)/1000)
  last=now;controls.update();tick(clock);renderer.render(scene,cam)
 })
 return {prepare,adjust:(a,b,v)=>update(a,b,v),angle:()=>position((angle+1)%3),
  light(){spot.intensity=spot.intensity>1?.54:2.65;sky.intensity=spot.intensity>1?1.55:.54},
  get running(){return running},toggle(){running=!running}}
}
