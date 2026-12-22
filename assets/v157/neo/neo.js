/* ORION 03B · Neo Alba: capas visuales, cabina, sonido y HUD de la edición «Ciudad modular» de Iván.
   Solo presentación: ruta, golpes y reglas están en canyon3d.js. La nave es la ORION de la 06B y la 08 (V158._core.hullModel). */
;
/* ORION 03B — Vector cockpit. Original runtime geometry, no external assets or bloom.
 * Group is authored in camera-local units (camera looks down -Z). Three.js r149. */
(() => {
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,k)=>a+(b-a)*k;
 const smooth=(dt,t)=>1-Math.exp(-dt/t);
 const number=(x,f=0)=>Number.isFinite(x)?x:f;

 function build(T){
   const group=new T.Group();
   group.name='VECTOR cockpit · first-person rig';
   const shell=new T.Group(), canopy=new T.Group(), arms=new T.Group();
   group.add(shell,canopy,arms);
   const v=(x,y,z)=>new T.Vector3(x,y,z);
   // Private cockpit lighting. World light levels differ drastically across the rail,
   // so use camera-space broad light and only feed passing light/flash in as cues.
   const mat=(color,roughness=.69,metalness=.15,accent=0x101821,accentMix=.20)=>{
     const m=new T.MeshBasicMaterial({color,toneMapped:false});
     if(T.ColorManagement?.legacyMode!==false)m.color.convertSRGBToLinear();
     const tint=new T.Color(accent);if(T.ColorManagement?.legacyMode!==false)tint.convertSRGBToLinear();
     m.userData.ink={value:tint};m.userData.wash={value:accentMix*.30};
     m.userData.sheen={value:metalness*(1-roughness)};
     m.onBeforeCompile=shader=>{
       shader.uniforms.cockpitInk=m.userData.ink;shader.uniforms.cockpitWash=m.userData.wash;shader.uniforms.cockpitSheen=m.userData.sheen;
       shader.vertexShader='varying vec3 cockpitNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncockpitNormal=normalize(normalMatrix * normal);');
       shader.fragmentShader='varying vec3 cockpitNormal; uniform vec3 cockpitInk; uniform float cockpitWash; uniform float cockpitSheen;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 cn=normalize(cockpitNormal);
          float panelLight=clamp(dot(cn,normalize(vec3(-0.3,0.78,0.62))),0.0,1.0);
          float fillLight=clamp(dot(cn,normalize(vec3(0.7,-0.25,0.65))),0.0,1.0);
          float grazing=pow(1.0-clamp(abs(cn.z),0.0,1.0),2.0);
          diffuseColor.rgb=diffuseColor.rgb*(0.39+0.60*panelLight+0.13*fillLight)+
            cockpitInk*(cockpitWash * (0.25+0.58*panelLight))+
            vec3(0.043,0.061,0.066)*grazing*cockpitSheen;
          `);
     };
     m.customProgramCacheKey=()=> 'orion-03b-cockpit-lighting-r1';
     return m;
   };
   const M={
     outer:mat(0x243849,.58,.40,0x263c51,.26), panel:mat(0x152634,.69,.19,0x1d3448,.30),
     bevel:mat(0x5a7180,.51,.51,0x294258,.34), soot:mat(0x22262a,.84,.12,0x263947,.19),
     inset:mat(0x090f17,.93,.12,0x101b23,.36), aluminum:mat(0x8c9da0,.56,.52,0x3e4d54,.28),
     ivory:mat(0xbab9a4,.69,.14,0x49453b,.28), orange:mat(0xb26034,.62,.35,0x713115,.34),
     maroon:mat(0x6f2825,.72,.24,0x67271b,.44),
     cloth:mat(0x273945,.88,.04,0x2b4052,.30), clothLight:mat(0x47535a,.82,.08,0x3b4147,.37),
     leather:mat(0x4b514a,.83,.03,0x53503d,.34), cuff:mat(0x23383d,.67,.22,0x314757,.30),
     knuckle:mat(0x768079,.77,.13,0x47604d,.38),
     orangeLED: new T.MeshBasicMaterial({color:0xbe7439}),
     tealLED: new T.MeshBasicMaterial({color:0x5f9fa4}),
     dimLED: new T.MeshBasicMaterial({color:0x29414a})
   };
   const reflective=[M.outer,M.panel,M.bevel,M.aluminum,M.ivory,M.orange,M.maroon,M.cloth,M.clothLight,M.leather,M.cuff,M.knuckle];
   const lit=reflective.map(m=>[m,m.userData.ink.value.clone(),m.userData.wash.value]);
   const glint=new T.Color(), steel=new T.Color(0x556d82), hot=new T.Color(0xd76130);
   if(T.ColorManagement?.legacyMode!==false){steel.convertSRGBToLinear();hot.convertSRGBToLinear();}
   const cube=new T.BoxGeometry(1,1,1), ball=new T.SphereGeometry(1,12,8), barrel=new T.CylinderGeometry(1,1,1,12),
     cone=new T.CylinderGeometry(.76,1,1,10), axis=v(0,1,0), workA=v(0,0,0);
   const screw=new T.CylinderGeometry(1,1,1,6);
   const at=(mesh,x,y,z)=>{mesh.position.set(x,y,z);return mesh;};
   function mesh(parent,g,m,x=0,y=0,z=0){
     const n=at(new T.Mesh(g,m),x,y,z);
     n.castShadow=false; n.receiveShadow=false; parent.add(n); return n;
   }
   function box(parent,m,x,y,z,w,h,d){
     const n=mesh(parent,cube,m,x,y,z);n.scale.set(w,h,d);return n;
   }
   function blob(parent,m,x,y,z,w,h,d,tilt=0){
     const n=mesh(parent,ball,m,x,y,z);n.scale.set(w,h,d);n.rotation.z=tilt;return n;
   }
   function plate(parent,points,material,d=.017,bevel=.012,z=0) {
     const shape=new T.Shape();
     points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
     return mesh(parent,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:2}),material,0,0,z);
   }
   function chamfer(w,h,k){
     const x=w/2,y=h/2,n=Math.min(x,y,k);
     return [[-x+n,-y],[x-n,-y],[x,-y+n],[x,y-n],[x-n,y],[-x+n,y],[-x,y-n],[-x,-y+n]];
   }
   function rivet(p,x,y,z,r=.010){
     const s=mesh(p,screw,M.aluminum,x,y,z);s.rotation.x=Math.PI/2;s.scale.set(r,.007,r);
     box(p,M.soot,x,y,z+.004,r*1.35,r*.24,.001).rotation.z=.28;
   }
   function lineRod(obj,a,b,w,d=w){
     workA.subVectors(b,a); const len=workA.length();
     obj.position.copy(a).lerp(b,.5);
     obj.quaternion.setFromUnitVectors(axis,workA.multiplyScalar(1/Math.max(.0001,len)));
     obj.scale.set(w,len,d);
   }
   function rod(p,m,a,b,w,d=w,geometry=barrel){
     const n=mesh(p,geometry,m);lineRod(n,a,b,w,d);return n;
   }
   // Bake static pieces per material. The animated wrist/control tree stays separate.
   function batchStatic(root,exclude=null){
     root.updateWorldMatrix(true,true);
     const inv=new T.Matrix4().copy(root.matrixWorld).invert(), matrix=new T.Matrix4(),
       normal=new T.Matrix3(), a=v(0,0,0),b=v(0,0,0),bins=new Map();
     (function dive(parent){for(const node of parent.children){
       if(node===exclude)continue;
       if(node.isMesh&&!Array.isArray(node.material)&&node.geometry.attributes.normal){
         let n=bins.get(node.material);if(!n)bins.set(node.material,n=[]); n.push(node);
       }
       if(node.children.length)dive(node);
     }})(root);
     for(const [material,nodes] of bins){
       if(nodes.length<2)continue;
       let size=0;
       for(const n of nodes)size+=n.geometry.index?.count||n.geometry.attributes.position.count;
       const pos=new Float32Array(size*3),norm=new Float32Array(size*3),uv=new Float32Array(size*2);
       let i=0;
       for(const n of nodes){
         matrix.multiplyMatrices(inv,n.matrixWorld);normal.getNormalMatrix(matrix);
         const {position:p,normal:q,uv:u}=n.geometry.attributes, ix=n.geometry.index,count=ix?.count||p.count,flip=matrix.determinant()<0;
         for(let j=0;j<count;j++){
           const idx=flip&&j%3?j+(j%3===1?1:-1):j,k=ix?ix.getX(idx):idx;
           a.fromBufferAttribute(p,k).applyMatrix4(matrix).toArray(pos,i*3);
           b.fromBufferAttribute(q,k).applyNormalMatrix(normal).toArray(norm,i*3);
           if(u){uv[i*2]=u.getX(k);uv[i*2+1]=u.getY(k);}
           i++;
         }
         n.removeFromParent();
       }
       const g=new T.BufferGeometry();
       g.setAttribute('position',new T.BufferAttribute(pos,3));
       g.setAttribute('normal',new T.BufferAttribute(norm,3));
       g.setAttribute('uv',new T.BufferAttribute(uv,2));
       g.computeBoundingSphere();mesh(root,g,material);
     }
   }
   function strut(p,points,w,d,m) {
     for(let i=1;i<points.length;i++){
       const a=points[i-1],b=points[i];
       rod(p,m,a,b,w,d,cube);
       if(i<points.length-1)blob(p,m,b.x,b.y,b.z,w*.51,w*.51,d*.56);
     }
   }

   // Upper dash geometry: the swept sill starts below the middle of the view.
   const dash=new T.Group();dash.position.z=-1.235;shell.add(dash);
   plate(dash,[[-1.58,-.91],[1.58,-.91],[1.47,-.60],[1.18,-.49],[.99,-.507],[.74,-.463],[.58,-.455],[.51,-.423],[.26,-.405],[.19,-.425],[-.20,-.425],[-.32,-.404],[-.53,-.42],[-.62,-.457],[-.87,-.47],[-1.08,-.502],[-1.22,-.477],[-1.46,-.60]],M.outer,.056,.021,0);
   plate(dash,[[-1.48,-.79],[1.49,-.79],[1.39,-.61],[1.16,-.55],[.95,-.565],[.70,-.515],[.50,-.47],[.31,-.456],[-.26,-.455],[-.52,-.474],[-.7,-.52],[-.95,-.558],[-1.18,-.54],[-1.38,-.617]],M.panel,.038,.007,.052);
   strut(dash,[v(-1.35,-.606,.102),v(-1.12,-.522,.078),v(-.91,-.529,.072),v(-.65,-.475,.081),v(-.49,-.442,.081),v(-.30,-.428,.083)],.012,.013,M.bevel);
   strut(dash,[v(.30,-.429,.084),v(.49,-.447,.079),v(.65,-.480,.081),v(.91,-.532,.076),v(1.13,-.525,.076),v(1.35,-.609,.101)],.012,.013,M.bevel);
   strut(dash,[v(-.18,-.443,.083),v(-.08,-.442,.082),v(.08,-.442,.082),v(.18,-.443,.083)],.010,.012,M.aluminum);
   // Relief ribs and boarding lugs behind the instrument line.
   for(const g of [-1,1]){
     for(let i=0;i<5;i++){
       const x=g*(.81+i*.054),y=-.51-i*.010;
       box(dash,M.inset,x,y,.095,.031,.009,.019).rotation.z=g*-.17;
       box(dash,M.bevel,x,y+.009,.096,.027,.003,.018).rotation.z=g*-.17;
     }
     for(const [x,y] of [[.512,-.476],[.715,-.531],[.962,-.568],[1.19,-.571],[.828,-.688]])rivet(dash,g*x,y,.104);
     const wing=plate(dash,[[g*.91,-.755],[g*1.52,-.805],[g*1.38,-.616],[g*1.178,-.57],[g*1.01,-.592]],M.soot,.045,.009,.102);
     wing.name='Composite side fairing';
     for(let i=0;i<6;i++)box(dash,M.outer,g*(.988+i*.048),-.637-i*.008,.171,.031,.014,.021).rotation.z=g*-.13;
     for(let i=0;i<3;i++)box(dash,i===0?M.orange:M.bevel,g*(.998+i*.060),-.676-i*.007,.174,.039,.017,.022);
     const grab=rod(dash,M.soot,v(g*1.03,-.709,.18),v(g*1.21,-.738,.18),.022,.028);
     grab.name='Side rail';
   }
   // Wear at physical edges, not on the windshield or HUD.
   let rng=272319; const r=()=>((rng=(Math.imul(rng,1664525)+1013904223)|0)>>>0)/4294967296;
   const flecks=[];
   for(let i=0;i<42;i++){
     const side=r()<.5?-1:1, x=side*(.29+r()*.71), y=-.527-r()*.132,z=.104, len=.006+r()*.020;
     flecks.push(x,y,z,x+side*len,y+(r()-.5)*.009,z+.0008);
   }
   const wearGeometry=new T.BufferGeometry();wearGeometry.setAttribute('position',new T.Float32BufferAttribute(flecks,3));
   dash.add(new T.LineSegments(wearGeometry,new T.LineBasicMaterial({color:0x92a2a3,opacity:.25,transparent:true})));

   // Physical monitors with signal rim; the outside world remains unobstructed.
   function monitor(name,x,y,z,w,h,ang){
     const node=new T.Group(); node.position.set(x,y,z);node.rotation.set(-.085,ang,ang*.14);dash.add(node);
     plate(node,chamfer(w+.032,h+.032,.031),M.soot,.019,.009);
     plate(node,chamfer(w+.008,h+.008,.022),M.bevel,.007,.005,.024);
     plate(node,chamfer(w-.009,h-.009,.021),M.inset,.009,.006,.035);
     const c=document.createElement('canvas');c.width=512;c.height=256;
     const ctx=c.getContext('2d',{alpha:false});
     const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;tx.minFilter=T.LinearMipmapLinearFilter;
     const display=new T.MeshBasicMaterial({map:tx,color:0xdfede8,toneMapped:false});
     const n=mesh(node,new T.PlaneGeometry(w-.045,h-.04),display,0,0,.052);
     n.name=name;
     for(let i=0;i<4;i++)box(node,i<2?M.dimLED:M.tealLED,(i-1.5)*.026,-h*.5+.002,.058,.018,.004,.002);
     rivet(node,-w/2+.011,h/2-.010,.040,.0055);rivet(node,w/2-.011,h/2-.010,.040,.0055);
     return {ctx,tx,display};
   }
   const engine=monitor('NAV / CL',-.54,-.577,.074,.30,.191,.11);
   const attitude=monitor('ORION / ATT',-.03,-.559,.083,.32,.196,0);
   const hull=monitor('VCTR / SYS',.50,-.570,.075,.32,.188,-.10);
   // Indicators and isolated lens-shaped red caution light.
   const annunciator=box(dash,M.orangeLED,.264,-.463,.104,.095,.011,.013);
   box(dash,M.inset,-.295,-.461,.100,.113,.023,.021);
   for(let i=0;i<4;i++)box(dash,i<3?M.dimLED:M.tealLED,-.331+i*.024,-.461,.115,.014,.006,.005);
   // One restrained deep vignette from actual peripheral cabin framing, not a screen overlay.
   const pillars=[];
   for(const s of [-1,1]){
     const p=new T.Group();canopy.add(p);pillars.push(p);
     strut(p,[v(s*1.17,-.60,-1.23),v(s*1.13,-.36,-1.13),v(s*1.075,.23,-1.08),v(s*.965,.53,-1.08),v(s*.803,.665,-1.13),v(s*.49,.723,-1.24)],.072,.078,M.outer);
     strut(p,[v(s*1.133,-.59,-1.18),v(s*1.085,-.35,-1.098),v(s*1.035,.25,-1.050),v(s*.929,.525,-1.048),v(s*.765,.643,-1.097),v(s*.491,.692,-1.205)],.010,.018,M.bevel);
     strut(p,[v(s*1.112,-.43,-1.111),v(s*1.077,-.12,-1.067),v(s*1.058,.09,-1.052)],.009,.013,M.inset);
     box(p,M.orange,s*1.064,.115,-1.018,.012,.073,.012).rotation.z=s*.103;
     box(p,M.dimLED,s*1.079,-.126,-1.023,.008,.036,.008).rotation.z=s*.103;
     batchStatic(p);
   }
   // Join the two pillars above the optical field; the slight arch keeps the nav readable.
   const crossbar=new T.Group();canopy.add(crossbar);
   strut(crossbar,[v(-.498,.723,-1.240),v(-.335,.748,-1.254),v(.335,.748,-1.254),v(.498,.723,-1.240)],.045,.063,M.outer);
   strut(crossbar,[v(-.499,.695,-1.211),v(-.333,.721,-1.226),v(.333,.721,-1.226),v(.499,.695,-1.211)],.006,.013,M.bevel);
   batchStatic(crossbar);
   batchStatic(dash);

   // Pilot rig. Palm and each finger phalanx are modeled, the wrist rides the control.
   function flexHand(parent,side){
     const g=new T.Group();parent.add(g);g.scale.x=side;g.name=side===1?'Iván · glove R':'Iván · glove L';
     const base=blob(g,M.leather,0,-.013,.028,.049,.051,.041,-.09);
     base.name='Palm';
     blob(g,M.clothLight,.003,-.029,.056,.043,.035,.017,-.08);
     const top=blob(g,M.knuckle,-.003,.009,.064,.043,.019,.012,.055);
     top.name='Glove backplate';
     const fingers=[],ankles=[];
     for(let i=0;i<4;i++){
       const x=-.029+i*.0185,y=.017-i*.0036,sz=1-.065*Math.abs(i-1);
       const joint=new T.Group();joint.position.set(x,y,.059);g.add(joint);
       joint.rotation.z=.055*(i-1.3);
       const proximal=blob(joint,M.leather,0,.015*sz,-.005,.0096*sz,.020*sz,.014);
       const patch=box(joint,M.knuckle,0,.011*sz,.007,.012*sz,.011*sz,.004);
       patch.rotation.x=-.3;
       const distal=new T.Group();distal.position.set(0,.026*sz,-.012);joint.add(distal);
       distal.rotation.x=-.61;
       blob(distal,M.leather,0,.009*sz,-.012,.0085*sz,.013*sz,.013);
       blob(distal,M.cuff,0,.011*sz,-.019,.008*sz,.011*sz,.010);
       fingers.push(joint);ankles.push(distal);
     }
     const thumb=new T.Group();thumb.position.set(-.043,0,.03);g.add(thumb);thumb.rotation.z=-.42;
     blob(thumb,M.leather,-.008,.02,-.007,.014,.029,.017,-.03);
     blob(thumb,M.knuckle,-.006,.04,-.019,.014,.014,.014);
     box(g,M.orange,.026,-.036,.068,.017,.006,.003).rotation.z=.12;
     return {group:g,fingers,ankles,thumb};
   }
   function arm(parent,anchor,wrist,right){
     const g=new T.Group();parent.add(g);g.name=right?'Forearm / sleeve R':'Forearm / sleeve L';
     const sleeve=mesh(g,cone,M.cloth),pad=mesh(g,cone,M.clothLight),collar=mesh(g,barrel,M.cuff),
       seam=mesh(g,barrel,M.soot),brace=mesh(g,cone,M.cloth);
     return {g,anchor,wrist,sleeve,pad,collar,seam,brace, elbow:v(0,0,0),d0:v(0,0,0),d1:v(0,0,0),d2:v(0,0,0),local:v(0,0,0),right};
   }
   function control(parent,x,y,z,right){
     const grip=new T.Group();parent.add(grip);grip.position.set(x,y,z);
     const foot=new T.Group();parent.add(foot);foot.position.copy(grip.position);
     const platform=mesh(foot,barrel,M.bevel,0,0,0);platform.scale.set(.075,.019,.067);
     for(let i=0;i<3;i++){
       const cuff=mesh(foot,barrel,i===1?M.outer:M.inset,0,.013+i*.016,0);
       cuff.scale.set(.065-i*.010,.012,.056-i*.008);
     }
     const tiller=new T.Group();grip.add(tiller);
     const shaft=mesh(tiller,barrel,M.aluminum,0,.084,0);shaft.scale.set(.023,.132,.022);
     const handle=new T.Group();handle.position.set(0,.153,-.004);tiller.add(handle);
     if(right){
       const knob=mesh(handle,cone,M.soot,0,.018,0);knob.scale.set(.030,.094,.027);
       blob(handle,M.cuff,0,.063,-.004,.036,.025,.030);
       box(handle,M.maroon,-.014,.077,.001,.019,.010,.018);
       box(handle,M.orangeLED,-.015,.082,.001,.009,.002,.013);
     }else{
       const bar=mesh(handle,barrel,M.soot,0,.016,.005);bar.rotation.z=Math.PI/2;bar.scale.set(.029,.17,.025);
       box(handle,M.dimLED,-.041,.039,.005,.046,.006,.016);
       box(handle,M.bevel,.060,.019,.023,.021,.029,.018);
     }
     batchStatic(foot);
     batchStatic(handle);
     const h=flexHand(handle,right?1:-1);
     h.group.position.set(right?.012:.002,right?.019:.016,.026);
     h.group.rotation.set(right?-.08:-.225,right?-.25:.16,right?.125:-.32);
     h.group.scale.multiplyScalar(right?1:.96);
     return {grip,tiller,handle,hand:h};
   }
   const stick=control(shell,.36,-.572,-.934,true);
   const throttle=control(shell,-.38,-.589,-.939,false);
   const right=arm(arms,v(.417,-.746,-.171),stick.hand.group,true);
   const left=arm(arms,v(-.422,-.738,-.165),throttle.hand.group,false);

   const inverse=new T.Matrix4();
   const cache={group,shell,canopy,arms,engine,attitude,hull,annunciator,pillars,
      lit,steel,hot,glint,stick,throttle,left,right,aspect:0,ix:0,iy:0,speed:.19,time:0,heat:0,lastFrame:-1,
      lastHp:-1,lastDanger:-1,inverse,updateArm(obj){
       obj.local.set(.017*(obj.right?1:-1),-.052,.029).applyMatrix4(obj.wrist.matrixWorld).applyMatrix4(inverse);
       obj.elbow.copy(obj.anchor).lerp(obj.local,.48);
       obj.elbow.x+=(obj.right?1:-1)*.067;
       obj.elbow.y-=.036;
       obj.elbow.z+=.017;
       lineRod(obj.brace,obj.anchor,obj.elbow,.069,.061);
       lineRod(obj.sleeve,obj.elbow,obj.local,.058,.049);
       obj.d0.copy(obj.elbow).lerp(obj.local,.18);obj.d1.copy(obj.elbow).lerp(obj.local,.66);
       obj.d0.y+=.047;obj.d1.y+=.040;lineRod(obj.pad,obj.d0,obj.d1,.037,.031);
       obj.d0.copy(obj.elbow).lerp(obj.local,.82);obj.d1.copy(obj.elbow).lerp(obj.local,.97);
       lineRod(obj.collar,obj.d0,obj.d1,.046,.047);
       obj.d2.copy(obj.d1).lerp(obj.local,.45);
       lineRod(obj.seam,obj.d1,obj.d2,.042,.044);
      }};
   update(cache,{},.016);
   return cache;
 }

 function drawDisplay(view,mode,c,state) {
   const {ctx:g,tx}=view;
   const W=g.canvas.width,H=g.canvas.height;
   g.fillStyle='#061116';g.fillRect(0,0,W,H);
   const grad=g.createLinearGradient(0,0,W,H);
   grad.addColorStop(0,'#1d302d');grad.addColorStop(.63,'#0c191f');grad.addColorStop(1,'#11191c');
   g.fillStyle=grad;g.fillRect(6,7,W-12,H-14);
   g.strokeStyle='#395257';g.lineWidth=2;g.strokeRect(8,9,W-16,H-18);
   g.fillStyle='#728a86';g.font='600 19px monospace';g.fillText('ORION / 03B · 03B',21,33);
   g.fillStyle='#ad8860';g.textAlign='right';g.fillText(mode==='engine'?'ENERGÍA':mode==='hull'?'SISTEMAS':'ACTITUD',W-23,33);g.textAlign='left';
   g.strokeStyle='#374d51';g.beginPath();g.moveTo(20,44);g.lineTo(W-20,44);g.stroke();
   if(mode==='att'){
     const angle=clamp(number(state.roll),-1,1)*.39;g.save();g.translate(W/2,135);
     g.beginPath();g.arc(0,0,84,0,Math.PI*2);g.clip();
     g.fillStyle='#243338';g.fillRect(-90,-86,180,172);
     g.rotate(-angle);g.fillStyle='#526e70';g.fillRect(-120,-95,240,94);
     const py=clamp(c.iy,-1,1)*25;
     g.fillStyle='#1f2c2d';g.fillRect(-120,0+py,240,120);
     g.lineWidth=3;g.strokeStyle='#cae3d8';g.beginPath();g.moveTo(-92,py);g.lineTo(92,py);g.stroke();
     for(const [y,w] of [[-33,35],[-17,20],[17,20],[33,35]]){g.beginPath();g.moveTo(-w,y+py);g.lineTo(w,y+py);g.stroke();}
     g.restore();g.strokeStyle='#97a8a2';g.lineWidth=2;g.beginPath();g.arc(W/2,135,86,0,Math.PI*2);g.stroke();
     g.strokeStyle='#daa657';g.lineWidth=3;g.beginPath();g.moveTo(192,134);g.lineTo(226,134);g.lineTo(235,143);g.moveTo(320,134);g.lineTo(286,134);g.lineTo(277,143);g.stroke();
     g.fillStyle='#6d9a8f';g.font='600 21px monospace';g.fillText('PITCH',22,171);g.fillStyle='#b9ccbd';g.fillText((Math.round(c.iy*24)>=0?'+':'')+Math.round(c.iy*24)+'°',24,197);
     g.fillStyle='#6d9a8f';g.fillText('BANK',405,171);g.fillStyle='#b9ccbd';g.fillText(Math.round(-angle*90)+'°',407,197);
   }else{
     const isHull=mode==='hull', amount=isHull?clamp(number(state.hp,100),0,100)/100:clamp(c.speed,0,1);
     const caution=isHull?(amount<.35||number(state.hazard)>.38):Boolean(state.boost);
     const color=caution?'#e79256':'#99bfae';
     g.font='600 22px monospace';g.fillStyle=color;
     g.fillText(isHull?'CASCO':'EMPUJE',24,80);
     g.font='700 75px monospace';g.fillText(isHull?String(Math.round(amount*100)).padStart(2,'0'):String(Math.round(180+amount*540)),19,153);
     g.font='600 20px monospace';g.fillText(isHull?'%':'U/S',194,145);
     // Scale band, deliberately separate from the primary optical sight.
     for(let i=0;i<18;i++){
       g.fillStyle=i/18<amount?color:'#35464b';g.fillRect(24+i*24,176,18,16);
     }
     g.font='600 17px monospace';g.fillStyle=caution?'#e79256':'#738a87';
     g.fillText(isHull?(caution?'ALERTA DE PROXIMIDAD':'CHASIS ESTABLE'):(state.boost?'SOBREALIMENTACIÓN':'TRIM / MANDO MANUAL'),24,227);
     g.fillStyle='#536d69';
     for(let j=0;j<3;j++){g.fillRect(368,75+j*18,102-j*13,3);g.fillRect(424,131+j*6,44-j*6,2);}
   }
   tx.needsUpdate=true;
 }
 function update(c,state={},dt=.016){
   dt=clamp(number(dt,.016),0,.10);
   const x=clamp(number(state.inputX),-1,1),y=clamp(number(state.inputY),-1,1);
   c.ix=mix(c.ix,x,smooth(dt,.062));c.iy=mix(c.iy,y,smooth(dt,.062));
   c.speed=mix(c.speed,clamp(number(state.speed,.28),0,1),smooth(dt,.13));
   c.time=number(state.t,c.time+dt);
   const hit=clamp(number(state.hit),0,1), fire=clamp(number(state.fire),0,1), pulse=clamp(number(state.pulse),0,1), hazard=clamp(number(state.hazard),0,1);
   const temporal=state.reduced?.15:1;
   const jitter=(Math.sin(c.time*29)+.4*Math.cos(c.time*46))*hit*.0032*temporal;
   const hum=Math.sin(c.time*3.1)*.0012*temporal;
   c.shell.position.set(jitter,hum+hit*.008*temporal,fire*.008*temporal);
   c.shell.rotation.z=hit*.012*temporal*Math.sin(c.time*42);
   c.canopy.position.x=jitter*.38;
   c.stick.tiller.rotation.z=-c.ix*.34;
   c.stick.tiller.rotation.x=c.iy*.27+fire*.06*temporal;
   c.stick.hand.thumb.rotation.x=-.19-fire*.48;
   for(let i=0;i<c.stick.hand.fingers.length;i++){
      c.stick.hand.fingers[i].rotation.x=-.55-fire*(i===0?.34:.13)-Math.abs(c.ix)*.08;
      c.stick.hand.ankles[i].rotation.x=-.71-Math.abs(c.iy)*.08;
   }
   c.throttle.tiller.rotation.x=mix(.18,-.26,c.speed)-(state.boost?.15:0);
   c.throttle.tiller.rotation.z=.021*temporal*Math.cos(c.time*3.4);
   c.throttle.hand.thumb.rotation.x=-.32;
   for(let i=0;i<c.throttle.hand.fingers.length;i++){
      c.throttle.hand.fingers[i].rotation.x=-.57-(state.boost?.21:.07);
      c.throttle.hand.ankles[i].rotation.x=-.77;
   }
   const aspect=number(c.group.parent?.aspect,1.7778);
   if(Math.abs(aspect-c.aspect)>.003){
     c.aspect=aspect;
     c.canopy.scale.x=clamp(aspect/1.7778,.44,1.61);
   }
   c.annunciator.material.color.set(hazard>.35||hit>.3?0xe18b42:0x543829);
   c.glint.copy(c.steel).lerp(c.hot,Math.max(fire*.85,hit*.9,hazard*.29));
   const b=Math.max(pulse*.63,fire*.24,hit*.28);
   for(const [m,base,level] of c.lit){
     m.userData.ink.value.copy(base).lerp(c.glint,b);
     m.userData.wash.value=level+b*.36;
   }
   c.group.updateWorldMatrix(true,true);
   c.inverse.copy(c.group.matrixWorld).invert();
   c.updateArm(c.right);c.updateArm(c.left);
   const slot=Math.floor(c.time*12),hp=Math.round(number(state.hp,100)),danger=Boolean(state.boost)||hazard>.35;
   if(slot!==c.lastFrame||hp!==c.lastHp||danger!==c.lastDanger){
      drawDisplay(c.engine,'engine',c,state);drawDisplay(c.attitude,'att',c,state);drawDisplay(c.hull,'hull',c,state);
      c.lastFrame=slot;c.lastHp=hp;c.lastDanger=danger;
   }
 }
 window.NEO_COCKPIT=Object.freeze({build,update});
})();
;
/* Neo Alba · partículas de vuelo estrictamente visuales, acotadas y sin bloom. */
(() => {
  'use strict';
  const C={
    core:0xcaf5ff, cyan:0x58cce8, teal:0x288eaa, edge:0xa7dff0,
    enemy:0xf7665a, enemyCore:0xffb3a5, amber:0xf4a35a, white:0xffe6bc,
    smoke1:0x606673, smoke2:0x414951, soot:0x36434b
  };
  const max=112;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0));
  const ok=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
  const exp=(r,dt)=>1-Math.exp(-r*dt);
  function random(f){
    let u=f.seed|0;u^=u<<13;u^=u>>>17;u^=u<<5;f.seed=u;
    return (u>>>0)/4294967296;
  }
  function build(T,scene){
    const group=new T.Group();group.name='03B_FX_TRANSITORIOS';scene.add(group);
    const geo={
      rod:new T.CylinderGeometry(1,1,1,6,1,false),
      spark:new T.CylinderGeometry(.42,1,1,4,1,false),
      smoke:new T.IcosahedronGeometry(1,1),
      core:new T.IcosahedronGeometry(1,1),
      brace:new T.RingGeometry(.87,1,6,1,0,Math.PI*2),
      shock:new T.RingGeometry(.825,1,14,1,0,Math.PI*2),
    };
    const pool=[];
    for(let i=0;i<max;i++){
      const mat=new T.MeshBasicMaterial({color:C.core,transparent:true,opacity:0,depthWrite:false,toneMapped:true,side:T.DoubleSide,forceSinglePass:true});
      const mesh=new T.Mesh(geo.rod,mat);
      mesh.visible=false;mesh.renderOrder=2;
      group.add(mesh);
      pool.push({mesh,mat,vel:new T.Vector3(),life:0,max:0,w:0,len:0,alpha:0,mode:''});
    }
    const light=new T.PointLight(C.amber,0,8.5,2);
    light.castShadow=false;group.add(light);
    const z=new T.Vector3(0,0,1),y=new T.Vector3(0,1,0);
    const f={T,group,geo,pool,light,z,y,at:new T.Vector3(),dir:new T.Vector3(),
      seed:51717491,i:0,t:0,thrust:0,pulse:0,sweeps:0,lastMissile:new Float32Array(6).fill(-2),reduce:false};
    f.trails=buildTrails(T,group);f.trailPeak=0;f.samplePeak=0;
    f.beams=buildBeams(T,group);f.dodging=false;f.dashDir=new T.Vector3(0,0,-1);
    f.beamStart=new T.Vector3();f.beamEnd=new T.Vector3();
    return f;
  }
  function buildBeams(T,scene){
    const rod=new T.CylinderGeometry(1,1,1,10,1,true);
    const circles=new T.RingGeometry(.76,1,20,1);
    function device(kind,order){
      const material=new T.ShaderMaterial({
        uniforms:{kind:{value:kind},meters:{value:1},stamp:{value:0},gain:{value:1}},transparent:true,
        depthWrite:false,depthTest:true,side:T.DoubleSide,
        vertexShader:`
         varying vec2 vUV;varying vec3 vNorm;varying vec3 vView;
         void main(){
          vUV=uv;
          vec4 p=modelViewMatrix*vec4(position,1.);
          vNorm=normalize(normalMatrix*normal);vView=-p.xyz;
          gl_Position=projectionMatrix*p;
         }`,
        fragmentShader:`
         uniform int kind;uniform float meters,stamp,gain;
         varying vec2 vUV;varying vec3 vNorm;varying vec3 vView;
         void main(){
          float interior=abs(dot(normalize(vNorm),normalize(vView)));
          float p=vUV.y*meters;
          float motion=sin(p*.38+stamp*23.)*.5+.5;
          float rim=smoothstep(.03,.89,interior);
          float dashed=1.-smoothstep(.48,.75,fract(p*.23-stamp*1.65));
          float edge=smoothstep(0.,.04,vUV.y)*(1.-smoothstep(.983,1.,vUV.y));
          vec3 c;float a;
          if(kind==0){
           c=mix(vec3(.94,.28,.045),vec3(1.,.75,.28),rim);
           a=dashed*edge*gain*(.24+.56*rim);
          }else if(kind==1){
           c=mix(vec3(.47,.025,.78),vec3(.88,.07,.63),motion);
           a=edge*gain*(.1+.42*rim)*(.87+motion*.13);
          }else{
           c=mix(vec3(1.,.17,.77),vec3(1.,.84,.99),smoothstep(.22,.96,rim)*(.76+motion*.24));
           a=edge*gain*(.68+.31*rim);
          }
          if(a<.009)discard;
          gl_FragColor=vec4(c,a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
         }`,
      });
      material.forceSinglePass=true;
      const mesh=new T.Mesh(rod,material);mesh.visible=false;mesh.renderOrder=order;scene.add(mesh);
      return mesh;
    }
    const bank=[];
    for(let i=0;i<3;i++){
      const warn=device(0,7),halo=device(1,8),core=device(2,9),floor=device(0,6);
      const opts={color:0xff9a4e,transparent:true,opacity:.61,side:T.DoubleSide,depthTest:true,depthWrite:false,forceSinglePass:true,toneMapped:true};
      const gate=new T.Mesh(circles,new T.MeshBasicMaterial(opts));
      const strike=new T.Mesh(circles,new T.MeshBasicMaterial({...opts,color:0xeb86ff}));
      for(const m of[gate,strike]){m.visible=false;m.renderOrder=10;scene.add(m);}
      bank.push({key:null,seen:0,phase:'off',warn,halo,core,floor,gate,strike});
    }
    return bank;
  }
  function hideBeam(b){
    b.phase='off';b.key=null;b.warn.visible=b.halo.visible=b.core.visible=b.floor.visible=b.gate.visible=b.strike.visible=false;
  }
  function beamPose(f,mesh,start,end,radius,gain){
    const d=f.dir.copy(end).sub(start),length=d.length();
    if(length<.025||gain<=0){mesh.visible=false;return false;}
    mesh.visible=true;d.multiplyScalar(1/length);
    mesh.position.copy(start).addScaledVector(d,length*.5);
    mesh.quaternion.setFromUnitVectors(f.y,d);mesh.scale.set(radius,length,radius);
    const u=mesh.material.uniforms;
    u.meters.value=length;u.stamp.value=f.t;u.gain.value=gain;
    return true;
  }
  function laser(f,key,start,end,opt={}){
    if(!f||key==null)return;
    const phase=opt.phase;
    let q=f.beams.find(b=>b.key===key);
    if(phase==='off'||(phase!=='warn'&&phase!=='beam')||!ok(start)||!ok(end)){
      if(q)hideBeam(q);
      return;
    }
    if(!q){
      q=f.beams.find(b=>b.key===null);
      if(!q)return;
      q.key=key;
    }
    const earned=Number.isFinite(opt.power)?clamp(opt.power):1;
    const power=.68+.48*earned,reduced=opt.reduced??f.reduce;
    q.seen=f.t;q.phase=phase;
    if(phase==='warn'){
      q.halo.visible=q.core.visible=q.strike.visible=false;
      beamPose(f,q.warn,start,end,(reduced?.14:.24)*power,reduced?.76:.96);
      // Optional deck trace; supply a floor Y only when the simulation can guarantee clear floor.
      if(Number.isFinite(opt.groundY)){
        f.beamStart.set(start.x,opt.groundY+.05,start.z);
        f.beamEnd.set(end.x,opt.groundY+.05,end.z);
        beamPose(f,q.floor,f.beamStart,f.beamEnd,.16*power,reduced?.51:.69);
      }else q.floor.visible=false;
      q.gate.visible=true;q.gate.position.copy(end);
      if(Number.isFinite(opt.groundY)){
        q.gate.position.y=opt.groundY+.055;q.gate.rotation.x=-Math.PI*.5;
      }else q.gate.quaternion.setFromUnitVectors(f.z,f.dir.copy(end).sub(start).normalize());
      q.gate.scale.setScalar((.73+(reduced?0:Math.sin(f.t*9)*.13))*power);
      q.gate.material.opacity=reduced?.52:.74;
    }else{
      q.warn.visible=q.floor.visible=q.gate.visible=false;
      beamPose(f,q.halo,start,end,(reduced?.34:.69)*power,reduced?.44:.79);
      beamPose(f,q.core,start,end,(reduced?.15:.21)*power,.98);
      q.strike.visible=!reduced;q.strike.position.copy(start).addScaledVector(f.dir,.24);
      q.strike.quaternion.setFromUnitVectors(f.z,f.dir);q.strike.scale.setScalar(.81*power);
      q.strike.material.opacity=.57+Math.sin(f.t*17)*.12;
    }
  }
  function beamTick(f){
    for(const q of f.beams){
      if(q.key===null)continue;
      if(f.t-q.seen>.19){hideBeam(q);continue;}
      if(q.phase==='warn'){
        q.warn.material.uniforms.stamp.value=f.t;q.floor.material.uniforms.stamp.value=f.t;
      }else q.halo.material.uniforms.stamp.value=q.core.material.uniforms.stamp.value=f.t;
    }
  }
  // Both layers stitch samples into closed polygonal strips, not disconnected billboards.
  const trailCount=12,trailPoints=64,trailSides=6,trailStride=trailSides+1;
  const trailCos=Array.from({length:trailStride},(_,i)=>Math.cos(i*Math.PI*2/trailSides));
  const trailSin=Array.from({length:trailStride},(_,i)=>Math.sin(i*Math.PI*2/trailSides));
  function buildTrails(T,group){
    const material=(inside)=>new T.ShaderMaterial({
      uniforms:{inside:{value:inside?1:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
       attribute vec3 vapor; varying vec3 vVapor;
       void main(){vVapor=vapor;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
       uniform int inside; varying vec3 vVapor;
       void main(){
        float phase=vVapor.x, density=vVapor.y, angle=vVapor.z;
        float heat=1.-smoothstep(.035,.39,phase);
        float bands=.70+.30*cos(angle*12.566+phase*19.+sin(phase*28.));
        vec3 smoke=mix(vec3(.44,.55,.64),vec3(.75,.82,.86),bands);
        vec3 c=inside==1?mix(vec3(.66,.79,.90),vec3(1.,.51,.23),heat):
                          mix(smoke,vec3(.88,.70,.51),heat*.34);
        float a=density*(inside==1?(.48+heat*.34)*(.54+bands*.46):(.40+bands*.21));
        if(a<.009)discard;
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`,
    });
    const smoke=material(false),core=material(true);
    smoke.forceSinglePass=true;core.forceSinglePass=true;
    const bank=[];
    function strip(mat,order){
      const geo=new T.BufferGeometry(),pts=new T.BufferAttribute(new Float32Array(trailPoints*trailStride*3),3),
        vapor=new T.BufferAttribute(new Float32Array(trailPoints*trailStride*3),3),
        idx=new Uint16Array((trailPoints-1)*trailSides*6);
      let k=0;
      for(let i=0;i<trailPoints-1;i++)for(let j=0;j<trailSides;j++){
        const a=i*trailStride+j,b=(i+1)*trailStride+j;
        idx[k++]=a;idx[k++]=b;idx[k++]=a+1;idx[k++]=a+1;idx[k++]=b;idx[k++]=b+1;
      }
      pts.setUsage(T.DynamicDrawUsage);vapor.setUsage(T.DynamicDrawUsage);
      geo.setAttribute('position',pts);geo.setAttribute('vapor',vapor);geo.setIndex(new T.BufferAttribute(idx,1));geo.setDrawRange(0,0);
      const m=new T.Mesh(geo,mat);m.visible=false;m.frustumCulled=false;m.renderOrder=order;group.add(m);
      return {m,geo,pts,vapor};
    }
    for(let i=0;i<trailCount;i++)bank.push({key:null,active:false,done:false,power:1,seen:0,end:0,head:0,count:0,sequence:i,
      points:new Float32Array(trailPoints*4),outer:strip(smoke,4),inner:strip(core,5)});
    return bank;
  }
  function hideTrail(q){
    q.outer.m.visible=q.inner.m.visible=false;q.active=false;q.key=null;q.count=q.head=0;
  }
  function track(f,key,pos,dt=1/60,power=1){
    if(!f||key==null||!ok(pos))return;
    let q=f.trails.find(s=>s.active&&s.key===key&&!s.done);
    if(!q){
      q=f.trails.find(s=>!s.active);
      if(!q){
        let oldest=Infinity;
        for(const candidate of f.trails)if(candidate.done&&candidate.end<oldest){oldest=candidate.end;q=candidate;}
      }
      if(!q)return; // A hard cap: never evict a live plume for a distant fast salvo.
      hideTrail(q);q.key=key;q.active=true;q.done=false;
      f.trailPeak=Math.max(f.trailPeak,f.trails.reduce((n,x)=>n+(x.active?1:0),0));
    }
    q.seen=f.t;q.power=clamp(power);
    const prev=((q.head+trailPoints-1)%trailPoints)*4,a=q.points;
    if(q.count){
      const dx=pos.x-a[prev],dy=pos.y-a[prev+1],dz=pos.z-a[prev+2];
      if(dx*dx+dy*dy+dz*dz<.16)return;
      if(dx*dx+dy*dy+dz*dz>2025){q.head=0;q.count=0;} // Teleport/restart must not draw a giant connector.
    }
    const n=q.head*4;
    a[n]=pos.x;a[n+1]=pos.y;a[n+2]=pos.z;
    a[n+3]=f.t;
    q.head=(q.head+1)%trailPoints;q.count=Math.min(trailPoints,q.count+1);
  }
  function finish(f,key){
    if(!f||key==null)return;
    const q=f.trails.find(s=>s.active&&!s.done&&s.key===key);
    if(q){q.done=true;q.end=f.t;}
  }
  function trailDraw(f){
    let total=0;
    for(const q of f.trails){
      if(!q.active)continue;
      if(!q.done&&f.t-q.seen>.19){q.done=true;q.end=f.t;}
      const tail=q.done?1-clamp((f.t-q.end)/.81):1;
      if(tail<=0){hideTrail(q);continue;}
      const idx=(i)=>((q.head+trailPoints-1-i+trailPoints)%trailPoints)*4;
      const p=q.points;
      let count=q.count;
      while(count>1&&f.t-p[idx(count-1)+3]>1.15)count--;
      const meshA=q.outer,meshB=q.inner;
      if(count<2){meshA.m.visible=meshB.m.visible=false;continue;}
      meshA.m.visible=meshB.m.visible=true;
      const a=meshA.pts.array,b=meshB.pts.array,ma=meshA.vapor.array,mb=meshB.vapor.array;
      const power=q.power,quality=f.reduce?.71:1;
      for(let j=0;j<count;j++){
        const i=idx(j),n=idx(Math.max(0,j-1)),m=idx(Math.min(count-1,j+1));
        let dx=p[n]-p[m],dy=p[n+1]-p[m+1],dz=p[n+2]-p[m+2];
        const inv=1/Math.max(.0001,Math.hypot(dx,dy,dz));dx*=inv;dy*=inv;dz*=inv;
        // A transport basis with horizontal fallback at near-vertical climbs.
        let ux=dz,uy=0,uz=-dx,s=1/Math.max(.001,Math.hypot(ux,uz));
        if(s>18){ux=0;uy=-dz;uz=dy;s=1/Math.max(.001,Math.hypot(uy,uz));}
        ux*=s;uy*=s;uz*=s;
        const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
        const age=clamp((f.t-p[i+3])/1.13),path=j/(count-1),phase=Math.max(age,path*.63)*(q.done?1:.92);
        const th=age*(.69+.45*age), wob=j*.42 + q.sequence*1.63;
        const px=p[i]+Math.sin(wob)*th*.42,py=p[i+1]+th*.59,pz=p[i+2]+Math.cos(wob)*th*.14;
        const r=(.27+power*.22+Math.sqrt(phase)*.72)*(.83+.17*Math.sin(wob+phase*12));
        const core=r*(.45-(path*.14));
        const tip=j===0?.89:1;
        const feather=1-clamp((path-.80)/.20)**2;
        const alpha=quality*tip*tail*(1-age)**1.39*(1-path*.62)*feather*(.67+power*.33);
        const dark=alpha*(q.done?(1-clamp((f.t-q.end)*1.5)):.98);
        for(let v=0;v<trailStride;v++){
          const x=ux*trailCos[v]+vx*trailSin[v],y=uy*trailCos[v]+vy*trailSin[v],z=uz*trailCos[v]+vz*trailSin[v];
          const k=(j*trailStride+v)*3;
          a[k]=px+x*r;a[k+1]=py+y*r*.88;a[k+2]=pz+z*r;
          b[k]=px+x*core;b[k+1]=py+y*core*.82;b[k+2]=pz+z*core;
          ma[k]=phase;ma[k+1]=alpha;ma[k+2]=v/trailSides;
          mb[k]=q.done?Math.min(1,phase+.34+(f.t-q.end)):phase;mb[k+1]=dark;mb[k+2]=v/trailSides;
        }
      }
      total+=count;
      const draws=(count-1)*trailSides*6;
      meshA.geo.setDrawRange(0,draws);meshB.geo.setDrawRange(0,draws);
      meshA.pts.needsUpdate=meshA.vapor.needsUpdate=meshB.pts.needsUpdate=meshB.vapor.needsUpdate=true;
    }
    f.samplePeak=Math.max(f.samplePeak,total);
  }
  function stats(f){
    if(!f)return {active:0,visible:0,samples:0,drawn:0,peakActive:0,peakDrawn:0};
    let active=0,visible=0,samples=0,drawn=0;
    for(const q of f.trails){
      if(!q.active)continue;
      active++;samples+=q.count;
      if(q.outer.m.visible){visible++;drawn+=1+q.outer.geo.drawRange.count/(trailSides*6);}
    }
    return {active,visible,samples,drawn,peakActive:f.trailPeak,peakDrawn:f.samplePeak};
  }
  function take(f,shape,mode,color,alpha,life){
    const e=f.pool[f.i];f.i=(f.i+1)%max;
    const m=e.mesh;
    m.geometry=f.geo[shape];m.visible=true;
    m.scale.set(1,1,1);m.quaternion.identity();
    e.mat.opacity=alpha;e.mat.color.setHex(color);
    e.alpha=alpha;e.life=e.max=life;e.mode=mode;e.vel.set(0,0,0);
    return e;
  }
  function line(f,pos,d,len,w,color,alpha,life,mode='trace'){
    const e=take(f,mode==='spark'?'spark':'rod',mode,color,alpha,life),m=e.mesh;
    m.position.copy(pos);
    m.quaternion.setFromUnitVectors(f.y,d);
    m.scale.set(w,len,w);e.w=w;e.len=len;
    return e;
  }
  function ring(f,pos,d,scale,color,alpha,life,shock=false){
    const e=take(f,shock?'shock':'brace',shock?'shock':'brace',color,alpha,life),m=e.mesh;
    m.position.copy(pos);m.quaternion.setFromUnitVectors(f.z,d);
    m.scale.setScalar(scale);e.w=scale;
    return e;
  }
  function fleck(f,pos,d,colors,scale,life,alpha=.72){return line(f,pos,d,scale*.86,scale*.15,colors,alpha,life,'spark');}
  function shot(f,pos,dir,team='player',options){
    if(!f||!ok(pos)||!ok(dir))return;
    const hostile=team==='enemy'||team==='hostile'||team===true;
    const d=f.dir.copy(dir);
    if(d.lengthSq()<1e-8)return;
    d.normalize();
    const cab=!hostile&&Boolean(options?.cab);
    const compact=cab?.56:1;
    const length=hostile?3.05:cab?4.65:6.25, c=hostile?C.enemy:C.cyan, core=hostile?C.enemyCore:C.core;
    let a=f.at.copy(pos).addScaledVector(d,length*.44);
    line(f,a,d,length,(hostile?.074:.052)*compact,core,.98,hostile?.115:.095);
    // A compact ignition at the gun; a distinct pressure ring; then a long tight trace.
    a=f.at.copy(pos).addScaledVector(d,hostile?.11:.26);
    const flash=take(f,'core','flash',core,hostile?.67:.86,hostile?.069:.074);
    flash.mesh.position.copy(a);flash.w=(hostile?.087:.12)*compact;flash.mesh.scale.setScalar(flash.w);
    line(f,a,d,hostile?.63:.94,(hostile?.10:.135)*compact,c,hostile?.55:.60,.053);
    a=f.at.copy(pos).addScaledVector(d,hostile?.70:1.08);
    ring(f,a,d,(hostile?.19:.25)*compact,c,.76,.107);
    if(!hostile&&!cab&&!f.reduce){
      a=f.at.copy(pos).addScaledVector(d,2.1);
      const mid=line(f,a,d,2.63,.085,C.cyan,.51,.08);
      mid.mesh.position.x+=.10;
      a=f.at.copy(pos).addScaledVector(d,3.68);
      ring(f,a,d,.17,C.edge,.50,.10);
      a=f.at.copy(pos).addScaledVector(d,.13);
      ring(f,a,d,.32,0x77bcd1,.42,.152,true);
    }
  }
  function impact(f,pos,large=false){
    if(!f||!ok(pos))return;
    const L=Boolean(large), reduced=f.reduce,n=reduced?(L?8:4):(L?17:8);
    const e=take(f,'core','flash',C.white,L?.84:.88,L?.20:.12);
    e.mesh.position.copy(pos);e.w=L?.80:.26;e.mesh.scale.setScalar(e.w);
    if(!reduced||L){
      ring(f,pos,f.z,L?1.12:.32,C.amber,L?.76:.66,L?.34:.22,true);
      // A late wider rim decomposes the blast without veiling the crosshair.
      ring(f,pos,f.z,L?1.55:.445,0xe68c47,L?.29:.21,L?.49:.32,true);
      const shell=take(f,'core','flash',C.amber,L?.48:.35,L?.24:.15);
      shell.mesh.position.copy(pos);shell.w=L?1.04:.34;shell.mesh.scale.setScalar(shell.w);
    }
    for(let k=0;k<n;k++){
      const d=f.dir.set(random(f)*2-1,random(f)*1.6-.7,random(f)*2-1).normalize();
      const p=f.at.copy(pos).addScaledVector(d,.16+random(f)*.24);
      const speed=(4+random(f)*12)*(L?1.55:1);
      const e=fleck(f,p,d,k%3===0?C.white:C.amber,(.34+random(f)*.45)*(L?1.55:1),.20+random(f)*.29);
      e.vel.copy(d).multiplyScalar(speed);
    }
    f.light.color.setHex(C.amber);f.light.position.copy(pos);f.light.distance=L?14:7.8;
    f.pulse=L?2.45:.66;
    if(L&&!reduced) {
      for(let j=0;j<5;j++){
        const d=f.dir.set(random(f)-.5,.20+random(f)*.75,random(f)-.5);
        const e=take(f,'smoke','drift',j%2?C.smoke1:C.smoke2,.20,.63+j*.10);
        e.mesh.position.copy(pos).addScaledVector(d,j*.30);e.vel.copy(d).multiplyScalar(5);
        e.w=.35+j*.115;e.mesh.scale.setScalar(e.w);
      }
    }
  }
  function missile(f,pos,prev,power=1,slot=0){
    if(!f||!ok(pos)||!ok(prev))return;
    const d=f.dir.copy(pos).sub(prev);
    const delta=d.length(), p=clamp(power);
    if(delta<.003)return;
    d.multiplyScalar(1/delta);
    slot=Math.max(0,Math.min(5,slot|0));
    if(f.t-f.lastMissile[slot]<(f.reduce?.10:.069))return;
    f.lastMissile[slot]=f.t;
    const a=f.at.copy(pos).addScaledVector(d,-.70);
    line(f,a,d,.64+p*.43,.105,C.white,.78,.085);
    const n=f.reduce||p<.9||slot%3?1:2;
    for(let j=0;j<n;j++){
      const e=take(f,'smoke','drift',j?C.smoke1:C.soot,.39-j*.1,.60+p*.20+j*.065);
      const q=e.mesh.position.copy(prev).addScaledVector(d,-j*.38);
      q.x+=random(f)*.35-.175;q.y+=random(f)*.29-.145;
      e.vel.set((random(f)-.5)*.8,.29+random(f)*.32,(random(f)-.5)*.75);
      e.mesh.rotation.set(random(f)*2,random(f)*2,random(f)*2);
      e.w=.16+p*.095+j*.10;e.mesh.scale.setScalar(e.w);
    }
  }
  function nitro(f,state,dt){
    const x=Number(state.x)||0,y=Number(state.y)||0,z=-(Number(state.s)||0);
    const gain=state.boost?Math.max(.35,clamp(state.nitro)):0;
    f.thrust+=(gain-f.thrust)*exp(gain>f.thrust?13:6.5,dt);
    if(f.thrust<.12)return;
    f.sweeps+=dt;
    const pace=f.reduce?.085:.049;
    if(f.sweeps<pace)return;
    f.sweeps-=pace;
    // The cockpit omits the dorsal/tactical trails behind the actual eye.
    const d=f.dir.set(0,0,1);
    if(state.mode!==0){
      for(const wing of[-1,1]){
        const nozzle=state.exhaust?.[wing<0?0:1];
        const a=nozzle?f.at.copy(nozzle):f.at.set(x+wing*1.45,y-.055,z+2.35);
        const e=line(f,a,d,1.8+f.thrust*4.7,.079+f.thrust*.082,C.core,.66,.28+f.thrust*.12,'plume');
        e.vel.set(wing*.08,-.035,3.1);
        const c=line(f,a,d,2.4+f.thrust*5.2,.17+f.thrust*.07,C.cyan,.37,.31+f.thrust*.10,'plume');
        c.vel.set(wing*.12,-.06,2.6);
      }
    }
    if(state.mode===2||f.reduce||f.thrust<.25)return;
    const sign=random(f)>.5?1:-1;
    const len=2.2+random(f)*3.9;
    const s=clamp(state.speed);
    const a=f.at.set(x+sign*(8.4+random(f)*5.5),y+(random(f)*2-1)*3.7,z-21-random(f)*15);
    const e=line(f,a,d,len-.85*(1-s),.024,C.edge,.39,.23,'edge');
    e.vel.set(sign*.17,0,.68);
  }
  function dodge(f,state){
    const active=state.dodge===true||Number(state.dodge)>0;
    if(!active){f.dodging=false;return;}
    if(f.dodging)return;
    f.dodging=true;
    const dir=f.dashDir;
    if(ok(state.heading)&&Math.hypot(state.heading.x,state.heading.y,state.heading.z)>.1)dir.copy(state.heading).normalize();
    else dir.set(0,0,-1);
    const sign=Math.sign(Number(state.dodgeDir)||1),x=Number(state.x)||0,y=Number(state.y)||0,z=-(Number(state.s)||0);
    const cab=state.mode===0, n=f.reduce?2:(cab?5:7);
    for(let i=0;i<n;i++){
      const side=i%2?sign:-sign, h=random(f), sweep=4.5+random(f)*4.7;
      const p=f.at.set(x+side*(cab?7.4+h*4.2:1.75+h*3.4),y+(h-.48)*4.5,z);
      p.addScaledVector(dir,cab?16+h*13:3+h*9);
      const e=line(f,p,dir,sweep,cab?.035:.055,i%3===0?0xf9dda8:C.edge,f.reduce?.23:.43,.15+h*.16,'edge');
      e.vel.set(side*(cab?1.8:3.3),-.14,6.6);
    }
  }
  function update(f,state={},rawDt=1/60){
    if(!f)return;
    const dt=clamp(rawDt,0,.055);f.t+=dt;
    f.reduce=Boolean(state.reduced);
    beamTick(f);dodge(f,state);
    trailDraw(f);
    nitro(f,state,dt);
    f.pulse*=Math.exp(-dt*12.5);f.light.intensity=f.reduce?Math.min(.6,f.pulse*.55):f.pulse;
    for(const e of f.pool){
      if(e.life<=0)continue;
      e.life-=dt;
      const m=e.mesh;
      if(e.life<=0){m.visible=false;continue;}
      const t=1-e.life/e.max,tail=1-t;
      e.mat.opacity=e.alpha*(e.mode==='trace'?tail**.62:e.mode==='edge'?Math.sin(t*Math.PI):tail**1.25);
      m.position.addScaledVector(e.vel,dt);
      if(e.mode==='spark'){e.vel.y-=dt*11;m.scale.y=e.len*(.26+tail*.74);}
      else if(e.mode==='drift'){
        const s=e.w*(1+t*2.7);m.scale.set(s,s*.91,s*1.10);m.rotateY(dt*.72);
      }else if(e.mode==='flash'){m.scale.setScalar(e.w*(1+t*1.8));}
      else if(e.mode==='shock'){m.scale.setScalar(e.w*(1+t*3.1));}
      else if(e.mode==='brace'){m.scale.setScalar(e.w*(.76+t*.45));}
      else if(e.mode==='plume'){m.scale.x=m.scale.z=e.w*(.78+t*.69);}
    }
  }
  function clear(f){
    if(!f)return;
    for(const e of f.pool){e.life=0;e.mesh.visible=false;}
    for(const q of f.trails)hideTrail(q);
    for(const q of f.beams)hideBeam(q);f.dodging=false;
    f.t=f.thrust=f.pulse=f.sweeps=f.light.intensity=f.trailPeak=f.samplePeak=0;f.lastMissile.fill(-2);
  }
  window.NEO_FX=Object.freeze({build,shot,impact,missile,track,finish,laser,update,clear,stats});
})();
;
/* Neo Alba · direct-render artistic pass over original V157 scenery. Route, static
 * hit volumes, ship and encounter code are intentionally not owned by this file. */
(() => {
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,
   ramp=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},
   hash=(a,b=0,c=0)=>{const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453123;return n-Math.floor(n);};
 const TUN0=1410,TUN1=2060,ROOT_KEY='_neo157Art';
 const PHASE=[[0,0xaccfe8],[650,0xe5a09a],[1115,0xa07d9d],[1844,0x364b71],[2160,0x243650]];
 function pathAt(W,s,offset=0,y=0){
  const n=clamp(Math.floor(s),0,W.path.length-2),t=clamp(s-n,0,1),a=W.path[n],b=W.path[n+1],h=mix(a[2],b[2],t);
  return [mix(a[0],b[0],t)-Math.cos(h)*offset,y,mix(a[1],b[1],t)+Math.sin(h)*offset,h];
 }
 const skyVertex=`varying vec3 vSky;void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const skyFragment=`
    varying vec3 vSky;uniform vec4 uGrade;uniform float uTime;
    float h2(vec2 a){a=fract(a*vec2(123.3,247.1));a+=dot(a,a+34.33);return fract(a.x*a.y);}
    float noise2(vec2 q){
      vec2 k=floor(q),p=fract(q),w=p*p*(3.-2.*p);
      return mix(mix(h2(k),h2(k+vec2(1.,0.)),w.x),mix(h2(k+vec2(0.,1.)),h2(k+vec2(1.)),w.x),w.y);
    }
    float clouds(vec2 p){return noise2(p)*.54+noise2(p*2.07+3.1)*.27+noise2(p*4.18+13.8)*.13+noise2(p*8.46)*.06;}
    void main(){
      vec3 d=normalize(vSky);float az=atan(d.x,d.z),y=clamp(d.y,0.,1.);
      float dusk=uGrade.x,nt=uGrade.y,tun=uGrade.z;
      vec3 sun=normalize(vec3(-.57,mix(.37,.14,dusk)-nt*.26,.81));
      float u=max(dot(d,sun),0.);
      vec3 day=mix(vec3(.54,.71,.79),vec3(.073,.25,.62),smoothstep(.012,.66,y));
      vec3 late=mix(vec3(.75,.35,.265),vec3(.165,.175,.44),smoothstep(.014,.42,y));
      late=mix(late,vec3(.068,.086,.26),smoothstep(.3,.92,y));
      float cloud=clouds(vec2(az*8.4+uTime*.0046,y*27.+az*.88));
      float c=smoothstep(.43,.73,cloud)*smoothstep(.006,.126,y)*(1.-smoothstep(.58,.90,y));
      day=mix(day,vec3(.76,.83,.88),c*.76);
      late=mix(late,mix(vec3(.31,.21,.38),vec3(.81,.41,.30),pow(u,7.)),c*.84);
      float slash=smoothstep(.58,.76,clouds(vec2(az*5.2,y*40.+5.7)))*smoothstep(.028,.12,y)*(1.-smoothstep(.43,.88,y));
      late+=vec3(.14,.062,.047)*slash;
      vec3 col=mix(day,late,dusk);
      col+=vec3(.36,.22,.11)*pow(u,15.);
      col=mix(col,vec3(3.12,2.095,1.31),smoothstep(.99864,.99909,u));
      vec3 night=mix(vec3(.108,.151,.239),vec3(.016,.038,.105),smoothstep(.001,.62,y));
      night=mix(night,vec3(.076,.103,.207),c*.79);
      float moon=max(dot(d,normalize(vec3(.62,.27,.68))),0.);
      night+=vec3(.13,.15,.23)*pow(moon,41.);
      night=mix(night,vec3(1.02,1.08,1.35),smoothstep(.99951,.99976,moon));
      vec2 grid=vec2(az*156.,y*132.);
      night+=vec3(.69,.78,.96)*smoothstep(.967,1.,h2(floor(grid)))*(1.-smoothstep(.045,.127,length(fract(grid)-.5)))*smoothstep(.08,.38,y)*(1.-c*.77);
      col=mix(col,night,nt);
      col=mix(col,mix(vec3(.39,.46,.54),vec3(.046,.070,.119),nt),smoothstep(.003,.40,-d.y));
      col=mix(col,vec3(.034,.052,.095),tun*.60);
      gl_FragColor=vec4(col,1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
 const SURFACE=`
   varying vec3 vNeoWorld,vNeoN;
   uniform vec4 uNeoGrade;
   uniform vec4 uNeoPool[4];
   uniform vec3 uNeoPoolC[4];
   float nHash(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.34);return fract(q.x*q.y);}
   float nW(vec2 q){
    vec2 k=floor(q),p=fract(q),u=p*p*(3.-2.*p);
    return mix(mix(nHash(k),nHash(k+vec2(1.,0.)),u.x),mix(nHash(k+vec2(0.,1.)),nHash(k+vec2(1.)),u.x),u.y);
   }
   vec3 neoSurface(vec3 old, float role){
    float dusk=uNeoGrade.x,nt=uNeoGrade.y,duct=uNeoGrade.z;
    vec3 n=normalize(vNeoN),p=vNeoWorld;
    vec3 v=normalize(cameraPosition-p);
    if(dot(n,v)<0.)n=-n;
    float top=abs(n.y),up=max(0.,n.y);
    float amb=clamp(.65+.61*dot(n,normalize(vec3(-.49,.73,.31))),.46,1.26);
    vec3 daylight=mix(vec3(1.17,1.28,1.41),vec3(1.24,1.05,1.18),dusk);
    vec3 moonlight=vec3(.78,1.00,1.29);
    vec2 g=p.xz*.19+p.y*vec2(.073,.137);
    float grain=nW(g*4.87)*.25+nW(g)*.47+nW(g*.34)*.28;
    float tile=1.-.23*max(smoothstep(.444,.5,abs(fract(p.x*.232+.5)-.5)),smoothstep(.464,.5,abs(fract(p.z*.181+.5)-.5)));
    vec3 day=old*daylight*(.74+.55*amb);
    vec3 night=old*moonlight*(.52+.58*amb);
    vec3 col=mix(day,night,nt);
    if(role<.5){
     vec3 stone=mix(vec3(.053,.081,.115),vec3(.20,.25,.303),grain*.69+.17);
     col=mix(stone*mix(vec3(1.15,1.16,1.20),vec3(.81,1.00,1.33),nt),col,.49)*tile;
     float sheen=pow(max(0.,dot(reflect(-normalize(vec3(-.49,.63,.54)),n),v)),18.);
     float smear=nW(vec2(p.x*.64,p.z*.06))*.67+nW(vec2(p.x*.16,p.z*.114))*.33;
     col+=mix(vec3(.17,.13,.099),vec3(.09,.15,.22),nt)*sheen*(.15+.62*smear);
    }else if(role<1.5){
     float lit=smoothstep(.10,.44,max(old.r,max(old.g,old.b)))*smoothstep(.05,.29,max(old.r,old.b)-old.g*.39);
     col*=.83+.28*grain;
     col+=old*lit*(.20+dusk*.10+nt*.28);
     float spec=pow(max(dot(reflect(-normalize(vec3(-.45,.24,.70)),n),v),0.),13.);
     col+=vec3(.079,.111,.14)*spec*(.30+.7*grain)*top*.53;
    }else if(role<2.5){
     col*=.78+.30*grain;
     float roofmask=top*tile;
     col+=vec3(.041,.053,.063)*roofmask;
     float sat=max(old.r,max(old.g,old.b))-min(old.r,min(old.g,old.b));
     col=mix(col,mix(old,col,.33),smoothstep(.19,.62,sat)*.68);
     // pasarelas, barreras y muros: chapa con juntas, remaches y suciedad en vez de un color liso
     vec2 pq=top>.6?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
     float row=floor(pq.y/2.6);vec2 cell=vec2(pq.x/4.2+mod(row,2.)*.5,pq.y/2.6),fc=fract(cell),ed=min(fc,1.-fc)*vec2(4.2,2.6);
     float near=1.-smoothstep(60.,170.,length(cameraPosition-p));
     float joint2=(1.-smoothstep(.03,.10,min(ed.x,ed.y)))*near;
     float rivet=(1.-smoothstep(.07,.12,length(ed-vec2(.34))))*near;
     float plate=.80+.26*nHash(floor(cell)+3.);
     float drip=nW(vec2(pq.x*1.7,pq.y*.16))*smoothstep(.25,.9,fc.y);
     float grey=1.-smoothstep(.17,.34,sat);
     col*=mix(1.,.36*plate*(1.-.30*drip)*(1.-.75*joint2)*(1.+.35*rivet),grey);
    }else if(role<3.5){
     float seams=1.-.27*max(smoothstep(.45,.5,abs(fract(p.y*.138+.5)-.5)),smoothstep(.47,.5,abs(fract((p.x+p.z)*.146+.5)-.5)));
     vec3 plates=mix(vec3(.043,.061,.092),vec3(.128,.151,.193),grain*.74+.12);
     col=mix(plates,col,.16)*seams;duct=1.;
    }else{
     // Industrial membrane and dirty mechanical zones, never placed over the flight path.
     vec2 q=p.xz*vec2(.144,.162);vec2 rq=abs(fract(q)-.5);
     float joint=smoothstep(.463,.499,max(rq.x,rq.y));
     float pooled=nW(p.xz*.19+.16)*.65+nW(p.xz*.045)*.35;
     float sheen=pow(max(0.,dot(reflect(-normalize(vec3(-.57,.82,.16)),n),v)),14.);
     col*=mix(.48,.79,pooled)*(1.-.28*joint);
     col+=vec3(.04,.055,.06)*sheen*(.24+.32*grain);
    }
    if(duct>.001){
     float em=smoothstep(.22,.60,max(old.r,max(old.g,old.b)))*smoothstep(.14,.55,max(old.r,max(old.g,old.b))-min(old.r,min(old.g,old.b)));
     vec3 pool=vec3(0.);
     for(int i=0;i<4;i++){
      vec3 delta=uNeoPool[i].xyz-p;
      float rr=dot(delta*vec3(.86,.64,.86),delta*vec3(.86,.64,.86));
      float fall=pow(max(0.,1.-rr*.00096),2.0)*uNeoPool[i].w;
      float facing=max(.22,dot(normalize(delta+vec3(.0009)),n));
      pool+=uNeoPoolC[i]*fall*(.23+facing*.77);
     }
     vec3 inner=mix(col*vec3(.63,.78,1.06),vec3(.030,.042,.076),.18)+pool*(.18+col*.56);
     inner+=old*em*(role<.5?.22:.35);
     col=mix(col,inner,duct);
    }
    return max(vec3(0.),col);
   }`;
 function classify(F){
  const top=F.sc.children.filter(o=>o.isMesh&&!o.isInstancedMesh&&o.material?.isMeshBasicMaterial&&!o.material.transparent), map=top.filter(o=>o.material.map&&o.material.vertexColors&&o.geometry.attributes.uv);
  const a=[];
  // Original V157's first seven merged texture batches: TM, st, st2, MF0, MF1, MI, RT.
  if(map.length>=7)for(let i=0;i<7;i++)a.push({mesh:map[i],role:[3,0,0,1,1,1,4][i]});
  else for(const m of map)a.push({mesh:m,role:m.material.side===2?2:1});
  for(const m of top){
   if(m.material.vertexColors&&!m.material.map&&m.geometry?.attributes.position?.count>450)a.push({mesh:m,role:2});
   else if(!m.material.vertexColors&&m.geometry?.parameters?.width===7200)a.push({mesh:m,role:0});
  }
  return a;
 }
 function enhance(T,mat,role,U,geom,inst=false){
  if(geom&&!geom.attributes.normal)geom.computeVertexNormals();
  const prior=mat.onBeforeCompile;
  mat.onBeforeCompile=(shader,ren)=>{
   prior?.call(mat,shader,ren);
   shader.uniforms.uNeoGrade=U.uGrade;shader.uniforms.uNeoPool=U.pools;shader.uniforms.uNeoPoolC=U.poolC;
   shader.vertexShader='varying vec3 vNeoWorld,vNeoN;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 neoPos=vec4(transformed,1.0);
    vec3 neoN=normal;
    #ifdef USE_INSTANCING
     neoPos=instanceMatrix*neoPos;
     neoN=mat3(instanceMatrix)*neoN;
    #endif
    vNeoWorld=(modelMatrix*neoPos).xyz;vNeoN=normalize(mat3(modelMatrix)*neoN);
    #include <project_vertex>
   `);
   shader.fragmentShader=shader.fragmentShader.replace('void main() {',SURFACE+'\nvoid main() {').replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb=neoSurface(diffuseColor.rgb,${role.toFixed(1)});
   `);
  };
  mat.customProgramCacheKey=()=> 'neo157-artistica-'+role+(inst?'-i':'');
  if(mat.map){
   mat.map.magFilter=T.LinearFilter;
   mat.map.minFilter=T.LinearMipmapLinearFilter;mat.map.generateMipmaps=true;
   mat.map.anisotropy=U.aniso;mat.map.needsUpdate=true;
  }
  mat.needsUpdate=true;
 }
 function texCanvas(T,w,h,paint,repeat=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
  if(repeat)tx.wrapS=tx.wrapT=T.RepeatWrapping;
  return tx;
 }
 function duskFacade(T){
  return texCanvas(T,256,256,(g,w,h)=>{
   const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#677f91');bg.addColorStop(.51,'#3a526a');bg.addColorStop(1,'#697c86');
   g.fillStyle=bg;g.fillRect(0,0,w,h);
   for(let j=0;j<9;j++){
    const y=j*h/9;g.fillStyle=j%3===0?'#344759':'#42586d';g.fillRect(0,y,w,j%3===0?3.7:2);
    for(let i=0;i<8;i++){
     const x=i*32,n=hash(i,j,17),on=hash(i,j,61)>.75;
     g.fillStyle='#192e43';g.fillRect(x+4,y+6,25,17);
     const sh=g.createLinearGradient(0,y+6,0,y+25);
     if(on){sh.addColorStop(0,n>.63?'#97bbc0':'#c89666');sh.addColorStop(1,n>.63?'#4a788d':'#765346');}
     else{sh.addColorStop(0,'#4a6b82');sh.addColorStop(1,'#172a43');}
     g.fillStyle=sh;g.fillRect(x+5,y+7,23,15);
     g.fillStyle='#6b7d8b';g.fillRect(x+15,y+6,1,16);if(i%4===0)g.fillRect(x,y,1,28.5);
    }
   }
  },true);
 }
 function dressing(T,F,W,U){
  const scene=F.sc,facade=duskFacade(T);
  const wall=new T.MeshBasicMaterial({map:facade,color:0x9caec0}),trim=new T.MeshBasicMaterial({color:0x738a99}),top=new T.MeshBasicMaterial({color:0xb1a5a2}),light=new T.MeshBasicMaterial({color:0xacd7eb});
  const geo=new T.BoxGeometry(1,1,1);
  const uv=geo.attributes.uv;for(let i=8;i<16;i++)uv.setXY(i,.002+(i%2)*.021,.001+(i%3)*.008);
  enhance(T,wall,1,U,geo,true);enhance(T,trim,2,U,geo,true);enhance(T,top,2,U,geo,true);
  const dummy=new T.Object3D(),cc=new T.Color(),groups=[];
  const selected=[];
  // Place only in scenery behind the original collision band, including switchback clearance.
  function free(x,z,r){
   for(let i=0;i<W.path.length;i+=8){
    const p=W.path[i];if((p[0]-x)**2+(p[1]-z)**2<r*r)return false;
   }
   for(const p of selected)if((p[0]-x)**2+(p[1]-z)**2<(r*.33+p[2])**2)return false;
   return true;
  }
  for(let block=0;block<Math.ceil((W.path.length-1)/180);block++){
   const from=block*180,to=from+179,P=[[],[],[],[]],group=new T.Group();
   group.name='03B lejanías sector '+block;
   const box=(i,x,y,z,h,w,H,d,c)=>P[i].push([x,y,z,h,w,H,d,c]);
   for(const side of [-1,1])for(let q=0;q<7;q++){
    const k=from+q*24+hash(block,q,side)*8,ind=k>655&&k<1330,tun=k>TUN0-22&&k<TUN1+40;
    const dist=(q%2?54:78)+hash(q,block,side)*31;
    const [x,,z,h]=pathAt(W,k,side*dist),scale=.87+hash(q,block,22)*.45;
    const w=12*scale,d=13*scale,H=(ind?12+hash(q,side,block)*23:28+hash(q,side,block)*48)*scale;
    if(tun&&q%3===1)continue;
    if(!free(x,z,38+Math.max(w,d)*.51))continue;
    selected.push([x,z,Math.max(w,d)*.5]);
    const c=[0x8298a7,0x738599,0xa08f91,0x7d90ad,0x92a19d][(q+block)%5];
    box(0,x,H*.50,z,h,w,H,d,c);
    box(1,x,H-.26,z,h,w+.41,.61,d+.37,0x86959e);
    box(1,x,1.5,z,h,w+1.23,3,d+1.13,0x798893);
    if(!ind&&q%2===1){
     const beat=2.8+3.2*hash(q,block,23);
     box(0,x,H+beat*.46,z,h,w*.66,beat,d*.69,c);
     box(2,x,H+beat,z,h,w*.70,.39,d*.72,0x7c9ca3);
     box(1,x,H+beat+1.7,z,h,.28,3.8,.28,0x9aaab0);
     box(3,x,H+beat+3.67,z,h,.22,.22,.22,0xc3bb99);
    }else{
     box(2,x,H+1.1,z,h,w*.59,2.21,d*.54,0x779597);
     for(const offs of [-1,1])box(1,x+offs*2.0,H+3.08,z,h,.92,2.7,.92,0x97aaa8);
    }
   }
   P.forEach((list,k)=>{
    if(!list.length)return;
    const m=new T.InstancedMesh(geo,[wall,trim,top,light][k],list.length);
    list.forEach((a,i)=>{
     dummy.position.set(a[0],a[1],a[2]);dummy.rotation.set(0,a[3],0);dummy.scale.set(a[4],a[5],a[6]);dummy.updateMatrix();
     m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,cc.set(a[7]));
    });
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere?.();group.add(m);
   });
   if(group.children.length){scene.add(group);groups.push({from,to,group});}
  }
  return {groups,additional:selected.length,resources:[wall,trim,top,light,geo,facade]};
 }
 function build(T,F,W){
  if(!T||!F?.sc||!W?.path||!W.sky||window.ORION_03B_WORLD_GRADE===false)return null;
  if(W[ROOT_KEY])return W[ROOT_KEY];
  const U={uGrade:{value:new T.Vector4()},pools:{value:Array.from({length:4},()=>new T.Vector4())},poolC:{value:Array.from({length:4},()=>new T.Color())},
   aniso:Math.min(8,F.ren?.capabilities?.getMaxAnisotropy?.()||4)};
  const original=W.sky.material,oldChildren=W.sky.children.slice();
  W.sky.material=new T.ShaderMaterial({name:'03B iluminacion de cielo directa',vertexShader:skyVertex,fragmentShader:skyFragment,
   uniforms:{uGrade:U.uGrade,uTime:{value:0}},side:T.BackSide,depthWrite:false,depthTest:true,fog:false});
  for(const o of oldChildren)o.visible=false;
  original?.dispose();
  const objects=classify(F);
  for(const {mesh,role} of objects)enhance(T,mesh.material,role,U,mesh.geometry);
  if(W.gStat?.m?.material?.fragmentShader){
   const m=W.gStat.m.material;
   m.fragmentShader=m.fragmentShader.replace('void main(){','uniform vec4 uNeoGrade;void main(){').replace('gl_FragColor=vec4(vC.rgb,a);','gl_FragColor=vec4(vC.rgb,a*mix(.20,.47,max(uNeoGrade.y,uNeoGrade.z)));');
   m.uniforms.uNeoGrade=U.uGrade;m.needsUpdate=true;
  }
  if(W.gBeac?.m?.material?.fragmentShader){
   const m=W.gBeac.m.material;
   m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(vC.rgb,a);','gl_FragColor=vec4(vC.rgb,a*.58);');m.needsUpdate=true;
  }
  const baseFog=PHASE.map(([s,c])=>[s,new T.Color(c)]);
  const env=dressing(T,F,W,U);
  const signs=F.sc.children.find(o=>o.isMesh&&o.material?.map&&o.material?.isMeshBasicMaterial&&o.material?.vertexColors&&o.material.transparent&&o.material.blending===T.AdditiveBlending);
  const stats={...env,objects,U,baseFog,signs,alert:new T.Color(0x74344b),tunnel:new T.Color(0x273650),
   amber:new T.Color(0xffa758),cyan:new T.Color(0x5ca7ed)};
  W[ROOT_KEY]=stats;update(T,F,W,{s:0,t:0,alert:0},0);return stats;
 }
 function update(T,F,W,S,dt){
  const w=W?.[ROOT_KEY];if(!w||!S)return;
  const s=S.s||0,dusk=ramp(38,927,s),night=ramp(950,2175,s),tun=ramp(1370,1440,s)*(1.-ramp(2040,2100,s)),alarm=clamp(S.alert||0,0,1);
  w.U.uGrade.value.set(dusk,night,tun,alarm);
  W.sky.material.uniforms.uTime.value=S.t||0;
  if(F.sc.fog){
   const a=w.baseFog;let i=0;while(i<a.length-2&&s>a[i+1][0])i++;
   F.sc.fog.color.copy(a[i][1]).lerp(a[i+1][1],ramp(a[i][0],a[i+1][0],s)).lerp(w.tunnel,tun*.83).lerp(w.alert,alarm*.42);
   F.sc.fog.near=mix(mix(72,58,night),30,tun);
   F.sc.fog.far=mix(mix(610,422,night),212,tun);
  }
  for(const c of w.groups)c.group.visible=c.to>s-145&&c.from<s+720;
  if(w.signs)w.signs.material.opacity=mix(.58,.87,Math.max(dusk*.62,night));
  if(W.rain?.m?.material)W.rain.m.material.opacity=mix(.11,.23,night)*(1.-tun*.89);
  if(W.beams)for(const b of W.beams){if(b.m?.material)b.m.material.opacity=mix(.064,.30,night)*(1.-tun);}
  const index=Math.round((s-TUN0)/25);
  for(let k=0;k<4;k++){
   const i=index+k-1,q=TUN0+i*25,aa=i%2===0;
   if(q<TUN0-5||q>TUN1+6||tun<.002){w.U.pools.value[k].w=0;continue;}
   const p=pathAt(W,q,aa?-11.6:11.6,17.4);
   w.U.pools.value[k].set(p[0],p[1],p[2],tun*(aa?1.12:1.04));
   w.U.poolC.value[k].copy(aa?w.amber:w.cyan);
  }
 }
 function destroy(T,F,W){
  const w=W?.[ROOT_KEY];if(!w)return;
  for(const entry of w.groups)F.sc.remove(entry.group);
  for(const resource of w.resources)resource.dispose();
  W.sky?.material?.dispose();delete W[ROOT_KEY];
 }
 window.NEO157_WORLD=Object.freeze({build,update,destroy});
})();
;
/* Neo Alba architectural rebuild over native envelopes. No navigation or collisions are
   altered. Mode is reversible via ORION_03B_WORLD_ART=false before launch. */
(() => {
 'use strict';
 const mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),
   r=(a,b,s)=>{const t=clamp((s-a)/(b-a),0,1);return t*t*(3-2*t)},
   hash=i=>{const n=Math.sin(i*512.137+18.19)*43758.54;return n-Math.floor(n)};
 const KEY='_neo157Architecture';
 function path(T,W,s,off,y=0){const j=clamp(s|0,0,W.path.length-2),a=W.path[j],b=W.path[j+1],m=clamp(s-j,0,1),h=mix(a[2],b[2],m);return [mix(a[0],b[0],m)-Math.cos(h)*off,y,mix(a[1],b[1],m)+Math.sin(h)*off,h];}
 function raw(T,w,h,paint,repeat=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;return t;
 }
 function masonry(T,kind){
  const scheme=[['#6f8395','#4a6073','#20364b','#506c83','#83a9bf'],['#8e8a7f','#766e63','#46454b','#565760','#9d8b6a'],['#66828a','#38525d','#202d3f','#484f66','#7fa1a6']][kind];
  return raw(T,512,512,(g,w,h)=>{
   const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,scheme[0]);bg.addColorStop(.63,scheme[1]);bg.addColorStop(1,scheme[2]);
   g.fillStyle=bg;g.fillRect(0,0,w,h);
   const nr=kind===1?4:8,nc=kind===1?4:5,dx=w/nc,dy=h/nr;
   for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){
    const x=i*dx,y=j*dy,id=i+j*nc+kind*87,k=hash(id),lit=hash(id+81)>(kind===2?.76:.85);
    g.fillStyle=kind===1?'#504842':scheme[2];g.fillRect(x+4,y+2,dx-8,dy-8);
    const win=g.createLinearGradient(x,y,x+dx,y+dy);
    win.addColorStop(0,lit?(k>.58?'#7398a5':'#ac8960'):scheme[3]);
    win.addColorStop(.55,lit?(k>.58?'#91b0b3':'#ab8b6f'):scheme[2]);
    win.addColorStop(.83,lit?(k>.58?'#9cb6b6':'#b79271'):scheme[3]);
    win.addColorStop(1,scheme[2]);
    g.fillStyle=win;g.fillRect(x+8,y+5,dx-16,dy-17);
    g.fillStyle='rgba(10,19,29,.49)';g.fillRect(x+dx*.5,y+5,3,dy-17);
    if(kind===1){g.fillRect(x+8,y+dy*.49,dx-16,dy*.11);if(i%2===0)g.fillRect(x+dx*.5,y+5,8,dy-17);}
    g.fillStyle='rgba(202,214,220,.21)';g.fillRect(x+9,y+6,dx-19,2);
    g.fillStyle='rgba(11,24,34,.43)';g.fillRect(x,y+dy-5,dx,4);
   }
   for(let i=0;i<nc;i++){g.fillStyle='rgba(185,195,198,.22)';g.fillRect(i*dx+3,0,2,h);}
  },true);
 }
 function pav(T,kind){
  return raw(T,512,768,(g,w,h)=>{
   const outer=kind?'#586067':'#424843',matte=kind?'#605e58':'#555950';
   g.fillStyle=outer;g.fillRect(0,0,w,h);g.fillStyle=matte;g.fillRect(44,0,w-88,h);
   g.fillStyle='rgba(20,28,30,.19)';g.fillRect(45,0,7,h);g.fillRect(w-53,0,7,h);
   g.fillStyle=kind?'#a99673':'#a2aaab';g.fillRect(41,0,3,h);g.fillRect(w-44,0,3,h);
   if(kind){
    g.fillStyle='#817761';g.fillRect(73,0,5,h);g.fillRect(w-78,0,5,h);
    g.fillStyle='#b8aa8a';for(let i=0;i<4;i++){const y=53+i*192;g.fillRect(80,y,21,5);g.fillRect(w-101,y,21,5);}
   }else{
    g.fillStyle='#a5a18e';g.fillRect(w/2-2,28,4,125);g.fillRect(w/2-2,411,4,125);
   }
   if(kind)for(let y=16;y<h;y+=192){g.fillStyle='rgba(24,33,36,.08)';g.fillRect(43,y,w-86,2);}
   for(let i=0;i<480;i++){
    const x=hash(i+547)*w,y=hash(i+725)*h;
    g.fillStyle=i%3?'rgba(152,158,156,.062)':'rgba(24,33,35,.074)';g.fillRect(x,y,1+hash(i+666)*3,1+hash(i+886)*2);
   }
   for(const x of [19,w-25]){
    g.fillStyle='#313c44';for(let y=54;y<h;y+=192){g.fillRect(x,y,6,16);g.fillStyle='#3e4950';for(let i=1;i<4;i++)g.fillRect(x,y+i*4,6,1);g.fillStyle='#313c44';}
   }
   // Complete tunnel orientation comes from the original mesh UV, not from projection.
  },true);
 }
 function ductTex(T){
  return raw(T,512,512,(g,w,h)=>{
   const bs=g.createLinearGradient(0,0,0,h);bs.addColorStop(0,'#2f424d');bs.addColorStop(.43,'#506370');bs.addColorStop(1,'#364654');g.fillStyle=bs;g.fillRect(0,0,w,h);
   const col=['#546772','#465863','#53656f','#44545f'];
   for(let i=0;i<4;i++){const x=i*128;
    g.fillStyle=col[i];g.fillRect(x+3,158,121,247);
    g.fillStyle='#344651';g.fillRect(x+3,159,121,3);g.fillRect(x+3,401,121,4);
    g.fillStyle='#72868b';g.fillRect(x+4,164,1,234);
    g.fillStyle='#303d46';g.fillRect(x+57,344,22,6);
    for(const sy of [176,386]){g.fillStyle='#839292';g.fillRect(x+10,sy,2,2);g.fillRect(x+118,sy,2,2);}
   }
   g.fillStyle='#273943';g.fillRect(0,150,w,9);g.fillRect(0,407,w,11);
   g.fillStyle='#73979b';g.fillRect(0,151,w,3);
   g.fillStyle='#9e8c66';g.fillRect(0,48,w,5);g.fillRect(0,418,w,3);
   g.fillStyle='#6b777b';g.fillRect(0,495,w,7);
  },true);
 }
 function prism(T,type,kind){
  // Fuselage-like stepped roofs and chamfered corners, not flat textured cubes.
  const fac=type===0?[[-.5,.5,.5],[.49,.5,.5],[.51,.44,.44]]:
    type===1?[[-.5,.49,.5],[-.27,.49,.5],[-.26,.40,.45],[.30,.40,.45],[.44,.32,.35],[.5,.31,.34]]:
    type===2?[[-.5,.5,.5],[-.38,.5,.5],[-.36,.42,.41],[.26,.42,.41],[.28,.49,.49],[.44,.49,.49],[.50,.43,.43]]:
    [[-.5,.50,.5],[.34,.50,.5],[.41,.45,.45],[.50,.45,.45]];
  const pts=[],uv=[],colors=[],idx=[],rows=[];
  for(const [y,x,z] of fac){const c=(type===3?.055:.13)*Math.min(x,z);rows.push([[-x+c,y,-z],[x-c,y,-z],[x,y,-z+c],[x,y,z-c],[x-c,y,z],[-x+c,y,z],[-x,y,z-c],[-x,y,-z+c]]);}
  const quad=(p,st,tints)=>{
   const n=pts.length/3;
   for(let k=0;k<4;k++){pts.push(...p[k]);uv.push(...st[k]);const l=tints[k];colors.push(l*.96,l*.99,l);}
   idx.push(n,n+2,n+1,n,n+3,n+2);
  };
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<8;i++){
   const k=(i+1)%8,a=rows[j][i],b=rows[j][k],c=rows[j+1][k],d=rows[j+1][i],L=[.69,.67,.91,.86,1,.93,.76,.73][i],
    low=(.67+(a[1]+.5)*.24)*L,high=(.67+(d[1]+.5)*.24)*L,fl=kind===1?.83:1;
   quad([a,b,c,d],[[0,(a[1]+.5)*fl],[i%2?.13:1,(a[1]+.5)*fl],[i%2?.13:1,(c[1]+.5)*fl],[0,(d[1]+.5)*fl]],[low,low,high,high]);
  }
  const last=rows.at(-1),n=pts.length/3;pts.push(0,last[0][1],0);uv.push(.50,2.50);colors.push(.54,.56,.59);
  for(const a of last){pts.push(...a);uv.push(a[0]+.5,a[2]+2.5);colors.push(.61,.63,.66);}
  for(let i=0;i<8;i++)idx.push(n,n+1+(i+1)%8,n+1+i);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
 }
 function envelopes(mesh){
  const a=mesh.geometry.attributes.position,out=[];
  if(a.count%24)return out;
  for(let k=0;k<a.count;k+=24){
   const x0=a.getX(k),z0=a.getZ(k),x1=a.getX(k+1),z1=a.getZ(k+1),x2=a.getX(k+6),z2=a.getZ(k+6),y=a.getY(k+2);
   const d=Math.hypot(x1-x0,z1-z0),w=Math.hypot(x2-x1,z2-z1);
   if(a.getY(k)!==0||!(d>0&&w>0&&y>2))return [];
   out.push({x:(x0+x2)*.5,z:(z0+z2)*.5,d,w,y,h:Math.atan2(z1-z0,x0-x1)-Math.PI/2});
  }
  return out;
 }
 function batch(T,list,geo,mats){
  const m=new T.InstancedMesh(geo,mats,list.length),o=new T.Object3D(),c=new T.Color();
  list.forEach((v,i)=>{const [x,y,z,h,w,H,d,color]=v;o.position.set(x,y,z);o.rotation.set(0,h,0);o.scale.set(w,H,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(color));});
  m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere?.();m.castShadow=false;m.receiveShadow=false;return m;
 }
 function routeLights(T,W){
  // A discreet light family: single unbloomed thin edge/door-side light each service bay, and no glowing lane markers.
  const parts=[[],[],[]],o=(list,p,w,y,d,c)=>parts[list].push([p[0],p[1],p[2],p[3]-Math.PI/2,w,y,d,c]);
  for(let s=1426,i=0;s<2045;s+=31,i++){
   if(W.obs.some(q=>s+2>q.s0&&s-2<q.s1))continue;
   for(const side of [-1,1]){
    o(0,path(T,W,s,side*14.31,7.8),.9,14.4,1.08,0x4c6069);
    o(i%3===0?1:2,path(T,W,s+.32,side*13.72,10.6),.33,2.1,.09,0xffffff);
   }
  }
  return parts;
 }
 function pruneGhosts(mesh,bounds){
  if(!mesh)return 0;
  const g=mesh.geometry,a=g.attributes.position,key=(x,y,z)=>Math.round(x*125)+','+Math.round(y*125)+','+Math.round(z*125),pts=new Set();
  for(const set of bounds)for(const {x,z,y,w,d,h} of set){
   const f=[Math.cos(h),-Math.sin(h)],q=[Math.sin(h),Math.cos(h)];
   for(const [dy,l] of [[0,0],[.7,0],[-1.6,.25],[-1.15,.25]])
    for(const i of [-1,1])for(const j of [-1,1]){
     const u=i*(w+l)*.5,v=j*(d+l)*.5;
     pts.add(key(x+f[0]*u+q[0]*v,y+dy,z+f[1]*u+q[1]*v));
    }
  }
  const ids=[];let gone=0;
  for(let i=0;i<a.count;i+=6){
   let hits=0;
   for(let j=0;j<6;j++)if(pts.has(key(a.getX(i+j),a.getY(i+j),a.getZ(i+j))))hits++;
   if(hits>=5)gone++;else ids.push(i,i+1,i+2,i+3,i+4,i+5);
  }
  g.setIndex(ids);return gone;
 }
 function sectionAt(W,x,z){let pick=0,best=Infinity;for(let i=0;i<W.path.length;i+=7){const q=W.path[i],d=(q[0]-x)**2+(q[1]-z)**2;if(d<best){best=d;pick=i;}}return Math.floor(pick/340);}
 function split(list,groups,T,g,m){
  const sections=new Map();
  list.forEach(v=>{const k=v.pop();if(!sections.has(k))sections.set(k,[]);sections.get(k).push(v);});
  for(const [k,v] of sections)groups[k]?.add(batch(T,v,g,m));
 }
 function build(T,F,W){
  if(window.ORION_03B_WORLD_ART===false||!W?._neo157Art||W[KEY])return;
  const group=new T.Group();group.name='03B arquitectura modular, huella nativa';
  const base=W._neo157Art,objects=base.objects,fac=objects.filter(o=>o.role===1).slice(0,3),roofs=objects.find(o=>o.role===4);
  const bounds=fac.map(o=>envelopes(o.mesh));
  if(fac.length!==3||bounds.some(b=>!b.length))return;
  const clean=[];
  const tex=[0,1,2].map(n=>masonry(T,n));
  const loader=new T.TextureLoader();
  // Same facade art used on the earlier reviewed branch, now only on a restrained minority.
  const approved=loader.load(window.NEO157_ASSET?window.NEO157_ASSET('art/neo157/tex-city-facade.jpg'):'assets/v157/tex-facade-city.jpg',im=>{
   if(state.disposed)return;
   im.encoding=T.sRGBEncoding;im.anisotropy=4;im.wrapS=im.wrapT=T.RepeatWrapping;im.needsUpdate=true;
   matFaces[3].map=im;matFaces[3].needsUpdate=true;
  },undefined,()=>{});
  const basic=o=>{const m=new T.MeshBasicMaterial(o);clean.push(m);return m;};
  const matFaces=[tex[0],tex[2],tex[1],tex[2]].map((map,i)=>basic({color:[0xbec9cb,0xc0c7ca,0xe0d4bd,0xb1bfc9][i],map,vertexColors:true,side:T.DoubleSide}));
  const roof={color:new T.Color(0x9ca5a6)}, detail=basic({color:0x808d93}), foot=basic({color:0x4e5e65}),bright=basic({color:0x81b3bc}),amber=basic({color:0xbba27b});
  for(const m of matFaces){m.onBeforeCompile=shader=>{
   shader.uniforms.uNeo157Roof={value:roof.color};
   shader.fragmentShader='uniform vec3 uNeo157Roof;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(vUv.y>1.75)diffuseColor.rgb=uNeo157Roof;`);
  };m.customProgramCacheKey=()=> 'orion157-batch-facade-matte-roof';}
  const chapters=Array.from({length:Math.ceil(W.path.length/340)},(_,i)=>{
   const g=new T.Group();g.name='Neo Alba tramo '+i;group.add(g);return g;
  });
  const state={group,chapters,objects:[...fac.map(o=>o.mesh),roofs?.mesh].filter(Boolean),res:clean,matFaces,roof,detail,foot,bright,amber,tiles:[],disposed:false};
  const mergedRoof=objects.filter(o=>o.role===2).sort((a,b)=>b.mesh.geometry.attributes.position.count-a.mesh.geometry.attributes.position.count)[0]?.mesh;
  const trimmed=pruneGhosts(mergedRoof,bounds);
  const bodyParts=new Map(),add=(k,v)=>{if(!bodyParts.has(k))bodyParts.set(k,[]);bodyParts.get(k).push(v)};
  const shades=[0xc4d6db,0xb4c6cc,0xa5abb3,0xc5c6bc,0xc0a9a0,0xb1bbc1], acc=[], bases=[], air=[], zones=[];
  let id=0;
  bounds.forEach((B,original)=>B.forEach(({x,z,d,w,y,h})=>{
   const i=id++,zone=sectionAt(W,x,z),ind=original===2,variant=ind?3:i%5===3?0:i%3;
   const shade=ind?[0xd6c2a9,0xc4ceca,0xc8bcac][i%3]:shades[i%shades.length];
   const k=(!ind&&i%7===1)?3:original;
   add(k*4+variant,[x,y*.5,z,h,w,y,d,shade,zone]);
   bases.push([x,.88,z,h,w*1.012,1.76,d*1.012,0xc8d1d1,zone]);
   if(ind){
    // Larger roof equipment reads intentional in native cenital; confined to native roof bounds.
    const offs=Math.min(2,w*.16),hx=Math.cos(h)*offs,hz=-Math.sin(h)*offs;
    air.push([x-hx,y+.44,z-hz,h,w*.37,.85,d*.57,i%2?0xa9a89a:0xa3b7be,zone]);
    air.push([x-hx,y+.91,z-hz,h,w*.37,.13,d*.58,0xb1babb,zone]);
    if(i%3===1)air.push([x+hx,y+.45,z+hz,h,w*.17,.92,d*.51,0xc1ada0,zone]);
   }else{
    if(i%4===0)air.push([x,y+.64,z,h,w*.39,1.3,d*.51,0xbbc5c6,zone]);
    if(i%3!==0){
     for(const side of [-1,1]){
      const normal=h+Math.PI*.5,push=d*.50-.07,xx=x+side*Math.cos(normal)*push,zz=z-side*Math.sin(normal)*push;
      // A few restrained blade fins; main volume is sculpted and set back between them.
      acc.push([xx,y*.52,zz,h,w*.11,y*.82,.24,0x9babb0,zone]);
     }
    }
   }
  }));
  for(const [k,list] of bodyParts){
   const geo=prism(T,k%4,k/4|0);clean.push(geo);
   split(list,chapters,T,geo,matFaces[k/4|0]);
  }
  const box=new T.BoxGeometry(1,1,1);clean.push(box,...tex,approved);
  for(const [ls,m] of [[acc,detail],[bases,foot],[air,detail],...routeLights(T,W).map((a,i)=>[a,[detail,amber,bright][i]])]){
   if(!ls.length)continue;if(ls[0].length===8)ls.forEach(v=>v.push(sectionAt(W,v[0],v[2])));split(ls,chapters,T,box,m);
  }
  for(const o of state.objects)o.visible=false;
  // Hide only the inert billboard glow/reflection and airborne ambient decoration; dynamic combat pools remain.
  state.decal=F.sc.children.filter(o=>o.isMesh&&o.material?.polygonOffset&&o.material?.blending===T.AdditiveBlending);
  state.decal.forEach(o=>o.visible=false);
  for(const o of base.groups)o.group.visible=false;
  if(W.gBeac?.m)W.gBeac.m.visible=false;
  if(W.beac)W.beac.visible=false;
  if(W.rain?.m)W.rain.m.visible=false;
  if(W.beams)for(const b of W.beams)b.m.visible=false;
  const roadObjs=objects.filter(o=>o.role===0&&o.mesh.material.vertexColors).slice(0,2);
  roadObjs.forEach(({mesh},i)=>{
   const m=basic({map:pav(T,i),side:mesh.material.side,color:0xb0b9ba});
   clean.push(m.map);state.tiles.push({mesh,old:mesh.material,m});mesh.material=m;
  });
  const tunnel=objects.find(o=>o.role===3);
  if(tunnel){
   const m=basic({map:ductTex(T),side:T.DoubleSide,color:0xaaaaae});clean.push(m.map);
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float quay=fract(vUv.x/1.86+.015);
      float pool=1.-smoothstep(.025,.44,min(quay,1.-quay));
      vec3 warmth=mix(vec3(.015,.052,.082),vec3(.076,.043,.019),step(.65,fract(floor(vUv.x/1.86)/3.+.01)));
      diffuseColor.rgb+=warmth*pool*(.52+.48*sin(vUv.y*3.14159));`);
   };m.customProgramCacheKey=()=> 'orion157-authored-pool';
   state.tiles.push({mesh:tunnel.mesh,old:tunnel.mesh.material,m});tunnel.mesh.material=m;
  }
  W[KEY]=state;F.sc.add(group);state.stats={envelopes:id,visibleMaterials:matFaces.length,legacyPanelsRemoved:trimmed,collisionBuffersTouched:0};update(T,F,W,{s:0},0);return state.stats;
 }
 function update(T,F,W,S){
  const a=W?.[KEY];if(!a)return;
  const s=S.s||0,d=r(190,1220,s),n=r(1310,2180,s),t=r(1385,1450,s)*(1-r(2022,2100,s));
  const c=(m,day,night)=>m.color.set(day).lerp(tmp.set(night),n);
  const tmp=a.tmp||(a.tmp=new T.Color());
  for(let i=0;i<a.chapters.length;i++){a.chapters[i].visible=i*340<s+590&&(i+1)*340>s-240;}
  for(const g of W._neo157Art.groups)g.group.visible=false;
  if(W._neo157Art.signs)W._neo157Art.signs.material.opacity=mix(.17,.28,n)*(1-t*.4);
  if(W.gStat?.m?.material){const m=W.gStat.m.material;if(!m.userData.nArtQuiet){m.fragmentShader=m.fragmentShader.replace('a*mix(.20,.47,max(uNeoGrade.y,uNeoGrade.z))','a*mix(.072,.18,uNeoGrade.z)');m.userData.nArtQuiet=true;m.needsUpdate=true;}}
  for(let i=0;i<a.tiles.length;i++){
   const m=a.tiles[i].m;
   if(i===2)m.color.set(0xafb3b8).lerp(tmp.set(0x5c6d85),t*.68);
   else m.color.set(i?0xc1b9a8:0xd9cdb7).lerp(tmp.set(0xbdbfbc),d*.58).lerp(tmp.set(0x859cbf),n*.81);
  }
  a.matFaces.forEach((m,i)=>{
   m.color.set([0xd8c8a9,0xdcceba,0xe0d4bd,0xc7b99f][i]).lerp(tmp.set([0xc3d0d5,0xc1c9ca,0xe0d4bd,0xb1bfc9][i]),d).lerp(tmp.set([0x8292ae,0x899aa9,0xa09387,0x9da2ac][i]),n*.75);
  });
  c(a.roof,0x7d8c91,0x576a75);c(a.detail,0x929e9f,0x536d7c);c(a.foot,0x586365,0x465964);
  if(F.sc.fog){F.sc.fog.color.lerp(tmp.set(0xbea680),(1.-d)*.19);if(t>.08)F.sc.fog.color.lerp(tmp.set(0x253644),t*.66);}
 }
 function destroy(T,F,W){
  const a=W?.[KEY];if(!a)return;a.disposed=true;F.sc.remove(a.group);
  a.group.traverse(o=>o.dispose?.());
  a.tiles.forEach(o=>o.mesh.material=o.old);
  a.res.forEach(x=>x.dispose());delete W[KEY];
 }
 window.NEO157_WORLD_ART=Object.freeze({build,update,destroy});
})();
;
/* Neo Alba · architectural landmarks composited over selected native footprints.
   All footprints, lane width, road, authored hazards, and camera remain native. */
(() => {
 'use strict';
 const KEY='_neo157Atelier', clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),
   sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},
   hash=i=>{const f=Math.sin(93.714*i+15.37)*43758.546;return f-Math.floor(f)};
 function over(T,col,day,night){return {mat:T,col,day,night};}
 function facade(T){
  const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');
  const base=g.createLinearGradient(0,0,256,512);base.addColorStop(0,'#677f88');base.addColorStop(.4,'#405764');base.addColorStop(1,'#213744');g.fillStyle=base;g.fillRect(0,0,256,512);
  for(let y=0;y<8;y++)for(let x=0;x<5;x++){
   const j=y*5+x,l=hash(j),s=hash(j+50),cx=x*51.2,cy=y*64;
   g.fillStyle=l>.89?'#a5805d':l>.81?'#86a4a8':s>.6?'#4c6671':'#334c58';
   g.fillRect(cx+2,cy+3,47,51);
   g.fillStyle='rgba(156,173,170,.15)';g.fillRect(cx+4,cy+5,43,3);
  }
  g.fillStyle='#283b47';for(let j=0;j<9;j++)g.fillRect(0,64*j-1,256,2);
  for(let j=0;j<6;j++)g.fillRect(51.2*j-1,0,2,512);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;return t;
 }
 function bevel(T,kind){
  const cuts=[.11,.22,.38,.16],z=cuts[kind],q=[];
  // Body chamfer plus broken bevel catching directional sky. Mast remains level.
  for(const [Y,s] of [[-.5,.94],[-.44,1],[.40,1],[.5,.87]]){
   const b=.5*s,c=z*s;q.push([[-b+c,Y,-b],[b-c,Y,-b],[b,Y,-b+c],[b,Y,b-c],[b-c,Y,b],[-b+c,Y,b],[-b,Y,b-c],[-b,Y,-b+c]]);
  }
  const pos=[],uv=[],co=[],idx=[],rim=[.83,.77,1.08,1.0,1.15,.88,.71,.76];
  function quad(a,b,c,d,i){
   const n=pos.length/3,vals=[[a,0],[b,1],[c,1],[d,0]],fa=i%2?.34:1,up=[.80,.84,.99,1.13];
   for(const [p,x] of vals){pos.push(...p);uv.push(x*fa,p[1]+.5);const l=rim[i]*(p[1]>.41?1.12:p[1]<-.42? .68:.92);co.push(l*.99,l,l*.995);}
   idx.push(n,n+2,n+1,n,n+3,n+2);
  }
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){const k=(i+1)%8;quad(q[j][i],q[j][k],q[j+1][k],q[j+1][i],i);}
  for(let i=0;i<8;i++){
   const j=(i+1)%8,n=pos.length/3;pos.push(...q[3][i],0,.5,0,...q[3][j]);uv.push(.01,.02,.02,.02,.03,.02);co.push(1.09,1.13,1.17,1.10,1.14,1.17,1.09,1.13,1.17);idx.push(n,n+1,n+2);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(co,3));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 function prismRoof(T){
  // Industrial north-light sawtooth. Sloped skin and tucked glass monitor, not simple cuboids.
  const g=new T.BufferGeometry(),a=[[-.5,-.5],[-.44,-.15],[.19,.47],[.39,.47],[.45,-.5]],p=[],i=[],c=[];
  function face(A,B,C,D,h){const n=p.length/3;p.push(...A,...B,...C,...D);for(let j=0;j<4;j++)c.push(h,h,h);i.push(n,n+1,n+2,n,n+2,n+3);}
  for(let j=0;j<a.length;j++){const [x,y]=a[j],[xx,yy]=a[(j+1)%a.length],l=j===2?1.15:j===3?.67:j===1?.96:.81;face([x,y,-.5],[x,y,.5],[xx,yy,.5],[xx,yy,-.5],l);}
  for(const z of [-.5,.5])for(let j=1;j<a.length-1;j++){
   const n=p.length/3;p.push(...a[0],z,...a[j],z,...a[j+1],z);c.push(.8,.81,.82,.8,.81,.82,.8,.81,.82);i.push(n,n+1,n+2);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();return g;
 }
 function centerAt(W,x,z){let pick=0,best=Infinity;for(let i=0;i<W.path.length;i+=19){const v=W.path[i],dd=(x-v[0])**2+(z-v[1])**2;if(dd<best){best=dd;pick=i;}}
  for(let i=Math.max(0,pick-19),n=Math.min(W.path.length,pick+19);i<n;i++){const v=W.path[i],dd=(x-v[0])**2+(z-v[1])**2;if(dd<best){best=dd;pick=i;}}
  const p=W.path[pick];return {s:pick,dist:Math.sqrt(best),side:Math.sign((z-p[1])*Math.sin(p[2])-(x-p[0])*Math.cos(p[2]))};
 }
 function identify(T,W,a){
  const marks=new Map(),assets=[],sample=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3(),e=new T.Euler();
  a.group.traverse(m=>{
   if(!m.isInstancedMesh||!m.geometry.attributes.color||m.count===0)return;
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,sample);sample.decompose(v,q,sc);if(sc.y<8||Math.abs(v.y-sc.y*.5)>.02)continue;
    const c=centerAt(W,v.x,v.z),ind=c.s>=655&&c.s<1325;
    if(c.s>1338&&c.s<2082||c.dist>58||c.dist<23||!c.side)continue;
    e.setFromQuaternion(q,'YXZ');
    const card={...c,x:v.x,z:v.z,h:e.y,w:sc.x,d:sc.z,H:sc.y,ind,m,i};
    const stride=ind?43:c.s<670?86:135;
    const slot=(ind?Math.floor((c.s-655)/stride):Math.floor(c.s/stride))+':'+c.side+':'+(ind?'i':'c');
    const score=Math.abs(c.dist-(ind?30:31))+(ind?2:Math.abs(sc.y-46)*.064)+Math.abs((c.s%stride)-stride*.48)*.09;
    if(!marks.has(slot)||marks.get(slot).score>score)marks.set(slot,{card,score});
   }
  });
  for(const {card} of marks.values())assets.push(card);
  return assets.sort((a,b)=>a.s-b.s);
 }
 function build(T,F,W){
  const a=W?._neo157Architecture;if(!a||W[KEY]||window.ORION_03B_WORLD_ATELIER===false)return;
  const sel=identify(T,W,a);if(!sel.length)return;
  const groups=[],r=new T.Group();r.name='Neo Alba · Atlas de Arquitectura';
  const palettes=[
   [0x8e8272,0x606f7d], // concrete
   [0xa6a198,0x657482], // limestone
   [0x6a6b63,0x4c6069], // dark foundation
   [0xc0c0b3,0x8195a3], // tinted glass
   [0x5c6e78,0x566a7f], // steel
   [0xa48161,0x776a63], // chimney clay
   [0x778477,0x596e70], // roof gardens
   [0x88796b,0x60727e], // zinc roof
   [0x7d8f93,0x6a8292], // radiator
  ];
  const tx=facade(T), materials=palettes.map((v,i)=>new T.MeshBasicMaterial({color:v[0],map:i===3?tx:null,vertexColors:true,side:T.DoubleSide}));
  const geo=[0,1,2,3].map(x=>bevel(T,x));geo.push(new T.BoxGeometry(1,1,1),prismRoof(T),new T.CylinderGeometry(.45,.5,1,10,1));
  for(const g of geo)if(!g.attributes.color){const c=new Float32Array(g.attributes.position.count*3).fill(1);const no=g.attributes.normal;for(let i=0;i<c.length/3;i++){const l=.83+.19*Math.max(0,no.getY(i))+.06*no.getX(i)+.08*no.getZ(i);c[3*i]=l*.98;c[3*i+1]=l;c[3*i+2]=l;}g.setAttribute('color',new T.BufferAttribute(c,3));}
  const mats=new Map(),orig=[],make=(zone,mesh,mat,sp)=>{
   const key=zone+':'+mesh+':'+mat;if(!mats.has(key))mats.set(key,{zone,mesh,mat,list:[]});mats.get(key).list.push(sp);
  };
  const involved=new Map(),parts={civic:0,forum:0,exchange:0,foundry:0};
  for(const b of sel){
   const z=Math.floor(b.s/340),X=Math.cos(b.h),Z=-Math.sin(b.h),U=Math.sin(b.h),V=Math.cos(b.h),seed=hash(b.s*17+b.side),m=seed>.6?1:0;
   if(!involved.has(b.m))involved.set(b.m,new Set());involved.get(b.m).add(b.i);
   const p=(shape,k,u,y,v,w,H,d,rot=0)=>{
    if(Math.min(w,H,d)<=0)return;
    make(z,shape,k,[b.x+X*u+U*v,y,b.z+Z*u+V*v,b.h+rot,w,H,d]);
   };
   const {w,d,H}=b;
   // Foundation and shadow-catcher are inside the actual old outer envelope.
   p(0,2,0,H*.07,0,w*.99,H*.14,d*.998);
   if(b.ind){
    parts.foundry++;
    const roof=Math.max(2,H*.18);
    p(3,0,0,(H-roof)*.5,0,w*.96,H-roof,d*.94);
    p(4,4,0,H*.36,0,w*.955,H*.21,d*.952);
    p(4,3,0,H*.40,0,w*.947,H*.13,d*.963);
    for(const side of [-1,1]){
     p(4,2,side*w*.42,H*.46,0,.37,H*.66,d*.87);
     const v=side*d*.436;
     for(let q=0;q<3;q++){
      const u=(q-1)*w*.27,sl=q%2===0?.37:-.37;
      p(4,4,u,H*.36,v,.18,H*.44,.19,sl);
     }
    }
    const N=w>13?4:3;
    for(let i=0;i<N;i++){const u=(i+.5-N/2)*w*.86/N;
     p(5,7,u,H-roof*.50,0,w*.85/N,roof,d*.89);
     p(4,4,u+w*.19/N,H-roof*.34,0,w*.073/N,roof*.16,d*.84);
    }
    // Rounded extraction ducts read from the natural top camera, with bell joints and restrained contrast.
    const u=-w*.33,v=d*.26;
    p(6,4,u,H-.37,v,w*.095,1.38,d*.095);
    p(6,8,u,H+.28,v,w*.12,.13,d*.12);
    p(6,5,w*.31,H-1.42,-d*.29,w*.074,2.38,d*.073);
    p(4,8,-w*.31,H-1.0,-d*.27,w*.22,.25,d*.36);
    p(4,4,-w*.31,H-.83,-d*.27,w*.17,.10,d*.29);
   }else if(seed<.34){
    parts.civic++;
    const sl=b.side===1?-1:1;
    p(1,m,0,H*.215,0,w*.97,H*.41,d*.94);
    p(0,m,sl*w*.092,H*.46,d*.04,w*.78,H*.38,d*.78);
    p(1,1,-sl*w*.026,H*.71,-d*.059,w*.70,H*.38,d*.70);
    for(const zc of [-1,1]){
     p(4,3,-sl*w*.023,H*.689,d*(zc*.353-.059),w*.447,H*.064,.09);
     p(4,3,sl*w*.071,H*.55,d*(zc*.392+.04),w*.59,H*.053,.09);
    }
    p(0,1,-sl*w*.069,H*.915,-d*.09,w*.54,H*.17,d*.55);
    for(const [Y,a,v] of [[.35,.90,.02],[.60,.70,.04],[.78,.53,.06]]){
     p(4,2,-sl*w*v,H*Y,d*.042,w*a,H*.075,d*(a+.06));
     p(4,3,-sl*w*v,H*(Y+.009),d*.042,w*a*.99,H*.038,d*(a+.062));
    }
    p(3,6,sl*w*.32,H*.437,d*.12,w*.15,.22,d*.40);
    p(3,6,-sl*w*.09,H*.901,d*.218,w*.31,.22,d*.077);
    p(4,4,-sl*w*.08,H-.44,-d*.12,w*.23,.40,d*.24);
   }else if(seed<.68){
    parts.exchange++;
    const cap=(seed-.50)*.5;
    p(2,3,0,H*.46,0,w*.86,H*.70,d*.88);
    p(2,3,-w*.031,H*.795,-d*.01,w*.74,H*.36,d*.71);
    for(const side of [-1,1]){
     p(1,4,side*w*.405,H*.433,-d*.045,w*.14,H*.73,d*.27);
     p(1,4,side*w*.20,H*.48,d*.399,w*.18,H*.82,d*.141);
    }
    p(2,4,-w*.035,H*.918,-d*.032,w*.69,H*.165,d*.66);
    p(2,3,-w*.035,H*.952,-d*.032,w*.51,H*.072,d*.48);
    p(4,1,cap*w,H*.71,-d*.007,w*.82,H*.018,d*.781);
   }else{
    parts.forum++;
    p(0,3,-w*.18,H*.47,0,w*.53,H*.74,d*.77);
    p(2,3,w*.14,H*.59,-d*.091,w*.63,H*.82,d*.70);
    p(1,0,-w*.076,H*.30,-d*.074,w*.84,H*.33,d*.83);
    p(1,4,w*.13,H*.84,-d*.085,w*.66,H*.11,d*.69);
    p(2,7,w*.145,H*.947,-d*.085,w*.63,H*.103,d*.63);
    p(1,0,-w*.335,H*.62,d*.01,w*.252,H*.49,d*.75);
    for(const off of [-1,1])p(4,1,-w*.08,H*.32,off*d*.43,w*.65,H*.055,.30);
   }
  }
  const v=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3(),sample=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
  // Remove only the competing shell and details anchored in the same footprint.
  const bins=new Map();
  for(const b of sel){const k=Math.floor(b.x/32)+':'+Math.floor(b.z/32);if(!bins.has(k))bins.set(k,[]);bins.get(k).push({...b,c:Math.cos(b.h),s0:Math.sin(b.h)});}
  a.group.traverse(m=>{
   if(!m.isInstancedMesh||m.geometry.attributes.color)return;
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,sample);v.setFromMatrixPosition(sample);const cx=Math.floor(v.x/32),cz=Math.floor(v.z/32);let hide=false;
    for(let j=-1;j<=1&&!hide;j++)for(let k=-1;k<=1&&!hide;k++){
     const around=bins.get((cx+j)+':'+(cz+k));if(!around)continue;
     hide=around.some(b=>{
      const dx=v.x-b.x,dz=v.z-b.z;return (v.y<2||Math.abs(v.y-b.H)<4||Math.abs(v.y-b.H*.52)<.02)&&Math.abs(dx*b.c-dz*b.s0)<b.w*.52&&Math.abs(dx*b.s0+dz*b.c)<b.d*.52;
     });
    }
    if(hide){if(!involved.has(m))involved.set(m,new Set());involved.get(m).add(i);}
   }
  });
  for(const [m,indices] of involved){
   for(const i of indices){m.getMatrixAt(i,sample);orig.push([m,i,sample.clone()]);m.setMatrixAt(i,zero);}
   m.instanceMatrix.needsUpdate=true;
  }
  const merged=new Map(), dummy=new T.Object3D(), N=new T.Matrix3(),colors=['wall','wall','dark','window','metal','accent','dark','roof','metal'];
  for(const {zone,mesh,mat,list} of mats.values()){
   const key=zone+':'+mat;if(!merged.has(key))merged.set(key,{zone,mat,p:[],n:[],c:[],u:[],i:[]});
   const z=merged.get(key),g=geo[mesh],gp=g.attributes.position,gn=g.attributes.normal,gc=g.attributes.color,gu=g.attributes.uv;
   for(const a of list){
    dummy.position.set(a[0],a[1],a[2]);dummy.rotation.set(0,a[3],0);dummy.scale.set(a[4],a[5],a[6]);dummy.updateMatrix();N.getNormalMatrix(dummy.matrix);
    const start=z.p.length/3;
    for(let i=0;i<gp.count;i++){
     v.fromBufferAttribute(gp,i).applyMatrix4(dummy.matrix);z.p.push(v.x,v.y,v.z);
     v.fromBufferAttribute(gn,i).applyMatrix3(N).normalize();z.n.push(v.x,v.y,v.z);
     z.c.push(gc.getX(i),gc.getY(i),gc.getZ(i));z.u.push(gu?.getX(i)||0,gu?.getY(i)||0);
    }
    for(let i=0;i<g.index.count;i++)z.i.push(start+g.index.getX(i));
   }
  }
  for(const {zone,mat,p,n,c,u,i} of merged.values()){
   if(!groups[zone]){groups[zone]=new T.Group();groups[zone].name='Atelier castellum '+zone;r.add(groups[zone]);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeBoundingSphere();geo.push(g);
   const item=new T.Mesh(g,materials[mat]);item.userData.neoAtelierRole=colors[mat];groups[zone].add(item);
  }
  F.sc.add(r);
  const stats={landmarks:sel.length,variants:parts,maskedScenery:orig.length};
  W[KEY]={r,groups,materials,geo,tx,orig,palettes,shade:new T.Color(),stats};
  update(T,F,W,{s:0});
  return stats;
 }
 function update(T,F,W,S){
  const a=W?.[KEY];if(!a)return;
  const s=S.s||0,d=sm(300,1060,s),n=sm(1800,2320,s),t=sm(1411,1460,s)*(1-sm(2045,2080,s));
  for(let i=0;i<a.groups.length;i++){let g=a.groups[i];if(g)g.visible=i*340<s+555&&(i+1)*340>s-240&&t<.96;}
  a.materials.forEach((m,i)=>{
   const [day,night]=a.palettes[i];m.color.set(day).lerp(a.shade.set(0x9a8b81),d*.16).lerp(a.shade.set(night),n*.86);
  });
 }
 function destroy(T,F,W){
  const a=W?.[KEY];if(!a)return;
  for(const [m,i,matrix] of a.orig){m.setMatrixAt(i,matrix);m.instanceMatrix.needsUpdate=true;}
  F.sc.remove(a.r);a.r.traverse(m=>m.dispose?.());a.geo.forEach(o=>o.dispose());a.materials.forEach(o=>o.dispose());a.tx.dispose();delete W[KEY];
 }
 window.NEO157_WORLD_ATELIER=Object.freeze({build,update,destroy});
})();
;
/* Neo Alba · Modular city made from the supplied cyberpunk_skyscraper.glb.
 * Visual only: no route, hitboxes, cameras, RNG, flight, or cockpit changes. */
(() => {
 'use strict';
 const path='assets/v157/neo/kit.glb';
 const atlasPath='assets/v157/neo/fachadas.jpg';
 const kinds=['Original','Escalonada','Aguja','Bastion','Alero'];
 const active=new WeakMap(), B=104;
 const ease=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
 const hash=(k)=>{let x=Math.imul(k^0x688aff1d,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;};
 const counts=o=>o.geometry.index.count/3;
 const sceneAsset=T=>new Promise((resolve,reject)=>{
  const go=()=>new T.GLTFLoader().load(window.NEO157_ASSET?window.NEO157_ASSET(path):path,resolve,undefined,reject);
  if(T.GLTFLoader){go();return;}
  const sc=document.createElement('script');sc.src='assets/v178/gltf-loader.js';sc.onload=go;sc.onerror=()=>reject(new Error('gltf-loader'));document.head.appendChild(sc);
 });
 function release(root,keep=false){
  const geometry=new Set(),materials=new Set(),textures=new Set();
  root.traverse(o=>{if(o.geometry&&!keep)geometry.add(o.geometry);if(o.material)materials.add(o.material);});
  for(const m of materials){for(const x of Object.values(m))if(x?.isTexture)textures.add(x);m.dispose();}
  for(const t of textures){t.dispose();if(t.image?.close)t.image.close();}
  for(const g of geometry)g.dispose();
 }
 function surface(T,phase,index,atlas){
  const m=new T.MeshBasicMaterial({side:T.DoubleSide});
  m.onBeforeCompile=s=>{
   s.uniforms.neoKitDay=phase;s.uniforms.neoKitAtlas={value:atlas};
   const codes=profiles.map((a,k)=>a.slice(1).map((b,j)=>{
    const l=a[j],n=x=>Number(x).toFixed(5);
    const v=x=>'vec3('+x.slice(1).map(n).join(',')+')';
    return `if(v<${n(k+.5)}&&z<=${n(b[0])})return mix(${v(l)},${v(b)},clamp((z-${n(l[0])})/${n(b[0]-l[0])},0.,1.));`;
   }).join('')).join('');
   const pre=index===5?'':`attribute float kitType; vec3 cutKit(float v,float z){${codes}return vec3(1.,1.,0.);}`;
   s.vertexShader=pre+'\nvarying vec3 vKitWorld;\nvarying vec3 vKitLocal;\nvarying vec2 vKitUV;\n'+s.vertexShader.replace('#include <project_vertex>',`
    ${index===5?'':`vec3 shape=cutKit(kitType,clamp(position.y,0.,1.));transformed.x=position.x*shape.x+shape.z;transformed.z=position.z*shape.y;`}
    vKitLocal=position;vKitUV=uv;vKitWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`);
   s.fragmentShader=`uniform vec2 neoKitDay;
    varying vec3 vKitWorld; varying vec3 vKitLocal; varying vec2 vKitUV; uniform sampler2D neoKitAtlas;
    #include <common>`+'\n'+s.fragmentShader.replace('#include <common>','').replace('#include <output_fragment>',`
     vec3 n=normalize(cross(dFdx(vKitWorld),dFdy(vKitWorld)));
     if (!gl_FrontFacing) n=-n;
     float sun=clamp(dot(n,normalize(vec3(-.69,.67,.40))),0.,1.);
     float az=abs(n.x)*.71+abs(n.z)*.29;
     float top=max(n.y,0.);
     float base=smoothstep(.00,.32,vKitLocal.y);
     float foot=mix(.59,1.04,base);
     float dusk=neoKitDay.x, night=neoKitDay.y;
     vec3 pm=vec3(1.16,1.04,.89);
     vec3 am=vec3(.88,1.03,1.13);
     vec3 midnight=vec3(.44,.67,1.05);
     vec3 sky=mix(am,pm,dusk*.68);
     float led=0.17+.59*night+.19*dusk;
     ${index===5?`vec3 detail=texture2D(neoKitAtlas,vKitUV).rgb;
        float windowMask=smoothstep(.22,.69,detail.b), glow=smoothstep(.28,.80,detail.g);
        float reflected=pow(1.-abs(dot(n,normalize(cameraPosition-vKitWorld))),3.);
        vec3 shell=outgoingLight*mix(sky*(.42+.69*sun+.24*top+.20*az),midnight*(.60+.41*top+.18*az),night)*foot;
        vec3 glazing=mix(vec3(.24,.38,.45),vec3(.11,.18,.28),night)*(.57+.82*reflected)*foot;
        float belt=smoothstep(.04,.12,fract(vKitUV.y*63.1));
        float crown=max(n.y,0.);
        float rib=abs(vKitLocal.x)>.34||abs(vKitLocal.z)>.34?1.:0.;
        vec3 surface=shell*(.15+.93*detail.r)*mix(.64+.36*belt,1.,crown);
        outgoingLight=mix(surface,glazing,windowMask*.81);
        outgoingLight+=surface*(rib*.13+crown*.13)*smoothstep(.41,.78,detail.r);
        outgoingLight+=glow*(.10+.56*night+.11*dusk)*mix(vec3(.28,.53,.58),vec3(.56,.30,.15),mod(vKitUV.x*3.,1.)*.66);`:
       index===0?`outgoingLight*=mix(sky*(.53+.66*sun+.21*top+.09*az),midnight*(.66+.36*top+.19*az),night)*foot;`:
       index===2?`float fres=pow(1.-abs(dot(n,normalize(cameraPosition-vKitWorld))),3.);
         outgoingLight*=mix(vec3(.71,.95,1.07)*(.54+1.24*fres+.32*sun),vec3(.36,.58,.84)*(.45+.93*fres+.28*top),night)*foot;`:
       index===1?`outgoingLight*=led*(.84+.16*abs(n.y));`:
       index===3?`outgoingLight*=led*1.14;`:`outgoingLight*=.22+.58*night;`}
     #include <output_fragment>`);
  };
  m.customProgramCacheKey=()=> 'neo-city-panels-r1-'+index; return m;
 }
 function nearPath(W,x,z){
  const p=W.path;let best=Infinity,idx=0;
  const test=i=>{const dd=(p[i][0]-x)**2+(p[i][1]-z)**2;if(dd<best){best=dd;idx=i;}};
  for(let i=0;i<p.length;i+=9)test(i);
  for(let i=Math.max(0,idx-9),b=Math.min(idx+10,p.length);i<b;i++)test(i);
  const a=p[idx],side=Math.sign((z-a[1])*Math.sin(a[2])-(x-a[0])*Math.cos(a[2]));
  return {s:idx,distance:Math.sqrt(best),side};
 }
 function compact(m,kills){
  const old=m.count,mat=m.instanceMatrix.array,col=m.instanceColor?.array;
  const backup={m,old,mat:mat.slice(0,old*16),col:col?.slice(0,old*3)};
  let j=0;
  for(let i=0;i<old;i++)if(!kills.has(i)){
   mat.copyWithin(j*16,i*16,i*16+16);
   col?.copyWithin(j*3,i*3,i*3+3);j++;
  }
  m.count=j;m.instanceMatrix.needsUpdate=true;if(col)m.instanceColor.needsUpdate=true;
  return backup;
 }
 function restore({m,old,mat,col}){
  m.count=old;m.instanceMatrix.array.set(mat);m.instanceMatrix.needsUpdate=true;
  if(col){m.instanceColor.array.set(col);m.instanceColor.needsUpdate=true;}
 }
 const profiles=[
  [[0,1,1,0],[1,1,1,0]],
  [[0,1,1,0],[.35,1,1,0],[.46,.79,.90,-.045],[.63,.77,.89,-.052],[.79,.62,.75,-.10],[1,.49,.63,-.13]],
  [[0,.94,.94,0],[.18,.94,.94,0],[.31,.61,.69,.018],[.74,.59,.65,.025],[.88,.44,.51,.025],[1,.35,.42,.02]],
  [[0,.93,.95,0],[.35,.91,.93,0],[.55,.99,.97,0],[.76,1,1,0],[.90,.77,.87,.02],[1,.59,.69,.02]],
  [[0,1,1,0],[.16,1,1,0],[.34,.87,.89,.06],[.62,.67,.95,.16],[.79,.63,.94,.17],[1,.54,.73,.11]]
 ];
 function profile(k,y){
  const a=profiles[k];for(let i=1;i<a.length;i++)if(y<=a[i][0]+1e-8){
   const u=a[i-1],v=a[i],m=(y-u[0])/(v[0]-u[0]);return [1,2,3].map(q=>u[q]+(v[q]-u[q])*m);
  }return a.at(-1).slice(1);
 }
 function baseProxy(T,variant){
  // Height and roof sections sampled from the source mesh. No open or decimated facade triangles.
  const contour=[
   [0,.48,.47,-.01,.00,.055],[.022,.49,.46,-.01,.00,.051],[.115,.46,.44,-.015,.00,.061],
   [.17,.468,.472,.004,-.007,.064],[.294,.456,.472,.004,-.007,.079],[.37,.409,.45,.013,.004,.079],
   [.53,.429,.452,.012,.002,.071],[.61,.408,.411,-.014,.015,.076],[.76,.41,.436,.021,-.011,.089],
   [.83,.355,.425,.014,-.008,.081],[.872,.325,.378,-.012,-.014,.065]
  ];
  const p=[],uv=[],ix=[];
  const warp=(x,y,z)=>{const [w,d,o]=profile(variant,y);return [x*w+o,y,z*d];};
  const vertex=(X,i)=>{
   const [x,y,z]=X, C=Math.min(1,Math.max(0,i===0||i===1||i===4?x+.5:z+.5)),E=i===4?z+.5:y;
   p.push(...warp(x,y,z));uv.push(((i%3)*384+5+C*374)/1152,1-((i/3|0)*384+5+(1-E)*374)/768);
  };
  function shell(rows){
   const ring=rows.map(([y,w,d,cx,cz,a])=>[[-w+a,y,-d],[w-a,y,-d],[w,y,-d+a],[w,y,d-a],[w-a,y,d],[-w+a,y,d],[-w,y,d-a],[-w,y,-d+a]].map(([x,h,z])=>[x+cx,h,z+cz]));
   const order=[1,2,2,0,0,3,3,1];
   for(let j=1;j<ring.length;j++)for(let i=0;i<8;i++){
    const n=p.length/3, q=(i+1)%8;
    for(const a of [ring[j-1][i],ring[j-1][q],ring[j][q],ring[j][i]])vertex(a,order[i]);
    ix.push(n,n+3,n+1,n+1,n+3,n+2);
   }
   const roof=ring.at(-1), y=roof[0][1],cx=rows.at(-1)[3],cz=rows.at(-1)[4];
   for(let i=0;i<8;i++){
    const n=p.length/3;for(const a of [[cx,y,cz],roof[(i+1)%8],roof[i]])vertex(a,4);ix.push(n,n+1,n+2);
   }
  }
  const terraced=[];
  contour.forEach((v,i)=>{
   if(i>1){
    const from=contour[i-1];
    if(v[0]-from[0]>.036)terraced.push([v[0]-.022,...from.slice(1)]);
   }
   terraced.push(v);
  });
  shell(terraced);
  // Projecting service crowns taken from the source's stepped metal cornices.
  for(const [at,j] of [[.171,2],[.376,4],[.773,8]]){
   const f=contour[j]; const ww=Math.min(.495,f[1]+.018),dd=Math.min(.493,f[2]+.018);
   shell([[at-.006,ww-.015,dd-.013,f[3]*.28,f[4]*.28,.070],[at,ww,dd,f[3]*.28,f[4]*.28,.072],[at+.012,ww,dd,f[3]*.28,f[4]*.28,.072],[at+.016,ww-.022,dd-.023,f[3]*.28,f[4]*.28,.068]]);
  }
  shell([[.867,.080,.067,.017,-.12,.012],[.917,.057,.044,.024,-.112,.008],[.982,.020,.023,.024,-.112,.006],[.998,.006,.008,.024,-.112,.003]]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 function collection(T,root){
  const g=root.getObjectByName('NEAR_Original'), exact=[];
  if(!g)throw new Error('No se encontró el GLB original');
  g.traverse(o=>{
   if(!o.isMesh)return;
   const i=Number(o.name.split('_').at(-1));
   if(!Number.isInteger(i)||i<0||i>4||!o.geometry.index)throw new Error('Pieza de variante no válida');
   o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox;
   if(min.y<-.01||max.y>1.015||Math.max(Math.abs(min.x),Math.abs(max.x),Math.abs(min.z),Math.abs(max.z))>.512)throw new Error('Fuera de la huella de seguridad');
   exact.push({i,g:o.geometry,tri:counts(o)});
  });
  if(exact.length!==5)throw new Error('Pieza ausente');
  return {NEAR:exact,FAR:kinds.map((_,i)=>{const g=baseProxy(T,i);return [{i:5,g,tri:g.index.count/3}];})};
 }
 function build(T,F,W,data,atlas){
  const a=W._neo157Architecture;
  if(!a)throw new Error('Arquitectura de base no disponible');
  const models=collection(T,data.scene);
  const root=new T.Group();root.name='Neo Alba · Array modular del GLB';
  const phase={value:new T.Vector2()},materials=Array.from({length:6},(_,i)=>surface(T,phase,i,atlas));
  const chunks=new Map(),lots=[],hide=new Map(),bins=new Map(),temp=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3(),E=new T.Euler();
  const footprints=['Escalonada','Alero','Bastion','Original','Aguja'];
  function remove(m,i){if(!hide.has(m))hide.set(m,new Set());hide.get(m).add(i);}
  const hist=Object.fromEntries(kinds.map(k=>[k,0]));
  for(const chapter of a.chapters)for(const m of chapter.children){
   if(!m.isInstancedMesh||!a.matFaces.includes(m.material))continue;
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,temp);temp.decompose(v,q,sc);
    const loc=nearPath(W,v.x,v.z),ind=loc.s>=654&&loc.s<=1339;
    if(!loc.side||loc.distance<18||loc.distance>122||(loc.s>=1380&&loc.s<=2090)||sc.y<4.7||Math.min(sc.x,sc.z)<2.5)continue;
    const seed=hash(Math.round(v.x*21+v.z*63+sc.y*173)),n=(seed>>>9)%100;
    const type=ind?(n<51?3:n<80?4:n<94?1:0):kinds.indexOf(footprints[(seed>>>4)%footprints.length]);
    const quarter=(sc.x>sc.z?0:1)+((seed&4)?2:0);
    E.setFromQuaternion(q,'YXZ');
    const card={x:v.x,z:v.z,h:E.y,w:sc.x,d:sc.z,H:sc.y,type,s:loc.s,side:loc.side,distance:loc.distance,seed,quarter};
    card.block=Math.floor(card.s/B);lots.push(card);hist[kinds[type]]++;remove(m,i);
    const key=Math.floor(v.x/24)+':'+Math.floor(v.z/24);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push({...card,c:Math.cos(E.y),sn:Math.sin(E.y)});
   }
  }
  if(lots.length<20||Object.values(hist).some(n=>!n))throw new Error('Array de solares incompleto');
  for(const chapter of a.chapters)for(const m of chapter.children){
   if(!m.isInstancedMesh||m.material!==a.detail)continue;
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,temp);v.setFromMatrixPosition(temp);if(v.y<2)continue;
    const cx=Math.floor(v.x/24),cz=Math.floor(v.z/24);let drop=false;
    for(let dx=-1;dx<=1&&!drop;dx++)for(let dz=-1;dz<=1&&!drop;dz++)
     drop=!!bins.get((cx+dx)+':'+(cz+dz))?.some(b=>{
      const x=v.x-b.x,z=v.z-b.z;
      return (Math.abs(v.y-b.H)<1.9||Math.abs(v.y-b.H*.52)<.02)&&Math.abs(x*b.c-z*b.sn)<b.w*.52&&Math.abs(x*b.sn+z*b.c)<b.d*.52;
     });
    if(drop)remove(m,i);
   }
  }
  // Put high-detail meshes only at the principal frontage; all other placements retain the same shape with the distant LOD.
  const fronts=new Map();
  for(const b of lots)if(b.distance<39){
   const k=Math.floor(b.s/104)+':'+b.side;
   const rank=Math.abs(b.distance-21)*1.12+Math.abs(b.s%104-64)*.101+(b.seed%17)*.055;
   if(!fronts.has(k)||fronts.get(k).rank>rank)fronts.set(k,{b,rank});
  }
  for(const {b} of fronts.values())b.front=true;
  const bySlot=new Map();
  for(const b of lots){
   const key=b.block+':'+b.type+':'+(b.front?1:0);
   if(!bySlot.has(key))bySlot.set(key,{block:b.block,type:b.type,front:b.front,placements:[]});
   bySlot.get(key).placements.push(b);
  }
  const dummy=new T.Object3D(),color=new T.Color(),wrapped=[];
  function layer(g,tier,type,list){
   let tris=0;
   for(const p of (tier==='NEAR'?models.NEAR:models.FAR[type])){
    let g0=p.g;
    if(tier==='NEAR'){
     g0=new T.BufferGeometry();g0.setIndex(p.g.index);for(const [k,v] of Object.entries(p.g.attributes))g0.setAttribute(k,v);
     g0.setAttribute('kitType',new T.InstancedBufferAttribute(Float32Array.from(list,b=>b.type),1));
     wrapped.push(g0);
    }
    const m=new T.InstancedMesh(g0,materials[p.i],list.length);
    m.name='Array · '+tier+' '+kinds[type]+' '+p.i;
    for(let i=0;i<list.length;i++){
     const b=list[i],rot=b.quarter* Math.PI*.5,odd=b.quarter%2;
     dummy.position.set(b.x,0,b.z);dummy.rotation.set(0,b.h+rot,0);
     dummy.scale.set((odd?b.d:b.w)*.982,b.H,(odd?b.w:b.d)*.982);dummy.updateMatrix();
     m.setMatrixAt(i,dummy.matrix);
     const v=(b.seed>>>19)%4, accent=(b.seed>>>23)%5;
     const c=[0x657a89,0x857a6b,0x647b88,0x576a7a][v];
     const glass=[0x566d7a,0x627b7f,0x536d8f,0x74818a][v];
     const light=[0x53c6e7,0xf5ab65,0xaf95ef,0x62d0cb,0xe4778d][accent];
     m.setColorAt(i,color.setHex(p.i===0||p.i===5?c:p.i===2?glass:p.i===4?0xf9a17c:light).convertSRGBToLinear());
    }
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
    // Three r149 does not have reliable built-in aggregate box for every instanced path; chunk culling is managed below.
    m.frustumCulled=false; g.add(m);tris+=list.length*p.tri;
   }
   g.userData.tris=(g.userData.tris||0)+tris;
  }
  for(const {block,type,front,placements} of bySlot.values()){
   if(!chunks.has(block)){
    const g=new T.Group(),hi=new T.Group(),far=new T.Group(),always=new T.Group();
    g.add(hi,far,always);g.name='Manzana '+block;root.add(g);chunks.set(block,{g,hi,far,always}); 
   }
   const ch=chunks.get(block);
   if(front){(ch.exact||(ch.exact=[])).push(...placements);layer(ch.far,'FAR',type,placements);}
   else layer(ch.always,'FAR',type,placements);
  }
  for(const ch of chunks.values())if(ch.exact?.length)layer(ch.hi,'NEAR',0,ch.exact);
  const backups=[...hide].map(([m,kills])=>compact(m,kills));
  F.sc.add(root);
  const state={root,source:data.scene,chunks,phase,materials,backups,hist,lots,atlas,wrapped,proxy:models.FAR.flat().map(p=>p.g)};
  active.set(W,state);update(T,F,W,{s:0});
  return true;
 }
 async function start(T,F,W,ok){
  let expired=false, timer, glb, atlas;
  const load=sceneAsset(T).then(g=>{if(expired){release(g.scene);return null;}glb=g;return g;},()=>null);
  const texture=new Promise(r=>new T.TextureLoader().load(window.NEO157_ASSET?window.NEO157_ASSET(atlasPath):atlasPath,t=>{
   if(expired){t.dispose();r(null);return;}atlas=t;t.encoding=T.LinearEncoding;t.anisotropy=4;r(t);
  },undefined,()=>r(null)));
  try {
   const result=await Promise.race([Promise.all([load,texture]),new Promise(r=>{timer=setTimeout(()=>{expired=true;r(null);},3300);})]);
   if(!result?.every(Boolean)||!ok())return false;
   return build(T,F,W,glb,atlas);
  }catch(e){console.warn('Neo Alba: usando arquitectura anterior.',e.message);return false;}
  finally{
   clearTimeout(timer);
   if(!active.has(W)){expired=true;if(glb)release(glb.scene);atlas?.dispose();}
  }
 }
 function update(T,F,W,S){
  const a=active.get(W);if(!a)return;
  const s=S.s,inside=s>1425&&s<2048,small=matchMedia('(pointer:coarse)').matches;
  a.phase.value.set(ease(180,1110,s),ease(1840,2230,s));
  for(const [k,ch] of a.chunks){
   const d=k*B-s,E=d+B;
   ch.g.visible=!inside&&d<345&&E>-92;
   const hi=ch.g.visible&&!small&&d<69&&E>-3&&window.NEO157_SETTINGS?.reduced!==true;
   ch.hi.visible=hi;ch.far.visible=!hi;
  }
 }
 function destroy(T,F,W){
  const a=active.get(W);if(!a)return;
  F.sc.remove(a.root);a.root.traverse(m=>{if(m.isInstancedMesh)m.dispose();});
  a.materials.forEach(m=>m.dispose());release(a.source);a.atlas.dispose();a.wrapped.forEach(g=>g.dispose());a.proxy.forEach(g=>g.dispose());
  a.backups.forEach(restore);active.delete(W);
 }
 function stats(W){
  const a=active.get(W);if(!a)return null;
  let tris=0,draws=0,n=0;
  for(const ch of a.chunks.values())if(ch.g.visible){
   n++;for(const g of ch.g.children)if(g.visible){tris+=g.userData.tris||0;draws+=g.children.length;}
  }
  return {placements:a.lots.length,types:a.hist,frontage:a.lots.filter(b=>b.front).length,chunks:a.chunks.size,visibleChunks:n,trianglesBeforeFrustum:tris,drawsBeforeFrustum:draws};
 }
 window.NEO157_CITY_KIT=Object.freeze({start,update,destroy,stats});
})();
;
/* Neo Alba: authored exterior key and street/tunnel light pools, no post bloom.
   World-space gradients only; this layer does not alter game state or geometry. */
(() => {
 'use strict';
 const marks=new WeakMap(),mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),
       ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
 const N=10;
 const decl=`
 varying vec3 vAtelierLPos;
 uniform vec4 uAtelierLScene; // sunset, night, tunnel, warning
 uniform vec3 uAtelierLSun;
 uniform vec4 uAtelierLLamps[${N}];
 vec3 fieldAtelier(vec3 p,vec3 n,float role,float roadShade){
  float nite=uAtelierLScene.y,subway=uAtelierLScene.z;
  vec3 dayTint=mix(vec3(1.02,1.04,1.13),vec3(1.17,1.02,.91),uAtelierLScene.x);
  float sun=max(0.,dot(n,uAtelierLSun));
  float sky=max(0.,n.y);
  float glow=0.,blue=0.;
  float nearTrack=24.;
  for(int i=0;i<${N};i++){
    vec4 a=uAtelierLLamps[i];
    vec2 p2=p.xz-a.xz;
    float dist=length(p2);
    float ridge=1.-smoothstep(2.4,16.9,dist+abs(p.y-a.y)*.60);
    glow+=ridge*ridge*step(.01,a.w);
    blue+=ridge*ridge*step(a.w,-.01);
    nearTrack=min(nearTrack,dist);
  }
  float ground=1.-smoothstep(.2,4.2,max(0.,p.y));
  float wall=step(.49,role)*(1.-step(1.48,role));
  float road=1.-step(.49,role);
  float shine=(.23+.72*sun)*(.68+.32*sky);
  vec3 outdoors=mix(dayTint*(.57+.77*shine),vec3(.66,.77,1.06)*(.81+.09*sky),nite);
  outdoors*=mix(1.-(1.-nite)*road*.53,1.16,roadShade);
  outdoors*=1.-ground*(wall*.19+road*.18*smoothstep(8.9,18.0,nearTrack));
  outdoors+=mix(.095,.68,nite)*vec3(1.0,.58,.25)*glow + mix(.08,.57,nite)*vec3(.23,.66,1.0)*blue;
  vec3 indoor=vec3(.69,.79,.97)+.86*(vec3(.26,.64,.98)*blue+vec3(1.0,.60,.21)*glow);
  indoor*=1.-.12*ground*wall;
  return mix(outdoors,indoor,subway)*(1.-.105*uAtelierLScene.w)+vec3(.10,.024,.016)*uAtelierLScene.w*wall;
 }`;
 const vertex=`
 vec4 atP=vec4(transformed,1.);
 #ifdef USE_INSTANCING
   atP=instanceMatrix*atP;
 #endif
 vAtelierLPos=(modelMatrix*atP).xyz;
 #include <project_vertex>`;
 function apply(mat,q,role){
  if(!mat?.isMeshBasicMaterial||mat.transparent||q.materials.has(mat)||role==='accent')return;
  const old=mat.onBeforeCompile,key=mat.customProgramCacheKey();q.materials.set(mat,{old,key:mat.customProgramCacheKey});
  mat.onBeforeCompile=function(shader,ren){
   old.call(this,shader,ren);
   shader.uniforms.uAtelierLScene=q.U.scene;shader.uniforms.uAtelierLSun=q.U.sun;shader.uniforms.uAtelierLLamps=q.U.lamps;
   shader.vertexShader='varying vec3 vAtelierLPos;\n'+shader.vertexShader.replace('#include <project_vertex>',vertex);
   shader.fragmentShader=decl+'\n'+shader.fragmentShader.replace('#include <output_fragment>',`
    vec3 nAtelier=normalize(cross(dFdx(vAtelierLPos),dFdy(vAtelierLPos)));
    nAtelier=gl_FrontFacing?nAtelier:-nAtelier;
    float shadeAtelier=0.76;
    ${role===0?`#ifdef USE_MAP
      float slab=fract(vUv.y*.294+vUv.x*.38);
      float lit=smoothstep(.04,.17,slab)*(1.-smoothstep(.73,.92,slab));
      float canopy=1.-smoothstep(.26,.72,vUv.x);
      shadeAtelier=mix(1.-.33*canopy,.26+.74*lit,canopy*.92);
    #endif`:''}
    outgoingLight*=fieldAtelier(vAtelierLPos,nAtelier,${Number(role).toFixed(2)},shadeAtelier);
    #include <output_fragment>`);
  };
  mat.customProgramCacheKey=()=>key+':atelier-light-r2:'+role;mat.needsUpdate=true;
 }
 function point(W,s,offset,y,o,w){
  const max=W.path.length-1, i=Math.max(0,Math.min(max,s|0)),p=W.path[i];
  o.set(p[0]-Math.cos(p[2])*offset,y,p[1]+Math.sin(p[2])*offset,w);
 }
 function build(T,F,W){
  const A=W?._neo157Architecture;if(!A||marks.has(F))return;
  const q={materials:new Map(),U:{scene:{value:new T.Vector4()},sun:{value:new T.Vector3()},
                    lamps:{value:Array.from({length:N},()=>new T.Vector4())}}};marks.set(F,q);
  for(const entry of A.tiles)apply(entry.m,q,entry.mesh===W._neo157Art?.objects.find(a=>a.role===3)?.mesh?2:0);
  (A.matFaces||[]).forEach(m=>apply(m,q,1));
  [A.roof,A.detail,A.foot].forEach(m=>apply(m,q,1));
  F.sc.traverse(o=>{
   if(!o.userData.neoAtelierRole)return;
   for(const m of(Array.isArray(o.material)?o.material:[o.material])){
    const kind=o.userData.neoAtelierRole;apply(m,q,kind==='accent'||kind==='window'?'accent':1);
   }
  });
  frame(T,F,W,{s:0,alert:0});
 }
 function frame(T,F,W,S){
  const q=marks.get(F);if(!q)return;
  const s=S.s, dusk=ease(260,1050,s),nite=ease(1590,2170,s),tunnel=ease(1365,1420,s)*(1-ease(2028,2090,s));
  q.U.scene.value.set(dusk,nite,tunnel,clamp(S.alert||0));
  q.U.sun.value.set(mix(-.62,-.80,dusk),mix(.74,.52,dusk),.30).normalize();
  const b=Math.floor((s-(tunnel>.5?1426:10))/(tunnel>.5?31:24));
  for(let i=0;i<N;i++){
   const j=b+i-3,k=tunnel>.5?1426+j*31:10+j*24,side=i%2?1:-1;
   point(W,k+(tunnel>.5?0:side>0?12:0),side*(tunnel>.5?10.2:11.5),tunnel>.5?5.15:4.15,q.U.lamps.value[i],(j%3===0?1:-1));
  }
  if(F.sc?.fog&&tunnel<.02){
    const c=q.fog||(q.fog=new T.Color());c.set(nite>.5?0x18283a:0xdfbf9d);
    F.sc.fog.color.lerp(c,nite>.5?.24:(1-dusk)*.19);
  }
 }
 function destroy(T,F){
  const q=marks.get(F);if(!q)return;
  for(const [m,v] of q.materials){m.onBeforeCompile=v.old;m.customProgramCacheKey=v.key;}
  marks.delete(F);
 }
 window.NEO157_LIGHT_ATELIER={build,frame,destroy};
})();
;
/* V157 presentation bridge. Owns only the Vector GLB, cockpit, and visual sockets.
   The original mission owns the rail, player state, mesh transform and visibility. */
(() => {
 'use strict';
 const global=window;
 const slots=new WeakMap();
 const wanted=['EXHAUST_L','EXHAUST_CENTER','EXHAUST_R','WINGTIP_L','WINGTIP_R','SOCKET_CABINA'];
 const clamp=(v,n,m)=>Math.max(n,Math.min(m,v));
 const num=(v,d=0)=>Number.isFinite(v)?v:d;
 const sm=(a,b,n)=>{const u=clamp((n-a)/(b-a),0,1);return u*u*(3-2*u);};
 const mq=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;

 function dispose(root){
   if(!root)return;
   root.removeFromParent?.();
   const g=new Set(),m=new Set(),t=new Set(),im=new Set();
   root.traverse?.(o=>{
     if(o.geometry)g.add(o.geometry);
     for(const q of Array.isArray(o.material)?o.material:[o.material]){
       if(!q||m.has(q))continue;m.add(q);
       for(const [k,v] of Object.entries(q))if(k!=='envMap'&&v?.isTexture){
         t.add(v);const a=v.source?.data||v.image;if(a&&typeof a.close==='function')im.add(a);
       }
     }
   });
   for(const a of g)a.dispose();for(const a of m)a.dispose();for(const a of t)a.dispose();
   for(const a of im){try{a.close();}catch(_){}}
 }
 function reticle(parent){
   if(!parent)return null;
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
   svg.setAttribute('class','neo157-sight');
   svg.style.cssText='display:none;position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);width:25px;height:25px;pointer-events:none;color:#b5eee5;filter:drop-shadow(0 1px 2px #071212)';
   p.setAttribute('d','M12 3.5v4.3 M12 16.2v4.3 M3.5 12h4.3 M16.2 12h4.3 M11.8 12h.4');
   p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.28');p.setAttribute('stroke-linecap','round');
   svg.append(p);parent.append(svg);return svg;
 }
 function cockpitReady(T,F,r){
   const api=global.NEO_COCKPIT;if(typeof api?.build!=='function'||!F.cam)return;
   let c;
   try{
     c=api.build(T);
     if(!c?.group)return;
     // Original V157 near=.30. Dash, glass pillars and hands are farther than that.
     // Seat adaptation stays in camera-local units; +Z world rail uses camera-local -Z.
     c.group.name='V157 · Cabina física del Vector';c.group.visible=false;
     F.cam.add(c.group);
     if(F.sc&&!F.cam.parent)F.sc.add(F.cam);
     r.cockpit=c;r.api=api;
     r.overlay=F.cockC||F.root?.querySelector?.('.cock');
     r.oldOverlay=r.overlay?.style.visibility||'';
     r.sight=reticle(F.root);
   }catch(e){if(c?.group)dispose(c.group);r.cockpit=null;r.error=String(e?.message||e);}
 }
 function readModel(T,tree){
   tree.updateMatrixWorld(true);
   const p={};wanted.forEach(k=>{
     const node=tree.getObjectByName(k);
     if(!node)throw Error('Anclaje de la nave ausente: '+k);p[k]=node.getWorldPosition(new T.Vector3());
   });
   const bbox=new T.Box3().setFromObject(tree),size=bbox.getSize(new T.Vector3());
   let meshes=0,tris=0;
   tree.traverse(n=>{if(n.isMesh){meshes++;tris+=(n.geometry.index?.count||n.geometry.getAttribute('position').count)/3;}});
   return {p,bbox,size,tris,meshes};
 }
 function lightModel(T,r,tree,F){
   // Shader-local illumination: even legacy maps with only MeshBasic art show hull relief.
   // Preserve the GLB albedo, UVs, normals, roughness, metallic and emissive maps.
   let lit=false;
   F.sc?.traverse(o=>{if(o.isLight)lit=true;});
   const extra=r.uniforms;
   extra.fill.value=lit?.16:.71;
   const visited=new Set();
   tree.traverse(n=>{
     if(!n.isMesh)return;
     n.castShadow=false;n.receiveShadow=false;
     for(const mat of Array.isArray(n.material)?n.material:[n.material]){
       if(!mat?.isMeshStandardMaterial||visited.has(mat))continue;
       visited.add(mat);
       const original=mat.onBeforeCompile;
       mat.onBeforeCompile=(program,renderer)=>{
         original?.call(mat,program,renderer);
         program.uniforms.neoVectorFill=extra.fill;program.uniforms.neoVectorPulse=extra.pulse;program.uniforms.neoVectorNight=extra.night;
         program.fragmentShader=
           'uniform float neoVectorFill; uniform float neoVectorPulse; uniform float neoVectorNight;\n'+
           program.fragmentShader.replace('#include <lights_fragment_end>',`
             #include <lights_fragment_end>
             vec3 nV157=normalize(inverseTransformDirection(normal,viewMatrix));
             vec3 lV157=normalize(vec3(-0.57,0.78,0.28));
             float skyV157=clamp(nV157.y*.5+.5,0.0,1.0);
             float keyV157=max(dot(nV157,lV157),0.0);
             vec3 duskV157=mix(vec3(.86,.61,.43),vec3(.31,.53,.78),neoVectorNight);
             vec3 baseV157=mix(vec3(.26,.32,.49),vec3(.65,.77,.91),skyV157);
             reflectedLight.indirectDiffuse+=diffuseColor.rgb*(baseV157*.66+duskV157*keyV157*.76)*neoVectorFill;
             float gleamV157=(.27+.73*keyV157)*(.55+.45*skyV157);
             reflectedLight.indirectSpecular+=diffuseColor.rgb*mix(.042,.13,metalnessFactor)*gleamV157*(.57+neoVectorFill);
             reflectedLight.directSpecular+=diffuseColor.rgb*vec3(.25,.55,1.0)*neoVectorPulse*(.10+.16*skyV157);
           `);
       };
       mat.customProgramCacheKey=()=> 'ORION-V157-Vector-Sky-v1';
       mat.needsUpdate=true;
     }
   });
 }
 function moveFlames(r,S){
   if(!r.binding)return;
   const b=r.binding;
   const put=(list,height,inner)=>{
     (list||[]).forEach((m,i)=>{
       const p=b.exhaust[i]||b.exhaust[0];
       m.position.set(p.x,p.y,p.z-height*Math.max(.2,num(m.scale?.z,1))*.5+(inner?.14:.05));
     });
   };
   put(S.flames,3.8,false);put(S.flamesIn,2.4,true);
 }
 function install(T,F,S,r,tree,data){
   const native=S.shipMesh;
   native.geometry.computeBoundingBox();
   const oldBounds=native.geometry.boundingBox, span=oldBounds.getSize(new T.Vector3()), oldCenter=oldBounds.getCenter(new T.Vector3());
   if(!Number.isFinite(span.x)||span.x<1)throw Error('Escala de V157 no válida');
   const size=data.size, center=data.bbox.getCenter(new T.Vector3()), scale=span.x/size.x;
   const pivot=new T.Group();
   pivot.name='ORION_03B_VECTOR_GLTF';
   pivot.scale.setScalar(scale);
   const offset=new T.Vector3(oldCenter.x-center.x*scale, oldBounds.min.y-data.bbox.min.y*scale, oldCenter.z-center.z*scale);
   pivot.position.copy(offset);
   lightModel(T,r,tree,F);pivot.add(tree);
   const socket=k=>data.p[k].clone().multiplyScalar(scale).add(offset);
   const exhaust=[socket('EXHAUST_L'),socket('EXHAUST_R')];
   const nativeMat=native.material;const masked=new T.MeshBasicMaterial({visible:false});
   const oldFlaps=(S.flaps||[]).map(o=>[o,o.visible]);
   const vectors=(S.noz||[]).filter(o=>o.p?.isVector3).map(o=>[o.p,o.p.clone()]);
   const childBases=[...(S.flames||[]),...(S.flamesIn||[]),...(S.muzzles||[])].map(o=>[o.position,o.position.clone()]);
   const tips=[socket('WINGTIP_R'),socket('WINGTIP_L')],oldTips=S.neo157WingTips;
   r.binding={native,nativeMat,masked,mounted:pivot,oldFlaps,childBases,vectors,exhaust,oldTips,tips};
   // Important: native mesh visible property still drives the hierarchy and invulnerability flicker.
   native.material=masked;native.add(pivot);
   for(const [n] of oldFlaps)n.visible=false;
   for(const [p,b] of vectors){
     const idx=b.x<0?0:1,base=exhaust[idx];
     // Keep the eight-plume shape, but centre each four-point bank on the corresponding engine.
     p.copy(base).addScaledVector(r.axisY,(b.y-.39)*.60).addScaledVector(r.axisZ,(b.z+5.20)*.50);
   }
   for(let i=0;i<(S.muzzles||[]).length;i++){
     const l=(i%2===0?-1:1),mount=S.muzzles[i];
     // The authoring has no gun sockets. Keep native separation, placed on the model's jaw line.
     mount.position.set(l*span.x*.168,offset.y+(-.17*scale),oldBounds.max.z*.52);
   }
   S.neo157WingTips=tips;
   S.trail?.splice(0);S.wtL?.splice(0);S.wtR?.splice(0);
   moveFlames(r,S);
   r.asset='vector';
   r.stats={meshes:data.meshes,triangles:data.tris,width:span.x,scale,sockets:exhaust.map(p=>p.toArray())};
 }
 function releaseBinding(r,S){
   if(!r.binding)return;const b=r.binding;
   if(b.native.material===b.masked)b.native.material=b.nativeMat;
   for(const [o,v] of b.oldFlaps)o.visible=v;
   for(const [pos,p] of b.childBases)pos.copy(p);
   for(const [pos,p] of b.vectors)pos.copy(p);
   b.masked.dispose();dispose(b.mounted);
   if(S?.neo157WingTips===b.tips){
     if(b.oldTips!==undefined)S.neo157WingTips=b.oldTips;
     else delete S.neo157WingTips;
   }
   S?.trail?.splice(0);S?.wtL?.splice(0);S?.wtR?.splice(0);
   r.binding=null;
 }
 function destroy(TorF,F){
   const f=F||TorF,r=slots.get(f);if(!r)return;
   slots.delete(f);r.closed=true;clearTimeout(r.timer);r.ctrl.abort();
   r.settle?.('closed');
   releaseBinding(r,r.S);
   if(r.cockpit)dispose(r.cockpit.group);
   if(r.overlay)r.overlay.style.visibility=r.oldOverlay;
   r.sight?.remove();
 }
 function build(T,F,W,S){
   if(!T||!F||!S?.shipMesh)return Promise.resolve('fallback');
   destroy(F);
   const r={S,cockpit:null,api:null,sight:null,overlay:null,error:null,asset:'loading',closed:false,binding:null,
     ctrl:new AbortController(),stats:null,timer:0,lastOY:num(S.oy),lastOX:num(S.ox),
     axisY:new T.Vector3(0,1,0),axisZ:new T.Vector3(0,0,1),
     uniforms:{fill:{value:.70},pulse:{value:0},night:{value:0}}};
   slots.set(F,r);
   cockpitReady(T,F,r);
   const ready=new Promise(ok=>{
     let sealed=false;
     const finish=(status,error)=>{
       if(sealed)return;sealed=true;clearTimeout(r.timer);r.asset=status;
       if(error)r.error=String(error?.message||error);
       ok(status);
     };
     r.settle=finish;
     r.timer=setTimeout(()=>{r.ctrl.abort();finish('fallback','La nave no ha cargado antes del límite');},4500);
     (async()=>{
       let tree=null;
       try{
         tree=await global.V158._core.hullModel(T);
         if(!tree)throw Error('Escena GLB vacía');
         if(r.closed||sealed||slots.get(F)!==r){dispose(tree);return;}
         install(T,F,S,r,tree,readModel(T,tree));
         finish('vector');
       }catch(e){
         if(r.binding)releaseBinding(r,S);
         else if(tree)dispose(tree);
         finish(r.closed?'closed':'fallback',e);
       }
     })();
   });
   return ready;
 }
 function update(T,F,W,S,dt){
   const r=slots.get(F);if(!r||r.closed||r.S!==S)return;
   dt=clamp(num(dt,1/60),0,.05);
   const time=num(S.t),tunnel=clamp(num(S.cock),0,1);
   const reduced=Boolean(mq?.matches||F.reducedMotion);
   r.uniforms.night.value=clamp(Math.max(tunnel*.62,num(W?.neoNight)),0,1);
   r.uniforms.pulse.value=clamp(Math.max(num(S.boostT)*.45,num(S.odT)*.4,num(S.lflash)*1.3,num(S.muzzleT)*.86),0,.85);
   moveFlames(r,S);
   const c=r.cockpit;
   if(!c)return;
   const active=!S.done&&tunnel>=.50;
   c.group.visible=active;
   if(r.overlay)r.overlay.style.visibility=active?'hidden':r.oldOverlay;
   if(r.sight){r.sight.style.display=active?'block':'none';r.sight.style.color=(S.locks?.length||0)>0?'#ff8b93':'#bdf3e3';}
   const oy=num(S.oy),ox=num(S.ox),boost=!!(S.nitroOn||S.boostT>0||S.odT>0);
   const dx=(ox-r.lastOX)/Math.max(.009,dt),dy=(oy-r.lastOY)/Math.max(.009,dt);
   r.lastOY=oy;r.lastOX=ox;
   if(active){
     const pass=.46*Math.pow(.5+.5*Math.sin(num(S.s)*.071+.72),5)*tunnel;
     const inputX=clamp(num(S.vox,dx)/29,-1,1);
     const inputY=clamp((num(S.toy)-oy)*.19+dy*.049,-1,1);
     r.api.update(c,{
       inputX,inputY,speed:clamp((num(S.v,46)-20)/55,0,1),boost,
       fire:clamp(num(S.muzzleT)/.05,0,1),hit:clamp(num(S.trauma)*.92,0,1),
       pulse:clamp(Math.max(pass,num(S.lflash)*.85,boost?.44:0),0,1),
       roll:clamp(-inputX*.66+(num(S.roll)>.02?num(S.rollDir)*.25:0),-1,1),
       hp:clamp(num(S.hull,100),0,100),hazard:clamp(Math.max(num(S.alert)*.65,num(S.trauma)*.72),0,1),
       reduced,t:time
     },F.paused?0:dt);
   }
 }
 function state(F){
   const r=slots.get(F);return r&&{asset:r.asset,error:r.error,stats:r.stats,cockpit:!!r.cockpit,cockpitActive:!!r.cockpit?.group.visible};
 }
 global.NEO157_ACTORS=Object.freeze({build,update,destroy,state});
})();
;
/* Neo Alba / Vector art pass. Wraps the native presentation only; never reads input,
   clock, camera controls or hitboxes through an alternative game loop. Three r149. */
(() => {
 'use strict';
 const base=window.NEO157_ACTORS;
 if(!base||base.artVersion)return;
 const records=new WeakMap(), limit=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
 const valid=(n,f=0)=>Number.isFinite(n)?n:f;
 const ramp=(a,b,x)=>{const u=limit((x-a)/(b-a));return u*u*(3-2*u);};
 const mix=(a,b,t)=>a+(b-a)*t;
 const names=['ORION_03B_VECTOR_GLTF','V157 · Cabina física del Vector'];
 const VERT_SHADE='#include <lights_fragment_end>';
 const VEC_READ=`
  uniform vec4 v157ActorGrade;
  uniform vec3 v157ActorKey, v157ActorSky, v157ActorRim, v157ActorCue;
  uniform vec3 v157ActorKeyDir, v157ActorRimDir;
 `;
 const VEC_LIGHT=`
  ${VERT_SHADE}
  vec3 o157N=normalize(inverseTransformDirection(normal,viewMatrix));
  vec3 o157R=reflect(-geometry.viewDir,normal);
  vec3 o157Rw=normalize(inverseTransformDirection(o157R,viewMatrix));
  vec3 o157Kd=normalize((viewMatrix*vec4(v157ActorKeyDir,0.)).xyz);
  vec3 o157Rd=normalize((viewMatrix*vec4(v157ActorRimDir,0.)).xyz);
  IncidentLight o157Key=IncidentLight(v157ActorKey,o157Kd,true);
  IncidentLight o157Rim=IncidentLight(v157ActorRim,o157Rd,true);
  RE_Direct_Physical(o157Key,geometry,material,reflectedLight);
  RE_Direct_Physical(o157Rim,geometry,material,reflectedLight);
  float o157Up=smoothstep(-.40,.77,o157N.y);
  float o157Glance=pow(1.-clamp(dot(normal,geometry.viewDir),0.,1.),4.);
  vec3 o157Bounce=v157ActorSky*mix(vec3(.32,.43,.55),vec3(.90,.97,1.),o157Up);
  vec3 o157Residual=diffuseColor.rgb*(1.-metalnessFactor*.55);
  reflectedLight.indirectDiffuse+=o157Residual*(o157Bounce+v157ActorCue*(.11+.13*o157Up));
  // Broad painted reflection, not an HDRI or realtime ray-tracing. Separate sky
  // and a long cool water/roof highlight so metal reads from both chase and downshot.
  float o157Roof=smoothstep(-.14,.47,o157Rw.y);
  float o157Pool=pow(max(0.,dot(o157Rw,v157ActorRimDir)),mix(5.,1.5,roughnessFactor));
  vec3 o157Tint=mix(vec3(.21),mix(vec3(.61,.63,.66),diffuseColor.rgb,.48),metalnessFactor);
  reflectedLight.indirectSpecular+=o157Tint*(v157ActorSky*(.31+.64*o157Roof)+
    v157ActorRim*(.13+.48*o157Pool))*(.25+.51*o157Glance)*(1.-roughnessFactor*.39);
  #ifdef USE_CLEARCOAT
   float o157Clear=clamp(dot(geometry.viewDir,geometry.clearcoatNormal),0.,1.);
   clearcoatSpecular+=v157ActorSky*(.16+.38*pow(1.-o157Clear,3.))*(.30+o157Roof*.70);
  #endif
 `;
 function eachMat(node,func){
  const done=new Set();
  node?.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m||done.has(m))continue;done.add(m);func(m,o);
  }});
 }
 function make(T,S){ return {S,model:null,cabin:null,metal:0,panels:0,U:{
  grade:{value:new T.Vector4()},key:{value:new T.Vector3()},sky:{value:new T.Vector3()},
  rim:{value:new T.Vector3()},cue:{value:new T.Vector3()},keyDir:{value:new T.Vector3()},rimDir:{value:new T.Vector3()}
 }};}
 function vectorMaterials(node,r){
  const U=r.U;
  eachMat(node,m=>{
   if(!m.isMeshStandardMaterial)return;
   r.metal++;
   // Replaces the old, deliberately faint contingency light, not the GLB maps.
   // Preserve alpha, AO, texture, normal, metalness, roughness and anisotropy.
   m.onBeforeCompile=shader=>{
    shader.uniforms.v157ActorGrade=U.grade;shader.uniforms.v157ActorKey=U.key;
    shader.uniforms.v157ActorSky=U.sky;shader.uniforms.v157ActorRim=U.rim;shader.uniforms.v157ActorCue=U.cue;
    shader.uniforms.v157ActorKeyDir=U.keyDir;shader.uniforms.v157ActorRimDir=U.rimDir;
    shader.fragmentShader=VEC_READ+shader.fragmentShader.replace(VERT_SHADE,VEC_LIGHT);
   };
   m.customProgramCacheKey=()=> 'ORION-V157-Vector-key-sky-rim-r4';
   m.needsUpdate=true;
  });
 }
 function cabinMaterials(node,r){
  const U=r.U;
  eachMat(node,(m,o)=>{
   if(o.isLineSegments){m.opacity=Math.min(m.opacity,.14);return;}
   if(!m.userData?.ink||!m.userData?.wash)return; // screens remain calibrated
   r.panels++;
   const before=m.onBeforeCompile,prior=m.customProgramCacheKey();
   m.onBeforeCompile=(shader,ren)=>{
    before.call(m,shader,ren);
    shader.uniforms.v157ActorGrade=U.grade;shader.uniforms.v157ActorCue=U.cue;
    shader.fragmentShader='uniform vec4 v157ActorGrade; uniform vec3 v157ActorCue;\n'+shader.fragmentShader
     .replace('#include <map_fragment>',`
       vec3 o157Cn=normalize(cockpitNormal);
       float o157Up=max(dot(o157Cn,normalize(vec3(-.32,.81,.48))),0.);
       float o157Side=dot(o157Cn,normalize(vec3(.93,.15,.41)));
       float o157Sign=v157ActorGrade.w*2.-1.;
       vec3 o157Base=mix(vec3(1.05,1.05,1.06),vec3(.83,.94,1.04),v157ActorGrade.y);
       vec3 o157Local=v157ActorCue*(.12+o157Up*.21+max(o157Side*o157Sign,0.)*.47);
       diffuseColor.rgb=diffuseColor.rgb*o157Base*(.95+.10*o157Up)+o157Local*(.085+.30*sqrt(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)));
       #include <map_fragment>
     `);
   };
   m.customProgramCacheKey=()=> prior+':neo157-nightdash-r3';
   m.needsUpdate=true;
  });
 }
 function resolve(F,S,r){
  if(!r.cabin){const c=F.cam?.getObjectByName(names[1]);if(c){r.cabin=c;cabinMaterials(c,r);}}
  if(!r.model){const v=S.shipMesh?.getObjectByName(names[0]);if(v){r.model=v;vectorMaterials(v,r);}}
 }
 function light(r,S){
  const s=valid(S.s),cock=limit(valid(S.cock)),t=valid(S.t),dusk=ramp(38,927,s),night=ramp(950,2175,s);
  const duct=Math.max(cock*.82,ramp(1370,1440,s)*(1-ramp(2040,2100,s))),d=1-night;
  const pool=s/25, frac=pool-Math.floor(pool), side=Math.floor(pool+.5)%2;
  const poolStrength=(1-ramp(.025,.43,Math.min(frac,1-frac)))*duct;
  const flash=limit(valid(S.muzzleT)*8+valid(S.lflash)*.75),boost=limit(valid(S.boostT)*.30+valid(S.odT)*.21);
  const U=r.U;
  U.grade.value.set(dusk,night,duct,side);
  U.key.value.set(mix(2.58,2.71,dusk)*d+.49*night,mix(2.14,1.78,dusk)*d+.65*night,mix(1.64,1.32,dusk)*d+.98*night)
   .multiplyScalar(1-duct*.45);
  U.sky.value.set(mix(.49,.43,night),mix(.66,.58,night),mix(.87,.86,night)).multiplyScalar(1-duct*.28);
  U.rim.value.set(mix(.51,.42,night),mix(.88,.77,night),mix(1.48,1.45,night)).multiplyScalar(1-duct*.35);
  U.cue.value.set(.36*poolStrength*(side?.58:1)+flash*.43,.39*poolStrength*(side?.96:.63)+boost*.42+flash*.17,
    .40*poolStrength*(side?1:.40)+boost*.63+flash*.060);
  // +Z is the native forward axis: align practical warm key with the world sky.
  U.keyDir.value.set(mix(-.57,-.39,night),mix(.62,.67,night),mix(.61,.62,night)).normalize();
  U.rimDir.value.set(.72,mix(.32,.45,night),-.59).normalize();
 }
 function build(T,F,W,S){
  const r=make(T,S);records.set(F,r);
  const pending=base.build(T,F,W,S);resolve(F,S,r);light(r,S);
  return Promise.resolve(pending).then(x=>{if(records.get(F)===r){resolve(F,S,r);light(r,S);}return x;});
 }
 function update(T,F,W,S,dt){
  base.update(T,F,W,S,dt);
  const r=records.get(F);if(r?.S===S){resolve(F,S,r);light(r,S);}
 }
 function destroy(TorF,F,W,S){
  const f=F||TorF;records.delete(f);return base.destroy(TorF,F,W,S);
 }
 function state(F){
  const a=base.state(F),r=records.get(F);
  return a&&{...a,art:r?{meshes:r.metal,panels:r.panels,grade:r.U.grade.value.toArray()}:null};
 }
 window.NEO157_ACTORS=Object.freeze({build,update,destroy,state,artVersion:3});
})();
;
/* V157 · efectos de Neo Alba. Montaje óptico en profundidad, sin bloom. Observa el juego sin reescribirlo. */
(() => {
  'use strict';
  const worldAlt=11; // ALT0 in V157: toWorld expects absolute Y, not the native oy offset.
  const keyOf=Symbol('neo157-vfx-art');
  const get=S=>S?.[keyOf];
  const api=()=>window.NEO_FX;
  const good=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
  const local=(out,p)=>{
    if(Array.isArray(p)||ArrayBuffer.isView(p))out.set(p[0],p[1],p[2]);
    else if(p)out.set(p.x,p.y,p.z);
    else out.set(NaN,NaN,NaN);
    return out;
  };
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0));
  const EMPTY=Object.freeze([]);
  const liveList=x=>Array.isArray(x)?x:EMPTY;
  let reducedPref;
  function geometryArc(T,r0,r1,steps,marks,span){
    const verts=[];
    for(let i=0;i<marks;i++){
      const a=i/marks*Math.PI*2;
      for(let j=0;j<steps;j++){
        const s=a+j*span/steps,e=a+(j+1)*span/steps;
        const x=Math.cos(s),y=Math.sin(s),u=Math.cos(e),v=Math.sin(e);
        verts.push(x*r0,y*r0,0,x*r1,y*r1,0,u*r1,v*r1,0,
                   x*r0,y*r0,0,u*r1,v*r1,0,u*r0,v*r0,0);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));return geo;
  }
  function ringBank(T,g){
    const precision=new T.RingGeometry(4.29,4.43,54,1);
    const warning=geometryArc(T,4.79,5.08,4,12,Math.PI*.09);
    const guide=geometryArc(T,5.3,5.51,2,4,Math.PI*.08);
    const opts={transparent:true,opacity:.6,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,toneMapped:true};
    const palette=[0x92f3e8,0xffb372,0xc17ad7];
    const bank=[];
    for(let i=0;i<6;i++){
      const node=new T.Group();node.name='V157_SEÑAL_HUECO_REAL';g.add(node);node.visible=false;
      const paint=[precision,warning,guide].map((geo,k)=>{
        const m=new T.Mesh(geo,new T.MeshBasicMaterial({...opts,color:palette[k]}));
        m.renderOrder=10+k;node.add(m);return m;
      });
      bank.push({node,paint,r:null});
    }
    return bank;
  }
  function makeArt(T,g){
    const limit=680,vertices=limit*6;
    const pos=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
    const uv=new T.BufferAttribute(new Float32Array(vertices*2),2).setUsage(T.DynamicDrawUsage);
    const rgba=new T.BufferAttribute(new Float32Array(vertices*4),4).setUsage(T.DynamicDrawUsage);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',pos);geo.setAttribute('vfxUV',uv);geo.setAttribute('vfxRGBA',rgba);
    geo.setDrawRange(0,0);
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,
      vertexShader:`
       attribute vec2 vfxUV; attribute vec4 vfxRGBA;
       varying vec2 uvV; varying vec4 tintV; varying float depthV;
       void main(){
        uvV=vfxUV;tintV=vfxRGBA;
        vec4 mv=modelViewMatrix*vec4(position,1.);depthV=-mv.z;
        gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader:`
       varying vec2 uvV; varying vec4 tintV; varying float depthV;
       void main(){
        float x=abs(uvV.x*2.-1.);
        float core=(1.-smoothstep(.17,.48,x));
        float wing=(1.-smoothstep(.1,1.,x));
        float cap=smoothstep(0.,.08,uvV.y)*(1.-smoothstep(.94,1.,uvV.y));
        float a=tintV.a*cap*(core*.64+wing*.31)*(1.-smoothstep(75.,215.,depthV));
        if(a<.006)discard;
        vec3 c=tintV.rgb*(.62+core*.52)+vec3(.19,.19,.19)*pow(core,3.);
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`
    });
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(geo,mat);mesh.name='V157_PLASMA_AND_EXHAUST';mesh.frustumCulled=false;mesh.renderOrder=8;g.add(mesh);
    const palette={
      plasma:new T.Color('#8de9ed'), enemy:new T.Color('#ff594d'), rival:new T.Color('#ff6e9a'),
      ignition:new T.Color('#bbf6ef'), ember:new T.Color('#fa9a58'), hot:new T.Color('#ffe2a4'),
      tail:new T.Color('#d48554'), vapor:new T.Color('#99d5df'), turbo:new T.Color('#6edbe8'),
    };
    const pool=[];
    for(let i=0;i<96;i++)pool.push({p:new T.Vector3(),v:new T.Vector3(),d:new T.Vector3(),life:0,max:0,w:0,len:0,a:0,ink:palette.ignition,kind:''});
    const waves=[];
    const shockGeo=new T.RingGeometry(.87,1,44);
    const shockMat={color:0xf9aa64,transparent:true,opacity:0,depthWrite:false,depthTest:true,side:T.DoubleSide,forceSinglePass:true,toneMapped:true};
    for(let i=0;i<6;i++){
      const m=new T.Mesh(shockGeo,new T.MeshBasicMaterial(shockMat));m.visible=false;m.renderOrder=7;g.add(m);
      waves.push({m,life:0,max:0,size:0});
    }
    return {limit,pos,uv,rgba,geo,mesh,palette,pool,waves,n:0,at:0,waveAt:0,seed:0x173b6d84,frames:0,
      a:new T.Vector3(),b:new T.Vector3(),axis:new T.Vector3(),normal:new T.Vector3(),toEye:new T.Vector3(),
      eye:new T.Vector3(),up:new T.Vector3(0,1,0),tip:new T.Vector3(),scratch:new T.Vector3(),
      countP:0,countE:0,muzzleClampAt:-1,impactClampAt:-1,impactClampPos:new T.Vector3(Infinity,0,0)
    };
  }
  function randomA(q){
    let u=q.seed|0;u^=u<<13;u^=u>>>17;u^=u<<5;q.seed=u;
    return (u>>>0)/4294967296;
  }
  function particle(q,kind,pos,dir,ink,len,width,life,op){
    const s=q.pool[q.at];q.at=(q.at+1)%q.pool.length;
    s.p.copy(pos);s.d.copy(dir);s.v.set(0,0,0);
    s.ink=ink;s.len=len;s.w=width;s.max=s.life=life;s.a=op;s.kind=kind;return s;
  }
  function vertex(q,p,s,x,y,n,w,h,c,op){
    const i=q.n++,a=i*3,b=i*2,d=i*4;
    q.pos.array[a]=p.x+s*x*w;q.pos.array[a+1]=p.y+s*y*w;q.pos.array[a+2]=p.z+s*n*w;
    q.uv.array[b]=(s+1)*.5;q.uv.array[b+1]=h;
    q.rgba.array[d]=c.r;q.rgba.array[d+1]=c.g;q.rgba.array[d+2]=c.b;q.rgba.array[d+3]=op;
  }
  function slash(q,tail,head,w0,w1,ink,op,joined=false){
    if(q.n>=q.limit*6||op<=.009)return;
    const axis=q.axis.copy(head).sub(tail);if(axis.lengthSq()<.0025)return;
    const toEye=q.toEye.copy(q.eye).sub(head);
    const normal=q.normal.crossVectors(axis,toEye);
    if(normal.lengthSq()<1e-8)normal.crossVectors(axis,q.up);
    if(normal.lengthSq()<1e-8)normal.set(1,0,0);else normal.normalize();
    const x=normal.x,y=normal.y,z=normal.z;
    const t=joined?.17:0,h=joined?.83:1;
    vertex(q,tail,-1,x,y,z,w0,t,ink,op);vertex(q,tail,1,x,y,z,w0,t,ink,op);
    vertex(q,head,1,x,y,z,w1,h,ink,op);vertex(q,tail,-1,x,y,z,w0,t,ink,op);
    vertex(q,head,1,x,y,z,w1,h,ink,op);vertex(q,head,-1,x,y,z,w1,h,ink,op);
  }
  function localShot(q,pos,dir,cab){
    const plume=particle(q,'muzzle',pos,dir,q.palette.ignition,cab?.64:1.55,cab?.105:.23,cab?.069:.095,cab?.67:.89);
    plume.v.copy(dir).multiplyScalar(cab?1.1:2.1);
    if(cab)return; // Two exterior muzzle strikes, nothing painted over the pilot.
    const tip=q.tip.copy(pos).addScaledVector(dir,.34);
    const bore=particle(q,'muzzle',tip,dir,q.palette.plasma,2.1,.10,.063,.76);
    bore.v.copy(dir).multiplyScalar(5.3);
  }
  function localImpact(q,pos,power,reduced,t){
    // Native partHit/boom may dispatch two events at one contact. Coalesce only tiny duplicates.
    const double=t===q.impactClampAt&&q.impactClampPos.distanceToSquared(pos)<.30;
    if(double&&power<.8)return;
    const big=power>=.92,n=double?(big?2:0):reduced?(big?5:3):(big?12:6);
    q.impactClampAt=t;q.impactClampPos.copy(pos);
    const elev=pos.y;
    for(let j=0;j<n;j++){
      const turn=(j*2.399963+randomA(q)*.64),dy=(randomA(q)-.36)*1.31;
      const dir=q.scratch.set(Math.sin(turn),dy,Math.cos(turn)).normalize();
      const p=particle(q,'debris',pos,dir,j%3===0?q.palette.hot:q.palette.ember,
         (big?.72:.38)+randomA(q)*(big?.91:.58),big?.12:.087,
         (big?.25:.14)+randomA(q)*.18,j%3===0?.91:.72);
      p.v.copy(dir).multiplyScalar((big?9:5)+randomA(q)*(big?17:10));
    }
    if(!big||reduced||double)return;
    const w=q.waves[q.waveAt];q.waveAt=(q.waveAt+1)%q.waves.length;
    w.m.position.copy(pos);w.m.position.y=elev+.07;w.m.visible=true;
    w.m.material.opacity=.42;w.m.scale.setScalar(.38);w.max=w.life=.31;w.size=3.0;
  }
  function artFrame(q,F,S,toWorld,dt,reduced,owns){
    q.owns=owns;
    q.n=q.countP=q.countE=0;
    q.eye.copy(F.cam?.position||q.up);
    const ss=S.s+(S.ds||0), top=(S.top||0)>.5, y0=worldAlt+(S.oy||0);
    const a=q.a,b=q.b, ink=q.palette;
    // The event and the light travel with the exact native bolt rail coordinates and actual derivative.
    for(const p of liveList(S.bolts)){
      if(p.dead||q.owns?.ordnance||q.countP>=95||p.s-ss>280)continue;
      let y=Number.isFinite(p.y)?p.y:worldAlt+(p.oy||0), length=Math.min(8.7,Math.max(1.0,170*(p.life||.01)));
      local(a,toWorld(p.s-length,p.ox,y));local(b,toWorld(p.s,p.ox,y));
      if(good(a)&&good(b)){slash(q,a,b,.068,.23,ink.plasma,.88);q.countP++;}
    }
    for(const p of liveList(S.kb)){
      if(p.dead||q.owns?.ordnance||q.countE>=72||p.s-ss>190||p.s-ss< -9)continue;
      const y=top?y0:worldAlt+p.oy, lead=.082;
      local(a,toWorld(p.s-(p.vs||0)*lead,p.ox-(p.vox||0)*lead,y-(top?0:(p.voy||0)*lead)));
      local(b,toWorld(p.s,p.ox,y));
      if(a.distanceToSquared(b)<.25)a.set(b.x,b.y,b.z+.65);
      if(good(a)&&good(b)){slash(q,a,b,.12,.43,p.rival?ink.rival:ink.enemy,.93);q.countE++;}
    }
    if(!q.owns?.flight&&S.shipMesh?.visible&&(S.cock||0)<.49){
      const trail=liveList(S.trail), active=S.nitroOn||S.odT>0||S.boostT>0;
      const len=Math.min(trail.length,active?13:5);
      for(let j=len-1;j>0;j--){
        const back=trail[j],next=trail[j-1], fade=1-j/len;
        if(!Array.isArray(back)||!Array.isArray(next))continue;
        for(let k=0;k<Math.min(3,back.length,next.length);k++){
          local(a,back[k]);local(b,next[k]);
          if(good(a)&&good(b))slash(q,a,b,.13*fade+.018,.16*fade+.03,active?ink.turbo:j===1?ink.hot:ink.tail,
             (active?.66:.43)*fade*fade,true);
        }
      }
      const wings=[S.wtL,S.wtR];
      if(active&&!reduced)for(const h of wings){
        if(!Array.isArray(h))continue;
        const len=Math.min(h.length,14);
        for(let j=1;j<len;j++){
          local(a,h[j]);local(b,h[j-1]);
          const f=1-j/len;
          if(good(a)&&good(b))slash(q,a,b,.028,.045,ink.vapor,.34*f*f,true);
        }
      }
    }
    for(const p of q.pool){
      if(p.life<=0)continue;
      p.life-=dt;if(p.life<=0)continue;
      const k=clamp(p.life/p.max), len=p.len*(p.kind==='debris'?.44+k*.56:1);
      p.p.addScaledVector(p.v,dt);
      if(p.kind==='debris')p.v.y-=dt*12;
      a.copy(p.p);b.copy(p.p).addScaledVector(p.d,len);
      slash(q,a,b,p.w*.35,p.w,p.ink,p.a*k**.83);
    }
    for(const w of q.waves){
      if(w.life<=0)continue;
      w.life-=dt;if(w.life<=0){w.m.visible=false;continue;}
      const k=1-clamp(w.life/w.max);
      w.m.quaternion.copy(F.cam?.quaternion||w.m.quaternion);w.m.rotateZ(.20);
      w.m.scale.setScalar(.38+Math.pow(k,.83)*w.size);w.m.material.opacity=.47*(1-k)**1.68;
    }
    q.geo.setDrawRange(0,q.n);
    if(q.n>0){
      q.pos.updateRange.offset=q.uv.updateRange.offset=q.rgba.updateRange.offset=0;
      q.pos.updateRange.count=q.n*3;q.uv.updateRange.count=q.n*2;q.rgba.updateRange.count=q.n*4;
      q.pos.needsUpdate=q.uv.needsUpdate=q.rgba.needsUpdate=true;
    }
    q.frames++;
  }
  function build(T,F,W,S){
    if(!S||!F?.sc||!api()?.build)return null;
    const running=get(S);
    if(running&&running.root.parent===F.sc)return running;
    if(running)destroy(T,F,S);
    if(reducedPref===undefined)reducedPref=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    const root=new T.Group();root.name='V157_FX_LOCALES';F.sc.add(root);
    const fx=api().build(T,root);
    const q={root,fx,lastT:null,oldMis:new Set(),newMis:new Set(),oldParts:new Set(),newParts:new Set(),
      rings:ringBank(T,root),art:makeArt(T,root),a:new T.Vector3(),b:new T.Vector3(),dir:new T.Vector3(0,0,1),
      reduced:false,legacy:[],metrics:{samples:0,finish:0,warning:0,shots:0,impacts:0}};
    for(const o of [S.boltMesh,S.boltGlow,S.kbMesh]){
      if(!o)continue;q.legacy.push({o,visible:o.visible});o.visible=false;
    }
    Object.defineProperty(S,keyOf,{value:q,configurable:true});
    return q;
  }
  function ringFrame(q,S,toWorld){
    const rings=liveList(S.rings);
    let used=0;
    for(const r of rings){
      if(r.dead||!Number.isFinite(r.s)||used>=q.rings.length)continue;
      // Use the real swept ring coordinate and actual safe center; leave outside hazard readable.
      const railDistance=r.s-(S.s+(S.ds||0));if(railDistance< -8||railDistance>125)continue;
      const p=toWorld(r.s,r.cx,worldAlt+r.cy);
      if(!good(local(q.a,p)))continue;
      const v=q.rings[used++],h=Array.isArray(p)&&Number.isFinite(p[3])?p[3]:0;
      v.node.visible=true;v.node.position.copy(q.a);
      v.node.position.x-=Math.sin(h)*.09;v.node.position.z-=Math.cos(h)*.09;
      v.node.rotation.set(0,h,0);v.r=r;
      const age=Math.max(0,railDistance),close=1-clamp(age/42),breath=q.reduced?.8:.84+Math.sin(S.t*8)*.16;
      v.paint[0].material.opacity=(.54+close*.24)*breath;
      v.paint[1].material.opacity=(.21+close*.32)*breath;
      v.paint[2].material.opacity=q.reduced?0:(.23+close*.19)*breath;
      // Still geometry in reduced motion; the hole never changes size.
      v.paint[1].rotation.z=q.reduced?0:S.t*.37;
      v.paint[2].rotation.z=q.reduced?0:-S.t*.24;
    }
    for(let i=used;i<q.rings.length;i++){q.rings[i].node.visible=false;q.rings[i].r=null;}
  }
  function antennaFrame(q,S,toWorld){
    const e=api(),B=S.boss,seen=q.newParts;seen.clear();
    if(B&&!B.gone&&!B.dead&&!B.neoSweep&&!B.neoLaser){
      const ps=liveList(B.parts);const ss=S.s+(S.ds||0);
      for(const p of ps){
        if(p.kind!=='dish'||p.gone||!(p.charge>0)||p.s<ss+8)continue;
        local(q.a,toWorld(p.s,p.ox,worldAlt+p.oy));
        local(q.b,toWorld(ss+6,S.ox,worldAlt+S.oy));
        if(!good(q.a)||!good(q.b))continue;
        if(!q.oldParts.has(p))q.metrics.warning++;
        // Native antenna charge precedes a projectile. No continuous damaging beam is inferred.
        const power=.53+.36*(1-clamp(p.charge/.5));
        e.laser?.(q.fx,p,q.a,q.b,{phase:'warn',power,reduced:q.reduced});
        seen.add(p);
      }
    }
    for(const p of q.oldParts)if(!seen.has(p))e.laser?.(q.fx,p,null,null,{phase:'off'});
    q.newParts=q.oldParts;q.oldParts=seen;
  }
  function missileFrame(q,S,toWorld,dt){
    const e=api(),seen=q.newMis;seen.clear();
    for(const m of liveList(S.mis)){
      if(!m||m.dead||!Number.isFinite(m.s)||!Number.isFinite(m.ox)||!Number.isFinite(m.oy))continue;
      local(q.a,toWorld(m.s,m.ox,worldAlt+m.oy));
      if(!good(q.a))continue;
      // m is the stable object kept by native V157 while the missile actually exists.
      e.track?.(q.fx,m,q.a,dt,.58);seen.add(m);q.metrics.samples++;
    }
    for(const m of q.oldMis)if(!seen.has(m)){e.finish?.(q.fx,m);q.metrics.finish++;}
    q.newMis=q.oldMis;q.oldMis=seen;
  }
  function update(T,F,W,S,rawDt,toWorld,owns){
    if(typeof toWorld!=='function'||!S)return;
    const q=get(S)||build(T,F,W,S);if(!q)return;
    const t=Number.isFinite(S.t)?S.t:0, prev=q.lastT;
    if(prev!==null&&t<prev-.001){
      api().clear(q.fx);q.oldMis.clear();q.newMis.clear();q.oldParts.clear();q.newParts.clear();q.lastT=null;
      for(const p of q.art.pool)p.life=0;
      for(const w of q.art.waves){w.life=0;w.m.visible=false;}
    }
    const dt=clamp(q.lastT===null?rawDt:t-q.lastT,0,.055);q.lastT=t;
    q.reduced=Boolean(F?.neoReduced??S.neoReduced??window.NEO157_SETTINGS?.reduced??reducedPref?.matches);
    if(!owns?.boss)ringFrame(q,S,toWorld);
    if(W?._ringMatOuter){
      if(!q.ringBase)q.ringBase={mat:W._ringMatOuter,opacity:W._ringMatOuter.opacity};
      W._ringMatOuter.opacity=q.reduced?.035:.065;
    }
    if(dt>0){
      if(!owns?.ordnance)missileFrame(q,S,toWorld,dt);
      antennaFrame(q,S,toWorld);
      // Do not feed a fictitious global -Z boost to a curved raíl. Native engine/plumes stay the same.
      api().update(q.fx,{mode:2,reduced:q.reduced},dt);
    }
    // When S.t stands still, native pause/hit-stop also freezes these effects.
    artFrame(q.art,F,S,toWorld,dt,q.reduced,owns);
  }
  function shot(T,F,S,worldOrigin,worldDir,cab=false){
    const q=get(S);if(!q||!good(local(q.a,worldOrigin))||!good(local(q.dir,worldDir))||q.dir.lengthSq()<.0001)return;
    // Origin is supplied by the actual V157 shot hook, in front of camera and outside the cabin.
    localShot(q.art,q.a,q.dir.normalize(),Boolean(cab?.cab??cab));q.metrics.shots++;
  }
  function impact(T,F,S,worldPoint,power=1){
    const q=get(S);if(!q||!good(local(q.a,worldPoint)))return;
    const p=power===true||power?.large===true?1:clamp(Number(power));
    localImpact(q.art,q.a,p,q.reduced,q.lastT??0);
    if(p>=.92&&q.fx.light){
      q.fx.light.position.copy(q.a);q.fx.light.color.setHex(0xfdb679);q.fx.light.distance=8;
      q.fx.pulse=q.reduced?.24:.63;
    }
    q.metrics.impacts++;
  }
  function laser(T,F,S,key,start,end,opt={}){
    const q=get(S);if(!q||key==null)return;
    const a=local(q.a,start),b=local(q.b,end);
    api().laser?.(q.fx,key,a,b,{phase:opt.phase,reduced:opt.reduced??q.reduced,power:opt.power,groundY:opt.groundY});
  }
  function stats(S){
    const q=get(S);
    return q?{...q.metrics,trails:api()?.stats?.(q.fx),rings:q.rings.filter(b=>b.node.visible).length,style:'plasma',playerTrace:q.art.countP,enemyTrace:q.art.countE,fxVertices:q.art.n}:null;
  }
  function destroy(T,F,S){
    const q=get(S);if(!q)return;
    api()?.clear?.(q.fx);
    const geom=new Set(),mats=new Set();
    q.root.traverse(o=>{
      if(o.geometry)geom.add(o.geometry);
      for(const m of(Array.isArray(o.material)?o.material:o.material?[o.material]:[]))mats.add(m);
    });
    // The effect pool switches geometries at runtime; include currently dormant shapes too.
    Object.values(q.fx.geo||{}).forEach(g=>geom.add(g));
    for(const {o,visible} of q.legacy)o.visible=visible;
    if(q.ringBase)q.ringBase.mat.opacity=q.ringBase.opacity;
    q.root.removeFromParent();
    geom.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
    q.oldMis.clear();q.newMis.clear();q.oldParts.clear();q.newParts.clear();
    delete S[keyOf];
  }
  window.NEO157_FX_ART=true;
  window.NEO157_FX=Object.freeze({build,update,shot,impact,laser,stats,destroy});
})();
;
/* ORION 03B: Transmisor del Coro. Original voxel silhouette, three front-reading dishes and core.
   Pure rendering. No attacks or collision logic live in this module. +Z points toward the player. */
(() => {
 'use strict';
 const COLORS={plate:0x595664,upper:0x827b8a,undercut:0x292a37,trim:0x6d607b,gold:0xd5a358,magenta:0xd34389,cyan:0x67d3e2,pale:0xeaebde};
 const TAU=Math.PI*2;
 const FACES=[
  [[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],.83],
  [[-1,0,0],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]],.77],
  [[0,1,0],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],1.12],
  [[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],.49],
  [[0,0,1],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]],.98],
  [[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]],.66]
 ];
 const coord=(x,y,z)=>x+','+y+','+z;
 function originalHull(T){
  const vox=new Map(),add=(x,y,z,c)=>vox.set(coord(x,y,z),{x,y,z,c});
  const box=(x0,y0,z0,x1,y1,z1,c)=>{for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)add(x,y,z,c);};
  // Original V157 model: stepped, mirrored armored bow, wing tips in old ORION gold.
  for(let z=-11;z<=11;z++){
   const h=z>6?Math.max(2,12-z):z<-7?4:7;
   for(let x=0;x<=h;x++)for(let y=0;y<=4;y++){
    if(y===4&&x>4)continue;
    add(x,y,z,y===4?COLORS.upper:y===0?COLORS.undercut:x===h?COLORS.trim:COLORS.plate);
   }
  }
  for(let x=6;x<=14;x++)for(let z=-7;z<=3;z++)
   if(z<=3-(x-6)*.8&&z>=-7+(x-6)*.3)
    for(let y=1;y<=2;y++)add(x,y,z,x>12?COLORS.gold:y===2?COLORS.upper:COLORS.trim);
  for(let z=-9;z<=8;z+=2)add(0,5,z,z%4===0?COLORS.magenta:COLORS.gold);
  for(const x of [0,4])box(x-1,1,-12,x+1,3,-12,0x523d60);
  box(2,5,-3,4,6,1,COLORS.undercut);
  for(const v of [...vox.values()])if(v.x!==0&&!vox.has(coord(-v.x,v.y,v.z)))add(-v.x,v.y,v.z,v.c);
  const position=[],color=[],normal=[],tmp=new T.Color(),tri=[0,1,2,0,2,3];
  for(const v of vox.values())for(const [n,p,shade] of FACES){
   if(vox.has(coord(v.x+n[0],v.y+n[1],v.z+n[2])))continue;
   tmp.setHex(v.c);
   const variation=1+(((v.x*19+v.y*5+v.z*7)%7+7)%7-3)*.024;
   for(const i of tri){
    const q=p[i];
    position.push((v.x+q[0]-.5)*1.01,(v.y+q[1]-2.75)*.81,(v.z+q[2]-.5)*.64);
    color.push(tmp.r*shade*variation,tmp.g*shade*variation,tmp.b*shade*variation);
    normal.push(...n);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geo.computeBoundingSphere();
  return geo;
 }
 function makeDishSurface(T){
  const pos=[],idx=[],rows=5,sides=28,rad=1.98;
  for(let j=0;j<=rows;j++)for(let i=0;i<sides;i++){
   const a=i/sides*TAU,r=(.002+j/rows*(1-.002))*rad;
   pos.push(Math.cos(a)*r,Math.sin(a)*r*.90,.17+(r/rad)**1.85*.44);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
   const a=j*sides+i,b=j*sides+(i+1)%sides,c=b+sides,d=a+sides;
   idx.push(a,b,d,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return g;
 }
 function batchStatic(T,parent,except=[]){
  const bins=new Map(),skip=new Set(except),v=new T.Vector3(),n=new T.Vector3();
  const nm=new T.Matrix3();
  for(const a of parent.children){
   if(!a.isMesh||skip.has(a)||a.geometry.getAttribute('color'))continue;
   if(!bins.has(a.material))bins.set(a.material,[]);
   bins.get(a.material).push(a);
  }
  for(const [mat,objects] of bins){
   if(objects.length<=1)continue;
   const ps=[],ns=[];
   for(const a of objects){
    a.updateMatrix();nm.getNormalMatrix(a.matrix);
    const indexed=!!a.geometry.index,g=indexed?a.geometry.toNonIndexed():a.geometry;
    const p=g.getAttribute('position'),normal=g.getAttribute('normal');
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(a.matrix);
     n.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
     ps.push(v.x,v.y,v.z);ns.push(n.x,n.y,n.z);
    }
    if(indexed)g.dispose();parent.remove(a);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(ps,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));g.computeBoundingSphere();
   parent.add(new T.Mesh(g,mat));
  }
 }
 function build(T, native){
  const group=new T.Group();group.name='Transmisor del Coro · 03B';
  const geom={box:new T.BoxGeometry(1,1,1),dish:makeDishSurface(T),
   dishRim:new T.TorusGeometry(1.98,.104,6,30),
   oct:new T.OctahedronGeometry(1,0),shield:new T.IcosahedronGeometry(1,1),
   ring:new T.TorusGeometry(1,.044,6,36),
   rotor:new T.TorusGeometry(2.49,.19,7,30),
   pipe:new T.CylinderGeometry(.16,.16,1,7),
   hub:new T.CylinderGeometry(.62,.67,.40,12),
   fan:new T.CylinderGeometry(2.58,2.77,.82,18),
   fanInner:new T.CylinderGeometry(2.0,2.0,.07,21)
  };
  const m={
   hull:new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.72,emissive:0x542e79,emissiveIntensity:.24}),
   panel:new T.MeshStandardMaterial({color:0x605175,metalness:.43,roughness:.64,emissive:0x352241,emissiveIntensity:.19}),
   gold:new T.MeshStandardMaterial({color:COLORS.gold,metalness:.32,roughness:.58,emissive:0x43240c,emissiveIntensity:.22}),
   dark:new T.MeshStandardMaterial({color:COLORS.undercut,metalness:.37,roughness:.83,emissive:0x2a1c3e,emissiveIntensity:.22}),
   bowl:new T.MeshStandardMaterial({color:0xb8a4c8,metalness:.55,roughness:.39,emissive:0x4c376d,emissiveIntensity:.3,side:T.DoubleSide}),
   pale:new T.MeshBasicMaterial({color:COLORS.pale}),paleDish:new T.MeshBasicMaterial({color:COLORS.pale,side:T.DoubleSide}),
   cyan:new T.MeshBasicMaterial({color:0x62dbed}),
   pink:new T.MeshBasicMaterial({color:0xdb5d9c}),
   amber:new T.MeshBasicMaterial({color:0xe6a751}),
   off:new T.MeshBasicMaterial({color:0x6a5677}),
   glass:new T.MeshBasicMaterial({color:0x3da5d2,opacity:.09,transparent:true,depthWrite:false,side:T.DoubleSide}),
   shield:new T.MeshBasicMaterial({color:0x72e7f9,opacity:.47,transparent:true,depthWrite:false,wireframe:true}),
   magenta:new T.MeshBasicMaterial({color:0xf16dc0})
  };
  function add(parent,geo,mat,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
   const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  }
  function box(parent,mat,x,y,z,sx,sy,sz){return add(parent,geom.box,mat,x,y,z,sx,sy,sz);}
  const hull=add(group,originalHull(T),m.hull,0,1.9,0,1.08,1.53,1.40);
  if(native){
   // Matrix transforms authored in the previous visual edition use the opposite longitudinal axis.
   group.rotation.y=Math.PI;
   const value={value:.5};
   for(const mat of Object.values(m))if(mat.isMeshStandardMaterial){
    mat.onBeforeCompile=shader=>{
     shader.uniforms.uCoroKey=value;
     shader.fragmentShader='uniform float uCoroKey;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
      vec3 n=normalize(normal);
      float softK=max(0.0,dot(n,normalize(vec3(-.53,.61,.58))));
      float rimK=pow(clamp(1.0-abs(dot(n,normalize(vViewPosition))),0.0,1.0),2.7);
      float shoulderK=max(0.0,dot(n,normalize(vec3(.50,.21,.76))));
      outgoingLight+=diffuseColor.rgb*(vec3(.39,.44,.55)+softK*vec3(1.42,1.06,.78)+shoulderK*vec3(.23,.36,.57))*(.85+.24*uCoroKey);
      outgoingLight+=rimK*vec3(.015,.021,.036);
      #include <output_fragment>`);
    };mat.customProgramCacheKey=()=> 'orion-03b-transmitter-local-v1';
   }
   group.userData.artKey=value;
  }
  // Raised framework, color-blocked wing tips, fine front inlays and distinct three-dish pylons.
  for(const side of [-1,1]){
   const wing=box(group,m.panel,side*10.7,native?3.0:.72,-.50,6.1,.35,4.2);wing.rotation.y=side*.18;
   const tip=box(group,m.gold,side*13.46,native?2.35:.27,-.55,2.1,.51,2.1);tip.rotation.y=side*.22;
   for(let n=0;n<3;n++)box(group,n===2?m.pink:m.gold,side*(7.6+n*1.14),.12,2.28-n*.34,.57,.11,.08);
   box(group,m.dark,side*3.35,.61,6.87,2.5,.34,.23);
   for(let n=0;n<7;n++)box(group,n%2?m.off:m.amber,side*(2.33+.31*n),.60,7.02,.16,.075,.045);
   box(group,m.cyan,side*5.15,-.55,6.65,.89,.105,.065);
   const canopy=box(group,m.dark,side*3.57,2.30,-.46,2.0,.57,1.91);
   canopy.rotation.y=side*.12;
   box(group,m.pink,side*3.77,2.02,.55,.44,.12,.06);
  }
  // The aft dorsal spine reads behind the dishes without adding a false weak-point glow.
  box(group,m.dark,0,3.44,-3.96,2.1,1.67,4.7);
  box(group,m.panel,0,4.41,-4.24,1.82,.31,3.94);
  for(const side of [-1,1]){
   const fin=box(group,m.panel,side*.73,4.34,-5.22,.13,1.98,2.61);fin.rotation.x=-.26;
   box(group,m.gold,side*.73,5.27,-5.40,.11,.14,1.95);
  }
  const fans=[];
  for(const side of [-1,1]){
   const f=new T.Group();f.position.set(side*12.98,native?2.45:-.08,native?1.95:.98);group.add(f);
   const surround=add(f,geom.fan,m.dark);surround.rotation.x=Math.PI/2;
   const bed=add(f,geom.fanInner,m.panel,0,0,.47);bed.rotation.x=Math.PI/2;
   add(f,geom.rotor,m.pink,0,0,.50);
   const inset=add(f,geom.ring,m.cyan,0,0,.58,1.25,1.25,1.25);
   const hub=add(f,geom.hub,m.dark,0,0,.55);hub.rotation.x=Math.PI/2;
   const blades=new T.Group();blades.position.z=.63;f.add(blades);
   for(let i=0;i<8;i++){
    const a=TAU*i/8,r=1.28;
    const b=box(blades,i%2?m.panel:m.gold,Math.cos(a)*r,Math.sin(a)*r,0,1.23,.26,.085);b.rotation.z=a+side*.37;
    box(blades,m.cyan,Math.cos(a)*1.78,Math.sin(a)*1.78,.025,.11,.11,.07);
   }
   batchStatic(T,blades);
   batchStatic(T,f,[inset]);
   fans.push({blades,side,inset});
  }
  const nodes=[],dish=[],sockets=native?native.dishes:[[-8.4,.30,5],[0,2.8,3.60],[8.4,.30,5]];
  for(let i=0;i<sockets.length;i++){
   const [x,y,z]=sockets[i],holder=new T.Group();
   holder.name='Antena '+(i+1);holder.position.set(x,y,z);group.add(holder);nodes.push(holder);
   // Plinth is separate: the broken antenna leaves a visibly wrecked support.
   box(group,m.dark,x,y-1.42,z-.86,.99,1.75,1.04);
   box(group,m.gold,x,y-1.84,z-.58,1.30,.16,.40);
   const broken=new T.Group();broken.position.set(x,y-.88,z-.60);group.add(broken);broken.visible=false;
   const remnant=box(broken,m.dark,0,0,0,.80,.99,1.13);remnant.rotation.z=i===1?.44:-.35;
   const crack=box(broken,m.amber,.29,.45,.58,.47,.08,.08);crack.rotation.z=-.66;
   const dishG=new T.Group();if(native)dishG.scale.setScalar(1.36);holder.add(dishG);
   const bowl=add(dishG,geom.dish,m.bowl);
   add(dishG,geom.dishRim,m.gold,0,0,.55,1,.90,1);
   const petals=[];
   for(let q=0;q<4;q++){
    const a=q*TAU/4,seg=new T.Group();seg.position.set(Math.cos(a)*1.64,Math.sin(a)*1.47,.66);seg.rotation.z=a;dishG.add(seg);
    box(seg,m.panel,.12,0,.03,.87,.41,.19);
    const lamp=box(seg,m.pink,.49,0,.14,.36,.19,.04);
    box(seg,m.pale,-.18,0,.14,.115,.08,.06);petals.push({seg,lamp,a});
   }
   for(let q=0;q<3;q++){
    const a=q*TAU/3+.26,l=add(dishG,geom.pipe,m.dark,Math.cos(a)*.56,Math.sin(a)*.53,.63,.54,1.14,.54);
    const n=new T.Vector3(-Math.cos(a)*.9,-Math.sin(a)*.82,1);n.normalize();l.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);
   }
   const lens=add(dishG,geom.oct,m.pink,0,0,.94,.39,.39,.44);
   const lip=add(dishG,geom.ring,m.pale,0,0,.91,.48,.48,.48);
   dish.push({holder,dishG,bowl,petals,lens,lip,broken});
  }
  const core=new T.Group();core.name='Núcleo';core.position.set(...(native?native.core:[0,-.10,7.65]));if(native)core.scale.setScalar(1.42);group.add(core);
  for(const side of [-1,1]){
   const arm=box(core,m.dark,side*1.91,0,-.33,1.02,2.1,.52);arm.rotation.z=side*.18;
   box(core,m.amber,side*1.93,-.22,.02,.57,.092,.08);
  }
  const beacon=add(core,geom.oct,m.magenta,0,0,0,.94,1.04,.92);
  const coreR=add(core,geom.ring,m.gold,0,0,.12,1.44,1.44,1.44);
  const coreGlass=add(core,geom.shield,m.glass,0,0,.09,1.99,1.83,1.16);
  const coreShield=add(core,geom.shield,m.shield,0,0,.11,2,1.84,1.17);
  const light=new T.PointLight(0xff76c9,0.0,10,2);light.position.set(0,.15,1);if(!native)core.add(light);
  batchStatic(T,group,[hull]);
  update({group,geom,m,hull,nodes,dish,fans,core,beacon,coreR,coreGlass,coreShield,light},{t:0,phase:1});
  return {group,geom,m,hull,nodes,core,dish,fans,beacon,coreR,coreGlass,coreShield,light};
 }
 const clamp=x=>Math.min(1,Math.max(0,Number(x)||0));
 function update(model,state={},dt=.016){
  const t=Number(state.t)||0,m=model.m;
  const phase=Number(state.phase)||1;
  const exposed=phase>=2;
  const hits=state.hits||[],broken=state.broken||[];
  const warn=state.warn;
  const power=i=>Array.isArray(warn)?clamp(warn[i]):warn&&typeof warn==='object'?(warn.index===i?clamp(warn.power??warn.value??1):0):clamp(warn);
  for(const f of model.fans){
   f.blades.rotation.z=t*(exposed?6.3:3.1)*f.side;
   f.inset.scale.setScalar(1.31+Math.sin(t*5+f.side)*.045);
  }
  for(let i=0;i<model.dish.length;i++){
   const d=model.dish[i],gone=!!broken[i],p=power(i),flash=clamp(hits[i]);
   d.holder.visible=!gone;d.broken.visible=gone;
   if(gone)continue;
   d.dishG.rotation.z=Math.sin(t*1.85+i*.95)*.056;
   d.dishG.rotation.y=Math.sin(t*.89+i)*.15;
   d.lens.material=flash>.12?m.pale:p>.05?m.amber:m.pink;
   d.bowl.material=flash>.24?m.paleDish:m.bowl;
   d.lens.scale.setScalar(.36+.24*p+.08*flash);
   d.lip.scale.setScalar(.46+.22*p+Math.sin(t*4+i)*.021);
   for(const a of d.petals){
    const k=1.64+p*.43;
    a.seg.position.x=Math.cos(a.a)*k;a.seg.position.y=Math.sin(a.a)*k*.90;
    a.seg.rotation.y=p*.28;
    a.lamp.material=p>.12?m.amber:m.pink;
   }
  }
  const cflash=clamp(hits[3]);model.coreGlass.visible=!exposed;model.coreShield.visible=!exposed;
  model.coreShield.material.opacity=.35+.095*Math.sin(t*3)+clamp(state.shieldHit)*.27;
  model.coreShield.rotation.z=t*.15;model.coreGlass.rotation.z=t*.15;
  model.beacon.rotation.z=t*.83;model.beacon.rotation.y=t*1.15;
  const flare=1+(exposed?.12:.035)*Math.sin(t*6)+cflash*.17;
  model.beacon.scale.set(.94*flare,1.02*flare,.92*flare);
  model.beacon.material=cflash>.22?m.pale:exposed?m.magenta:m.cyan;
  model.coreR.material=exposed?m.pink:m.cyan;model.coreR.rotation.z=t*.34;
  model.light.color.setHex(exposed?0xff7ac9:0x5adaf8);
  model.light.intensity=(exposed?2.45:.90)+cflash*.86;
 }
 function install(T, B, factory){
  const pos=p=>[-p.lx,p.ly,-p.lz];
  const art=build(T,{dishes:B.parts.filter(p=>p.kind==='dish').map(pos),core:pos(B.core)});
  const legacy=[...factory.children];legacy.forEach(x=>{x.visible=false;});factory.add(art.group);
  B.neoVisual={art,legacy};
 }
 function frame(T,B,S,dt){
  if(!B.neoVisual)return;
  const {art,legacy}=B.neoVisual;
  for(const x of legacy)x.visible=false;
  const red=B.phase===2;art.group.userData.artKey.value=red?.46:.81;
  art.core.visible=!B.core.gone;
  update(art,{t:B.t,phase:B.phase,hits:B.parts.map(p=>p.hit>0?p.hit/.115:0),broken:B.parts.map(p=>p.gone),warn:B.parts.map(p=>p.charge>0?Math.min(1,.22+(1-p.charge/.5)*.8):0),shieldHit:B.core.shHit},dt);
 }
 function dispose(B){
  const model=B?.neoVisual?.art;if(!model)return;
  const g=new Set(Object.values(model.geom)),m=new Set(Object.values(model.m));
  model.group.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)m.add(o.material);});
  model.group.removeFromParent();g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());
 }
 window.NEO157_TRANSMITTER=Object.freeze({install,frame,dispose});
})();
;
/* Neo Alba · nighttime architectural signs. World space only; no bloom, gameplay, or light flicker. */
(() => {
 'use strict';
 const active=new WeakMap();
 const palette=[[.08,.72,.95],[.54,.25,.83],[.93,.48,.12],[.15,.84,.69]];
 const labels=[['NEO','ALBA','DISTRITO 03'],['MERCADO','24 H','GALERÍA'],['HOTEL','07','NEO ALBA'],['ARCADA','B','NIVEL 02'],['CINE','LUMA','ENTRADA'],['TALLER','NORTE','SERVICIO']];
 const clamp=n=>Math.max(0,Math.min(1,n)), smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
 const tex=(T)=>{
  const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d');
  for(let i=0;i<6;i++){
   const x=i%3*256,y=(i/3|0)*256,a=labels[i];g.save();g.translate(x,y);
   g.fillStyle='#061728';g.fillRect(0,0,256,256);
   g.strokeStyle='#1b344c';g.lineWidth=7;g.strokeRect(11,11,234,234);
   g.strokeStyle='#c9d3dc';g.lineWidth=3.0;g.strokeRect(31,28,194,158);
   g.fillStyle='#fcfcfc';g.font='800 52px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText(a[0],128,82,166);g.fillText(a[1],128,139,166);
   g.font='700 18px Arial,sans-serif';g.fillText(a[2],128,214,177);
   g.restore();
  }
  const t=new T.CanvasTexture(c);t.encoding=T.LinearEncoding;t.anisotropy=4;return t;
 };
 // One static batch per material and per street chunk.
 const writer=()=>({p:[],uv:[],ink:[]});
 function quad(w,at,col,uv=[[0,0],[1,0],[1,1],[0,1]]){
  for(const k of [0,1,2,0,2,3]){w.p.push(at[k][0],at[k][1],at[k][2]);w.uv.push(...uv[k]);w.ink.push(...col);}
 }
 function mesh(T,w,mat){
  if(!w.p.length)return null;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(w.p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(w.uv,2));g.setAttribute('neonInk',new T.Float32BufferAttribute(w.ink,3));
  g.computeBoundingSphere();return new T.Mesh(g,mat);
 }
 function material(T,a,art,mode){
  return new T.ShaderMaterial({uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),opacityN:a,signN:{value:art}},fog:true,transparent:true,
   depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   blending:mode===0?T.NormalBlending:T.AdditiveBlending,
   vertexShader:`
    attribute vec3 neonInk;
    varying vec2 vUVn; varying vec3 vInkn;
    #include <fog_pars_vertex>
    void main(){vUVn=uv;vInkn=neonInk;vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
   fragmentShader:`
    uniform float opacityN;uniform sampler2D signN;
    varying vec2 vUVn;varying vec3 vInkn;
    #include <fog_pars_fragment>
    void main(){
     float k=opacityN;
     ${mode===0?`
     float glyph=texture2D(signN,vUVn).r;
     vec3 ink=mix(vec3(.023,.037,.063)+vInkn*.13,vInkn*2.35,smoothstep(.10,.80,glyph));
     ink+=vec3(.19,.23,.26)*pow(glyph,2.4);
     gl_FragColor=vec4(ink,k);`:mode===1?`
     float d=abs(vUVn.x-.5)*2.;
     float soft=pow(max(0.,1.-d),3.7);
     float core=1.-smoothstep(.030,.145,d);
     float caps=smoothstep(.0,.034,vUVn.y)*(1.-smoothstep(.966,1.,vUVn.y));
     gl_FragColor=vec4(vInkn*(1.12+.80*core)+vec3(.18,.22,.26)*core,caps*k*(soft*.50+core*.63));`:`
     float x=abs(vUVn.x-.5)*2.;
     float d=abs(vUVn.y-.52)*2.;
     float smoothFoot=(1.-smoothstep(.12,1.,x))*(1.-smoothstep(.08,1.08,d));
     float ripple=.70+.30*cos((vUVn.y+.014*sin(vUVn.x*17.))*73.);
     float shape=smoothFoot*smoothFoot*(.78+.22*ripple);
     gl_FragColor=vec4(vInkn*1.08,k*shape*.63);`}
     #include <tonemapping_fragment>
     #include <encodings_fragment>
     #include <fog_fragment>
    }`});
 }
 function build(T,F,W,at){
  const root=new T.Group();root.name='Neo Alba · distritos nocturnos';
  const power={value:0},art=tex(T), mats=[0,1,2].map(n=>material(T,power,art,n)), seg=new Map();
  const set=s=>{const key=Math.floor(s/250);if(!seg.has(key))seg.set(key,{a:[writer(),writer(),writer()],center:key*250+125});return seg.get(key).a;};
  let signs=0,rails=0;
  // Large district markers spaced apart from the safety lane. Pixel glyphs are interior to the panel.
  for(let i=0,s=2128;s<4820;i++,s+=54+(i%3)*8){
   for(const side of [-1,1]){
    const q=s+(side===1?22:0), ox=side*(16.45+(i%3)*.31), type=(i*3+(side===1?2:0))%6;
    const c=palette[(i+(side===1?1:0))%4], y=8.3+(i%4)*2.25, half=1.95+(i%3)*.16;
    const m=set(q);
    const plate=(dx,h)=>at(q,ox+dx,y+h);
    const aw=type%3,ah=type/3|0,u0=(aw*256+3)/768,u1=((aw+1)*256-3)/768;
    const v1=1-(ah*256+3)/512,v0=1-((ah+1)*256-3)/512;
    quad(m[0],[plate(half,-2.9),plate(-half,-2.9),plate(-half,2.9),plate(half,2.9)],c,[[u1,v0],[u0,v0],[u0,v1],[u1,v1]]);
    // Twin tubes hugged to the shell, never intruding into the central flight corridor.
    for(const n of [0,1]){
     const px=side*(17.2+n*.65+(i%2)*.40), end=y+5.0+(i%3)*2.2-n*2.7;
     const o=(x,t)=>at(q+.11,px+x,t);
     quad(m[1],[o(-.57,1.8),o(.57,1.8),o(.57,end),o(-.57,end)],c);
     rails++;
    }
    const sheen=(d,x)=>at(q+d,side*(12.0+x),.123);
    quad(m[2],[sheen(-9,-3.6),sheen(-9,3.6),sheen(21,3.6),sheen(21,-3.6)],c);
    // Secondary low spill colors nearby ledges, producing a grounded rather than airborne halo.
    const bottom=(d,x)=>at(q+d,side*(16.1+x),.41);
    quad(m[2],[bottom(-5,-1.7),bottom(-5,1.7),bottom(13,1.7),bottom(13,-1.7)],c);
    signs++;
   }
  }
  // Each avenue approach gets a large, distinct marquee in front of the building wall.
  // They remain to the side of the navigable corridor even in chase parallax.
  for(const [q,side,y,type,col] of [[2253,-1,13.3,0,0],[2226,1,16.0,4,1],[2360,-1,14.4,1,3],[2458,1,15.2,2,2],[2638,-1,16.5,3,0]]){
   const m=set(q), c=palette[col], x=side*17.4, A=(dx,dy)=>at(q,x+dx,y+dy);
   const cx=type%3,cy=type/3|0,u0=(256*cx+3)/768,u1=(256*(cx+1)-3)/768,v1=1-(256*cy+3)/512,v0=1-(256*(cy+1)-3)/512;
   quad(m[0],[A(2.5,-4.6),A(-2.5,-4.6),A(-2.5,4.6),A(2.5,4.6)],c,[[u1,v0],[u0,v0],[u0,v1],[u1,v1]]);
   for(const e of [-2.7,2.7]){
    const f=(xx,yy)=>at(q-.02,x+e+xx,y+yy);
    quad(m[1],[f(-.66,-6.8),f(.66,-6.8),f(.66,6.8),f(-.66,6.8)],c);rails++;
   }
   const spill=(a,b)=>at(q+a,side*(12.1+b),.14);
   quad(m[2],[spill(-14,-3.6),spill(-14,3.8),spill(22,3.8),spill(22,-3.6)],c);
   signs++;
  }
  const batches=[];
  for(const data of seg.values()){
   const g=new T.Group();root.add(g);g.visible=false;
   for(let i=0;i<3;i++){const m=mesh(T,data.a[i],mats[i]);if(m){m.renderOrder=1+i;g.add(m);}}
   batches.push({g,center:data.center});
  }
  F.sc.add(root);root.visible=false;
  active.set(F,{root,power,art,mats,batches,signs,rails});
 }
 function update(T,F,W,S){
  const q=active.get(F);if(!q)return;
  q.power.value=smooth(2060,2160,S.s);
  q.root.visible=q.power.value>.002;
  if(!q.root.visible)return;
  for(const b of q.batches)b.g.visible=b.center>S.s-165&&b.center<S.s+533;
 }
 function destroy(T,F){
  const q=active.get(F);if(!q)return;
  q.root.traverse(o=>o.geometry?.dispose());q.mats.forEach(m=>m.dispose());q.art.dispose();
  q.root.removeFromParent();active.delete(F);
 }
 function stats(F){const q=active.get(F);return q?{signs:q.signs,tubes:q.rails,power:q.power.value,groups:q.batches.filter(b=>b.g.visible).length}:null;}
 window.NEO157_NEON=Object.freeze({build,update,destroy,stats});
})();
;
(function(){
  'use strict';
  const sections=['Avenida','Zona industrial','Túnel del metro','Transmisor del Coro'];
  let live=null;
  const hudHTML=`
    <div class="neo-instruments" aria-label="Instrumentos de vuelo">
      <div class="neo-meter" data-meter="hull"><div class="neo-meter-label"><span>Casco</span> <b data-ui="hull"></b></div><div class="neo-meterbar"><i data-ui="hullbar"></i></div></div>
      <div class="neo-meter" data-meter="nitro"><div class="neo-meter-label"><span>Nitro</span> <b data-ui="nitro"></b></div><div class="neo-meterbar"><i data-ui="nitrobar"></i></div></div>
      <div class="neo-missile" data-ui="missile"><span>Misil</span> <div class="neo-segments" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div> <b data-ui="lock"></b></div>
    </div>
    <div class="neo-flight-mini"><span class="neo-dash-key" data-ui="dash"></span><span class="neo-combo" data-ui="combo" hidden></span></div>
    <div class="neo-route" aria-label="Ruta de la misión">
      <div class="neo-nav">
        <div class="neo-route-label"><span data-ui="view"></span> <b data-ui="progress"></b></div>
        <strong data-ui="section"></strong>
        <div class="neo-route-track"><div class="neo-routebar"><i data-ui="routebar"></i></div><i class="neo-route-knot"></i><i class="neo-route-knot"></i><i class="neo-route-knot"></i></div>
      </div>
      <div class="neo-target" data-ui="target" hidden>
        <div class="neo-target-label"><span data-ui="targettitle"></span> <b data-ui="targetvalue"></b></div>
        <div class="neo-targetbar"><i data-ui="targetbar"></i></div>
      </div>
    </div>
    <div class="neo-hazard" data-ui="hazard" hidden><span data-ui="cuedir" aria-hidden="true"></span><span data-ui="cuetext"></span></div>
    <p class="neo-keyhint"><kbd>J/Z</kbd> disparo · <kbd>X</kbd> mantén y suelta · <kbd>Espacio</kbd> esquiva · <kbd>Mayús</kbd> nitro</p>
    <p class="neo-touchhint">Arrastra para pilotar</p>`;
  function mount(F){
    if(live?.root===F.root){live.F=F;return live;}
    F.root.classList.add('neo-ui');
    document.body.dataset.neoTouch=String(matchMedia('(pointer:coarse)').matches);
    const hud=document.createElement('div');hud.className='neo-hud';hud.innerHTML=hudHTML;
    F.root.append(hud);
    const refs=Object.create(null);
    hud.querySelectorAll('[data-ui]').forEach(n=>{refs[n.dataset.ui]=n;});
    const mk=(key,label,hint='')=>{
      const btn=F.root.querySelector('.q7-btns [data-a="'+key+'"]');
      if(!btn)return null;
      btn.textContent=label;
      if(hint){const note=document.createElement('span');note.textContent=hint;btn.appendChild(note);}
      btn.setAttribute('aria-label',key==='mis'?'Misiles: mantenlo pulsado para fijar y suelta para lanzar':label);
      return btn;
    };
    const fire=mk('fire','Disparo'),nitro=mk('nitro','Nitro'),mis=mk('mis','Misil','Mantén'),dodge=mk('dodge','Esquiva');
    const pause=F.root.querySelector('.q7-pausa');
    const load=F.root.querySelector('.q7-ld');
    const loadingbar=document.createElement('div');
    loadingbar.className='neo-loading-bar';loadingbar.innerHTML='<i></i>';
    loadingbar.setAttribute('aria-hidden','true');
    load?.appendChild(loadingbar);
    live={root:F.root,F,hud,refs,fire,nitro,mis,dodge,pause,load,loadingbar,segments:[...refs.missile.querySelectorAll('i')],time:0,lastPaused:false};
    /* Native handlers act on pointerdown. Provide keyboard/button activation without
     * firing twice on a real pointer click (and keep focus out of the hidden layer). */
    F.root.addEventListener('click',e=>{
      if(e.detail!==0||!window.V157?.on)return;
      const a=e.target.closest('button[data-a]')?.dataset.a;
      if(a==='pause'||a==='resume'){e.preventDefault();live.F.paused=a==='pause';}
      if(a==='exit'||a==='quit'){e.preventDefault();window.V157.end(false,true);}
    });
    return live;
  }
  const cap=v=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0;
  const at=(el,t)=>{if(el.textContent!==t)el.textContent=t;};
  const bar=(el,x)=>{const a='scaleX('+cap(x).toFixed(3)+')';if(el.style.transform!==a)el.style.transform=a;};
  const data=(el,k,v)=>{v=String(v);if(el.dataset[k]!==v)el.dataset[k]=v;};
  function render(F,S){
    if(!F?.root||!S)return;
    const ui=mount(F), d=ui.refs;
    if(ui.hud.hidden)ui.hud.hidden=false;
    /* Focus restoration is event/state based, not performed during regular frames. */
    const isPaused=Boolean(F.paused);
    if(isPaused!==ui.lastPaused){
      const toggle=ui.root.querySelector('.q7-top [data-a="pause"]');
      toggle?.setAttribute('aria-pressed',String(isPaused));
      if(isPaused)ui.pause?.querySelector('[data-a="resume"]')?.focus({preventScroll:true});
      else if(ui.pause?.contains(document.activeElement))toggle?.focus({preventScroll:true});
      ui.lastPaused=isPaused;
    }
    const now=performance.now();
    if(now<ui.time)return;ui.time=now+75;
    const hull=cap(S.hull/100), available=Number.isFinite(S.nitro), nitro=cap(S.nitro);
    at(d.hull,Math.round(hull*100)+'%');bar(d.hullbar,hull);
    at(d.nitro,available?Math.round(nitro*100)+'%':'—');bar(d.nitrobar,nitro);
    data(d.hull.closest('.neo-meter'),'alert',hull<=.3);
    data(d.nitro.closest('.neo-meter'),'active',Boolean(S.nitroOn));
    if(ui.nitro)ui.nitro.setAttribute('aria-pressed',String(Boolean(S.nitroOn)));
    const locks=Array.isArray(S.locks)?S.locks.length:0;
    const holding=Boolean(F.misHeld), loading=S.misCd>0;
    data(d.missile,'mode',loading?'loading':holding?'held':'ready');
    at(d.lock,loading?'Recargando':holding?(locks?locks+'/6 fijados':'Buscando'):'Listo');
    ui.segments.forEach((s,i)=>s.classList.toggle('is-set',i<locks));
    if(ui.mis)ui.mis.setAttribute('aria-pressed',String(holding));
    at(d.dash,S.rollCd>0?'Esquiva · espera':'Esquiva lista');
    data(d.dash,'ready',S.rollCd<=0);
    d.combo.hidden=!(S.combo>1);
    if(!d.combo.hidden)at(d.combo,'Combo ×'+Math.min(8,1+Math.floor(S.combo/3)));
    const s=Number(S.s)||0, goal=2160;
    const k=S.boss||s>=2120?3:s>=1365?2:s>=670?1:0;
    const prog=S.boss?.gone?1:Math.min(.96,s/goal*.96);
    at(d.view,S.mode==='top'?'CENITAL':S.mode==='cock'?'CABINA':'PERSECUCIÓN');at(d.section,sections[k]);
    at(d.progress,Math.round(prog*100)+'%');
    bar(d.routebar,prog);
    ui.hud.querySelectorAll('.neo-route-knot').forEach((el,i)=>el.classList.toggle('is-active',i<k));
    const cue=S.cue;
    d.hazard.hidden=!(cue?.text && !S.boss);
    if(!d.hazard.hidden){
      at(d.cuedir,cue.dir<0?'←':cue.dir>0?'→':'◇');
      at(d.cuetext,cue.text);
    }
    const b=S.boss;
    d.target.hidden=!(b&&!b.gone&&Array.isArray(b.parts));
    if(!d.target.hidden){
      let hp=0,mx=0,dishes=0;
      for(const p of b.parts){mx+=Number(p.max)||0;if(!p.gone){hp+=Math.max(0,Number(p.hp)||0);if(p.kind==='dish')dishes++;}}
      at(d.targettitle,b.phase===2?'Expuesto':'Antenas '+dishes);
      at(d.targetvalue,Math.round(cap(hp/mx)*100)+'%');
      bar(d.targetbar,hp/mx);
    }
  }
  function loading(F,status){
    if(!F?.root)return;
    const ui=mount(F);
    ui.hud.hidden=true;ui.lastPaused=false;ui.time=0;
    if(typeof status?.phase==='string'){
      const label=ui.load?.querySelector('span');
      if(label)at(label,status.phase.replace('Vector','ORION'));
    }
    if(ui.loadingbar && Number.isFinite(status?.pct))ui.loadingbar.firstElementChild.style.width=Math.max(0,Math.min(100,status.pct))+'%';
  }
  window.NEO157_UI={frame:render,loading};
})();
;
/* Neo Alba · motor y foley del Vector, sintetizados en el AudioContext existente. */
(() => {
  'use strict';
  const rooms=new WeakMap(), stock=new WeakMap();
  const tau=Math.PI*2;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(n)?n:0));
  const touch=()=>typeof navigator!=='undefined'&&navigator.maxTouchPoints>0;
  const profile={
    // [duration, volume, minimum spacing]. Tonal: [delay, life, startHz, endHz, gain, wave, attack].
    // Noise: [delay, life, centerHz, lowerHz, gain, attack]; two one-pole filters shape the grain.
    rail:[.155,.30,.043,[[0,.100,200,58,.75,0,.002],[0,.057,1150,302,.34,1,.001],[.009,.076,422,161,.16,0,.009]],[[0,.052,3150,860,.66,.0015],[.013,.105,930,200,.22,.006]]],
    missile:[.386,.39,.105,[[0,.212,119,38,.51,0,.017],[.054,.233,274,468,.15,1,.022]],[[0,.082,2690,432,.81,.005],[.042,.327,1730,815,.50,.035],[.090,.250,262,95,.48,.015]]],
    impact:[.161,.33,.048,[[0,.118,171,60,.58,0,.001],[.002,.058,1700,728,.25,1,.001],[.014,.098,487,236,.17,0,.002]],[[0,.119,1760,620,.88,.001],[.006,.132,441,89,.63,.003]]],
    shield:[.196,.24,.055,[[0,.127,1175,925,.43,0,.002],[.006,.169,744,636,.32,0,.005],[.018,.133,1840,1462,.24,1,.006]],[[0,.067,3210,1115,.48,.002]]],
    damage:[.282,.38,.115,[[0,.226,95,37,.57,0,.001],[.023,.135,446,109,.22,1,.008],[.070,.144,247,133,.18,0,.009]],[[0,.133,1960,620,.74,.003],[.017,.257,420,108,.61,.006]]],
    dodge:[.225,.25,.125,[[.025,.115,277,113,.23,0,.008],[.042,.111,390,128,.15,1,.016]],[[0,.221,1700,470,.92,.034]]],
    near:[.152,.18,.090,[[.028,.110,470,151,.21,1,.008]],[[0,.145,2310,590,.71,.021]]],
    nitro:[.300,.32,.160,[[0,.192,76,151,.56,0,.010],[.015,.247,207,705,.19,1,.022]],[[.008,.268,1580,631,.81,.048],[0,.203,401,229,.48,.035]]],
    lock:[.116,.17,.057,[[0,.052,669,690,.49,0,.003],[.030,.076,1060,994,.35,1,.004]],[]],
    enemy:[.127,.18,.048,[[0,.087,401,134,.61,1,.003],[.012,.077,250,109,.30,0,.011]],[[0,.076,2470,800,.56,.003]]],
    bossWarn:[.420,.28,.390,[[0,.133,292,273,.44,1,.011],[.112,.276,414,336,.43,0,.015],[.233,.134,426,407,.24,1,.020]],[[.012,.117,1240,670,.18,.017]]],
  };
  const haptics={rail:8,missile:[9,17,14],damage:28,impact:14,dodge:12,near:5,nitro:[10,15,12]};
  function rng(k){
    let u=k|0;
    return ()=>{u^=u<<13;u^=u>>>17;u^=u<<5;return ((u>>>0)/2147483648)-1;};
  }
  function cache(ac){
    let s=stock.get(ac);
    if(!s){s={clips:Object.create(null),air:null};stock.set(ac,s);}
    return s;
  }
  function air(ac){
    const c=cache(ac);if(c.air)return c.air;
    const sr=ac.sampleRate,n=Math.max(256,Math.floor(sr*1.35)),b=ac.createBuffer(1,n,sr),pcm=b.getChannelData(0),rand=rng(73822883);
    let pink=0,last=0;
    for(let i=0;i<n;i++){
      const w=rand();pink+=.049*(w-pink);last+=.300*(w-last);
      const boundary=Math.min(i,n-1-i),edge=.5-.5*Math.cos(Math.PI*Math.min(1,boundary/290));
      pcm[i]=(pink*.58+last*.22+w*.10)*edge;
    }
    return c.air=b;
  }
  function envelope(t,d,a){return Math.min(1,t/Math.max(.0008,a))*(1-t/d)**2.12;}
  function clip(ac,name){
    const c=cache(ac);if(c.clips[name])return c.clips[name];
    const [dur,,,tones,noises]=profile[name],sr=ac.sampleRate;
    const n=Math.max(64,Math.ceil(dur*sr)),buf=ac.createBuffer(1,n,sr),pcm=buf.getChannelData(0);
    const rand=rng(0x219c00+(Object.keys(profile).indexOf(name)+1)*97139);
    for(const [delay,d,f0,f1,g,w,a] of tones){
      const offset=Math.floor(delay*sr),secs=Math.floor(d*sr),ratio=Math.log(f1/f0);
      let phase=0;
      for(let j=0;j<secs&&j+offset<n;j++){
        const tm=j/sr, freq=f0*Math.exp(ratio*tm/d);phase=(phase+tau*freq/sr)%tau;
        const sn=Math.sin(phase),t=w?Math.asin(sn)*.636619772+sn*.18:sn;
        pcm[j+offset]+=t*g*envelope(tm,d,a);
      }
    }
    for(const [delay,d,fh,fl,g,a] of noises){
      const offset=Math.floor(delay*sr),secs=Math.floor(d*sr);
      const hi=Math.exp(-tau*fh/sr),lo=Math.exp(-tau*fl/sr);let x=0,y=0;
      for(let j=0;j<secs&&j+offset<n;j++){
        const w=rand(),tm=j/sr;x=(1-hi)*w+hi*x;y=(1-lo)*w+lo*y;
        pcm[j+offset]+=(x-y)*2.1*g*envelope(tm,d,a);
      }
    }
    let peak=.47;
    for(let i=0;i<n;i++){
      const tm=i/(n-1),edge=Math.min(1,tm*400,(1-tm)*90);
      pcm[i]=Math.tanh(pcm[i]*1.18)*edge;peak=Math.max(peak,Math.abs(pcm[i]));
    }
    const gain=.79/peak;for(let i=0;i<n;i++)pcm[i]*=gain;
    return c.clips[name]=buf;
  }
  function smooth(p,v,t,k=.055){
    if(!p||!Number.isFinite(v))return;
    if(typeof p.setTargetAtTime==='function'){
      p.cancelScheduledValues(t);p.setTargetAtTime(v,t,k);
    }else p.value=v;
  }
  function disconnect(n){try{n?.disconnect();}catch(_){}}
  function stop(n,t){try{n?.stop(t);}catch(_){}}
  function makeGain(ac,value,out){
    const g=ac.createGain();g.gain.value=value;if(out)g.connect(out);return g;
  }
  function filt(ac,type,freq,Q,dest){
    const n=ac.createBiquadFilter();n.type=type;n.frequency.value=freq;n.Q.value=Q;n.connect(dest);return n;
  }
  function osc(ac,type,f,g,output){
    const n=ac.createOscillator(),gain=makeGain(ac,g,output);n.type=type;n.frequency.value=f;n.connect(gain);return {n,g:gain};
  }
  function start(ac){
    if(!ac||ac.state==='closed'||typeof ac.createGain!=='function')return null;
    const present=rooms.get(ac);if(present)return present;
    const nodes=[],sources=[];
    try{
      const compressor=ac.createDynamicsCompressor();nodes.push(compressor);
      compressor.threshold.value=-14;compressor.knee.value=21;compressor.ratio.value=3.1;compressor.attack.value=.008;compressor.release.value=.15;
      compressor.connect(ac.destination);
      const master=makeGain(ac,0,compressor),drive=makeGain(ac,.29,master),effects=makeGain(ac,.72,master);
      const bodyLP=filt(ac,'lowpass',308,.49,drive), rumble=filt(ac,'highpass',28,.76,bodyLP), airBP=filt(ac,'bandpass',380,.73,drive);
      nodes.push(master,drive,effects,bodyLP,rumble,airBP);
      const sub=osc(ac,'sine',39,.16,rumble),core=osc(ac,'triangle',78,.27,rumble),whine=osc(ac,'triangle',234,.017,bodyLP);
      nodes.push(sub.n,sub.g,core.n,core.g,whine.n,whine.g);
      const hiss=ac.createBufferSource(),hissGain=makeGain(ac,.16,airBP);
      hiss.buffer=air(ac);hiss.loop=true;hiss.connect(hissGain);nodes.push(hiss,hissGain);
      sources.push(sub.n,core.n,whine.n,hiss);
      const s={ac,nodes,sources,master,drive,effects,core,sub,whine,bodyLP,airBP,hissGain,voices:new Set(),last:Object.create(null),stamp:-1,
        active:false,paused:false,muted:false,reduced:false,gate:0,events:0,quiet:0,lastHaptic:-2,cancel:false};
      rooms.set(ac,s);
      const time=ac.currentTime;
      for(const src of sources)src.start(time);
      // Prepare the first tactile events while the renderer loads, with no audible work.
      s.warmup=setTimeout(()=>{if(!s.cancel)for(const e of ['rail','impact','shield','nitro','dodge'])clip(ac,e);},0);
      return s;
    }catch(_){
      for(const n of sources)stop(n,ac.currentTime);
      for(const n of nodes)disconnect(n);
      rooms.delete(ac);return null;
    }
  }
  function killVoices(s){
    const time=s.ac.currentTime;
    for(const v of s.voices){v.src.onended=null;stop(v.src,time+.012);disconnect(v.src);disconnect(v.g);disconnect(v.pan);}
    s.voices.clear();
  }
  function frame(ac,opts={}){
    const s=rooms.get(ac)||start(ac);if(!s)return;
    const time=ac.currentTime,setting=window.NEO157_SETTINGS;
    s.active=opts.active!==false;s.paused=Boolean(opts.paused);s.muted=Boolean(opts.muted??setting?.mute);
    s.reduced=Boolean(opts.reduced??setting?.reduced);
    const gate=s.active&&!s.paused&&!s.muted&&ac.state==='running'?1:0;
    if(gate!==s.gate){
      s.gate=gate;s.stamp=-1;
      if(gate)smooth(s.master.gain,.83,time,.049);
      else{
        // A very short ramp in running state; never leave an audible resume in the native context.
        if(ac.state==='running')smooth(s.master.gain,0,time,.011);
        else{try{s.master.gain.cancelScheduledValues(time);}catch(_){}s.master.gain.value=0;}
        killVoices(s);
      }
    }
    if(!gate||(s.stamp>=0&&time-s.stamp<.034))return;
    s.stamp=time;
    const speed=clamp((Number(opts.speed)-34)/44),bank=Math.abs(clamp(Number(opts.bank),-1,1));
    const nitro=opts.boost?(.60+.40*clamp(Number(opts.nitro))):0;
    const health=1-clamp(Number.isFinite(opts.hull)?opts.hull/100:1);
    const hz=36+speed*27+nitro*14;
    smooth(s.sub.n.frequency,hz,time,.07);
    smooth(s.core.n.frequency,hz*(1.927+bank*.029),time,.071);
    smooth(s.whine.n.frequency,204+speed*109+nitro*270,time,.070);
    smooth(s.sub.g.gain,.21+nitro*.08,time,.065);
    smooth(s.core.g.gain,.21+bank*.05+nitro*.065,time,.07);
    smooth(s.whine.g.gain,.013+nitro*.067,time,.068);
    smooth(s.bodyLP.frequency,295+speed*185+nitro*170-health*35,time,.082);
    smooth(s.airBP.frequency,325+speed*305+nitro*510,time,.101);
    smooth(s.hissGain.gain,.092+speed*.16+nitro*.16,time,.093);
    smooth(s.drive.gain,(s.reduced?.82:1)*(.18+speed*.070+nitro*.100),time,.085);
  }
  function event(ac,name,opts={}){
    const cfg=profile[name];if(!cfg||!Object.hasOwn(profile,name)||!ac)return false;
    const s=rooms.get(ac)||start(ac);if(!s)return false;
    const now=ac.currentTime;
    if(!s.gate||s.paused||s.muted||ac.state!=='running'||window.NEO157_SETTINGS?.mute){s.quiet++;return true;}
    const power=Number.isFinite(opts.power)?clamp(opts.power):1;
    if(power<=0||s.voices.size>=9||now-(s.last[name]??-20)<cfg[2]){s.quiet++;return true;}
    const reduced=Boolean(opts.reduced??s.reduced);
    let src,g,pan;
    try{
      src=ac.createBufferSource();g=makeGain(ac,cfg[1]*(.59+power*.41)*(reduced?.87:1),null);
      src.buffer=clip(ac,name);
      src.playbackRate.value=1+(name==='rail'||name==='enemy'||name==='impact'?Math.sin((s.events+1)*1.17)*.057:0);
      src.connect(g);
      if(typeof ac.createStereoPanner==='function'&&Number.isFinite(opts.pan)&&Math.abs(opts.pan)>.03){
        pan=ac.createStereoPanner();pan.pan.value=clamp(opts.pan,-1,1)*.52;g.connect(pan);pan.connect(s.effects);
      }else g.connect(s.effects);
      const voice={src,g,pan};
      src.onended=()=>{s.voices.delete(voice);disconnect(src);disconnect(g);disconnect(pan);};
      src.start(now+.001);s.voices.add(voice);
      s.last[name]=now;s.events++;
      if(opts.haptic===true&&!reduced&&touch()&&now-s.lastHaptic>.14&&haptics[name]){
        try{navigator.vibrate?.(haptics[name]);s.lastHaptic=now;}catch(_){}
      }
      return true;
    }catch(_){disconnect(src);disconnect(g);disconnect(pan);return false;}
  }
  function end(ac){
    const s=rooms.get(ac);if(!s)return;
    s.cancel=true;clearTimeout(s.warmup);s.gate=0;killVoices(s);
    const time=ac.currentTime;
    try{s.master.gain.cancelScheduledValues(time);s.master.gain.setValueAtTime(0,time);}catch(_){}
    for(const n of s.sources)stop(n,time);
    for(const n of s.nodes)disconnect(n);
    rooms.delete(ac);
  }
  function stats(ac){
    const s=rooms.get(ac);
    return s?{active:s.active,gate:!!s.gate,muted:s.muted,paused:s.paused,reduced:s.reduced,voices:s.voices.size,events:s.events,quiet:s.quiet,pitch:s.core.n.frequency.value}:null;
  }
  window.NEOFeelAudio=Object.freeze({start,frame,event,end,stats});
})();
;
/*
 * ORION 03B · feedback de vuelo. Presentación solamente.
 * Engine contract: frame(F,S,dtSeconds), event(F,S,type,payload), end(F).
 */
(function(){
  'use strict';
  const slots=new WeakMap();
  const cue={
    hit:{name:'Impacto',motion:'hit',ms:.20,priority:1},
    shield:{name:'Escudo',motion:'shield',ms:.28,priority:2}
  };
  const css=`
#v157>.neo-feel-confirm{
  --feel-ink:#fff2c9;
  position:absolute;z-index:5;pointer-events:none;
  top:calc(50% + clamp(22px,6vh,42px));left:50%;
  display:flex;align-items:center;gap:6px;min-height:23px;padding:2px 6px;
  transform:translateX(-50%);
  color:var(--feel-ink);background:#101820ef;
  border-bottom:1px solid currentColor;
  font:700 10px/1 OrionUI,system-ui,sans-serif;
  letter-spacing:.1em;text-transform:uppercase;
}
#v157>.neo-feel-confirm[data-kind="shield"]{--feel-ink:#a6eaff}
#v157>.neo-feel-confirm svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:square;stroke-linejoin:round}
#v157>.neo-feel-confirm [data-mark]{display:none}
#v157>.neo-feel-confirm[data-kind="hit"] [data-mark="hit"],
#v157>.neo-feel-confirm[data-kind="shield"] [data-mark="shield"]{display:block}
#v157 .neo-meter[data-feel-hit="true"]{outline:1px solid #ff9a86;outline-offset:1px}
#v157 .neo-meter[data-feel-active="true"] .neo-meter-label,
#v157 .neo-meter[data-feel-active="true"] .neo-meter-label b{color:#c1efff}
#v157 .neo-meter[data-feel-active="true"] .neo-meterbar{background:#166a79}
#v157 .neo-meter[data-feel-empty="true"] .neo-meter-label{color:#ffd39e}
#v157 .neo-dash-key[data-feel-perfect="true"]{border-color:#9ce7da;color:#cfffea}
#v157 .neo-missile[data-feel-fired="true"] b{color:#fff3c6}
#v157 .neo-missile[data-feel-lock="true"] .neo-segments .is-set{border-top:1px solid #fff0c9}
body #v157 .q7-btns button[data-a="fire"][data-feel-shot="true"]{border-color:#d6ffed!important;background:#3e716b!important}
body #v157 .q7-btns button[data-a="nitro"][data-feel-active="true"]{border-color:#bbf5ff!important;background:#135665!important}
@media (max-width:575px){
  #v157>.neo-feel-confirm{min-height:20px;gap:4px;padding-inline:5px;font-size:9px}
  #v157>.neo-feel-confirm svg{width:13px;height:13px}
}
@media (max-height:430px) and (orientation:landscape){
  #v157>.neo-feel-confirm{top:calc(50% + 24px)}
}
`;
  const setText=(el,v)=>{if(el&&el.textContent!==v)el.textContent=v;};
  const data=(el,k,v)=>{if(el&&el.dataset[k]!==v)el.dataset[k]=v;};
  const bit=(el,k,v)=>data(el,k,v?'true':'false');
  function mount(F){
    const r=F?.root;if(!r)return null;
    const known=slots.get(r);
    if(known&&known.instruments?.isConnected)return known;
    const instruments=r.querySelector('.neo-instruments');
    if(!instruments)return null; // alternate packaging can omit the presentation without breaking flight
    if(!document.getElementById('neo-feel-hud-css')){
      const style=document.createElement('style');style.id='neo-feel-hud-css';style.textContent=css;document.head.append(style);
    }
    const sel=(s)=>r.querySelector(s);
    known?.chip.remove();
    const chip=document.createElement('div');chip.className='neo-feel-confirm';chip.hidden=true;
    chip.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><g data-mark="hit"><path d="M1 1l4 4m10-4-4 4M1 15l4-4m10 4-4-4M7 8h2M8 7v2"/></g><g data-mark="shield"><path d="M8 1l5.5 2.5v4.7c0 3-2.2 4.9-5.5 6.7-3.3-1.8-5.5-3.7-5.5-6.7V3.5L8 1Z"/><path d="M8 4.7v3.8M8 11h.01"/></g></svg><span></span>';
    r.append(chip);
    const ui={
      instruments, chip, cueText:chip.lastElementChild, current:null, remaining:0, sameGap:0,
      hull:sel('.neo-meter[data-meter="hull"]'), nitro:sel('.neo-meter[data-meter="nitro"]'),
      nitroLabel:sel('.neo-meter[data-meter="nitro"] .neo-meter-label span'),
      nitroButton:sel('.q7-btns [data-a="nitro"]'), fireButton:sel('.q7-btns [data-a="fire"]'),
      dash:sel('.neo-dash-key'), missile:sel('.neo-missile'), lock:sel('[data-ui="lock"]'),
      perfect:0, fired:0, firedN:0, damaged:0, shot:0, previouslyHeld:false, previousLocks:0, missed:0
    };
    slots.set(r,ui);return ui;
  }
  function frame(F,S,dt){
    if(!F||F.hidden||!S||F.loading)return;
    const ui=mount(F);if(!ui)return;
    const t=F.paused?0:Math.min(.075,Math.max(0,Number(dt)||0));
    for(const k of ['remaining','sameGap','perfect','fired','damaged','shot','missed'])ui[k]=Math.max(0,ui[k]-t);
    if(ui.remaining===0)ui.current=null;
    ui.chip.hidden=F.paused||!ui.current||S.done||S.fail;
    const low=Number.isFinite(S.nitro)&&S.nitro<=.035;
    const active=Boolean(S.nitroOn)&&!F.paused;
    bit(ui.hull,'feelHit',ui.damaged>0&&!F.paused);
    bit(ui.nitro,'feelActive',active);
    bit(ui.nitro,'feelEmpty',low);
    bit(ui.nitroButton,'feelActive',active);
    bit(ui.fireButton,'feelShot',ui.shot>0&&!F.paused&&!window.NEO157_SETTINGS?.reduced);
    bit(ui.dash,'feelPerfect',ui.perfect>0&&!F.paused);
    setText(ui.nitroLabel,active?'Impulso':low?'Sin nitro':'Nitro');
    const perfect=ui.perfect>0;
    setText(ui.dash,perfect?'Esquiva perfecta':S.rollCd>0?'Esquiva · espera':'Esquiva lista');
    const holding=Boolean(F.misHeld)&&!F.paused;
    const locks=Array.isArray(S.locks)?S.locks.length:0;
    if(!holding&&ui.previouslyHeld&&ui.previousLocks===0&&!(S.misCd>0)&&ui.fired===0&&!F.paused)ui.missed=.36;
    ui.previouslyHeld=holding;ui.previousLocks=locks;
    bit(ui.missile,'feelFired',ui.fired>0&&!F.paused);
    bit(ui.missile,'feelLock',holding&&locks>0);
    setText(ui.lock,ui.fired>0?'Lanzados · '+ui.firedN:holding&&locks>0?'Suelta · '+locks:S.misCd>0?'Recargando':holding?'Buscando':ui.missed>0?'Sin fijación':'Listo');
  }
  function event(F,S,type,payload){
    if(!F?.on||F.loading||F.paused)return;
    const ui=mount(F);if(!ui)return;
    if(type==='missiles'){ui.firedN=Math.min(6,Math.max(0,Number(payload?.n)||0));if(ui.firedN>0)ui.fired=.52;ui.missed=0;return;}
    if(type==='perfect'){ui.perfect=.68;return;}
    if(type==='damaged'){ui.damaged=.36;return;}
    if(type==='shot'){ui.shot=.10;return;}
    const next=cue[type];if(!next)return;
    const old=ui.current;
    if(ui.remaining>0&&old&&(old.priority>next.priority||old===next&&ui.sameGap>0))return;
    ui.current=next;ui.remaining=next.ms;ui.sameGap=.16;
    data(ui.chip,'kind',next.motion);setText(ui.cueText,next.name);
    ui.chip.hidden=false;
  }
  function end(F){
    const root=F?.root;if(!root)return;
    const ui=slots.get(root);if(!ui)return;
    ui.chip.remove();
    for(const [el,k] of [[ui.hull,'feelHit'],[ui.nitro,'feelActive'],[ui.nitro,'feelEmpty'],[ui.nitroButton,'feelActive'],[ui.fireButton,'feelShot'],[ui.dash,'feelPerfect'],[ui.missile,'feelFired'],[ui.missile,'feelLock']])if(el)delete el.dataset[k];
    setText(ui.nitroLabel,'Nitro');slots.delete(root);
  }
  window.NEOFeelHud={frame,event,end};
})();
;
/* Neo Alba — orchestrated pulse, muzzle and missile ribbon family.
 * All shapes sample native projectiles. No replacement projectile, damage rule or global bloom. */
(() => {
 'use strict';
 const active=new WeakMap(),cap=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 const ALT=11,MAX_TRAIL=28,NODE=22;
 const VS=`
  attribute vec4 fxCol;attribute float fxType;
  varying vec2 uvFx;varying vec4 colFx;varying float typeFx;varying float depthFx;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
   uvFx=uv;colFx=fxCol;typeFx=fxType;depthFx=-mv.z;}
 `;
 const FS=`
  varying vec2 uvFx;varying vec4 colFx;varying float typeFx;varying float depthFx;
  void main(){
   float x=abs(2.*uvFx.x-1.),y=uvFx.y;
   float fade=1.-smoothstep(66.,200.,depthFx);
   vec3 tint=colFx.rgb;
   float a=0.;vec3 outC=tint;
   if(typeFx<.5){
    float capA=smoothstep(.03,.25,y)*(1.-smoothstep(.88,1.,y));
    float inner=1.-smoothstep(.09,.28,x);
    float sheath=pow(max(0.,1.-x),2.1);
    a=capA*(inner*.73+sheath*.42)*fade;
    outC=tint*(.96+inner*.48)+vec3(.39,.48,.54)*inner;
   }else if(typeFx<1.5){
    float r=length(vec2(x,abs(y-.5)*2.));
    float ring=(1.-smoothstep(.035,.22,abs(r-.47)));
    float star=max(pow(max(0.,1.-x*5.2-abs(y-.5)*.8),2.2),pow(max(0.,1.-abs(y-.5)*8.-x*.88),2.5));
    float capA=1.-smoothstep(.44,1.,r);
    a=(capA*.38+ring*.18+star*.65)*fade;
    outC=tint*(1.15+.35*star)+vec3(.39,.48,.57)*star;
   }else if(typeFx<2.5){
    float edge=pow(max(0.,1.-x),1.75);
    float flow=.79+.21*sin(y*22.+depthFx*.4);
    a=edge*flow;
    outC=tint*(.76+.49*(1.-x));
   }else{
    float core=1.-smoothstep(.16,.43,x);
    a=pow(max(0.,1.-x),2.0)*.62+core*.48;
    outC=tint+vec3(.47,.35,.21)*core;
   }
   a*=colFx.a;
   if(a<.006)discard;gl_FragColor=vec4(outC,a);
   #include <tonemapping_fragment>
   #include <encodings_fragment>
  }`;
 function bank(T,root,count,smoke){
  const n=count*6,g=new T.BufferGeometry();
  const a=(stride)=>new T.BufferAttribute(new Float32Array(n*stride),stride).setUsage(T.DynamicDrawUsage);
  const p=a(3),u=a(2),c=a(4),kind=a(1);g.setAttribute('position',p);g.setAttribute('uv',u);g.setAttribute('fxCol',c);g.setAttribute('fxType',kind);
  g.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,depthTest:true,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
   blending:smoke?T.NormalBlending:T.AdditiveBlending});
  const m=new T.Mesh(g,mat);m.name=smoke?'Estela de misil · humo con profundidad':'Pulsos y fogonazos · emisión local';m.frustumCulled=false;m.renderOrder=smoke?7:10;root.add(m);
  return{p,u,c,kind,g,mat,m,limit:n,n:0};
 }
 function push(b,p,offset,sign,w,x,y,ink,a,type){
  const i=b.n++;
  b.p.setXYZ(i,p.x+offset.x*sign*w,p.y+offset.y*sign*w,p.z+offset.z*sign*w);
  b.u.setXY(i,x,y);b.c.setXYZW(i,ink[0],ink[1],ink[2],a);b.kind.setX(i,type);
 }
 function ribbon(q,b,p0,p1,w0,w1,ink,a,type){
  if(b.n+6>b.limit||a<.01)return;
  q.axis.subVectors(p1,p0);if(q.axis.lengthSq()<.004)return;
  q.eye.subVectors(q.cam,p1);q.side.crossVectors(q.axis,q.eye);
  if(q.side.lengthSq()<.0001)q.side.crossVectors(q.axis,q.up);
  if(q.side.lengthSq()<.0001)q.side.set(1,0,0);else q.side.normalize();
  const vec=q.side;
  push(b,p0,vec,-1,w0,0,0,ink,a,type); push(b,p0,vec,1,w0,1,0,ink,a,type); push(b,p1,vec,1,w1,1,1,ink,a,type);
  push(b,p0,vec,-1,w0,0,0,ink,a,type); push(b,p1,vec,1,w1,1,1,ink,a,type); push(b,p1,vec,-1,w1,0,1,ink,a,type);
 }
 function flush(b){
  b.g.setDrawRange(0,b.n);
  if(b.n)for(const a of [b.p,b.u,b.c,b.kind]){a.updateRange.offset=0;a.updateRange.count=b.n*a.itemSize;a.needsUpdate=true;}
 }
 const ink={plasma:[.055,.75,1.20],cold:[.17,.92,1.06],foe:[1.12,.10,.045],ace:[1.12,.11,.44],vapor:[.36,.41,.53],ember:[1.20,.46,.115]};
 function build(T,F,W,S){
  const r=new T.Group();r.name='V157 · Arsenal de luz';F.sc.add(r);
  const vec=()=>new T.Vector3(), q={r,light:bank(T,r,700,false),smoke:bank(T,r,520,true),
   trails:Array.from({length:MAX_TRAIL},()=>({key:null,t:0,head:0,count:0,seq:0,node:Array.from({length:NODE},()=>({p:vec(),t:0}))})),
   muzzle:Array.from({length:16},()=>({p:vec(),dir:vec(),t:-10,cab:false})),
   cam:vec(),eye:vec(),axis:vec(),side:vec(),up:new T.Vector3(0,1,0),a:vec(),b:vec(),c:vec(),d:vec(),mi:0,seq:0,shotN:0,traceN:0,missileN:0};
  active.set(S,q);return true;
 }
 function shot(T,F,S,p,dir,cab){
  const q=active.get(S);if(!q||!p||!dir)return false;
  const m=q.muzzle[q.mi++%q.muzzle.length];
  m.p.copy(p);m.dir.copy(dir);m.t=S.t;m.cab=cab;q.shotN++;return true;
 }
 function pt(v,p){return v.set(p[0],p[1],p[2]);}
 function register(q,m,t){
  let a=q.trails.find(h=>h.key===m);
  if(!a){a=q.trails.find(h=>!h.key);if(!a){a=q.trails.reduce((x,y)=>x.t<y.t?x:y);}
   a.key=m;a.count=0;a.seq=0;a.head=0;a.t=t;}
  return a;
 }
 function trails(q,S,toWorld,reduced){
  const t=S.t,qSeq=q.seq,steps=reduced?10:21;
  for(const m of S.mis){
   if(m.dead||!Number.isFinite(m.s))continue;
   const tr=register(q,m,t);tr.t=t;tr.seq=qSeq;
   const p=pt(q.c,toWorld(m.s,m.ox,ALT+m.oy));
   if(!tr.count||t-tr.node[tr.head].t>=.025&&p.distanceToSquared(tr.node[tr.head].p)>.027){
    tr.head=(tr.head+1)%NODE;tr.node[tr.head].p.copy(p);tr.node[tr.head].t=t;tr.count=Math.min(NODE,tr.count+1);
   }
  }
  for(const tr of q.trails){
   if(!tr.key)continue;
   if(t-tr.t>.80||t<tr.t){tr.key=null;tr.count=0;continue;}
   const liveness=cap(1-(t-tr.t)*1.67),nn=Math.min(tr.count-1,steps);
   if(tr.count>1)q.missileN++;
   for(let j=0;j<nn;j++){
    const a=tr.node[(tr.head-j-1+NODE*2)%NODE],b=tr.node[(tr.head-j+NODE)%NODE],u=cap((t-b.t)/.77);
    const opacity=(1-u)**1.85*liveness;
    ribbon(q,q.smoke,a.p,b.p,.12+u*.44,.105+u*.40,ink.vapor,opacity*(reduced?.31:.49),2);
    if(u<.28)ribbon(q,q.light,a.p,b.p,.046+.065*u,.068+.048*u,ink.ember,opacity*(1-u*2.7)*.75,3);
   }
  }
 }
 function frame(T,F,W,S,dt,toWorld){
  const q=active.get(S);if(!q)return false;
  const ss=S.s+(S.ds||0), t=S.t;
  const reduced=!!window.NEO157_SETTINGS?.reduced;
  q.seq++;q.light.n=q.smoke.n=q.traceN=q.missileN=0;q.cam.copy(F.cam.position);
  for(const b of S.bolts){
   if(b.dead||b.s-ss>196||++q.traceN>100)continue;
   const len=cap((b.life||.01)*140,1.3,reduced?6.6:10.1);
   pt(q.a,toWorld(Math.max(ss+2,b.s-len),b.ox,b.y));pt(q.b,toWorld(b.s+.65,b.ox,b.y));
   ribbon(q,q.light,q.a,q.b,.12,reduced?.20:.33,ink.plasma,.95,0);
  }
  for(const b of S.kb){
   if(b.dead||b.s-ss>151||b.s-ss< -8||++q.traceN>177)continue;
   const y=S.top>.5?ALT+S.oy:ALT+b.oy, d=(b.vs||0)-(S.v||46),lag=.095;
   pt(q.a,toWorld(b.s-d*lag,b.ox-(b.vox||0)*lag,y-(S.top>.5?0:(b.voy||0)*lag)));
   pt(q.b,toWorld(b.s,b.ox,y));ribbon(q,q.light,q.a,q.b,.115,.40,b.rival?ink.ace:ink.foe,.9,0);
  }
  for(const m of q.muzzle){
   const f=(t-m.t)/(m.cab?.074:.105);if(f<0||f>1)continue;
   const volume=(1-f)**1.3*(reduced?.59:1);
   q.a.copy(m.p).addScaledVector(m.dir,-.50+f*.9);
   q.b.copy(m.p).addScaledVector(m.dir,(m.cab?1.95:2.6)+f*.8);
   ribbon(q,q.light,q.a,q.b,.18,m.cab?.45:.60,ink.cold,volume,1);
   if(!reduced){q.a.copy(m.p);q.b.copy(m.p).addScaledVector(m.dir,3.54);ribbon(q,q.light,q.a,q.b,.06,.22,ink.plasma,volume*.76,0);}
  }
  trails(q,S,toWorld,reduced);
  flush(q.smoke);flush(q.light);
  return true;
 }
 function destroy(T,F,S){const q=active.get(S);if(!q)return;for(const b of [q.light,q.smoke]){b.g.dispose();b.mat.dispose();}q.r.removeFromParent();active.delete(S);}
 function stats(S){const q=active.get(S);return q?{shots:q.shotN,projectiles:q.traceN,missileTrails:q.missileN,vertices:q.light.n+q.smoke.n}:null;}
 window.NEOFxOrdnance=Object.freeze({build,shot,frame,destroy,stats,ready:S=>active.has(S)});
})();
;
/* Neo Alba · impactos anclados al mundo, sin bloom ni alteraciones de simulación. */
(() => {
  'use strict';
  const rooms=new WeakMap(), empty=Object.freeze({}), max={hot:42,smoke:44,ember:116,arc:10,chips:36};
  const KIND={hit:0,shield:1,break:2,burst:3,death:4};
  const lim=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
  const ok=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
  function rand(q){
    let u=q.seed|0;u^=u<<13;u^=u>>>17;u^=u<<5;q.seed=u;
    return (u>>>0)/4294967296;
  }
  function opts(F,S){
    return Boolean(F?.neoReduced??S?.neoReduced??window.NEO157_SETTINGS?.reduced??(
      typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  }
  function volumes(T,root,count,style){
    const smoke=style===1, chip=style===2;
    const g=chip?new T.IcosahedronGeometry(1,0):new T.IcosahedronGeometry(1,smoke?2:1);
    const fx=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('neoFx',fx);
    const m=new T.ShaderMaterial({
      uniforms:{style:{value:style}},transparent:!chip,depthTest:true,depthWrite:chip,
      vertexShader:`
       attribute vec4 neoFx;varying vec4 lifeV;varying vec3 localV,normV,eyeV;
       void main(){
        lifeV=neoFx;localV=position;
        mat3 basis=mat3(instanceMatrix);
        normV=normalize(normalMatrix*basis*normal);
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        eyeV=-mv.xyz;gl_Position=projectionMatrix*mv;
       }`,
      fragmentShader:`
       uniform int style;varying vec4 lifeV;varying vec3 localV,normV,eyeV;
       float H(vec3 v){return fract(sin(dot(v,vec3(127.1,311.7,74.7)))*43758.5453);}
       float N(vec3 p){
        vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(mix(H(i),H(i+vec3(1,0,0)),u.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),u.x),u.y),
                   mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),u.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),u.x),u.y),u.z);
       }
       void main(){
        float t=lifeV.x, opacity=lifeV.y, seed=lifeV.z, cool=lifeV.w;
        vec3 n=normalize(normV);
        float face=max(0.,dot(n,normalize(eyeV)));
        vec3 p=localV*1.9+vec3(seed,seed*.67,seed*.13);
        float grain=N(p+vec3(t*.27,t*.45,-t*.24));
        float fall=1.-smoothstep(110.,260.,eyeV.z);
        vec3 c;float a;
        float key=max(0.,dot(n,normalize(vec3(-.34,.83,.44))));
        if(style==2){
         // Opaque scorched fragments: fixed hot fracture face and source-timed cooling.
         float lip=smoothstep(.05,.46,localV.x+.37*localV.y+.28*localV.z);
         float plate=.35+.65*key;
         vec3 iron=mix(vec3(.023,.026,.037),vec3(.115,.106,.102),plate)*(.78+grain*.32);
         vec3 scorch=mix(vec3(.24,.041,.016),vec3(1.58,.44,.075),(1.-t*t)*cool);
         c=mix(iron,scorch,lip*(.37+.63*(1.-t)));a=1.;
        }else if(style==1){
         float edge=pow(face,1.5)*smoothstep(.09,.64,grain+face*.32);
         float crown=.30+.70*key;
         float after=(1.-smoothstep(.03,.52,t))*cool*pow(face,.74);
         vec3 soot=mix(vec3(.025,.025,.038),vec3(.125,.122,.147),crown);
         c=mix(soot,vec3(.36,.139,.075),after*(.34+.42*grain));
         a=opacity*edge*(.58+grain*.26)*fall;
        }else{
         float edge=smoothstep(.008,.44,face);
         vec3 point=mix(vec3(.39,.025,.006),vec3(1.26,.205,.023),smoothstep(.19,.62,grain+face*.15));
         float core=smoothstep(.53,1.01,face*.65+grain*.48);
         float heat=1.-smoothstep(.12,1.,t);
         vec3 warm=mix(point,vec3(2.72,1.27,.41),core*(.44+heat*.56));
         vec3 charged=mix(vec3(.16,.095,.43),vec3(1.51,1.23,1.98),core);
         c=mix(warm,charged,cool);
         a=opacity*edge*fall*(.66+core*.34);
        }
        if(a<.006)discard;gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`
    });
    const mesh=new T.InstancedMesh(g,m,count);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=chip?4:smoke?6:8;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
    return {mesh,fx};
  }
  function slashes(T,root){
    const g=new T.BufferGeometry(),n=max.ember*6;
    const P=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    const UV=new T.BufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage);
    const V=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',P);g.setAttribute('trailUv',UV);g.setAttribute('trailColor',V);g.setDrawRange(0,0);
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,
      vertexShader:`
       attribute vec2 trailUv;attribute vec4 trailColor;varying vec2 uvV;varying vec4 rgbV;varying float depthV;
       void main(){uvV=trailUv;rgbV=trailColor;vec4 p=modelViewMatrix*vec4(position,1.);depthV=-p.z;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`
       varying vec2 uvV;varying vec4 rgbV;varying float depthV;
       void main(){
        float x=abs(uvV.x*2.-1.),sharp=1.-smoothstep(.16,.42,x),halo=1.-smoothstep(.25,1.,x);
        float ends=smoothstep(0.,.42,uvV.y)*(1.-smoothstep(.93,1.,uvV.y));
        float rim=1.-smoothstep(.67,1.,x);
        float a=rgbV.a*ends*(rim*.67+sharp*.29)*(1.-smoothstep(100.,235.,depthV));
        vec3 dark=rgbV.b>rgbV.r?vec3(.032,.026,.105):vec3(.175,.025,.009);
        vec3 c=mix(dark,rgbV.rgb*(.93+sharp*.44)+vec3(.12,.10,.08)*sharp,max(sharp,halo*.61));
        if(a<.008)discard;gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
       }`
    });m.forceSinglePass=true;
    const z=new T.Mesh(g,m);z.frustumCulled=false;z.renderOrder=9;root.add(z);
    return {g,P,UV,V,z,n:0};
  }
  function arcs(T,g){
    const data=[],uv=[],rings=8,steps=6;
    function put(a,r,u,v){data.push(Math.cos(a)*r,Math.sin(a)*r,0);uv.push(u,v);}
    for(let i=0;i<rings;i++){
      const a=i*Math.PI*2/rings, length=.43+(i%3)*.033;
      for(let j=0;j<steps;j++){
        const s=j/steps,e=(j+1)/steps,b=a+length*s,c=a+length*e;
        put(b,1,1,s);put(c,1,1,e);put(c,.835,0,e);put(b,1,1,s);put(c,.835,0,e);put(b,.835,0,s);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
    geo.setAttribute('profile',new T.Float32BufferAttribute(uv,2));
    const bank=[];
    for(let i=0;i<max.arc;i++){
      const material=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
        uniforms:{ink:{value:new T.Color()},opacity:{value:0}},side:T.DoubleSide,
        vertexShader:`
         attribute vec2 profile;varying vec2 uvV;
         void main(){uvV=profile;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`
         uniform vec3 ink;uniform float opacity;varying vec2 uvV;
         void main(){
          float side=abs(uvV.x*2.-1.);
          float rim=1.-smoothstep(.74,1.,side),line=1.-smoothstep(.30,.58,side);
          float tips=smoothstep(0.,.17,uvV.y)*(1.-smoothstep(.86,1.,uvV.y));
          vec3 collar=ink.b>ink.r?vec3(.025,.018,.083):vec3(.20,.031,.009);
          vec3 peak=ink*.96+vec3(.27,.20,.28);
          gl_FragColor=vec4(mix(collar,peak,line),rim*tips*opacity);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
         }`});
      material.forceSinglePass=true;
      const m=new T.Mesh(geo,material);m.renderOrder=10;m.visible=false;g.add(m);
      bank.push({m,t:0,life:0,r0:0,r1:0,p:0});
    }
    return bank;
  }
  function pool(T,n){
    return Array.from({length:n},()=>({p:new T.Vector3(),v:new T.Vector3(),d:new T.Vector3(),r:new T.Vector3(),spin:new T.Vector3(),anis:new T.Vector3(),
      t:0,due:0,life:0,w:0,len:0,s0:0,s1:0,alpha:0,seed:0,cool:0,c:null}));
  }
  function build(T,F,W,S){
    if(!S||!F?.sc)return null;
    const a=rooms.get(S);if(a&&a.root.parent===F.sc)return a;
    if(a)destroy(T,F,S);
    const root=new T.Group();root.name='NEO_ALBA_FX_FRACTURE';F.sc.add(root);
    const hot=volumes(T,root,max.hot,0),smoke=volumes(T,root,max.smoke,1),metal=volumes(T,root,max.chips,2),lines=slashes(T,root),rings=arcs(T,root);
    const lamp=new T.PointLight(0xff9a52,0,8.5,2);lamp.castShadow=false;root.add(lamp);
    const q={T,root,hot,smoke,metal,lines,rings,lamp,hotPool:pool(T,max.hot),smokePool:pool(T,max.smoke),chipPool:pool(T,max.chips),embers:pool(T,max.ember),
      nh:0,ns:0,nc:0,ne:0,na:0,seed:0x5d157ab,lastT:null,reduced:opts(F,S),pulse:0,
      a:new T.Vector3(),b:new T.Vector3(),d:new T.Vector3(),n:new T.Vector3(),base:new T.Vector3(),up:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1),eye:new T.Vector3(),
      dummy:new T.Object3D(),metrics:{events:0,shield:0,death:0,break:0,duplicates:0,peakSmoke:0,peakHot:0,peakChips:0,peakEmbers:0},
      last:{kind:-1,t:-100,p:new T.Vector3()},palette:{oxide:new T.Color('#ff8649'),pale:new T.Color('#ffcc8a'),
        core:new T.Color('#ffecbe'),ion:new T.Color('#bda2ff'),ice:new T.Color('#eae1ff')}
    };
    rooms.set(S,q);return q;
  }
  function div(q,n,spread=.55){
    const th=rand(q)*Math.PI*2,dy=(rand(q)-.42)*1.3;
    q.d.set(Math.cos(th),dy,Math.sin(th)).normalize().addScaledVector(n,spread*(.15+rand(q))).normalize();
    return q.d;
  }
  function element(q,bank,pos,life,due,r0,r1,opacity,cool){
    const p=q[bank], k=bank==='hotPool'?'nh':bank==='smokePool'?'ns':'nc',o=p[q[k]];
    q[k]=(q[k]+1)%p.length;
    o.p.copy(pos);o.v.set(0,0,0);o.r.set(rand(q)*6,rand(q)*6,rand(q)*6);
    o.life=life;o.t=-due;o.s0=r0;o.s1=r1;o.alpha=opacity;o.seed=rand(q)*18;o.cool=cool;
    return o;
  }
  function ember(q,pos,dir,strength,life,len,radius,ink,alpha,due=0){
    const s=q.embers[q.ne];q.ne=(q.ne+1)%q.embers.length;
    s.p.copy(pos);s.v.copy(dir).multiplyScalar(strength);s.d.copy(dir);
    s.life=life;s.t=-due;s.len=len;s.w=radius;s.alpha=alpha;s.c=ink;return s;
  }
  function ring(q,pos,normal,c,size,seconds,opacity,init=.26){
    const s=q.rings[q.na];q.na=(q.na+1)%q.rings.length;
    const m=s.m;m.position.copy(pos);m.quaternion.setFromUnitVectors(q.z,normal);m.rotateZ(rand(q)*1.6-.8);
    m.material.uniforms.ink.value.setHex(c);m.material.uniforms.opacity.value=0;
    s.t=0;s.life=seconds;s.r0=size*init;s.r1=size;s.p=opacity;m.visible=true;
  }
  function event(T,F,S,position,power=1,kind='hit'){
    if(typeof kind!=='string'||!Object.hasOwn(KIND,kind)||!ok(position)||!S)return false;
    const q=rooms.get(S)||build(T,F,null,S);if(!q)return false;
    if(F?.paused||F?.loading)return true;
    const t=Number.isFinite(S.t)?S.t:0,m=KIND[kind],p=Number.isFinite(power)?lim(power):1;
    const old=q.last;
    if(Math.abs(t-old.t)<.047&&old.p.distanceToSquared(position)<.54&&m<=old.kind&&kind!=='shield'){
      q.metrics.duplicates++;return true;
    }
    old.kind=m;old.t=t;old.p.copy(position);q.metrics.events++;
    const reduced=opts(F,S), prism=kind==='shield', big=m>=2,strength=.65+.35*p, flashScale=reduced?.76:1, palette=q.palette;
    const n=q.n.copy(F?.cam?.position||q.up).sub(position);
    if(n.lengthSq()<.05)n.copy(q.z);else n.normalize();
    if(prism){
      q.metrics.shield++;
      const h=element(q,'hotPool',position,.128,0,.21*strength,.50*strength,.78,1);h.v.copy(n).multiplyScalar(.55);
      const anchor=q.base.copy(position).addScaledVector(n,.078);
      ring(q,anchor,n,0xded0ff,1.54*strength,.28,reduced?.69:.96,.65);
      const nPart=reduced?2:5;
      for(let j=0;j<nPart;j++){const d=div(q,n,.32);ember(q,position,d,4.1+rand(q)*4.4,.15+rand(q)*.10,.32+rand(q)*.39,.086,j%2?palette.ion:palette.ice,.82);}
      return true;
    }
    const hot=element(q,'hotPool',position,big?.242:.108,0,(big?.49:.19)*strength,(big?1.79:.53)*strength*flashScale,big?.95:.91,0);
    hot.v.copy(n).multiplyScalar(big?.7:2.1);
    if(kind==='break')q.metrics.break++;
    if(kind==='death')q.metrics.death++;
    const parts=big?(reduced?(m===4?7:5):(m===4?15:m===3?12:9)):(reduced?2:4);
    for(let j=0;j<parts;j++){
      const d=div(q,n,big?.12:.87);
      const speed=(big?6:3)+rand(q)*(big?(m===4?18:13):8);
      const len=(big?.67:.35)+rand(q)*(big?1.6:.63), life=(big?.21:.12)+rand(q)*(big?.34:.11);
      ember(q,position,d,speed,life,len,big?.115:.076,j%4===0?palette.core:j%3===0?palette.pale:palette.oxide,
        j%3===0?.85:.66,big?rand(q)*.075:0);
    }
    if(!big)return true;
    // Solids travel through the fireball and remain depth-tested under the smoke cap.
    const chips=reduced?(m===4?3:2):(m===4?13:m===3?9:5);
    for(let j=0;j<chips;j++){
      const d=div(q,n,.13);d.y=.18+rand(q)*.57;d.normalize();
      const p0=q.base.copy(position).addScaledVector(d,rand(q)*.31);
      const size=(j%4===0?.34:.105)+rand(q)*.19;
      const o=element(q,'chipPool',p0,.53+rand(q)*.47,rand(q)*.06,size,size,1,.65+rand(q)*.35);
      o.v.copy(d).multiplyScalar(5.2+rand(q)*(m===4?15:10));
      o.spin.set(2.5+rand(q)*4.5,-3.3+rand(q)*7.4,1.4+rand(q)*5.8);
      o.anis.set(.63+rand(q)*.64,.27+rand(q)*.52,.47+rand(q)*.63);
    }
    // Independent warm cells blossom into a single readable dark plume.
    const cells=reduced?2:(m===4?7:m===3?5:3), fumes=reduced?3:(m===4?10:m===3?7:4);
    for(let j=0;j<cells;j++){
      const d=div(q,n,.20);const u=q.base.copy(position).addScaledVector(d,rand(q)*.58);
      const o=element(q,'hotPool',u,.17+rand(q)*.21,j*.017,.27+rand(q)*.29,
        (.83+rand(q)*1.17)*strength*flashScale,.74+rand(q)*.17,0);
      o.v.copy(d).multiplyScalar((m===4?7:4)+rand(q)*4);o.v.y+=.86;
    }
    for(let j=0;j<fumes;j++){
      const d=div(q,n,.11);
      const base=q.base.copy(position).addScaledVector(d,.13+rand(q)*.37);
      const o=element(q,'smokePool',base, .63+rand(q)*(m===4?.57:.39),.105+j*.012,
        (.36+rand(q)*.49)*strength,(m===4?2.25:1.59)+rand(q)*1.20,reduced?.29:.56,.47+rand(q)*.40);
      o.v.copy(d).multiplyScalar((m===4?2.4:1.6)+rand(q)*2.1);o.v.y+=1.8+rand(q)*1.4;
    }
    if(!reduced&&m>=3)ring(q,position,n,0xff945b,(m===4?3.3:2.2)*strength,.24,.31,.52);
    q.lamp.position.copy(position);q.lamp.distance=m===4?12:8.5;q.pulse=reduced?.28:(m===4?1.58:.87);
    return true;
  }
  function drawVolume(q,slot,bank,dt,isSmoke,chip=false){
    const D=q.dummy,V=slot.fx.array;let n=0;
    for(const o of bank){
      if(o.life<=0)continue;
      o.t+=dt;if(o.t<0)continue;
      if(o.t>=o.life){o.life=0;continue;}
      o.p.addScaledVector(o.v,dt);
      const u=lim(o.t/o.life),tail=1-u, grow=1-tail**(isSmoke?1.65:2.3);
      if(!isSmoke)o.v.multiplyScalar(Math.exp(-dt*(chip?.42:2.45)));
      if(isSmoke){o.v.y+=dt*.39;o.v.x*=Math.exp(-dt*.51);o.v.z*=Math.exp(-dt*.51);}
      if(chip)o.v.y-=dt*12.7;
      const r=(o.s0+(o.s1-o.s0)*grow)*(chip?Math.min(1,tail*4):1);
      const sx=.84+.26*Math.sin(o.seed*2.3),sz=1.84-sx;
      const growY=isSmoke?1.03+u*.52:.89;
      D.position.copy(o.p);
      if(chip){
        D.scale.copy(o.anis).multiplyScalar(r);
        D.rotation.set(o.r.x+o.t*o.spin.x,o.r.y+o.t*o.spin.y,o.r.z+o.t*o.spin.z);
      }else{
        D.scale.set(r*sx,r*growY,r*sz);
        const spin=isSmoke?.26:.92;
        D.rotation.set(o.r.x+u*spin,o.r.y-u*spin*.43,o.r.z+u*spin*.29);
      }
      D.updateMatrix();
      slot.mesh.setMatrixAt(n,D.matrix);
      const k=n*4;
      V[k]=u;V[k+1]=o.alpha*tail**(isSmoke?.84:1.38)*(isSmoke?Math.min(1,u*9):.28+.72*Math.min(1,u*22));V[k+2]=o.seed;V[k+3]=o.cool;
      n++;
    }
    slot.mesh.count=n;
    if(n>0){slot.mesh.instanceMatrix.updateRange.offset=0;slot.mesh.instanceMatrix.updateRange.count=n*16;slot.mesh.instanceMatrix.needsUpdate=true;
      slot.fx.updateRange.offset=0;slot.fx.updateRange.count=n*4;slot.fx.needsUpdate=true;}
    return n;
  }
  function vert(q,p,n,j,w,u,c,alpha){
    const o=q.lines,k=o.n++,i=k*3,s=k*2,a=k*4;
    o.P.array[i]=p.x+n.x*j*w;o.P.array[i+1]=p.y+n.y*j*w;o.P.array[i+2]=p.z+n.z*j*w;
    o.UV.array[s]=(j+1)*.5;o.UV.array[s+1]=u;
    o.V.array[a]=c.r;o.V.array[a+1]=c.g;o.V.array[a+2]=c.b;o.V.array[a+3]=alpha;
  }
  function drawEmbers(q,dt){
    const o=q.lines;o.n=0;
    for(const e of q.embers){
      if(e.life<=0)continue;
      e.t+=dt;if(e.t<0)continue;
      if(e.t>=e.life){e.life=0;continue;}
      e.p.addScaledVector(e.v,dt);e.v.y-=dt*10.4;e.v.multiplyScalar(Math.exp(-dt*.63));
      const u=lim(e.t/e.life),f=1-u, a=q.a.copy(e.p), b=q.b.copy(e.p);
      if(e.v.lengthSq()>.02)e.d.copy(e.v).normalize();
      a.addScaledVector(e.d,-e.len*(.26+f*.74));b.addScaledVector(e.d,.10);
      const n=q.n.crossVectors(e.d,q.d.copy(q.eye).sub(e.p));if(n.lengthSq()<1e-8)n.copy(q.up);else n.normalize();
      const tail=e.w*.13,head=e.w*(.53+f*.47),cl=e.c, op=e.alpha*f**1.05;
      vert(q,a,n,-1,tail,0,cl,op);vert(q,a,n,1,tail,0,cl,op);vert(q,b,n,1,head,1,cl,op);
      vert(q,a,n,-1,tail,0,cl,op);vert(q,b,n,1,head,1,cl,op);vert(q,b,n,-1,head,1,cl,op);
    }
    o.g.setDrawRange(0,o.n);
    if(o.n)for(const attr of [o.P,o.UV,o.V]){
      attr.updateRange.offset=0;attr.updateRange.count=o.n*attr.itemSize;attr.needsUpdate=true;
    }
    return o.n/6;
  }
  function frame(T,F,S,rawDt=1/60){
    const q=rooms.get(S);if(!q)return;
    const current=Number.isFinite(S.t)?S.t:0,prev=q.lastT;
    q.lastT=current;
    if(prev!==null&&current<prev-.004){
      for(const bank of [q.hotPool,q.smokePool,q.chipPool,q.embers])for(const x of bank)x.life=0;
      for(const r of q.rings){r.life=0;r.m.visible=false;}q.pulse=0;
    }
    const dt=F?.paused||F?.loading?0:lim(prev===null?rawDt:current-prev,0,.052);
    q.eye.copy(F?.cam?.position||q.up);
    q.metrics.peakHot=Math.max(q.metrics.peakHot,drawVolume(q,q.hot,q.hotPool,dt,false));
    q.metrics.peakSmoke=Math.max(q.metrics.peakSmoke,drawVolume(q,q.smoke,q.smokePool,dt,true));
    q.metrics.peakEmbers=Math.max(q.metrics.peakEmbers,drawEmbers(q,dt));
    q.metrics.peakChips=Math.max(q.metrics.peakChips,drawVolume(q,q.metal,q.chipPool,dt,false,true));
    for(const r of q.rings){
      if(r.life<=0)continue;
      r.t+=dt;const u=lim(r.t/r.life);
      if(u>=1){r.life=0;r.m.visible=false;continue;}
      r.m.scale.setScalar(r.r0+(r.r1-r.r0)*(1-(1-u)**1.9));
      r.m.material.uniforms.opacity.value=r.p*(1-u)**1.28;
    }
    q.pulse*=Math.exp(-dt*14);
    q.lamp.intensity=q.pulse;
  }
  function stats(S){
    const q=rooms.get(S);
    return q?{...q.metrics,hot:q.hot.mesh.count,smoke:q.smoke.mesh.count,chips:q.metal.mesh.count,embers:q.lines.n/6,
      rings:q.rings.filter(s=>s.m.visible).length}:null;
  }
  function destroy(T,F,S){
    const q=rooms.get(S);if(!q)return;
    const m=new Set(),g=new Set();
    q.root.traverse(x=>{if(x.material)m.add(x.material);if(x.geometry)g.add(x.geometry);});
    q.root.removeFromParent();m.forEach(x=>x.dispose());g.forEach(x=>x.dispose());
    rooms.delete(S);
  }
  window.NEOFxImpact=Object.freeze({build,event,frame,destroy,stats});
})();
;
/* Neo Alba: hardware-anchored jet, roll wake and peripheral cockpit air.
   These are transient render-only effects; V157 owns events and every flight rule. */
(() => {
 'use strict';
 const records=new WeakMap(),clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),
   finite=(v,f=0)=>Number.isFinite(v)?v:f, blend=(a,b,t)=>a+(b-a)*t,
   ramp=(a,b,n)=>{const u=clamp((n-a)/(b-a));return u*u*(3-2*u);};
 const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const CAP=29,STRANDS=4, CUE_MAX=4;
 const restore=(r)=>{r.stock.forEach(([o,v])=>o.visible=v);};
 const vsUV='varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const jetFrag=`
  varying vec2 vUV; uniform float uBoost,uTime,uEnergy,uSeed,uReduce,uCore;
  void main(){
   float d=vUV.y, flank=abs(vUV.x*2.-1.);
   float heat=.52+.48*sin(d*22.2-uTime*mix(6.7,2.,uReduce)+uSeed);
   float shard=sin(d*41.4+uSeed)*.5+.5;
   float central=pow(max(1.-flank,0.),3.8)*pow(max(1.-d,0.),.65);
   float bands=pow(max(1.-abs(fract(d*4.6-.13)-.50)*2.5-flank*.92,0.),2.3);
   float skin=pow(clamp(1.-flank,0.,1.),1.90)*sin(d*3.14159265)*(.58+.42*heat);
   vec3 amber=mix(vec3(.94,.27,.078),vec3(1.,.68,.22),bands);
   vec3 cryo=mix(vec3(.10,.39,.71),vec3(.39,.92,.96),bands);
   vec3 col=mix(amber,cryo,uBoost);
   col=mix(col,vec3(1.,.94,.76),central*.45+bands*.29);
   float a=((skin*.64+central*.28)+(bands*.63+central*.23)*uCore)*uEnergy;
   a*=(1.-smoothstep(.72,1.,d))*(.91+.09*shard);
   gl_FragColor=vec4(col,clamp(a,0.,.89));
  }`;
 const ribbonVert=`
  attribute vec4 pigment; varying vec4 vPigment; varying vec2 vUV;
  void main(){vPigment=pigment;vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `;
 const ribbonFrag=`
  varying vec4 vPigment; varying vec2 vUV;
  void main(){
   float x=abs(vUV.x*2.-1.);
   float shape=.61*pow(1.-x,2.50)+.39*(1.-smoothstep(.64,.87,x));
   gl_FragColor=vec4(vPigment.rgb,shape*vPigment.a);
  }`;
 const wakeFrag=`
  varying vec2 vUV;uniform float uAlpha,uKind,uAge;
  void main(){
   float x=sin(vUV.x*6.2831853+uAge*1.35);
   float arc=smoothstep(.36,.88,abs(x));
   float thickness=smoothstep(.06,.38,vUV.y)*(1.-smoothstep(.62,.97,vUV.y));
   vec3 c=mix(vec3(.47,.82,.87),mix(vec3(.38,1.,.82),vec3(1.,.76,.36),step(0.,x)),uKind);
   gl_FragColor=vec4(c,arc*thickness*uAlpha);
  }`;
 function sh(T,vertexShader,fragmentShader,uniforms,opts={}){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
   toneMapped:false,blending:T.AdditiveBlending,...opts});
 }
 function jetGeo(T,n=15){
  const pos=[],uv=[],ix=[];
  const shape=[1,.94,.79,.72,.68,.60,.48,.36,.15,0];
  for(let i=0;i<shape.length;i++)for(let j=0;j<=n;j++){
   const k=i/(shape.length-1),q=j/n;
   const o=q*6.28318530718;
   pos.push(Math.cos(o)*shape[i],Math.sin(o)*shape[i]*.80,-k);uv.push(q,k);
   if(i&&j){const a=i*(n+1)+j;ix.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);return geo;
 }
 function ringGeo(T){
  const pos=[],uv=[],ix=[];
  for(let j=0;j<=56;j++){
   const t=j/56,a=t*6.28318530718,x=Math.cos(a),y=Math.sin(a);
   pos.push(x*.82,y*.82,0,x,y,0);uv.push(t,0,t,1);
   if(j){const k=j*2;ix.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  return g;
 }
 function ribbons(T){
  const vertices=STRANDS*(CAP-1)*6;
  const g=new T.BufferGeometry(),pos=new Float32Array(vertices*3),uv=new Float32Array(vertices*2),ink=new Float32Array(vertices*4);
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('uv',new T.BufferAttribute(uv,2).setUsage(T.DynamicDrawUsage));
  g.setAttribute('pigment',new T.BufferAttribute(ink,4).setUsage(T.DynamicDrawUsage));g.setDrawRange(0,0);
  const object=new T.Mesh(g,sh(T,ribbonVert,ribbonFrag,{}));object.frustumCulled=false;object.renderOrder=5;
  return {g,object,pos,uv,ink,count:0};
 }
 function lines(T){
  // Sparse original screen-frame choreography. The vertex shader emits short physical-lens
  // strokes directly in clip coordinates; neither the reticle nor the dash is crossed.
  const layout=[
   [-.84,-.06,.104,0],[-.87,.29,.097,.21],[-.71,.56,.091,.33],[-.52,.72,.094,.72],[-.31,.84,.081,.58],
   [.84,-.045,.106,.08],[.89,.23,.095,.35],[.75,.48,.094,.50],[.62,.66,.085,.17],[.37,.82,.076,.87]
  ];
  const pos=[-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(layout.flat()),4));g.setIndex([0,2,1,1,2,3]);g.instanceCount=layout.length;
  const u={uTime:{value:0},uPower:{value:0},uAccent:{value:0},uDir:{value:0},uAspect:{value:1.7778}};
  const m=sh(T,`
  attribute vec4 seed;uniform float uTime,uPower,uAccent,uDir,uAspect;
  varying float vL,vA,vW;
  void main(){
   float k=fract(uTime*mix(.83,1.38,uPower)+seed.w);
   float speed=sin(k*3.14159265);
   vec2 radial=normalize(seed.xy*vec2(uAspect,1.0));
   vec2 width=vec2(-radial.y/uAspect,radial.x);
   vec2 span=vec2(radial.x/uAspect,radial.y);
   vec2 p=seed.xy+span*k*.18;
   p+=span*(position.y-.5)*seed.z*(.34+uPower*.72)*(.3+k*.8)+width*position.x*.009*(1.0-position.y*.9);
   vL=position.y;vW=position.x;
   float side=step(0.0,seed.x*uDir);
   vA=speed*speed*(uPower*.82+uAccent*(.40+.60*side))*(.55+seed.w*.45);
   gl_Position=vec4(p,.23,1.);
  }`,`
  uniform float uAccent;varying float vL,vA,vW;
  void main(){
   float fade=smoothstep(0.,.36,vL)*(1.-smoothstep(.55,1.,vL))*(1.-abs(vW)*.82);
   vec3 col=mix(vec3(.53,.81,.97),vec3(.80,.98,.91),uAccent*.7);
   gl_FragColor=vec4(col,fade*vA*.46);
  }`,u,{depthTest:false});
  const object=new T.Mesh(g,m);object.frustumCulled=false;object.renderOrder=11;object.visible=false;return{object,g,u};
 }
 function slot(T){ return Array.from({length:CAP},()=>({p:new T.Vector3(),a:1,w:0,h:0,kind:0})); }
 function build(T,F,W,S){
  if(!T||!F?.sc||!S?.shipMesh)return false;
  destroy(T,F,S);
  const group=new T.Group();group.name='NEO157 FX · corriente del Vector';F.sc.add(group);
  const local=new T.Group();local.name='NEO157 FX · toberas de autor';S.shipMesh.add(local);
  const cone=jetGeo(T),ring=ringGeo(T),strip=ribbons(T),air=lines(T);group.add(strip.object,air.object);
  const jets=[];
  for(let i=0;i<3;i++){
   const u={uBoost:{value:0},uTime:{value:0},uEnergy:{value:0},uSeed:{value:i*1.309},uReduce:{value:0},uCore:{value:i===2?.74:1}};
   const m=sh(T,vsUV,jetFrag,u);
   const v=new T.Mesh(cone,m);v.renderOrder=5;v.visible=false;local.add(v);
   jets.push({v,u,anchor:new T.Vector3()});
  }
  const waves=[];
  for(let i=0;i<CUE_MAX;i++){
   const u={uAlpha:{value:0},uAge:{value:0},uKind:{value:0}},obj=new T.Mesh(ring,sh(T,vsUV,wakeFrag,u));
   obj.visible=false;obj.renderOrder=6;group.add(obj);waves.push({u,obj,t:9,kind:0});
  }
  const r={S,group,local,cone,ring,strip,air,jets,waves,wi:0,pulse:0,cut:0,turn:0,perfect:0,
   state:'idle',on:false,docks:null,slots:[slot(T),slot(T),slot(T),slot(T)],count:[0,0,0,0],heads:[0,0,0,0],clock:0,acc:0,warming:0,rollGap:0,
   previous:new T.Vector3(),first:true,lastFrame:finite(S.t),lastEvent:Object.create(null),pending:[],
   A:new T.Vector3(),B:new T.Vector3(),V:new T.Vector3(),N:new T.Vector3(),P:new T.Vector3(),Q:new T.Vector3(),
   p:new T.Vector3(),camera:new T.Vector3(),offsets:[new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()],
   stock:[...(S.flames||[]),...(S.flamesIn||[])].map(o=>[o,o.visible]),marks:{nitro:0,dodge:0,perfect:0}}
  records.set(F,r);return r;
 }
 function event(T,F,S,type,payload={}){
  const r=records.get(F);if(r?.S!==S)return false;
  if(!['nitro-on','nitro-off','dodge','perfect'].includes(type))return false;
  const t=finite(S.t,0),last=r.lastEvent[type]??-20;if(Math.abs(last-t)<.04)return true;r.lastEvent[type]=t;
  if(type==='nitro-on'){r.on=true;r.pulse=1;r.marks.nitro++;}
  else if(type==='nitro-off'){r.on=false;r.cut=1;}
  else {
   const d=finite(payload.dir,S.rollDir)||1;
   r.turn=d;r.rollGap=.28;
   if(type==='perfect'){r.perfect=1;r.marks.perfect++;}
   else {r.marks.dodge++;}
  }
  if(r.pending.length<7)r.pending.push({type,dir:finite(payload.dir,S.rollDir)||1});
  return true;
 }
 function sockets(r,S){
  const ship=S.shipMesh,body=ship.getObjectByName('ORION_03B_VECTOR_GLTF');
  if(r.docks===body&&r.warming)return;
  r.docks=body;r.warming=1;ship.updateWorldMatrix(true,true);
  const names=['EXHAUST_L','EXHAUST_R','EXHAUST_CENTER'];
  for(let i=0;i<3;i++){
   const n=body?.getObjectByName(names[i]),j=r.jets[i];
   if(n){n.getWorldPosition(j.anchor);ship.worldToLocal(j.anchor);}
   else j.anchor.set(i===2?0:(i===0?-.78:.78),.39,-5.22);
   j.v.position.copy(j.anchor);j.v.position.z+=.025;
  }
  r.offsets[0].copy(r.jets[0].anchor);r.offsets[1].copy(r.jets[1].anchor);
  for(let j=0;j<2;j++){const v=r.offsets[j+2],x=S.neo157WingTips?.[j];if(x)v.copy(x);else v.set(j===0?4.55:-4.55,-.35,-3.3);}
 }
 function emit(r,S,k,heat){
  const i=r.heads[k],p=r.slots[k][i];
  p.p.copy(r.offsets[k]);S.shipMesh.localToWorld(p.p);
  p.a=r.clock;p.w=k<2?blend(.38,.74,heat):blend(.14,.28,r.perfect);p.h=heat;p.kind=r.perfect;
  r.heads[k]=(i+1)%CAP;r.count[k]=Math.min(CAP,r.count[k]+1);
 }
 function waves(r,S,reduced){
  for(const item of r.pending){
   if(reduced||!S.shipMesh.visible||S.cock>=.46||S.done)continue;
   if(item.type==='nitro-off'||(item.type==='dodge'&&r.perfect>.88))continue;
   const w=r.waves[r.wi++%CUE_MAX];w.t=0;
   w.kind=item.type==='perfect'?1:item.type==='nitro-on'?.36:0;
   S.shipMesh.getWorldPosition(w.obj.position);
   if(item.type==='nitro-on'){
    r.A.copy(r.jets[2].anchor);S.shipMesh.localToWorld(r.A);w.obj.position.copy(r.A);
   }
   S.shipMesh.getWorldQuaternion(w.obj.quaternion);
   w.obj.rotateZ(item.dir*.24);w.obj.scale.setScalar(.04);
  }
  r.pending.length=0;
 }
 function point(m,index,p,x,y,z,u,v,c,a){
  const tt=index*3,ii=index*2,kk=index*4;
  m.pos[tt]=p.x+x;m.pos[tt+1]=p.y+y;m.pos[tt+2]=p.z+z;
  m.uv[ii]=u;m.uv[ii+1]=v;m.ink[kk]=c[0];m.ink[kk+1]=c[1];m.ink[kk+2]=c[2];m.ink[kk+3]=a;
 }
 const warm=[1,.31,.069],blue=[.15,.66,.96],fan=[.37,.73,.85],mint=[.39,1,.70],champagne=[1,.77,.41];
 function renderTail(r,duration,top){
  const m=r.strip;r.strip.count=0;
  let index=0;
  for(let str=0;str<STRANDS;str++){
   const max=r.count[str],pool=r.slots[str],head=r.heads[str];
   for(let j=1;j<max;j++){
    const a=pool[(head-j+CAP)%CAP],b=pool[(head-j-1+CAP)%CAP];
    const ka=clamp((r.clock-a.a)/duration),kb=clamp((r.clock-b.a)/duration);if(kb>=1)break;
    r.V.subVectors(b.p,a.p);const len=r.V.lengthSq();if(len<.0004||len>78)continue;
    r.N.subVectors(r.camera,a.p).cross(r.V).normalize();if(r.N.lengthSq()<.5)continue;
    const wa=(a.w+ka*(str<2?.36:.18))*(1-ka*.60),wb=(b.w+kb*(str<2?.36:.18))*(1-kb*.60);
    const old=(1-ka)**1.5,tail=(1-kb)**1.5;
    const ae=(str<2?blend(.295,.47,a.h):blend(.27,.58,a.kind))*old*(top?.86:1);
    const be=(str<2?blend(.295,.47,b.h):blend(.27,.58,b.kind))*tail*(top?.86:1);
    const color=str<2?(a.h>.42?blue:warm):(a.kind>.04?(str===2?champagne:mint):fan);
    const nx=r.N.x,ny=r.N.y,nz=r.N.z;
    point(m,index++,a.p,-nx*wa,-ny*wa,-nz*wa,0,ka,color,ae);
    point(m,index++,a.p,nx*wa,ny*wa,nz*wa,1,ka,color,ae);
    point(m,index++,b.p,-nx*wb,-ny*wb,-nz*wb,0,kb,color,be);
    point(m,index++,b.p,-nx*wb,-ny*wb,-nz*wb,0,kb,color,be);
    point(m,index++,a.p,nx*wa,ny*wa,nz*wa,1,ka,color,ae);
    point(m,index++,b.p,nx*wb,ny*wb,nz*wb,1,kb,color,be);
   }
  }
  m.count=index;m.g.setDrawRange(0,index);
  if(index)for(const n of ['position','uv','pigment'])m.g.getAttribute(n).needsUpdate=true;
 }
 function frame(T,F,W,S,dt,_toWorld){
  const r=records.get(F);if(!r||r.S!==S)return;
  const step=F.paused?0:clamp(finite(dt),0,.070),time=finite(S.t);
  const reduced=Boolean(motion?.matches||F.reducedMotion||window.NEO157_SETTINGS?.reduced),top=S.top>.55,cock=S.cock>.49;
  if(time<r.lastFrame-.2){r.count.fill(0);r.lastEvent=Object.create(null);r.waves.forEach(w=>w.t=9);}
  r.lastFrame=time;r.clock+=step;sockets(r,S);
  // A ring/overdrive can change the jet, but cannot synthesize a control event.
  if(Boolean(S.nitroOn)!==r.on)event(T,F,S,S.nitroOn?'nitro-on':'nitro-off');
  const boost=!S.done&&Math.max(S.nitroOn?1:0,S.boostT>0?.71:0,S.odT>0?.84:0);
  r.pulse*=Math.exp(-step*5.7);r.cut*=Math.exp(-step*12.7);
  r.perfect*=Math.exp(-step*3.8);r.rollGap=Math.max(0,r.rollGap-step);
  r.energy=blend(finite(r.energy),finite(boost),1-Math.exp(-step*(boost?16:9.1)));
  const heat=clamp(r.energy+r.pulse*.16),external=S.shipMesh.visible&&!cock&&!S.done,visible=external&&Boolean(r.docks);
  r.local.visible=visible;
  r.state=!visible?(cock?'cockpit':'legacy'):heat>.31?'boost':'cruise';
  if(visible){for(const [o] of r.stock)o.visible=false;}
  for(let i=0;i<r.jets.length;i++){
   const j=r.jets[i],central=i===2;
   j.v.visible=visible&&(!central||heat>.07);
   const pulse=1+Math.sin(time*16.5+i*2.35)*(reduced?.015:.048);
   const len=central?blend(.65,3.8,heat):blend(2.1,6.1,heat);
   const wide=(central?blend(.17,.33,heat):blend(.41,.70,heat))*pulse;
   j.v.scale.set(wide,wide,len*pulse);
   j.u.uBoost.value=heat;j.u.uTime.value=time;j.u.uReduce.value=reduced?1:0;
   j.u.uEnergy.value=clamp((central?.48:blend(.60,.82,heat))+.15*r.pulse-.10*r.cut);
  }
  S.shipMesh.updateWorldMatrix(true,false);S.shipMesh.getWorldPosition(r.p);F.cam.getWorldPosition(r.camera);
  if(r.first||r.previous.distanceToSquared(r.p)>19*19||!visible||reduced){r.count.fill(0);r.first=false;}
  r.previous.copy(r.p);r.acc+=step;
  if(visible&&!reduced&&(r.acc>=.024||(!r.count[0]&&step>0))){
   r.acc%=.024;
   emit(r,S,0,heat);emit(r,S,1,heat);
   if(r.rollGap>0||S.roll>0||r.perfect>.05){emit(r,S,2,heat);emit(r,S,3,heat);}
  }
  renderTail(r,top?.39:.44,top);waves(r,S,reduced);
  for(const w of r.waves){
   w.t+=step;const d=w.kind===1?.36:w.kind>.02?.285:.245,z=clamp(w.t/d);
   w.obj.visible=visible&&!reduced&&z<1;
   if(w.obj.visible){
    const sc=blend(w.kind>.02?.40:.70,w.kind===1?6.3:w.kind>.02?4.3:4.7,1-(1-z)**2);
    w.obj.scale.set(sc,sc*(top?.70:.86),1);
    w.u.uAge.value=z;w.u.uKind.value=w.kind;
    w.u.uAlpha.value=ramp(0,.14,z)*Math.pow(1-z,1.5)*(w.kind===1?.67:.41);
   }
  }
  const peripheral=clamp(heat*.54+r.pulse*.28),accent=clamp(Math.max(r.perfect*.68,r.rollGap*1.4));
  const A=r.air;
  A.object.visible=!reduced&&!S.done&&cock&&(peripheral>.025||accent>.018);
  A.u.uTime.value=time;A.u.uPower.value=peripheral;A.u.uAccent.value=accent;A.u.uAspect.value=finite(F.cam.aspect,1.7778);A.u.uDir.value=r.turn;
 }
 function destroy(T,F,S){
  const r=records.get(F);if(!r)return;
  records.delete(F);restore(r);r.local.removeFromParent();r.group.removeFromParent();
  [r.cone,r.ring,r.strip.g,r.air.g].forEach(g=>g.dispose());
  [r.strip.object,r.air.object,...r.jets.map(j=>j.v),...r.waves.map(w=>w.obj)].forEach(o=>o.material.dispose());
 }
 function stats(F){
  const r=records.get(F);if(!r)return null;
  return{mode:r.state,model:!!r.docks,anchors:r.jets.map(j=>j.anchor.toArray()),boost:r.energy||0,
   tails:r.count.slice(),vertices:r.strip.count,peripheral:r.air.object.visible,events:{...r.marks},
   activeCues:r.waves.filter(w=>w.obj.visible).length,reduced:Boolean(motion?.matches||F.reducedMotion||window.NEO157_SETTINGS?.reduced)};
 }
 window.NEOFxFlight=Object.freeze({build,event,frame,destroy,stats,version:'1.0.0'});
})();
;
/* ORION 03B · Transmisor del Coro · optically layered warning, sweep and waves.
   Rendering observes native gameplay only. Zero screen-space bloom, flash or dynamic lights. */
(() => {
 'use strict';
 const instances=new WeakMap(), TAU=Math.PI*2, CAP=2048, ALT0=11, HOLE=4.3;
 const sat=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
 const lerp=(a,b,t)=>a+(b-a)*t;
 const good=v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);
 const vertex=`
  attribute vec4 fxPaint;
  attribute vec2 fxEdge;
  varying vec4 paintV; varying vec2 edgeV; varying float depthV;
  void main(){vec4 p=modelViewMatrix*vec4(position,1.);paintV=fxPaint;edgeV=fxEdge;
    depthV=-p.z;gl_Position=projectionMatrix*p;}
 `;
 const fragment=`
  varying vec4 paintV; varying vec2 edgeV; varying float depthV;
  void main(){
    float edge=abs(edgeV.x*2.-1.);
    float a=paintV.a*(1.-smoothstep(edgeV.y,.999,edge));
    a*=smoothstep(.2,2.,depthV)*(1.-smoothstep(122.,200.,depthV));
    if(a<.006)discard;gl_FragColor=vec4(paintV.rgb,a);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }
 `;
 function make(T,F,S){
  if(!T||!F?.sc||!S)return null;
  let q=instances.get(S);
  if(q?.scene===F.sc)return q;
  if(q)destroy(T,F,S);
  const position=new T.BufferAttribute(new Float32Array(CAP*3),3).setUsage(T.DynamicDrawUsage);
  const ink=new T.BufferAttribute(new Float32Array(CAP*4),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(CAP*2),2).setUsage(T.DynamicDrawUsage);
  const g=new T.BufferGeometry();
  g.setAttribute('position',position);g.setAttribute('fxPaint',ink);g.setAttribute('fxEdge',uv);g.setDrawRange(0,0);
  const m=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide});
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);mesh.name='ORION157 · Señales del Coro';mesh.frustumCulled=false;mesh.visible=false;
  mesh.renderOrder=10;F.sc.add(mesh);
  const v=()=>new T.Vector3(),c=h=>new T.Color(h);
  q={scene:F.sc,position,ink,uv,mesh,g,m,n:0,mode:'off',reduced:false,forceReduced:null, p0:v(), p1:v(),
   p:v(), b:v(), lo:v(), hi:v(), right:v(), normal:v(), axis:v(), up:v(), eye:v(), z:v(), e:v(),
   dir2:v(), side2:v(), cross:v(), ay:v(), tmp:v(), base:v(),muzzle:v(),u:v(),w:v(),
   phase:1,progress:0,age:0,depth:.5,power:1,ground:.17,frames:0,rings:0,
   red:c('#fa4546'), red2:c('#e53d6c'), core:c('#fff2c7'), warn:c('#ffcc7b'), outer:c('#be506f'),
   old:c('#ff9c6a'), cyan:c('#91f3ea'), cyDeep:c('#62aab1'), sentinel:c('#a875c3'), subdued:c('#a06480')};
  instances.set(S,q);return q;
 }
 function point(q,p,c,a,x,hard){
  const n=q.n++,j=n*3,k=n*4,l=n*2;
  q.position.array[j]=p.x;q.position.array[j+1]=p.y;q.position.array[j+2]=p.z;
  q.ink.array[k]=c.r;q.ink.array[k+1]=c.g;q.ink.array[k+2]=c.b;q.ink.array[k+3]=a;
  q.uv.array[l]=x;q.uv.array[l+1]=hard;
 }
 function ribbon(q,a,b,n,w0,w1,c,a0,a1,edge=.38){
  if(q.n>CAP-6||Math.max(a0,a1)<.01||a.distanceToSquared(b)<.00001)return;
  point(q,q.lo.copy(a).addScaledVector(n,-w0),c,a0,0,edge);
  point(q,q.hi.copy(a).addScaledVector(n,w0),c,a0,1,edge);
  point(q,q.e.copy(b).addScaledVector(n,w1),c,a1,1,edge);
  point(q,q.lo,c,a0,0,edge);point(q,q.e,c,a1,1,edge);
  point(q,q.hi.copy(b).addScaledVector(n,-w1),c,a1,0,edge);
 }
 function polar(o,p,r,u,w,a){
  return o.copy(p).addScaledVector(u,r*Math.cos(a)).addScaledVector(w,r*Math.sin(a));
 }
 function arc(q,center,u,w,r,width,a,b,steps,c,alpha){
  for(let i=0;i<steps;i++){
   const k=i/steps,l=(i+1)/steps,al=lerp(a,b,k),be=lerp(a,b,l);
   polar(q.p,center,r,u,w,al);polar(q.b,center,r,u,w,be);
   polar(q.normal,center,1,u,w,(al+be)*.5).sub(center);
   ribbon(q,q.p,q.b,q.normal,width,width,c,alpha,alpha,.65);
  }
 }
 function row(q,base,u,w,r0,r1,a,width,c,opacity){
  polar(q.p,base,r0,u,w,a);polar(q.b,base,r1,u,w,a);
  q.normal.copy(u).multiplyScalar(-Math.sin(a)).addScaledVector(w,Math.cos(a));
  ribbon(q,q.p,q.b,q.normal,width,width*.67,c,opacity,opacity*.7,.5);
 }
 function laser(T,F,S,start,end,o={}){
  const q=make(T,F,S);if(!q)return false;
  const phase=o.phase||'off';
  if(phase==='off'){q.mode='off';return true;}
  if(!good(start)||!good(end)||start.distanceToSquared(end)<.025){q.mode='off';return false;}
  const sw=S.boss?.sweep;
  q.mode=phase==='beam'?'beam':'warn';q.p0.copy(start);q.p1.copy(end);
  q.power=Number.isFinite(o.power)?sat(o.power):1;
  q.phase=o.bossPhase||S.boss?.phase||1;
  q.progress=sat(o.progress??(sw?.t/Math.max(.001,sw?.warn) || 0));
  q.age=Math.max(0,o.age??(sw?sw.t-sw.warn:0));
  q.depth=Math.max(.1,o.depth??(sw?.beam||.5));
  q.ground=Number.isFinite(o.groundY)?o.groundY:.17;
  q.forceReduced=o.reduced??null;
  return true;
 }
 function segment(q,a,b,ww,vv,c,a0,a1,edge){
  q.p.copy(q.p0).lerp(q.p1,a);q.b.copy(q.p0).lerp(q.p1,b);
  ribbon(q,q.p,q.b,q.right,ww,vv,c,a0,a1,edge);
 }
 function renderLaser(q,F,S){
  if(q.mode==='off'||S.boss?.dead||S.boss?.gone)return;
  const live=q.mode==='beam',lite=q.forceReduced??q.reduced,time=Number.isFinite(S.t)?S.t:0;
  const age=sat(q.age/q.depth),strike=(live?(.91-.13*age):1)*(.78+.22*q.power);
  const aim=.5+.5*q.progress;
  const danger=q.phase===2?q.red2:q.red;
  q.axis.copy(q.p1).sub(q.p0).normalize();q.eye.copy(F.cam.position).sub(q.p1);
  q.right.crossVectors(q.axis,q.eye);
  if(q.right.lengthSq()<.0001)q.right.crossVectors(q.axis,q.w.set(0,1,0));
  if(q.right.lengthSq()<.0001)q.right.set(1,0,0);else q.right.normalize();
  q.up.crossVectors(q.right,q.axis).normalize();
  if(live){
   // Inner collimated filament, orange mantle and capped, low-opacity side rolloff.
   segment(q,0,1,.76,1.02,q.outer,strike*.2,strike*.16,.10);
   segment(q,0,1,.32,.49,danger,strike*.93,strike*.83,.33);
   segment(q,0,1,.115,.18,q.core,strike*.98,strike*.95,.55);
   if(!lite){for(let i=0;i<6;i++){
    const u=(i/6+q.age*2.7)%1,v=Math.min(1,u+.085);
    segment(q,u,v,.40,.52,q.old,strike*.42,0,.24);
   }}
  }else{
   // Precise center of the threat is always visible; traveling dash density communicates load.
   segment(q,0,1,.060,.076,q.warn,.48*aim,.51*aim,.6);
   const count=lite?8:14;
   for(let i=0;i<count;i++){
    const u=(i+(lite?0:(time*.7)%1))/count,v=Math.min(u+(.024+.021*q.progress),1);
    segment(q,u,v,.095,.133,q.warn,aim*.86,aim*.57,.58);
   }
  }
  // Emitter aperture and its telescoping retaining ring, mounted at the exact attack start.
  q.muzzle.copy(q.p0).addScaledVector(q.axis,.12);
  for(let i=0;i<4;i++){const a=i*TAU/4+Math.PI*.125;
   const bore=live?.75:lerp(1.38,.84,q.progress);
   arc(q,q.muzzle,q.right,q.up,bore,live?.098:.074,a,a+.63,4,live?q.old:q.warn,live?strike*.94:aim*.78);
   row(q,q.muzzle,q.right,q.up,bore+.14,bore+.39,a+.29,.042,live?q.red:q.warn,live?.7:.46);
  }
  // Unfilled terminal register. It remains at the solver's endpoint, never follows the pilot.
  for(let i=0;i<4;i++){
   const a=i*TAU/4+.37,r=live?1.02:lerp(1.72,1.11,q.progress);
   arc(q,q.p1,q.right,q.up,r,.067,a,a+.43,3,live?q.red:q.warn,live?.68:aim*.94);
   row(q,q.p1,q.right,q.up,r+.09,r+.38,a+.22,.046,live?q.old:q.warn,.61);
  }
  // Thin runway target trace, projected only to the same fixed ground plane as the native cue.
  q.dir2.copy(q.axis).setY(0);if(q.dir2.lengthSq()<.001)return;
  q.dir2.normalize();q.side2.set(-q.dir2.z,0,q.dir2.x);
  const marks=lite?9:live?13:18;
  for(let i=0;i<marks;i++){
   const u=(i+.28)/marks,v=Math.min(1,u+(live?.035:.021));
   for(const h of [-1,1]){
    q.p.copy(q.p0).lerp(q.p1,u).setY(q.ground).addScaledVector(q.side2,h*(live?.97:1.04));
    q.b.copy(q.p0).lerp(q.p1,v).setY(q.ground).addScaledVector(q.side2,h*(live?.97:1.04));
    ribbon(q,q.p,q.b,q.side2,.05,.058,live?danger:q.warn,live?.53:.43*aim,live?.50:.41*aim,.64);
   }
  }
 }
 function waves(q,F,S,toWorld){
  q.rings=0;
  if(!S.rings?.length||S.boss?.dead||S.boss?.gone)return;
  const ss=S.s+S.ds,phase2=S.boss?.phase===2;
  for(const r of S.rings){
   const d=r.s-ss;if(q.rings>=3||r.done||!Number.isFinite(d)||d<-.25||d>118)continue;
   const w=toWorld(r.s,r.cx,ALT0+r.cy);
   if(!w||!Number.isFinite(w[0]+w[1]+w[2]))continue;
   q.rings++;
   const h=w[3]||0,far=1-sat((d-70)/48),near=sat((67-d)/64),a=.57+.38*near;
   q.base.set(w[0],w[1],w[2]);
   q.u.set(-Math.cos(h),0,Math.sin(h));q.w.set(0,1,0);
   // Inner border's first visible fragment is exactly the native safe hole, R=4.3.
   const resolution=q.reduced?24:40;
   arc(q,q.base,q.u,q.w,HOLE+.14,.14,0,TAU,resolution,q.cyan,a*far);
   const ar=q.reduced?8:12;
   for(let i=0;i<ar;i++){
    const wv=i*TAU/ar+Math.PI*.06;
    const c=phase2?q.red2:q.old;
    arc(q,q.base,q.u,q.w,5.15,.095,wv,wv+.245,3,c,a*.91*far);
    const r0=5.8+(i%3)*.65,r1=r0+lerp(1.4,2.4,near);
    row(q,q.base,q.u,q.w,r0,r1,wv+.108,.12,phase2?q.sentinel:q.subdued,a*.55*far);
    if(!q.reduced&&i%2===0){
     arc(q,q.base,q.u,q.w,10.45,.24,wv-.07,wv+.32,4,phase2?q.outer:q.subdued,far*a*.36);
     arc(q,q.base,q.u,q.w,14.7,.105,wv-.10,wv+.18,3,c,far*a*.28);
    }
   }
  }
 }
 function build(T,F,W,S){return !!make(T,F,S);}
 function frame(T,F,W,S,dt,toWorld){
  const q=make(T,F,S);if(!q||!F.cam||typeof toWorld!=='function')return false;
  q.n=0;q.frames++;
  q.reduced=!!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||document.getElementById('neo-reduced')?.checked);
  renderLaser(q,F,S);waves(q,F,S,toWorld);
  q.g.setDrawRange(0,q.n);q.mesh.visible=q.n>0;
  if(q.n){q.position.needsUpdate=q.ink.needsUpdate=q.uv.needsUpdate=true;}
  return true;
 }
 function destroy(T,F,S){
  const q=S&&instances.get(S);if(!q)return;
  q.scene.remove(q.mesh);q.g.dispose();q.m.dispose();instances.delete(S);
 }
 function stats(S){const q=instances.get(S);return q?{phase:q.mode,vertices:q.n,waves:q.rings,frames:q.frames,reduced:q.reduced}:null;}
 function ready(S){return !!(S&&instances.has(S));}
 window.NEOFxBoss=Object.freeze({build,laser,frame,destroy,stats,ready});
})();
;
/* Neo Alba: a perfect-dodge visual accent, using the original rail contact.
   Only successful events reach this module. No render-target, camera or gameplay writes. */
(() => {
 'use strict';
 const slots=new WeakMap(), mq=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const cap=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),safe=(n,f)=>Number.isFinite(n)?n:f;
 const ease=(a,b,x)=>{const t=cap((x-a)/(b-a));return t*t*(3-2*t);};
 const reduced=F=>Boolean(mq?.matches||F.reducedMotion||window.NEO157_SETTINGS?.reduced);
 const HOLD=.69, MINI=.43;
 const vec2V='varying vec2 vUV;varying float vSide;void main(){vUV=uv;vSide=sign(position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const vm=(T,vert,frag,uniforms,opts={})=>new T.ShaderMaterial({
  vertexShader:vert,fragmentShader:frag,uniforms,transparent:true,depthWrite:false,toneMapped:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,...opts
 });
 const touch=(T)=>vm(T,vec2V,`
   varying vec2 vUV;varying float vSide;uniform float uAlpha,uAge,uDir;
   void main(){
    float u=vUV.x,y=vUV.y;
    float t=1.-abs(y*2.-1.);
    float edge=pow(clamp(t,0.,1.),1.8);
    float taper=smoothstep(.04,.20,u)*(1.-smoothstep(.74,1.,u));
    float warm=smoothstep(.40,.74,u)*(.40+.49*(1.-uAge));
    vec3 col=mix(vec3(.30,.87,.92),vec3(1.,.75,.41),warm);
    gl_FragColor=vec4(col,taper*edge*uAlpha*mix(.64,1.,step(0.,vSide*uDir)));
   }`,{uAlpha:{value:0},uAge:{value:0},uDir:{value:1}});
 function railGeo(T,shape){
  const pos=[],uv=[],ix=[];
  for(const [side,len,width,phase] of shape){
   const b=pos.length/3, n=15;
   for(let i=0;i<=n;i++){
    const u=i/n, sw=Math.sin(u*Math.PI), w=width*(.32+.68*sw);
    const x=side*(3.25+phase+sw*(.26+phase*.23)+u*u*.86),
          y=(.30+phase*.09)+sw*(.15-phase*.07),z=2.2-len*u;
    pos.push(x-w,y,z,x+w,y,z);uv.push(u,0,u,1);
    if(i){const k=b+i*2;ix.push(k-2,k-1,k,k,k-1,k+1);}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;
 }
 function glassGeo(T,short){
  const pos=[],uv=[],ix=[];
  for(const side of [-1,1])for(let i=0;i<(short?1:2);i++){
   const k=pos.length/3, x=side*(.66+i*.075), y=.115+i*.017,dx=side*(.15-i*.025),dy=.073+i*.025,w=short?.0042:.006;
   pos.push(x,y,0,x+w,y-w,0,x+dx,y+dy,0,x+dx+w*.32,y+dy-w*.32,0);uv.push(0,0,0,1,1,0,1,1);
   ix.push(k,k+1,k+2,k+2,k+1,k+3);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g;
 }
 function glassMat(T){
  return vm(T,`
  uniform float uMode,uDir,uAspect;
  varying vec2 vUV;varying float vSide;
  void main(){
   vUV=uv;
   vSide=sign(position.x)*uDir;
   float x=position.x;
   float y=position.y;
   y+=uMode*.008*abs(x);
   gl_Position=vec4(x,y,.10,1.);
  }`,`
  uniform float uAlpha,uWarm;varying vec2 vUV;varying float vSide;
  void main(){
   float a=sin(vUV.y*3.14159265)*smoothstep(0.,.20,vUV.x)*(1.-smoothstep(.69,1.,vUV.x));
   vec3 tint=mix(vec3(.48,.92,.89),vec3(1.,.78,.44),uWarm*.76);
   gl_FragColor=vec4(tint,a*uAlpha*mix(.64,1.,step(0.,vSide)));
  }`,{uMode:{value:0},uDir:{value:1},uAspect:{value:1.7778},uAlpha:{value:0},uWarm:{value:0}},{depthTest:false});
 }
 function ghostMat(T){
  return vm(T,`
   varying vec3 vNorm,vCam,vP;
   void main(){vNorm=normalize(normalMatrix*normal);
    vP=position;
    vec4 p=modelViewMatrix*vec4(position,1.);
    vCam=normalize(-p.xyz);
    gl_Position=projectionMatrix*p;
   }`,`
   varying vec3 vNorm,vCam,vP;uniform float uAlpha,uShade;
   void main(){
    float rim=pow(1.-clamp(abs(dot(normalize(vNorm),normalize(vCam))),0.,1.),2.1);
    float planes=.37+.63*abs(normalize(vNorm).y);
    float laminate=.68+.32*smoothstep(-.5,2.4,vP.z);
    vec3 col=mix(vec3(.28,.92,.98),vec3(1.,.75,.43),uShade);
    gl_FragColor=vec4(col,uAlpha*(.25+.75*rim)*planes*laminate);
   }`,{uAlpha:{value:0},uShade:{value:0}},
   {side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }
 function attach(T,r,S){
  const mesh=S.shipMesh?.getObjectByName('ORION_03B_VECTOR_GLTF')?.getObjectByName('VECTOR_CASCO');
  if(!mesh?.geometry)return null;
  if(r.body===mesh)return mesh;
  if(r.body){for(const x of r.echoes){x.visible=false;x.geometry=mesh.geometry;}}
  else for(let i=0;i<2;i++){
   const mo=new T.Mesh(mesh.geometry,ghostMat(T));
   mo.name='Neo Alba · eco exacto del casco';mo.visible=false;mo.matrixAutoUpdate=false;mo.frustumCulled=true;mo.renderOrder=6;
   r.world.add(mo);r.echoes.push(mo);
  }
  r.body=mesh;return mesh;
 }
 function build(T,F,W,S){
  if(!T||!F?.sc||!F.cam||!S?.shipMesh)return false;
  destroy(T,F,S);
  const world=new T.Group();world.name='Neo Alba · huella de esquiva perfecta';F.sc.add(world);
  const geometry=railGeo(T,[[-1,10.8,.30,0],[1,11.8,.31,0],[-1,7.8,.105,.74],[1,8.35,.105,.74]]);
  const rails=new T.Mesh(geometry,touch(T));rails.visible=false;rails.renderOrder=6;world.add(rails);
  const pane=new T.Mesh(glassGeo(T,false),glassMat(T));pane.visible=false;pane.frustumCulled=false;pane.renderOrder=12;world.add(pane);
  const mini=new T.Mesh(glassGeo(T,true),glassMat(T));mini.visible=false;mini.renderOrder=12;mini.frustumCulled=false;world.add(mini);
  const r={S,world,rails,pane,mini,echoes:[],body:null,orig:new T.Vector3(),forward:new T.Vector3(),
   check:new T.Vector3(),shipPos:new T.Vector3(),modelPos:new T.Vector3(),focus:0,t:9,mark:-30,events:0,
   dir:1,snapped:false,reprise:false,mode:'idle',quat:new T.Quaternion(),m:new T.Matrix4(),side:0};
  slots.set(F,r);attach(T,r,S);return true;
 }
 function event(T,F,S,type,opt={},toWorld){
  const r=slots.get(F);if(r?.S!==S||type!=='perfect'||S.done)return false;
  const stamp=safe(S.t,0);if(Math.abs(stamp-r.mark)<.045)return true;r.mark=stamp;r.events++;
  const ss=safe(opt.s,safe(S.s,0)+safe(S.ds,0)),
        ox=safe(opt.ox,safe(S.ox,0)), y=safe(opt.y,11+safe(S.oy,0));
  const point=typeof toWorld==='function'?toWorld(ss,ox,y):null;
  if(point&&point.length>=3&&point.slice(0,3).every(Number.isFinite)){
   r.orig.fromArray(point);r.forward.set(Math.sin(safe(point[3],0)),0,Math.cos(safe(point[3],0)));
  }else{
   S.shipMesh.getWorldPosition(r.orig);
   S.shipMesh.getWorldQuaternion(r.quat);r.forward.set(0,0,1).applyQuaternion(r.quat);
   r.forward.y=0;r.forward.normalize();
  }
  r.side=cap(safe(opt.ox,S.ox||0)*.05,-1,1);r.dir=Math.sign(safe(opt.dir,safe(S.rollDir,1)))||1;
  r.t=0;r.reprise=false;r.snapped=false;r.mode='queued';
  r.focus=safe(S.flightFeel?.focus,0);
  return true;
 }
 function echo(r,i,S,first){
  const object=r.echoes[i];if(!object||!r.body)return;
  r.body.updateWorldMatrix(true,false);
  object.matrix.copy(r.body.matrixWorld);
  if(first){
   r.modelPos.setFromMatrixPosition(r.body.matrixWorld);S.shipMesh.getWorldPosition(r.shipPos);
   r.modelPos.sub(r.shipPos).add(r.orig);
   object.matrix.setPosition(r.modelPos);
  }
  object.matrixWorldNeedsUpdate=true;
 }
 function frame(T,F,W,S,raw,_toWorld){
  const r=slots.get(F);if(!r||r.S!==S)return;
  const dt=F.paused?0:cap(safe(raw,0),0,.085);r.t+=dt;
  const mini=reduced(F),through=S.cock>.49,top=S.top>.53,t=r.t;
  const done=S.done||t>(mini?MINI:HOLD);
  r.rails.visible=!done&&!mini&&!through;r.pane.visible=!done&&!mini&&through;r.mini.visible=!done&&mini;
  if(done){r.echoes.forEach(x=>x.visible=false);r.mode='idle';return;}
  r.mode=mini?'reduced':through?'cockpit':top?'tactical':'chase';
  const focus=cap(safe(S.flightFeel?.focus,0)/.64);
  if(r.rails.visible){
   // The edge strokes stay on the rail where danger was dodged, not glued to the camera.
   const obj=r.rails,objU=obj.material.uniforms;
   obj.position.copy(r.orig);
   obj.rotation.set(0,Math.atan2(r.forward.x,r.forward.z),0);
   obj.scale.set(1+.15*t,1,1+.32*t);
   objU.uAge.value=cap(t/HOLD);objU.uDir.value=r.dir;
   objU.uAlpha.value=ease(0,.044,t)*(1-ease(.25,HOLD,t))*(top?.63:.54)*(.87+focus*.13);
  }
  const p=mini?r.mini:r.pane;
  if(p.visible){
   const u=p.material.uniforms;
   u.uMode.value=mini?0:Math.min(t,.64);u.uDir.value=r.dir;
   u.uAspect.value=F.cam.aspect;u.uWarm.value=1-ease(.12,.49,t);
   u.uAlpha.value=mini?ease(0,.09,t)*(1-ease(.28,MINI,t))*.255:ease(0,.047,t)*(1-ease(.28,HOLD,t))*(.32+focus*.10);
  }
  const hull=!mini&&!through&&S.shipMesh.visible&&attach(T,r,S);
  if(hull){
   if(!r.snapped){echo(r,0,S,true);r.snapped=true;}
   if(!r.reprise&&t>=.125){echo(r,1,S,false);r.reprise=true;}
  }
  for(let i=0;i<r.echoes.length;i++){
   const x=r.echoes[i],span=i?.48:.50, age=t-(i?.125:0),born=i?r.reprise:r.snapped;
   x.visible=!!(hull&&born&&age>=0&&age<span);
   if(x.visible){
    const u=x.material.uniforms,f=ease(0,.055,age)*(1-ease(.085,span,age));
    u.uAlpha.value=f*(i?.19:.25)*(top?1.12:1);u.uShade.value=cap((i? .02:.70)-age*.6);
   }
  }
 }
 function destroy(T,F,_S){
  const r=slots.get(F);if(!r)return;
  slots.delete(F);r.world.removeFromParent();
  for(const o of [r.rails,r.pane,r.mini]){o.geometry.dispose();o.material.dispose();}
  r.echoes.forEach(o=>o.material.dispose()); // Approved GLB remains owned by NEO157_ACTORS
 }
 function stats(F){
  const r=slots.get(F);return r?{events:r.events,mode:r.mode,time:r.t,anchor:r.orig.toArray(),
   rails:r.rails.visible,ghosts:r.echoes.filter(x=>x.visible).length,glass:r.pane.visible,staticTick:r.mini.visible}:null;
 }
 window.NEOFxPerfect=Object.freeze({build,event,frame,destroy,stats,version:'1.0.0'});
})();
