function v176El(id){return document.getElementById(id)||{textContent:"",style:{},dataset:{},disabled:false,onclick:null,setAttribute(){},removeAttribute(){},classList:{add(){},remove(){},toggle(){},contains(){return false;}}};}
function V170R(f){return (window.ORION_V158_BASE||"assets/v158/")+f;}
/* ===== V158 · MISIÓN 06B · MÁS ALLÁ DEL CIELO =====
   Vuelo cinematográfico sin cortes: mar al atardecer, cañón de las cascadas y ascenso por las nubes
   (prueba 1). Imagen suave con resplandor real, fondos panorámicos pintados (Magnific), mar con reflejos,
   terreno generado y nubes por capas. Todo el juego va en coordenadas de raíl: s (avance), ox (lateral), oy (altura). */
(function(){
const BASE=(window.ORION_V158_BASE||'assets/v158/');
const F={on:false,root:null,cv:null,ren:null,sc:null,cam:null,raf:0,last:0,keys:{},drag:null,dodgeQ:0,misHeld:false,paused:false,bot:false,cb:null,hud:{},hudT:0,q:1,ft:0,qT:0};
const isMob=()=>!!F.mobile176;
let T=null,S=null,W=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),smooth=t=>t*t*(3-2*t),pick=a=>a[Math.floor(Math.random()*a.length)];
const SPD=64,OXR=15,OYR=9;
/* ---------- ruta: rumbo h, cabeceo p ---------- */
const ROUTE=[['go',520],['turn',35,420],['go',420],['turn',-45,380],['go',885],          /* mar: 0 → ~2400 */
 ['turn',70,110],['go',140],['turn',-85,120],['go',120],['turn',75,120],['go',180],['turn',-60,140],['go',140],['turn',40,160],['go',932], /* cañón */
 ['pitch',26,180],['go',820],['pitch',-26,220],['go',1160],                                 /* nubes */
 ['pitch',24,260],['go',420],['pitch',-24,260],['go',9200]];                                /* órbita, cinturón y fragata */
const SEC=[{s:0,id:'sea',name:'MAR DE VESPER'},{s:2380,id:'canyon',name:'CAÑÓN DE LAS CASCADAS'},{s:4620,id:'climb',name:'ASCENSO'},{s:5800,id:'above',name:'SOBRE LAS NUBES'},{s:7000,id:'exit',name:'SALIDA A LA ÓRBITA'},{s:7900,id:'orbit',name:'ÓRBITA'},{s:9100,id:'belt',name:'CINTURÓN DE ASTEROIDES'},{s:11300,id:'boss',name:'FRAGATA DEL CORO'},{s:17000,id:'end',name:''}];
const SPACE0=7150,BELT0=9100,BOSS0=11300;
const CANYON0=2380,CANYON1=4700,FALLS=4500;
function buildPath(){const P=[];let x=0,y=8,z=0,h=0,p=0;const push=()=>P.push({x,y,z,h,p});push();
 const step=(dh,dp)=>{h+=dh;p+=dp;x+=Math.sin(h)*Math.cos(p);y+=Math.sin(p);z+=Math.cos(h)*Math.cos(p);push();};
 for(const c of ROUTE){if(c[0]==='go')for(let i=0;i<c[1];i++)step(0,0);
  else if(c[0]==='turn'){const a=c[1]*Math.PI/180,len=Math.abs(a)*c[2];const n=Math.round(len);for(let i=0;i<n;i++)step(a/n,0);}
  else if(c[0]==='pitch'){const a=c[1]*Math.PI/180,n=c[2];for(let i=0;i<n;i++)step(0,a/n);}}
 return P;}
function fr(s){const P=W.path,i=clamp(Math.floor(s),0,P.length-2),t=clamp(s-i,0,1),a=P[i],b=P[i+1];return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),h:lerp(a.h,b.h,t),p:lerp(a.p,b.p,t)};}
/* marco del raíl: f adelante, r derecha (pantalla), u arriba */
function frame(s){const q=fr(s),sh=Math.sin(q.h),ch=Math.cos(q.h),sp=Math.sin(q.p),cp=Math.cos(q.p);
 const f=[sh*cp,sp,ch*cp],r=[-ch,0,sh],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return{q,f,r,u};}
function toWorld(s,ox,oy,out){const F2=frame(s);const o=out||[0,0,0];o[0]=F2.q.x+F2.r[0]*ox+F2.u[0]*oy;o[1]=F2.q.y+F2.r[1]*ox+F2.u[1]*oy;o[2]=F2.q.z+F2.r[2]*ox+F2.u[2]*oy;return o;}
function secAt(s){let a=SEC[0];for(const q of SEC)if(s>=q.s)a=q;return a;}
function hexC(c,k=1){const x=new T.Color(c);return [x.r*k,x.g*k,x.b*k];}
/* ---------- ruido ---------- */
function hash(x,y){let h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h);}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 return lerp(lerp(hash(ix,iy),hash(ix+1,iy),ux),lerp(hash(ix,iy+1),hash(ix+1,iy+1),ux),uy);}
function fbm(x,y,o){let a=0,w=.5,f=1;for(let i=0;i<(o||4);i++){a+=w*vnoise(x*f,y*f);f*=2.03;w*=.5;}return a;}
function canvasTex(w,h,draw,rep,srgb){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=isMob()?1:2;return t;}
function makeBump(img){if(isMob()||!img||!img.width)return null;const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.drawImage(img,0,0,S,S);
 const id=g.getImageData(0,0,S,S),d=id.data;for(let i=0;i<d.length;i+=4){const v=d[i]*.3+d[i+1]*.59+d[i+2]*.11;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}g.putImageData(id,0,0);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;t.needsUpdate=true;return t;}
function bindBump(mat,bump,scale){if(!mat||!bump)return;mat.bumpMap=bump;mat.bumpScale=scale;mat.needsUpdate=true;}
function cropCanvasTex(img,sx,sy,sw,sh,rep,srgb){if(!img||!img.width)return null;const S=isMob()?256:512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 g.drawImage(img,img.width*sx,img.height*sy,img.width*sw,img.height*sh,0,0,S,S);
 const t=new T.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=isMob()?1:4;t.needsUpdate=true;return t;}
function boxProjectUVs(geo,scale){if(!geo||!geo.attributes.position)return geo;const s=scale||.22,p=geo.attributes.position;
 if(!geo.attributes.normal)geo.computeVertexNormals();const n=geo.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
  if(nx>=ny&&nx>=nz){uv[i*2]=z*s;uv[i*2+1]=y*s;}else if(ny>=nx&&ny>=nz){uv[i*2]=x*s;uv[i*2+1]=z*s;}else{uv[i*2]=x*s;uv[i*2+1]=y*s;}}
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));return geo;}
const _outGeoCache=new WeakMap();
function smoothOutlineGeo(geo){if(!geo||!geo.attributes.position)return geo;const hit=_outGeoCache.get(geo);if(hit)return hit;
 const g=geo.clone();if(!g.attributes.normal)g.computeVertexNormals();
 const p=g.attributes.position,n=g.attributes.normal,acc=new Map(),keys=new Array(p.count);
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*1000)+','+Math.round(p.getY(i)*1000)+','+Math.round(p.getZ(i)*1000);keys[i]=k;
  let v=acc.get(k);if(!v){v=[0,0,0];acc.set(k,v);}v[0]+=n.getX(i);v[1]+=n.getY(i);v[2]+=n.getZ(i);}
 const sn=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const v=acc.get(keys[i]),l=Math.hypot(v[0],v[1],v[2])||1;sn[i*3]=v[0]/l;sn[i*3+1]=v[1]/l;sn[i*3+2]=v[2]/l;}
 g.setAttribute('normal',new T.BufferAttribute(sn,3));_outGeoCache.set(geo,g);return g;}


/* ---------- cielo panorámico (dos texturas que se funden) ---------- */
const SKYGLSL=`
uniform sampler2D tA,tB;uniform float mAB,yA,yB;uniform vec3 topA,botA,topB,botB,sunDir,sunCol;
vec3 skyS(sampler2D t,vec3 d,float yaw,vec3 top,vec3 bot){float lon=atan(d.x,d.z)+yaw;lon=mod(lon+3.14159265,6.2831853)-3.14159265;float tt=lon/3.14159265;
 float u=tt>.5?1.5-tt:(tt<-.5?-.5-tt:tt+.5);float lat=asin(clamp(d.y,-1.,1.));float v=.5+lat/1.765;
 vec3 c=texture2D(t,vec2(u,clamp(v,.004,.996))).rgb;c=pow(max(c,vec3(1e-4)),vec3(2.2));float o=v>1.?v-1.:(v<0.?-v:0.);return mix(c,v>.5?top:bot,smoothstep(0.,.2,o));}
vec3 skyC(vec3 d){vec3 a=skyS(tA,d,yA,topA,botA);vec3 c=a;if(mAB>.002){vec3 b=skyS(tB,d,yB,topB,botB);c=mix(a,b,mAB);}
 float sd=max(dot(d,sunDir),1e-4);c+=sunCol*(pow(sd,1400.)*10.+pow(sd,80.)*.18);return c;}`;
const SKYU=()=>({tA:{value:null},tB:{value:null},mAB:{value:0},yA:{value:0},yB:{value:0},topA:{value:new T.Vector3()},botA:{value:new T.Vector3()},topB:{value:new T.Vector3()},botB:{value:new T.Vector3()},
 sunDir:{value:new T.Vector3(0,.1,1)},sunCol:{value:new T.Vector3(1,.8,.6)}});
/* datos de cada panorama: giro para alinear el sol y colores de los bordes (lineales) */
const SKIES={sunset:{yaw:0,top:[68,74,122],bot:[87,72,100]},clouds:{yaw:.503,top:[20,22,41],bot:[123,94,98]},orbit:{yaw:.753,top:[0,1,1],bot:[27,47,67]},nebula:{yaw:1.3,top:[9,9,10],bot:[9,9,11]}};
const lin=c=>new T.Vector3(...c.map(v=>Math.pow(v/255,2.2)));
function skyTex(n,cb){F.tc=F.tc||{};if(F.tc[n]){if(F.tc[n].ok&&cb)cb();else if(cb){const t=F.tc[n];(t._cbs=t._cbs||[]).push(cb);}return F.tc[n];}
 const t=new T.TextureLoader().load(V170R('sky-'+n+'.jpg'),()=>{t.ok=1;cb&&cb();if(t._cbs){for(const fn of t._cbs)fn();t._cbs=null;}},undefined,()=>{t.ok=1;cb&&cb();if(t._cbs){for(const fn of t._cbs)fn();t._cbs=null;}});t.minFilter=T.LinearFilter;t.generateMipmaps=false;F.tc[n]=t;return t;}
function preload(names,cb){if(!names.length){cb();return;}let n=names.length,done=false;const fin=()=>{if(!done){done=true;cb();}};for(const k of names)skyTex(k,()=>{if(--n===0)fin();});}
function setLoad(pct,txt){if(!F.root)return;if(F.hud.ldp)F.hud.ldp.style.width=clamp(Math.round(pct),0,100)+'%';if(txt&&F.hud.ldt)F.hud.ldt.textContent=txt;}
function nextFrame(){return new Promise(r=>setTimeout(r,16));}
const PRELOAD_FILES=['tex-canyon.webp','tex-canyon-slate.jpg','tex-metal-arch.jpg','tex-asteroid.webp','tex-coro-hull.jpg','tex-hull.webp','tex-orion-hull.jpg','tex-island.jpg','tex-cloud-floor.jpg','tex-clouds.webp','tex-explosion.webp','vfx-shockwave.jpg','vfx-beam.jpg'];
function preloadAssets(skies,files,onProg,cb){F.txCache=F.txCache||{};const total=skies.length+files.length;let loaded=0,done=false;
 const finish=()=>{if(done)return;done=true;clearTimeout(to);onProg(total,total);cb();};
 const tick=()=>{loaded++;onProg(loaded,total);if(loaded>=total)finish();};
 const to=setTimeout(finish,7000);
 if(!total){finish();return;}
 for(const k of skies)skyTex(k,tick);
 const TL=new T.TextureLoader();
 for(const f of files){const ex=F.txCache[f];if(ex&&ex.ok){tick();continue;}
  const t=TL.load(V170R(f),()=>{t.ok=1;tick();},undefined,()=>{t.err=1;tick();});F.txCache[f]=t;}}
/* aplica el par de cielos a todos los materiales que lo usan */
function setSky(a,b,m){for(const u of W.skyU){u.tA.value=skyTex(a);u.yA.value=SKIES[a].yaw;u.topA.value.copy(lin(SKIES[a].top));u.botA.value.copy(lin(SKIES[a].bot));
 u.tB.value=skyTex(b);u.yB.value=SKIES[b].yaw;u.topB.value.copy(lin(SKIES[b].top));u.botB.value.copy(lin(SKIES[b].bot));u.mAB.value=m;}}
function skyMat(){const u=SKYU();W.skyU.push(u);return new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKYGLSL+'varying vec3 vD;void main(){gl_FragColor=vec4(skyC(normalize(vD)),1.);}'});}
/* ---------- mar con reflejo del cielo y brillo del sol ---------- */
function pn(x,y,P){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy),m=v=>((v%P)+P)%P;
 return lerp(lerp(hash(m(ix),m(iy)),hash(m(ix+1),m(iy)),ux),lerp(hash(m(ix),m(iy+1)),hash(m(ix+1),m(iy+1)),ux),uy);}
function normalTex(){const N=256,d=new Uint8Array(N*N*4),H=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0,a=.5,P=8;for(let o=0;o<5;o++){h+=a*pn(x/N*P,y/N*P*.6+o*3.7,P);a*=.5;P*=2;}H[y*N+x]=h;}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const hx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N],hy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x];
  let nx=-hx*9,ny=-hy*9,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const i=(y*N+x)*4;d[i]=(nx*.5+.5)*255;d[i+1]=(ny*.5+.5)*255;d[i+2]=(nz*.5+.5)*255;d[i+3]=255;}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function seaGeo(){
 const N=isMob()?38:76,g=new T.PlaneGeometry(2,2,N,N),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i);
  const wx=Math.sign(u)*Math.pow(Math.abs(u),2.35)*4500;
  const wy=Math.sign(v)*Math.pow(Math.abs(v),2.35)*4500;
  p.setXY(i,wx,wy);
 }
 g.computeVertexNormals();return g;}
function waterMat(){const u=SKYU();W.skyU.push(u);Object.assign(u,{nrm:{value:W.nrm},time:{value:0},nStr:{value:.58},camP:{value:new T.Vector3()},deep:{value:new T.Vector3(.018,.065,.13)},shal:{value:new T.Vector3(.045,.19,.25)},fogD:{value:.00115},glit:{value:1},mob:{value:isMob()?1:0},v171Water:V171.water,v171Fall:{value:new T.Vector2()}});
 return new T.ShaderMaterial({uniforms:u,fog:false,
  vertexShader:`uniform float time,v171Water;varying vec3 vW;varying float vCrest;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 float dist=length(w.xz-cameraPosition.xz);
 float fade=(1.-smoothstep(240.,1350.,dist))*(1.-v171Water*.82);
 float w1=sin(w.x*.032+w.z*.021+time*1.35)*1.15;
 float w2=sin(w.x*-.026+w.z*.048+time*1.75)*.78;
 float w3=sin(w.x*.085+w.z*-.062+time*2.6)*.28;
 float h=(w1+w2+w3)*fade;
 w.y+=h;vW=w.xyz;vCrest=clamp((w1+w2+w3)/2.1,-.5,1.2)*fade;
 gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:SKYGLSL+`uniform sampler2D nrm;uniform float time,nStr,fogD,glit,mob;uniform vec3 camP,deep,shal;uniform float v171Water;uniform vec2 v171Fall;varying vec3 vW;varying float vCrest;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 vec2 uv=vW.xz*.0095;
 vec3 a=texture2D(nrm,uv+vec2(time*.012,time*.018)).xyz*2.-1.;
 vec3 b=texture2D(nrm,uv*2.75+vec2(-time*.024,time*.015)).xyz*2.-1.;
 vec3 v=vW-camP;float dist=length(v);v/=dist;
 float detail=clamp(1.-dist/1600.,.14,1.);
 float micro=clamp(1.-dist/480.,0.,1.)*(1.-mob);
 vec3 c=micro>.02?(texture2D(nrm,uv*6.4+vec2(time*.032,-time*.029)).xyz*2.-1.):vec3(0.);
 float k=nStr*detail;
 vec3 n=normalize(vec3((a.x+b.x*.62+c.x*.32*micro)*k,1.,(a.y+b.y*.62+c.y*.32*micro)*k));
 vec3 r=reflect(v,n);r.y=max(abs(r.y),.014);
 float ndv=max(dot(-v,n),0.);
 float fres=.04+.96*pow(max(1.-ndv,1e-4),4.2);
 vec3 sk=skyC(r);
 float swell=clamp(.5+vCrest*.55+n.x*.85+n.z*.55,0.,1.);
 vec3 baseCol=mix(deep,shal,swell);
 float sss=pow(max(clamp(dot(v,normalize(sunDir+vec3(0.,.22,0.)+n*.55)),0.,1.),1e-4),3.5)*clamp(.45+vCrest*.75,0.,1.);
 baseCol+=vec3(.04,.34,.36)*sss*(1.-v171Water*.75)*detail;
 vec3 col=mix(baseCol,sk,fres*.88);
 float sdot=max(dot(r,sunDir),1e-4);
 col+=sunCol*(pow(sdot,24.)*.24+pow(sdot,180.)*1.9+pow(sdot,1100.)*11.)*glit;
 if(mob<.5&&dist<650.&&v171Water<.99){
  float fMask=smoothstep(.44,.92,vCrest*.72+(a.x+b.y)*.28)*(1.-v171Water*.85);
  float fPat=smoothstep(.35,.8,wn(vW.xz*.16+vec2(time*.25,-time*.18))*.65+wn(vW.xz*.42+vec2(-time*.3,time*.2))*.35);
  float foam=fMask*fPat*clamp(1.-dist/650.,0.,1.);
  col=mix(col,mix(vec3(.78,.86,.94),sunCol*1.05,.25),foam*.62);
 }
 if(v171Water>.001){
  float banks=smoothstep(.16,.88,abs(n.x+v.x*.61+v.z*.24));
  vec3 water=vec3(.018,.085,.095);
  vec3 rock=mix(vec3(.024,.045,.055),vec3(.128,.072,.054),.32+.46*banks);
  vec3 slot=mix(water,rock,.24+.3*fres)+sk*(.14+.1*fres)*(1.-banks);
  float nearFalls=exp(-length((vW.xz-v171Fall)*vec2(.052,.031)));
  float thread=smoothstep(.54,.92,b.x*.5+a.y*.42+.46);
  vec3 stir=vec3(.28,.56,.54)*nearFalls*(.38+.42*thread);
  col=mix(col,slot+stir,v171Water*.76);
 }
 vec3 hz=skyC(normalize(vec3(v.x,.018,v.z)));
 float fogAmt=1.-exp(-pow(max(dist*fogD,1e-4),1.12));
 col=mix(col,hz,clamp(fogAmt,0.,1.));
 gl_FragColor=vec4(col,1.);}`});}
/* ---------- capa de nubes vista desde arriba ---------- */
function cloudFloorTex(){return canvasTex(256,256,(g,w,h)=>{const id=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let v=0,a=.5,f=4;for(let o=0;o<5;o++){const u=x/w*f,vv=y/h*f;/* tileable: muestreo en un toro */const n=(vnoise(u%f,vv%f)+vnoise((u+f*.5)%f,(vv+f*.5)%f))*.5;v+=a*n;a*=.5;f*=2;}
 v=clamp((v-.38)*2.2,0,1);const i=(y*w+x)*4;id.data[i]=id.data[i+1]=id.data[i+2]=v*255;id.data[i+3]=255;}g.putImageData(id,0,0);},true);}
function cloudFloorMat(){const u=SKYU();W.skyU.push(u);Object.assign(u,{tx:{value:W.cfPainted||W.cfTex},hasTex:{value:W.cfPainted&&W.cfPainted.ok?1:0},time:{value:0},camP:{value:new T.Vector3()},lit:{value:new T.Vector3(1.6,1.25,1.05)},shd:{value:new T.Vector3(.38,.3,.42)},fogD:{value:.0014},alpha:{value:1}});
 return new T.ShaderMaterial({uniforms:u,fog:false,transparent:true,depthWrite:false,
  vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:SKYGLSL+`uniform sampler2D tx;uniform float time,fogD,alpha,hasTex;uniform vec3 camP,lit,shd;varying vec3 vW;
void main(){vec2 uv1=vW.xz*.0017+vec2(time*.0018,0.),uv2=vW.xz*.0042+vec2(0.,time*.003);vec3 col;
 if(hasTex>.5){vec3 ca=pow(max(texture2D(tx,uv1).rgb,vec3(1e-4)),vec3(2.2)),cb=pow(max(texture2D(tx,uv2).rgb,vec3(1e-4)),vec3(2.2));vec3 painted=mix(ca,cb,.3);float l=dot(painted,vec3(.299,.587,.114));col=mix(mix(shd,lit,smoothstep(.12,.88,l)),painted*mix(shd,lit,.68)*1.35,.55);}
 else{float a=texture2D(tx,vW.xz*.0021+vec2(time*.002,0.)).r,b=texture2D(tx,vW.xz*.0057+vec2(0.,time*.004)).r;float c=clamp(a*.7+b*.5,0.,1.);col=mix(shd,lit,smoothstep(.15,.9,c));}
 vec3 v=vW-camP;float dist=length(v);v/=dist;vec3 hz=skyC(normalize(vec3(v.x,.01,v.z)));
 col=mix(col,hz,1.-exp(-dist*fogD));gl_FragColor=vec4(col,alpha);}`});}
/* ---------- nubes sueltas (billboards instanciados) ---------- */
function puffTex(){return canvasTex(128,128,(g,w,h)=>{const id=g.createImageData(w,h);const ox=Math.random()*50;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(x-64)/64,dy=(y-64)/64,d=Math.sqrt(dx*dx+dy*dy*1.25);const n=fbm(x/22+ox,y/22,5);
  const a=clamp((n*1.35-d*1.05)*2.6,0,1);const lit=clamp(.55+(64-y)/64*.5+(n-.5)*.6,0,1);const i=(y*w+x)*4;id.data[i]=lit*255;id.data[i+1]=lit*255;id.data[i+2]=lit*255;id.data[i+3]=a*255;}
 g.putImageData(id,0,0);});}
function puffSystem(list,far,noAtlas){const n=list.length,g=new T.InstancedBufferGeometry();const base=new T.PlaneGeometry(1,1);g.index=base.index;g.attributes.position=base.attributes.position;g.attributes.uv=base.attributes.uv;
 const ip=new Float32Array(n*4),it=new Float32Array(n*4);list.forEach((q,i)=>{ip.set([q[0],q[1],q[2],q[3]],i*4);it.set([q[4],q[5],q[6],q[7]||0],i*4);});
 g.setAttribute('ip',new T.InstancedBufferAttribute(ip,4));g.setAttribute('it',new T.InstancedBufferAttribute(it,4));g.instanceCount=n;
 const u={pt:{value:0},tx:{value:W.puff},cR:{value:new T.Vector3()},cU:{value:new T.Vector3()},camP:{value:new T.Vector3()},far:{value:far||900},lit:{value:new T.Vector3(1.5,1.2,1)},shd:{value:new T.Vector3(.42,.34,.46)},fogC:{value:new T.Vector3(.6,.45,.45)},fogD:{value:.0015}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,fog:false,
  vertexShader:`attribute vec4 ip;attribute vec4 it;uniform vec3 cR,cU,camP;uniform float far,pt;varying vec2 vUv;varying float vA,vD,vB;
void main(){float c=cos(it.y),s=sin(it.y);vec2 q=vec2(position.x*c-position.y*s,position.x*s+position.y*c);vec3 p=ip.xyz+(cR*q.x+cU*q.y)*ip.w;vec2 quv=clamp(uv,.02,.98);vUv=pt>.5?quv*.5+vec2(mod(it.w,2.),floor(it.w/2.))*.5:uv;
 float d=length(p-camP);vD=d;vA=it.z*smoothstep(6.,ip.w*.55+10.,d)*(1.-smoothstep(far*.75,far,d));vB=it.x;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform sampler2D tx;uniform vec3 lit,shd,fogC;uniform float fogD,pt;varying vec2 vUv;varying float vA,vD,vB;
void main(){vec4 t=texture2D(tx,vUv);float a=t.a*vA;if(a<.025)discard;vec3 ac=pow(max(t.rgb,vec3(.04)),vec3(2.2))*mix(vec3(1.),lit*.78,.45)*vB*1.2;ac=max(ac,shd*.55*vB);vec3 c=pt>.5?ac:mix(shd,lit,t.r)*vB;c=mix(c,fogC,1.-exp(-vD*fogD));gl_FragColor=vec4(clamp(c,0.,8.),a);}`}));
 m.frustumCulled=false;m.renderOrder=3;m.userData.noAtlas=!!noAtlas;if(!noAtlas)W.puffU.push(u);else W.puffMistU=(W.puffMistU||[]).concat(u);return m;}
/* ---------- brillos (puntos aditivos en HDR) ---------- */
function glowTex(){const t=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);for(const [o,a] of [[0,1],[.12,.85],[.35,.28],[.7,.06],[1,0]])r.addColorStop(o,'rgba(255,255,255,'+a+')');g.fillStyle=r;g.fillRect(0,0,w,h);});return t;}
function XPool(n){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const mat=new T.ShaderMaterial({uniforms:{map:{value:W.xpT},sc:{value:300}},transparent:true,depthWrite:false,
  vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(280.,gs*sc/d);vC=gc;}',
  fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){vec2 q=gl_PointCoord;float c0=cos(vC.y),s0=sin(vC.y);q=vec2(c0*(q.x-.5)-s0*(q.y-.5),s0*(q.x-.5)+c0*(q.y-.5))+.5;if(q.x<.02||q.x>.98||q.y<.02||q.y>.98)discard;vec4 t=texture2D(map,vec2((clamp(q.x,.03,.97)+vC.x)/4.,1.-clamp(q.y,.03,.97)));float smk=step(2.5,vC.x);float a=t.a*vC.a*mix(1.,.62,smk)*smoothstep(.04,.22,t.a);if(a<.025)discard;vec3 rgb=pow(max(t.rgb,vec3(.02)),vec3(2.0));rgb=mix(rgb,rgb*vec3(1.15,.95,.85)+vec3(.18,.13,.15),smk);gl_FragColor=vec4(clamp(rgb*vC.z,0.,8.),a);}'});
 const m=new T.Points(g,mat);m.frustumCulled=false;m.renderOrder=7;F.sc.add(m);W.pools.push(mat);
 return{i:0,add(x,y,z,fr,rot,br,a,sz){if(this.i>=n)return;const k=this.i++;p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;c[k*4]=fr;c[k*4+1]=rot;c[k*4+2]=br;c[k*4+3]=a;s[k]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
function Pool(n,add,tex){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));
 for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const mat=new T.ShaderMaterial({uniforms:{map:{value:tex},sc:{value:300}},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,
  vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(256.,gs*sc/d);vC=gc;}',
  fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){float a=texture2D(map,gl_PointCoord).a*vC.a;if(a<.003)discard;gl_FragColor=vec4(vC.rgb,a);}'});
 const m=new T.Points(g,mat);m.frustumCulled=false;m.renderOrder=add?8:7;F.sc.add(m);W.pools.push(mat);
 return{n,i:0,m,add(x,y,z,col,a,sz){if(this.i>=n)return;const i=this.i++;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;c[i*4]=col[0];c[i*4+1]=col[1];c[i*4+2]=col[2];c[i*4+3]=a;s[i]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
/* ---------- posprocesado: resplandor + tono de cine ---------- */
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){const R=F.ren;const gl=R.getContext();F.hdr=!isMob()&&R.capabilities.isWebGL2&&(R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float'));
 const P={};F.P=P;P.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);P.sc=new T.Scene();P.q=new T.Mesh(new T.PlaneGeometry(2,2));P.sc.add(P.q);
 P.bright=new T.ShaderMaterial({uniforms:{t:{value:null},th:{value:F.hdr?1.85:.96},px:{value:new T.Vector2()}},vertexShader:FSV,
  fragmentShader:'uniform sampler2D t;uniform float th;uniform vec2 px;varying vec2 vUv;vec3 san(vec3 x){return (x.r>=0.&&x.g>=0.&&x.b>=0.&&x.r<1e3&&x.g<1e3&&x.b<1e3)?x:vec3(0.);}void main(){vec3 c=(san(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb)+san(texture2D(t,vUv+px*vec2(1.,-1.)).rgb)+san(texture2D(t,vUv+px*vec2(-1.,1.)).rgb)+san(texture2D(t,vUv+px).rgb))*.25;float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(min(c,vec3(12.))*smoothstep(th,th+.6,l),1.);}'});
 P.blur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:FSV,
  fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;vec3 san(vec3 x){return (x.r>=0.&&x.g>=0.&&x.b>=0.&&x.r<1e3&&x.g<1e3&&x.b<1e3)?x:vec3(0.);}void main(){vec3 c=san(texture2D(t,vUv).rgb)*.227;c+=(san(texture2D(t,vUv+d*1.385).rgb)+san(texture2D(t,vUv-d*1.385).rgb))*.316;c+=(san(texture2D(t,vUv+d*3.231).rgb)+san(texture2D(t,vUv-d*3.231).rgb))*.07;gl_FragColor=vec4(clamp(c,0.,12.),1.);}'});
 P.comp=new T.ShaderMaterial({uniforms:{t:{value:null},b1:{value:null},b2:{value:null},bk:{value:.3},ex:{value:1.05},flash:{value:new T.Vector4(0,0,0,0)},white:{value:0},ab:{value:0}},vertexShader:FSV,
  fragmentShader:`uniform sampler2D t,b1,b2;uniform float bk,ex,white,ab;uniform vec4 flash;varying vec2 vUv;
vec3 san(vec3 x){return (x.r>=0.&&x.g>=0.&&x.b>=0.&&x.r<1e3&&x.g<1e3&&x.b<1e3)?x:vec3(0.);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 o=(vUv-.5);vec3 c;if(ab>0.){c.r=texture2D(t,vUv+o*ab).r;c.g=texture2D(t,vUv).g;c.b=texture2D(t,vUv-o*ab).b;}else c=texture2D(t,vUv).rgb;
 c=san(c)+(san(texture2D(b1,vUv).rgb)*.6+san(texture2D(b2,vUv).rgb)*.9)*bk;c=aces(max(c,vec3(0.))*ex);c=pow(max(c,vec3(1e-5)),vec3(1./2.2));
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.08);c*=1.-dot(o,o)*.55;c=mix(c,vec3(1.,.98,.96),white);c=mix(c,flash.rgb,flash.a);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
 P.rt=[];}
function postSize(w,h){const P=F.P;if(P.main&&P.main.width===w&&P.main.height===h&&P.hdr===F.hdr)return;
 for(const r of P.rt)r.dispose();const type=F.hdr?T.HalfFloatType:T.UnsignedByteType;P.hdr=F.hdr;
 P.main=new T.WebGLRenderTarget(w,h,{type,depthBuffer:true});P.main.texture.minFilter=P.main.texture.magFilter=T.LinearFilter;
 const qw=Math.max(16,w>>2),qh=Math.max(16,h>>2);
 P.a=new T.WebGLRenderTarget(qw,qh,{type});P.b=new T.WebGLRenderTarget(qw,qh,{type});
 P.a.texture.minFilter=P.a.texture.magFilter=T.LinearFilter;P.b.texture.minFilter=P.b.texture.magFilter=T.LinearFilter;
 if(isMob()){P.c=P.d=null;P.rt=[P.main,P.a,P.b];}
 else{const ew=Math.max(8,w>>3),eh=Math.max(8,h>>3);
  P.c=new T.WebGLRenderTarget(ew,eh,{type});P.d=new T.WebGLRenderTarget(ew,eh,{type});
  P.c.texture.minFilter=P.c.texture.magFilter=T.LinearFilter;P.d.texture.minFilter=P.d.texture.magFilter=T.LinearFilter;
  P.rt=[P.main,P.a,P.b,P.c,P.d];}}
function pass(mat,dst){const P=F.P;P.q.material=mat;F.ren.setRenderTarget(dst);F.ren.render(P.sc,P.cam);}
function postRender(){const P=F.P,R=F.ren;R.setRenderTarget(P.main);R.render(F.sc,F.cam);
 P.bright.uniforms.t.value=P.main.texture;P.bright.uniforms.px.value.set(1/P.main.width,1/P.main.height);pass(P.bright,P.a);
 P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.a.width,0);pass(P.blur,P.b);P.blur.uniforms.t.value=P.b.texture;P.blur.uniforms.d.value.set(0,1/P.a.height);pass(P.blur,P.a);
 const c=P.comp.uniforms;c.t.value=P.main.texture;c.b1.value=P.a.texture;
 if(P.c&&P.d){P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.c.width,0);pass(P.blur,P.c);P.blur.uniforms.t.value=P.c.texture;P.blur.uniforms.d.value.set(0,1/P.c.height);pass(P.blur,P.d);c.b2.value=P.d.texture;}
 else{c.b2.value=P.a.texture;}
 pass(P.comp,null);}

/* ---------- mundo ---------- */
const CLOUD_BOT=150,CLOUD_TOP=372;
function rockTex(){const N=256;return canvasTex(N,N,(g,w,h)=>{const id=g.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let n=0,a=.5,P=4;for(let o=0;o<5;o++){n+=a*pn(x/N*P,y/N*P,P);a*=.5;P*=2;}
  const band=Math.floor((y/N*12+pn(x/N*4,y/N*4,4)*1.6))%3;const st=band===0?.82:band===1?1:.9;
  let rd=0,b=.5,Q=8;for(let o=0;o<3;o++){rd+=b*(1-Math.abs(pn(x/N*Q+11,y/N*Q*.5,Q)*2-1));b*=.5;Q*=2;}const crack=rd>.78?(rd-.78)*3.2:0;
  const streak=pn(x/N*32,y/N*2,32)*.18;
  const v=clamp((.35+n*.75)*st-crack*.55-streak+.08,0,1.2);const i=(y*w+x)*4;id.data[i]=clamp(v*200,0,255);id.data[i+1]=clamp(v*222,0,255);id.data[i+2]=clamp(v*228,0,255);id.data[i+3]=255;}
 g.putImageData(id,0,0);},true,true);}
function canyonW(s){return 30+5*Math.sin(s*.0061)+3*Math.sin(s*.017+1.3);}
function canyonH(s,x){/* altura del terreno a una distancia lateral x del centro del río */
 const w=canyonW(s),d=Math.abs(x),side=x<0?-1:1;const k=smooth(clamp((s-(CANYON0-240))/280,0,1))*(1-smooth(clamp((s-(CANYON1+80))/260,0,1)));
 if(d<w)return -10;const n=fbm(s*.018+side*40,d*.05,4),n2=fbm(s*.006-side*9,d*.012,3);
 const wall=Math.min(1,(d-w)/(10+n*8));const top=62+n2*85;let h=-10+(top+10)*Math.pow(wall,.72);if(d>w+30)h=top+fbm(s*.01,d*.03,3)*22-(d-w-30)*.05;
 return lerp(-18,h+(n-.5)*6,k);}
