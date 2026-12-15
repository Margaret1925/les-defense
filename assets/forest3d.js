/* 3D‑лес из моделей игры «ЛЕС»: берёзы, дубы, хвойные, плакучее дерево, дерево с дуплом,
   папоротники, трава, кусты, грибы, камни, пни. Мини‑движок WebGL: туман, луна, фонарик, ходьба. */
(function(){
const S=window.SCENE;if(!S)return;
const cv=document.getElementById('scene');
const gl=cv.getContext('webgl',{antialias:true,alpha:false});
if(!gl){cv.style.background='#050807';return;}
gl.getExtension('OES_element_index_uint');
const bin=(()=>{const b=atob(S.bin),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;})();
const VS=`attribute vec3 p;attribute vec3 n;attribute vec2 u;
uniform mat4 vp;uniform mat4 m;uniform float t;uniform float wind;
varying vec3 wp;varying vec3 wn;varying vec2 vu;
void main(){vec4 w=m*vec4(p,1.0);
 if(wind>0.0){float h=max(p.y,0.0);float s=(sin(t*1.4+w.x*.4+w.z*.3)+.5*sin(t*2.3+w.z*.9))*wind*h;w.x+=s*.05;w.z+=s*.03;}
 wp=w.xyz;wn=normalize((m*vec4(n,0.0)).xyz);vu=u;gl_Position=vp*w;}`;
const FS=`precision mediump float;
uniform sampler2D tx;uniform sampler2D tx2;uniform sampler2D tx3;uniform float kind;uniform float gmode;
uniform vec3 cam;uniform vec3 sdir;uniform vec3 fogc;uniform float fogd;uniform vec3 amb;uniform vec3 moon;uniform float lamp;
varying vec3 wp;varying vec3 wn;varying vec2 vu;
float px(float z){return sin(z*.035)*3.2+sin(z*.011)*6.0;}
void main(){vec4 c;
 if(gmode>0.5){
  vec2 q=wp.xz;vec3 a=texture2D(tx,q/3.1).rgb;vec3 b=texture2D(tx2,vec2(q.y,-q.x)/4.3).rgb;
  float nz=.5+.25*sin(q.x*.21+sin(q.y*.13)*2.)+.25*sin(q.y*.17+q.x*.05);
  vec3 g=mix(a,b,smoothstep(.35,.65,nz))*(.75+.5*nz);
  vec3 d=texture2D(tx3,q/2.2).rgb*vec3(.85,.78,.7);
  float path=smoothstep(1.9,1.0,abs(q.x-px(q.y)));
  c=vec4(mix(g,d,path*.85),1.0);
 } else {c=texture2D(tx,vu);if(kind>0.5&&c.a<0.5)discard;}
 vec3 N=normalize(wn);vec3 dv=wp-cam;float dist=length(dv);vec3 dn=dv/dist;
 if(gmode<0.5&&dist<2.2)discard;
 float ml=dot(N,normalize(vec3(-0.35,0.8,0.45)));
 float two=step(0.5,kind);ml=mix(max(ml,0.0),abs(ml)*.7+.3,two);
 float ca=dot(dn,sdir);float spot=smoothstep(0.80,0.95,ca)*(0.85+0.15*smoothstep(.97,.99,ca));
 float fl=mix(max(dot(N,-dn),0.0)*.85+.15,.8,two);
 vec3 col=c.rgb*(amb+moon*ml+vec3(1.0,.92,.78)*spot*fl*lamp*11.0/(1.0+0.07*dist*dist));
 float f=1.0-exp(-fogd*fogd*dist*dist);gl_FragColor=vec4(mix(col,fogc,clamp(f,0.0,1.0)),1.0);}`;
const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(s));return s;};
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const L={};['p','n','u'].forEach(a=>L[a]=gl.getAttribLocation(pr,a));
const U={};['vp','m','t','wind','tx','tx2','tx3','kind','gmode','cam','sdir','fogc','fogd','amb','moon','lamp'].forEach(a=>U[a]=gl.getUniformLocation(pr,a));
gl.uniform1i(U.tx,0);gl.uniform1i(U.tx2,1);gl.uniform1i(U.tx3,2);
/* текстуры */
const TX={};
for(const k in S.tex){const t=gl.createTexture();TX[k]=t;gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([28,34,26,255]));
  const img=new Image();img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);};
  img.src=S.tex[k];}
