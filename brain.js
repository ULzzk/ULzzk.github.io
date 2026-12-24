/* Neural sculpture: fsaverage5 cortical geometry, atlas-informed illustrative highlights,
   original particle morph into an abstract neural network. Not empirical connectivity.
   Anatomical proxies: FreeSurfer DK atlas (Desikan et al., 2006);
   visual retinotopy https://pmc.ncbi.nlm.nih.gov/articles/PMC33802/
   motor mapping https://pmc.ncbi.nlm.nih.gov/articles/PMC2576195/
   episodic recollection https://pmc.ncbi.nlm.nih.gov/articles/PMC4024072/
   language localizers https://pmc.ncbi.nlm.nih.gov/articles/PMC2934923/
   dorsal attention https://pmc.ncbi.nlm.nih.gov/articles/PMC7416051/ and Yeo et al. https://pmc.ncbi.nlm.nih.gov/articles/PMC3174820/
   hearing mapping https://pmc.ncbi.nlm.nih.gov/articles/PMC6623669/
   touch mapping https://pmc.ncbi.nlm.nih.gov/articles/PMC6295472/
   executive control https://pmc.ncbi.nlm.nih.gov/articles/PMC1904171/
   DK parcels do not define functional boundaries; hippocampus and subcortical structures are absent. */