function buildCanyon(){const mob=isMob(),NX=mob?30:46,W2=170,xs=[];for(let i=0;i<NX;i++){const t=i/(NX-1)*2-1;xs.push(Math.sign(t)*Math.pow(Math.abs(t),1.6)*W2);}
 const pos=[],col=[],uv=[],idx=[];const s0=CANYON0-260,s1=CANYON1+320,ds=mob?8:5;let rows=0;
 const rock=hexC('#e6dcd2'),wet=hexC('#7a8a92'),moss=hexC('#b8c890'),snow=hexC('#f4f6fa'),dark=hexC('#8a8c98');
 for(let s=s0;s<=s1;s+=ds){const q=fr(s),r=[-Math.cos(q.h),0,Math.sin(q.h)];
  for(let i=0;i<NX;i++){const x=xs[i],h=canyonH(s,x);pos.push(q.x+r[0]*x,h,q.z+r[2]*x);
   const hp=canyonH(s,x+2),slope=Math.abs(hp-h)/2;let c=slope>.9?rock:moss;if(h<8)c=[lerp(wet[0],c[0],clamp(h/8,0,1)),lerp(wet[1],c[1],clamp(h/8,0,1)),lerp(wet[2],c[2],clamp(h/8,0,1))];
   if(h>105&&slope<1.4)c=snow;const v=.85+hash(s,i)*.25;col.push(c[0]*v,c[1]*v,c[2]*v);
   const arcX=x*.022;const vCoord=slope>.75?h*.026:(x*.026+h*.012);uv.push(s*.022+arcX*.12,vCoord);}
  if(rows>0){const a=(rows-1)*NX,b=rows*NX;for(let i=0;i<NX-1;i++){idx.push(a+i,b+i,a+i+1,a+i+1,b+i,b+i+1);}}rows++;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshPhongMaterial({map:W.rock,vertexColors:true,side:T.DoubleSide,shininess:3,specular:0x1a1a22}));if(W.bumpTargets)W.bumpTargets.canyon.push(m.material);if(W.rockBump)bindBump(m.material,W.rockBump,.85);W.canyonNX=NX;F.sc.add(m);W.canyon=m;}
function ridged(x,z,oct){let s=0,a=.5,f=1,norm=0;for(let i=0;i<oct;i++){const n=1-Math.abs(vnoise(x*f,z*f)*2-1);s+=a*n*n;norm+=a;a*=.52;f*=2.08;}return s/norm;}
function island(R,H,x,z,seed){
 const RINGS=isMob()?10:28,SEGS=isMob()?24:84,pos=[],uv=[],col=[],idx=[];
 const sand=hexC('#d8be98'),wet=hexC('#53636e'),grass=hexC('#8da87e'),rk=hexC('#9e95a4'),dk=hexC('#5f5c6f'),snow=hexC('#e9e6ee');
 const ridgeAt=(ang,rf)=>{
  const ca=Math.cos(ang),sa=Math.sin(ang);
  const shape=.82+.32*fbm(ca*1.8+seed,sa*1.8+seed*.7,3);
  const rad=R*rf*shape;
  const px=ca*rad,pz=sa*rad;
  const mtn=ridged(ca*2.2*rf+seed*1.3,sa*2.2*rf-seed*.9,4);
  const detail=fbm(ca*4.5*rf-seed,sa*4.5*rf+seed*.5,3)-.5;
  const dome=Math.pow(Math.max(0,1-rf*rf),1.38);
  let y=-18+(H+18)*dome*(.58+.68*mtn)+detail*H*.14*dome;
  if(rf>.88)y=lerp(y,-22,(rf-.88)/.12);
  return[px,y,pz];
 };
 pos.push(x,ridgeAt(0,0)[1],z);uv.push(0,0);col.push(...(H>68?snow:rk));
 for(let r=1;r<=RINGS;r++){
  const rf=r/RINGS;
  for(let j=0;j<SEGS;j++){
   const ang=j/SEGS*Math.PI*2;
   const [px,y,pz]=ridgeAt(ang,rf);
   pos.push(x+px,y,z+pz);
   uv.push(px*.022,pz*.022);
   const n=fbm(px*.06+seed,pz*.06-seed,2);
   let cc=y<-.5?wet:y<3.2?sand:y<H*.42?(n>.42?grass:rk):y<H*.78?rk:(H>68&&y>H*.84?snow:dk);
   const shade=.88+.2*n;
   col.push(cc[0]*shade,cc[1]*shade,cc[2]*shade);
  }
 }
 for(let j=0;j<SEGS;j++){const j2=(j+1)%SEGS;idx.push(0,1+j2,1+j);}
 for(let r=1;r<RINGS;r++){const a=1+(r-1)*SEGS,b=1+r*SEGS;for(let j=0;j<SEGS;j++){const j2=(j+1)%SEGS;idx.push(a+j,a+j2,b+j,a+j2,b+j2,b+j);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
function surfMat(){return new T.ShaderMaterial({uniforms:{time:{value:0},sunCol:{value:new T.Vector3(1.2,.95,.8)},fogC:{value:new T.Color('#c48e96')},fogD:{value:.0011}},transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,
 vertexShader:'varying vec2 vUv;varying float vDist;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vDist=length(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float time,fogD;uniform vec3 sunCol,fogC;varying vec2 vUv;varying float vDist;
void main(){
 float r=vUv.y;float a=vUv.x*6.28318;
 float wave1=smoothstep(.45,.92,sin(r*18.-time*2.6+sin(a*7.)*1.2));
 float wave2=smoothstep(.55,.95,sin(r*28.-time*3.4+cos(a*11.)*1.5));
 float fade=smoothstep(0.,.18,r)*(1.-smoothstep(.45,1.,r));
 float shore=smoothstep(.28,.02,r)*.78;
 float foam=clamp((wave1*.6+wave2*.35)*fade+shore,0.,1.);
 vec3 col=mix(vec3(.66,.86,.94),sunCol,.22);
 float f=1.-exp(-pow(max(vDist*fogD,1e-4),1.1));
 col=mix(col,fogC,clamp(f,0.,1.));
 gl_FragColor=vec4(col,foam*.72*(1.-smoothstep(900.,1600.,vDist)));}`});}
function surfRingGeo(R,seed){
 const SEGS=isMob()?24:40,pos=[],uv=[],idx=[];
 for(let j=0;j<=SEGS;j++){
  const u=j/SEGS,ang=u*Math.PI*2,ca=Math.cos(ang),sa=Math.sin(ang);
  const shape=.82+.32*fbm(ca*1.8+seed,sa*1.8+seed*.7,3);
  const rIn=R*.68*shape,rOut=R*1.08*shape;
  pos.push(ca*rIn,.22,sa*rIn,ca*rOut,.14,sa*rOut);
  uv.push(u,0,u,1);
  if(j<SEGS){const b=j*2;idx.push(b,b+2,b+1,b+1,b+2,b+3);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;}
function buildHorizonRange(){
 const SEGS=isMob()?56:96,RINGS=isMob()?3:4,pos=[],col=[],idx=[];
 const base=hexC('#4b425c'),mid=hexC('#7e6884'),top=hexC('#c8a6b0');
 const R0=1020,R1=1580;
 for(let r=0;r<=RINGS;r++){
  const rf=r/RINGS,rad=lerp(R0,R1,rf);
  for(let j=0;j<=SEGS;j++){
   const ang=j/SEGS*Math.PI*2,ca=Math.cos(ang),sa=Math.sin(ang);
   const ridge=ridged(ca*4.5+3.1,sa*4.5-1.7,4);
   const mask=smooth(Math.sin(ang*3.+.9)*.5+.55);
   const peak=(r===0||r===RINGS)?-32:lerp(24,210,ridge*ridge)*mask*(r===2?1:.55);
   pos.push(ca*rad,peak,sa*rad);
   const c=peak<15?base:peak<105?mid:top;
   col.push(c[0],c[1],c[2]);
  }
 }
 const stride=SEGS+1;
 for(let r=0;r<RINGS;r++)for(let j=0;j<SEGS;j++){const a=r*stride+j,b=a+stride;idx.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:true,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:true}));
 m.renderOrder=-1;return m;}
function nearPath(x,z,r,s0,s1){const P=W.path;for(let i=Math.max(0,s0|0);i<Math.min(P.length,s1|0);i+=6){if(Math.hypot(P[i].x-x,P[i].z-z)<r)return true;}return false;}
function buildWorld(){W={path:buildPath(),skyU:[],puffU:[],pools:[],loaded:0,rings:[],props:[]};const sc=F.sc;
 W.nrm=normalTex();W.cfTex=cloudFloorTex();W.puff=puffTex();W.glowT=glowTex();
 /* texturas pintadas estilo anime (Magnific); si no cargan, se usan las procedurales */
 const TL=new T.TextureLoader(),aniso=isMob()?1:4,lt=(f,rep,srgb,fb,onOk)=>{
  const cached=F.txCache&&F.txCache[f];
  const apply=(t)=>{if(srgb)t.encoding=T.sRGBEncoding;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.needsUpdate=true;return t;};
  if(cached&&cached.ok){const t=apply(cached);onOk&&onOk(t);return t;}
  if(cached&&cached.err){const t=apply(cached);if(fb){t.image=fb.image;t.needsUpdate=true;}return t;}
  const t=TL.load(V170R(f),()=>{t.ok=1;onOk&&onOk(t);},undefined,()=>{if(fb){t.image=fb.image;t.needsUpdate=true;}});
  if(F.txCache)F.txCache[f]=t;return apply(t);};
 const rk=rockTex();W.bumpTargets={canyon:[],island:[],ast:[],hull:[],orion:[],slate:[],arch:[]};
 W.rock=lt('tex-canyon.webp',1,1,rk,t=>{W.rockBump=makeBump(t.image);for(const m of W.bumpTargets.canyon)bindBump(m,W.rockBump,.85);});
 W.slateT=lt('tex-canyon-slate.jpg',1,1,rk,t=>{const cr=cropCanvasTex(t.image,0,0,.78,1,true,true);if(cr){W.slateT=cr;W.slateBump=makeBump(cr.image);for(const m of W.bumpTargets.slate){m.map=cr;bindBump(m,W.slateBump,.8);}}});
 W.archT=lt('tex-metal-arch.jpg',1,1,rk,t=>{W.archBump=makeBump(t.image);for(const m of W.bumpTargets.arch)bindBump(m,W.archBump,.45);});
 W.astT=lt('tex-asteroid.webp',1,1,rk,t=>{W.astBump=makeBump(t.image);for(const m of W.bumpTargets.ast)bindBump(m,W.astBump,.65);});
 W.hullT=lt('tex-coro-hull.jpg',1,1,null,t=>{W.hullBump=makeBump(t.image);for(const m of W.bumpTargets.hull){m.map=t;bindBump(m,W.hullBump,.26);}});
 W.hullFallback=lt('tex-hull.webp',1,1,null,t=>{if(!W.hullT.ok){W.hullT=t;W.hullBump=makeBump(t.image);for(const m of W.bumpTargets.hull){m.map=t;bindBump(m,W.hullBump,.2);}}});
 W.orionT=lt('tex-orion-hull.jpg',1,1,null,t=>{W.orionBump=makeBump(t.image);for(const m of W.bumpTargets.orion){m.map=t;bindBump(m,W.orionBump,.18);}});
 W.islandT=lt('tex-island.jpg',1,1,rk,t=>{W.islandBump=makeBump(t.image);for(const m of W.bumpTargets.island)bindBump(m,W.islandBump,.65);});
 W.cfPainted=lt('tex-cloud-floor.jpg',1,0,W.cfTex,t=>{if(W.cfU){W.cfU.tx.value=t;W.cfU.hasTex.value=1;}});
 W.cloudS=lt('tex-clouds.webp',0,0,W.puff);W.xpT=lt('tex-explosion.webp',0,0,W.glowT);
 for(const t of [W.cloudS,W.xpT]){t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.premultiplyAlpha=false;}
 W.swTex=lt('vfx-shockwave.jpg',0,0,W.glowT);W.swTex.generateMipmaps=false;W.swTex.minFilter=W.swTex.magFilter=T.LinearFilter;W.swTex.wrapS=W.swTex.wrapT=T.ClampToEdgeWrapping;
 W.beamTex=lt('vfx-beam.jpg',1,0,W.glowT);
 /* luces */
 W.hemi=new T.HemisphereLight(0xb8a8ff,0x40304a,.55);sc.add(W.hemi);W.sun=new T.DirectionalLight(0xffc89a,1.9);sc.add(W.sun);sc.add(W.sun.target);
 sc.fog=new T.Fog(0xb08aa0,180,1100);
 /* cielo */
 W.sky=new T.Mesh(new T.SphereGeometry(1800,40,24),skyMat());W.sky.renderOrder=-5;sc.add(W.sky);
 /* mar: malla de alta densidad concentrada cerca de la cámara con oleaje 3D */
 W.sea=new T.Mesh(seaGeo(),waterMat());W.sea.rotation.x=-Math.PI/2;W.sea.renderOrder=-2;W.sea.frustumCulled=false;sc.add(W.sea);W.seaU=W.sea.material.uniforms;
 /* islas costeras con falda sumergida, crestas esculpidas y espuma de orilla */
 const im=new T.MeshPhongMaterial({vertexColors:true,map:W.islandT,shininess:6,specular:0x222c34});W.bumpTargets.island.push(im);W.islandBase=im;W.islands=[];W.surfMat=surfMat();W.surfRings=[];
 const islN=isMob()?18:30;
 for(let k=0;k<islN;k++){const s=rnd(40,CANYON0-130),side=k%2?1:-1,d=rnd(72,440),R=rnd(28,82)*(d>220?1.85:1.05),H=rnd(26,95)*(d>220?1.65:1.0);const p=toWorld(s,side*d,0);
  if(nearPath(p[0],p[2],R*.9+42,s-520,s+520))continue;const sd=k*7.13+3.1;const m=new T.Mesh(island(R,H,0,0,sd),im);m.position.set(p[0],0,p[2]);W.islands.push(m);sc.add(m);
  const sr=new T.Mesh(surfRingGeo(R,sd),W.surfMat);sr.position.set(p[0],0,p[2]);sr.renderOrder=1;W.surfRings.push(sr);sc.add(sr);}
 /* cordillera lejana en el horizonte marino */
 W.horizonRange=buildHorizonRange();sc.add(W.horizonRange);
 /* cañón */
 buildCanyon();
 /* cascada: arco de roca esculpido y acero arriba y cortina de agua que hay que atravesar */
 {const q=frame(FALLS);const w=canyonW(FALLS)+10;const cg=new T.PlaneGeometry(w*2,120,1,1);
  const cm=new T.ShaderMaterial({uniforms:{time:{value:0},fallHalf:{value:w},breachX:{value:W172.x},breachHalf:{value:W172.half}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float time,fallHalf,breachX,breachHalf;varying vec2 vUv;float h(float x){return fract(sin(x*91.7)*437.5);}
void main(){float col=floor(vUv.x*90.);float sp=.6+h(col)*.8;float y=vUv.y+time*sp*.55+h(col*3.1);float st=smoothstep(.2,1.,fract(y*3.+h(col*7.)))*(.55+.45*h(col*1.7));
 float edge=smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x);float a=(.35+st*.6)*edge*smoothstep(0.,.12,vUv.y);float open=smoothstep(breachHalf-.15,breachHalf+.64,abs((.5-vUv.x)*fallHalf*2.-breachX+sin(vUv.y*16.+time*.62)*.24));gl_FragColor=vec4(vec3(1.25,1.35,1.45)*(.8+st*.5),a*.85*open);}`});
  const cur=new T.Mesh(cg,cm);cur.position.set(q.q.x,52,q.q.z);cur.rotation.y=q.q.h;cur.renderOrder=4;sc.add(cur);W.falls=cm;W.fallMesh=cur;W.seaU.v171Fall.value.set(q.q.x,q.q.z);
  const archG=new T.Group();archG.position.set(q.q.x,118,q.q.z);archG.rotation.y=q.q.h;
  const rockMat=new T.MeshPhongMaterial({map:W.slateT,color:0xb8c4cc,shininess:6,specular:0x2a3640});W.bumpTargets.slate.push(rockMat);
  const steelMat=new T.MeshPhongMaterial({map:W.archT,color:0xcad2dc,shininess:28,specular:0x55667a});W.bumpTargets.arch.push(steelMat);
  const lintel=new T.Mesh(boxProjectUVs(new T.BoxGeometry(w*2+48,22,16),.045),rockMat);archG.add(lintel);
  const beam=new T.Mesh(boxProjectUVs(new T.BoxGeometry(w*2+42,7,18),.08),steelMat);beam.position.y=-7.5;archG.add(beam);
  for(const sd of [-1,1]){const abut=new T.Mesh(boxProjectUVs(new T.BoxGeometry(16,44,20),.05),rockMat);abut.position.set(sd*(w+16),-16,0);archG.add(abut);
   const rib=new T.Mesh(boxProjectUVs(new T.BoxGeometry(4,28,19.2),.1),steelMat);rib.position.set(sd*(w+8),-10,0);archG.add(rib);}
  for(let i=-5;i<=5;i++){const tooth=new T.Mesh(boxProjectUVs(new T.ConeGeometry(4.5,11+hash(i,9)*8,6),.12),rockMat);tooth.rotation.x=Math.PI;tooth.position.set(i*w*.17,-14-hash(i,3)*3,(i%2)*2-1);archG.add(tooth);}
  const bMat=new T.MeshBasicMaterial({color:new T.Color(.4,2.4,2.8)});
  for(const bx of [-w*.55,W172.x-W172.half,W172.x+W172.half,w*.55]){const bl=new T.Mesh(new T.BoxGeometry(1.4,1.2,18.6),bMat);bl.position.set(bx,-10.5,0);archG.add(bl);}
  sc.add(archG);}
 /* nubes: capa del ascenso, techo de nubes y torres sueltas por encima */
 const L=[],L2=[],cStep1=isMob()?20:10,cStep2=isMob()?22:11;
 for(let s=4500;s<7100;s+=cStep1){for(let k=0;k<2;k++){const side=rnd(-1,1);const lat=side*rnd(10,240);const q=frame(s);const y=rnd(CLOUD_BOT,CLOUD_TOP+10);
   const x=q.q.x+q.r[0]*lat+rnd(-30,30),z=q.q.z+q.r[2]*lat+rnd(-30,30);if(Math.abs(y-q.q.y)<14&&Math.abs(lat)<26)continue;
   L.push([x,y,z,rnd(46,98),rnd(.75,1.05),rnd(-.25,.25),rnd(.6,.92),Math.floor(Math.random()*4)]);}}
 for(let s=5600;s<7200;s+=cStep2){for(const side of [-1,1]){if(Math.random()<.5)continue;const q=frame(s);const lat=side*rnd(30,260);
   L2.push([q.q.x+q.r[0]*lat,CLOUD_TOP+rnd(-4,26),q.q.z+q.r[2]*lat,rnd(64,142),rnd(.95,1.15),rnd(-.2,.2),rnd(.75,.95),Math.floor(Math.random()*4)]);}}
 W.puffs=puffSystem(L.concat(L2),1100,false);sc.add(W.puffs);
 /* niebla de la cascada */
 {const M=[];for(let i=0;i<36;i++){const lat=rnd(-canyonW(FALLS),canyonW(FALLS));if(Math.abs(lat-W172.x)<13.4)continue;const p=toWorld(FALLS+rnd(-10,16),lat,0);M.push([p[0],rnd(-2,9),p[2],rnd(13,25),1.15,rnd(0,6.28),rnd(.30,.48)]);}
  W.mist=puffSystem(M,500,true);sc.add(W.mist);}
 W.cfloor=new T.Mesh(new T.PlaneGeometry(9000,9000),cloudFloorMat());W.cfloor.rotation.x=-Math.PI/2;W.cfloor.position.y=CLOUD_TOP;W.cfloor.renderOrder=-1;sc.add(W.cfloor);W.cfU=W.cfloor.material.uniforms;
 /* anillos: sueltos y en cadenas que dibujan una curva (la cadena completa da escudo y sobrecarga) */
 const rg=new T.TorusGeometry(4.2,.32,10,40),rgB=new T.TorusGeometry(5.2,.42,10,48);
 W.ringMat=new T.MeshBasicMaterial({color:new T.Color(.6,2.2,2.6),transparent:true,opacity:.95,fog:false});
 W.ringGold=new T.MeshBasicMaterial({color:new T.Color(2.6,1.9,.5),transparent:true,opacity:1,fog:false});
 W.ringDim=new T.MeshBasicMaterial({color:new T.Color(.35,.38,.45),transparent:true,opacity:.35,fog:false});
 const disc=new T.MeshBasicMaterial({color:new T.Color(.3,.9,1.1),transparent:true,opacity:.06,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),discG=new T.CircleGeometry(4.9,32);
 const putRing=(r,big)=>{const m=new T.Mesh(big?rgB:rg,W.ringMat);const p=toWorld(r.s,r.ox,r.oy);m.position.set(p[0],p[1],p[2]);const q=frame(r.s);m.lookAt(p[0]+q.f[0],p[1]+q.f[1],p[2]+q.f[2]);
  if(big){const d=new T.Mesh(discG,disc);m.add(d);r.disc=d;}sc.add(m);r.m=m;r.R=big?5.2:4.2;W.rings.push(r);};
 const CH=[[560,5,38],[1480,6,36],[2900,4,34],[3560,4,34],[5000,5,40],[6280,6,38],[8100,6,40],[8520,7,36],[8860,6,38],[9820,5,40],[10500,5,40]];
 const busy=s=>CH.some(([a,n,st])=>s>a-60&&s<a+n*st+60);
 const RS=[300,520,760,1050,1300,1650,1900,2150,2700,3050,3400,3800,4250,4900,5200,5500,6000,6300,6650,6950,7350,7700,8050,8250,8450,8650,8850,9500,10100,10700,11150];
 for(const s of RS){if(busy(s))continue;putRing({s,ox:rnd(-9,9),oy:rnd(-4,5),got:false},false);}
 for(const [s0,n,st] of CH){const C={n,got:0,broken:false,rings:[]};const ph=rnd(0,6),amp=s0>2380&&s0<4700?5:9,ampy=s0>2380&&s0<4700?2.5:4.5;
  for(let i=0;i<n;i++){const k=i/(n-1);const r={s:s0+i*st,ox:Math.sin(ph+k*2.6)*amp,oy:1+Math.cos(ph*1.3+k*2.2)*ampy,got:false,ch:C,ci:i};putRing(r,true);C.rings.push(r);}}
 /* cinturón de asteroides: rocas de decorado instanciadas alrededor de la ruta */
 {const g=rockGeo(1),m=new T.MeshPhongMaterial({map:W.astT,color:0xd8d2e0,shininess:5,specular:0x242230});W.bumpTargets.ast.push(m);const N=isMob()?280:650;const im=new T.InstancedMesh(g,m,N);const M4=new T.Matrix4(),Q=new T.Quaternion(),E3=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3();let n=0;
  for(let i=0;i<N*3&&n<N;i++){const s=rnd(BELT0-250,BOSS0+900),q=frame(s);const lat=(Math.random()<.5?-1:1)*rnd(26,340),v=rnd(-170,170);if(Math.abs(lat)<30&&Math.abs(v)<24)continue;
   const far=Math.hypot(lat,v);const sc=rnd(2,7)*(1+far/90);V.set(q.q.x+q.r[0]*lat+q.u[0]*v,q.q.y+q.r[1]*lat+q.u[1]*v,q.q.z+q.r[2]*lat+q.u[2]*v);E3.set(rnd(0,6),rnd(0,6),rnd(0,6));Q.setFromEuler(E3);SC.set(sc,sc*rnd(.7,1),sc*rnd(.7,1.1));M4.compose(V,Q,SC);im.setMatrixAt(n++,M4);}
  im.count=n;im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;F.sc.add(im);W.belt=im;}
 /* brillos y humo */
 W.gD=Pool(isMob()?420:900,true,W.glowT);W.gS=Pool(isMob()?220:500,false,W.puff);
 if(W.cfPainted&&W.cfPainted.ok&&W.cfU){W.cfU.tx.value=W.cfPainted;W.cfU.hasTex.value=1;}
 setSky('sunset','clouds',0);
}

/* ---------- modelos: la ORION lisa y la flota del Coro ---------- */
function lathe(prof,seg,mat){const g=new T.LatheGeometry(prof.map(p=>new T.Vector2(p[0],p[1])),seg);g.rotateX(Math.PI/2);boxProjectUVs(g,.24);return new T.Mesh(g,mat);}
function wingShape(pts,depth,mat,bevel){let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1];}
 const wp=area<0?pts.slice().reverse():pts;const sh=new T.Shape();sh.moveTo(wp[0][0],wp[0][1]);for(let i=1;i<wp.length;i++)sh.lineTo(wp[i][0],wp[i][1]);sh.closePath();
 const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:!!bevel,bevelThickness:.055,bevelSize:.055,bevelSegments:1});g.translate(0,0,-depth/2);g.rotateX(Math.PI/2);boxProjectUVs(g,.24);return new T.Mesh(g,mat);}
/* une las piezas fijas de una nave por material: misma forma, una llamada de dibujo por material */
function mergeByMat(G,keep){const by=new Map();
 for(const o of G.children.slice()){if(!o.isMesh||keep.includes(o))continue;o.updateMatrix();
  const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(g);G.remove(o);}
 for(const [m,gs] of by){const out=new T.BufferGeometry();
  for(const [k,n] of [['position',3],['normal',3],['uv',2]]){const a=new Float32Array(gs.reduce((s,g)=>s+g.attributes.position.count,0)*n);let i=0;for(const g of gs){a.set(g.attributes[k].array,i);i+=g.attributes.position.count*n;}out.setAttribute(k,new T.BufferAttribute(a,n));}
  G.add(new T.Mesh(out,m));}}
/* colores a espacio lineal tras toonify: el rojo es rojo y el blanco no se quema (06B y 08) */
function tameShip(G,w=.5){for(const m of G.userData.toonMats||[]){if(m.map)m.color.multiplyScalar(w);else m.color.convertSRGBToLinear();}return G;}
function buildOrion(env){const G=new T.Group();
 const white=new T.MeshStandardMaterial({color:0xffffff,map:W.orionT,bumpMap:W.orionBump||null,bumpScale:.18,metalness:.28,roughness:.36,envMap:env,envMapIntensity:1.05});white.userData.bumpGroup='orion';
 const red=new T.MeshStandardMaterial({color:0xd0202c,metalness:.28,roughness:.35,envMap:env});
 const dark=new T.MeshStandardMaterial({color:0x242a38,metalness:.72,roughness:.38,envMap:env});
 const metal=new T.MeshStandardMaterial({color:0x6e7b90,metalness:.65,roughness:.32,envMap:env});
 const glass=new T.MeshStandardMaterial({color:0x2a64ff,metalness:.9,roughness:.08,envMap:env,envMapIntensity:1.6,emissive:0x0c2266});
 /* fuselaje: el morro mira a +z */
 const body=lathe([[0,-4.4],[.78,-4.3],[.98,-3],[1.06,-1],[1.0,.8],[.84,2.3],[.55,3.3]],20,white);G.add(body);
 const spine=new T.Mesh(boxProjectUVs(new T.BoxGeometry(.42,.32,4.4),.3),white);spine.position.set(0,.78,-1.2);G.add(spine);
 const nose=lathe([[.55,3.3],[.44,3.9],[.25,4.55],[.09,5.05],[0,5.25]],18,red);G.add(nose);
 const canFrame=new T.Mesh(new T.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI/2),metal);canFrame.scale.set(.66,.52,1.62);canFrame.position.set(0,.56,1.42);G.add(canFrame);
 const can=new T.Mesh(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),glass);can.scale.set(.58,.6,1.5);can.position.set(0,.63,1.46);can.userData.v171="canopy";G.add(can);
 /* alas en flecha con borde de ataque rojo sin z-fighting, misiles y luces */
 G.elevons=[];
 for(const sd of [-1,1]){const w=wingShape([[0,1.6],[5.6*sd,-2.6],[5.7*sd,-3.5],[0,-3.3]],.24,white,true);w.position.y=-.16;G.add(w);
  const le=wingShape([[.25*sd,1.72],[5.68*sd,-2.42],[5.72*sd,-2.84],[.25*sd,1.12]],.28,red,false);le.position.y=-.11;G.add(le);
  const el=new T.Mesh(boxProjectUVs(new T.BoxGeometry(2.4,.12,.55),.4),metal);el.position.set(2.9*sd,-.14,-3.38);G.add(el);G.elevons.push(el);
  const tip=new T.Mesh(boxProjectUVs(new T.BoxGeometry(.22,.82,1.75),.4),red);tip.position.set(5.68*sd,.22,-3.08);G.add(tip);
  const nav=new T.Mesh(new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial({color:sd<0?new T.Color(4,.4,.4):new T.Color(.3,4,.9)}));nav.position.set(5.78*sd,.22,-2.35);G.add(nav);
  const pod=new T.Mesh(new T.CylinderGeometry(.11,.11,1.7,8).rotateX(Math.PI/2),white);pod.position.set(3.8*sd,-.38,-2.65);G.add(pod);
  const podTip=new T.Mesh(new T.ConeGeometry(.11,.35,8).rotateX(Math.PI/2),red);podTip.position.set(3.8*sd,-.38,-1.65);G.add(podTip);
  /* deriva doble inclinada y aleta ventral */
  const fin=wingShape([[0,-1.5],[0,-4.2],[1.9,-4.6],[1.7,-3.7]],.16,white,true);fin.rotation.z=Math.PI/2-sd*.28;fin.position.set(.85*sd,.5,0);G.add(fin);
  const fint=new T.Mesh(new T.BoxGeometry(.19,.52,1.05),red);fint.position.set(sd*(.85+1.82*Math.sin(.28)),.5+1.82*Math.cos(.28)+.1,-4.2);fint.rotation.z=-sd*.28;G.add(fint);
  const vfin=new T.Mesh(new T.BoxGeometry(.1,.7,1.4),dark);vfin.position.set(1.2*sd,-.65,-3.3);vfin.rotation.z=sd*.45;G.add(vfin);
  /* toberas y tomas de aire */
  const eng=new T.Mesh(new T.CylinderGeometry(.5,.6,1.7,16),dark);eng.rotation.x=Math.PI/2;eng.position.set(.72*sd,-.12,-4.15);eng.userData.v171="housing";G.add(eng);
  const cowl=new T.Mesh(new T.TorusGeometry(.53,.07,8,18),metal);cowl.position.set(.72*sd,-.12,-4.95);G.add(cowl);
  const noz=new T.Mesh(new T.CircleGeometry(.42,16),new T.MeshBasicMaterial({color:new T.Color(1.6,3,5)}));noz.position.set(.72*sd,-.12,-5.02);noz.rotation.y=Math.PI;G.add(noz);
  const intake=new T.Mesh(boxProjectUVs(new T.BoxGeometry(.56,.58,1.9),.4),dark);intake.position.set(1.06*sd,-.05,.25);G.add(intake);
  const lip=new T.Mesh(new T.BoxGeometry(.6,.08,.18),red);lip.position.set(1.06*sd,.22,1.22);G.add(lip);
  /* detalle: extensión de ala, cañón, bisagra y juntas, banda roja, rejillas y pétalos de tobera */
  const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);G.add(o);return o;},box=(a,b,c)=>boxProjectUVs(new T.BoxGeometry(a,b,c),.4);
  const lx=wingShape([[.5*sd,3.3],[1.75*sd,.75],[.5*sd,.1]],.12,white,true);lx.position.y=.02;G.add(lx);
  add(box(.62,.16,2.3),white,1.08*sd,.32,.1);add(box(.44,.4,.06),dark,1.06*sd,-.04,1.21);
  add(box(.32,.26,1.9),dark,2.25*sd,-.4,-.75);add(new T.CylinderGeometry(.075,.075,2.2,8).rotateX(Math.PI/2),metal,2.25*sd,-.4,1.1);add(new T.CylinderGeometry(.11,.11,.35,8).rotateX(Math.PI/2),dark,2.25*sd,-.4,2.1);
  add(box(3.9,.03,.05),dark,3.1*sd,.03,-3.02);for(const x of [1.75,4.6])add(box(.05,.03,1.6),dark,x*sd,.03,-2.2);
  const band=wingShape([[3.0*sd,-.95],[3.6*sd,-1.4],[3.6*sd,-2.86],[3.0*sd,-2.86]],.03,red,false);band.position.y=.03;G.add(band);
  for(let i=0;i<4;i++)add(box(.36,.05,.14),dark,.46*sd,.97-i*.012,-.35-i*.34);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2,q=add(box(.2,.05,.62),metal,.72*sd+Math.cos(a)*.54,-.12+Math.sin(a)*.54,-4.98);q.rotation.z=a+Math.PI/2;}
  add(new T.CylinderGeometry(.025,.025,.9,5).rotateX(Math.PI/2),metal,5.68*sd,.6,-4.2);}
 for(const [z,k] of [[1.0,.95],[1.98,.94]]){const rib=new T.Mesh(new T.TorusGeometry(.61*k,.04,6,16,Math.PI),metal);rib.position.set(0,.62,z);G.add(rib);}
 const sting=new T.Mesh(boxProjectUVs(new T.BoxGeometry(.4,.34,1.5),.4),dark);sting.position.set(0,.2,-4.7);G.add(sting);
 /* llama de los motores (cono exterior azul + núcleo interior blanco-cian) */
 const fg=new T.ConeGeometry(.44,3.8,14,1,true);fg.rotateX(-Math.PI/2);fg.translate(0,0,-1.9);
 const ig=new T.ConeGeometry(.24,2.5,12,1,true);ig.rotateX(-Math.PI/2);ig.translate(0,0,-1.25);
 const fm=new T.MeshBasicMaterial({color:new T.Color(.45,1.35,3.2),transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const im=new T.MeshBasicMaterial({color:new T.Color(2.2,3.4,4.8),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 G.flames=[];for(const sd of [-1,1]){const f=new T.Mesh(fg,fm);f.position.set(.72*sd,-.12,-5);const core=new T.Mesh(ig,im);f.add(core);G.add(f);G.flames.push(f);}
 G.noz=[new T.Vector3(-.72,-.12,-5.2),new T.Vector3(.72,-.12,-5.2)];G.tips=[new T.Vector3(-5.76,-.08,-3.3),new T.Vector3(5.76,-.08,-3.3)];
 mergeByMat(G,[...G.flames,...G.elevons]);G.scale.setScalar(.82);return G;}
/* la misma ORION para otros motores (03B): malla con contorno, sin llamas y con anclajes de tobera, alas y cabina */
function hullModel(T3){return new Promise((ok,no)=>{const tx=new T3.TextureLoader().load(BASE+'tex-orion-hull.jpg',()=>{
 const t0=T,w0=W;try{T=T3;W={orionT:tx};tx.encoding=T.sRGBEncoding;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;
  const G=buildOrion(null);for(const f of G.flames)G.remove(f);for(const m of G.children)if(m.material.isMeshBasicMaterial&&m.material.color.b>4)m.material.color.setRGB(.35,1.1,1.7);
  for(const m of G.children.slice())if(m.material.isMeshStandardMaterial){if(m.material.map){m.name='VECTOR_CASCO';m.material.color.setScalar(.78);}else m.material.color.convertSRGBToLinear();m.add(new T.Mesh(smoothOutlineGeo(m.geometry),outMat(.05,'#0b0710').clone()));}
  for(const [n,x,y,z] of [['EXHAUST_L',-.72,-.12,-5.05],['EXHAUST_R',.72,-.12,-5.05],['EXHAUST_CENTER',0,.1,-3],['WINGTIP_L',-5.76,-.08,-3.3],['WINGTIP_R',5.76,-.08,-3.3],['SOCKET_CABINA',0,.9,1.4]]){const o=new T.Object3D();o.name=n;o.position.set(x,y,z);G.add(o);}
  ok(G);}catch(e){no(e);}finally{W=w0;T=t0||T3;}},undefined,no);});}
function buildFighter(env){const G=new T.Group();
 const hull=new T.MeshStandardMaterial({color:0x382848,metalness:.72,roughness:.32,envMap:env});
 const trim=new T.MeshStandardMaterial({color:0x6a4488,metalness:.58,roughness:.36,envMap:env});
 const dark=new T.MeshStandardMaterial({color:0x1b1426,metalness:.8,roughness:.35,envMap:env});
 const glow=new T.MeshBasicMaterial({color:new T.Color(3.6,.45,2.2)});
 const core=new T.Mesh(boxProjectUVs(new T.CylinderGeometry(.25,.92,3.8,6).rotateX(Math.PI/2),.3),hull);core.position.z=.7;core.scale.set(1.1,.58,1);G.add(core);
 const tail=new T.Mesh(boxProjectUVs(new T.CylinderGeometry(.92,.6,2.2,6).rotateX(Math.PI/2),.3),hull);tail.position.z=-2.3;tail.scale.set(1.1,.58,1);G.add(tail);
 const can=new T.Mesh(new T.SphereGeometry(.48,10,8,0,Math.PI*2,0,Math.PI/2),glow);can.scale.set(.78,.68,1.85);can.position.set(0,.34,1.25);G.add(can);
 for(const sd of [-1,1]){
  const w=wingShape([[0,-.6],[4.5*sd,1.5],[4.7*sd,.75],[.4*sd,-2.4]],.18,trim,true);G.add(w);
  const cnd=wingShape([[0,1.7],[1.65*sd,2.55],[1.7*sd,2.1],[0,1.15]],.11,hull,false);cnd.position.y=.05;G.add(cnd);
  const fin=wingShape([[0,-1.2],[0,-2.8],[1.2,-3.2],[.9,-2.2]],.12,hull,false);fin.rotation.z=Math.PI/2-sd*.45;fin.position.set(.75*sd,.22,0);G.add(fin);
  const strip=new T.Mesh(new T.BoxGeometry(.22,.12,2.1),glow);strip.position.set(2.4*sd,.14,.1);strip.rotation.y=-sd*.48;G.add(strip);
  const gun=new T.Mesh(new T.CylinderGeometry(.09,.12,2.1,6).rotateX(Math.PI/2),dark);gun.position.set(1.65*sd,-.22,1.2);G.add(gun);
  const eng=new T.Mesh(new T.CylinderGeometry(.3,.38,1.1,8).rotateX(Math.PI/2),dark);eng.position.set(.52*sd,-.02,-3.2);G.add(eng);
  const cone=new T.Mesh(new T.ConeGeometry(.26,1.6,8,1,true).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(3.2,.6,2.8),transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));cone.position.set(.52*sd,-.02,-4.4);G.add(cone);}
 G.scale.setScalar(.86);return G;}
function buildBoat(env){const G=new T.Group();
 const hull=new T.MeshStandardMaterial({color:0x4e465e,metalness:.55,roughness:.44,envMap:env});
 const deck=new T.MeshStandardMaterial({color:0x807494,metalness:.45,roughness:.48,envMap:env});
 const dark=new T.MeshStandardMaterial({color:0x221c2c,metalness:.7,roughness:.4,envMap:env});
 const glow=new T.MeshBasicMaterial({color:new T.Color(3.6,.5,1.8)});
 const h=new T.Mesh(boxProjectUVs(new T.BoxGeometry(4.4,1.6,11.5),.2),hull);h.position.y=.45;G.add(h);
 const deckPl=new T.Mesh(boxProjectUVs(new T.BoxGeometry(4.8,.35,11.8),.2),deck);deckPl.position.y=1.22;G.add(deckPl);
 const bow=new T.Mesh(boxProjectUVs(new T.ConeGeometry(2.5,4.8,4),.2),hull);bow.rotation.x=Math.PI/2;bow.rotation.y=Math.PI/4;bow.position.set(0,.55,8.0);bow.scale.set(1.05,.68,1);G.add(bow);
 const ram=new T.Mesh(new T.BoxGeometry(.4,1.1,2.6),dark);ram.position.set(0,.25,9.6);G.add(ram);
 const tw=new T.Mesh(boxProjectUVs(new T.BoxGeometry(2.6,1.8,3.6),.25),deck);tw.position.set(0,2.1,-1.8);G.add(tw);
 const brd=new T.Mesh(boxProjectUVs(new T.BoxGeometry(2.0,1.0,2.0),.3),hull);brd.position.set(0,3.4,-2.1);G.add(brd);
 const slitW=new T.Mesh(new T.BoxGeometry(1.7,.28,.16),glow);slitW.position.set(0,3.45,-1.06);G.add(slitW);
 const mast=new T.Mesh(new T.CylinderGeometry(.08,.12,2.2,6),dark);mast.position.set(0,4.8,-2.4);G.add(mast);
 const turBase=new T.Mesh(new T.CylinderGeometry(.85,1.05,.7,10),dark);turBase.position.set(0,1.7,2.4);G.add(turBase);
 for(const sd of [-1,1]){const gun=new T.Mesh(new T.CylinderGeometry(.15,.18,3.4,8),hull);gun.rotation.x=-.85;gun.position.set(sd*.32,2.85,1.4);G.add(gun);
  const ex=new T.Mesh(new T.CircleGeometry(.48,10),glow);ex.position.set(sd*1.2,.45,-5.82);ex.rotation.y=Math.PI;G.add(ex);}
 return G;}
function buildDrone(env){const G=new T.Group();
 const m=new T.MeshStandardMaterial({color:0x3e364c,metalness:.78,roughness:.3,envMap:env});
 const acc=new T.MeshStandardMaterial({color:0x68547c,metalness:.65,roughness:.36,envMap:env});
 const glow=new T.MeshBasicMaterial({color:new T.Color(4.2,.55,.5)});
 G.add(new T.Mesh(boxProjectUVs(new T.OctahedronGeometry(1.32,1),.35),m));
 const gyro=new T.Mesh(new T.TorusGeometry(2.05,.16,8,20),acc);G.add(gyro);G.gyro=gyro;
 for(let i=0;i<3;i++){const a=i/3*Math.PI*2;const sp=new T.Mesh(boxProjectUVs(new T.ConeGeometry(.38,2.1,6),.4),m);
  sp.position.set(Math.cos(a)*1.65,Math.sin(a)*1.65,-.3);sp.rotation.z=a-Math.PI/2;G.add(sp);
  const tip=new T.Mesh(new T.SphereGeometry(.18,6,6),glow);tip.position.set(Math.cos(a)*2.65,Math.sin(a)*2.65,-.3);G.add(tip);}
 const bezel=new T.Mesh(new T.TorusGeometry(.68,.12,8,16),acc);bezel.position.z=1.05;G.add(bezel);
 const eye=new T.Mesh(new T.SphereGeometry(.56,12,8),glow);eye.position.z=1.08;G.add(eye);
 const vent=new T.Mesh(new T.CylinderGeometry(.55,.38,.55,10).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(2.2,.6,1.4)}));vent.position.z=-1.35;G.add(vent);
 return G;}