/* меши */
const MESH={},RAW={};
const glb=(a,t)=>{const x=gl.createBuffer();gl.bindBuffer(t,x);gl.bufferData(t,a,gl.STATIC_DRAW);return x;};
const KIND={solid:0,leaf:1,plant:1};
for(const k in S.mesh){MESH[k]=S.mesh[k].map(q=>{const P=new Float32Array(bin,q.p,q.nv*3),N=new Float32Array(bin,q.n,q.nv*3),UV=new Float32Array(bin,q.u,q.nv*2),I=new Uint32Array(bin,q.i,q.ni);
  if(k==='grass'||k.startsWith('fern')||k.startsWith('lady'))RAW[k]={P,N,UV,I,tex:q.tex};
  return{p:glb(P,gl.ARRAY_BUFFER),n:glb(N,gl.ARRAY_BUFFER),u:glb(UV,gl.ARRAY_BUFFER),i:glb(I,gl.ELEMENT_ARRAY_BUFFER),ni:q.ni,tex:q.tex,kind:KIND[q.kind],wind:q.kind==='leaf'?.12:q.kind==='plant'?.5:0};});}
{const s=150,P=new Float32Array([-s,0,-s,s,0,-s,s,0,s,-s,0,s]),N=new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),UV=new Float32Array(8),I=new Uint32Array([0,2,1,0,3,2]);
 MESH.ground=[{p:glb(P,gl.ARRAY_BUFFER),n:glb(N,gl.ARRAY_BUFFER),u:glb(UV,gl.ARRAY_BUFFER),i:glb(I,gl.ELEMENT_ARRAY_BUFFER),ni:6,tex:'groundA',kind:0,wind:0}];}