(() => {
  'use strict';
  if (typeof cortexData === 'undefined') return;
  let canvas = document.querySelector('#brain');
  const lines = document.querySelector('#neural-links'), stage = document.querySelector('.neural-stage');
  if (!canvas || !lines || !stage) return;
  const lc = lines.getContext('2d'), dial = document.querySelector('#neural-dial');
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
  // Atlas-based, graded and overlapping anatomical proxies (not individual fMRI activation).
  const THEMES=8;
  const darkColor=[[.73,.82,.94],[.20,.81,1],[1,.65,.24],[.66,.47,1],[1,.33,.54],[.24,.94,.65],[.50,.62,1],[.90,.94,.46],[1,.52,.48]];
  const lightColor=[[.25,.36,.49],[.02,.42,.63],[.64,.29,.045],[.38,.19,.70],[.67,.10,.30],[.02,.47,.32],[.21,.32,.65],[.50,.43,.04],[.72,.18,.12]];
  let themeMix=document.documentElement.dataset.theme==='dark'?1:0;
  const palette=()=>lightColor.map((v,i)=>v.map((n,k)=>lerp(n,darkColor[i][k],themeMix)));
  const descriptions=[
    ['All eight illustrative cortical themes','八类皮层功能示意'],
    ['Visual cortex · calcarine, occipital and ventral visual areas','视觉皮层：距状沟、枕叶及腹侧视觉区'],
    ['Movement · precentral cortex, paracentral lobule and sensory feedback','运动：中央前回、中央旁小叶及感觉反馈'],
    ['Episodic memory · medial temporal and posterior midline cortical areas; hippocampus not shown','情景记忆：内侧颞叶与后内侧皮层；不含海马'],
    ['Language · typical left-dominant inferior frontal and posterior temporal cortex','语言：典型左半球优势的额下与后颞皮层'],
    ['Attention · dorsal frontoparietal areas (approximate)','注意：背侧额顶注意网络近似范围'],
    ['Hearing · Heschl’s gyrus and neighboring superior temporal auditory cortex','听觉：颞横回（赫施尔回）与邻近颞上听觉皮层'],
    ['Touch · postcentral and posterior paracentral somatosensory cortex','触觉：中央后回与中央旁小叶后部躯体感觉皮层'],
    ['Executive control · lateral prefrontal and inferior parietal association cortex','执行控制：外侧前额叶及顶下联合皮层']
  ];
  const names=[['Banks STS','颞上沟岸'],['Anterior cingulate','前扣带'],['Caudal middle frontal','额中回尾部'],['Cuneus','楔叶'],['Entorhinal','内嗅皮层'],['Fusiform','梭状回'],['Inferior parietal','顶下小叶'],['Inferior temporal','颞下回'],['Isthmus cingulate','扣带回峡部'],['Lateral occipital','外侧枕叶'],['Lateral orbitofrontal','外侧眶额'],['Lingual','舌回'],['Medial orbitofrontal','内侧眶额'],['Middle temporal','颞中回'],['Parahippocampal','海马旁回'],['Paracentral','中央旁小叶'],['Pars opercularis','额下回岛盖部'],['Pars orbitalis','额下回眶部'],['Pars triangularis','额下回三角部'],['Pericalcarine','距状沟皮层'],['Postcentral','中央后回'],['Posterior cingulate','后扣带'],['Precentral','中央前回'],['Precuneus','楔前叶'],['Rostral anterior cingulate','前扣带头部'],['Rostral middle frontal','额中回头部'],['Superior frontal','额上回'],['Superior parietal','顶上小叶'],['Superior temporal','颞上回'],['Supramarginal','缘上回'],['Frontal pole','额极'],['Temporal pole','颞极'],['Transverse temporal','颞横回'],['Insula','岛叶']];
  const localId=id=>id>=42?id-41:id;
  function weights(id,p){
    const k=localId(id),left=id>0&&id<42,x=p[0],y=p[1];
    if(!id)return Array(THEMES).fill(0);
    // Posterior x is positive, superior y is negative. DK parcels are much coarser than fROIs.
    const vis=({4:.92,6:.58,10:.95,12:.94,20:1})[k]||0;
    const motor=k===23?1:k===16?.85:k===21?.37:0;
    const mem=({5:1,15:1,9:.68,22:.57,24:.26})[k]||0;
    const language=(k===17||k===19?1:k===18?.55:k===29||k===14?.92*smooth((x+.13)/.32):k===30?.53:k===7?.42*smooth((x-.35)/.25):0)*(left?1:.15);
    const attention=k===28?.92:k===3?.72*smooth((x+.53)/.24):k===23?.38*smooth((-y+.03)/.35)*smooth((-x+.12)/.35):k===7?.32:0;
    const hear=k===33?1:k===29?.65*Math.exp(-Math.pow((x+.08)/.32,2)):0;
    const touch=k===21?1:k===16?.70*smooth((x+.02)/.23):0;
    const control=k===26?.91:k===3?.47:k===7?.67*smooth((.76-x)/.32):k===31?.26:0;
    return [vis,motor,mem,language,attention,hear,touch,control];
  }
  function primary(w){let g=0,best=.19;for(let i=0;i<THEMES;i++)if(w[i]>best){best=w[i];g=i+1}return g}
  const pos=new Float32Array(V*3), vw=new Float32Array(V*THEMES);
  for(let i=0;i<V;i++){
    const p=[(124-mesh[i*4+1])/120,(132-mesh[i*4+2])/120,(128-mesh[i*4])/120];pos.set(p,i*3);vw.set(weights(labels[i],p),i*THEMES);
  }
  // For each illustrative theme, seed an actual vertex within the strongest weighted
  // cortical patch on each hemisphere. Mesh-edge distances follow the folded surface,
  // not projected screen coordinates; this animation is not a physiological propagation model.
  const arrival=new Float32Array(V*THEMES),adj=Array.from({length:V},()=>[]);
  for(let off=0;off<=N;off+=N)for(let j=0;j<face.length;j+=3){
    for(let k=0;k<3;k++){
      const a=off+face[j+k],b=off+face[j+(k+1)%3];
      const d=Math.hypot(pos[a*3]-pos[b*3],pos[a*3+1]-pos[b*3+1],pos[a*3+2]-pos[b*3+2]);
      adj[a].push(b,d);adj[b].push(a,d);
    }
  }
  for(let g=0;g<THEMES;g++)for(let off=0;off<=N;off+=N){
    let peak=0;
    for(let i=off;i<off+N;i++)peak=Math.max(peak,vw[i*THEMES+g]);
    if(peak===0)continue;
    let sum=0,c=[0,0,0];
    for(let i=off;i<off+N;i++){
      const w=Math.pow(vw[i*THEMES+g]/peak,5);sum+=w;
      for(let k=0;k<3;k++)c[k]+=w*pos[i*3+k];
    }
    c=c.map(v=>v/sum);let seed=off,best=Infinity;
    for(let i=off;i<off+N;i++)if(vw[i*THEMES+g]>.77*peak){
      const d=Math.hypot(...c.map((v,k)=>v-pos[i*3+k]));if(d<best){best=d;seed=i}
    }
    const dist=new Float64Array(N).fill(Infinity),heap=[];
    function push(i,d){let k=heap.length;heap.push([i,d]);while(k>0){const p=(k-1)>>1;if(heap[p][1]<=d)break;heap[k]=heap[p];k=p}heap[k]=[i,d]}
    function pop(){const first=heap[0],end=heap.pop();if(heap.length){let k=0;while(k*2+1<heap.length){let l=k*2+1;if(l+1<heap.length&&heap[l+1][1]<heap[l][1])l++;if(heap[l][1]>=end[1])break;heap[k]=heap[l];k=l}heap[k]=end}return first}
    dist[seed-off]=0;push(seed,0);
    while(heap.length){const [i,d]=pop();if(d!==dist[i-off])continue;const a=adj[i];for(let j=0;j<a.length;j+=2){const b=a[j],v=d+a[j+1];if(v<dist[b-off]){dist[b-off]=v;push(b,v)}}}
    let far=.05;
    for(let i=off;i<off+N;i++)if(vw[i*THEMES+g]>.06*peak&&Number.isFinite(dist[i-off]))far=Math.max(far,dist[i-off]);
    for(let i=off;i<off+N;i++)arrival[i*THEMES+g]=Math.min(1,dist[i-off]/far);
  }
  // Original spatial topology: eight parallel streams → local integration → shared readout.
  // Cylindrical cross-sections provide genuine depth; edges follow deterministic stage roles.
  const nodes=[],layerNodes=[[],[],[],[]],edges=[];
  function node(l,g,angle,radius,side=0){
    const x=[-1.03,-.40,.27,1.01][l]+side*.045;
    const p=[x,Math.cos(angle)*radius,Math.sin(angle)*radius*.83];
    const n={l,g,angle,p,source:[0,0,0],n:0,index:nodes.length,seed:rand()};
    nodes.push(n);layerNodes[l].push(n);return n;
  }
  for(let g=1;g<=THEMES;g++){
    const angle=(g-1)*TAU/THEMES-.38;
    node(0,g,angle-.13,.70,-1);node(0,g,angle+.13,.78,1);
    node(1,g,angle+.18,.62);node(2,g,angle-.06,.47);
  }
  for(let j=0;j<3;j++)node(3,0,j*TAU/3+.33,.31);
  function edge(a,b,g){edges.push({a,b,g,stage:a.l,seed:rand()})}
  for(let g=1;g<=THEMES;g++){
    const aa=layerNodes[0].filter(n=>n.g===g),b=layerNodes[1].find(n=>n.g===g),c=layerNodes[2].find(n=>n.g===g);
    for(const a of aa)edge(a,b,g);edge(b,c,g);
    for(const out of layerNodes[3])edge(c,out,g);
  }
  const STRIDE=26,packed=[],routes=Array.from({length:THEMES+1},()=>[]);
  function add(p,id,shade,delays){
    const w=weights(id,p),g=primary(w),j=packed.length;
    // Target lane is distinct from biological selectivity: neutral points supply the abstraction.
    packed.push(...p,0,0,0,g,rand(),shade,0,...w,...delays);routes[g].push(j);
  }
  for(let i=0;i<V;i++)add([pos[i*3],pos[i*3+1],pos[i*3+2]],labels[i],mesh[i*4+3]/255,arrival.subarray(i*THEMES,(i+1)*THEMES));
  for(let off=0;off<=N;off+=N)for(let f=0;f<face.length;f+=3){
    const a=off+face[f],b=off+face[f+1],c=off+face[f+2], A=a*3,B=b*3,C=c*3;
    const dx=pos[B]-pos[A],dy=pos[B+1]-pos[A+1],dz=pos[B+2]-pos[A+2];
    const ex=pos[C]-pos[A],ey=pos[C+1]-pos[A+1],ez=pos[C+2]-pos[A+2];
    const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex);
    const count=clamp(Math.ceil(area*1850),1,4);
    for(let j=0;j<count;j++){
      let u=rand(),v=rand();if(u+v>1){u=1-u;v=1-v}
      const w=1-u-v,id=labels[u>=v&&u>=w?b:v>=w?c:a];
      const delays=Array.from({length:THEMES},(_,g)=>w*arrival[a*THEMES+g]+u*arrival[b*THEMES+g]+v*arrival[c*THEMES+g]);
      add([pos[A]+u*dx+v*ex,pos[A+1]+u*dy+v*ey,pos[A+2]+u*dz+v*ez],id,(w*mesh[a*4+3]+u*mesh[b*4+3]+v*mesh[c*4+3])/255,delays);
    }
  }
  // Allocate anatomically associated points to their matching conceptual stream.
  // Unassigned cortex supplies neutral particles evenly, so every node remains visibly complete.
  routes[0].sort((a,b)=>packed[a+7]-packed[b+7]);
  for(const j of routes[0]){
    let g=1;for(let k=2;k<=THEMES;k++)if(routes[k].length<routes[g].length)g=k;routes[g].push(j);
  }
  for(let g=1;g<=THEMES;g++){
    const route=routes[g].sort((a,b)=>packed[a]-packed[b]);
    const pool=[...layerNodes[0].filter(n=>n.g===g),...layerNodes[1].filter(n=>n.g===g),...layerNodes[2].filter(n=>n.g===g),...layerNodes[3]];
    for(let k=0;k<route.length;k++){
      const j=route[k],n=pool[Math.min(pool.length-1,Math.floor(k*pool.length/route.length))];
      const a=rand()*TAU,z=2*rand()-1,rad=(n.l===3?.055:.047)*Math.cbrt(rand())*(.7+.58*rand()),r=rad*Math.sqrt(1-z*z);
      packed[j+3]=n.p[0]+r*Math.cos(a);packed[j+4]=n.p[1]+r*Math.sin(a);packed[j+5]=n.p[2]+rad*z;packed[j+9]=g;
      n.n++;for(let h=0;h<3;h++)n.source[h]+=packed[j+h];
    }
  }
  for(const n of nodes)n.source=n.n?n.source.map(v=>v/n.n):n.p.slice();
  const particles=new Float32Array(packed), count=particles.length/STRIDE;
  let yaw=-.33,pitch=.13,zoom=.96,morph=0,target=0,focus=0,hover=0;
  let focusWeights=[1,...Array(THEMES).fill(0)],rotVelocity=[0,0],pointer=null,dragged=false,visible=true,paused=false;
  let waveId=0,wave=1.25;
  // One short, skippable reveal per document load. Offscreen frames do not consume it.
  let intro=motion.matches?1:0;
  const fract=x=>x-Math.floor(x);
  function introFlight(x,s){return smooth((intro-.43*(.68*clamp((x+1.1)/2.2,0,1)+.32*fract(s*31.7)))/.57)}
  function introSpark(s){return fract(s*73.31)>.968?1:0}
  function finishIntro(){intro=1}
  function introPos(src,q,s,flight){
    const z=2*fract(s*59.29)-1,a=TAU*fract(s*157.17),r=Math.cbrt(fract(s*37.37)),flat=r*Math.sqrt(Math.max(0,1-z*z));
    const star=[src[0]*.18+.96*flat*Math.cos(a),src[1]*.18+.70*flat*Math.sin(a),src[2]*.18+.70*r*z];
    const curl=.065*Math.sin(Math.PI*flight);
    return q.map((v,k)=>lerp(star[k],v,flight)+curl*[Math.sin(s*51),Math.cos(s*47),Math.sin(s*33)][k]);
  }
  const waveGate=d=>smooth((wave-d+.05)/.22);
  const waveCrest=d=>Math.exp(-Math.pow((wave-d-.045)/.085,2))*(1-smooth((wave-1.05)/.20));
  let W=1280,H=960,dpr=1,viewW=640,viewH=480,last=0,t=0,frame=0,dirty=true;
  const cn=()=>root.lang.toLowerCase().startsWith('zh');
  let colors=palette(), fitScale=220,orient=null;
  const mixColor=(g,b)=>colors[g||0].map((v,k)=>lerp(colors[0][k],v,b));
  function axes(){const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);return [c,0,s,-v*s,u,v*c,-u*s,-v,u*c]}
  function rotated(p,m){return [m[0]*p[0]+m[2]*p[2],m[3]*p[0]+m[4]*p[1]+m[5]*p[2],m[6]*p[0]+m[7]*p[1]+m[8]*p[2]]}
  function fit(m){
    // Tight bounds for both shapes under arbitrary rotations. Bound intermediate particles
    // with a conservative interpolation interval including their curl and perspective.
    let ax=0,ay=0,az=0,bx=0,by=0,bz=0,acx=0,acy=0,bcx=0,bcy=0;
    for(let i=0;i<V;i++){const j=i*3,x=pos[j],y=pos[j+1],z=pos[j+2];
      const X=m[0]*x+m[2]*z,Y=m[3]*x+m[4]*y+m[5]*z,Z=m[6]*x+m[7]*y+m[8]*z;
      ax=Math.max(ax,Math.abs(X));ay=Math.max(ay,Math.abs(Y));az=Math.max(az,Math.abs(Z));acx=Math.max(acx,Math.abs(X)*(1+.17*Z));acy=Math.max(acy,Math.abs(Y)*(1+.17*Z))}
    for(const n of nodes){const q=rotated(n.p,m),r=.102;bx=Math.max(bx,Math.abs(q[0])+r);by=Math.max(by,Math.abs(q[1])+r);bz=Math.max(bz,Math.abs(q[2])+r);bcx=Math.max(bcx,(Math.abs(q[0])+r)*(1+.17*(q[2]+r)));bcy=Math.max(bcy,(Math.abs(q[1])+r)*(1+.17*(q[2]+r)))}
    const lo=morph<=0?0:morph>=1?1:smooth((morph-.68)/.32);
    const hi=morph<=0?0:morph>=1?1:smooth(morph/.32);
    const wiggle=morph>0&&morph<1?.145*Math.max(Math.sin(lo*Math.PI),Math.sin(hi*Math.PI),lo<=.5&&hi>=.5?1:0):0;
    const ext=(a,b)=>Math.max(lerp(a,b,lo),lerp(a,b,hi))+wiggle;
    const depth=1+.17*ext(az,bz);
    let xx=morph===0?acx+.009:morph===1?bcx:ext(ax,bx)*depth,yy=morph===0?acy+.009:morph===1?bcy:ext(ay,by)*depth;
    if(intro<1){
      const ell=(a,b,c)=>Math.hypot(.96*a,.70*b,.70*c);
      const ex=.18*ax+ell(...m.slice(0,3)),ey=.18*ay+ell(...m.slice(3,6)),ez=.18*az+ell(...m.slice(6,9));
      const remain=1-smooth((intro-.43)/.57),curl=.065*Math.min(1,remain*Math.PI);
      const extend=(a,b)=>Math.max(a,lerp(a,b,remain))+curl;
      const persp=1+.17*extend(az,ez);
      xx=Math.max(xx,extend(ax,ex)*persp);yy=Math.max(yy,extend(ay,ey)*persp);
    }
    const next=Math.min((viewW*.475-7)/Math.max(.2,xx),(viewH*.47-7)/Math.max(.2,yy))*zoom;
    fitScale=motion.matches?next:Math.min(next,lerp(fitScale,next,.20));
  }
  function project(p,m){
    const q=rotated(p,m),scale=fitScale*(1+.17*q[2]);
    return [viewW/2+q[0]*scale,viewH/2+q[1]*scale,q[2]];
  }
  function posAt(i, morphValue){
    const j=i*STRIDE,s=particles[j+7],phase=.68*(.92*clamp((particles[j]+1.1)/2.2,0,1)+.08*s),f=smooth((morphValue-phase)/.32),wiggle=Math.sin(Math.PI*f)*.08;
    const q=[lerp(particles[j],particles[j+3],f)+wiggle*Math.sin(s*57),lerp(particles[j+1],particles[j+4],f)+wiggle*Math.cos(s*49),lerp(particles[j+2],particles[j+5],f)+wiggle*Math.sin(s*29)];
    return intro>=1?q:introPos([particles[j],particles[j+1],particles[j+2]],q,s,introFlight(particles[j],s));
  }
  function resize(){
    const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
    dpr=Math.min(devicePixelRatio||1,2);viewW=r.width;viewH=r.height;W=Math.round(viewW*dpr);H=Math.round(viewH*dpr);
    canvas.width=lines.width=W;canvas.height=lines.height=H;dirty=true;request();
  }
  function gpu(gl){
    const vertex=`
      attribute vec3 a_source,a_target;
      attribute vec4 a_meta,a_w1234,a_w5678,a_d1234,a_d5678;
      uniform vec3 u_x,u_y,u_z;
      uniform vec2 u_size;
      uniform float u_scale,u_morph,u_time,u_pixel,u_focus0,u_focus1,u_focus2,u_focus3,u_focus4,u_focus5,u_focus6,u_focus7,u_focus8,u_theme,u_wave,u_waveId,u_intro;
      varying mediump vec4 v_color;
      void main(){
        float a_group=a_meta.x,a_seed=a_meta.y,a_shade=a_meta.z,a_route=a_meta.w;
        float phase=.68*(.92*clamp((a_source.x+1.1)/2.2,0.,1.)+.08*a_seed);
        float f=smoothstep(0.,.32,u_morph-phase);
        if(u_morph<.001)f=0.; if(u_morph>.999)f=1.;
        float w=sin(f*3.14159)*.08;
        vec3 q=mix(a_source,a_target,f)+w*vec3(sin(a_seed*57.),cos(a_seed*49.),sin(a_seed*29.));
        float flight=1.,spark=0.;
        if(u_intro<1.){
          float delay=.43*(.68*clamp((a_source.x+1.1)/2.2,0.,1.)+.32*fract(a_seed*31.7));
          flight=smoothstep(0.,.57,u_intro-delay);
          float z=2.*fract(a_seed*59.29)-1.,a=6.2831853*fract(a_seed*157.17);
          float r=pow(fract(a_seed*37.37),1./3.),radial=r*sqrt(max(0.,1.-z*z));
          vec3 star=a_source*.18+vec3(.96*radial*cos(a),.70*radial*sin(a),.70*r*z);
          q=mix(star,q,flight)+.065*sin(flight*3.14159265)*vec3(sin(a_seed*51.),cos(a_seed*47.),sin(a_seed*33.));
          spark=step(.968,fract(a_seed*73.31))*(1.-flight);
        }
        vec3 p=vec3(dot(u_x,q),dot(u_y,q),dot(u_z,q));
        float depth=clamp(.5+.48*p.z,0.,1.);
        float k=u_scale*(1.+.17*p.z);
        gl_Position=vec4(p.x*k*2./u_size.x,-p.y*k*2./u_size.y,0.,1.);
        vec3 base=mix(vec3(.25,.36,.49),vec3(.60,.71,.86),u_theme);
        vec3 c1=mix(vec3(.02,.42,.63),vec3(.20,.81,1.),u_theme);
        vec3 c2=mix(vec3(.64,.29,.045),vec3(1.,.65,.24),u_theme);
        vec3 c3=mix(vec3(.38,.19,.70),vec3(.66,.47,1.),u_theme);
        vec3 c4=mix(vec3(.67,.10,.30),vec3(1.,.33,.54),u_theme);
        vec3 c5=mix(vec3(.02,.47,.32),vec3(.24,.94,.65),u_theme);
        vec3 c6=mix(vec3(.21,.32,.65),vec3(.50,.62,1.),u_theme);
        vec3 c7=mix(vec3(.50,.43,.04),vec3(.90,.94,.46),u_theme);
        vec3 c8=mix(vec3(.72,.18,.12),vec3(1.,.52,.48),u_theme);
        float g=a_group;
        float route=a_route;
        float w1=mix(a_w1234.x,1.-step(.5,abs(route-1.)),f);
        float w2=mix(a_w1234.y,1.-step(.5,abs(route-2.)),f);
        float w3=mix(a_w1234.z,1.-step(.5,abs(route-3.)),f);
        float w4=mix(a_w1234.w,1.-step(.5,abs(route-4.)),f);
        float w5=mix(a_w5678.x,1.-step(.5,abs(route-5.)),f);
        float w6=mix(a_w5678.y,1.-step(.5,abs(route-6.)),f);
        float w7=mix(a_w5678.z,1.-step(.5,abs(route-7.)),f);
        float w8=mix(a_w5678.w,1.-step(.5,abs(route-8.)),f);
        // A narrow leading band lights the selected theme; the lit area stays behind it.
        float dist=0.,local=0.;
        if(abs(u_waveId-1.)<.5){dist=a_d1234.x;local=w1;}
        else if(abs(u_waveId-2.)<.5){dist=a_d1234.y;local=w2;}
        else if(abs(u_waveId-3.)<.5){dist=a_d1234.z;local=w3;}
        else if(abs(u_waveId-4.)<.5){dist=a_d1234.w;local=w4;}
        else if(abs(u_waveId-5.)<.5){dist=a_d5678.x;local=w5;}
        else if(abs(u_waveId-6.)<.5){dist=a_d5678.y;local=w6;}
        else if(abs(u_waveId-7.)<.5){dist=a_d5678.z;local=w7;}
        else if(abs(u_waveId-8.)<.5){dist=a_d5678.w;local=w8;}
        dist=mix(dist,clamp((a_target.x+1.12)/2.24,0.,1.),f);
        float gate=smoothstep(-.05,.17,u_wave-dist);
        float h=(u_wave-dist-.045)/.085;
        float head=(1.-smoothstep(1.05,1.25,u_wave))*exp(-h*h)*local;
        if(abs(u_waveId-1.)<.5)w1*=gate;
        if(abs(u_waveId-2.)<.5)w2*=gate;
        if(abs(u_waveId-3.)<.5)w3*=gate;
        if(abs(u_waveId-4.)<.5)w4*=gate;
        if(abs(u_waveId-5.)<.5)w5*=gate;
        if(abs(u_waveId-6.)<.5)w6*=gate;
        if(abs(u_waveId-7.)<.5)w7*=gate;
        if(abs(u_waveId-8.)<.5)w8*=gate;
        vec3 accent=base;
        if(g>.5&&g<1.5)accent=c1;else if(g>1.5&&g<2.5)accent=c2;else if(g>2.5&&g<3.5)accent=c3;else if(g>3.5&&g<4.5)accent=c4;else if(g>4.5&&g<5.5)accent=c5;else if(g>5.5&&g<6.5)accent=c6;else if(g>6.5&&g<7.5)accent=c7;else if(g>7.5)accent=c8;
        vec3 lane=route<1.5?c1:route<2.5?c2:route<3.5?c3:route<4.5?c4:route<5.5?c5:route<6.5?c6:route<7.5?c7:c8;
        accent=mix(accent,lane,f);
        float active=w1*u_focus1+w2*u_focus2+w3*u_focus3+w4*u_focus4+w5*u_focus5+w6*u_focus6+w7*u_focus7+w8*u_focus8;
        vec3 sel=c1*w1*u_focus1+c2*w2*u_focus2+c3*w3*u_focus3+c4*w4*u_focus4+c5*w5*u_focus5+c6*w6*u_focus6+c7*w7*u_focus7+c8*w8*u_focus8;
        accent=mix(accent,sel/max(.001,active),step(.001,active));
        float pulse=.5+.5*sin(u_time*1.65-a_source.x*6.+a_source.y*4.+a_seed*1.1);
        float flash=pow(pulse,6.);
        float neutral=u_focus0;
        float allGlow=neutral*pow(.5+.5*sin(u_time*.9+mix(g,route,f)*1.42-a_source.x*3.7+a_source.y*2.2),9.)*.92;
        vec3 rgb=mix(base,accent,clamp(active*.98+allGlow,0.,1.));
        rgb=mix(rgb,mix(vec3(.10,.20,.33),vec3(.96,.98,1.),u_theme),pow(a_seed,21.)*(.42+.30*f));
        rgb=mix(rgb,mix(accent*.72,mix(accent,vec3(.95,.99,1.),.60),u_theme),clamp(head*.86,0.,1.));
        float shade=clamp(.18+.58*a_shade+.36*depth,0.,1.);
        float alpha=(.030+.16*shade+.16*depth+.23*pow(a_seed,9.))*(.48+.52*neutral)+active*(.28+.30*pulse)+allGlow*.53+head*.55;
        alpha*=mix(.95,1.,u_theme)*mix(1.,.94,f);
        float reveal=smoothstep(.02,.74,flight);
        rgb=mix(rgb,mix(vec3(.16,.40,.60),vec3(.57,.85,1.),u_theme),spark*.75);
        alpha=alpha*mix(.035,1.,reveal)+spark*.47;
        v_color=vec4(rgb,clamp(alpha,0.,.95));
        gl_PointSize=u_pixel*(.88+1.45*pow(a_seed,7.)+.55*active+.32*allGlow+.23*f+1.18*head+1.25*spark)*(1.+.18*p.z);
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
    for(const [name,size,offset] of [['a_source',3,0],['a_target',3,12],['a_meta',4,24],['a_w1234',4,40],['a_w5678',4,56],['a_d1234',4,72],['a_d5678',4,88]]){
      const at=gl.getAttribLocation(pr,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,STRIDE*4,offset)
    }
    const u={};for(const name of ['x','y','z','size','scale','morph','time','pixel','focus0','focus1','focus2','focus3','focus4','focus5','focus6','focus7','focus8','theme','wave','waveId','intro'])u[name]=gl.getUniformLocation(pr,'u_'+name);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return (m)=>{
      gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(pr);
      gl.uniform3fv(u.x,m.slice(0,3));gl.uniform3fv(u.y,m.slice(3,6));gl.uniform3fv(u.z,m.slice(6,9));
      gl.uniform2f(u.size,W,H);gl.uniform1f(u.scale,fitScale*dpr);gl.uniform1f(u.theme,themeMix);gl.uniform1f(u.morph,morph);gl.uniform1f(u.time,t);gl.uniform1f(u.pixel,dpr*Math.max(.85,Math.min(1.2,viewW/620)));gl.uniform1f(u.wave,wave);gl.uniform1f(u.waveId,waveId);gl.uniform1f(u.intro,intro);
      for(let j=0;j<=THEMES;j++)gl.uniform1f(u['focus'+j],focusWeights[j]);
      gl.drawArrays(gl.POINTS,0,count);
    };
  }
  function cpu(ctx){
    return m=>{
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,viewW,viewH);
      const buckets=Array.from({length:THEMES+1},()=>Array.from({length:6},()=>[]));
      for(let i=0;i<count;i+=2){
        const j=i*STRIDE,s=particles[j+7],q=project(posAt(i,morph),m),route=particles[j+9],phase=.68*(.92*clamp((particles[j]+1.1)/2.2,0,1)+.08*s),f=smooth((morph-phase)/.32);
        let g=f>.5?route:particles[j+6],active=0,best=0,head=0;
        for(let k=1;k<=THEMES;k++){const local=lerp(particles[j+9+k],route===k?1:0,f),d=k===waveId?lerp(particles[j+17+k],clamp((particles[j+3]+1.12)/2.24,0,1),f):0;const weight=local*focusWeights[k]*(k===waveId?waveGate(d):1);if(k===waveId)head=local*waveCrest(d);active+=weight;if(weight>best){best=weight;g=k}}
        const z=clamp(.5+q[2]*.48,0,1),pulse=.5+.5*Math.sin(t*1.65-particles[j]*6+particles[j+1]*4+s*1.1);
        const glow=focusWeights[0]*Math.pow(.5+.5*Math.sin(t*.9+g*1.42-particles[j]*3.7+particles[j+1]*2.2),9)*.92;
        let alpha=clamp(((.05+.13*particles[j+8]+.18*z+.18*Math.pow(s,9))*(.48+.52*focusWeights[0])+active*(.28+.30*pulse)+glow*.53+head*.55)*lerp(.95,1,themeMix),0,.95);
        const flight=intro<1?introFlight(particles[j],s):1,spark=intro<1?introSpark(s)*(1-flight):0;
        alpha=alpha*lerp(.035,1,smooth((flight-.02)/.72))+spark*.47;
        if(intro<1&&alpha<.035)continue;
        const k=Math.min(5,Math.floor(alpha*6)),r=(.72+1.3*Math.pow(s,7)+.30*active+.2*glow+.95*head+1.2*spark)*Math.max(.85,viewW/620)*(1+.18*q[2]);
        buckets[g][k].push(q[0],q[1],r);
      }
      for(let g=0;g<=THEMES;g++){
        const c=mixColor(g,clamp((focusWeights[g]||0)*.98+.33*focusWeights[0],0,1));ctx.fillStyle='rgb('+c.map(v=>Math.round(v*255)).join(',')+')';
        for(let k=0;k<6;k++){ctx.globalAlpha=(k+.5)/6;const b=buckets[g][k];for(let j=0;j<b.length;j+=3)ctx.fillRect(b[j]-b[j+2]/2,b[j+1]-b[j+2]/2,b[j+2],b[j+2])}
      }
      ctx.globalAlpha=1;
    }
  }
  let draw,backend='Canvas 2D',gl=null;
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false});if(gl){draw=gpu(gl);backend='WebGL'}}catch(e){console.warn('Particle renderer fell back to Canvas 2D',e)}
  if(!draw){if(gl){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement}const ctx=canvas.getContext('2d');if(!ctx)return;draw=cpu(ctx)}
  function rgba(c,a){return 'rgba('+c.map(v=>Math.round(v*255)).join(',')+','+clamp(a,0,1)+')'}
  function curvePoint(a,b,g,u,fan){
    // Bundled cubic paths are defined in object space, then projected into the current view.
    const h=u*u*(3-2*u),angle=(g-1)*TAU/THEMES-.38,arch=Math.sin(u*Math.PI)*fan;
    return [lerp(a[0],b[0],u),lerp(a[1],b[1],h)+Math.cos(angle)*arch,lerp(a[2],b[2],h)+Math.sin(angle)*arch*.8];
  }
  function connect(m){
    lc.setTransform(dpr,0,0,dpr,0,0);lc.clearRect(0,0,viewW,viewH);
    const f=smooth(morph),reveal=smooth((morph-.32)/.68);
    if(reveal<.001)return; // cortical activations never imply measured anatomical fibers
    const stages=nodes.map(n=>smooth((morph-.68*(.92*clamp((n.source[0]+1.1)/2.2,0,1)+.04))/.32));
    const p=nodes.map(n=>n.source.map((v,k)=>lerp(v,n.p[k],stages[n.index])));
    // Subtle 3D cross-section rings visually indicate each stage's volume.
    if(reveal>.12){
      for(let l=0;l<4;l++){
        const rad=[.70,.61,.45,.31][l]*f, x=[-1.03,-.40,.27,1.01][l]*f;
        lc.strokeStyle=rgba(colors[0],.12*reveal);lc.lineWidth=.55;lc.setLineDash([2,5]);lc.beginPath();
        for(let j=0;j<=64;j++){const a=j*TAU/64,q=project([x,Math.cos(a)*rad,Math.sin(a)*rad*.83],m);j?lc.lineTo(q[0],q[1]):lc.moveTo(q[0],q[1])}
        lc.stroke();lc.setLineDash([]);
      }
    }
    const ordered=edges.map(e=>({e,z:(rotated(p[e.a.index],m)[2]+rotated(p[e.b.index],m)[2])/2})).sort((a,b)=>a.z-b.z);
    for(const {e,z} of ordered){
      const active=focusWeights[e.g]*(e.g===waveId?waveGate((e.stage+.5)/3.6):1),all=focusWeights[0],pulse=all*(.18+.35*Math.pow(.5+.5*Math.sin(t*.95+e.g*1.25),3))+active*.82;
      const c=mixColor(e.g,clamp(.10+.80*active+.65*all,0,1));
      const ready=smooth(Math.min(stages[e.a.index],stages[e.b.index]));if(ready<.015)continue;
      const depth=clamp(.70+.30*z,.38,1.18),alpha=(.13+.30*all+.50*active)*reveal*depth*ready;
      const a=p[e.a.index],b=p[e.b.index],fan=(e.stage===2?.09:.045)*f;
      function trail(offset,width,opacity){
        lc.strokeStyle=rgba(c,opacity);lc.lineWidth=width;lc.beginPath();
        for(let k=0;k<=18;k++){const q=project(curvePoint(a,b,e.g,k/18,fan+offset),m);k?lc.lineTo(q[0],q[1]):lc.moveTo(q[0],q[1])}lc.stroke()
      }
      if(active>.15){trail(.033*f,.65,alpha*.30);trail(-.030*f,.65,alpha*.24)}
      trail(0,.68+depth*.55+active*.66,alpha);
      // One directional packet with a short luminance tail; stage phase preserves causal order.
      const u=((t*.49-e.stage*.33+e.g*.105)%1+1)%1;
      for(let k=4;k>=0;k--){const v=u-k*.016;if(v<0)continue;const q=project(curvePoint(a,b,e.g,v,fan),m),r=(k===0?1.9:1.1)*depth;
        lc.fillStyle=rgba(c,pulse*reveal*ready*(1-k*.16));lc.beginPath();lc.arc(q[0],q[1],r,0,TAU);lc.fill()}
    }
    const projected=nodes.map(n=>({n,q:project(p[n.index],m)})).sort((a,b)=>a.q[2]-b.q[2]);
    for(const {n,q} of projected){
      const ready=stages[n.index];if(ready<.03)continue;
      const active=n.g?focusWeights[n.g]*(n.g===waveId?waveGate(n.l/3.3):1):Math.max(...focusWeights.slice(1))*.65*(waveId?waveGate(.95):1);
      const c=mixColor(n.g,.20+.75*active+.25*focusWeights[0]),depth=clamp(1+.30*q[2],.65,1.35),r=(11+7*active)*depth;
      const halo=lc.createRadialGradient(q[0],q[1],0,q[0],q[1],r);halo.addColorStop(0,rgba(c,(.42+.34*active)*reveal*ready));halo.addColorStop(.32,rgba(c,(.11+.18*active)*reveal*ready));halo.addColorStop(1,rgba(c,0));lc.fillStyle=halo;lc.fillRect(q[0]-r,q[1]-r,2*r,2*r);
      lc.strokeStyle=rgba(c,(.26+.42*active)*reveal*ready);lc.lineWidth=.65;lc.beginPath();lc.arc(q[0],q[1],(5.2+active)*depth,0,TAU);lc.stroke();
      lc.fillStyle=rgba(c,(.70+.27*active)*reveal*ready);lc.beginPath();lc.arc(q[0],q[1],(1.5+active)*depth,0,TAU);lc.fill();
    }
  }
  function request(){if(!frame&&visible&&!paused)frame=requestAnimationFrame(update)}
  function update(now){
    frame=0;if(!visible||paused){last=0;return}
    const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
    if(!motion.matches)t+=dt;
    intro=motion.matches?1:Math.min(1,intro+dt/1.45);
    wave=motion.matches?1.25:Math.min(1.25,wave+dt*.88);
    if(!pointer&&!motion.matches){
      if(orient){yaw=lerp(yaw,orient[0],1-Math.exp(-dt*4));pitch=lerp(pitch,orient[1],1-Math.exp(-dt*4));if(Math.abs(yaw-orient[0])+Math.abs(pitch-orient[1])<.008)orient=null}
      else{yaw+=rotVelocity[0]*dt;pitch=clamp(pitch+rotVelocity[1]*dt,-1.45,1.45)}
      rotVelocity=rotVelocity.map(v=>v*Math.exp(-dt*5));
      if(!orient&&Math.abs(rotVelocity[0])+Math.abs(rotVelocity[1])<.02&&hover===0)yaw+=dt*(morph<.25?.060:.035);
    }
    morph=motion.matches?target:lerp(morph,target,1-Math.exp(-dt*5.5));
    if(Math.abs(morph-target)<.001)morph=target;
    for(let j=0;j<=THEMES;j++)focusWeights[j]=motion.matches?(j===focus?1:0):lerp(focusWeights[j],j===focus?1:0,1-Math.exp(-dt*5));
    themeMix=motion.matches?(root.dataset.theme==='dark'?1:0):lerp(themeMix,root.dataset.theme==='dark'?1:0,1-Math.exp(-dt*9));colors=palette();const m=axes();fit(m);connect(m);draw(m);dirty=false;
    if(!motion.matches||morph!==target)request();
  }
  const dialProgress=document.querySelector('#dial-progress'),dialThumb=document.querySelector('#dial-thumb'),dialTicks=document.querySelector('#dial-ticks');
  const dpoint=(value,r=27)=>{const a=(-135+270*value)*Math.PI/180;return [36+Math.sin(a)*r,36-Math.cos(a)*r]};
  for(let i=0;i<=10;i++){const a=dpoint(i/10,31),b=dpoint(i/10,i%5===0?34:33);const line=document.createElementNS('http://www.w3.org/2000/svg','line');line.setAttribute('x1',a[0]);line.setAttribute('y1',a[1]);line.setAttribute('x2',b[0]);line.setAttribute('y2',b[1]);dialTicks.append(line)}
  // Continuous chromatic transition, with contrast-adjusted day and night palettes.
  const dialColors=[[[0,133,153],[22,112,187],[66,87,191],[91,67,182]],[[41,226,204],[65,180,248],[112,143,255],[154,128,255]]];
  function dialColor(stops,value){const at=value*(stops.length-1),i=Math.min(stops.length-2,Math.floor(at));return 'rgb('+stops[i].map((v,k)=>Math.round(lerp(v,stops[i+1][k],at-i))).join(',')+')'}
  function buttonLabel(){
    const value=Math.round(target*100),p=dpoint(target);
    dial.setAttribute('aria-valuenow',String(value));dial.setAttribute('aria-label',cn()?'连续变形旋钮':'Continuous morph dial');
    dial.setAttribute('aria-valuetext',cn()?value+'% 网络形态':value+'% network form');dial.title=cn()?'沿圆弧拖动，或用方向键微调':'Drag around the arc, or use arrow keys';
    document.querySelector('#morph-percent').innerHTML=value+'<span>%</span>';
    dial.style.setProperty('--dial-light',dialColor(dialColors[0],target));dial.style.setProperty('--dial-dark',dialColor(dialColors[1],target));
    dialProgress.setAttribute('stroke-dasharray',value+' 100');dialProgress.style.opacity=target===0?'0':'1';dialThumb.setAttribute('cx',p[0]);dialThumb.setAttribute('cy',p[1]);
    document.querySelector('#morph-cortex').setAttribute('aria-pressed',String(value===0));
    document.querySelector('#morph-network').setAttribute('aria-pressed',String(value===100));
  }
  function setMorph(value,steer=false){
    finishIntro();
    target=clamp(value,0,1);tip.hidden=true;hover=0;rotVelocity=[0,0];
    if(steer){const aim=target===1?-.57:-.33,near=aim+Math.round((yaw-aim)/TAU)*TAU;if(motion.matches){yaw=near;pitch=target===1?.26:.13;orient=null}else orient=[near,target===1?.26:.13]}
    else orient=null;
    buttonLabel();request()
  }
  function select(id){finishIntro();if(id>0){if(waveId&&wave<1.25&&waveId!==id)focusWeights[waveId]*=smooth(wave);waveId=id;wave=motion.matches?1.25:0;}else{waveId=0;wave=1.25}focus=id;document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.focus)===id)));request()}
  document.querySelectorAll('[data-focus]').forEach(b=>b.addEventListener('click',()=>select(Number(b.dataset.focus))));
  let dialPointer=null;
  function dialValue(e){
    const r=dial.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    if(Math.hypot(dx,dy)<r.width*.13)return null;
    let angle=Math.atan2(dx,-dy)*180/Math.PI;
    // The 90 degree bottom gap is not a wraparound.
    if(angle>135||angle< -135){if(dialPointer!==null)angle=target>=.5?135:-135;else angle=angle>0?135:-135}
    return clamp((angle+135)/270,0,1)
  }
  dial.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    const value=dialValue(e);dial.focus({preventScroll:true});dialPointer=e.pointerId;dial.setPointerCapture(e.pointerId);if(value!==null)setMorph(Math.round(value*100)/100);e.preventDefault()
  });
  dial.addEventListener('pointermove',e=>{if(dialPointer!==e.pointerId)return;const value=dialValue(e);if(value!==null)setMorph(Math.round(value*100)/100)});
  dial.addEventListener('pointerup',e=>{if(dialPointer===e.pointerId)dialPointer=null});
  dial.addEventListener('pointercancel',()=>{dialPointer=null});dial.addEventListener('lostpointercapture',()=>{dialPointer=null});
  dial.addEventListener('keydown',e=>{const steps={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05,PageUp:.1,PageDown:-.1};if(e.key in steps){e.preventDefault();setMorph(Math.round(clamp(target+steps[e.key],0,1)*100)/100)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();setMorph(e.key==='Home'?0:1,true)}});
  document.querySelector('#morph-cortex').addEventListener('click',()=>setMorph(0,true));
  document.querySelector('#morph-network').addEventListener('click',()=>setMorph(1,true));
  function reset(){yaw=-.33;pitch=.13;zoom=.96;rotVelocity=[0,0];orient=null;setMorph(0);select(0);request()}
  document.querySelector('#reset').addEventListener('click',reset);
  function pick(x,y){
    if(morph>.12){pickedVertex=-1;return 0}
    const m=axes();let best=-Infinity,id=0,vertex=-1;
    for(let i=0;i<V;i+=2){
      const p=project([pos[i*3],pos[i*3+1],pos[i*3+2]],m),d=Math.hypot(x-p[0],y-p[1]);
      if(d<9&&p[2]-d*.07>best){best=p[2]-d*.07;id=labels[i];vertex=i}
    }
    pickedVertex=vertex;return id;
  }
  let pickedVertex=-1;
  canvas.addEventListener('pointerdown',e=>{
    finishIntro();
    orient=null;pointer={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now()};dragged=false;rotVelocity=[0,0];canvas.setPointerCapture(e.pointerId);tip.hidden=true;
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
      const r=canvas.getBoundingClientRect(),id=pick(e.clientX-r.left,e.clientY-r.top),g=pickedVertex<0?0:primary(vw.subarray(pickedVertex*THEMES,pickedVertex*THEMES+THEMES));
      if(id&&g)select(g===focus?0:g)
    }
    pointer=null;request();
  });
  canvas.addEventListener('pointercancel',()=>{pointer=null;rotVelocity=[0,0];request()});
  canvas.addEventListener('pointerleave',()=>{hover=0;tip.hidden=true});
  canvas.addEventListener('wheel',e=>{finishIntro();e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.62,1.0);request()},{passive:false});
  canvas.addEventListener('keydown',e=>{
    finishIntro();
    const keys={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
    if(keys[e.key]){orient=null;e.preventDefault();yaw+=keys[e.key][0];pitch=clamp(pitch+keys[e.key][1],-1.45,1.45)}
    else if(e.key==='+'||e.key==='=')zoom=clamp(zoom*1.12,.62,1.0);
    else if(e.key==='-')zoom=clamp(zoom/1.12,.62,1.0);
    else if(e.key==='Home'){e.preventDefault();reset()}else return;request();
  });
  function translate(){document.querySelectorAll('.brain-cinema [data-en]').forEach(el=>el.textContent=cn()?el.dataset.zh:el.dataset.en);buttonLabel();document.querySelectorAll('[data-focus]').forEach(b=>b.title=descriptions[Number(b.dataset.focus)][cn()?1:0])}
  new MutationObserver(()=>{translate();request()}).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});translate();
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;request()}},{rootMargin:'70px'}).observe(stage);
  document.addEventListener('visibilitychange',()=>{paused=document.hidden;if(!paused){last=0;request()}});
  motion.addEventListener?.('change',()=>request());
  window.neuralSculpture={backend,particleCount:count,get morph(){return morph},get target(){return target},get themeCount(){return THEMES},get focus(){return focus},get waveProgress(){return wave},get introProgress(){return intro},get zoom(){return zoom},get theme(){return themeMix},get nodeCount(){return nodes.length},get edgeCount(){return edges.length},get fitScale(){return fitScale},get selectedWeights(){return descriptions[focus]},get orientation(){return [yaw,pitch]},get bounds(){
    const m=axes();let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;
    for(let i=0;i<count;i++){const q=project(posAt(i,morph),m);xmin=Math.min(xmin,q[0]);xmax=Math.max(xmax,q[0]);ymin=Math.min(ymin,q[1]);ymax=Math.max(ymax,q[1])}
    return {xmin,xmax,ymin,ymax,width:viewW,height:viewH}
  }};
  resize();request();
})();

