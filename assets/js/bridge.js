// Public USGS scan. The three static levels illustrate view-dependent loading.
// The actual Optree server and Local Search sessions are separate recordings.
(() => {
 const $=s=>document.querySelector(s);
 const root=$('.journey'), view=$('.viewport'), scene=$('.scene'), canvas=$('.scene canvas');
 const top=$('.story-top'), alternate=$('.alternate'), pin=$('.pin'), marker=$('.marker');
 const buttons=[...document.querySelectorAll('.waypoints button')], info=$('.point-report');
 const en=document.documentElement.lang==='en';
 const still=matchMedia('(prefers-reduced-motion: reduce), (max-height:615px)');
 const base=scene.dataset.source, scale=Math.cos(37.82*Math.PI/180);
 const lerp=(a,b,k)=>a+(b-a)*k, clamp=v=>Math.max(0,Math.min(1,v));
 const smooth=v=>clamp(v)**2*(3-2*clamp(v));
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
 if(!gl)return;
 function setLinks(enabled){
   for(const el of document.querySelectorAll('a[href="#point"],a[href="#explore"]'))el.hidden=!enabled;
 }
 const levelNames=['span','tower','crown'], groups=[], pending=[];
 let names=[], angle=0, tilt=0, p=0, tick=0, stage=0, selection=null, drag=null;
 let w,h,cam,unit,px,py,rc,rs,tc,ts,depth,dpr,ready=false;
 const shader=(type,src)=>{
   const sh=gl.createShader(type); gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   return sh;
 };
 const prog=gl.createProgram();
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
   attribute vec4 vertex;
   uniform vec3 center;
   uniform vec4 axis,screen;
   uniform float size,fade,depthFactor,focus;
   varying vec4 color;
   void main(){
     vec3 p=vertex.xyz-center;
     float u=dot(p.xy,axis.xy);
     float v=dot(p.xy,vec2(-axis.y,axis.x));
     float dz=v*axis.w-p.z*axis.z;
     float k=1.0+dz*depthFactor;
     vec2 xy=vec2(u,v*axis.z+p.z*axis.w);
     gl_Position=vec4(xy*screen.xy+screen.zw*k, dz*0.00028,k);
     gl_PointSize=size/clamp(k,0.65,1.65);
     float z=vertex.z;
     vec3 low=mix(vec3(.15,.36,.76),vec3(.31,.86,1.),smoothstep(3.,83.,z));
     vec3 high=mix(vec3(1.,.36,.14),vec3(1.,.87,.61),smoothstep(100.,224.,z));
     vec3 rgb=mix(low,high,smoothstep(69.,101.,z));
     float light=0.72+vertex.w*.43;
     float dist=abs(vertex.x-627.5);
     float dim=mix(1.,1.-.77*smoothstep(24.,155.,dist),focus);
     color=vec4(rgb*light*dim,fade);
   }`));
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
   precision mediump float;
   varying vec4 color;
   void main(){
     float d=length(gl_PointCoord-.5);
     if(d>.5)discard;
     gl_FragColor=vec4(color.rgb,color.a*(1.-smoothstep(.31,.54,d)));
   }`));
 gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))return;
 gl.useProgram(prog);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const loc=n=>gl.getUniformLocation(prog,n);
 const a=gl.getAttribLocation(prog,'vertex');gl.enableVertexAttribArray(a);
 const uniforms={};
 for(const n of ['center','axis','screen','size','depthFactor','fade','focus'])uniforms[n]=loc(n);
 const response=async url=>{
   const resp=await fetch(base+url);
   if(!resp.ok)throw Error(resp.status);return resp;
 };
 function level(i){
   if(pending[i])return;
   pending[i]=true;
   response(levelNames[i]+'.bin').then(r=>r.arrayBuffer()).then(bytes=>{
     if(bytes.byteLength%12||!bytes.byteLength)throw Error('Invalid scan');
     const src=new Uint32Array(bytes), pts=new Float32Array(src.length/3*4);
     for(let j=0,o=0;j<src.length;j+=3,o+=4){
       // Preserve integer centimetres from the EPT records. Display in a local bridge-aligned frame.
       const x=((src[j]&65535)-32768)*scale*.01, y=((src[j+1]&524287)-200000)*scale*.01;
       pts[o]=(y-.092*x)/1.004223;
       pts[o+1]=(x+.092*y+23)/1.004223;
       pts[o+2]=(src[j]>>>16)*.01;
       pts[o+3]=(src[j+2]>>>17)/255;
     }
     const buffer=gl.createBuffer();
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,pts,gl.STATIC_DRAW);
     groups[i]={src,pts,buffer};
     if(gl.isContextLost())return;
     if(!i){
       ready=true;setLinks(true);root.classList.add('active');
       canvas.hidden=false;$('.backup').hidden=true;
       $('.waypoints').hidden=$('.gesture').hidden=false;
       if(['#point','#tower','#explore'].includes(location.hash))hash();
       else if(location.hash&&location.hash!=='#top'&&document.getElementById(location.hash.slice(1)))
          (document.querySelector('.sw:target')?$('#software'):document.getElementById(location.hash.slice(1))).scrollIntoView();
       resize();
     }
     invalidate();
   }).catch(()=>{
      pending[i]=false;
      if(!i)fallback();
      else $('.gesture span').textContent=en?'Detail unavailable':'상세 로딩 실패';
   });
 }
 function fallback(){
   ready=false;canvas.hidden=true;$('.backup').hidden=false;root.classList.remove('active');
   for(const sel of ['.waypoints','.gesture','.marker','.pin','.point-report','.alternate'])$(sel).hidden=true;
   top.hidden=false;setLinks(false);
 }
 function resize(){
   w=view.clientWidth; h=view.clientHeight;dpr=Math.min(devicePixelRatio,2,2500/w);
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
   gl.viewport(0,0,canvas.width,canvas.height);scroll();invalidate();
 }
 function project(pts,k){
   const x=pts[k]-cam[0],y=pts[k+1]-cam[1],z=pts[k+2]-cam[2];
   const v=-x*rs+y*rc, d=v*tc-z*ts, s=unit/(1+d*depth);
   return [px+(x*rc+y*rs)*s,py-(v*ts+z*tc)*s,d];
 }
 function setStage(next){
   stage=next;
   root.dataset.step=next;
   top.hidden=!!next;alternate.hidden=!next;
   alternate.querySelectorAll('[data-stage]').forEach((el,i)=>el.hidden=next!==i+1);
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));
   if(stage===2)select(0,0);else select();
 }
 function select(group,k){
   if(group===undefined){
     selection=null;info.hidden=pin.hidden=true;return;
   }
   selection=[group,k];
   const {pts,src}=groups[group];
   const index=k/4*3,tile=src[index+1]>>>19,row=src[index+2]&131071;
   const match=group===0&&k===0;
   info.hidden=false;
   $('.pt-origin').textContent=match?'North-Tower.ply  ·  '+(en?'Row ':'행 ')+'167993':'EPT '+(names[tile]||tile)+'  ·  '+(en?'Row ':'행 ')+row;
   $('.point-report output').textContent=['X','Y','Z'].map((s,i)=>s+' '+pts[k+i].toFixed(2)).join('  ');
   $('.point-report a').hidden=!match;
   info.title='USGS EPT '+(names[tile]||tile)+' · '+row+(en?' · local frame':' · 로컬 좌표');
   invalidate();
 }
 function draw(){
   tick=0;if(!ready)return;
   const mobile=w<=850,u=smooth(p*2),v=smooth(p*2-1);
   const next=p<.19?0:p<.76?1:2;
   if(stage!==next)setStage(next);
   const pointAddress=['','#point','#explore','#top','#tower'].includes(location.hash);
   if(pointAddress&&scrollY<root.offsetHeight-h+60&&scrollY>=0){
     const tag=['#explore','#tower','#point'][stage];
     if(location.hash!==tag&&(stage!==0||location.hash==='#point'||location.hash==='#tower'))history.replaceState(null,'',tag);
     const lang=$('#lang');lang.href=lang.href.split('#')[0]+tag;
   }
   if(root.getBoundingClientRect().bottom>0){
     if(p>.035)level(1);
     if(p>.54)level(2);
   }
   const blend=(a,b,c)=>lerp(lerp(a,b,u),c,v);
   cam=[blend(0,628,625.84),blend(0,0,-16.91),blend(95,118,120.59)];
   const rot=angle+blend(mobile?-1.08:-.82,-1.22,-1.97);
   rc=Math.cos(rot);rs=Math.sin(rot);
   const pitch=tilt+blend(mobile?Math.min(.36,.208*h/w):Math.min(.246,.14*h/w+.01),.17,.24);
   tc=Math.cos(pitch);ts=Math.sin(pitch);
   const first=Math.min(w*(mobile ? .73 : .51),h*(mobile ? .72 : .91))/1000;
   unit=Math.exp(blend(Math.log(first),Math.log(Math.min(w*.009,h*(mobile ? .00205 : .00305))),Math.log(Math.min(w*.019,h*.011))));
   px=w*blend(mobile ? .60 : .575,mobile ? .5 : .67,mobile ? .5 : .64);
   py=h*blend(mobile ? .56 : .57,mobile ? .525 : .48,mobile ? .44 : .5);
   depth=blend(.000185,.00050,.00086);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform3fv(uniforms.center,cam);gl.uniform4f(uniforms.axis,rc,rs,ts,tc);
   gl.uniform4f(uniforms.screen,2*unit/w,2*unit/h,2*px/w-1,1-2*py/h);
   gl.uniform1f(uniforms.depthFactor,depth);gl.uniform1f(uniforms.focus,Math.max(u,v));
   groups.forEach(({buffer,pts},i)=>{
     const opacity=i===0?1:i===1?smooth(u*2):smooth(v*2);
     if(opacity===0)return;
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.vertexAttribPointer(a,4,gl.FLOAT,false,0,0);
     gl.uniform1f(uniforms.fade,opacity);
     gl.uniform1f(uniforms.size,dpr*(i===0?blend(mobile?1.24:1.88,2.4,3.2):i===1?blend(1.2,1.75,2.5):1.95));
     gl.drawArrays(gl.POINTS,0,pts.length/4);
   });
   $('.progress').style.transform='scaleX('+p+')';
   const [mx,my]=project([628,0,225],0);
   marker.hidden=!!selection||stage!==0||mx<32||mx>w-28||my<30||my>h-110;
   marker.style.left=mx+'px';marker.style.top=my+'px';
   marker.classList.toggle('left',mx>w-125);
   if(selection){
     const [g,k]=selection,[x,y]=project(groups[g].pts,k);
     pin.hidden=x<0||y<0||x>w||y>h;
     pin.style.left=x+'px';pin.style.top=y+'px';
   }
 }
 function invalidate(){if(ready&&!tick)tick=requestAnimationFrame(draw)}
 function scroll(){
   if(!ready||still.matches)return;
   // Jump links can skip the entire scene. Avoid fetching detail tiles off-screen.
   if(root.getBoundingClientRect().bottom<=0)return;
   const d=root.offsetHeight-view.offsetHeight;
   const ratio=clamp((parseFloat(getComputedStyle(view).top)-root.getBoundingClientRect().top)/d);
   if(!Number.isFinite(ratio))return;
   if(Math.abs(p-ratio)>.0001){p=ratio;invalidate()}
 }
 function go(i,instant=false){
   if(!ready)return;
   angle=tilt=0;select();
   if(!instant){
     const target=['#explore','#tower','#point'][i];
     history.replaceState(null,'',target);
     const lang=$('#lang');
     lang.href=lang.href.split('#')[0]+target;
   }
   const y=root.getBoundingClientRect().top+scrollY-$('.mast').offsetHeight;
   if(still.matches){
     p=i/2;
     setStage(i);
     if(instant||Math.abs(scrollY-y)>18)window.scrollTo(0,y);
   }else{
     window.scrollTo({top:y+(root.offsetHeight-view.offsetHeight)*i/2,behavior:instant?'instant':'smooth'});
     if(stage===i&&i===2)select(0,0);
   }
   invalidate();
 }
 function hash(){
   if(!ready)return;
   if(['#point','#tower','#explore'].includes(location.hash))go(location.hash==='#point'?2:location.hash==='#tower'?1:0,true);
 }
 function pick(x,y){
   let winner,score=17**2;
   groups.forEach(({pts},g)=>{
     if(g&&p<(g===1 ? .08 : .58))return;
     for(let k=0;k<pts.length;k+=4){
       const [cx,cy,d]=project(pts,k);
       if(1+d*depth<.001)continue;
       const ss=(x-cx)**2+(y-cy)**2;
       if(ss<score){score=ss;winner=[g,k]}
     }
   });
   if(winner)select(...winner);else select();
 }
 buttons.forEach((btn,i)=>btn.addEventListener('click',()=>go(i)));
 marker.addEventListener('click',()=>go(1));
 $('.reset').addEventListener('click',()=>go(0));
 $('.dismiss').addEventListener('click',()=>{select();canvas.focus({preventScroll:true})});
 canvas.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,angle,tilt,moved:false};
 });
 canvas.addEventListener('pointermove',e=>{
   if(!drag||!e.isPrimary)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.abs(dx)+Math.abs(dy)<5&&!drag.moved)return;
   drag.moved=true;
   angle=drag.angle+dx/w*4.3;
   tilt=Math.min(.9,Math.max(-.73,drag.tilt+dy/h*2));
   invalidate();
 });
 canvas.addEventListener('pointerup',e=>{
   if(!drag||!e.isPrimary)return;
   const bounds=canvas.getBoundingClientRect();
   if(!drag.moved)pick(e.clientX-bounds.left,e.clientY-bounds.top);
   drag=null;
 });
 canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowRight' ? .14 : -.14;invalidate()}
   else if(e.key==='Enter')pick(px,py);
   else if(e.key==='Escape')select();
   else return;
   e.preventDefault();
 });
 canvas.addEventListener('webglcontextlost',fallback);
 window.addEventListener('scroll',scroll,{passive:true});
 window.addEventListener('resize',resize);
 window.addEventListener('hashchange',hash);
 still.addEventListener('change',()=>go(stage,true));
 document.querySelectorAll('a[href="#point"],a[href="#explore"]').forEach(el=>el.addEventListener('click',e=>{
    if(el.hash===location.hash){e.preventDefault();hash()}
 }));
 function instruction(){
   $('.gesture span').textContent=still.matches?(en?'Select view · Drag to orbit':'시점 선택 · 드래그로 회전'):(en?'Scroll to zoom · Drag to orbit':'스크롤로 확대 · 드래그로 회전');
 }
 still.addEventListener('change',instruction);instruction();
 response('source.json').then(r=>r.json()).then(m=>{names=m.tiles}).catch(()=>{});
 level(0);
})();