function rockGeo(d){const g=new T.IcosahedronGeometry(1,d===undefined?2:d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.7+fbm(x*2+3,y*2+z*1.3,3)*.6;p.setXYZ(i,x*k,y*k*.85,z*k);}g.computeVertexNormals();boxProjectUVs(g,.55);return g;}
function buildFrigate(env){const G=new T.Group();
 const makeArmor=hex=>new T.MeshStandardMaterial({color:hex,metalness:.62,roughness:.36,envMap:env,envMapIntensity:1.3});
 const hullKeel=makeArmor(0x524868),hullDeck=makeArmor(0x7c6e98),hullFlank=makeArmor(0x463d5c),hullWing=makeArmor(0x685a82);
 const steel=new T.MeshStandardMaterial({color:0xb8c0cc,map:W.archT,bumpMap:W.archBump||null,bumpScale:.35,metalness:.65,roughness:.4,envMap:env});if(W.bumpTargets)W.bumpTargets.arch.push(steel);
 const glow=new T.MeshBasicMaterial({color:new T.Color(3.4,.5,2.5)}),win=new T.MeshBasicMaterial({color:new T.Color(2.8,2.1,1.25)}),redGlow=new T.MeshBasicMaterial({color:new T.Color(4,.35,.45)});
 const B=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(boxProjectUVs(new T.BoxGeometry(w,h,d),.09),m||hullKeel);o.position.set(x,y,z);G.add(o);return o;};
 B(12.4,6.2,52,0,0,0,hullKeel);B(8.4,3.2,32,0,4.2,4,hullDeck);B(4.6,5.4,7.2,0,8.2,-4,hullDeck);B(3.8,.7,.26,0,9.4,-.25,win);B(3.0,.5,.26,0,7.2,-.25,win);
 B(32,1.2,15,0,0,-6,hullWing);B(16.6,8.2,8.8,0,0,-27.5,hullKeel);
 const nose=new T.Mesh(boxProjectUVs(new T.ConeGeometry(7.6,20,4),.08),hullKeel);nose.rotation.x=Math.PI/2;nose.rotation.y=Math.PI/4;nose.position.z=34;nose.scale.set(1.02,.64,1);G.add(nose);
 const prow=new T.Mesh(boxProjectUVs(new T.BoxGeometry(1.4,3.4,14),.1),hullDeck);prow.position.set(0,-1.2,37);G.add(prow);
 for(const sd of [-1,1]){
  B(.35,.45,42,sd*6.35,1.5,2,glow);B(.45,.34,13,sd*14.6,.65,-6,glow);
  B(2.4,7.4,11,sd*15.6,2.8,-10,hullFlank);
  const bay=new T.Mesh(boxProjectUVs(new T.BoxGeometry(1.2,3.4,12),.12),steel);bay.position.set(sd*6.15,-.5,-8);G.add(bay);
  const mast=new T.Mesh(new T.CylinderGeometry(.12,.2,5.5,6),hullDeck);mast.position.set(sd*1.4,13.4,-4.5);G.add(mast);
  const bc=new T.Mesh(new T.SphereGeometry(.38,8,6),redGlow);bc.position.set(sd*1.4,16.2,-4.5);G.add(bc);}
 G.eng=[];G.engCones=[];
 const ecGeo=new T.ConeGeometry(2.1,14,14,1,true);ecGeo.rotateX(-Math.PI/2);ecGeo.translate(0,0,-7);
 const ecMat=new T.MeshBasicMaterial({color:new T.Color(2.4,.55,3.2),transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 for(const x of [-5.2,0,5.2]){const e=new T.Mesh(boxProjectUVs(new T.CylinderGeometry(2.3,2.8,4.6,16),.14),hullFlank);e.rotation.x=Math.PI/2;e.position.set(x,0,-31.8);G.add(e);
  const ring=new T.Mesh(new T.TorusGeometry(2.55,.24,8,18),hullDeck);ring.position.set(x,0,-34);G.add(ring);
  const d=new T.Mesh(new T.CircleGeometry(2.0,16),glow);d.position.set(x,0,-34.1);d.rotation.y=Math.PI;G.add(d);G.eng.push(d);
  const cn=new T.Mesh(ecGeo,ecMat);cn.position.set(x,0,-34.1);G.add(cn);G.engCones.push(cn);}
 const core=new T.Mesh(new T.IcosahedronGeometry(2.7,2),new T.MeshBasicMaterial({color:new T.Color(4.2,1.25,3.5)}));core.position.set(0,-5.2,-28);G.add(core);G.core=core;
 G.coreRings=[];for(let i=0;i<2;i++){const rg=new T.Mesh(new T.TorusGeometry(3.6+i*.55,.16,8,28),glow);rg.position.copy(core.position);rg.rotation.x=i?Math.PI/3:-Math.PI/4;G.add(rg);G.coreRings.push(rg);}
 const shMat=new T.ShaderMaterial({uniforms:{uT:{value:0},uCol:{value:new T.Color(.45,1.9,2.8)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
  vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uT;uniform vec3 uCol;varying vec3 vN,vV;void main(){float f=pow(max(1.-abs(dot(vN,vV)),1e-4),2.2);float s=.78+.22*sin(vN.y*16.+uT*6.);gl_FragColor=vec4(uCol*(.25+f*1.35)*s,.18+f*.68);}'});
 const sh=new T.Mesh(new T.SphereGeometry(4.7,24,18),shMat);sh.position.copy(core.position);G.add(sh);G.shield=sh;
 G.tur=[];for(const [x,y,z] of [[-8.2,1.0,-10],[8.2,1.0,-10],[-3.8,-3.5,-18],[3.8,-3.5,-18]]){const t=new T.Group();if(y<0)t.rotation.z=Math.PI;
  const b=new T.Mesh(boxProjectUVs(new T.CylinderGeometry(1.6,2.0,1.5,12),.2),hullWing);t.add(b);
  const head=new T.Group();head.position.y=1.05;t.add(head);t.head=head;
  const h=new T.Mesh(boxProjectUVs(new T.BoxGeometry(2.5,1.5,2.7),.22),hullDeck);head.add(h);
  const barrels=new T.Group();head.add(barrels);t.barrels=barrels;
  for(const ox of [-.48,.48]){const br=new T.Mesh(new T.CylinderGeometry(.24,.28,3.6,8),hullFlank);br.rotation.x=Math.PI/2;br.position.set(ox,.15,-2.5);barrels.add(br);}
  const l=new T.Mesh(new T.SphereGeometry(.46,10,8),glow);l.position.set(0,.98,0);head.add(l);t.position.set(x,y,z);t.recoil=0;G.add(t);G.tur.push(t);}
 toonify(G,{th:.12,map:W.hullT,bump:W.hullBump,bumpScale:.26,bumpGroup:'hull'});return G;}
function buildMine(env){const G=new T.Group();
 const m=new T.MeshStandardMaterial({color:0x3e323c,metalness:.8,roughness:.34,envMap:env});
 const haz=new T.MeshStandardMaterial({color:0xd8902a,metalness:.45,roughness:.45,envMap:env});
 const red=new T.MeshBasicMaterial({color:new T.Color(4.5,.4,.4)});
 G.add(new T.Mesh(boxProjectUVs(new T.IcosahedronGeometry(1.28,1),.4),m));
 const collar=new T.Mesh(new T.TorusGeometry(1.36,.15,8,16),haz);collar.rotation.x=Math.PI/2;G.add(collar);
 const pRing=new T.Mesh(new T.TorusGeometry(1.52,.07,6,20),red);pRing.rotation.x=Math.PI/2;G.add(pRing);G.ring=pRing;
 for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.7,.7,0],[-.7,-.7,0]]){const l0=Math.hypot(...d);const u=d.map(v=>v/l0);
  const c=new T.Mesh(new T.ConeGeometry(.26,1.15,6),m);c.position.set(u[0]*1.45,u[1]*1.45,u[2]*1.45);c.lookAt(u[0]*3,u[1]*3,u[2]*3);c.rotateX(Math.PI/2);G.add(c);
  const tp=new T.Mesh(new T.SphereGeometry(.14,6,6),red);tp.position.set(u[0]*2.05,u[1]*2.05,u[2]*2.05);G.add(tp);}
 const core=new T.Mesh(new T.SphereGeometry(.56,10,8),red);G.add(core);return G;}
/* sombreado cel: 3 tonos y contorno oscuro estanco (normal suavizada soldada) */
let GRAD3=null,OUTM={};
function grad3(){if(GRAD3)return GRAD3;const d=new Uint8Array([72,72,72,255,168,168,168,255,255,255,255,255]);GRAD3=new T.DataTexture(d,3,1,T.RGBAFormat);GRAD3.minFilter=GRAD3.magFilter=T.NearestFilter;GRAD3.needsUpdate=true;return GRAD3;}
function outMat(th,col){const k=th+'|'+col;if(OUTM[k])return OUTM[k];return OUTM[k]=new T.ShaderMaterial({uniforms:{c:{value:new T.Color(col)}},side:T.BackSide,
 vertexShader:'void main(){vec3 p=position+normal*'+th.toFixed(3)+';gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});}
function toonify(G,o){o=o||{};const th=o.th||.06,list=[];G.traverse(m=>{if(m.isMesh&&m.material&&m.material.isMeshStandardMaterial)list.push(m);});
 const mats=[];
 for(const m of list){const s0=m.material,keepOwn=!!s0.map&&!s0.userData.bumpGroup;const mp=keepOwn?s0.map:(o.map||s0.map||null),useMap=!!mp;
  const c=s0.color.clone();if(useMap&&o.map&&!keepOwn)c.lerp(new T.Color(1,1,1),.52);
  const t=new T.MeshToonMaterial({color:c,gradientMap:grad3(),emissive:s0.emissive?s0.emissive.clone():new T.Color(0),map:mp,bumpMap:keepOwn?s0.bumpMap:(o.bump||s0.bumpMap||null),bumpScale:keepOwn?s0.bumpScale:(o.bumpScale||s0.bumpScale||.18)});
  t.userData.origEmissive=t.emissive.clone();mats.push(t);
  if(!keepOwn){if(o.bumpGroup&&W.bumpTargets&&W.bumpTargets[o.bumpGroup])W.bumpTargets[o.bumpGroup].push(t);
   else if(s0.userData&&s0.userData.bumpGroup&&W.bumpTargets&&W.bumpTargets[s0.userData.bumpGroup])W.bumpTargets[s0.userData.bumpGroup].push(t);}
  m.material=t;if(!m.geometry.attributes.normal)continue;const og=smoothOutlineGeo(m.geometry);const ol=new T.Mesh(og,outMat(th,o.oc||'#0b0710'));m.add(ol);}
 G.userData.toonMats=mats;return G;}
function buildMissile(col,tip,glow){const G=new T.Group();const b=new T.MeshStandardMaterial({color:col}),r=new T.MeshStandardMaterial({color:tip});
 const body=new T.Mesh(new T.CylinderGeometry(.22,.22,2.2,10),b);body.rotation.x=Math.PI/2;G.add(body);
 const nose=new T.Mesh(new T.ConeGeometry(.22,.7,10),r);nose.rotation.x=Math.PI/2;nose.position.z=1.45;G.add(nose);
 for(let i=0;i<4;i++){const f=new T.Mesh(new T.BoxGeometry(.05,.55,.55),r);const a=i*Math.PI/2+Math.PI/4;f.position.set(Math.cos(a)*.42,Math.sin(a)*.42,-.85);f.rotation.z=a-Math.PI/2;G.add(f);}
 const fl=new T.Mesh(new T.ConeGeometry(.2,1.2,8,1,true),new T.MeshBasicMaterial({color:new T.Color(...glow),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.position.z=-1.7;G.add(fl);
 toonify(G,{th:.05});return G;}
function buildModels(){if(!F.envTex){const pm=new T.PMREMGenerator(F.ren);const src=F.tc.sunset.clone();src.encoding=T.sRGBEncoding;src.mapping=T.EquirectangularReflectionMapping;src.needsUpdate=true;F.envTex=pm.fromEquirectangular(src).texture;src.dispose();pm.dispose();}const env=F.envTex;W.env=env;
 W.M={fighter:buildFighter(env),boat:buildBoat(env),drone:buildDrone(env),rock:new T.Mesh(rockGeo(),new T.MeshPhongMaterial({map:W.slateT,color:0xd8dce0,shininess:4,specular:0x202630})),
  mine:buildMine(env),ast:new T.Mesh(rockGeo(2),new T.MeshPhongMaterial({map:W.astT,color:0xeae4f0,shininess:5,specular:0x242230})),
  mis:new T.Mesh(new T.CylinderGeometry(.16,.16,1.6,6).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xdddddd}))};
 W.bumpTargets.slate.push(W.M.rock.material);W.bumpTargets.ast.push(W.M.ast.material);if(W.slateBump)bindBump(W.M.rock.material,W.slateBump,.8);if(W.astBump)bindBump(W.M.ast.material,W.astBump,.65);
 W.M.swarm=buildFighter(env);W.M.swarm.scale.setScalar(.62);
 /* cel + contorno: naves, enemigos y fragata; el casco pintado va en enemigos, fragata y ORION */
 for(const k of ['fighter','boat','drone','mine','swarm'])toonify(W.M[k],{th:.065,map:W.hullT,bump:W.hullBump,bumpScale:.24,bumpGroup:'hull'});
 W.misP=buildMissile(0xf4f4f8,0xd0202c,[1.6,2.2,3.4]);W.misE=buildMissile(0x3a2a3e,0xff3a5a,[3.4,1.4,.5]);W.misE.scale.setScalar(1.25);
 S.ship=tameShip(toonify(buildOrion(env),{th:.055}),.27);F.sc.add(S.ship);
 S.wings=F.run172?[]:WINGS.map(([who,side,col,glow])=>{const G=buildOrion(env);G.traverse(o=>{if(o.isMesh&&o.material.color&&o.material.color.getHex()===0xd0202c){o.material=o.material.clone();o.material.color.setHex(col);}});
  tameShip(toonify(G,{th:.055}),.27);G.scale.setScalar(.8);F.sc.add(G);return{who,side,glow,G,ds:-34,ox:side*16,oy:7,px:side*16,bank:0,fire:rnd(.4,1),out:false};});}
/* ---------- escuadrón: Mara (CÉFIRO-2) a la derecha y Nilo, a distancia, a la izquierda ---------- */
const WINGS=[['mara',1,0x1238e0,[.6,1.3,3.4]],['nilo',-1,0x24d8b4,[.4,2.8,2.3]]];
const BARKS={ally:[['mara','Ese era mío.'],['nilo','Derribo. Lo apunto en mi cuenta.'],['mara','Lado derecho limpio.'],['nilo','Izquierda despejada.']],
 hit:[['mara','¡Muévete, Orion! Te tienen centrado.'],['nilo','Impacto en el casco. Aguanta.'],['mara','¿Sigues entero?']],
 low:[['nilo','Casco por debajo del treinta por ciento. Busca un anillo.'],['mara','Ponte detrás de mí hasta que te recuperes.']],
 dodge:[['mara','Bonito tonel.'],['nilo','Margen: medio metro. No lo repitas.'],['mara','Eso no sale en el manual.']],
 save:[['nilo','Misil interceptado. De nada.'],['nilo','Ese misil iba para ti. Iba.']]};
function bark(k,cd=11){if(!S.wings||!S.wings.length||S.talkT>0||S.queue.length||S.t<(S.barkT||0))return;S.barkT=S.t+cd;const q=pick(BARKS[k].filter(b=>!S.wings.find(w=>w.who===b[0]).out));if(q)say(q[0],q[1],2.6);}
function updateWings(dt){const B=S.boss&&!S.boss.gone&&!S.boss.dead?S.boss:null,sl=S.E.some(e=>e.type==='slit'&&e.s-S.s<100&&e.s-S.s>-14);
 const lim=S.sec==='canyon'?canyonW(S.s)-9:25;S.saveCd=Math.max(0,(S.saveCd||0)-dt);
 for(const w of S.wings){const t=S.t+w.side*2,up=sl||w.out;
  w.ds=lerp(w.ds,w.out?-30:7,Math.min(1,dt*1.3));w.ox=lerp(w.ox,clamp(S.ox*.85+w.side*(11+Math.sin(t*.8)*1.3),-lim,lim),Math.min(1,dt*3.2));w.oy=lerp(w.oy,up?48:S.oy*.55+2.4+Math.sin(t*1.1)*.8,Math.min(1,dt*(up?1.1:2.2)));
  w.bank=lerp(w.bank,clamp(-(w.ox-w.px)/Math.max(.001,dt)*.04,-.9,.9),Math.min(1,dt*6));w.px=w.ox;w.s=S.s+w.ds;
  if(w.out){if(Math.random()<dt*14)S.sm.push({p:toWorld(w.s,w.ox,w.oy),v:[0,2,0],t:0,d:1.1,s0:2,s1:7,c:[.3,.28,.34],a:.6});continue;}
  if(up||S.dead||S.done)continue;w.fire-=dt;
  if(w.fire<=0){const near=S.E.filter(e=>!e.gone&&e.type!=='slit'&&e.type!=='rock'&&e.s-w.s>22&&e.s-w.s<190&&Math.abs(e.ox-w.ox)<15).sort((a,b)=>a.s-b.s)[0];
   const q=near||(B&&(B.parts.filter(p=>!p.gone&&!p.shield).sort((a,b)=>Math.abs(a.ox-w.ox)-Math.abs(b.ox-w.ox))[0]));w.fire=q?rnd(.45,.75):.2;
   if(q){const tt=(q.s-w.s)/(330-(q.isPart?SPD:q.vs));S.bolts.push({s:w.s+3,ox:w.ox,oy:w.oy,vox:(q.ox-w.ox+rnd(-1.6,1.6))/tt,voy:(q.oy-w.oy+rnd(-1.6,1.6))/tt,life:0,ally:1});}}}
 /* Nilo derriba un misil que ya viene encima, como mucho cada 12 s */
 if(S.saveCd<=0&&S.wings.length&&!S.wings[1].out){const m=S.kb.find(b=>b.home&&!b.dead&&b.t>.5&&b.s-S.s<40&&b.s-S.s>9);if(m){m.dead=true;S.saveCd=12;boom(m.s,m.ox,m.oy,false);bark('save',6);}}
 /* fragata: a Mara la alcanzan en la fase 2 y vuelve con misiles en la 3 */
 const M=S.wings[0];if(!M||!B)return;
 if(B.phase===2&&!S.said.maraHit){S.maraT=(S.maraT||0)+dt;if(S.maraT>4.5){S.said.maraHit=1;boom(M.s,M.ox,M.oy,false);M.out=true;say('mara','¡Me han dado! Motor derecho fuera. No te pares, sigue tú.',3);say('nilo','Mara, tu telemetría dice que te vayas a casa.',2.6);say('mara','Pues no la mires.',2);}}
 if(B.phase===3&&M.out){M.out=false;M.ds=-24;S.salvo=1.8;S.queue.length=0;S.talkT=0;say('mara','¡CÉFIRO-2 de vuelta! Todo lo que me queda, al núcleo.',3);}
 if(S.salvo>0&&(S.salvo-=dt)<=0&&!B.core.gone){sfx('missile',.6);for(let i=0;i<3;i++)S.mis.push({s:M.s,ox:M.ox,oy:M.oy,q:B.core,t:0,ax:(i-1)*12,ay:rnd(5,9)});}}
function drawWings(D,q){for(const w of S.wings){const G=w.G,p=toWorld(w.s||S.s,w.ox,w.oy);G.visible=!!w.s&&w.ds>-26&&w.oy<44;if(!G.visible)continue;
 G.position.set(p[0],p[1],p[2]);G.up.set(q.u[0],q.u[1],q.u[2]);G.lookAt(p[0]+q.f[0],p[1]+q.f[1],p[2]+q.f[2]);G.rotateZ(w.bank);
 for(const f of G.flames)f.scale.z=1+.14*Math.sin(S.t*31+w.side*2+f.position.x);G.updateMatrixWorld(true);
 for(const n of G.noz){tV.copy(n);G.localToWorld(tV);D.add(tV.x,tV.y,tV.z,w.glow,.8,1.9);}}}

/* ---------- estado ---------- */
function fresh(){const pb=window.ORION_PILOT_BONUSES?window.ORION_PILOT_BONUSES():{dmgMult:1,grazeMult:1,hullMult:1};const mh=Math.round(100*(pb.hullMult||1));return{t:0,s:4,ox:0,oy:0,tox:0,toy:0,vox:0,voy:0,pb,maxHull:mh,hull:mh,inv:2,roll:0,rollCd:0,rollDir:1,fireT:0,misCd:0,locks:[],lockT:0,od:0,odT:0,slow:0,trauma:0,
 E:[],bolts:[],kb:[],mis:[],fx:[],sm:[],beams:[],bolt:[],pulseRings:[],kills:0,dodges:0,hits:0,rings:0,ringsT:0,retries:2,score:0,done:false,endT:0,fail:false,dead:0,
 sec:'sea',said:{},queue:[],talk:null,talkT:0,banner:'',bannerSub:'',bannerT:0,warn:0,wet:0,white:0,flash:0,flashC:[1,.2,.25],ev:0,trail:[[],[]],cp:4,lightT:3,hint:''};}
const TALK={sora:['Sora','assets/v91_assets/sora.webp'],mara:['Mara Venn','assets/v91_assets/mara.webp'],nilo:['Nilo','assets/v91_assets/nilo.webp']};
function say(w,t,d=4){S.queue.push([w,t,d,S.t]);}
function banner(t,sub,d=2.4){S.banner=t;S.bannerSub=sub||'';S.bannerT=d;}
function kick(tr){S.trauma=Math.min(1,S.trauma+tr);if(tr>.35)try{(!window.ORIONFX||window.ORIONFX.vibOn())&&navigator.vibrate&&navigator.vibrate(28);}catch(e){}}
/* ---------- guion de la misión (por distancia) ---------- */
const EV=[];
function ev(s,f){EV.push([s,f]);}
function script(){EV.length=0;
 ev(30,()=>{banner('MISIÓN 06B','MÁS ALLÁ DEL CIELO',3);say('sora','Te marco el camino con anillos. Atraviésalos todos seguidos: la cadena completa recarga escudo y sobrecarga.');say('nilo','Arrastra el dedo para volar y mantén DISPARO para abrir fuego. ESQUIVA hace un tonel: si lo haces justo antes del impacto, el tiempo se frena.',5.4);});
 for(const s of [380,600,760,980,1200,1420,1640,1860,2050])ev(s,()=>formation(5,s===380?3:pick([3,4,5])));
 for(const s of [700,1520,2260])ev(s,()=>swarm(s%2?1:-1));
 if(!F.run172){ev(20,()=>say('mara',F.maraFria?'CÉFIRO-2 en posición, a tu derecha. Lo nuestro lo hablamos en tierra.':'CÉFIRO-2 a tu derecha. Dije que si tú salías, yo salía.',2.8));
  ev(960,()=>say('nilo','Yo voy a tu izquierda, pilotando a distancia. Es mi primer caza: no me pidáis acrobacias.',3.8));
  ev(1700,()=>say('mara','Los de la derecha son míos. Tú abre camino por el centro.',3.2));
  ev(5300,()=>say('nilo','Mis instrumentos y yo no nos ponemos de acuerdo en dónde está arriba.',3.2));
  ev(7480,()=>{say('mara','Mira abajo, Orion. Desde aquí no se ve la guerra.',3.2);say('nilo','Se ve si amplías.',2.2);});
  ev(BELT0+700,()=>say('mara','Formación cerrada. Entramos tres y salimos tres.',3));}
 ev(370,()=>say('mara','Cazas del Coro de frente. Apunta con la nave y mantén DISPARO.'));
 for(const s of [470,520,1280,1350,1420,2120,2190])ev(s,()=>spawnBoat(s+220));
 ev(470,()=>say('nilo','Lanchas en el agua. Baja para alcanzarlas o esquiva su fuego.'));
 for(const s of [980,1840])ev(s,()=>{escort(-1);escort(1);});
 ev(CANYON0-60,()=>{banner('CAÑÓN DE LAS CASCADAS','',2.4);say('sora','Te sigo por el cañón. Cuidado con las rocas que caen de las paredes.');music('canyon');});
 for(const s of [2560,2700,2820,3000,3160,3340,3520,3700,3920,4100,4280])ev(s-140,()=>{for(let i=0;i<pick([2,3]);i++)wallDrone(s+rnd(-20,30));});
 for(const s of [2720,3020,3380,3720,4140])ev(s-150,()=>rock(s));
 for(const [i,s] of [[0,3260],[1,3820]].map(a=>a))ev(s-200,()=>{slit(s);if(i===0)say('nilo','Una rendija en la roca. Solo cabes de lado: ¡TONEL justo al cruzarla!',4.5);if(i===0&&!F.run172)say('mara','Nosotros no cabemos. Saltamos por encima y te esperamos al otro lado.',3);});
 ev(FALLS-260,()=>say('mara','Hay un hueco a la derecha de la cascada. Sigue los anillos si pasas por ahí. Si no, atraviesa el agua.'));
 ev(4640,()=>{banner('ASCENSO','atraviesa la tormenta',2.4);say('sora','Arriba, Orion. Sube a través de las nubes hasta la órbita.');music('fleet');});
 for(const s of [4960,5100,5220,5360,5480,5620])ev(s,()=>{for(let i=0;i<3;i++)cloudFighter(i);});
 ev(4900,()=>say('nilo','Rayos. Mira la columna que se ilumina y apártate.'));
 for(const s of [5120,5380,6560])ev(s,()=>homing());
 ev(5110,()=>say('mara','¡Misil fijado! Tonel en el último momento.',3.2));
 ev(5800,()=>{banner('SOBRE LAS NUBES','',2.4);say('sora','Ya casi estás fuera. Esos cazas llevan láser: la línea roja marca dónde va a disparar.',4.6);});
 for(const s of [5940,6420])ev(s,()=>{escort(-1,true);escort(1,true);});
 for(const s of [6050,6200,6500,6760,6900])ev(s,()=>formation(5,4));
 for(const s of [6120,6620])ev(s,()=>swarm(s%2?1:-1));
 ev(7000,()=>{banner('SALIDA A LA ÓRBITA','',2.4);say('sora','Sube, Orion. Atraviesa la última capa: ahí arriba ya no hay nubes donde esconderse.');});
 ev(7900,()=>{banner('ÓRBITA','',2.4);music('space');say('mara','Patrullas del Coro en órbita. Limpia el paso antes del cinturón.');say('nilo','Recoge los anillos. El escudo tiene que llegar lleno a la fragata.');});
 for(const s of [8000,8350,8700,8980])ev(s,()=>swarm(s%2?1:-1));
 for(const s of [8180,8560,8840])ev(s,()=>formation(5,5));
 ev(8420,()=>{escort(-1,true);escort(1,true);});
 ev(BELT0,()=>{banner('CINTURÓN DE ASTEROIDES','',2.4);say('sora','El Coro ha minado el paso del cinturón. Las rocas grandes se parten si les disparas.');});
 for(let s=BELT0+60;s<BOSS0-200;s+=rnd(55,85))ev(s,()=>{asteroid(S.s+280);if(Math.random()<.45)asteroid(S.s+300);});
 for(let s=BELT0+260;s<BOSS0-250;s+=rnd(190,260))ev(s,()=>{mine(S.s+260);if(Math.random()<.5)mine(S.s+280);});
 ev(BELT0+250,()=>say('nilo','Minas rojas: se acercan solas. Derríbalas antes de que te toquen.',4));
 for(const s of [9450,9750,10150,10600,10950])ev(s,()=>formation(5,4));
 for(const s of [9600,10350,10800])ev(s,()=>swarm(s%2?1:-1));
 ev(10250,()=>{escort(-1,true);escort(1,true);});
 ev(BOSS0,()=>{banner('FRAGATA DEL CORO','',2.6);sfx('bossWarn',.7,300);music('boss');spawnBoss();say('mara','Es la fragata que guarda el paso. Primero sus cuatro torretas, luego el núcleo de abajo.',4.6);if(!F.run172)say('nilo','Dos torretas por lado. Yo empiezo por las de la izquierda.',3);});
 EV.sort((a,b)=>a[0]-b[0]);}
/* ---------- enemigos ---------- */
function addE(type,o){const e=Object.assign({type,t:0,hp:2,fire:rnd(.6,1.4),vs:SPD,hit:0,ph:rnd(0,6)},o);const src=W.M[{boat:'boat',wd:'drone',rock:'rock',ast:'ast',mine:'mine',sw:'swarm',esc:'tenaza',cf:'ancla'}[type]||'fighter']||W.M.fighter;
 e.mesh=src.clone();if(src.userData&&src.userData.toonMats){e.mesh.userData.toonMats=src.userData.toonMats;}
 if(type==='wd'||type==='mine'){const gRef=e.mesh.children.find(c=>c.isMesh&&c.geometry&&c.geometry.type==='TorusGeometry'&&!c.material.isMeshBasicMaterial);if(gRef)e.mesh.userData.gyro=gRef;}
 if(type==='rock'||type==='ast'){e.mesh.scale.setScalar(e.r||5);e.mesh.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));}
 e.mesh.userData.baseScale=e.mesh.scale.x;F.sc.add(e.mesh);S.E.push(e);return e;}
function formation(n0,n){const base=rnd(-6,6),boy=rnd(-2,5);for(let i=0;i<n;i++){const k=i-(n-1)/2;addE('head',{s:S.s+300+Math.abs(k)*14,ox:clamp(base+k*5,-OXR,OXR),oy:boy+Math.abs(k)*.6,vs:-26,hp:2});}}
function escort(side,laser){addE('esc',{s:S.s-50,ox:side*20,oy:5,vs:SPD+55,hp:4,side,laser:!!laser,stay:rnd(6,8),fire:2});}
function spawnBoat(s){const side=Math.random()<.5?-1:1;const q=fr(s);addE('boat',{s,ox:side*rnd(6,26),oy:-q.y+.2,vs:7,hp:3,fire:rnd(.4,1)});}
function wallDrone(s){const side=Math.random()<.5?-1:1;addE('wd',{s,ox:side*(canyonW(s)-2),oy:rnd(-3,9),vs:0,hp:2,side,act:false,fire:rnd(.8,1.4)});}
function rock(s){const side=Math.random()<.5?-1:1;const e=addE('rock',{s,ox:side*40,oy:46,vs:0,hp:7,side,r:rnd(4.5,6),t0:0,fall:false});e.vox=-side*rnd(20,26);e.voy=-26;}
function cloudFighter(i){addE('cf',{s:S.s+170+i*22,ox:rnd(-12,12),oy:-50-i*8,vs:SPD*.55,hp:2,rise:true,ty:rnd(-1,7)});}
function homing(){S.warn=1.4;sfx('klaxon',.35,300);setTimeout(()=>{if(!S||!F.on)return;sfx('missile',.6);S.mis2=S.mis2||[];for(let i=0;i<2;i++)S.kb.push({s:S.s+140,ox:rnd(-10,10),oy:rnd(-2,8),vs:-55,home:1,t:0,big:1,wx:(i?1:-1)*rnd(10,16),wy:rnd(4,9)});},1400);}
function asteroid(s){const r=Math.random()<.4?rnd(4,6.2):rnd(2,3.4);addE('ast',{s,ox:rnd(-14,14),oy:rnd(-8,8),vs:0,r,hp:r>3.5?8:3,vox:rnd(-1.5,1.5),voy:rnd(-1,1),spx:rnd(-.6,.6),spy:rnd(-.6,.6)});}
function swarm(side){const n=6,base=rnd(-2,6);for(let i=0;i<n;i++)addE('sw',{s:S.s+170+i*9,ox:side*24,oy:base+Math.sin(i)*2,vs:SPD*.62,hp:1,side,k:i,fire:rnd(1.6,3.2)});
 if(!S.said.swarm){S.said.swarm=1;say('sora','¡Enjambre cruzando! Barre la línea con DISPARO.',3);}}
function mine(s){addE('mine',{s,ox:rnd(-12,12),oy:rnd(-6,7),vs:0,hp:1});}
/* ---------- jefe: la fragata del Coro ---------- */
const BSC=1.6;
function spawnBoss(){if(S.boss){F.sc.remove(S.boss.G);}const G=buildFrigate(W.env);G.scale.setScalar(BSC);F.sc.add(G);const B={G,s:S.s+420,dist:420,ox:0,oy:4,t:0,phase:1,sweepT:4.5,misT:4,ringT:2.5,crossT:2.8,pulseT:3.8,dead:0,gone:false,parts:[]};S.boss=B;S.pulseRings=[];
 G.tur.forEach((t,i)=>B.parts.push({kind:'tur',i,mesh:t,lx:t.position.x*BSC,ly:(t.position.y+(t.position.y<0?-1:1))*BSC,lz:t.position.z*BSC,r:3.6,hp:22,max:22,s:0,ox:0,oy:0,isPart:1,fire:rnd(1,2.2),hit:0}));
 B.core={kind:'core',lx:0,ly:-5.2*BSC,lz:-28*BSC,r:4.6,hp:120,max:120,isPart:1,s:0,ox:0,oy:0,shield:true,hit:0};B.parts.push(B.core);for(const p of B.parts)partPos(B,p);}
function partPos(B,p){p.s=B.s+p.lz;p.ox=B.ox-p.lx;p.oy=B.oy+p.ly;}
function partHit(p,n){const B=S.boss;if(!B||p.gone||B.dead)return;if(p.shield){const wp=toWorld(p.s,p.ox,p.oy);S.fx.push({p:wp,t:0,d:.15,s0:5,s1:1,c:[.6,1.8,2.6],a:.8});shockwave(wp,9,[.5,1.8,2.8]);return;}
 p.hp-=n;p.hit=.09;const wp=toWorld(p.s,p.ox,p.oy);S.fx.push({p:wp,t:0,d:.12,s0:6,s1:1,c:[2.6,2,1.4],a:1});
 if(p.kind==='core'&&p.hp>0&&B.phase===2&&p.hp<=p.max*.38){B.phase=3;B.sweepT=Math.min(B.sweepT,1.8);B.pulseT=1.2;B.ringT=1.4;B.crossT=1.0;kick(.65);S.white=.3;shockwave(wp,44,[3.6,.7,1.4]);banner('¡FURIA FINAL!','fase 3 · evade el pulso',2.2);say('mara','¡El núcleo entra en sobrecarga! Esquiva el anillo de choque con tonel.',4.0);sfx('bossWarn',.75,200);}
 if(p.hp<=0){p.gone=true;F.hitstop=Math.max(F.hitstop||0,.045);F.fovKick=Math.max(F.fovKick||0,p.kind==='core'?10:5);
  if(p.kind==='tur'){p.mesh.visible=false;boom(p.s,p.ox,p.oy,true);spawnDebris(wp,16,0x7c6e98);shockwave(wp,22,[2.8,1.1,2.2]);S.score+=400;S.kills++;
   if(B.parts.every(q=>q.kind==='core'||q.gone)){B.core.shield=false;B.G.shield.visible=false;B.phase=2;B.pulseT=2.2;B.crossT=2.0;shockwave(toWorld(B.core.s,B.core.ox,B.core.oy),34,[.6,2.2,3]);banner('¡NÚCLEO EXPUESTO!','fase 2 · pulso y misiles',2.0);say('sora','El escudo ha caído. ¡Al núcleo, Orion!',3);sfx('charged',.6);}}
  else{B.dead=3;banner('¡FRAGATA DERRIBADA!','',2.6);spawnDebris(wp,34,0x8a72a8);shockwave(wp,52,[3.2,1.8,2.6]);S.score+=2500;S.kills++;sfx('explodeBig',1);kick(1);S.white=.7;S.sweep=null;S.pulseRings=[];S.kb=S.kb.filter(k=>!k.home);}}}
function updateBoss(dt){const B=S.boss;if(!B||B.gone)return;B.t+=dt;for(const p of B.parts)p.hit=Math.max(0,p.hit-dt);
 B.dist=lerp(B.dist,B.phase===3?86:B.phase===2?95:110,Math.min(1,dt*.7));B.s=S.s+B.dist;B.ox=Math.sin(B.t*(B.phase===3?.52:.35))*(B.phase===3?6.2:4);B.oy=4+Math.sin(B.t*(B.phase===3?.75:.5))*(B.phase===3?2.1:1.5);for(const p of B.parts)partPos(B,p);
 if(B.dead){B.dead-=dt;if(Math.random()<dt*10){const p=pick(B.parts);boom(p.s+rnd(-12,12),p.ox+rnd(-9,9),p.oy+rnd(-4,4),Math.random()<.4);}
  if(B.dead<=0){B.gone=true;F.sc.remove(B.G);boom(B.s,B.ox,B.oy,true);S.white=.9;fleetReveal();}return;}
 for(const p of B.parts){if(p.kind!=='tur'||p.gone)continue;p.fire-=dt;if(p.mesh.recoil>0)p.mesh.recoil=Math.max(0,p.mesh.recoil-dt*4.5);
  if(p.fire<=0&&!S.dead){p.fire=rnd(1.5,2.3);p.mesh.recoil=1;shoot({s:p.s,ox:p.ox,oy:p.oy,vs:SPD},75);}}
 B.sweepT-=dt;if(B.sweepT<=0&&!S.sweep&&!S.dead){B.sweepT=B.phase===3?3.8:B.phase===2?5.4:8.5;const dir=Math.random()<.5?-1:1;S.sweep={t:0,w:B.phase===3?.95:1.15,dur:B.phase===3?1.25:1.5,dir,ox:-dir*19,hit:false};sfx('bossWarn',.5,300);
  if(!S.said.sweep){S.said.sweep=1;say('nilo','¡Barrido de láser! Haz el tonel justo cuando la pared roja te alcance.',4);}}
 if(!S.dead){B.crossT-=dt;if(B.crossT<=0){B.crossT=B.phase===3?2.3:B.phase===2?3.2:4.6;const cx=B.core.ox,cy=B.core.oy,cs=B.core.s;const dirs=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for(const [dx,dy] of dirs)S.kb.push({s:cs,ox:cx,oy:cy,vs:-SPD-56,vox:dx*8.5,voy:dy*6.2,t:0});
  if(B.phase===3)for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;S.kb.push({s:cs+4,ox:cx,oy:cy,vs:-SPD-44,vox:Math.cos(a)*7.5,voy:Math.sin(a)*5.5,t:0});}
  sfx('gun',.34,80);}}
 if(B.phase>=2&&!S.dead){B.misT-=dt;if(B.misT<=0){B.misT=B.phase===3?5.2:6.5;S.warn=1.2;sfx('klaxon',.35,300);const cnt=B.phase===3?5:4;for(let i=0;i<cnt;i++)S.kb.push({s:B.core.s,ox:B.core.ox+rnd(-7,7),oy:B.core.oy+rnd(-3,4),vs:-SPD+12,home:1,t:-i*.18,wx:(i%2?1:-1)*rnd(12,20),wy:rnd(-6,8)});}
  B.ringT-=dt;if(B.ringT<=0){B.ringT=B.phase===3?2.4:3.4;const n=B.phase===3?10:8;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+(B.phase===3?B.t*.4:0);S.kb.push({s:B.core.s,ox:B.core.ox,oy:B.core.oy,vs:-SPD-50,vox:Math.cos(a)*7,voy:Math.sin(a)*5,t:0});}sfx('gun',.3,90);}
  B.pulseT-=dt;if(B.pulseT<=0){B.pulseT=B.phase===3?3.4:5.2;if(!S.pulseRings)S.pulseRings=[];S.pulseRings.push({s:B.core.s,ox:clamp(S.ox*.45,-6,6),oy:clamp(S.oy*.4,-2,7),vs:SPD-(B.phase===3?64:52),r:2.6,vr:B.phase===3?5.2:4.1,t:0,hit:false,ev:false});sfx('charged',.5,140);
   if(!S.said.pulse){S.said.pulse=1;say('nilo','¡Anillo de choque! Atraviesa el centro o haz TONEL al cruzarlo.',3.8);}}}
 if(S.s>16500&&!S.dead){banner('LA FRAGATA ESCAPA','',2);S.hull=0;S.dead=2.2;S.ship.visible=false;}}
function fleetReveal(){S.fleet=[];for(let i=0;i<6;i++){const G=buildFrigate(W.env);G.scale.setScalar(rnd(1.8,2.8));F.sc.add(G);S.fleet.push({G,s:S.s+rnd(800,1400),ox:(i%2?1:-1)*rnd(60,230),oy:rnd(15,80)});}
 say('sora','Ahí está la flota del Coro. Lo has conseguido, Orion: ahora vamos a por ellos.',4.2);if(S.wings.length){S.wings[0].out=false;say('mara','Tres salimos y tres seguimos. Con un motor, pero seguimos.',3.4);}banner('MISIÓN 06B COMPLETADA','la flota del Coro, a la vista',4.5);music('victory');S.done=true;S.endT=8.2;}
function misGone(m){if(m.mesh){F.sc.remove(m.mesh);m.mesh=null;}if(m.tr){m.tr.dead=S.t;}}
function chainBreak(C){if(C.broken)return;C.broken=true;for(const q of C.rings)if(!q.got){q.m.material=W.ringDim;}}
function slit(s){const gx=rnd(-6,6),q=frame(s);const G=new T.Group();
 const m=new T.MeshPhongMaterial({map:W.archT,color:0xc4cdd8,shininess:28,specular:0x55667a});if(W.bumpTargets)W.bumpTargets.arch.push(m);if(W.archBump)bindBump(m,W.archBump,.45);
 const cGlow=new T.MeshBasicMaterial({color:new T.Color(.5,2.8,3.2)}),wGlow=new T.MeshBasicMaterial({color:new T.Color(3.2,1.6,.3)});
 const wl=40;for(const sd of [-1,1]){const w=wl,b=new T.Mesh(boxProjectUVs(new T.BoxGeometry(w,90,6.6),.08),m);const cx=gx+sd*(2.75+w/2);const p=toWorld(s,cx,0);b.position.set(p[0],q.q.y+18,p[2]);b.rotation.y=q.q.h;G.add(b);
  const e=new T.Mesh(new T.BoxGeometry(.42,64,7.0),cGlow);const pe=toWorld(s,gx+sd*2.72,0);e.position.set(pe[0],q.q.y+12,pe[2]);e.rotation.y=q.q.h;G.add(e);
  for(let yy=-12;yy<=32;yy+=8){const ch=new T.Mesh(new T.BoxGeometry(1.1,1.6,7.1),wGlow);const pc=toWorld(s,gx+sd*3.65,yy);ch.position.set(pc[0],pc[1],pc[2]);ch.rotation.y=q.q.h;G.add(ch);}}
 F.sc.add(G);S.E.push({type:'slit',s,gx,ox:gx,oy:0,hp:1e9,vs:0,mesh:G,t:0});}
/* ---------- jugador ---------- */
function shipPos(o){return toWorld(S.s,S.ox,S.oy,o);}
function shockwave(p,size,col,d){(S.sw||(S.sw=[])).push({p:p.slice(),t:0,d:d||.38,sz:size||14,c:col||[1.2,2.4,3.2],rot:rnd(0,6.28)});}
function spawnDebris(p,n,col){const list=S.deb||(S.deb=[]);const c=new T.Color(col||0x706288);
 for(let i=0;i<n;i++){if(list.length>=96)list.shift();const sp=rnd(10,32);list.push({p:p.slice(),v:[rnd(-1,1)*sp,rnd(-.4,1)*sp,rnd(-1,1)*sp],rx:rnd(0,6),ry:rnd(0,6),vx:rnd(-9,9),vy:rnd(-9,9),t:0,d:rnd(.55,1.25),sz:rnd(.32,.95),c});}}
function hurt(n,label,force){if(S.dead||(!force&&(S.inv>0||S.roll>0))||(force&&S.inv>0))return;S.hull-=n;S.hits++;S.inv=1;kick(.78);F.hitstop=.045;F.fovKick=Math.max(F.fovKick||0,-5);sfx('hit',.85);S.flash=.38;S.flashC=[1,.18,.22];if(label)banner(label,'',.9);if(S.hull>0)bark(S.hull<30?'low':'hit',9);
 if(S.hull<=0){S.hull=0;S.dead=2.2;boom(S.s,S.ox,S.oy,true);S.ship.visible=false;}}
function dodge(){S.roll=.5;S.rollCd=.6;S.rollDir=S.vox>=0?1:-1;sfx('dash',.55,80);F.fovKick=Math.max(F.fovKick||0,3.5);
 shockwave(toWorld(S.s,S.ox,S.oy),9,[.5,2.4,3.2],.28);let p=false;
 for(const b of S.kb)if(b.s-S.s<(b.home?24:14)&&b.s-S.s>-2&&Math.abs(b.ox-S.ox)<6&&Math.abs(b.oy-S.oy)<6)p=true;
 for(const z of S.beams)if(z.t<z.w+.05&&z.t>z.w-.45)p=true;for(const l of S.bolt)if(l.t<l.w+.05&&l.t>l.w-.4&&Math.abs(l.ox-S.ox)<6)p=true;
 for(const e of S.E)if(e.type==='slit'&&e.s-S.s<9&&e.s-S.s>-1)p=true;
 if(S.sweep&&S.sweep.t>S.sweep.w-.1&&Math.abs(S.sweep.ox-S.ox)<8)p=true;
 if(S.pulseRings&&S.pulseRings.some(pr=>pr.s-S.s<18&&pr.s-S.s>-2))p=true;
 if(p){S.dodges++;S.slow=.55;F.hitstop=.04;F.fovKick=Math.max(F.fovKick||0,6);S.od=Math.min(100,S.od+22);shockwave(toWorld(S.s,S.ox,S.oy),16,[.9,3.2,3.4],.34);banner('¡ESQUIVA PERFECTA!','',.8);bark('dodge',18);sfx('parry',.7,90);}}
function boom(s,ox,oy,big,water){const p=toWorld(s,ox,oy);v178Flash(p,big?7:3.5,big?95:55,water?0x8fd8ff:0xff9a4a,big?.6:.32);sfx(big?'explodeBig':'explode',big?.9:.6);kick(big?.55:.2);
 if(big)F.fovKick=Math.max(F.fovKick||0,4.5);
 shockwave(p,big?32:14,water?[.9,2.2,2.8]:big?[3.2,1.8,.8]:[2.8,1.2,.6],big?.48:.32);
 (S.xp||(S.xp=[])).push({p:p.slice(),t:0,d:big?.9:.6,sz:big?34:17,rot:rnd(0,6.28)});if(big)S.xp.push({p:[p[0]+rnd(-3,3),p[1]+rnd(-2,3),p[2]+rnd(-3,3)],t:-.12,d:.8,sz:22,rot:rnd(0,6.28)});
 S.fx.push({p,t:0,d:.16,s0:big?18:9,s1:big?24:12,c:[2.2,1.8,1.3],a:.7});
 for(let i=0;i<(big?14:7);i++){const v=[rnd(-1,1),rnd(-.6,1),rnd(-1,1)];const k=rnd(8,22);S.fx.push({p:p.slice(),v:v.map(x=>x*k),t:0,d:rnd(.35,.8),s0:rnd(5,10),s1:1,c:pick([[3,2.2,1],[2.6,1.2,.4],[2,.6,.2]]),a:1});}
 for(let i=0;i<(water?14:big?10:6);i++){const v=water?[rnd(-2,2),rnd(8,20),rnd(-2,2)]:[rnd(-3,3),rnd(1,5),rnd(-3,3)];S.sm.push({p:p.slice(),v,t:0,d:rnd(1,1.8),s0:water?4:3,s1:water?rnd(10,16):rnd(9,14),c:water?[1.2,1.25,1.35]:pick([[.44,.36,.44],[.54,.44,.48]]),a:water?.68:.62});}}
function kill(e){if(e.type==='ast'&&e.r>3.5)for(let i=0;i<3;i++)addE('ast',{s:e.s+rnd(-2,2),ox:e.ox,oy:e.oy,vs:0,r:rnd(1.4,2.1),hp:2,vox:rnd(-7,7),voy:rnd(-6,6),spx:rnd(-2,2),spy:rnd(-2,2)});
 const wp=toWorld(e.s,e.ox,e.oy),isBig=e.type==='esc'||e.type==='rock';
 spawnDebris(wp,isBig?14:7,e.type==='rock'||e.type==='ast'?0x88848c:e.type==='mine'?0x9a3a40:0x6e5488);
 if(isBig)F.hitstop=Math.max(F.hitstop||0,.032);
 S.kills++;S.score+=e.type==='esc'?300:e.type==='rock'?120:e.type==='sw'?90:150;S.od=Math.min(100,S.od+9);boom(e.s,e.ox,e.oy,isBig,e.type==='boat');
 e.gone=true;}
/* ---------- actualización ---------- */
function update(dt,raw){const prev172={s:S.s,x:S.ox,y:S.oy};S.t+=dt;S.bannerT-=raw;S.talkT-=raw;S.trauma=Math.max(0,S.trauma-raw*1.7);S.inv=Math.max(0,S.inv-dt);S.roll=Math.max(0,S.roll-dt);S.rollCd=Math.max(0,S.rollCd-dt);S.misCd=Math.max(0,S.misCd-dt);
 S.odT=Math.max(0,S.odT-dt);S.warn=Math.max(0,S.warn-raw);S.wet=Math.max(0,S.wet-raw*.4);S.white=Math.max(0,S.white-raw*1.6);S.flash=Math.max(0,S.flash-raw*1.8);F.dodgeQ=Math.max(0,F.dodgeQ-raw);
 if(S.talkT<=0&&S.queue.length){/* un aviso con más de 8 s ya no sirve */while(S.queue.length>1&&S.t-S.queue[0][3]>8)S.queue.shift();const q=S.queue.shift();S.talk={who:q[0],text:q[1]};S.talkT=q[2];sfx('radio',.3,300);}
 if(S.dead){S.dead-=raw;if(S.dead<=0){if(S.retries>0){S.retries--;S.dead=0;S.hull=Math.round((S.maxHull||100)*.6);S.s=S.cp;S.E.forEach(e=>{if(e.mesh&&e.type!=='slit')F.sc.remove(e.mesh);});S.E=S.E.filter(e=>e.type==='slit');for(const m of S.mis)misGone(m);for(const b of S.kb)misGone(b);S.mis=[];S.kb=[];S.beams=[];S.bolt=[];S.sweep=null;S.pulseRings=[];S.ship.visible=true;S.inv=2.5;if(S.boss){F.sc.remove(S.boss.G);S.boss=null;if(S.s>=BOSS0)setTimeout(()=>{if(F.on&&S&&!S.boss&&S.s>=BOSS0)spawnBoss();},600);}
   while(S.ev>0&&EV[S.ev-1][0]>S.s)S.ev--;banner('REINTENTO','quedan '+S.retries,1.6);}else{S.fail=true;S.done=true;S.endT=.1;}}}
 if(F.bot)bot();
 /* tramo y guion */
 const sc=secAt(S.s);if(sc.id!==S.sec){S.sec=sc.id;if(sc.id!=='end')S.cp=sc.s+10;}
 while(S.ev<EV.length&&S.s>=EV[S.ev][0]){try{EV[S.ev][1]();}catch(e){console.warn(e);}S.ev++;}
 /* control */
 const k=F.keys;let kx=0,ky=0;if(k.ArrowLeft||k.KeyA)kx-=1;if(k.ArrowRight||k.KeyD)kx+=1;if(k.ArrowUp||k.KeyW)ky+=1;if(k.ArrowDown||k.KeyS)ky-=1;
 const oxr=S.sec==='canyon'?Math.min(OXR,canyonW(S.s)-11):OXR;const oyMin=Math.max(-OYR,2.6-fr(S.s).y);
 if(kx||ky){S.tox=clamp(S.tox+kx*30*raw,-oxr,oxr);S.toy=clamp(S.toy+ky*22*raw,oyMin,OYR);}S.tox=clamp(S.tox,-oxr,oxr);S.toy=clamp(S.toy,oyMin,OYR);
 if(!S.dead){S.s+=SPD*(S.odT>0?1.12:1)*dt;}
 const px=S.ox,py=S.oy;S.ox=lerp(S.ox,S.tox,Math.min(1,dt*10));S.oy=lerp(S.oy,S.toy,Math.min(1,dt*10));S.vox=(S.ox-px)/Math.max(.001,dt);S.voy=(S.oy-py)/Math.max(.001,dt);
 if(F.dodgeQ>0&&S.roll<=0&&S.rollCd<=0&&!S.dead)dodge();
 /* anillos */
 if(!F.run172)for(const r of W.rings){if(r.got||r.miss)continue;if(r.ch&&S.s>r.s+2.5){r.miss=true;chainBreak(r.ch);continue;}if(Math.abs(r.s-S.s)>1.5)continue;if(Math.hypot(r.ox-S.ox,r.oy-S.oy)<(r.R||4.2)+.6){r.got=true;r.m.visible=false;S.rings++;S.hull=Math.min(S.maxHull||100,S.hull+(r.ch?4:8));S.score+=100;S.od=Math.min(100,S.od+(r.ch?6:10));sfx('power',.45,80);F.fovKick=Math.max(F.fovKick||0,3);
  const p=toWorld(r.s,r.ox,r.oy);shockwave(p,r.ch?16:12,r.ch?[2.8,2.1,.6]:[.7,2.6,3.2],.34);
  if(r.ch){const C=r.ch;C.got++;if(C.got===C.n&&!C.broken){S.score+=600;S.od=Math.min(100,S.od+30);S.hull=Math.min(S.maxHull||100,S.hull+10);S.chains=(S.chains||0)+1;banner('¡CADENA ×'+C.n+'!','escudo y sobrecarga',1.4);sfx('charged',.6,100);kick(.25);F.fovKick=Math.max(F.fovKick||0,7);shockwave(p,24,[3.2,2.4,.8],.42);}else if(!C.broken)S.chainPop={t:.7,n:C.got,of:C.n};}
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,q=frame(r.s);S.fx.push({p:p.slice(),v:[ (q.r[0]*Math.cos(a)+q.u[0]*Math.sin(a))*14,(q.r[1]*Math.cos(a)+q.u[1]*Math.sin(a))*14,(q.r[2]*Math.cos(a)+q.u[2]*Math.sin(a))*14],t:0,d:.45,s0:3.4,s1:1,c:[.8,2.4,2.8],a:.9});}}}
 /* cascada: al cruzarla, gotas en la cámara */
 v172Update(prev172);
 /* disparo: solo mientras se mantiene DISPARO */
 S.fireT-=dt;S.muz=Math.max(0,(S.muz||0)-dt);if(F.fireHeld&&S.fireT<=0&&S.roll<=0&&!S.dead){S.fireT=S.odT>0?.065:.1;for(const o of [-1.5,1.5])S.bolts.push({s:S.s+3,ox:S.ox+o,oy:S.oy-.2,life:0});S.muz=.05;sfx('gun',.14,70);}
 for(const b of S.bolts){b.life+=dt;b.s+=330*dt;if(b.ally){b.ox+=b.vox*dt;b.oy+=b.voy*dt;}if(b.life>1.1)b.dead=true;
  for(const e of S.E){if(b.dead||e.gone||e.type==='slit')continue;const R=e.type==='rock'||e.type==='ast'?e.r*.95:e.type==='mine'?2.2:e.type==='boat'?4:e.type==='wd'?2.4:e.type==='sw'?2.6:3.2;
   if(Math.abs(b.s-e.s)<4&&Math.abs(b.ox-e.ox)<R&&Math.abs(b.oy-e.oy)<R*.8){b.dead=true;e.hp--;e.hit=.08;S.fx.push({p:toWorld(b.s,b.ox,b.oy),t:0,d:.12,s0:7,s1:1,c:[1.6,2.4,3],a:1});if(e.hp<=0){const k0=S.kills,p0=S.score,o0=S.od;kill(e);if(b.ally){S.kills=k0;S.score=p0;S.od=o0;bark('ally',16);}}}}
  for(const e of S.E)if(e.type==='slit'&&!b.dead&&Math.abs(b.s-e.s)<3&&Math.abs(b.ox-e.gx)>2.6)b.dead=true;
  for(const k of S.kb)if(k.home&&!k.dead&&!b.dead&&Math.abs(b.s-k.s)<4&&Math.abs(b.ox-k.ox)<2.4&&Math.abs(b.oy-k.oy)<2.4){b.dead=true;k.dead=true;boom(k.s,k.ox,k.oy,false);S.score+=50;}
  const B=S.boss;if(B&&!B.dead&&!B.gone&&!b.dead){for(const p of B.parts){if(p.gone)continue;if(Math.abs(b.s-p.s)<4&&Math.abs(b.ox-p.ox)<p.r&&Math.abs(b.oy-p.oy)<p.r){b.dead=true;partHit(p,b.ally?.35:S.pb?.dmgMult||1);break;}}
   if(!b.dead&&b.s>B.s-34*BSC&&b.s<B.s+34*BSC&&Math.abs(b.ox-B.ox)<6.2*BSC&&Math.abs(b.oy-B.oy)<3.2*BSC){b.dead=true;S.fx.push({p:toWorld(b.s,b.ox,b.oy),t:0,d:.1,s0:4,s1:1,c:[1.6,1.4,1.8],a:.8});}}}
 S.bolts=S.bolts.filter(b=>!b.dead);
 /* misiles propios: mantener para fijar, soltar para lanzar */
 if(F.misHeld&&S.misCd<=0){S.lockT-=dt;if(S.lockT<=0&&S.locks.length<3){S.lockT=.2;const bp=S.boss&&!S.boss.dead&&!S.boss.gone?S.boss.parts.filter(p=>!p.gone&&!p.shield):[];const c=S.E.filter(e=>!e.gone&&e.type!=='slit'&&e.s>S.s+8&&e.s<S.s+260).concat(bp).filter(e=>!S.locks.includes(e)).sort((a,b)=>a.s-b.s)[0];if(c){S.locks.push(c);sfx('lock',.4,60);}}}
 if(!F.misHeld&&S.locks.length){S.locks.forEach((q,i)=>S.mis.push({s:S.s,ox:S.ox,oy:S.oy,q,t:0,ax:(i-(S.locks.length-1)/2)*14+rnd(-4,4),ay:rnd(6,11)}));S.locks=[];S.misCd=1.6;sfx('missile',.6);}
 for(const m of S.mis){m.t+=dt;const q=m.q,k2=Math.min(1,dt*(1.6+m.t*7));const fade=Math.max(0,1-m.t*2.2);m.s=lerp(m.s,q.s,k2)+SPD*dt;m.ox=lerp(m.ox,q.ox,k2)+m.ax*fade*dt;m.oy=lerp(m.oy,q.oy,k2)+m.ay*fade*dt;
  if(Math.abs(m.s-q.s)<3||m.t>1.8){m.dead=true;if(!q.gone){if(q.isPart)partHit(q,6*(S.pb?.dmgMult||1));else{q.hp=0;kill(q);}}}}
 for(const m of S.mis)if(m.dead)misGone(m);
 S.mis=S.mis.filter(m=>!m.dead);S.locks=S.locks.filter(e=>!e.gone);
 /* enemigos */
 for(const e of S.E){if(e.gone)continue;e.t+=dt;e.hit=Math.max(0,e.hit-dt);e.ph+=dt;const d=e.s-S.s;
  if(e.type==='head'){e.s+=e.vs*dt;e.ox+=Math.sin(e.ph*1.3)*3*dt;e.fire-=dt;if(e.fire<=0&&d>50&&d<230){e.fire=rnd(1.4,2.2);shoot(e,90);}
   if(Math.abs(d)<3&&Math.abs(e.ox-S.ox)<3.5&&Math.abs(e.oy-S.oy)<3){hurt(14,'¡CHOQUE!');e.hp=0;kill(e);}if(d<-30)e.gone=true;}
  else if(e.type==='esc'){if(e.t<e.stay){if(d<62)e.vs=SPD+55*(1-d/62)+4;else e.vs=lerp(e.vs,SPD,dt*3);e.ox=lerp(e.ox,e.side*6+Math.sin(e.ph*.9)*7,dt*1.5);e.oy=lerp(e.oy,3+Math.sin(e.ph*1.4)*3,dt*1.5);}
   else e.vs+=40*dt;e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>25&&e.t<e.stay){e.fire=e.laser?rnd(2.2,2.8):rnd(1.2,1.8);if(e.laser)S.beams.push({e,ox:S.ox,oy:S.oy,t:0,w:.95});else shoot(e,70);}
   if(d>500)e.gone=true;}
  else if(e.type==='boat'){e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>40&&d<220){e.fire=rnd(1.1,1.7);shoot(e,60,1);}if(d<-30)e.gone=true;}
  else if(e.type==='wd'){if(!e.act&&d<120){e.act=true;e.vs=SPD*.8;}if(e.act){e.ox=lerp(e.ox,e.side*rnd(4,9),dt*.9);e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>18){e.fire=rnd(1.2,1.8);shoot(e,75);}}if(d<-25)e.gone=true;}
  else if(e.type==='rock'){if(!e.fall&&d<135){e.fall=true;sfx('bossWarn',.25,400);}if(e.fall){e.ox+=e.vox*dt;e.oy+=e.voy*dt;e.voy-=6*dt;e.mesh.rotation.x+=dt*1.3;e.mesh.rotation.z+=dt*.8;}
   if(Math.abs(d)<e.r&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<e.r+1.6)hurt(22,'¡ROCA!',true);if(d<-20||e.oy<-40)e.gone=true;}
  else if(e.type==='cf'){e.s+=e.vs*dt;if(e.rise){e.oy=lerp(e.oy,e.ty,dt*1.8);if(Math.abs(e.oy-e.ty)<1){e.rise=false;e.vs=SPD*.35;}}e.fire-=dt;if(!e.rise&&e.fire<=0&&d>40){e.fire=rnd(1.3,2);shoot(e,80);}if(d<-30)e.gone=true;}
  else if(e.type==='ast'){e.ox+=e.vox*dt;e.oy+=e.voy*dt;e.mesh.rotation.x+=e.spx*dt;e.mesh.rotation.y+=e.spy*dt;
   if(Math.abs(d)<e.r+1&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<e.r+1.4){hurt(18,'¡ASTEROIDE!',true);e.hp=0;kill(e);}if(d<-25)e.gone=true;}
  else if(e.type==='sw'){const u=clamp(e.t/3.4,0,1);e.ox=e.side*lerp(24,-24,smooth(u));e.oy+=Math.cos(e.t*2.6+e.k)*2.4*dt;e.s+=e.vs*dt;e.fire-=dt;if(e.fire<=0&&d>40){e.fire=rnd(2,3.4);shoot(e,70);}
   if(Math.abs(d)<2.6&&Math.abs(e.ox-S.ox)<2.6&&Math.abs(e.oy-S.oy)<2.4){hurt(10,'¡CHOQUE!');e.hp=0;kill(e);}if(e.t>3.6||d<-20)e.gone=true;}
  else if(e.type==='mine'){e.s+=e.vs*dt;if(d<150){e.ox=lerp(e.ox,S.ox,Math.min(1,dt*.9));e.oy=lerp(e.oy,S.oy,Math.min(1,dt*.9));e.vs=-14;}e.mesh.rotation.y+=dt*2;
   if(Math.abs(d)<2.6&&Math.hypot(e.ox-S.ox,e.oy-S.oy)<2.8&&!S.dead){hurt(16,'¡MINA!');e.hp=0;kill(e);}if(d<-20)e.gone=true;}
  else if(e.type==='slit'){if(!e.passed&&d<0){e.passed=true;const off=Math.abs(S.ox-e.gx);if(S.roll>0?off>1.9:off>.9)hurt(S.roll>0||off<2.6?14:24,'¡RENDIJA!',true);}if(d<-60){F.sc.remove(e.mesh);e.gone=true;}}}
 for(const e of S.E)if(e.gone&&e.mesh&&e.type!=='slit'){F.sc.remove(e.mesh);e.mesh=null;}S.E=S.E.filter(e=>!e.gone);
 /* balas, misiles enemigos, láseres y rayos */
 for(const b of S.kb){b.t+=dt;if(b.home){const k3=Math.min(1,dt*(b.t<1.2?1.6:.5));b.ox=lerp(b.ox,S.ox,k3)+(b.wx||0)*Math.max(0,1-b.t*1.5)*dt;b.oy=lerp(b.oy,S.oy,k3)+(b.wy||0)*Math.max(0,1-b.t*1.5)*dt;}
  b.s+=(b.vs+SPD)*dt;b.ox+=(b.vox||0)*dt;b.oy+=(b.voy||0)*dt;if(b.t>5||b.s<S.s-12)b.dead=true;
  if(!b.dead&&Math.abs(b.s-S.s)<(b.home?2.6:1.8)&&Math.abs(b.ox-S.ox)<(b.home?2.4:1.7)&&Math.abs(b.oy-S.oy)<(b.home?2.4:1.6)){b.dead=true;hurt(b.home?18:8);if(b.home)boom(b.s,b.ox,b.oy,false);}
  else if(!b.dead&&!b.grazed&&!S.dead&&Math.abs(b.s-S.s)<3.5&&Math.hypot(b.ox-S.ox,b.oy-S.oy)<4.6){b.grazed=true;const gm=S.pb?.grazeMult||1;S.score+=Math.round(50*gm);S.od=Math.min(100,S.od+6*gm);sfx('parry',.18,140);const gp=toWorld(S.s,lerp(S.ox,b.ox,.5),lerp(S.oy,b.oy,.5));for(let i=0;i<5;i++)S.fx.push({p:gp.slice(),v:[rnd(-8,8),rnd(-8,8),rnd(-4,4)],t:0,d:.26,s0:3,s1:.6,c:[.9,3,3.6],a:1});}}
 for(const b of S.kb)if(b.dead&&b.home)misGone(b);
 S.kb=S.kb.filter(b=>!b.dead);
 for(const z of S.beams){z.t+=dt;if(z.t<z.w&&!z.e.gone){z.ox=lerp(z.ox,S.ox,dt*.8);z.oy=lerp(z.oy,S.oy,dt*.8);}if(z.t>=z.w&&!z.hitd){z.hitd=true;sfx('charged',.5,100);if(Math.abs(z.ox-S.ox)<2.2&&Math.abs(z.oy-S.oy)<2.2)hurt(14,'¡LÁSER!');}if(z.t>z.w+.28||z.e.gone&&z.t<z.w)z.dead=true;}
 S.beams=S.beams.filter(z=>!z.dead);
 if(!F.run172&&((S.sec==='climb'&&S.s>4880)||(S.sec==='above'&&S.s<6900))){S.lightT-=dt;if(S.lightT<=0){S.lightT=S.sec==='climb'?rnd(1.6,2.4):rnd(2.6,3.6);S.bolt.push({s:S.s+SPD*1.15,ox:clamp(S.ox+rnd(-4,4),-OXR,OXR),t:0,w:1.15});}}
 for(const l of S.bolt){l.t+=dt;if(l.t>=l.w&&!l.hitd){l.hitd=true;S.white=Math.max(S.white,.35);kick(.3);sfx('explodeBig',.35,200);if(Math.abs(l.ox-S.ox)<3.4&&Math.abs(l.s-S.s)<8)hurt(15,'¡RAYO!');}if(l.t>l.w+.3)l.dead=true;}
 S.bolt=S.bolt.filter(l=>!l.dead);
 /* partículas, ondas y escombros 3D */
 for(const L of [S.fx,S.sm]){for(const p of L){p.t+=dt;if(p.v){p.p[0]+=p.v[0]*dt;p.p[1]+=p.v[1]*dt;p.p[2]+=p.v[2]*dt;if(L===S.fx)p.v[1]-=9*dt;}}}
 if(S.xp){for(const x of S.xp)x.t+=dt;S.xp=S.xp.filter(x=>x.t<x.d);if(S.xp.length>64)S.xp.splice(0,S.xp.length-64);}
 if(S.sw){for(const x of S.sw)x.t+=dt;S.sw=S.sw.filter(x=>x.t<x.d);if(S.sw.length>18)S.sw.splice(0,S.sw.length-18);}
 if(S.deb){for(const d of S.deb){d.t+=dt;d.p[0]+=d.v[0]*dt;d.p[1]+=d.v[1]*dt;d.p[2]+=d.v[2]*dt;d.v[1]-=16*dt;d.rx+=d.vx*dt;d.ry+=d.vy*dt;}S.deb=S.deb.filter(d=>d.t<d.d);}
 S.fx=S.fx.filter(p=>p.t<p.d);if(S.fx.length>240)S.fx.splice(0,S.fx.length-240);S.sm=S.sm.filter(p=>p.t<p.d);if(S.sm.length>220)S.sm.splice(0,S.sm.length-220);
 updateWings(dt);updateBoss(dt);if(S.fleet)for(const f of S.fleet)f.s+=SPD*.82*dt;
 if(S.sweep){const w=S.sweep;w.t+=dt;if(w.t>=w.w){const k=(w.t-w.w)/w.dur;w.ox=lerp(-w.dir*19,w.dir*19,clamp(k,0,1));
   if(!w.hit&&Math.abs(w.ox-S.ox)<1.9){w.hit=true;hurt(16,'¡BARRIDO!');}if(k>=1)S.sweep=null;}}
 if(S.pulseRings&&S.pulseRings.length){for(const pr of S.pulseRings){pr.t+=dt;pr.s+=pr.vs*dt;pr.r+=pr.vr*dt;
   if(!pr.hit&&!pr.ev&&!S.dead&&Math.abs(pr.s-S.s)<2.6){if(S.roll>0){pr.ev=true;S.dodges++;S.slow=.42;S.od=Math.min(100,S.od+18);banner('¡PULSO EVADIDO!','',.9);sfx('parry',.7,90);}
    else{const dd=Math.hypot(S.ox-pr.ox,S.oy-pr.oy);if(Math.abs(dd-pr.r)<2.8){pr.hit=true;hurt(14,'¡PULSO!');}}}}
  S.pulseRings=S.pulseRings.filter(pr=>pr.s>S.s-14&&pr.t<4.5);}
 if(S.od>=100&&S.odT<=0){S.od=0;S.odT=6;F.fovKick=Math.max(F.fovKick||0,9);shockwave(toWorld(S.s,S.ox,S.oy),22,[.6,2.8,3.6],.45);banner('OVERDRIVE','cadencia doble',1.3);sfx('power',.6);}
 if(S.done){S.endT-=raw;if(S.endT<=0)end(!S.fail);}}