/* матрицы */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;};
const persp=(f,a,n,fa)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);};
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(e,c){const z=nrm([e[0]-c[0],e[1]-c[1],e[2]-c[2]]),x=nrm(crs([0,1,0],z)),y=crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dt(x,e),-dt(y,e),-dt(z,e),1]);}
const model=(x,y,z,ry,s)=>{const c=Math.cos(ry)*s,n=Math.sin(ry)*s;return new Float32Array([c,0,-n,0,0,s,0,0,n,0,c,0,x,y,z,1]);};
const ID=model(0,0,0,0,1);
/* мир */
const TILE=10,AHEAD=9,tiles=new Map();
function rnd(seed){let s=(seed*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const pathX=z=>Math.sin(z*.035)*3.2+Math.sin(z*.011)*6;
const TREES=[['birch',6],['oak',4],['weep',2]];
const CROWN={birch:4.2,oak:5.8,weep:6.8};
const TW=TREES.reduce((a,b)=>a+b[1],0);
const pickTree=r=>{let x=r()*TW;for(const[t,w]of TREES){if((x-=w)<0)return t;}return'birch';};
// объединяем мелкую растительность участка в один буфер на текстуру
function batch(items){const by={};for(const it of items){const R=RAW[it.k];(by[R.tex]=by[R.tex]||[]).push([R,it]);}
  const out=[];for(const tex in by){let nv=0,ni=0;for(const[R]of by[tex]){nv+=R.P.length/3;ni+=R.I.length;}
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),UV=new Float32Array(nv*2),I=new Uint32Array(ni);let vo=0,io=0;
    for(const[R,it]of by[tex]){const c=Math.cos(it.r),s=Math.sin(it.r),k=it.s,cnt=R.P.length/3;
      for(let v=0;v<cnt;v++){const x=R.P[v*3],y=R.P[v*3+1],z=R.P[v*3+2];P[(vo+v)*3]=it.x+(c*x+s*z)*k;P[(vo+v)*3+1]=y*k;P[(vo+v)*3+2]=it.z+(-s*x+c*z)*k;
        const nx=R.N[v*3],nz=R.N[v*3+2];N[(vo+v)*3]=c*nx+s*nz;N[(vo+v)*3+1]=R.N[v*3+1];N[(vo+v)*3+2]=-s*nx+c*nz;UV[(vo+v)*2]=R.UV[v*2];UV[(vo+v)*2+1]=R.UV[v*2+1];}
      for(let q=0;q<R.I.length;q++)I[io+q]=R.I[q]+vo;vo+=cnt;io+=R.I.length;}
    out.push({p:glb(P,gl.ARRAY_BUFFER),n:glb(N,gl.ARRAY_BUFFER),u:glb(UV,gl.ARRAY_BUFFER),i:glb(I,gl.ELEMENT_ARRAY_BUFFER),ni,tex,kind:1,wind:.5,own:true});}
  return out;}
function tile(k){if(tiles.has(k))return tiles.get(k);const r=rnd(k*7919+13),o=[],z0=-k*TILE,small=[];
  for(let i=0;i<9;i++){const z=z0-r()*TILE,side=r()<.5?-1:1,t=pickTree(r),sc=.75+r()*.55,x=pathX(z)+side*(CROWN[t]*sc+1.6+Math.pow(r(),1.4)*30);o.push([t,x,-.05,z,r()*6.28,sc]);}
  if(k%7===3){const z=z0-5,side=k%2?1:-1;o.push(['sentinel',pathX(z)+side*12,0,z,r()*6.28,1]);}
  for(let i=0;i<120;i++){const z=z0-r()*TILE,x=pathX(z)+(r()-.5)*34;if(Math.abs(x-pathX(z))<2.0)continue;small.push({k:"grass",x,z,r:r()*6.28,s:.6+r()*.9});}
  for(let i=0;i<14;i++){const z=z0-r()*TILE,side=r()<.5?-1:1,x=pathX(z)+side*(2.2+Math.pow(r(),1.3)*14);small.push({k:['fernA','fernB','fernC'][(r()*3)|0],x,z,r:r()*6.28,s:.7+r()*.7});}
  for(let i=0;i<10;i++){const z=z0-r()*TILE,side=r()<.5?-1:1,x=pathX(z)+side*(2.3+r()*16);small.push({k:['ladyA','ladyB','ladyC','ladyD'][(r()*4)|0],x,z,r:r()*6.28,s:.8+r()*.6});}
  for(let i=0;i<2;i++){const z=z0-r()*TILE,side=r()<.5?-1:1;o.push([r()<.5?'shrubA':'shrubC',pathX(z)+side*(2.4+r()*10),0,z,r()*6.28,.8+r()*.6]);}
  for(let i=0;i<4;i++){const z=z0-r()*TILE,side=r()<.5?-1:1;o.push(['mush'+((r()*5)|0),pathX(z)+side*(1.9+r()*5),0,z,r()*6.28,.8+r()*1.2]);}
  if(r()<.5){const z=z0-r()*TILE,side=r()<.5?-1:1;o.push(['stump',pathX(z)+side*(2.5+r()*7),-.03,z,r()*6.28,.8+r()*.5]);}
  for(let i=0;i<2;i++)if(r()<.7){const z=z0-r()*TILE,side=r()<.5?-1:1;o.push([r()<.5?'rock':'rock2',pathX(z)+side*(2.4+r()*12),-.08,z,r()*6.28,.6+r()*1.3]);}
  const T={objs:o.map(a=>({k:a[0],m:model(a[1],a[2],a[3],a[4],a[5])})),batch:batch(small)};tiles.set(k,T);return T;}
function drop(T){for(const b of T.batch){gl.deleteBuffer(b.p);gl.deleteBuffer(b.n);gl.deleteBuffer(b.u);gl.deleteBuffer(b.i);}}
/* состояние */
let camZ=0,wFrom=0,wTo=0,wT=1,mood='',K={chase:0,dawn:0},tt=0,mx=.5,my=.5,lastMove=-1e9;
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight;lastMove=performance.now();});
window.walk=function(){wFrom=camZ;wTo=camZ-12;wT=0;};
window.setMood=function(m){mood=m||'';document.body.dataset.mood=mood;};
window.setBg=function(){};
function size(){const d=Math.min(1.25,devicePixelRatio||1);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);}
size();addEventListener('resize',size);
let lastTex=null;
const bind=q=>{gl.bindBuffer(gl.ARRAY_BUFFER,q.p);gl.enableVertexAttribArray(L.p);gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,q.n);gl.enableVertexAttribArray(L.n);gl.vertexAttribPointer(L.n,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,q.u);gl.enableVertexAttribArray(L.u);gl.vertexAttribPointer(L.u,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,q.i);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TX[q.tex]);gl.uniform1f(U.kind,q.kind);gl.uniform1f(U.wind,q.wind);};
gl.enable(gl.DEPTH_TEST);
let last=performance.now();
function frame(now){const d=Math.min(.05,(now-last)/1000);last=now;tt+=d;
  for(const k in K)K[k]+=((mood===k||(k==='dawn'&&mood==='end')?1:0)-K[k])*(1-Math.exp(-d*(k==='chase'?3:1.2)));
  let bob=0;
  if(wT<1){wT=Math.min(1,wT+d/1.6);const e=wT<.5?2*wT*wT:1-Math.pow(-2*wT+2,2)/2;camZ=wFrom+(wTo-wFrom)*e;bob=Math.sin(wT*Math.PI*8)*.05*Math.sin(wT*Math.PI);}
  camZ-=d*(.25+K.chase*7);bob+=K.chase*Math.sin(tt*13)*.07+Math.sin(tt*1.6)*.01;
  const cx=pathX(camZ),ahead=pathX(camZ-6),idle=now-lastMove>2500;
  const ax=idle?.5+.25*Math.sin(tt*.35):mx,ay=idle?.58+.1*Math.sin(tt*.57+1):my;
  const eye=[cx,1.65+bob,camZ],ly=Math.atan2(ahead-cx,6);
  const yaw=ly+(ax-.5)*.7+K.chase*Math.sin(tt*2.1)*.06,pitch=-(ay-.5)*.45-.05;
  const fwd=nrm([Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]);
  const V=look(eye,[eye[0]+Math.sin(ly+(ax-.5)*.12),eye[1]-.06,eye[2]-Math.cos(ly+(ax-.5)*.12)]),VP=mul(persp(1.0,cv.width/cv.height,.1,120),V);
  const dw=K.dawn,ch=K.chase,fog=[.06+dw*.42+ch*.2,.075+dw*.3,.085+dw*.27];
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(U.vp,false,VP);gl.uniform1f(U.t,tt);gl.uniform3fv(U.cam,eye);gl.uniform3fv(U.sdir,fwd);gl.uniform3fv(U.fogc,fog);
  gl.uniform1f(U.fogd,.045-dw*.013);gl.uniform3fv(U.amb,[.12+dw*.28,.14+dw*.22,.17+dw*.18]);gl.uniform3fv(U.moon,[.22+dw*.45,.27+dw*.33,.33+dw*.22]);gl.uniform1f(U.lamp,1-dw*.7);
  // земля
  gl.uniform1f(U.gmode,1);bind(MESH.ground[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,TX.groundB);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,TX.dirt);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(U.m,false,model(cx,0,camZ-50,0,1));gl.drawElements(gl.TRIANGLES,6,gl.UNSIGNED_INT,0);gl.uniform1f(U.gmode,0);
  // участки
  const k0=Math.floor(-camZ/TILE)-1;for(const[k,T]of tiles)if(k<k0-1||k>k0+AHEAD+1){drop(T);tiles.delete(k);}
  const groups={},bat=[];for(let k=k0;k<=k0+AHEAD;k++){const T=tile(k);for(const o of T.objs)(groups[o.k]=groups[o.k]||[]).push(o.m);for(const b of T.batch)bat.push(b);}
  for(const name in groups)for(const q of MESH[name]){bind(q);for(const m of groups[name]){gl.uniformMatrix4fv(U.m,false,m);gl.drawElements(gl.TRIANGLES,q.ni,gl.UNSIGNED_INT,0);}}
  gl.uniformMatrix4fv(U.m,false,ID);for(const b of bat){bind(b);gl.drawElements(gl.TRIANGLES,b.ni,gl.UNSIGNED_INT,0);}
  requestAnimationFrame(frame);}
requestAnimationFrame(frame);
})();
