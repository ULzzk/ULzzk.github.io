/* Interactive fsaverage5 cortical surface. Native WebGL with Canvas 2D fallback.
 * Atlas labels: image/atlas.js. Geometry: original image/cortex.js. */
(() => {
  'use strict';
  if (typeof cortexData === 'undefined') return;
  let canvas = document.getElementById('brain');
  if (!canvas) return;
  const mesh = Uint8Array.from(atob(cortexData), c => c.charCodeAt(0));
  const N = 10242, V = N * 2, faces = new Uint16Array(mesh.buffer, N * 8);
  const labels = new Uint8Array(V);
  if (typeof atlasRLE !== 'undefined') {
    const rle = Uint8Array.from(atob(atlasRLE), c => c.charCodeAt(0));
    let p = 0;
    for (let i = 0; i < rle.length; i += 2) {
      labels.fill(rle[i], p, p + rle[i + 1]); p += rle[i + 1];
    }
    if (p !== V) labels.fill(0);
  }
  const pos = new Float32Array(V * 3), density = new Float32Array(V);
  const centers = new Map();
  for (let i = 0; i < V; i++) {
    pos.set([128 - mesh[i*4+1], 128 - mesh[i*4+2], 128 - mesh[i*4]], i*3);
    density[i] = mesh[i*4+3];
    if (labels[i]) {
      let c = centers.get(labels[i]) || [0,0,0,0];
      for (let k=0;k<3;k++) c[k] += pos[3*i+k];
      c[3]++; centers.set(labels[i],c);
    }
  }
  for (let c of centers.values()) for (let k=0;k<3;k++) c[k]/=c[3];
  const W = canvas.width, H = canvas.height;
  const sx = new Float32Array(V), sy = sx.slice(), sz = sx.slice();
  const start = [-.31,.25], motion = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw=start[0], pitch=start[1], zoom=1, scale=3.82, hemi='both';
  let hover=0, selected=0, active=true, visible=true, spin=false, queued=false;
  let pointer=null, velocity=[0,0], lastTime=0, lastRender=0, dirty=true, projected=false;
  let backend, backendName='Canvas 2D';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const dark=()=>document.documentElement.dataset.theme==='dark';
  const emit=(type,detail)=>window.dispatchEvent(new CustomEvent(type,{detail}));
  const included = off => hemi==='both'||(off===0?hemi==='left':hemi==='right');
  function matrices(){
    const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
    // Orthographic camera with exact same axes as the original homepage.
    return [c,0,s,-v*s,u,v*c,-u*s,-v,u*c];
  }
  function project(){
    const m=matrices(); let extent=0;
    for(let i=0;i<V;i++){
      const a=pos[3*i],b=pos[3*i+1],d=pos[3*i+2];
      sx[i]=m[0]*a+m[2]*d;
      sy[i]=m[3]*a+m[4]*b+m[5]*d;
      sz[i]=m[6]*a+m[7]*b+m[8]*d;
      if(included(i<N?0:N)) extent=Math.max(extent,Math.abs(sy[i]));
    }
    scale=Math.min(3.82,(H/2-48)/Math.max(1,extent))*zoom;
    for(let i=0;i<V;i++){sx[i]=W/2+sx[i]*scale;sy[i]=H/2+sy[i]*scale;sz[i]*=scale;}
    projected=true;
  }
  function cameraChanged(){projected=false; dirty=true; schedule();}
  // Pick the foremost visible triangle, not a projected point on the far side.
  function hit(x,y){
    if(!projected)project();
    let best=-Infinity,id=0;
    for(let off=0;off<=N;off+=N){
      if(!included(off))continue;
      for(let f=0;f<faces.length;f+=3){
        const a=off+faces[f],b=off+faces[f+1],c=off+faces[f+2];
        const X=sx[a],Y=sy[a],dx=sx[b]-X,dy=sy[b]-Y,ex=sx[c]-X,ey=sy[c]-Y;
        const det=dx*ey-dy*ex;if(Math.abs(det)<.01)continue;
        const l=((x-X)*ey-(y-Y)*ex)/det,m=((y-Y)*dx-(x-X)*dy)/det;
        if(l<0||m<0||l+m>1)continue;
        const z=sz[a]+l*(sz[b]-sz[a])+m*(sz[c]-sz[a]);
        if(z>best){best=z;id=labels[l>=m&&l>=1-l-m?b:m>=1-l-m?c:a];}
      }
    }
    return id;
  }
  function makeGPU(gl){
    const vertex=`
      attribute vec3 a_pos;
      attribute float a_density, a_region;
      uniform vec3 u_x,u_y,u_z;
      uniform vec2 u_size;
      uniform float u_scale,u_selected,u_hover,u_dark;
      uniform mediump float u_points;
      varying mediump vec4 v_color;
      void main(){
        vec3 p=vec3(dot(u_x,a_pos),dot(u_y,a_pos),dot(u_z,a_pos))*u_scale;
        gl_Position=vec4(2.0*p.x/u_size.x,-2.0*p.y/u_size.y,-p.z/1024.0-0.002*u_points,1.0);
        float tone=clamp(.23+(a_density-95.0)/185.0+(.5-p.z/600.0)*.33,.08,1.0);
        vec3 lightBlue=mix(vec3(.25,.57,1.),vec3(.016,.15,.60),tone);
        vec3 darkBlue=mix(vec3(.22,.42,.81),vec3(.65,.87,1.),tone);
        vec3 rgb=mix(lightBlue,darkBlue,u_dark);
        float h=step(.5,a_region)*(1.0-step(.5,abs(a_region-u_hover)));
        float s=step(.5,a_region)*(1.0-step(.5,abs(a_region-u_selected)));
        rgb=mix(rgb,mix(vec3(.04,.45,.50),vec3(.08,.88,.75),tone),h*.85);
        rgb=mix(rgb,mix(vec3(.76,.31,.035),vec3(1.,.76,.27),tone),s);
        v_color=vec4(rgb,.68+.32*tone);
        gl_PointSize=clamp(2.3+tone*1.2,2.,4.2);
      }`;
    const fragment=`
      precision mediump float; varying mediump vec4 v_color; uniform mediump float u_points;
      void main(){
        float a=1.0;
        if(u_points>.5){float r=length(gl_PointCoord-vec2(.5));if(r>.5)discard;a=1.0-smoothstep(.25,.5,r);}
        gl_FragColor=vec4(v_color.rgb,v_color.a*a);
      }`;
    function shader(type,src){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
    }
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc={};for(const key of ['u_x','u_y','u_z','u_size','u_scale','u_selected','u_hover','u_dark','u_points'])loc[key]=gl.getUniformLocation(program,key);
    const attr={};for(const key of ['a_pos','a_density','a_region'])attr[key]=gl.getAttribLocation(program,key);
    function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
    const verts=new Float32Array(V*5);
    for(let i=0;i<V;i++)verts.set([pos[3*i],pos[3*i+1],pos[3*i+2],density[i],labels[i]],i*5);
    const vb=buffer(verts), index=new Uint16Array(faces.length*2);
    for(let i=0;i<faces.length;i++){index[i]=faces[i];index[faces.length+i]=faces[i]+N;}
    const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
    const points=[], starts=[0], seed={v:20261224};
    const rand=()=>{seed.v=(Math.imul(seed.v,1664525)+1013904223)>>>0;return seed.v/4294967296;};
    for(let off=0;off<=N;off+=N){
      for(let f=0;f<faces.length;f+=3){
        const a=off+faces[f],b=off+faces[f+1],c=off+faces[f+2],A=3*a,B=3*b,C=3*c;
        const dx=pos[B]-pos[A],dy=pos[B+1]-pos[A+1],dz=pos[B+2]-pos[A+2];
        const ex=pos[C]-pos[A],ey=pos[C+1]-pos[A+1],ez=pos[C+2]-pos[A+2];
        const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex);
        const n=clamp(Math.ceil(area*.95),1,30);
        for(let i=0;i<n;i++){
          let l=rand(),m=rand();if(l+m>1){l=1-l;m=1-m;}
          const k=1-l-m,id=labels[l>=m&&l>=k?b:m>=k?c:a];
          points.push(pos[A]+l*dx+m*ex,pos[A+1]+l*dy+m*ey,pos[A+2]+l*dz+m*ez,density[a]*k+density[b]*l+density[c]*m,id);
        }
      }
      starts.push(points.length/5);
    }
    const pb=buffer(new Float32Array(points));
    function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const [k,size,offset]of [['a_pos',3,0],['a_density',1,12],['a_region',1,16]]){gl.enableVertexAttribArray(attr[k]);gl.vertexAttribPointer(attr[k],size,gl.FLOAT,false,20,offset);}}
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    return {render(){
      const m=matrices();gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clearDepth(1);
      gl.colorMask(true,true,true,true);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);gl.uniform3fv(loc.u_x,m.slice(0,3));gl.uniform3fv(loc.u_y,m.slice(3,6));gl.uniform3fv(loc.u_z,m.slice(6,9));
      gl.uniform2f(loc.u_size,W,H);gl.uniform1f(loc.u_scale,scale);gl.uniform1f(loc.u_selected,selected);gl.uniform1f(loc.u_hover,hover);gl.uniform1f(loc.u_dark,dark()?1:0);
      // Depth-only surface prevents particles from the hidden hemisphere leaking through.
      gl.disable(gl.BLEND);gl.colorMask(false,false,false,false);gl.uniform1f(loc.u_points,0);bind(vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
      for(let h=0;h<2;h++)if(included(h*N))gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,h*faces.length*2);
      gl.colorMask(true,true,true,true);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(loc.u_points,1);bind(pb);
      for(let h=0;h<2;h++)if(included(h*N))gl.drawArrays(gl.POINTS,starts[h],starts[h+1]-starts[h]);
      gl.depthMask(true);
    }};
  }
  function makeCPU(ctx){
    const depth=new Float32Array(W*H),frame=ctx.createImageData(W,H),pixels=new Uint32Array(frame.data.buffer);
    const pal=new Uint32Array(256),hot=pal.slice(),sel=pal.slice();let oldTheme=null;
    function colors(){
      const isDark=dark();if(oldTheme===isDark)return;oldTheme=isDark;
      const a=isDark?[56,108,206]:[65,146,255], b=isDark?[166,223,255]:[4,38,152];
      const fill=(target,A,B)=>{for(let i=0;i<256;i++){const k=i/255,[r,g,bl]=A.map((a,j)=>Math.round(a+k*(B[j]-a)));target[i]=(Math.round(150+105*k)<<24)|(bl<<16)|(g<<8)|r;}};
      fill(pal,a,b);fill(hot,[15,120,138],[38,222,182]);fill(sel,[190,77,9],[255,194,65]);
    }
    return {render(){
      colors();pixels.fill(0);depth.fill(-10000);let seed=12;
      for(let pass=0;pass<2;pass++)for(let off=0;off<=N;off+=N){
        if(!included(off))continue;
        for(let f=0;f<faces.length;f+=3){
          const a=off+faces[f],b=off+faces[f+1],c=off+faces[f+2],X=sx[a],Y=sy[a],Z=sz[a];
          const dx=sx[b]-X,dy=sy[b]-Y,dz=sz[b]-Z,ex=sx[c]-X,ey=sy[c]-Y,ez=sz[c]-Z,cross=dx*ey-dy*ex;
          if(Math.abs(cross)<.05)continue;
          if(pass===0){
            const xmin=Math.max(0,Math.ceil(Math.min(X,sx[b],sx[c]))),xmax=Math.min(W-1,Math.max(X,sx[b],sx[c]));
            const ymin=Math.max(0,Math.ceil(Math.min(Y,sy[b],sy[c]))),ymax=Math.min(H-1,Math.max(Y,sy[b],sy[c]));
            const ux=ey/cross,vx=-dy/cross;
            for(let j=ymin;j<=ymax;j++){
              let l=(xmin-X)*ux-(j-Y)*ex/cross,m=(xmin-X)*vx+(j-Y)*dx/cross;
              for(let i=xmin;i<=xmax;i++,l+=ux,m+=vx){if(l<0||m<0||l+m>1)continue;const k=j*W+i,D=Z+l*dz+m*ez;if(D>depth[k])depth[k]=D;}
            }
          }else{
            const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,cross);
            const samples=clamp(Math.ceil(area*.058),1,110);
            for(let i=0;i<samples;i++){
              seed=(Math.imul(1664525,seed)+1013904223)>>>0;
              let l=(seed&65535)/65536,m=(seed>>>16)/65536;if(l+m>1){l=1-l;m=1-m;}
              const px=Math.round(X+l*dx+m*ex),py=Math.round(Y+l*dy+m*ey);
              if(px<2||py<2||px>=W-2||py>=H-2)continue;
              const k=py*W+px,z=Z+l*dz+m*ez;if(depth[k]>z+4)continue;
              const a0=1-l-m,id=labels[l>=m&&l>=a0?b:m>=a0?c:a];
              const tone=clamp(.23+(density[a]*a0+density[b]*l+density[c]*m-95)/185+(.5-z/600)*.33,.08,1);
              const palette=id&&id===selected?sel:id&&id===hover?hot:pal,dot=palette[Math.round(tone*255)];
              pixels[k]=dot;pixels[k+1]=pixels[k+W]=pixels[k-1]=pixels[k-W]=dot;
              if((seed&7)<3)pixels[k-W-1]=pixels[k-W+1]=pixels[k+W-1]=pixels[k+W+1]=dot;
            }
          }
        }
      }
      ctx.putImageData(frame,0,0);
    }};
  }
  function installBackend(){
    let gl=null;
    try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:true});if(gl){backend=makeGPU(gl);backendName='WebGL';}}
    catch(err){console.warn('WebGL renderer unavailable; using Canvas 2D',err);}
    if(!backend){
      if(gl){const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;}
      const ctx=canvas.getContext('2d');if(!ctx)return false;backend=makeCPU(ctx);
    }
    return true;
  }
  if(!installBackend())return;
  function schedule(){if(active&&visible&&!queued){queued=true;requestAnimationFrame(tick);}}
  function tick(now){
    queued=false;
    if(!active||!visible){lastTime=0;return;}
    const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;lastTime=now;
    if(spin&&!pointer){yaw+=dt*.19;projected=false;dirty=true;}
    if(!pointer&&!motion.matches&&(Math.abs(velocity[0])+Math.abs(velocity[1])>.02)){
      yaw+=velocity[0]*dt;pitch=clamp(pitch+velocity[1]*dt,-1.5,1.5);
      velocity=velocity.map(v=>v*Math.pow(.08,dt));dirty=true;projected=false;
    }
    const interval=backendName==='WebGL'?0:45;
    if(dirty&&now-lastRender>=interval){if(!projected)project();backend.render();lastRender=now;dirty=false;}
    if(dirty||spin||Math.abs(velocity[0])+Math.abs(velocity[1])>.02)schedule();
    else lastTime=0;
  }
  const select=id=>{selected=id||0;dirty=true;schedule();emit('brainregion',{hover,selected});};
  const setHover=id=>{if(id===hover)return;hover=id;dirty=true;schedule();emit('brainregion',{hover,selected});};
  const coords=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,t:performance.now(),moved:false};
    velocity=[0,0];setSpin(false);setHover(0);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(pointer){
      const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;
      if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>4)pointer.moved=true;
      if(pointer.moved){const k=4/Math.max(canvas.clientWidth,1);yaw+=dx*k;pitch=clamp(pitch+dy*k,-1.5,1.5);
        const now=performance.now(),dt=Math.max(.012,(now-pointer.t)/1000);
        velocity=[clamp(dx*k/dt,-3,3),clamp(dy*k/dt,-3,3)];pointer.t=now;cameraChanged();}
      pointer.lastX=e.clientX;pointer.lastY=e.clientY;
    }else if(e.pointerType!=='touch'){setHover(hit(...coords(e)));}
  });
  canvas.addEventListener('pointerup',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    if(!pointer.moved){select(hit(...coords(e)));velocity=[0,0];}
    else if(performance.now()-pointer.t>100)velocity=[0,0];
    pointer=null;if(motion.matches)velocity=[0,0];schedule();
  });
  canvas.addEventListener('pointercancel',()=>{pointer=null;velocity=[0,0];});
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
  canvas.addEventListener('pointerleave',()=>{if(!pointer)setHover(0);});
  canvas.addEventListener('wheel',e=>{if(document.activeElement!==canvas&&!e.ctrlKey)return;e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0015));},{passive:false});
  canvas.addEventListener('keydown',e=>{
    if(e.key==='Home')reset();
    else if(e.key==='ArrowLeft')yaw-=.16;else if(e.key==='ArrowRight')yaw+=.16;
    else if(e.key==='ArrowUp')pitch=clamp(pitch-.16,-1.5,1.5);else if(e.key==='ArrowDown')pitch=clamp(pitch+.16,-1.5,1.5);
    else if(e.key==='+'||e.key==='=')changeZoom(1.12);else if(e.key==='-')changeZoom(1/1.12);
    else if(e.key==='Escape'){select(0);setHover(0);}else if(e.key==='Enter'){select(hover);}else return;
    e.preventDefault();setSpin(false);cameraChanged();
  });
  function changeZoom(f){zoom=clamp(zoom*f,.68,2.2);cameraChanged();}
  function setSpin(value){spin=!!value&&!motion.matches;velocity=[0,0];emit('brainspin',{spin});schedule();return spin;}
  function reset(){[yaw,pitch]=start;zoom=1;velocity=[0,0];hover=0;selected=0;setSpin(false);cameraChanged();emit('brainregion',{hover,selected});}
  function setHemi(value){if(['both','left','right'].includes(value)){hemi=value;hover=0;cameraChanged();emit('brainregion',{hover,selected});}}
  function focusRegion(id){
    id=Number(id);select(id);const c=centers.get(id);if(!c)return;
    setSpin(false);velocity=[0,0];
    if((id<42&&hemi==='right')||(id>=42&&hemi==='left'))hemi='both';
    yaw=Math.atan2(-c[0],c[2]);pitch=clamp(Math.atan2(-c[1],Math.hypot(c[0],c[2])),-1.45,1.45);
    cameraChanged();
  }
  window.brainExplorer={get backend(){return backendName;},get hemisphere(){return hemi;},get spinning(){return spin;},
    select:focusRegion,clear:()=>select(0),setHemi,zoom:changeZoom,reset,setSpin,
    setActive(value){active=!!value;lastTime=0;if(active){dirty=true;schedule();}}};
  document.getElementById('reset').onclick=reset;
  window.addEventListener('themechange',()=>{dirty=true;schedule();});
  motion.addEventListener?.('change',()=>{if(motion.matches)setSpin(false);});
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);lastTime=0;if(visible){dirty=true;schedule();}}).observe(canvas.closest('figure'));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;emit('brainrendererror',{});});
  canvas.addEventListener('webglcontextrestored',()=>{try{backend=makeGPU(canvas.getContext('webgl'));active=true;dirty=true;schedule();}catch(err){console.error(err);emit('brainrendererror',{});}});
  project();backend.render();dirty=false;canvas.closest('figure').hidden=false;emit('brainready',{backend:backendName});
})();