function shoot(e,sp){const d=Math.max(20,e.s-S.s),tt=Math.max(.4,d/(sp+SPD-e.vs));
 S.kb.push({s:e.s-2,ox:e.ox,oy:e.oy,vs:e.vs-SPD-sp,vox:(S.ox-e.ox)/tt,voy:(S.oy-e.oy)/tt,t:0});sfx('gun',.18,90);}

/* ---------- ambientes por tramo ---------- */
const ENV={sea:{fog:'#c48e96',fn:260,ff:1950,deep:[.018,.065,.13],shal:[.048,.20,.26],sun:'#ffd0a0',si:2.1,hs:'#b8a8ff',hg:'#2f3a4e',hi:.68},
 canyon:{fog:'#8aa2ac',fn:70,ff:640,deep:[.01,.09,.1],shal:[.04,.34,.32],sun:'#ffe0c0',si:1.6,hs:'#a8c8ff',hg:'#304a40',hi:.85},
 cloud:{fog:'#d6c4c8',fn:8,ff:190},space:{fog:'#06070e',fn:900,ff:7000,deep:[.03,.025,.07],shal:[.12,.08,.16],sun:'#fff4ea',si:2.8,hs:'#4a5a88',hg:'#0a0a14',hi:.45},above:{fog:'#c9a2a4',fn:300,ff:1900,deep:[.03,.025,.07],shal:[.12,.08,.16],sun:'#ffd2a8',si:2.1,hs:'#c8b8ff',hg:'#a08088',hi:.9}};
