/* Neural sculpture: fsaverage5 cortical geometry, atlas-informed illustrative highlights,
   original particle morph into an abstract neural network. Not empirical connectivity. */
(() => {
  'use strict';
  if (typeof cortexData === 'undefined') return;
  let canvas = document.querySelector('#brain');
  const lines = document.querySelector('#neural-links'), stage = document.querySelector('.neural-stage');
  if (!canvas || !lines || !stage) return;
  const lc = lines.getContext('2d'), slider = document.querySelector('#neural-morph');
  const tip = document.querySelector('#neural-tip'), root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = 2*Math.PI, clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  let state=726143; const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  const mesh=Uint8Array.from(atob(cortexData),c=>c.charCodeAt(0)), N=10242,V=2*N;
  const face=new Uint16Array(mesh.buffer,8*N), labels=new Uint8Array(V);
  if(typeof atlasRLE!=='undefined'){
    const r=Uint8Array.from(atob(atlasRLE),c=>c.charCodeAt(0));let at=0;
    for(let i=0;i<r.length;i+=2){labels.fill(r[i],at,at+r[i+1]);at+=r[i+1]}
  }
  // Broad, deliberately non-exclusive functional associations simplified to visual themes.
  const groups=[[],[4,6,10,12,20],[16,21,23],[5,9,15,22,24],[1,8,14,17,18,19,29,30,32,33],[2,3,7,11,13,25,26,27,28,31,34]];
  const color=[[.73,.82,.94],[.20,.81,1],[1,.65,.24],[.66,.47,1],[1,.33,.54],[.24,.94,.65]];
  const names=[['Banks STS','颞上沟岸'],['Anterior cingulate','前扣带'],['Caudal middle frontal','额中回尾部'],['Cuneus','楔叶'],['Entorhinal','内嗅皮层'],['Fusiform','梭状回'],['Inferior parietal','顶下小叶'],['Inferior temporal','颞下回'],['Isthmus cingulate','扣带回峡部'],['Lateral occipital','外侧枕叶'],['Lateral orbitofrontal','外侧眶额'],['Lingual','舌回'],['Medial orbitofrontal','内侧眶额'],['Middle temporal','颞中回'],['Parahippocampal','海马旁回'],['Paracentral','中央旁小叶'],['Pars opercularis','额下回岛盖部'],['Pars orbitalis','额下回眶部'],['Pars triangularis','额下回三角部'],['Pericalcarine','距状沟皮层'],['Postcentral','中央后回'],['Posterior cingulate','后扣带'],['Precentral','中央前回'],['Precuneus','楔前叶'],['Rostral anterior cingulate','前扣带头部'],['Rostral middle frontal','额中回头部'],['Superior frontal','额上回'],['Superior parietal','顶上小叶'],['Superior temporal','颞上回'],['Supramarginal','缘上回'],['Frontal pole','额极'],['Temporal pole','颞极'],['Transverse temporal','颞横回'],['Insula','岛叶']];
  const localId=id=>id>=42?id-41:id;
  const group=id=>groups.findIndex((g,i)=>i>0&&g.includes(localId(id)))>>>0;
  const safeGroup=id=>Math.min(5,group(id))===group(id)?group(id):0;
  const pos=new Float32Array(V*3), byAtlas=new Map();
  for(let i=0;i<V;i++){
    const p=[(124-mesh[i*4+1])/120,(132-mesh[i*4+2])/120,(128-mesh[i*4])/120];
    pos.set(p,i*3);const id=labels[i];
    if(id){let q=byAtlas.get(id)||{id,p:[0,0,0],n:0,g:safeGroup(id)};q.n++;for(let k=0;k<3;k++)q.p[k]+=p[k];byAtlas.set(id,q)}
  }
  for(const n of byAtlas.values())n.p=n.p.map(v=>v/n.n);
  // Give the point cloud a second shape, built from layered particle clusters.
  const layers=[4,6,7,6,4],nodes=[];
  for(let l=0;l<layers.length;l++){
    const count=layers[l];
    for(let j=0;j<count;j++){
      const p=[-1.08+l*.54,(j/(count-1)-.5)*1.46+(l%2?.025:-.025),Math.sin(j*2.2+l*.9)*.14];
      nodes.push({l,j,p,source:[0,0,0],n:0,g:(j+2*l)%5+1,index:nodes.length,seed:rand()});
    }
  }
  const layerNodes=layers.map((_,l)=>nodes.filter(n=>n.l===l));
  const packed=[], pointCountByGroup=Array(6).fill(0);
  function add(p,id,shade){
    const l=clamp(Math.floor((p[0]+1.03)/2.06*5),0,4), list=layerNodes[l];
    const y=clamp((p[1]+.85)/1.7+.13*p[2]+(rand()-.5)*.18,0,.9999);
    const n=list[Math.floor(y*list.length)],g=safeGroup(id);
    const a=rand()*TAU,z=2*rand()-1,rad=.055*Math.cbrt(rand())*(.5+.8*rand()),r=rad*Math.sqrt(1-z*z);
    const q=[n.p[0]+r*Math.cos(a),n.p[1]+r*Math.sin(a),n.p[2]+z*rad];
    n.n++;for(let k=0;k<3;k++)n.source[k]+=p[k];pointCountByGroup[g]++;
    packed.push(...p,...q,g,rand(),shade);
  }
  for(let i=0;i<V;i++)add([pos[i*3],pos[i*3+1],pos[i*3+2]],labels[i],mesh[i*4+3]/255);
  for(let off=0;off<=N;off+=N)for(let f=0;f<face.length;f+=3){
    const a=off+face[f],b=off+face[f+1],c=off+face[f+2], A=a*3,B=b*3,C=c*3;
    const dx=pos[B]-pos[A],dy=pos[B+1]-pos[A+1],dz=pos[B+2]-pos[A+2];
    const ex=pos[C]-pos[A],ey=pos[C+1]-pos[A+1],ez=pos[C+2]-pos[A+2];
    const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex);
    const count=clamp(Math.ceil(area*1850),1,4);
    for(let j=0;j<count;j++){
      let u=rand(),v=rand();if(u+v>1){u=1-u;v=1-v}
      const w=1-u-v,id=labels[u>=v&&u>=w?b:v>=w?c:a];
      add([pos[A]+u*dx+v*ex,pos[A+1]+u*dy+v*ey,pos[A+2]+u*dz+v*ez],id,(w*mesh[a*4+3]+u*mesh[b*4+3]+v*mesh[c*4+3])/255);
    }
  }
  // Balance the particle clusters so every abstract neuron remains legible.
  const order=Array.from({length:packed.length/9},(_,i)=>i*9).sort((a,b)=>packed[a]-packed[b]);
  for(const n of nodes){n.n=0;n.source=[0,0,0]}
  for(let l=0;l<5;l++){
    const list=layerNodes[l],slice=order.slice(Math.floor(l*order.length/5),Math.floor((l+1)*order.length/5)).sort((a,b)=>packed[a+1]+.19*packed[a+2]-packed[b+1]-.19*packed[b+2]);
    for(let k=0;k<slice.length;k++){
      const j=slice[k],n=list[Math.min(list.length-1,Math.floor(k*list.length/slice.length))];
      const a=rand()*TAU,z=2*rand()-1,rad=.044*Math.cbrt(rand())*(.6+.75*rand()),r=rad*Math.sqrt(1-z*z);
      packed[j+3]=n.p[0]+r*Math.cos(a);packed[j+4]=n.p[1]+r*Math.sin(a);packed[j+5]=n.p[2]+rad*z;
      n.n++;for(let h=0;h<3;h++)n.source[h]+=packed[j+h];
    }
  }
  for(const n of nodes)n.source=n.n?n.source.map(v=>v/n.n):n.p.slice();
  const particles=new Float32Array(packed), count=particles.length/9;
  const edges=[],brainEdges=[];
  for(let l=0;l<4;l++)for(const a of layerNodes[l])for(const b of layerNodes[l+1]){
    if(Math.abs(a.p[1]-b.p[1])<.65||rand()<.12)edges.push({a,b,g:a.g===b.g?a.g:(rand()<.5?a.g:b.g),seed:rand()});
  }
  // A sparse set of artistically curved paths between selected cortical centroids.
  const centers=[...byAtlas.values()];
  for(let g=1;g<=5;g++){
    const ns=centers.filter(n=>n.g===g);
    for(let i=0;i<ns.length;i++){
      const a=ns[i], bs=ns.filter(b=>b!==a).sort((b,c)=>Math.hypot(...b.p.map((v,k)=>v-a.p[k]))-Math.hypot(...c.p.map((v,k)=>v-a.p[k])));
      for(const b of bs.slice(0,2))if(a.id<b.id||rand()<.25)brainEdges.push({a,b,g,seed:rand()});
    }
  }
  let yaw=-.33,pitch=.13,zoom=1,morph=0,target=0,focus=0,hover=0;
  let focusWeights=[1,0,0,0,0,0],rotVelocity=[0,0],pointer=null,dragged=false,visible=true,paused=false;
  let W=1280,H=960,dpr=1,viewW=640,viewH=480,last=0,t=0,frame=0,dirty=true;
  const cn=()=>root.lang.toLowerCase().startsWith('zh');
  const mixColor=(g,b)=>color[g||0].map((v,k)=>lerp(color[0][k],v,b));
  function axes(){const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);return [c,0,s,-v*s,u,v*c,-u*s,-v,u*c]}
  function project(p,m){
    const x=m[0]*p[0]+m[2]*p[2], y=m[3]*p[0]+m[4]*p[1]+m[5]*p[2], z=m[6]*p[0]+m[7]*p[1]+m[8]*p[2];
    const scale=Math.min(viewW*.405,viewH*.535)*zoom*(1+.12*z);
    return [viewW/2+x*scale,viewH/2+y*scale,z];
  }
  function posAt(i, morphValue){
    const j=i*9,s=particles[j+7],f=morphValue<=0?0:morphValue>=1?1:smooth((morphValue-(s-.5)*.22)/.84),wiggle=Math.sin(Math.PI*f)*.12;
    return [lerp(particles[j],particles[j+3],f)+wiggle*Math.sin(s*57),lerp(particles[j+1],particles[j+4],f)+wiggle*Math.cos(s*49),lerp(particles[j+2],particles[j+5],f)+wiggle*Math.sin(s*29)];
  }
  function resize(){
    const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
    dpr=Math.min(devicePixelRatio||1,2);viewW=r.width;viewH=r.height;W=Math.round(viewW*dpr);H=Math.round(viewH*dpr);
    canvas.width=lines.width=W;canvas.height=lines.height=H;dirty=true;request();
  }
  function gpu(gl){
    const vertex=`
      attribute vec3 a_source,a_target;
      attribute float a_group,a_seed,a_shade;
      uniform vec3 u_x,u_y,u_z;
      uniform vec2 u_size;
      uniform float u_scale,u_morph,u_time,u_pixel,u_focus0,u_focus1,u_focus2,u_focus3,u_focus4,u_focus5;
      varying mediump vec4 v_color;
      void main(){
        float f=smoothstep(0.,.84,u_morph-(a_seed-.5)*.22);
        if(u_morph<.001)f=0.; if(u_morph>.999)f=1.;
        float w=sin(f*3.14159)*.12;
        vec3 q=mix(a_source,a_target,f)+w*vec3(sin(a_seed*57.),cos(a_seed*49.),sin(a_seed*29.));
        vec3 p=vec3(dot(u_x,q),dot(u_y,q),dot(u_z,q));
        float depth=clamp(.5+.48*p.z,0.,1.);
        float k=u_scale*(1.+.12*p.z);
        gl_Position=vec4(p.x*k*2./u_size.x,-p.y*k*2./u_size.y,0.,1.);
        vec3 base=vec3(.60,.71,.86),accent=base;
        float active=0.;
        if(a_group>0.5&&a_group<1.5){accent=vec3(.20,.81,1.);active=u_focus1;}
        else if(a_group<2.5&&a_group>1.5){accent=vec3(1.,.65,.24);active=u_focus2;}
        else if(a_group<3.5&&a_group>2.5){accent=vec3(.66,.47,1.);active=u_focus3;}
        else if(a_group<4.5&&a_group>3.5){accent=vec3(1.,.33,.54);active=u_focus4;}
        else if(a_group>4.5){accent=vec3(.24,.94,.65);active=u_focus5;}
        float pulse=.5+.5*sin(u_time*1.65-a_source.x*6.+a_source.y*4.+a_seed*1.1);
        float flash=pow(pulse,6.);
        float neutral=u_focus0;
        float allGlow=neutral*pow(.5+.5*sin(u_time*.9+a_group*1.42-a_source.x*3.7+a_source.y*2.2),9.)*.92;
        vec3 rgb=mix(base,accent,clamp(active*.98+allGlow,0.,1.));
        rgb=mix(rgb,vec3(.96,.98,1.),pow(a_seed,21.)*(.55+.35*f));
        float shade=clamp(.18+.58*a_shade+.36*depth,0.,1.);
        float alpha=(.030+.16*shade+.16*depth+.23*pow(a_seed,9.))*(.48+.52*neutral)+active*(.28+.30*pulse)+allGlow*.53;
        alpha*=mix(1.,.90,f);
        v_color=vec4(rgb,clamp(alpha,0.,.95));
        gl_PointSize=u_pixel*(.80+1.45*pow(a_seed,7.)+.55*active+.32*allGlow+.23*f);
      }`;
    const fragment=`
      precision mediump float; varying mediump vec4 v_color;
      void main(){
        float r=length(gl_PointCoord-vec2(.5));
        float a=1.-smoothstep(.16,.5,r);
        gl_FragColor=vec4(v_color.rgb,v_color.a*a);
      }`;
    function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vertex));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,particles,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['a_source',3,0],['a_target',3,12],['a_group',1,24],['a_seed',1,28],['a_shade',1,32]]){
      const at=gl.getAttribLocation(pr,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,36,offset)
    }
    const u={};for(const name of ['x','y','z','size','scale','morph','time','pixel','focus0','focus1','focus2','focus3','focus4','focus5'])u[name]=gl.getUniformLocation(pr,'u_'+name);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return (m)=>{
      gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(pr);
      gl.uniform3fv(u.x,m.slice(0,3));gl.uniform3fv(u.y,m.slice(3,6));gl.uniform3fv(u.z,m.slice(6,9));
      gl.uniform2f(u.size,W,H);gl.uniform1f(u.scale,Math.min(viewW*.405,viewH*.535)*zoom*dpr);gl.uniform1f(u.morph,morph);gl.uniform1f(u.time,t);gl.uniform1f(u.pixel,dpr*Math.max(.85,Math.min(1.2,viewW/620)));
      for(let j=0;j<6;j++)gl.uniform1f(u['focus'+j],focusWeights[j]);
      gl.drawArrays(gl.POINTS,0,count);
    };
  }
  function cpu(ctx){
    return m=>{
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,viewW,viewH);
      const buckets=Array.from({length:6},()=>Array.from({length:5},()=>[]));
      for(let i=0;i<count;i+=2){
        const j=i*9,g=particles[j+6],s=particles[j+7],q=project(posAt(i,morph),m);
        const z=clamp(.5+q[2]*.48,0,1),active=focusWeights[g]||0,pulse=.5+.5*Math.sin(t*1.65-particles[j]*6+particles[j+1]*4+s*1.1);
        const glow=focusWeights[0]*Math.pow(.5+.5*Math.sin(t*.9+g*1.42-particles[j]*3.7+particles[j+1]*2.2),9)*.92;
        const alpha=clamp((.05+.13*particles[j+8]+.18*z+.18*Math.pow(s,9))*(.48+.52*focusWeights[0])+active*(.28+.30*pulse)+glow*.53,0,.95);
        const k=Math.min(4,Math.floor(alpha*5)),r=(.72+1.3*Math.pow(s,7)+.30*active+.2*glow)*Math.max(.85,viewW/620);
        buckets[g][k].push([q[0],q[1],r,glow]);
      }
      for(let g=0;g<6;g++){
        const c=mixColor(g,clamp((focusWeights[g]||0)*.98+.33*focusWeights[0],0,1));ctx.fillStyle='rgb('+c.map(v=>Math.round(v*255)).join(',')+')';
        for(let k=0;k<5;k++){ctx.globalAlpha=(k+.6)/5;for(const [x,y,r] of buckets[g][k])ctx.fillRect(x-r/2,y-r/2,r,r)}
      }
      ctx.globalAlpha=1;
    }
  }
  let draw,backend='Canvas 2D',gl=null;
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false});if(gl){draw=gpu(gl);backend='WebGL'}}catch(e){console.warn('Particle renderer fell back to Canvas 2D',e)}
  if(!draw){if(gl){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement}const ctx=canvas.getContext('2d');if(!ctx)return;draw=cpu(ctx)}
  function rgba(c,a){return 'rgba('+c.map(v=>Math.round(v*255)).join(',')+','+clamp(a,0,1)+')'}
  function drawCurve(a,b,curve,c,alpha,pulse,seed){
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    const mx=(a[0]+b[0])/2-dy*curve,my=(a[1]+b[1])/2+dx*curve;
    lc.strokeStyle=rgba(c,alpha);lc.lineWidth=.6+alpha*.7;
    lc.beginPath();lc.moveTo(a[0],a[1]);lc.quadraticCurveTo(mx,my,b[0],b[1]);lc.stroke();
    if(pulse>.01&&length>8){
      const f=(t*.34+seed*9)%1,inv=1-f,x=inv*inv*a[0]+2*inv*f*mx+f*f*b[0],y=inv*inv*a[1]+2*inv*f*my+f*f*b[1];
      lc.fillStyle=rgba(c,pulse*.22);lc.beginPath();lc.arc(x,y,3,0,TAU);lc.fill();
      lc.fillStyle=rgba(c,pulse);lc.beginPath();lc.arc(x,y,1.15,0,TAU);lc.fill();
    }
  }
  function connect(m){
    lc.setTransform(dpr,0,0,dpr,0,0);lc.clearRect(0,0,viewW,viewH);
    const f=smooth(morph);
    for(const e of brainEdges){
      const active=focusWeights[e.g],neutral=focusWeights[0],fade=1-smooth(morph*2);
      const glow=neutral*Math.pow(.5+.5*Math.sin(t*.9+e.g*1.42-e.a.p[0]*3.7+e.a.p[1]*2.2),7);
      const alpha=(.035*neutral+.35*active+.20*glow)*fade;
      if(alpha<.004)continue;
      const a=project(e.a.p,m),b=project(e.b.p,m);
      drawCurve(a,b,(e.seed-.5)*.55,mixColor(e.g,clamp(active*.95+.75*glow+.12,0,1)),alpha,(active*.80+glow*.55)*fade,e.seed);
    }
    if(f>.015){
      const p=nodes.map(n=>project(n.source.map((v,k)=>lerp(v,n.p[k],f)),m));
      for(const e of edges){
        const active=focusWeights[e.g],neutral=focusWeights[0];
        const alpha=(.16*neutral+.09+.49*active)*smooth(f*1.4);
        drawCurve(p[e.a.index],p[e.b.index],(e.seed-.5)*.075,mixColor(e.g,.12+.82*active),alpha,(.22*neutral+.80*active)*f,e.seed);
      }
      for(const n of nodes){const q=p[n.index],active=focusWeights[n.g],c=mixColor(n.g,.14+.68*active);const r=12+8*active;
        const halo=lc.createRadialGradient(q[0],q[1],0,q[0],q[1],r);halo.addColorStop(0,rgba(c,(.5+.42*active)*f));halo.addColorStop(.30,rgba(c,(.14+.27*active)*f));halo.addColorStop(1,rgba(c,0));lc.fillStyle=halo;lc.fillRect(q[0]-r,q[1]-r,2*r,2*r);lc.fillStyle=rgba(c,(.72+.25*active)*f);lc.beginPath();lc.arc(q[0],q[1],1.7+active,0,TAU);lc.fill()
      }
    }
  }
  function request(){if(!frame&&visible&&!paused)frame=requestAnimationFrame(update)}
  function update(now){
    frame=0;if(!visible||paused){last=0;return}
    const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
    if(!motion.matches)t+=dt;
    if(!pointer&&!motion.matches){
      yaw+=rotVelocity[0]*dt;pitch=clamp(pitch+rotVelocity[1]*dt,-1.45,1.45);
      rotVelocity=rotVelocity.map(v=>v*Math.exp(-dt*5));
      if(Math.abs(rotVelocity[0])+Math.abs(rotVelocity[1])<.02&&morph<.25&&hover===0)yaw+=dt*.075;
    }
    morph=motion.matches?target:lerp(morph,target,1-Math.exp(-dt*8));
    if(Math.abs(morph-target)<.001)morph=target;
    for(let j=0;j<6;j++)focusWeights[j]=motion.matches?(j===focus?1:0):lerp(focusWeights[j],j===focus?1:0,1-Math.exp(-dt*5));
    const m=axes();connect(m);draw(m);dirty=false;
    if(!motion.matches||morph!==target)request();
  }
  function setMorph(value){target=clamp(value,0,1);slider.value=Math.round(target*100);tip.hidden=true;hover=0;request()}
  function select(id){focus=id;document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.focus)===id)));request()}
  document.querySelectorAll('[data-focus]').forEach(b=>b.addEventListener('click',()=>select(Number(b.dataset.focus))));
  slider.addEventListener('input',()=>setMorph(Number(slider.value)/100));
  document.querySelector('#morph-brain').addEventListener('click',()=>setMorph(0));
  document.querySelector('#morph-network').addEventListener('click',()=>setMorph(1));
  function reset(){yaw=-.33;pitch=.13;zoom=1;rotVelocity=[0,0];setMorph(0);select(0);request()}
  document.querySelector('#reset').addEventListener('click',reset);
  function pick(x,y){
    if(morph>.12)return 0;
    const m=axes();let best=-Infinity,id=0;
    for(let i=0;i<V;i+=2){
      const p=project([pos[i*3],pos[i*3+1],pos[i*3+2]],m),d=Math.hypot(x-p[0],y-p[1]);
      if(d<9&&p[2]-d*.07>best){best=p[2]-d*.07;id=labels[i]}
    }
    return id;
  }
  canvas.addEventListener('pointerdown',e=>{
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now()};dragged=false;rotVelocity=[0,0];canvas.setPointerCapture(e.pointerId);tip.hidden=true;
  });
  canvas.addEventListener('pointermove',e=>{
    const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(pointer){
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y,dt=Math.max(.016,(performance.now()-pointer.time)/1000);
      if(Math.abs(dx)+Math.abs(dy)>2)dragged=true;
      yaw+=dx*.009;pitch=clamp(pitch+dy*.009,-1.45,1.45);
      rotVelocity=[clamp(dx*.009/dt,-2.5,2.5),clamp(dy*.009/dt,-2.5,2.5)];
      pointer={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now()};request();return;
    }
    if(e.pointerType==='touch')return;
    hover=pick(x,y);
    const title=names[localId(hover)-1];
    tip.hidden=!title;
    if(title){tip.textContent=title[cn()?1:0];tip.style.left=clamp(x+12,5,viewW-170)+'px';tip.style.top=clamp(y-22,5,viewH-30)+'px'}
    request();
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointer)return;
    if(!dragged&&morph<.12){
      const r=canvas.getBoundingClientRect(),id=pick(e.clientX-r.left,e.clientY-r.top),g=safeGroup(id);
      if(id&&g)select(g===focus?0:g)
    }
    pointer=null;request();
  });
  canvas.addEventListener('pointercancel',()=>{pointer=null;rotVelocity=[0,0];request()});
  canvas.addEventListener('pointerleave',()=>{hover=0;tip.hidden=true});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.65,1.55);request()},{passive:false});
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
    if(keys[e.key]){e.preventDefault();yaw+=keys[e.key][0];pitch=clamp(pitch+keys[e.key][1],-1.45,1.45)}
    else if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.12,.65,1.55);
    else if(e.key==='-')zoom=clamp(zoom/1.12,.65,1.55);
    else if(e.key==='Home'){e.preventDefault();reset()}else return;request();
  });
  function translate(){document.querySelectorAll('.brain-cinema [data-en]').forEach(el=>el.textContent=cn()?el.dataset.zh:el.dataset.en);slider.setAttribute('aria-label',cn()?'大脑与神经网络变形':'Transform brain into neural network')}
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});translate();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;request()}},{rootMargin:'70px'}).observe(stage);
  document.addEventListener('visibilitychange',()=>{paused=document.hidden;if(!paused){last=0;request()}});
  motion.addEventListener?.('change',()=>request());
  window.neuralSculpture={backend,particleCount:count,get morph(){return morph},get focus(){return focus},get zoom(){return zoom}};
  resize();request();
})();