const C3=c=>new T.Color(c);
let tV,tV2,tV3,tQ,tC1,tC2,tC3,tC4,tC5;
function envAt(s,y){const a=s<CANYON0-120?ENV.sea:s<CANYON0?mixE(ENV.sea,ENV.canyon,(s-(CANYON0-120))/120):s<CANYON1?ENV.canyon:s<CANYON1+200?mixE(ENV.canyon,ENV.above,(s-CANYON1)/200):s<7000?ENV.above:s<7700?mixE(ENV.above,ENV.space,(s-7000)/700):ENV.space;
 const inC=smooth(clamp((y-CLOUD_BOT)/25,0,1))*(1-smooth(clamp((y-(CLOUD_TOP-12))/24,0,1)));return{e:a,inC};}
function mixE(a,b,t){t=smooth(clamp(t,0,1));const o={};for(const k in a){const va=a[k],vb=b[k]===undefined?va:b[k];
 if(typeof va==='number')o[k]=lerp(va,vb,t);else if(Array.isArray(va))o[k]=va.map((x,i)=>lerp(x,vb[i],t));else{const c=C3(va).lerp(C3(vb),t);o[k]='#'+c.getHexString();}}return o;}
const SUNLON=-.503,SUNEL=.08;
function render(dt){if(!tV){tV=new T.Vector3();tV2=new T.Vector3();tV3=new T.Vector3();tQ=new T.Quaternion();tC1=new T.Color(0x9fcddd);tC2=new T.Color(0x344557);tC3=new T.Color(0xffbf7c);tC4=new T.Color(0x476367);tC5=new T.Color();}
 const t=S.t,cam=F.cam;
 /* nave */
 const sp=shipPos(),q=frame(S.s);S.ship.position.set(sp[0],sp[1],sp[2]);S.ship.up.set(q.u[0],q.u[1],q.u[2]);tV.set(sp[0]+q.f[0],sp[1]+q.f[1],sp[2]+q.f[2]);S.ship.lookAt(tV);
 let bank=clamp(-S.vox*.028,-.85,.85);if(S.roll>0)bank=(1-S.roll/.5)*Math.PI*2*S.rollDir;S.ship.rotateZ(bank);S.ship.rotateX(clamp(-S.voy*.03,-.35,.35));
 S.ship.visible=!S.dead&&(document.body.classList.contains('abfz')||!(S.inv>0&&S.roll<=0&&Math.floor(t*16)%2&&S.inv<2));
 for(const f of S.ship.flames){const pulse=.94+.14*Math.sin(t*29+f.position.x*1.3);f.scale.set(V171.on?.94:1,V171.on?.94:1,(S.odT>0?1.5:1.05)*pulse*(V171.on?.88:1));f.material.opacity=V171.on?.62:.72;}
 /* alerones y aura Fresnel de escudo/overdrive */
 const elevList=S.ship.elevons;
 if(elevList&&elevList.length===2){elevList[0].rotation.x=clamp(S.voy*.04-S.vox*.025,-.45,.45);elevList[1].rotation.x=clamp(S.voy*.04+S.vox*.025,-.45,.45);}
 if(!W.shipAura){const aMat=new T.ShaderMaterial({uniforms:{uT:{value:0},uCol:{value:new T.Color(.4,2.4,3.4)},uA:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
  vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uT,uA;uniform vec3 uCol;varying vec3 vN,vV;void main(){float f=pow(max(1.-abs(dot(vN,vV)),1e-4),2.5);float p=.75+.25*sin(vN.y*12.+uT*10.);gl_FragColor=vec4(uCol*f*1.8*p,f*uA);}'});
  W.shipAura=new T.Mesh(new T.SphereGeometry(5.6,18,14).scale(1.18,.48,1.08),aMat);W.shipAura.renderOrder=6;S.ship.add(W.shipAura);}
 {const au=W.shipAura.material.uniforms;const aVal=S.odT>0?.65:S.roll>0?.75:(S.inv>0&&S.inv<1.6?.45:0);
  W.shipAura.visible=aVal>.02&&S.ship.visible;au.uT.value=t;au.uA.value=aVal;au.uCol.value.setRGB(S.odT>0?.5:S.roll>0?.3:1.4,S.odT>0?2.6:S.roll>0?2.8:2.2,S.odT>0?3.6:S.roll>0?3.6:3.2);}
 S.ship.updateMatrixWorld(true);
 /* cámara: detrás y algo por encima, con retraso, alabeo, temblor y FOV kick */
 const reveal=smooth(clamp((S.s-4502)/32,0,1))*(1-smooth(clamp((S.s-4559)/50,0,1)));
 const cb=toWorld(S.s-12-reveal*3.2,S.ox*.8,S.oy*.74+3.1+reveal*.52),cl=toWorld(S.s+28+reveal*6,S.ox*.45,S.oy*.45+1.4+reveal*.8);
 if(!F.camI){cam.position.set(cb[0],cb[1],cb[2]);F.camI=1;}const k=1-Math.exp(-dt*7.5);cam.position.x=lerp(cam.position.x,cb[0],k);cam.position.y=lerp(cam.position.y,cb[1],k);cam.position.z=lerp(cam.position.z,cb[2],k);
 const q2=frame(S.s+20),curv=(q2.q.h-q.q.h);const roll=clamp(-S.vox*.007-curv*2.4,-.5,.5);F.camRoll=lerp(F.camRoll||0,roll,1-Math.exp(-dt*4));
 tV.set(q.u[0],q.u[1],q.u[2]);tV2.set(q.f[0],q.f[1],q.f[2]);tV.applyAxisAngle(tV2,F.camRoll);cam.up.copy(tV);const tr=S.trauma*S.trauma;
 cam.lookAt(cl[0]+Math.sin(t*41)*tr*1.6,cl[1]+Math.sin(t*37)*tr*1.6,cl[2]+Math.cos(t*43)*tr*1.6);
 F.fovKick=lerp(F.fovKick||0,0,1-Math.exp(-dt*6));
 const fov=62+4.0*reveal+(S.odT>0?6:0)+(S.slow>0?-4:0)+(F.fovKick||0);if(Math.abs(cam.fov-fov)>.05){cam.fov=lerp(cam.fov,fov,1-Math.exp(-dt*7));cam.updateProjectionMatrix();}
 if(F.inspect173||F.review174&&A175.detail){
  const pos=toWorld(S.s-(W173.view?3.7:8.5),W173.view?4.7:6.4,W173.view?10:4.7);
  cam.position.set(...pos);cam.up.set(...q.u);
  cam.lookAt(sp[0],sp[1]+.26,sp[2]);cam.fov=F.review174?50:W173.view?46:49;cam.updateProjectionMatrix();
 }
 cam.updateMatrixWorld(true);
 /* ambiente */
 const cy=cam.position.y,E=envAt(S.s,cy),e=E.e;const fogC=C3(e.fog);if(E.inC>0)fogC.lerp(C3(ENV.cloud.fog),E.inC);
 F.sc.fog.color.copy(fogC);F.sc.fog.near=lerp(e.fn,ENV.cloud.fn,E.inC);F.sc.fog.far=lerp(e.ff,ENV.cloud.ff,E.inC);
 W.sun.color.set(e.sun);W.sun.intensity=e.si;W.hemi.color.set(e.hs);W.hemi.groundColor.set(e.hg);W.hemi.intensity=e.hi;
 const sd=tV.set(Math.sin(SUNLON)*Math.cos(SUNEL),Math.sin(SUNEL),Math.cos(SUNLON)*Math.cos(SUNEL));
 W.sun.position.set(sp[0]+sd.x*100,sp[1]+60,sp[2]+sd.z*100);W.sun.target.position.set(sp[0],sp[1],sp[2]);
 let sa='sunset',sb='clouds',skyM=smooth(clamp((S.s-(CANYON1+80))/600,0,1));if(S.s>7100&&S.s<=9600){sa='clouds';sb='orbit';skyM=smooth(clamp((S.s-7100)/700,0,1));}else if(S.s>9600){sa='orbit';sb='nebula';skyM=smooth(clamp((S.s-9600)/1000,0,1));}
 if(W.skyPair!==sa+sb){W.skyPair=sa+sb;setSky(sa,sb,skyM);}
 for(const u of W.skyU){u.mAB.value=skyM;u.sunDir.value.copy(sd);u.sunCol.value.set(1.6,1.15,.8);}
 W.seaU.deep.value.set(...e.deep);W.seaU.shal.value.set(...e.shal);W.seaU.time.value=t;W.seaU.camP.value.copy(cam.position);W.seaU.glit.value=S.s<CANYON0?1.15:.55;
 W.sea.position.set(Math.round(cam.position.x/4)*4,0,Math.round(cam.position.z/4)*4);W.sea.visible=cy<CLOUD_TOP+4;
 if(W.surfMat){W.surfMat.uniforms.time.value=t;W.surfMat.uniforms.sunCol.value.set(1.15,.9,.75);W.surfMat.uniforms.fogC.value.copy(fogC);W.surfMat.uniforms.fogD.value=1/Math.max(400,F.sc.fog.far*.55);}
 if(W.horizonRange){W.horizonRange.position.set(cam.position.x,0,cam.position.z);W.horizonRange.visible=S.s<CANYON0+600&&cy<CLOUD_TOP+4;}
 const cfa=1-smooth(clamp((S.s-7150)/380,0,1));W.cfU.alpha.value=cfa;W.cfloor.position.set(cam.position.x,CLOUD_TOP,cam.position.z);W.cfloor.visible=cy>CLOUD_TOP-30&&cfa>.01;W.puffs.visible=S.s<7700;W.belt.visible=S.s>BELT0-900;W.cfU.time.value=t;W.cfU.camP.value.copy(cam.position);
 W.sky.position.copy(cam.position);
 const cR=tV2.setFromMatrixColumn(cam.matrixWorld,0),cU=tV3.setFromMatrixColumn(cam.matrixWorld,1);
 for(const u of W.puffU){u.cR.value.copy(cR);u.cU.value.copy(cU);u.camP.value.copy(cam.position);u.fogC.value.set(fogC.r,fogC.g,fogC.b);}
 if(W.puffMistU)for(const u of W.puffMistU){u.cR.value.copy(cR);u.cU.value.copy(cU);u.camP.value.copy(cam.position);u.fogC.value.set(fogC.r,fogC.g,fogC.b);}
 v174Frame(sp,sd);v175Frame();v178Frame();phaseBanksFrame();if(F.full176){phaseAtmoFrame(W.hero174?.on);phaseOrbitFrame(W.hero174?.on);}W.falls.uniforms.time.value=t;W.canyon.visible=S.s>CANYON0-1200&&S.s<CANYON1+950;v171Frame();
 if(!F.run172)for(const r of W.rings)if(!r.got){r.m.visible=Math.abs(r.s-S.s)<900&&r.s>S.s-6;r.m.rotateZ(dt*1.2);
  if(r.ch&&!r.ch.broken){const on=r.ch.rings.find(q=>!q.got&&!q.miss)===r;r.m.material=on?W.ringGold:W.ringMat;r.m.scale.setScalar(on?1+.1*Math.sin(t*9):1);}
  if(r.disc)r.disc.visible=!r.miss&&!(r.ch&&r.ch.broken)&&r.s-S.s>18;}
 for(const u of W.puffU){const ok=!!W.cloudS.ok;u.pt.value=ok?1:0;u.tx.value=ok?W.cloudS:W.puff;}
 /* enemigos */
 const D=W.gD,M=W.gS;D.i=0;M.i=0;
 if(!W._vfx){
  const bm=new T.Matrix4(),bGeo=new T.BoxGeometry(.22,.22,6.2);
  const boltM=new T.InstancedMesh(bGeo,new T.MeshBasicMaterial({color:new T.Color(1.8,3.6,5),transparent:true,opacity:.92,blending:T.AdditiveBlending,depthWrite:false,fog:false}),180);boltM.count=0;boltM.frustumCulled=false;boltM.renderOrder=8;F.sc.add(boltM);
  const kbGeo=new T.OctahedronGeometry(.82,0);
  const kbM=new T.InstancedMesh(kbGeo,new T.MeshBasicMaterial({color:new T.Color(4,.7,2.8),transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,fog:false}),160);kbM.count=0;kbM.frustumCulled=false;kbM.renderOrder=8;F.sc.add(kbM);
  const debM=new T.InstancedMesh(new T.OctahedronGeometry(.65,0),new T.MeshToonMaterial({color:0xffffff,gradientMap:grad3()}),96);debM.instanceColor=new T.InstancedBufferAttribute(new Float32Array(288),3);debM.count=0;debM.frustumCulled=false;F.sc.add(debM);
  const lockG=new T.Group(),lockMat=new T.MeshBasicMaterial({color:new T.Color(4,.6,.45),transparent:true,opacity:.92,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});
  const lockR=new T.TorusGeometry(3.2,.14,6,4),lockIn=new T.TorusGeometry(2.15,.08,6,4);
  const locks=[];for(let i=0;i<3;i++){const g=new T.Group();const a=new T.Mesh(lockR,lockMat),b=new T.Mesh(lockIn,lockMat);b.rotation.z=Math.PI/4;g.add(a,b);g.visible=false;g.renderOrder=9;lockG.add(g);locks.push(g);}F.sc.add(lockG);
  const swPool=[];const swGeo=new T.PlaneGeometry(1,1);
  for(let i=0;i<18;i++){const sm=new T.Mesh(swGeo,new T.MeshBasicMaterial({map:W.swTex,color:new T.Color(2,2,2),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));sm.visible=false;sm.renderOrder=8;F.sc.add(sm);swPool.push(sm);}
  W._vfx={bm,boltM,kbM,debM,locks,swPool,eu:new T.Euler(),qq:new T.Quaternion(),sc:new T.Vector3(),pos:new T.Vector3()};
 }
 const VX=W._vfx;
 for(const e2 of S.E){if(!e2.mesh||e2.type==='slit')continue;const p=toWorld(e2.s,e2.ox,e2.oy),fq=frame(e2.s);e2.mesh.position.set(p[0],p[1],p[2]);
  if(e2.type==='rock'){if(e2.fall)D.add(p[0],p[1],p[2],[2.4,.5,.3],.35+.25*Math.sin(t*14),e2.r*2.4);continue;}
  e2.mesh.up.set(fq.u[0],fq.u[1],fq.u[2]);
  if(e2.type==='head'||e2.type==='cf'||e2.type==='wd')e2.mesh.lookAt(sp[0],sp[1],sp[2]);else if(e2.type==='boat'){e2.mesh.up.set(0,1,0);e2.mesh.lookAt(p[0]+fq.f[0],p[1],p[2]+fq.f[2]);}
  else{e2.mesh.lookAt(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);e2.mesh.rotateZ(Math.sin(e2.ph*.9)*.5);}
  if(e2.mesh.userData.gyro){if(e2.type==='wd'){e2.mesh.userData.gyro.rotation.x=t*3.2;e2.mesh.userData.gyro.rotation.y=t*2.1;}else if(e2.type==='mine'){const ps=1+.18*Math.sin(t*12+e2.ph);e2.mesh.userData.gyro.scale.setScalar(ps);}}
  const bs=e2.mesh.userData.baseScale||1;e2.mesh.scale.setScalar(bs*(e2.hit>0?1.12:1));
  if(e2.hit>0&&!e2.mesh.userData.flashed){if(!W._hitFlashMat)W._hitFlashMat=new T.MeshBasicMaterial({color:new T.Color(2.2,2.0,2.4)});e2.mesh.userData.flashed=true;e2.mesh.traverse(o=>{if(o.isMesh&&o.material&&(o.material.isMeshToonMaterial||o.material.isMeshStandardMaterial)){if(!o.userData._origMat)o.userData._origMat=o.material;o.material=W._hitFlashMat;}});}
  else if(e2.hit<=0&&e2.mesh.userData.flashed){e2.mesh.userData.flashed=false;e2.mesh.traverse(o=>{if(o.isMesh&&o.userData._origMat){o.material=o.userData._origMat;}});}
  if(e2.type==='ast')continue;
  D.add(p[0],p[1]+.4,p[2],e2.type==='wd'||e2.type==='mine'?[3.4,.35,.4]:[2.6,.4,1.8],e2.type==='mine'?(Math.sin(t*10+e2.ph)>0?1:.2):.55+.3*Math.sin(t*9+e2.ph),e2.type==='boat'?3:e2.type==='mine'?3.4:2.6);
  if(e2.type==='esc'){e2.mesh.updateMatrixWorld();tV.set(0,0,-3).applyMatrix4(e2.mesh.matrixWorld);D.add(tV.x,tV.y,tV.z,[2,.6,2.2],.9,3.2);}}
 /* retículas 3D rotatorias para objetivos fijados */
 for(let i=0;i<VX.locks.length;i++){const lk=VX.locks[i],tgt=S.locks[i];if(!tgt||tgt.gone){lk.visible=false;continue;}
  const lp=toWorld(tgt.s,tgt.ox,tgt.oy);lk.visible=true;lk.position.set(lp[0],lp[1],lp[2]);lk.lookAt(cam.position);lk.rotation.z=t*3.8+i*1.1;const lsc=tgt.isPart?1.25:.95+.12*Math.sin(t*14);lk.scale.setScalar(lsc);}
 /* motores y estelas de punta de ala */
 if(S.ship.visible){for(const n of S.ship.noz){tV.copy(n);S.ship.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[1,1.9,3.6],V171.on?.62:.75,(S.odT>0?2.1:1.5)*(V171.on?.88:1));}
  for(let i=0;i<2&&dt>0;i++){tV.copy(S.ship.tips[i]);S.ship.localToWorld(tV);S.trail[i].unshift([tV.x,tV.y,tV.z]);if(S.trail[i].length>26)S.trail[i].pop();}}
 trails();drawWings(D,q);
 /* disparos 3D instanciados (trazadoras de plasma y orbes giratorios enemigos) */
 let bn=0;for(const b of S.bolts){const p=toWorld(b.s,b.ox,b.oy),p2=toWorld(b.s-5,b.ox,b.oy);
  if(bn<180){VX.pos.set(p[0],p[1],p[2]);tV.set(p2[0],p2[1],p2[2]);VX.bm.lookAt(tV,VX.pos,q.u);VX.bm.setPosition(VX.pos);VX.bm.scale(VX.sc.set(S.odT>0?1.35:1,S.odT>0?1.35:1,1));VX.boltM.setMatrixAt(bn++,VX.bm);}
  D.add(p[0],p[1],p[2],[1.4,2.8,4],.7,1.4);}
 VX.boltM.count=bn;VX.boltM.instanceMatrix.needsUpdate=true;
 F.frameId=(F.frameId||0)+1;
 for(const m of S.mis){const p=toWorld(m.s,m.ox,m.oy);misDraw(m,p,W.misP,[.9,.96,1],.7,.45);D.add(p[0],p[1],p[2],[2.4,2,1.4],.9,2.4);}
 if(S.muz>0&&S.ship.visible)for(const x of [-1.5,1.5]){const p=toWorld(S.s+4.5,S.ox+x,S.oy-.2);D.add(p[0],p[1],p[2],[2.6,2.6,3],.9,2.6);}
 let kn=0;for(const b of S.kb){const p=toWorld(b.s,b.ox,b.oy);
  if(b.home){misDraw(b,p,W.misE,[1,.78,.62],.55,.55);D.add(p[0],p[1],p[2],[3,1.4,.5],1,4+Math.sin(t*30)*1.2);}
  else{if(kn<160){VX.eu.set(t*6+b.t*4,t*8+b.t*3,0);VX.qq.setFromEuler(VX.eu);const scb=.9+.22*Math.sin(t*22+b.t*9);VX.bm.compose(VX.pos.set(p[0],p[1],p[2]),VX.qq,VX.sc.set(scb,scb,scb*1.6));VX.kbM.setMatrixAt(kn++,VX.bm);}
   D.add(p[0],p[1],p[2],[3.2,.5,2.4],.85,3.8);D.add(p[0],p[1],p[2],[3,2.6,3],.8,1.2);}}
 VX.kbM.count=kn;VX.kbM.instanceMatrix.needsUpdate=true;
 /* escombros 3D */
 let dn=0;if(S.deb)for(const d of S.deb){if(dn>=96)break;const lk=Math.max(0,1-d.t/d.d)*d.sz;VX.eu.set(d.rx,d.ry,d.rx*.5);VX.qq.setFromEuler(VX.eu);VX.bm.compose(VX.pos.set(d.p[0],d.p[1],d.p[2]),VX.qq,VX.sc.set(lk,lk*.7,lk*1.2));VX.debM.setMatrixAt(dn,VX.bm);VX.debM.setColorAt(dn++,d.c);}
 VX.debM.count=dn;VX.debM.instanceMatrix.needsUpdate=true;if(VX.debM.instanceColor)VX.debM.instanceColor.needsUpdate=true;
 /* ondas expansivas aditivas (vfx-shockwave.jpg) */
 for(let i=0;i<VX.swPool.length;i++){const sm=VX.swPool[i],sw=S.sw&&S.sw[i];if(!sw){sm.visible=false;continue;}
  const k2=clamp(sw.t/sw.d,0,1),e2=1-Math.pow(1-k2,3);sm.visible=true;sm.position.set(sw.p[0],sw.p[1],sw.p[2]);sm.lookAt(cam.position);sm.rotation.z=sw.rot+k2*.6;
  sm.scale.setScalar(sw.sz*(.15+e2*1.15));sm.material.opacity=(1-k2)*.92;sm.material.color.setRGB(sw.c[0],sw.c[1],sw.c[2]);}
 lines();bossRender(D);
 for(const M of W.misSet||[])if(M.userData.f!==F.frameId){F.sc.remove(M);W.misSet.delete(M);}
 smokeTrails();
 if(!W.xp)W.xp=XPool(120);W.xp.i=0;if(S.xp&&W.xpT.ok)for(const x of S.xp){if(x.t<0)continue;const k2=x.t/x.d;W.xp.add(x.p[0],x.p[1],x.p[2],Math.min(3,Math.floor(k2*4)),x.rot,1.5-k2*.6,k2>.8?(1-k2)*5:1,x.sz*(.7+k2*.6));}W.xp.flush();
 for(const p of S.fx){const k2=p.t/p.d;D.add(p.p[0],p.p[1],p.p[2],p.c,p.a*.8*(1-k2),lerp(p.s0,p.s1,k2)*.85);}
 for(const p of S.sm){const k2=p.t/p.d;M.add(p.p[0],p.p[1],p.p[2],p.c,p.a*(1-k2)*Math.min(1,k2*6),lerp(p.s0,p.s1,k2));}
 /* espuma al volar rasante sobre el agua y estela de lanchas */
 if(dt>0&&S.ship.visible&&sp[1]<6.5&&S.sec==='sea'&&Math.random()<.72){
  const kLow=1-clamp((sp[1]-1)/5.5,0,1);
  for(const sd2 of [-1,1]){const b=toWorld(S.s-rnd(4,7),S.ox+sd2*rnd(1.2,2.8),0);S.sm.push({p:[b[0],.25,b[2]],v:[sd2*rnd(2.5,5.5),rnd(1.8,4.8)*(.6+kLow*.8),rnd(-2,2)],t:0,d:rnd(.45,.85),s0:1.2,s1:rnd(3.2,5.2),c:[1.15,1.25,1.35],a:.42+.28*kLow});}
 }
 if(dt>0&&S.sec==='sea'){for(const e of S.E){if(!e.gone&&e.type==='boat'&&e.mesh&&Math.random()<.55){const ep=e.mesh.position;S.sm.push({p:[ep.x+rnd(-1.5,1.5),.25,ep.z+rnd(-1.5,1.5)],v:[rnd(-2.2,2.2),rnd(1.2,2.8),rnd(-2.2,2.2)],t:0,d:rnd(.7,1.2),s0:1.8,s1:rnd(5.5,8.5),c:[1.1,1.25,1.32],a:.45});}}}
 D.flush();M.flush();
 speedLines(dt,E.inC);
 /* posprocesado */
 const c=F.P.comp.uniforms;c.white.value=Math.max(S.white,E.inC*.08);c.flash.value.set(S.flashC[0],S.flashC[1],S.flashC[2],S.flash);c.ab.value=S.slow>0?.012:S.trauma*.008;
 v170Tick();v172Frame();if(F.dbg==='nopost'){F.ren.setRenderTarget(null);F.ren.render(F.sc,F.cam);}else postRender();drops();}
/* cintas de las puntas de ala (vórtices) */
function trails(){if(!W.tr){W.tr=[];for(let i=0;i<2;i++){const n=34,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*2*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*2*4),4).setUsage(T.DynamicDrawUsage));const idx=[];for(let j=0;j<n-1;j++){idx.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);}g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=6;F.sc.add(m);W.tr.push(m);}}
 const cp=F.cam.position,str=.35+Math.min(.65,Math.abs(S.vox)*.03+(S.roll>0?.6:0));
 for(let i=0;i<2;i++){const L=S.trail[i],g=W.tr[i].geometry,P=g.attributes.position.array,C=g.attributes.color.array;const n=L.length;
  for(let j=0;j<34;j++){if(j>=26){P.fill(0,j*6,j*6+6);C.fill(0,j*8,j*8+8);continue;}const a=L[Math.min(j,n-1)]||[0,0,0],b=L[Math.min(j+1,n-1)]||a;let dx=a[0]-b[0],dy=a[1]-b[1],dz=a[2]-b[2];const vx=a[0]-cp.x,vy=a[1]-cp.y,vz=a[2]-cp.z;
   let px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx;const l=Math.hypot(px,py,pz)||1;const w=.035*(1-j/34)+.008;px*=w/l;py*=w/l;pz*=w/l;
   P.set([a[0]+px,a[1]+py,a[2]+pz,a[0]-px,a[1]-py,a[2]-pz],j*6);const al=j<n?str*.5*(1-j/34)*(j<2?j/2:1):0;C.set([1.3,1.4,1.6,al,1.3,1.4,1.6,al],j*8);}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;W.tr[i].visible=S.ship.visible;}}
/* líneas: aviso de láser, haz, columnas de rayo */
function lines(){if(!W.ln){const n=900,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  W.ln=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));W.ln.frustumCulled=false;W.ln.renderOrder=9;F.sc.add(W.ln);
  W.beamM=[];for(let i=0;i<4;i++){const m=new T.Mesh(new T.CylinderGeometry(.42,.42,1,8,1,true).rotateX(Math.PI/2).translate(0,0,.5),new T.MeshBasicMaterial({color:new T.Color(5,.6,.8),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;m.renderOrder=9;F.sc.add(m);W.beamM.push(m);}}
 const P=W.ln.geometry.attributes.position.array,C=W.ln.geometry.attributes.color.array;let n=0;const t=S.t,D=W.gD;
 const seg=(a,b,c)=>{if(n>=898)return;P.set(a,n*3);C.set(c,n*3);n++;P.set(b,n*3);C.set(c,n*3);n++;};
 W.beamM.forEach(m=>m.visible=false);let bi=0;
 for(const z of S.beams){if(z.e.gone)continue;const a=toWorld(z.e.s-2,z.e.ox,z.e.oy),b=toWorld(S.s-30,z.ox,z.oy);
  if(z.t<z.w){const p=.5+.5*Math.sin(t*40);seg(a,b,[2.4*p+.6,.15,.2]);}
  else if(bi<4){const m=W.beamM[bi++];m.visible=true;m.position.set(a[0],a[1],a[2]);tV.set(b[0],b[1],b[2]);m.lookAt(tV);m.scale.set(1,1,tV.distanceTo(m.position));}}
 for(const l of S.bolt){if(l.t<l.w){const p=.5+.5*Math.sin(t*28),k=l.t/l.w;for(const dx of [-2.6,0,2.6]){seg(toWorld(l.s,l.ox+dx,-22),toWorld(l.s,l.ox+dx,26),[1.4*p*k+.3,1.2*p*k+.2,2*p*k+.4]);}
   for(let y=-20;y<=24;y+=6){const w=toWorld(l.s,l.ox,y);D.add(w[0],w[1],w[2],[1.2,1.2,2.4],.25*k,6);}}
  else{let prev=toWorld(l.s,l.ox,60);for(let y=52;y>=-30;y-=8){const nx=l.ox+rnd(-2.2,2.2),cur=toWorld(l.s+rnd(-1.5,1.5),nx,y);seg(prev,cur,[6,6,9]);seg([prev[0]+.2,prev[1],prev[2]],[cur[0]+.2,cur[1],cur[2]],[4,4,7]);D.add(cur[0],cur[1],cur[2],[2.4,2.4,4],.8,7);prev=cur;}}}
 W.ln.geometry.setDrawRange(0,n);W.ln.geometry.attributes.position.needsUpdate=true;W.ln.geometry.attributes.color.needsUpdate=true;}
/* líneas de velocidad pegadas a la cámara */
function speedLines(dt,inC){if(!W.spd){const n=60,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage));
  W.spd={n,g,d:[]};for(let i=0;i<n;i++){const a=rnd(0,6.28),r=rnd(3,10);W.spd.d.push([Math.cos(a)*r,Math.sin(a)*r*.7,-rnd(4,70)]);}
  W.spd.m=new T.LineSegments(g,new T.LineBasicMaterial({color:new T.Color(1.3,1.3,1.4),transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,fog:false}));W.spd.m.frustumCulled=false;F.cam.add(W.spd.m);}
 const P=W.spd.g.attributes.position.array,v=(S.odT>0?170:120)*dt,L=S.odT>0?6:3.5;
 W.spd.d.forEach((d,i)=>{d[2]+=v;if(d[2]>-2){d[2]=-rnd(50,70);const a=rnd(0,6.28),r=rnd(3,10);d[0]=Math.cos(a)*r;d[1]=Math.sin(a)*r*.7;}P.set([d[0],d[1],d[2],d[0],d[1],d[2]-L],i*6);});
 W.spd.g.attributes.position.needsUpdate=true;W.spd.m.material.opacity=(V171.on?.60:1)*(.14+inC*.25+(S.odT>0?.12:0)+(S.s>7300?.1:0));}
/* fragata, barrido de láser y flota */
function bossRender(D){const B=S.boss,t=S.t;
 if(B&&!B.gone){const p=toWorld(B.s,B.ox,B.oy),fq=frame(B.s);B.G.position.set(p[0],p[1],p[2]);B.G.up.set(fq.u[0],fq.u[1],fq.u[2]);tV.set(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);B.G.lookAt(tV);B.G.rotateZ(Math.sin(B.t*.4)*.05);B.G.updateMatrixWorld(true);
  for(const e of B.G.eng){tV.set(0,0,0);e.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[3,.6,2.4],.78,6.5+Math.sin(t*20)*.9);}
  if(B.G.engCones)for(const cn of B.G.engCones)cn.scale.set(1,1,.92+.18*Math.sin(t*24+cn.position.x));
  if(B.G.coreRings){B.G.coreRings[0].rotation.z=t*1.6;B.G.coreRings[1].rotation.y=-t*1.9;B.G.coreRings[1].rotation.x=Math.PI/3+Math.sin(t*1.2)*.2;}
  if(B.G.shield&&B.G.shield.material.uniforms)B.G.shield.material.uniforms.uT.value=t;
  const c=B.core;if(!c.gone){const w=toWorld(c.s,c.ox,c.oy),p3=B.phase===3;D.add(w[0],w[1],w[2],c.shield?[1,2.2,3]:p3?[5.0,.55,1.35]:[4,1.2,3.4],.85+(c.hit>0?.15:0),c.shield?13:(p3?12.5:9)+Math.sin(t*(p3?24:14))*(p3?2.4:1.5));B.G.core.scale.setScalar(c.hit>0?1.24:p3?1.08+.08*Math.sin(t*18):1);}
  const sp2=shipPos();
  for(const q of B.parts)if(q.kind==='tur'&&!q.gone){const w=toWorld(q.s,q.ox,q.oy+1);D.add(w[0],w[1],w[2],[3.4,.5,.6],.6+.4*Math.sin(t*8+q.i),3);
   if(q.mesh.head){const dx=sp2[0]-q.mesh.getWorldPosition(tV).x,dz=sp2[2]-tV.z;q.mesh.head.rotation.y=clamp(Math.atan2(-dx,-dz)*.18,-.55,.55);}
   if(q.mesh.barrels)q.mesh.barrels.position.z=(q.mesh.recoil||0)*.85;
   q.mesh.scale.setScalar(q.hit>0?1.12:1);}}
 if(S.fleet)for(const f of S.fleet){const p=toWorld(f.s,f.ox,f.oy),fq=frame(f.s);f.G.position.set(p[0],p[1],p[2]);f.G.up.set(fq.u[0],fq.u[1],fq.u[2]);tV.set(p[0]+fq.f[0],p[1]+fq.f[1],p[2]+fq.f[2]);f.G.lookAt(tV);
  f.G.updateMatrixWorld(true);for(const e of f.G.eng){tV.set(0,0,0);e.localToWorld(tV);D.add(tV.x,tV.y,tV.z,[3,.6,2.4],.8,18);}}
 /* anillos de choque de la fragata (reutiliza pool de mallas para no generar basura) */
 if(!W.pRingPool){W.pRingGeo=new T.TorusGeometry(1,.095,8,isMob()?26:36);W.pRingPool=[];
  for(let i=0;i<5;i++){const rm=new T.Mesh(W.pRingGeo,new T.MeshBasicMaterial({color:new T.Color(3.6,.7,2.1),transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false}));rm.visible=false;rm.renderOrder=9;F.sc.add(rm);W.pRingPool.push(rm);}}
 const prs=S.pulseRings||[];
 for(let i=0;i<W.pRingPool.length;i++){const m=W.pRingPool[i],pr=prs[i];if(!pr){m.visible=false;continue;}
  m.visible=true;const wp=toWorld(pr.s,pr.ox,pr.oy),pq=frame(pr.s);m.position.set(wp[0],wp[1],wp[2]);m.up.set(pq.u[0],pq.u[1],pq.u[2]);tV.set(wp[0]+pq.f[0],wp[1]+pq.f[1],wp[2]+pq.f[2]);m.lookAt(tV);
  const pulse=.96+.08*Math.sin(t*22);m.scale.set(pr.r*pulse,pr.r*pulse,1);m.material.opacity=clamp(.92-(pr.t/4.5)*.35,.3,.95);
  m.material.color.setRGB(B&&B.phase===3?4.4:3.6,B&&B.phase===3?.42:.75,B&&B.phase===3?.95:2.2);}
 if(!W.swM){const swMat=W.beamTex?new T.ShaderMaterial({uniforms:{uTex:{value:W.beamTex},uT:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D uTex;uniform float uT;varying vec2 vUv;void main(){vec2 uv1=vec2(vUv.x*1.2+uT*.5,vUv.y*1.4-uT*1.6),uv2=vec2(vUv.x*.7-uT*.3,vUv.y*.9+uT*1.1);vec3 a=texture2D(uTex,uv1).rgb,b=texture2D(uTex,uv2).rgb;float e=smoothstep(0.,.14,vUv.y)*smoothstep(1.,.86,vUv.y)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x);vec3 col=(a*.9+b*.65)*vec3(3.4,1.1,1.9)+vec3(1.8,.25,.45)*.32;gl_FragColor=vec4(col*e,.82*e);}'}):new T.MeshBasicMaterial({color:new T.Color(5,.45,.7),transparent:true,opacity:.42,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,fog:false});
  W.swM=new T.Mesh(new T.PlaneGeometry(1,1),swMat);W.swM.renderOrder=9;F.sc.add(W.swM);}
 const w=S.sweep;W.swM.visible=false;if(!w)return;const q=frame(S.s+8);
 if(W.swM.material.uniforms)W.swM.material.uniforms.uT.value=t;
 if(w.t<w.w){const k=.5+.5*Math.sin(t*30);for(let y=-12;y<=14;y+=2.6){const a=toWorld(S.s+10,w.ox,y);D.add(a[0],a[1],a[2],[3,.3,.4],.25+.4*k,2.2);}}
 else{const a=toWorld(S.s+8,w.ox,1);W.swM.visible=true;W.swM.position.set(a[0],a[1],a[2]);W.swM.up.set(q.u[0],q.u[1],q.u[2]);tV.set(a[0]+q.r[0],a[1]+q.r[1],a[2]+q.r[2]);W.swM.lookAt(tV);W.swM.scale.set(70,28,1);
  for(let y=-12;y<=14;y+=3.2){const b=toWorld(S.s+6,w.ox,y);D.add(b[0],b[1],b[2],[4,.5,.6],.8,4);}}}
/* gotas en la cámara al cruzar la cascada */
function drops(){const c=F.drops;if(!c)return;const g=c.getContext('2d');if(S.wet<=0){if(c.dataset.on){g.clearRect(0,0,c.width,c.height);c.dataset.on='';}return;}
 if(!F._dropStamp){const s=document.createElement('canvas');s.width=s.height=64;const sg=s.getContext('2d'),r=sg.createRadialGradient(22,22,3,32,32,30);
  r.addColorStop(0,'rgba(255,255,255,.06)');r.addColorStop(.7,'rgba(220,240,255,.14)');r.addColorStop(.92,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');sg.fillStyle=r;sg.beginPath();sg.arc(32,32,30,0,7);sg.fill();F._dropStamp=s;}
 if(!c.dataset.on){c.dataset.on='1';const sc=Math.min(1,960/Math.max(1,innerWidth));c.width=Math.max(320,Math.round(innerWidth*sc));c.height=Math.max(180,Math.round(innerHeight*sc));F.dl=[];for(let i=0;i<26;i++)F.dl.push([rnd(0,c.width),rnd(0,c.height),rnd(5,20)*sc,rnd(10,55)*sc]);}
 g.clearRect(0,0,c.width,c.height);g.globalAlpha=Math.min(1,S.wet*1.4);const st=F._dropStamp;for(const d of F.dl){d[1]+=d[3]*.016;const sz=d[2]*2;g.drawImage(st,d[0]-d[2],d[1]-d[2],sz,sz);}g.globalAlpha=1;}

/* misiles: malla orientada según su avance y estela de humo que dibuja la trayectoria */
function misDraw(m,p,tpl,col,alpha,w){if(!m.mesh||!m.mesh.parent){m.mesh=tpl.clone();F.sc.add(m.mesh);(W.misSet||(W.misSet=new Set())).add(m.mesh);}const M=m.mesh;M.userData.f=F.frameId;M.position.set(p[0],p[1],p[2]);
 if(m.lp){const dx=p[0]-m.lp[0],dy=p[1]-m.lp[1],dz=p[2]-m.lp[2];if(dx*dx+dy*dy+dz*dz>1e-4)M.lookAt(p[0]+dx,p[1]+dy,p[2]+dz);}m.lp=[p[0],p[1],p[2]];
 if(!m.tr){m.tr={pts:[],col,alpha,w,dead:0,life:tpl===W.misE?1.7:1.25};(W.trs||(W.trs=[])).push(m.tr);}const L=m.tr.pts,last=L[L.length-1];
 if(!last||Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])>.9){L.push([p[0],p[1],p[2],S.t]);if(L.length>36)L.shift();}}
function smokeTrails(){if(!W.trs)W.trs=[];if(!W.trM){const n=4200,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage));const ix=new Uint16Array(n*3);g.setIndex(new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));m.frustumCulled=false;m.renderOrder=5;F.sc.add(m);W.trM=m;}
 const g=W.trM.geometry,P=g.attributes.position.array,C=g.attributes.color.array,I=g.index.array,cp=F.cam.position,now=S.t;let v=0,ii=0;
 W.trs=W.trs.filter(tr=>!(tr.dead&&now-tr.dead>1.4)&&tr.pts.length&&now-tr.pts[tr.pts.length-1][3]<tr.life+.2);
 for(const tr of W.trs){const L=tr.pts,n=L.length;if(n<2)continue;const fade=tr.dead?Math.max(0,1-(now-tr.dead)/1.4):1;if(v+n*2>=4200)break;const v0=v;
  for(let i=0;i<n;i++){const a=L[Math.max(0,i-1)],b=L[Math.min(n-1,i+1)],q=L[i];let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const ex=cp.x-q[0],ey=cp.y-q[1],ez=cp.z-q[2];
   let sx=dy*ez-dz*ey,sy=dz*ex-dx*ez,sz=dx*ey-dy*ex;const sl=Math.max(Math.hypot(sx,sy,sz),Math.hypot(dx,dy,dz)*Math.hypot(ex,ey,ez)*.3,1e-3);const age=now-q[3],k=i/(n-1);const w=Math.min(tr.w*(.35+Math.min(.9,age*1.4)),Math.hypot(ex,ey,ez)*.012);
   sx*=w/sl;sy*=w/sl;sz*=w/sl;const al=tr.alpha*fade*Math.pow(k,1.4)*Math.max(0,1-age/tr.life);
   P[v*3]=q[0]+sx;P[v*3+1]=q[1]+sy;P[v*3+2]=q[2]+sz;P[v*3+3]=q[0]-sx;P[v*3+4]=q[1]-sy;P[v*3+5]=q[2]-sz;
   for(const o of [0,4]){C[v*4+o]=tr.col[0];C[v*4+o+1]=tr.col[1];C[v*4+o+2]=tr.col[2];C[v*4+o+3]=al;}v+=2;}
  for(let i=0;i<n-1;i++){const a=v0+i*2;I[ii++]=a;I[ii++]=a+1;I[ii++]=a+2;I[ii++]=a+1;I[ii++]=a+3;I[ii++]=a+2;}}
 g.setDrawRange(0,ii);g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;g.index.needsUpdate=true;}

/* ---------- piloto automático para pruebas ---------- */
function bot(){let tx=S.tox,ty=S.toy,busy=false;
 const sl=S.E.find(e=>e.type==='slit'&&e.s>S.s-1&&e.s<S.s+150);if(sl){tx=sl.gx;ty=0;busy=true;if(sl.s-S.s<5&&sl.s-S.s>0&&S.rollCd<=0)F.dodgeQ=.2;}
 const r=!busy&&W.rings.find(r=>!r.got&&!r.miss&&r.s>S.s+4&&r.s<S.s+170);if(r){tx=r.ox;ty=r.oy;busy=true;}
 if(!busy){const e=S.E.find(e=>e.type!=='slit'&&e.type!=='rock'&&e.s>S.s+20&&e.s<S.s+220);if(e){tx=e.ox;ty=e.oy;}}
 for(const e of S.E)if(e.type==='rock'&&e.fall&&e.s-S.s<70&&e.s>S.s-6){const fy=e.oy+e.voy*Math.max(0,(e.s-S.s)/SPD);ty=fy>2?-6:8;tx=e.ox>0?-10:10;}
 for(const l of S.bolt)if(!l.hitd&&Math.abs(l.ox-tx)<6)tx=clamp(l.ox+(l.ox>0?-9:9),-OXR,OXR);
 for(const b of S.kb)if(b.s-S.s<(b.home?14:9)&&b.s-S.s>0&&Math.abs(b.ox-S.ox)<3.5&&Math.abs(b.oy-S.oy)<3.5&&S.rollCd<=0)F.dodgeQ=.2;
 for(const z of S.beams)if(z.t>z.w-.22&&z.t<z.w&&S.rollCd<=0)F.dodgeQ=.2;
 const B=S.boss;if(B&&!B.gone&&!B.dead){const p=B.parts.find(q=>q.kind==='tur'&&!q.gone)||(!B.core.shield?B.core:null);if(p){tx=p.ox;ty=p.oy;}}
 if(S.sweep&&S.sweep.t>S.sweep.w-.05&&Math.abs(S.sweep.ox-S.ox)<6&&S.rollCd<=0)F.dodgeQ=.2;
 if(S.pulseRings&&S.pulseRings.some(pr=>pr.s-S.s<14&&pr.s-S.s>-2)&&S.rollCd<=0)F.dodgeQ=.2;
 for(const e of S.E)if((e.type==='ast'||e.type==='mine')&&e.s-S.s<60&&e.s-S.s>-3&&Math.abs(e.ox-tx)<(e.r||2)+3&&Math.abs(e.oy-ty)<(e.r||2)+3){if(e.type==='mine'){tx=e.ox;ty=e.oy;}else{tx=clamp(e.ox+(S.ox>e.ox?1:-1)*((e.r||2)+5),-OXR,OXR);}}
 S.tox=clamp(tx,-OXR,OXR);S.toy=clamp(ty,-OYR,OYR);F.misHeld=(S.t%4)<1.2;F.fireHeld=!!(S.boss&&!S.boss.gone)||S.E.some(e=>e.type!=='slit'&&e.type!=='rock'&&e.s>S.s+6&&e.s<S.s+240);}
/* ---------- audio ---------- */
let AC=null;const BUF={},REQ={},lastS={};
function acInit(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();}catch(e){AC=null;}
 if(AC)for(const n of ['gun','hit','explode','explodeBig','missile','lock','dash','parry','radio','power','klaxon','bossWarn','charged'])if(!REQ[n]){REQ[n]=1;fetch('assets/sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(x=>{if(x)AC.decodeAudioData(x,b=>{BUF[n]=b;},()=>{});}).catch(()=>{});}}
function sfx(n,v=.6,gap=45){const now=performance.now();if(now-(lastS[n]||0)<gap)return;lastS[n]=now;if(!AC||!BUF[n])return;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];if(n!=='radio'&&n!=='bossWarn')s.playbackRate.value=1+rnd(-.08,.08);g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}}
let MUS=null,MUSK='';function music(k){if(k===MUSK)return;MUSK=k;try{const old=MUS;if(old){let v=old.volume;const f=setInterval(()=>{v-=.05;if(v<=0){old.pause();clearInterval(f);}else old.volume=v;},60);}MUS=null;if(!k||location.protocol==='file:')return;
 MUS=new Audio('assets/music/'+k+'.mp3');MUS.loop=true;MUS.volume=.45;MUS.play().catch(()=>{});}catch(e){}}
/* ---------- interfaz ---------- */
const CSS=`#v158 .q8-btns button{border-radius:50%!important;clip-path:none!important}#v158 .q8-btns .q8-big{background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b)!important;box-shadow:0 0 0 3px #ffe0a8!important}#v158 .brecha172{position:absolute;z-index:5;pointer-events:none;left:50%;top:max(84px,calc(env(safe-area-inset-top) + 60px));transform:translateX(-50%);white-space:nowrap;max-width:92vw;color:#b9ffed;background:#071e2ccb;border:1px solid #70dbc369;padding:5px 10px;border-radius:4px;font:800 clamp(9px,1.75vw,13px) OrionUI,Arial,sans-serif;letter-spacing:.055em}#v158 .brecha172[hidden]{display:none}#v158 .brecha172[data-outcome=clean]{color:#ffe0a2}@media(max-height:500px){#v158 .brecha172{top:62px}}#v158{position:fixed;inset:0;z-index:9500;background:#0b0912;touch-action:none;user-select:none;-webkit-user-select:none;font-family:OrionUI,Arial,sans-serif}#v158[hidden]{display:none}
#v158 canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
#v158 .q8-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));background:rgba(6,10,24,.72);padding:6px 10px;font:700 11px OrionUI,Arial;color:#8dffb0;min-width:190px;pointer-events:none}
#v158 .q8-bar{height:7px;background:#2b3550;margin:3px 0 5px}#v158 .q8-bar i{display:block;height:100%;background:#8dffb0}#v158 .q8-bar.q8-o i{background:#57d9ff}
#v158 .q8-prog{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);width:min(40vw,360px);background:rgba(6,10,24,.72);padding:5px 10px;text-align:center;font:italic 900 12px OrionDisplay,Impact;color:#ffd76a;pointer-events:none}
#v158 .q8-prog .q8-bar i{background:#ffd76a}
#v158 .q8-top{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px}
#v158 button{font:800 13px OrionUI,Arial,sans-serif;color:#f6efe0;background:linear-gradient(166deg,#33456a,#0f182b);border:0;min-width:44px;min-height:44px;padding:8px 12px;touch-action:none;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
#v158 .q8-btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:12px;align-items:flex-end}
#v158 .q8-btns .q8-big{min-width:96px;min-height:96px;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b);font:italic 900 15px OrionDisplay,Impact,sans-serif;box-shadow:0 0 0 3px #ffe0a8}
#v158 .q8-btns [data-a=mis]{min-width:68px;min-height:68px;border-radius:50%;clip-path:none;opacity:.88}
body:not(.v73-touch) #v158 .q8-btns{display:none}
#v158 .q8-radio{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(38vw,360px);display:flex;gap:7px;background:rgba(8,12,26,.8);border-left:3px solid #ffb45e;padding:4px 7px;color:#fff;font:500 12px/1.25 OrionUI,Arial;pointer-events:none}
#v158 .q8-radio[hidden]{display:none}#v158 .q8-radio img{width:34px;height:34px;object-fit:cover}#v158 .q8-radio b{display:block;color:#ffd76a;font-size:12px}
#v158 .q8-ban{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;color:#fff3dc;font:italic 900 clamp(26px,6vw,46px)/1.05 OrionDisplay,Impact,sans-serif;text-shadow:0 3px 0 #0a0612,0 0 12px rgba(0,0,0,.6)}
#v158 .q8-ban small{display:block;font:700 clamp(12px,2.4vw,17px) OrionUI,Arial;color:#8dffd8;margin-top:6px}
#v158 .q8-hint{position:absolute;right:12px;bottom:8px;color:rgba(220,235,255,.7);font:600 11px OrionUI,Arial;pointer-events:none}body.v73-touch #v158 .q8-hint{display:none}
#v158 .q8-pausa{position:absolute;inset:0;background:rgba(4,6,14,.9);display:grid;place-content:center;gap:12px;text-align:center}#v158 .q8-pausa[hidden]{display:none}#v158 .q8-pausa b{font:italic 900 44px OrionDisplay,Impact;color:#fff3dc}
#v158 .q8-ld{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:10px;padding:24px;background:radial-gradient(circle at 50% 42%,#1d1730,#09070f 70%);color:#f6efe0;z-index:20}#v158 .q8-ld[hidden]{display:none}#v158 .q8-ld small{letter-spacing:.26em;color:#8dffd8;font:700 12px OrionUI,Arial,sans-serif}#v158 .q8-ld b{font:italic 900 clamp(26px,5.5vw,38px) OrionDisplay,Impact;color:#ffd76a;text-shadow:0 3px 0 #0a0612}#v158 .q8-ldbar{width:min(72vw,320px);height:8px;margin:4px auto 0;background:rgba(255,255,255,.12);border-radius:99px;overflow:hidden;border:1px solid rgba(255,215,106,.35)}#v158 .q8-ldbar i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#39f2d4,#ffd76a);transition:width .2s ease}#v158 .q8-ld span{font:600 13px OrionUI,Arial,sans-serif;color:#d6e2ff;opacity:.9}
#v158 .q8-flash{position:absolute;inset:0;pointer-events:none;background:#ff4060;opacity:0}
.q8-btns [data-a=dodge]{width:84px;height:84px;min-width:84px;min-height:84px;padding:0;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#4a6290,#1a2848);box-shadow:inset 3px 0 0 #39f2d4,0 0 0 2px rgba(141,255,216,.4);font:italic 900 13px OrionDisplay,Impact,sans-serif}
.q8-btns{gap:10px}`;

const CSS2=`#v158 .q8-warn{position:absolute;left:50%;top:22%;transform:translateX(-50%);font:italic 900 clamp(18px,3.6vw,28px) OrionDisplay,Impact;color:#ff4a5a;text-shadow:0 0 12px rgba(255,40,60,.7);pointer-events:none}#v158 .q8-warn[hidden]{display:none}
#v158 .q8-boss{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 46px);transform:translateX(-50%);width:min(52vw,440px);background:rgba(20,6,18,.72);padding:4px 10px;text-align:center;font:italic 900 11px OrionDisplay,Impact;color:#ff7ab8;pointer-events:none}#v158 .q8-boss[hidden]{display:none}#v158 .q8-boss .q8-bar i{background:#ff4a8a}#v158 .q8-boss[data-phase="3"]{color:#ff5b6e;border:1px solid rgba(255,70,96,.5)}#v158 .q8-boss[data-phase="3"] .q8-bar i{background:linear-gradient(90deg,#ff3a5a,#ff9b50)}
#v158 .q8-drops{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}#v158 .q8-hp{font:700 10px OrionUI;color:#c8d8ff;margin-top:2px}
#v158 .q8-btns{transform:scale(var(--ctl-scale,1));transform-origin:right bottom;-webkit-tap-highlight-color:transparent}
#v158 button{-webkit-tap-highlight-color:transparent}
body[data-layout="left"] #v158 .q8-btns{right:auto;left:max(14px,env(safe-area-inset-left));flex-direction:row-reverse;transform-origin:left bottom}
body[data-layout="left"] #v158 .q8-radio{left:auto;right:max(10px,env(safe-area-inset-right));border-left:0;border-right:3px solid #ffb45e}
@media(max-height:460px){#v158 .q8-hud{min-width:140px;padding:4px 8px;font-size:10px}#v158 .q8-prog{width:min(36vw,260px);padding:3px 8px;font-size:11px}#v158 .q8-boss{top:calc(max(6px,env(safe-area-inset-top)) + 36px);width:min(46vw,340px);padding:3px 8px}#v158 .q8-btns{gap:8px;bottom:max(8px,env(safe-area-inset-bottom))}#v158 .q8-btns .q8-big{min-width:78px;min-height:78px;font-size:13px}#v158 .q8-btns [data-a=dodge]{width:68px;height:68px;min-width:68px;min-height:68px;font-size:11px}#v158 .q8-btns [data-a=mis]{min-width:56px;min-height:56px;font-size:11px}#v158 .q8-radio{width:min(36vw,290px);font-size:10.5px}}
@media(max-width:520px){#v158 .q8-btns{gap:8px}#v158 .q8-btns .q8-big{min-width:82px;min-height:82px;font-size:13px}#v158 .q8-btns [data-a=dodge]{width:70px;height:70px;min-width:70px;min-height:70px}#v158 .q8-btns [data-a=mis]{min-width:58px;min-height:58px;font-size:11px}#v158 .q8-radio{width:min(54vw,240px);font-size:11px}}`;
function dom(){if(F.root)return;const r=document.createElement('section');r.id='v158';r.hidden=true;
 r.innerHTML='<canvas class="q8-drops"></canvas><div class="q8-hud"><span>CASCO</span><div class="q8-bar"><i data-h="hull"></i></div><span data-h="odl">SOBRECARGA</span><div class="q8-bar q8-o"><i data-h="od"></i></div><div class="q8-hp" data-h="rings"></div></div>'
 +'<div class="q8-prog"><span data-h="ptxt">MAR</span><div class="q8-bar"><i data-h="prog"></i></div></div>'
 +'<div class="q8-top"><button type="button" data-a="pause" aria-label="Pausa">❚❚</button><button type="button" data-a="exit" aria-label="Salir">✕</button></div>'
 +'<div class="q8-btns"><button type="button" data-a="mis">MISIL</button><button type="button" data-a="dodge" class="dg">ESQUIVA</button><button type="button" data-a="fire" class="q8-big">DISPARO</button></div>'
 +'<div class="q8-boss" hidden><b data-h="bossName">FRAGATA DEL CORO</b><div class="q8-bar"><i data-h="bhp"></i></div></div>'
 +'<div class="q8-radio" hidden><img alt=""><div><b></b><span></span></div></div><div class="q8-ban" hidden></div><div class="q8-warn" hidden>MISIL FIJADO</div>'
 +'<div data-h="brecha" class="brecha172" hidden aria-live="polite"></div>'
 +'<div class="q8-hint">Mover WASD o flechas · DISPARO mantén J o Z · ESQUIVA espacio · MISIL mantén X · P pausa</div>'
 +'<div class="q8-pausa" hidden><b>PAUSA</b><button type="button" data-a="resume">Continuar</button><button type="button" data-a="quit">Abandonar</button></div>'
 +'<div class="q8-ld"><small>MISIÓN 06B</small><b>MÁS ALLÁ DEL CIELO</b><div class="q8-ldbar"><i data-h="ldp"></i></div><span data-h="ldt">Preparando motor 3D…</span></div>';
 document.body.appendChild(r);F.root=r;const st=document.createElement('style');st.textContent=CSS+CSS2;document.head.appendChild(st);
 for(const e of r.querySelectorAll('[data-h]'))F.hud[e.dataset.h]=e;F.hud.radio=r.querySelector('.q8-radio');F.hud.ban=r.querySelector('.q8-ban');F.hud.warn=r.querySelector('.q8-warn');F.hud.boss=r.querySelector('.q8-boss');F.drops=r.querySelector('.q8-drops');
 r.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();const a=b.dataset.a;acInit();try{(!window.ORIONFX||window.ORIONFX.vibOn())&&navigator.vibrate&&navigator.vibrate(10);}catch(_){}
   if(F.extHandler&&F.extHandler.btn){if(F.extHandler.btn(a,true,e))return;}
   if(a==='dodge')F.dodgeQ=.2;else if(a==='fire'){F.fireHeld=true;F.firePid=e.pointerId;}else if(a==='mis'){F.misHeld=true;F.misPid=e.pointerId;}else if(a==='pause'||a==='resume')F.paused=!F.paused;else if(a==='exit'||a==='quit')end(false);return;}
  if(F.extHandler&&F.extHandler.pdown){F.extHandler.pdown(e);return;}
  if(!S)return;F.drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:S.tox,oy:S.toy};try{r.setPointerCapture(e.pointerId);}catch(_){}});
 r.addEventListener('pointermove',e=>{if(F.extHandler&&F.extHandler.pmove){F.extHandler.pmove(e);return;}const d=F.drag;if(!d||d.id!==e.pointerId||!S)return;const k=(2*OXR)/(Math.min(innerWidth,innerHeight*1.6)*.55);
  S.tox=clamp(d.ox+(e.clientX-d.x)*k,-OXR,OXR);S.toy=clamp(d.oy-(e.clientY-d.y)*k,-OYR,OYR);});
 const up=e=>{if(F.extHandler&&F.extHandler.pup){F.extHandler.pup(e);}if(F.drag&&F.drag.id===e.pointerId)F.drag=null;if(F.firePid===e.pointerId){F.fireHeld=false;F.firePid=null;}if(F.misPid===e.pointerId){F.misHeld=false;F.misPid=null;}};
 r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);addEventListener('resize',size);
 addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));}
function onKey(e,d){if(!F.on)return;if(F.extHandler&&F.extHandler.key){F.extHandler.key(e,d);return;}const c=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();F.keys[c]=d;
 if(d&&c==='Space')F.dodgeQ=.2;if(c==='KeyX')F.misHeld=d;if(c==='KeyJ'||c==='KeyZ')F.fireHeld=d;if(d&&(c==='KeyP'||c==='Escape'&&F.root.querySelector('.q8-ld').hidden))F.paused=!F.paused;}
function hud(dt){F.hudT-=dt;const H=F.hud;
 if(F.hudT<=0){F.hudT=.1;const hpPct=Math.max(0,S.hull/(S.maxHull||100)*100);H.hull.style.width=hpPct+'%';H.hull.style.background=hpPct>30?'#8dffb0':'#ff5a5a';H.od.style.width=(S.odT>0?S.odT/6*100:S.od)+'%';H.odl.textContent=S.odT>0?'OVERDRIVE':'SOBRECARGA';
  const pr=F.run172?clamp((S.s-W172.start)/(W172.finish-W172.start),0,1):(S.boss&&S.boss.gone?1:Math.min(.96,S.s/BOSS0*.96));H.prog.style.width=(pr*100)+'%';H.ptxt.textContent=(F.run172?'BRECHA DE VESPER':secAt(S.s).name||'ÓRBITA')+' · '+Math.round(pr*100)+' %';H.rings.textContent='Anillos '+S.rings+' · Derribos '+S.kills;
  const B=S.boss;if(B&&!B.gone){H.boss.hidden=false;H.boss.dataset.phase=String(B.phase);let hp=0,mx=0;for(const p of B.parts){hp+=Math.max(0,p.gone?0:p.hp);mx+=p.max;}H.bhp.style.width=(hp/mx*100)+'%';H.bossName.textContent=B.phase===3?'FRAGATA DEL CORO · FASE 3 FURIA FINAL':B.phase===2?'FRAGATA DEL CORO · FASE 2 PULSO':'FRAGATA DEL CORO · TORRETAS '+B.parts.filter(p=>p.kind==='tur'&&!p.gone).length;}else if(!H.boss.hidden)H.boss.hidden=true;}
 if(S.talkT>0&&S.talk){if(H.radio.hidden||H.radio.dataset.t!==S.talk.text){H.radio.dataset.t=S.talk.text;H.radio.hidden=false;const P=TALK[S.talk.who]||['',''];
  H.radio.querySelector('img').src=P[1];H.radio.querySelector('b').textContent=P[0];H.radio.querySelector('span').textContent=S.talk.text;}}else if(!H.radio.hidden)H.radio.hidden=true;
 if(S.bannerT>0){if(H.ban.hidden||H.ban.dataset.t!==S.banner+S.bannerSub){H.ban.dataset.t=S.banner+S.bannerSub;H.ban.hidden=false;H.ban.textContent=S.banner;if(S.bannerSub){const s=document.createElement('small');s.textContent=S.bannerSub.toUpperCase();H.ban.appendChild(s);}}H.ban.style.opacity=Math.min(1,S.bannerT*2.5);}else if(!H.ban.hidden)H.ban.hidden=true;
 const sl=S.E.find(e=>e.type==='slit'&&e.s-S.s<70&&e.s-S.s>0);const prW=S.pulseRings&&S.pulseRings.some(pr=>pr.s-S.s<65&&pr.s-S.s>-2&&!pr.hit&&!pr.ev);const w=S.warn>0?'MISIL FIJADO':S.sweep&&S.sweep.t<S.sweep.w+.3?'¡BARRIDO! TONEL':prW?'¡PULSO! TONEL':sl?'¡TONEL!':'';if(w){H.warn.hidden=false;H.warn.textContent=w;H.warn.style.opacity=.55+.45*Math.sin(S.t*18);}else if(!H.warn.hidden)H.warn.hidden=true;}
/* ---------- tamaño y calidad adaptativa ---------- */
function size(){if(!F.ren)return;const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,isMob()?1.25:1.4)*F.q;F.ren.setPixelRatio(pr);F.ren.setSize(w,h,false);if(F.cam){F.cam.aspect=w/h;F.cam.updateProjectionMatrix();}
 const bw=Math.round(w*pr),bh=Math.round(h*pr);postSize(bw,bh);const sc=(bh/2)/Math.tan(31*Math.PI/180);if(W&&W.pools)for(const m of W.pools)m.uniforms.sc.value=sc;F.psc=sc;}
function glOK(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;}}
function ldBack(txt){const ld=F.root.querySelector('.q8-ld');ld.hidden=false;let b=ld.querySelector('[data-back]');if(!b){b=document.createElement('button');b.type='button';b.dataset.back='1';b.style.cssText='margin:14px auto 0;padding:12px 22px;font:700 15px OrionUI,Arial,sans-serif;background:#e0572f;color:#fff;border:0;border-radius:10px;cursor:pointer;pointer-events:auto';b.addEventListener('pointerdown',ev=>ev.stopPropagation());b.onclick=()=>end(false,true);ld.appendChild(b);}b.textContent=txt;}
function failGL(e){if(!F.on)return;try{console.warn('ORION 3D',e);}catch(_){}F.err=true;cancelAnimationFrame(F.raf);const sp=F.root.querySelector('.q8-ld').querySelector('span');if(sp)sp.textContent='Este navegador no ha podido arrancar los gráficos 3D (WebGL). Activa la aceleración por hardware o prueba otro navegador.';ldBack('Volver al menú');}
addEventListener('keydown',e=>{if(e.code==='Escape'&&F.on&&F.root&&!F.root.querySelector('.q8-ld').hidden){e.preventDefault();end(false,true);}});
function needThree(cb){F.err=false;{const ld=F.root.querySelector('.q8-ld'),b=ld.querySelector('[data-back]');if(b)b.remove();}clearTimeout(F.ldT);F.ldT=setTimeout(()=>{if(F.on&&!F.err&&!F.root.querySelector('.q8-ld').hidden)ldBack('Tarda demasiado · volver al menú');},22000);
 const run=()=>{if(!F.on)return;if(!glOK()){failGL('sin WebGL');return;}try{cb();}catch(e){failGL(e);}};if(window.THREE){T=window.THREE;run();return;}const s=document.createElement('script');s.src=BASE+'three.min.js';s.onload=()=>{T=window.THREE;run();};s.onerror=()=>failGL('three.min.js');document.head.appendChild(s);}
/* ---------- ciclo ---------- */
function launch(opt,cb){dom();F.maraFria=!!opt?.maraFria;F.run172=!!opt?.brecha;F.full176=!F.run172;F.lab176=!!opt?.lab176;document.body.classList.toggle("full176",F.full176);document.body.classList.toggle("lab176",F.lab176);F.inspect173=!!opt?.review173;F.review174=!!opt?.review174;document.body.classList.toggle("review174",F.review174);document.body.classList.toggle("review173",F.inspect173);document.body.classList.toggle("run172",F.run172);F.root.querySelector('.q8-hint').textContent=F.run172?'WASD o flechas · P pausa':'Mover WASD o flechas · DISPARO mantén J o Z · ESQUIVA espacio · MISIL mantén X · P pausa';F.cb=cb||null;F.on=true;F.paused=false;F.keys={};F.drag=null;F.misHeld=false;F.fireHeld=false;F.camI=0;F.camRoll=0;F.root.hidden=false;F.root.querySelector('.q8-ld').hidden=false;setLoad(5,'Preparando motor 3D…');acInit();
 F.mobile176=matchMedia('(pointer:coarse)').matches;F.qMax176=F.mobile176?.72:1;F.q=F.mobile176?.60:.9;F.ft=0;F.qT=0;
 needThree(()=>{if(!F.on)return;
  if(!F.ren){F.ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});F.cv=F.ren.domElement;F.root.insertBefore(F.cv,F.root.firstChild);postInit();
   try{const gl=F.ren.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');const rStr=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||''):'';F.swGL=/swiftshader|llvmpipe|softpipe/i.test(rStr);}catch(_){F.swGL=false;}}
  if(F.swGL){F.qMax176=.72;F.q=.58;}
  F.sc=new T.Scene();F.cam=new T.PerspectiveCamera(62,innerWidth/innerHeight,.5,4200);F.sc.add(F.cam);
  setLoad(12,'Cargando texturas y cielos…');
  preloadAssets(['sunset','clouds','orbit','nebula'],PRELOAD_FILES,(done,tot)=>{
   if(!F.on)return;setLoad(12+Math.round(done/Math.max(1,tot)*52),'Cargando texturas ('+done+'/'+tot+')…');
  },async()=>{if(!F.on)return;try{
   setLoad(68,'Generando escenario 3D…');await nextFrame();if(!F.on)return;
   S=fresh();V170.on=true;V170.shadow=false;V171.on=true;V171.ui='c';V170.boats=[];V171.world=null;buildWorld();
   setLoad(78,'Preparando naves y efectos…');await nextFrame();if(!F.on)return;
   buildModels();size();script();v170Setup();v171Setup();v172Setup();W173.ok=false;A175.ready=false;A175.detail=false;v176El("a175detail").textContent="Vista: vuelo";v174Setup();F.v178n=0;v178Enemies();v178Lights();phaseBanksSetup();if(F.full176){phaseAtmoSetup();phaseOrbitSetup();}if(F.review174)v174Review(2);if(F.lab176)phaseLabJump(900);
   if(F.inspect173){S.s=4345;F.paused=true;W173.view=0;v176El("ao173view").textContent="Vista: tres cuartos";}
   setLoad(84,'Cargando modelos…');for(let i=0;i<300&&F.v178n>0;i++){await nextFrame();if(!F.on)return;}
   setLoad(90,'Compilando gráficos…');await nextFrame();if(!F.on)return;
   try{F.ren.compile(F.sc,F.cam);}catch(_){}
   render(0);
   setLoad(100,'¡Listo para despegar!');await nextFrame();if(!F.on)return;
   clearTimeout(F.ldT);F.root.querySelector('.q8-ld').hidden=true;music('escape');F.last=0;cancelAnimationFrame(F.raf);F.raf=requestAnimationFrame(loop);}catch(e){failGL(e);}});});return true;}
function loop(t){if(!F.on)return;F.raf=requestAnimationFrame(loop);let dt=F.last?Math.min(.05,(t-F.last)/1000):1/60;F.last=t;
 if(document.body.classList.contains('v154Need'))F.paused=true;F.root.querySelector('.q8-pausa').hidden=!F.paused;
 if(!F.paused){if(F.hitstop>0){F.hitstop-=dt;}else{const sl=S.slow>0?.35:1;S.slow=Math.max(0,S.slow-dt);update(dt*sl,dt);}}
 if(!F.on)return;render(F.paused?0:dt);hud(dt);
 if(F.paused)return;F.ft=F.ft?lerp(F.ft,dt,.06):dt;F.qT+=dt;
 const cd=isMob()?4.0:2.2,hi=isMob()?6.0:5.0,bad=isMob()?.030:.024,good=isMob()?.018:.017;
 if(F.qT>cd){if(F.ft>bad&&F.q>.46){F.q=Math.max(.45,F.q-(isMob()?.07:.08));F.qT=0;size();}else if(F.ft<good&&F.q<F.qMax176&&F.qT>hi){F.q=Math.min(F.qMax176,F.q+.05);F.qT=0;size();}}}
/* ---------- fin ---------- */
function end(win,ab){clearTimeout(F.ldT);if(!F.on)return;F.on=false;cancelAnimationFrame(F.raf);music(null);F.root.hidden=true;
 const st={aborted:!!ab,win:!ab&&!!win&&S&&!S.fail,time:Math.round(S?S.t:0),brecha:F.run172&&S?{route:S.brecha?.route,n:S.brecha?.next||0,bonus:!!S.brecha?.earned}:null,kills:S?S.kills:0,dodges:S?S.dodges:0,hits:S?S.hits:0,rings:S?S.rings:0,score:S?S.score:0,hull:S?Math.max(0,Math.round(S.hull/(S.maxHull||100)*100)):0};
 try{if(F.sc){F.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}catch(e){}
 if(W){W.pRingPool=null;W.pRingGeo=null;}
 if(W?._hitFlashMat){try{W._hitFlashMat.dispose();}catch(_){}W._hitFlashMat=null;}
 if(W?.hero174){W.hero174.stone.mat.dispose();W.hero174.m.dispose();}for(const r of W?.v178||[])r.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const k in o.material){const t=o.material[k];if(t&&t.isTexture&&k!=='envMap')t.dispose();}o.material.dispose();}});if(W)W.v178=null;W._vfx=null;W.shipAura=null;v172Dispose();v171Dispose();W173.ok=false;document.body.classList.remove("run172","review173","review174","full176","lab176","abfz");const cb=F.cb;F.cb=null;try{cb&&cb(st);}catch(e){console.warn('V158',e);}}
/* ===== V170 · luz del vuelo (prueba A/B) =====
   Escritorio con puntero fino y más de 900 px: sombra real de la luz principal (PCF suave, 2048×1024, normalBias .033).
   Solo la nave y los enemigos proyectan; la reciben el cañón, las islas y el arco.
   Todos los equipos: sombra de contacto de la nave sobre el agua, oclusión de contacto pintada en el cañón
   (línea de agua y pliegues) y exposición 1,11. V158.v170(false) vuelve a la imagen anterior con la misma cámara. */
const V170={on:true,shadow:false,ready:false,hi:false,blob:null,boats:[],cOrig:null,cAO:null,span:5};
function v170Hi(){return innerWidth>900&&!matchMedia('(pointer:coarse)').matches&&!!(F.ren&&F.ren.capabilities.isWebGL2);}
function v170BlobTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,4,64,64,62);
 r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(.45,'rgba(0,0,0,.72)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);return t;}
function v170Contact(){const g=W.canyon&&W.canyon.geometry;if(!g||!g.attributes.color)return;const col=g.attributes.color,pos=g.attributes.position,n=pos.count;
 V170.cOrig=Float32Array.from(col.array);const ao=new Float32Array(col.array.length);const NX=W.canyonNX||46;
 for(let i=0;i<n;i++){const y=pos.getY(i),ix=i%NX;
  /* contacto con el agua: la roca se oscurece al meterse en el río */
  let k=.6+.4*smooth(clamp((y+1.5)/11,0,1));
  /* pliegues: si los vecinos del perfil están más altos, el punto queda en un rincón */
  if(ix>0&&ix<NX-1){const lap=(pos.getY(i-1)+pos.getY(i+1))*.5-y;if(lap>0)k*=1-Math.min(.32,lap*.045);}
  for(let c=0;c<3;c++)ao[i*3+c]=V170.cOrig[i*3+c]*k;}
 V170.cAO=ao;}
function v170Setup(){try{
 const R=F.ren;V170.hi=v170Hi();
 R.shadowMap.enabled=V170.hi;R.shadowMap.type=T.PCFSoftShadowMap;
 const L=W.sun;L.shadow.mapSize.set(2048,1024);L.shadow.normalBias=.033;L.shadow.bias=-.0005;
 const c=L.shadow.camera;c.left=-60;c.right=60;c.top=30;c.bottom=-30;c.near=1;c.far=420;c.updateProjectionMatrix();
 const cast=o=>o.traverse(m=>{if(m.isMesh&&!(m.material&&m.material.side===T.BackSide))m.castShadow=true;});
 cast(S.ship);for(const k of ['fighter','boat','drone','mine','swarm','rock'])if(W.M[k])cast(W.M[k]);
 F.sc.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material&&o.material.isMeshLambertMaterial)o.receiveShadow=true;});
 const bb=new T.Box3().setFromObject(S.ship),sz=bb.getSize(new T.Vector3());V170.span=Math.max(3,Math.max(sz.x,sz.z));
 const bm=new T.MeshBasicMaterial({map:v170BlobTex(),color:0x05070c,transparent:true,depthWrite:false,opacity:.5,polygonOffset:true,polygonOffsetFactor:-2});
 V170.blob=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),bm);V170.blob.renderOrder=-1;F.sc.add(V170.blob);
 for(let i=0;i<6;i++){const m=new T.Mesh(V170.blob.geometry,bm.clone());m.material.opacity=.42;m.renderOrder=-1;m.visible=false;F.sc.add(m);V170.boats.push(m);}
 v170Contact();V170.ready=true;v170Apply();}catch(e){console.warn('V170',e);V170.ready=false;}}
function v170Apply(){if(!V170.ready)return;const on=V170.on;
 const sh=on&&V170.hi&&V170.shadow;const shChg=F.ren.shadowMap.enabled!==sh||W.sun.castShadow!==sh;
 F.ren.shadowMap.enabled=sh;W.sun.castShadow=sh;
 if(shChg)F.sc.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&(o.material.isMeshLambertMaterial||o.material.isMeshToonMaterial||o.material.isMeshStandardMaterial))o.material.needsUpdate=true;});
 const g=W.canyon&&W.canyon.geometry;if(g&&V170.cAO){g.attributes.color.array.set(on?V170.cAO:V170.cOrig);g.attributes.color.needsUpdate=true;}
 if(F.P&&F.P.comp)F.P.comp.uniforms.ex.value=on?1.11:1.05;
 if(!on){V170.blob.visible=false;for(const m of V170.boats)m.visible=false;}}
let v170L=null;
function v170Place(m,x,y,z,span,alpha){/* sombra de contacto sobre el agua: casi en vertical bajo la nave (el sol del atardecer
   está delante y su sombra real caería detrás de la cámara); se corre un poco hacia atrás y se abre y aclara con la altura */
 const L=v170L,t=Math.min(y,40)*.18;const px=x-L.x*t,pz=z-L.z*t,g=1+y*.045;
 m.position.set(px,.12,pz);m.rotation.y=Math.atan2(L.x,L.z);m.scale.set(span*1.1*g,1,span*1.25*g);
 m.material.opacity=alpha/g;m.visible=alpha>.02;}
function v170Tick(){if(!V170.ready||!V170.on)return;if(!v170L)v170L=new T.Vector3();
 v170L.copy(W.sun.position).sub(W.sun.target.position).normalize();
 const sp=shipPos(),seaOn=W.sea.visible;const h=sp[1];
 v170Place(V170.blob,sp[0],h,sp[2],V170.span,seaOn&&h>-1?.62*(1-smooth(clamp((h-4)/60,0,1))):0);
 let k=0;for(const e of S.E){if(k>=V170.boats.length)break;if(e.type!=='boat'||!e.mesh||!e.mesh.visible)continue;const p=e.mesh.position;
  const m=V170.boats[k++];m.position.set(p.x,.11,p.z);m.rotation.y=e.mesh.rotation.y;m.scale.set(4.2,1,7.5);m.material.opacity=seaOn?.42:0;m.visible=seaOn;}
 for(;k<V170.boats.length;k++)V170.boats[k].visible=false;}
/* ORION 06B / C. Artistic relight in the existing linear renderer (Three r149).
   Keeps the B contact baseline and exposure. No new render passes or game actors. */
const V171={on:true,ui:'c',world:null,water:{value:0},wet:{value:0},shipInv:null,R:null};
const V171_FALL=`
uniform float time,fallHalf,breachX,breachHalf;varying vec2 vUv;
float h(float x){return fract(sin(x*91.7)*437.5);}
float n(float x){float q=floor(x),f=fract(x);return mix(h(q),h(q+1.),smoothstep(0.,1.,f));}
void main(){
 float x=vUv.x,y=vUv.y,time2=time*.46;
 float bank=n(x*9.+5.),wide=n(x*29.+13.);
 float low=n(x*20.+n(y*9.+time2)*.7);
 float lanes=n(x*100.+n(y*5.+time2)*1.25);
 float ribbons=smoothstep(.33,.86,n(x*44.+n(y*6.+time2)*.58));
 float pulse=n(y*37.+time2*15.+bank*7.);
 float fine=1.-abs(n(x*168.+n(y*10.+time2)*2.)*2.-1.);
 float foot=exp(-y*10.)*(.44+.56*n(x*37.+time*.35));
 float edges=smoothstep(0.,.065,x)*(1.-smoothstep(.935,1.,x));
 float cascade=.22+.20*bank+.16*wide+.21*ribbons+.12*lanes*pulse;
 vec3 deep=vec3(.11,.29,.34),light=vec3(.57,.84,.83),sun=vec3(.89,.82,.67);
 vec3 c=mix(deep,light,clamp(cascade*.8+pulse*.11,0.,1.));
 c+=sun*ribbons*(.12+fine*.21)*(.36+.64*bank)+vec3(.34,.48,.42)*foot;
 float alpha=edges*clamp(.24+cascade*.58+foot*.24+low*.07,0.,.94);
 float open=smoothstep(breachHalf-.15,breachHalf+.64,abs((.5-x)*fallHalf*2.-breachX+sin(y*16.+time*.62)*.24));
 gl_FragColor=vec4(c,alpha*open);
}`;
function v171Terrain(){
 const g=W.canyon.geometry,p=g.attributes.position,arr=new Float32Array(p.count),nx=46;
 // Cross-section sky visibility and crease occlusion sampled once from the actual mesh.
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),col=i%nx;
  if(col===0||col===nx-1){arr[i]=1;continue;}
  let oc=0;for(const j of [i-2,i-1,i+1,i+2,i-nx,i+nx]){
   if(j<0||j>=p.count||Math.abs(j-i)<nx&&Math.floor(j/nx)!==Math.floor(i/nx))continue;
   const d=Math.hypot(p.getX(j)-p.getX(i),p.getZ(j)-p.getZ(i));oc+=Math.atan2(Math.max(0,p.getY(j)-y),Math.max(.7,d))/1.5708;
  }
  arr[i]=clamp(1-oc*.107,.49,1);
 }
 g.setAttribute('v171Occ',new T.BufferAttribute(arr,1));
 const m=W.canyon.material.clone();
 m.onBeforeCompile=shader=>{
  /* V178: estratos triplanares a dos escalas, pizarra mojada junto al agua y musgo en cornisas; sin las bandas senoidales */
  shader.uniforms.v178Slate={value:W.slateT};shader.uniforms.v178Moss={value:W.islandT};
  shader.vertexShader='attribute float v171Occ; varying float v171O; varying vec3 v171P,v178N;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171P=position;v171O=v171Occ;v178N=objectNormal;');
  shader.fragmentShader='varying float v171O; varying vec3 v171P,v178N; uniform sampler2D v178Slate,v178Moss;\n'+shader.fragmentShader
   .replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
    float v178H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float v178V(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(v178H(i),v178H(i+vec2(1,0)),f.x),mix(v178H(i+vec2(0,1)),v178H(i+vec2(1,1)),f.x),f.y);}
    vec3 v178T(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy).rgb*b.x+texture2D(t,p.xz).rgb*b.y+texture2D(t,p.xy).rgb*b.z;}`)
   .replace('#include <map_fragment>','')
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 n=normalize(v178N);vec3 bw=pow(abs(n),vec3(4.));bw/=bw.x+bw.y+bw.z;
    float y=v171P.y,mac=v178V(v171P.xz*.009)*.6+v178V(v171P.xz*.031+7.)*.4;
    vec3 c=mix(v178T(map,v171P*.032,bw),v178T(map,v171P*.0105+vec3(.31,.17,.43),bw),.42)*mix(vec3(.80,.78,.84),vec3(1.06,1.,.96),mac);
    c=mix(c,v178T(v178Slate,v171P*.043,bw)*1.15,1.-smoothstep(4.,15.+mac*12.,y));
    c=mix(c,v178T(v178Moss,v171P*.05,bw),smoothstep(.58,.86,n.y)*smoothstep(3.,9.,y));
    diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.333))),diffuseColor.rgb,.35)*c*(.71+.29*v171O)*1.25;`)
   .replace('#include <output_fragment>',`
    float seep=(1.-smoothstep(1.,24.,v171P.y))*smoothstep(-2.,1.,v171P.y);
    outgoingLight=outgoingLight*.89 + diffuseColor.rgb * vec3(.067,.20,.205)*seep*v171O;
    #include <output_fragment>`);
 };
 m.bumpMap=null;m.customProgramCacheKey=()=> 'orion-06b-canyon-light-v178';
 if(isMob()){/* móvil: el triplanar lee hasta 12 texturas por píxel; se queda el sombreado ligero */
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float v171Occ; varying float v171O; varying vec3 v171P;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171P=position;v171O=v171Occ;');
  shader.fragmentShader='varying float v171O; varying vec3 v171P;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float y=v171P.y;
    float damp=(1.-smoothstep(2.,21.,y));
    float ledge=sin(y*.33+sin(v171P.z*.017)*.91+sin(v171P.x*.024)*.50);
    float shelf=smoothstep(-.4,.60,ledge);
    float weather=.78+.15*shelf+.13*sin(v171P.z*.026+sin(v171P.x*.022));
    diffuseColor.rgb *= mix(vec3(.86,.95,1.03),vec3(.28,.50,.53),damp) * weather;
    diffuseColor.rgb *= .71+.29*v171O;`)
   .replace('#include <output_fragment>',`
    float seep=(1.-smoothstep(1.,24.,v171P.y))*smoothstep(-2.,1.,v171P.y);
    outgoingLight=outgoingLight*.89 + diffuseColor.rgb * vec3(.067,.20,.205)*seep*v171O;
    #include <output_fragment>`);
 };
 m.customProgramCacheKey=()=> 'orion-06b-canyon-light-v1';}
 return m;
}
function v171RockButtresses(){
 const G=rockGeo(1),A=new T.MeshPhongMaterial({color:0xcad4dc,map:W.slateT,shininess:4,specular:0x1c2630});if(W.bumpTargets)W.bumpTargets.slate.push(A);if(W.slateBump)bindBump(A,W.slateBump,.8);
 const K=38,M=new T.InstancedMesh(G,A,K),d=new T.Object3D();
 const color=new T.Color();
 for(let i=0;i<K;i++){
  const u=hash(i+80,7),v=hash(i+24,22),side=i%2?1:-1;
  const s=2490+i/K*1925+(u-.5)*48,bank=canyonW(s);
  const x=side*(bank+1.6+v*5);const p=toWorld(s,x,0);
  d.position.set(p[0],-1.6+u*1.35,p[2]);
  d.rotation.set((u-.5)*.8,fr(s).h+v*4,(v-.5)*.55);
  d.scale.set(2.4+3.1*u,2.4+7.5*v,3.8+5.9*u);d.updateMatrix();M.setMatrixAt(i,d.matrix);
  color.setRGB(.37+v*.20,.44+v*.19,.45+u*.16);M.setColorAt(i,color);
 }
 M.instanceMatrix.needsUpdate=true;M.instanceColor.needsUpdate=true;M.frustumCulled=false;F.sc.add(M);return M;
}
function v171Setup(){
 const prev=W.canyon.material,alt=v171Terrain();
 const coldFall=new T.ShaderMaterial({uniforms:W.falls.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:W.falls.vertexShader,fragmentShader:V171_FALL});
 const fall=W.fallMesh;
 const island=W.islandBase.clone();
 /* V178: islas con textura triplanar a dos escalas (sin estirarse en laderas) y capas por píxel: musgo en llano, roca en pendiente, arena y roca mojada en la orilla, nieve en cumbres */
 island.bumpMap=null;
 island.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 v178W,v178N;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv178W=(modelMatrix*vec4(position,1.)).xyz;v178N=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader='varying vec3 v178W,v178N;\n'+sh.fragmentShader.replace('#include <map_pars_fragment>','#include <map_pars_fragment>\nfloat v178H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat v178V(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(v178H(i),v178H(i+vec2(1,0)),f.x),mix(v178H(i+vec2(0,1)),v178H(i+vec2(1,1)),f.x),f.y);}\nvec3 v178T(vec3 p,vec3 b){return texture2D(map,p.zy).rgb*b.x+texture2D(map,p.xz).rgb*b.y+texture2D(map,p.xy).rgb*b.z;}\n').replace('#include <map_fragment>','').replace('#include <color_fragment>',`
   vec3 n=normalize(v178N);vec3 bw=pow(abs(n),vec3(4.));bw/=bw.x+bw.y+bw.z;
   float mac=v178V(v178W.xz*.011)*.65+v178V(v178W.xz*.037)*.35;
   vec3 tex=mix(v178T(v178W*.016,bw),v178T(v178W*.057+vec3(.37,.11,.53),bw),.45);
   float lum=dot(tex,vec3(.299,.587,.114));
   float slope=1.-clamp(n.y,0.,1.),h=v178W.y;
   vec3 rock=mix(vec3(lum),tex,.55)*vec3(.92,.86,.84);
   vec3 moss=tex*mix(vec3(.80,1.05,.72),vec3(1.05,1.0,.70),mac);
   vec3 c=mix(rock,moss,smoothstep(.62,.30,slope)*smoothstep(2.5,7.,h));
   c=mix(c,vec3(.74,.64,.48)*(.55+.9*lum),1.-smoothstep(1.2,4.5+mac*3.,h));
   c=mix(c,vec3(.93,.94,.98)*(.85+.3*lum),smoothstep(68.,84.,h+mac*14.)*smoothstep(.75,.35,slope));
   c*=mix(vec3(.42,.48,.58),vec3(1.),smoothstep(-1.5,1.8,h));
   diffuseColor.rgb*=c*(.82+.36*mac);
  `);
 };
 island.customProgramCacheKey=()=> 'orion-06b-islets-v178';
 if(isMob()){
 island.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 v171Is;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nv171Is=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 v171Is;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float height=v171Is.y;
   float bed=smoothstep(-.45,.64,sin(height*.32+sin(v171Is.x*.085)*.76+sin(v171Is.z*.076)*.83));
   vec3 face=mix(vec3(.43,.43,.58),vec3(.74,.65,.64),bed);
   float darkWater=(1.-smoothstep(0.,8.5,height));
   diffuseColor.rgb*=mix(face,vec3(.27,.29,.45),darkWater*.83);
  `);
 };
 island.customProgramCacheKey=()=> 'orion-06b-islets-v1';}
 const M=v171RockButtresses();
 const ship=new Map();V171.shipInv={value:new T.Matrix4()};
 V171.world={prev,alt,fall,coldFall,baseFall:W.falls,stone:M,ship,island};
 v171Apply();
}
function v171Apply(){
 const a=V171.world;if(!a||!W||!W.canyon)return;const on=V171.on;
 W.canyon.material=on?a.alt:a.prev;
 a.fall.material=on?a.coldFall:a.baseFall;
 for(const {base,alt,meshes} of a.ship.values())for(const o of meshes)o.material=on?alt:base;
 a.stone.visible=on;
 for(const o of W.islands)o.material=on?a.island:W.islandBase;
 V171.water.value=0.;

}
function v171Frame(){
 if(!V171.world)return;const can=smooth(clamp((S.s-(CANYON0-110))/180,0,1))*(1-smooth(clamp((S.s-CANYON1)/130,0,1)));
 V171.water.value=V171.on?can:0;
 V171.wet.value=can;
 V171.world.stone.visible=V171.on&&W.canyon.visible;
 if(V171.on)V171.shipInv.value.copy(S.ship.matrixWorld).invert();
}

function v171Dispose(){
 const a=V171.world;if(!a)return;
 for(const o of [a.alt,a.coldFall,a.island,a.stone.material,...Array.from(a.ship.values(),x=>x.alt)])o.dispose();
 V171.world=null;
}

/* 06B / Brecha de Vesper. Geometry contract: +ox is screen right. */
const W172={start:4050, finish:5120, gate:4500, x:7.6, half:6.4, safe:4.7,
 rings:[[4546,7.3,1.8],[4604,4.0,2.4],[4666,-.3,3.8],[4733,-4.5,4.5]],
 radius:4.6};
function v172Fresh(earned=false){return{route:null,next:0,broken:false,earned,again:false,seen:false,reported:false};}
function v172Cross(prev,now,s){
 const f=(s-prev.s)/(now.s-prev.s);
 return [prev.x+(now.x-prev.x)*f,prev.y+(now.y-prev.y)*f];
}
function v172Advance(q,prev,now){
 const notes=[];
 if(!(now.s>prev.s))return notes;
 if(!q.route&&prev.s<W172.gate&&now.s>=W172.gate){
  const [x]=v172Cross(prev,now,W172.gate);
  q.route=Math.abs(x-W172.x)<=W172.safe?'clean':'wet';
  notes.push(q.route);
 }
 if(q.route!=='clean'||q.broken||q.earned)return notes;
 for(let i=q.next;i<W172.rings.length;i++){
  const [s,x,y]=W172.rings[i];
  if(now.s<s)break;
  if(prev.s>=s){q.broken=true;notes.push('break');break;}
  const [ax,ay]=v172Cross(prev,now,s);
  if(Math.hypot(ax-x,ay-y)>W172.radius){q.broken=true;notes.push('break');break;}
  q.next++;notes.push('ring');
  if(q.next===W172.rings.length){q.earned=true;notes.push('bonus');break;}
 }
 return notes;
}
function v172Setup(){
 S.brecha=v172Fresh();W.brecha={beacons:[],rings:[],audio:null};
 const line=new T.MeshBasicMaterial({color:new T.Color(.29,1.8,1.65),transparent:true,opacity:.83,depthWrite:false,fog:false});
 const gold=new T.MeshBasicMaterial({color:new T.Color(2.15,1.18,.37),transparent:true,opacity:.93,depthWrite:false,fog:false});
 const ghost=new T.MeshBasicMaterial({color:new T.Color(.16,.29,.32),transparent:true,opacity:.46,depthWrite:false,fog:false});
 const mesh=(geo,m,s,x,y)=>{
  const o=new T.Mesh(geo,m),p=toWorld(s,x,y),f=frame(s).f;o.position.set(...p);o.lookAt(p[0]+f[0],p[1]+f[1],p[2]+f[2]);o.renderOrder=5;o.userData.rail172=s;o.visible=false;F.sc.add(o);return o;
 };
 const bar=new T.BoxGeometry(.20,6.0,.22);
 for(const d of [-1,1])for(const y of [-3.6,4.0]){
  W.brecha.beacons.push(mesh(bar,line,W172.gate-2,W172.x+d*(W172.half-.53),y));
 }
 const path=new T.TorusGeometry(3.35,.17,6,36,Math.PI*1.65);
 const arrow=new T.TorusGeometry(4.2,.25,8,36);
 for(const [s,k,y] of [[4396,3,.6],[4441,5,1.1]])W.brecha.beacons.push(mesh(path,line,s,k,y));
 for(const [s,x,y] of W172.rings)W.brecha.rings.push(mesh(arrow,gold,s,x,y));
 Object.assign(W.brecha,{line,gold,ghost});
 if(F.run172){
  S.s=W172.start;S.sec=secAt(S.s).id;S.cp=W172.start;S.inv=0;
  S.hull=72;S.od=38;S.ev=EV.length;for(const r of W.rings){r.m.visible=false;if(r.disc)r.disc.visible=false;} // Course only, no enemy waves or scripted chatter.
 }
}
function v172Update(prev){
 const q=S.brecha;if(!q)return;
 if(S.s<prev.s&&S.s<W172.gate){
  S.brecha=v172Fresh(q.earned);return;
 }
 if(S.dead)return;
 if(!q.seen&&S.s>=4140&&S.s<W172.gate){
  q.seen=true;if(F.run172)say('mara','Busca el hueco a la derecha. Si cruzas por ahí, sigue los cuatro anillos dorados.',4.5);
 }
 const notes=v172Advance(q,prev,{s:S.s,x:S.ox,y:S.oy});
 for(const n of notes){
  if(n==='clean'){
   S.said.falls=1;S.wet=.06;S.white=Math.max(S.white,.09);sfx('dash',.22);kick(.12);
   banner('PASO LIMPIO','Sigue los cuatro anillos',1.25);
  }else if(n==='wet'){
   S.said.falls=1;S.wet=.80;S.white=Math.max(S.white,.27);sfx('dash',.46);kick(.23);
   banner('A TRAVÉS DEL AGUA','Continúa el ascenso',1.3);
  }else if(n==='ring'){
   sfx('power',.47);
  }else if(n==='break'){
   if(F.run172)banner('CADENA INCOMPLETA','La salida sigue abierta',1.2);
  }else if(n==='bonus'){
   S.hull=Math.min(100,S.hull+14);S.od=Math.min(100,S.od+28);S.score+=650;S.rings+=W172.rings.length;
   banner('¡CADENA DE VESPER!','+14 casco · +28 sobrecarga',2.2);sfx('charged',.55);kick(.16);
  }
 }
 if(F.run172&&S.s>=W172.finish&&!S.done){S.done=true;S.endT=.20;}
}
function v172Audio(near){
 const a=W?.brecha;if(!a||!AC||AC.state!=='running')return;
 if(near>.005&&!a.audio){
  try{
   const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);
   let k=55293,slow=0;for(let i=0;i<d.length;i++){k=(Math.imul(k,1664525)+1013904223)|0;const rand=(k>>>0)/4294967296*2.-1.;slow=.969*slow+.031*rand;d[i]=(rand*.27+slow*1.16)*(.88+.12*Math.sin(i/d.length*Math.PI*2));}
   const src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();src.buffer=buf;src.loop=true;f.type='lowpass';f.frequency.value=720;g.gain.value=0;src.connect(f);f.connect(g);g.connect(AC.destination);src.start();a.audio={src,f,g};
  }catch(_){return;}
 }
 if(!a.audio)return;
 const {g,f}=a.audio,cover=S.wet>.15;
 g.gain.setTargetAtTime(F.paused?0:near*(cover?.19:.125),AC.currentTime,.11);
 f.frequency.setTargetAtTime(cover?410:1100,AC.currentTime,.16);
}
function v172Frame(){
 const w=W.brecha,q=S.brecha;if(!w||!q)return;
 const range=S.s>4080&&S.s<W172.gate+4;
 w.beacons.forEach(o=>{o.visible=range&&o.userData.rail172>S.s+7;});w.line.opacity=.58+.23*Math.sin(S.t*3.6);
 for(let i=0;i<w.rings.length;i++){
  const o=w.rings[i],rr=W172.rings[i],d=rr[0]-S.s;
  o.visible=q.route!=='wet'&&!q.earned&&i>=q.next&&d>0&&d<225;
  o.material=q.broken?w.ghost:w.gold;o.scale.setScalar(i===q.next&&!q.broken?1+.06*Math.sin(S.t*6):.90);
 }
 v172Audio(smooth(clamp((S.s-(W172.gate-270))/245,0,1))*(1-smooth(clamp((S.s-W172.gate)/115,0,1))));
 const el=F.hud.brecha;if(!el)return;
 const show=S.s>=4130&&S.s<4850&&!S.dead&&!F.paused;
 el.hidden=!show;
 if(show){
  const label=q.earned?'CADENA COMPLETA · BONIFICACIÓN':q.route==='wet'?'RUTA DE AGUA · ASCENSO LIBRE':q.broken?'CADENA INCOMPLETA · SIGUE VOLANDO':q.route==='clean'?'CADENA '+q.next+'/'+W172.rings.length:'BRECHA A LA DERECHA · CADENA OPCIONAL';
  if(el.textContent!==label)el.textContent=label;
  el.dataset.outcome=q.route||'approach';
 }
}
function v172Dispose(){
 const w=W?.brecha;if(!w)return;
 if(w.audio){try{w.audio.src.stop();w.audio.src.disconnect();w.audio.f.disconnect();w.audio.g.disconnect();}catch(_){}}
 for(const m of [w.line,w.gold,w.ghost])m.dispose();
}

/* ORION 06B / Local vertex AO baked on the exact procedural craft's triangles. */
const W173={on:true, u:{value:0},ok:false,view:0, stats:null,profile:null};
function v173Apply(){
 W173.u.value=W173.ok&&V171.on&&W173.on?.98:0;
 const label=W173.on&&W173.ok?'AO nave: sí':'AO nave: no';
 for(const id of ['ao173toggle','ao173quick']){
  const e=v176El(id);if(e){e.textContent=label;e.setAttribute('aria-pressed',String(W173.on&&W173.ok));e.disabled=!W173.ok;}
 }
 document.body.dataset.ao173=W173.u.value?'on':'off';
}
function v173Buttons(){
 for(const id of ['ao173toggle','ao173quick'])v176El(id).onclick=()=>{W173.on=!W173.on;v173Apply();};
 v176El('ao173view').onclick=()=>{
  W173.view=1-W173.view;
  v176El('ao173view').textContent=W173.view?'Vista: superior':'Vista: tres cuartos';
 };
 v176El('ao173fly').onclick=()=>{
  if(!F.inspect173||!S)return;
  F.inspect173=false;S.s=W172.start;S.ox=S.tox=0;S.oy=S.toy=0;F.camI=0;F.camRoll=0;F.paused=false;
  document.body.classList.remove('review173');
 };
 v176El('ao173menu').onclick=()=>{if(F.inspect173)end(false,true);};
}

/* V174 / ORION: Pass only for the rehearsal of the waterfall exit. World units in rail space. */
const A174={near:4425,far:4990};
const m174=(color,roughness,metalness=0,env=null,envMapIntensity=.28)=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness,metalness,envMap:env,envMapIntensity});
function v174Schist(seed){
 const ring=9,P=[],C=[],I=[],row=[[-1,.56],[-.72,.91],[-.41,.97],[-.24,.80],[-.14,1.0],[.22,.91],[.37,.79],[.62,.74],[.85,.56],[1,.31]];
 const cl=[new T.Color(0x26373e),new T.Color(0x40525b),new T.Color(0x827c6a),new T.Color(0x9b8064),new T.Color(0x635659)];
 const sx=seed*.113;
 for(let j=0;j<row.length;j++){
  const [y,r]=row[j];
  for(let k=0;k<ring;k++){
   const a=k/ring*Math.PI*2,geo=.84+hash(k+seed,j%3)*.33,tilt=Math.cos(a+sx)*.095;
   P.push(Math.cos(a)*r*geo+y*.16,y+tilt+hash(k+50,j)*.09,Math.sin(a)*r*geo+y*.07);
   const v=cl[j===0?0:j===1||j===3?1:j===5||j===7?3:j===2||j===6||j===8?2:4].clone();
   v.multiplyScalar(.79+.31*hash(j+88,k+seed));C.push(v.r,v.g,v.b);
   if(j<row.length-1){const a=j*ring+k,b=j*ring+(k+1)%ring;I.push(a,a+ring,b,b+ring,b,a+ring);}
  }
 }
 for(let k=1;k<ring-1;k++){let q=(row.length-1)*ring;I.push(0,k,k+1,q,q+k+1,q+k);}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g=g.toNonIndexed();g.computeVertexNormals();
 return g;
}
function v174Walls(){
 const root=new T.Group(),m=new T.MeshStandardMaterial({color:0xaeb5b4,vertexColors:true,roughness:.95,metalness:0,side:T.DoubleSide});
 m.extensions={derivatives:true};
 m.onBeforeCompile=sh=>{
  sh.uniforms.stoneColor174={value:W.rock};
  sh.vertexShader='varying vec3 worldStone174;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   worldStone174=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `);
  sh.fragmentShader='varying vec3 worldStone174;uniform sampler2D stoneColor174;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 surf=abs(normalize(cross(dFdx(worldStone174),dFdy(worldStone174))));
   vec3 w=pow(surf,vec3(3.));w/=max(.001,w.x+w.y+w.z);
   vec3 pr=worldStone174*vec3(.039,.064,.039);
   vec3 rock=texture2D(stoneColor174,pr.zy).rgb*w.x
      +texture2D(stoneColor174,pr.xz).rgb*w.y+texture2D(stoneColor174,pr.xy).rgb*w.z;
   float luma=dot(rock,vec3(.2126,.7152,.0722));
   diffuseColor.rgb*=mix(vec3(.19,.28,.30),rock*.63+vec3(.044,.075,.091),.80)*(.81+.28*luma);
   diffuseColor.rgb*=mix(.67,1.,smoothstep(1.,27.,worldStone174.y));
  `);
 };
 m.customProgramCacheKey=()=> 'ORION-174-slate-world-triplanar';
 // Distinct half-profiles: slab tips reach the visual canyon, never the player rail.
 const pieces=[];
 for(const sign of [-1,1]){
  for(let j=0;j<10;j++){
   const h=hash(j+31,sign*4),u=hash(j+44,sign*8),s=4507+j*28+h*16;
   const w=Math.max(26,canyonW(s));
   pieces.push([s,sign*(w-1.6+h*5),-1.3,4.4+h*4.2,3.8+u*5.5,8+u*7,sign,u]);
  }
  for(let i=0;i<12;i++){
   const v=hash(i+44,sign),p=hash(i+24,sign),s=4509+i*26+(v-.5)*12;
   const band=1-smooth(clamp((s-4770)/63,0,1));
   const center=(s<4710?canyonW(s)+4:canyonW(s)+2);
   const width=6.9+5.4*v,h=(27+26*p)*(.5+band*.5),len=10+12*p;
   pieces.push([s,sign*(Math.max(31,center)+width*.70),h*.50-3,width*.93,h,len*1.14,sign,v]);
   if(i%2===0)pieces.push([s+6,sign*(Math.max(31,center)+width*.8+6),h*.79,width*.9,h*.75,len*1.48,sign,p]);
   if(i%2===1)pieces.push([s-8,sign*(Math.max(28,center)+2.4),3.7,4.7+v*2,6+10*p,11+v*4,sign,p]);
  }
 }
 // Outer cliffs silhouette after the last bend, leaving sky in the direction of climb.
 for(const k of [[4782,-1,48,13,51,25],[4810,-1,64,18,72,37],[4842,1,68,16,53,35],[4877,1,84,21,66,34],[4878,-1,86,22,81,40]]){
  const [s,sign,x,w,h,l]=k;pieces.push([s,sign*x,h*.49-1,w,h,l,sign,.64]);
 }
 const d=new T.Object3D();
 for(let variant=0;variant<3;variant++){
  const list=pieces.filter((_,i)=>i%3===variant);const mesh=new T.InstancedMesh(v174Schist(13+variant*71),m,list.length);
  list.forEach(([s,x,y,rx,h,rz,side,v],i)=>{
   const p=toWorld(s,x,0),f=fr(s);d.position.set(p[0],y,p[2]);
   d.scale.set(rx,h*.50,rz);d.rotation.set((v-.5)*.24,f.h+(v-.5)*.67,side*(.04+v*.12));d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
   mesh.setColorAt(i,new T.Color().setRGB(.83+.29*v,.84+.21*v,.92+.12*v));
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;root.add(mesh);
 }
 root.visible=false;F.sc.add(root);return{root,pieces:pieces.length,mat:m};
}
function v174Setup(){
 if((!F.run172&&!F.full176)||F.inspect173)return;
 const stone=v174Walls();
 W.hero174={stone,on:true};
 const base=V171.world.alt,m=base.clone(),hook=base.onBeforeCompile;
 const fade={value:0};W.hero174.fade=fade;
 m.onBeforeCompile=function(sh,r){
  hook.call(this,sh,r);sh.uniforms.u174=fade;
  sh.fragmentShader='uniform float u174;\n'+sh.fragmentShader.replace('#include <output_fragment>',`
   float ll=dot(outgoingLight,vec3(.2126,.7152,.0722));
   outgoingLight=mix(outgoingLight, mix(outgoingLight,vec3(ll*.88,ll*.99,ll*1.05),.61)*.71,u174);
   #include <output_fragment>
  `);
 };
 m.customProgramCacheKey=()=> 'ORION-canyon-v174-wet-exit';
 W.hero174.m=m;v174Apply();
}
function v174Apply(){
 const H=W?.hero174;if(!H)return;
 W.canyon.material=H.on?H.m:(V171.on?V171.world.alt:V171.world.prev);v175Apply();
 const b=v176El('a174toggle');if(b){b.textContent=H.on?'Arte: nuevo':'Arte: anterior';b.setAttribute('aria-pressed',String(H.on));}
}
/* V178 · modelos GLB (assets/v178): cazas Cuña/Tenaza/Ancla de ORION II como enemigos */
function v178Gltf(file,cb){F.v178n=(F.v178n||0)+1;const w=W,go=()=>new T.GLTFLoader().load(BASE+'../v178/'+file,g=>{F.v178n--;if(W!==w||!F.on)return;(W.v178=W.v178||[]).push(g.scene);g.scene.traverse(o=>{if(o.isMesh){o.material.envMap=W.env;o.material.envMapIntensity=.55;}});cb(g.scene);},undefined,e=>{F.v178n--;console.warn('V178',file,e);});
 if(T.GLTFLoader)go();else{const q=v178Gltf.q=v178Gltf.q||[];q.push(go);if(q.length===1){const sc=document.createElement('script');sc.src=BASE+'../v178/gltf-loader.js';sc.onload=()=>{q.splice(0).forEach(f=>f());};document.head.appendChild(sc);}}}
/* escala 2.6: misma envergadura que el caza procedural anterior (±4), para no cambiar la lectura ni el tamaño aparente */
function v178Enemies(){
 v178Gltf('cuna.glb',m=>{m.scale.setScalar(2.6);W.M.fighter=m;const sw=m.clone();sw.scale.setScalar(1.6);W.M.swarm=sw;});
 v178Gltf('tenaza.glb',m=>{m.scale.setScalar(2.6);W.M.tenaza=m;});
 v178Gltf('ancla.glb',m=>{m.scale.setScalar(2.6);W.M.ancla=m;});
}
/* V178 · luz dinámica (solo escritorio): fogonazos de explosión con 4 luces fijas (sin recompilar shaders), destello de disparo y luz de motor */
function v178Lights(){
 W.dl178=null;if(!v170Hi())return;
 const L={pool:[],muz:new T.PointLight(0xffe2b0,0,26,2),eng:new T.PointLight(0x5fd8ff,0,34,2),last:performance.now()};
 for(let i=0;i<4;i++){const l=new T.PointLight(0xff9a4a,0,60,2);l.userData={t:1,d:1,i0:0};F.sc.add(l);L.pool.push(l);}
 L.muz.position.set(0,.3,6.2);L.eng.position.set(0,0,-7);S.ship.add(L.muz,L.eng);W.dl178=L;
}
function v178Flash(p,i0,dist,col,d){
 const L=W?.dl178;if(!L)return;
 let l=L.pool[0];for(const x of L.pool)if(x.intensity<l.intensity)l=x;
 l.position.set(p[0],p[1]+2,p[2]);l.color.set(col);l.distance=dist;l.userData={t:0,d,i0};l.intensity=i0;
}
function v178Frame(){
 const L=W?.dl178;if(!L)return;const now=performance.now(),dt=Math.min(.05,(now-L.last)/1000);L.last=now;
 for(const l of L.pool){const u=l.userData;if(u.t<u.d){u.t+=dt;const k=1-Math.min(1,u.t/u.d);l.intensity=u.i0*k*k;}else l.intensity=0;}
 L.muz.intensity=(S.muz||0)>0?3.2:L.muz.intensity*.6;
 L.eng.intensity=(S.dead?0:1.4+(S.odT>0?1.6:0))*(.85+.15*Math.sin(now*.047)*Math.sin(now*.013));
}
function v174Frame(sp,sd){
 const H=W?.hero174;if(!H?.on){if(H){H.stone.root.visible=false;H.fade.value=0;}return;}
 for(const f of S.ship.flames){f.scale.z*=.92;f.material.opacity=.62;}
 const s=S.s, near=smooth(clamp((s-4210)/140,0,1)), cut=1-smooth(clamp((s-4790)/220,0,1));
 H.fade.value=near*cut;
 H.stone.root.visible=s>A174.near-65&&s<A174.far;
 // Cool water corridor, then warm side key from the far opening. Never touch global exposure.
 const reveal=smooth(clamp((s-4503)/84,0,1))*(1-smooth(clamp((s-4770)/180,0,1)));
 const cool=H.fade.value*(1-reveal);
 W.hemi.color.lerp(tC1,cool*.58+reveal*.30);
 W.hemi.groundColor.lerp(tC2,H.fade.value*.76);
 W.hemi.intensity*=1-.15*H.fade.value;
 W.sun.color.lerp(tC3,reveal*.88);W.sun.intensity*=1+reveal*.24-cool*.20;
 const side=frame(s).r;
 W.sun.position.x+=(-side[0]*80-sd.x*36)*reveal;
 W.sun.position.z+=(-side[2]*80-sd.z*36)*reveal;W.sun.position.y+=43*reveal;
 const f=W.seaU;f.glit.value*=1+reveal*.64-cool*.18;
 if(F.review174)document.body.dataset.arte174=String(H.on);
}
function v174Review(set){
 if(!F.review174||!W.hero174)return;
 F.paused=true;F.camI=0;F.camRoll=0;F.wet175=set===1;
 if(set===1){S.s=4547;S.ox=S.tox=5.6;S.oy=S.toy=1.6;}
 else{S.s=4674;S.ox=S.tox=-.4;S.oy=S.toy=3.0;}
 S.wet=0;S.white=0;S.trauma=0;S.trail=[[],[]];S.brecha.route='clean';S.brecha.next=set===1?0:2;
}
function v174Buttons(){
 v176El('a174toggle').onclick=()=>{if(W?.hero174){W.hero174.on=!W.hero174.on;v174Apply();}};
 v176El('a174entry').onclick=()=>v174Review(1);
 v176El('a174hero').onclick=()=>v174Review(2);
 v176El('a174fly').onclick=()=>{
  if(!F.review174)return;F.review174=false;F.wet175=false;A175.detail=false;F.cam.fov=62;F.cam.updateProjectionMatrix();document.body.classList.remove('review174');
  F.camI=0;F.camRoll=0;S.s=W172.start;S.cp=W172.start;S.brecha=v172Fresh();S.ox=S.tox=S.oy=S.toy=0;F.paused=false;
 };
 v176El('a174back').onclick=()=>{if(F.review174)end(false,true);};
}

/* V175 / New 06B hull: mesh-derived ambient visibility + short-lived spray sheen. */
const A175={on:true,detail:false,ao:{value:0},wet:{value:0},warm:{value:0},stats:null,profile:null,ready:false};
function v175Apply(){
 const H=W?.hero174;
 A175.ao.value=A175.ready&&A175.on&&H?.on?1:0;
 if(!A175.ao.value){A175.wet.value=0;A175.warm.value=0;}
 const b=v176El('a175finish');if(b){b.disabled=!A175.ready;b.textContent=A175.on?'Acabado: sí':'Acabado: no';b.setAttribute('aria-pressed',String(A175.on&&A175.ready&&!!H?.on));}
}
function v175Frame(){
 const H=W?.hero174;if(!H?.on||!A175.on||!A175.ready){A175.wet.value=0;A175.warm.value=0;return;}
 const s=S.s,delta=s-W172.gate;
 const approach=.11*smooth(clamp((delta+96)/96,0,1));
 const tail=delta<0?0:Math.exp(-delta/137)*smooth(clamp(delta/13,0,1));
 const hard=(F.review174&&F.wet175)||S.brecha?.route==='wet';
 A175.wet.value=clamp(approach*(1-smooth(clamp(delta/46,0,1)))+tail*(hard?1:.35),0,1);
 A175.warm.value=smooth(clamp((delta-20)/139,0,1));
}
function v175Buttons(){
 v176El('a175finish').onclick=()=>{A175.on=!A175.on;v175Apply();};
 v176El('a175detail').onclick=()=>{
  if(!F.review174)return;A175.detail=!A175.detail;F.camI=0;F.camRoll=0;
  v176El('a175detail').textContent=A175.detail?'Vista: detalle':'Vista: vuelo';
 };
}

window.v173InitUI=v173Buttons;window.v174InitUI=v174Buttons;window.v175InitUI=v175Buttons;
/* Extra visual banks as an optional layer in the entire 06B. */
function phaseBanksSetup(){
 const H=W?.hero174;if(!F.full176||!H)return;
 const root=new T.Group(), obj=new T.Object3D(), m=H.stone.mat;
 const feet=[];
 for(const side of [-1,1]) for(let i=0;i<34;i++){
  const h=hash(i+301,side*11),u=hash(i+74,side*7);
  const rail=2485+i*56+h*26;
  const wall=canyonW(rail);
  const lateral=side*Math.max(24.5,wall+1+h*3);
  feet.push([rail,lateral,-1+u*1.1,3.8+u*3.1,2.4+h*4.4,6.8+8.1*u,side,h]);
  if(i%4===0){
   const H2=10+12*h;
   feet.push([rail+5,side*(Math.max(28,wall)+10+u*5),H2*.87,5.6+u*3.0,H2,10.4+h*6.2,side,u]);
  }
 }
 for(let k=0;k<2;k++){
  const batch=feet.filter((_,i)=>i%2===k), mesh=new T.InstancedMesh(v174Schist(209+k*79),m,batch.length);
  for(let i=0;i<batch.length;i++){
   const [s,x,y,rx,ry,rz,side,v]=batch[i],p=toWorld(s,x,0);
   obj.position.set(p[0],y,p[2]);obj.scale.set(rx,ry,rz);obj.rotation.set((v-.5)*.11,fr(s).h+(v-.5)*.5,side*.075);obj.updateMatrix();
   mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color().setRGB(.83+.19*v,.91+.11*v,.95+.16*v));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;root.add(mesh);
 }
 root.visible=false;F.sc.add(root);W.phase176Banks=root;H.stone.pieces+=feet.length;
}
function phaseBanksFrame(){
 if(!W.phase176Banks)return;
 const H=W.hero174,s=S.s;
 W.phase176Banks.visible=H.on&&s>2170&&s<4410;
 if(!H.on)return;
 const gorge=smooth(clamp((s-2310)/230,0,1))*(1-smooth(clamp((s-4210)/180,0,1)));
 H.fade.value=Math.max(H.fade.value,gorge*.48);
 // Cool shadow in the earlier stone corridor, without eating the rings.
 W.hemi.groundColor.lerp(tC4,gorge*.34);
}
function phaseLabJump(s){
 if(!F.lab176)return;
 F.paused=true;document.body.classList.add('abfz');
 const st=S;if(!st)return;
 S.E.forEach(e=>{if(e.mesh)F.sc.remove(e.mesh);});S.E=[];
 if(S.boss){F.sc.remove(S.boss.G);S.boss=null;}
 S.s=s;S.cp=secAt(s).s+10;S.sec=secAt(s).id;
 S.ox=S.tox=s===4405?4.6:s===4674?-.5:0;S.oy=S.toy=s===4674?3.0:s>=11300?3.6:0;
 S.inv=0;S.trail=[[],[]];S.wet=0;S.white=0;S.trauma=0;S.talkT=0;S.bannerT=0;S.brecha=v172Fresh();
 if(s>=4500){S.brecha.route='clean';S.brecha.next=s>=4674?2:0;}
 F.camI=0;F.camRoll=0;F.cam.fov=62;F.cam.updateProjectionMatrix();
 while(S.ev<EV.length&&EV[S.ev][0]<s)S.ev++;
 while(S.ev>0&&EV[S.ev-1][0]>s)S.ev--;
 if(s>=11300){
  spawnBoss();S.boss.dist=103;S.boss.s=s+103;S.boss.oy=5.0;
  S.boss.G.position.set(...toWorld(S.boss.s,S.boss.ox,S.boss.oy));
  for(const p of S.boss.parts)partPos(S.boss,p);
 }
}

/* Vesper complete / coast and ascent using existing geometry and atlas. */
function phaseAtmoSetup(){
 if(!W||W.phaseAtmo||!W.islandBase||!W.puffs||!W.cfU)return;
 const island=W.islandBase.clone();
 island.onBeforeCompile=sh=>{
  sh.uniforms.phaseRockTex={value:W.rock};
  sh.vertexShader='varying vec3 vPhaseIsland;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPhaseIsland=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 vPhaseIsland; uniform sampler2D phaseRockTex;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=vPhaseIsland;
    float grain=dot(texture2D(phaseRockTex,p.xz*.052 + vec2(p.y*.012,0.)).rgb,vec3(.2126,.7152,.0722));
    float seams=smoothstep(.57,.84,sin(p.y*.46+sin(p.x*.081+p.z*.039)*1.01));
    float wet=1.-smoothstep(.2,8.8,p.y);
    float rim=(1.-smoothstep(.10,2.1,abs(p.y-1.10)))*(.61+grain*.39);
    diffuseColor.rgb*=mix(vec3(.63,.73,.85),vec3(.45,.69,.72),wet)*(.71+.56*grain)*(1.-seams*.15);
    diffuseColor.rgb+=vec3(.039,.052,.054)*rim;
  `);
 };
 island.customProgramCacheKey=()=> 'ORION-complete-shore-v1';
 const puff=W.puffs.material;
 W.phaseAtmo={island,puff,used:false,origVs:puff.vertexShader,origFs:puff.fragmentShader,cloudBlend:{value:0},lift:{value:0},
  lit:W.cfU.lit.value.clone(),shd:W.cfU.shd.value.clone(),newLit:new T.Vector3(1.36,1.20,1.13),newShd:new T.Vector3(.29,.34,.48),fog:W.cfU.fogD.value,seaNormals:W.seaU.nStr.value,seaFog:W.seaU.fogD.value};
}
function phaseAtmoFrame(active=true){
 const q=W?.phaseAtmo;if(!q)return;
 if(q.used!==active){
   q.used=active;
   const u=q.puff.uniforms;
   if(active){
     for(const m of W.islands)m.material=q.island;
     u.phaseCloud={value:0};u.phaseLift={value:0};q.cloudBlend=u.phaseCloud;q.lift=u.phaseLift;
     q.puff.vertexShader='varying float vPhaseCloudHeight;\n'+q.origVs.replace('vD=d;','vD=d;vPhaseCloudHeight=ip.y;');
     q.puff.fragmentShader='uniform float phaseCloud,phaseLift; varying float vPhaseCloudHeight;\n'+q.origFs.replace('c=mix(c,fogC,1.-exp(-vD*fogD));',`float top=smoothstep(164.,372.,vPhaseCloudHeight);
       float edge=smoothstep(.26,.64,vUv.y);
       vec3 storm=mix(vec3(.62,.76,.95),vec3(.88,.90,1.),top);
       vec3 rim=mix(vec3(.94,.88,.84),vec3(1.18,1.05,.86),phaseLift);
       c*=mix(vec3(1.),mix(storm,rim,edge),phaseCloud*.83);
       c=mix(c,fogC,1.-exp(-vD*fogD*(1.+phaseCloud*.22)));`);
   }else{
     for(const m of W.islands)m.material=V171.on&&V171.world?V171.world.island:W.islandBase;
     q.puff.vertexShader=q.origVs;q.puff.fragmentShader=q.origFs;
     W.cfU.lit.value.copy(q.lit);W.cfU.shd.value.copy(q.shd);W.cfU.fogD.value=q.fog;
     W.seaU.nStr.value=q.seaNormals;W.seaU.fogD.value=q.seaFog;
   }
   q.puff.needsUpdate=true;
 }
 if(!active)return;
 if(W.islands.length&&W.islands[0].material!==q.island)for(const m of W.islands)m.material=q.island;
 const s=S.s, ramp=(a,b)=>smooth(clamp((s-a)/(b-a),0,1));
 const marine=1-ramp(1840,2540);
 const banks=ramp(4870,5240)*(1-ramp(6940,7570));
 const lift=ramp(5750,6580);
 q.cloudBlend.value=banks;q.lift.value=lift;
 W.seaU.nStr.value=q.seaNormals*(1+.12*marine);
 W.seaU.fogD.value=q.seaFog*(1-.16*marine);
 if(marine>.001){
  W.seaU.glit.value*=1+.18*marine;
 }
 W.cfU.lit.value.copy(q.lit).lerp(q.newLit,banks);
 W.cfU.shd.value.copy(q.shd).lerp(q.newShd,banks);
 W.cfU.fogD.value=q.fog*(1+.12*banks);
}

/* Vesper complete / orbital sky, decorative rock and frigate exterior. */
function phaseOrbitSetup(){
 if(!W.belt||!W.M?.ast)return;
 const oldBelt=W.belt.material,oldAst=W.M.ast.material;
 const coldBelt=oldBelt.clone(),coldAst=oldAst.clone();
 coldBelt.color.set(0x919ba8);coldAst.color.set(0xb7b09d);
 const count=matchMedia('(pointer:coarse)').matches?144:260;
 const P=new Float32Array(count*3),C=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const y=1-2*(i+.5)/count,a=i*2.39996323,r=Math.sqrt(1-y*y),k=i*3;
  P[k]=Math.cos(a)*r*1450;P[k+1]=y*1450;P[k+2]=Math.sin(a)*r*1450;
  const lum=.45+.45*Math.sin(i*37.81)**2;
  C[k]=lum*(i%9===0?1:.64);C[k+1]=lum*(i%9===0?.73:.80);C[k+2]=lum*(i%9===0?.55:1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(P,3));geo.setAttribute('color',new T.BufferAttribute(C,3));
 const stars=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:1.55,sizeAttenuation:false,transparent:true,opacity:.0,depthWrite:false,fog:false}));
 stars.renderOrder=-4;stars.frustumCulled=false;stars.visible=false;F.sc.add(stars);
 const sk=W.sky.material, shade={value:0}, view={value:new T.Vector3(0,0,1)};
 sk.uniforms.bossSky176=shade;sk.uniforms.bossView176=view;
 sk.fragmentShader='uniform float bossSky176; uniform vec3 bossView176;\n'+sk.fragmentShader.replace('gl_FragColor=vec4(skyC(normalize(vD)),1.);',`
  vec3 ray=normalize(vD),c=skyC(ray);
  float mask=smoothstep(.62,.97,dot(ray,bossView176));
  float b=bossSky176*(.19+.57*mask);
  c=mix(c,c*vec3(.39,.55,.72)+vec3(.019,.024,.039),b);
  gl_FragColor=vec4(c,1.);
 `);
 sk.needsUpdate=true;
 W.orbit06b={stars,shade,view,oldBelt,oldAst,coldBelt,coldAst,applied:false,frigate:new WeakMap(),h:new T.Color(0x91bbdf),g:new T.Color(0x1b2b4c),key:new T.Color(0xffdfaa),fog:new T.Color(0x101b2c)};
}
function phaseOrbitFacade(G,o){
 let out=o.frigate.get(G);if(out)return out;
 const armor=[];for(const m of G.children){if(!m.isMesh||!m.material?.isMeshToonMaterial)continue;
  const contrast=m.position.y>3?0xb7b3af:m.position.x===0?0x8795a7:0x5f7086;
  armor.push([m.material,m.material.color.clone(),new T.Color(contrast)]);
 }
 const p=[];for(const side of [-1,1]){
  const x=side*6.055;
  for(let i=0;i<14;i++){const z=-21+i*3.1, y=i%3===0?2.16:1.91;p.push(x,y,z,x,y,z+(i%3===0?1.90:.95));}
  for(const z of [-18,-11,-4,4,11,18])p.push(x,-2.14,z,x,-.89,z+.38);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const seams=new T.LineSegments(g,new T.LineBasicMaterial({color:0xc2a77e,transparent:true,opacity:.72,depthWrite:false}));
 seams.visible=false;G.add(seams);out={armor,seams,enabled:false};o.frigate.set(G,out);return out;
}
function phaseOrbitFrame(enabled=true){
 const o=W?.orbit06b;if(!o)return;
 const s=S.s, blend=enabled?smooth(clamp((s-7140)/680,0,1)):0;
 const active=blend>.001;
 o.stars.visible=active;
 o.shade.value=active&&S.boss?smooth(clamp((s-(BOSS0-40))/290,0,1)):0;
 if(o.shade.value>0)F.cam.getWorldDirection(o.view.value);
 if(active){
  o.stars.position.copy(F.cam.position);o.stars.material.opacity=.58*blend;
  const belt=smooth(clamp((s-BELT0+340)/620,0,1))*(1-smooth(clamp((s-BOSS0+360)/750,0,1)));
  W.hemi.color.lerp(o.h,.62*blend);W.hemi.groundColor.lerp(o.g,.66*blend);
  W.hemi.intensity+=blend*(.20+.13*belt);
  W.sun.color.lerp(o.key,.40*blend);W.sun.intensity*=1-.15*blend;
  const right=frame(s).r; W.sun.position.x+=right[0]*52*blend;W.sun.position.z+=right[2]*52*blend;
  F.sc.fog.color.lerp(o.fog,blend*.80);F.sc.fog.near=lerp(F.sc.fog.near,380,blend*.68*belt);F.sc.fog.far=lerp(F.sc.fog.far,2450,blend*.72);
 }
 if(o.applied!==active){W.belt.material=active?o.coldBelt:o.oldBelt;W.M.ast.material=active?o.coldAst:o.oldAst;o.applied=active;}
 const boss=S.boss;if(!boss?.G||(!active&&!o.frigate.has(boss.G)))return;
 const layer=phaseOrbitFacade(boss.G,o);if(layer.enabled===active)return;
 layer.enabled=active;layer.seams.visible=active;
 for(const [mat,orig,finish] of layer.armor)mat.color.copy(active?finish:orig);
}

window.V158={launch,state:()=>S,phaseLabJump,get on(){return F.on;},set bot(v){F.bot=!!v;},pause(){if(F.on){F.paused=true;if(F.extHandler&&F.extHandler.pause)F.extHandler.pause();}},end,jump(s){if(S){S.s=s;F.camI=0;while(S.ev<EV.length&&EV[S.ev][0]<s-5)S.ev++;}},get q(){return F.q;},acabado175(){return {ready:A175.ready,on:!!A175.ao.value,wet:A175.wet.value,warm:A175.warm.value,profile:A175.profile,stats:A175.stats,detail:A175.detail};},dbg(k){F.dbg=k;},v170(on){V170.on=on!==false;v170Apply();return V170.on;},v170mode(m){if(F.run172||F.full176&&!F.lab176)m='c';V170.on=m!=='a';V170.shadow=m==='b';V171.on=m==='c';V171.ui=m;if(F.full176&&W?.hero174)W.hero174.on=m==='c';v170Apply();v171Apply();v173Apply();v174Apply();return m;},get v170hi(){return V170.hi;},arte174(){const a=W?.hero174;return{ready:!!a,on:!!a?.on,ship:a?.neo.children.length||0,rocks:a?.stone.pieces||0,review:F.review174};},shipAO(){return {ok:W173.ok,on:!!W173.u.value,stats:W173.stats,profile:W173.profile,view:W173.view,review:F.inspect173};},setReviewPause(v){if(F.on)F.paused=!!v;},luzEstado(){return {s:S.s,camera:F.cam.position.toArray(),quaternion:F.cam.quaternion.toArray(),mode:V171.ui,ex:F.P.comp.uniforms.ex.value,water:V171.water.value,wet:V171.wet.value,shadows:F.ren.shadowMap.enabled,quality:F.q};},dbgV170(){const sp=shipPos(),b=V170.blob,c=F.cam.position;return JSON.stringify({ship:sp.map(v=>+v.toFixed(1)),blob:[b.position.x,b.position.y,b.position.z].map(v=>+v.toFixed(1)),vis:b.visible,op:+b.material.opacity.toFixed(2),cam:[c.x,c.y,c.z].map(v=>+v.toFixed(1)),L:v170L?[v170L.x,v170L.y,v170L.z].map(v=>+v.toFixed(2)):null,shadow:F.ren.shadowMap.enabled});},
 _core:{F,isMob,getT:()=>T,getW:()=>W,setW:w=>{W=w;},dom,size,glOK,failGL,ldBack,needThree,preloadAssets,setLoad,nextFrame,postInit,postSize,postRender,skyTex,skyMat,SKIES,lin,boxProjectUVs,makeBump,bindBump,buildOrion,mergeByMat,hullModel,buildFighter,buildDrone,buildMine,buildMissile,toonify,tameShip,glowTex,canvasTex,acInit,sfx,music,TALK,PRELOAD_FILES,V170R}};
})();

