(() => {
  const scene = document.querySelector('.page-sketches');
  if (!scene) return;
  const layer = scene.querySelector('.sketch-flow');
  const viewport = matchMedia('(min-width:1220px) and (min-height:640px)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const leftTop = scene.querySelector('.sketch-neuron');
  const leftBottom = scene.querySelector('.sketch-synapse');
  const rightTop = scene.querySelector('.sketch-dna');
  const rightBottom = scene.querySelector('.sketch-mito');
  const figures = [leftTop, leftBottom, rightTop, rightBottom];
  const sides = [
    {el:layer.querySelector('[data-side=left]'),from:leftTop,to:leftBottom,a:[43,159],b:[15,28],direction:-1},
    {el:layer.querySelector('[data-side=right]'),from:rightTop,to:rightBottom,a:[37.2,152.4],b:[151,35],direction:1}
  ];
  const f = n => Number(n.toFixed(2));
  const point = (svg,xy) => {
    const matrix = svg.getScreenCTM();
    return matrix ? new DOMPoint(xy[0],xy[1]).matrixTransform(matrix) : null;
  };
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  const curve = (points,limit) => {
    const v = (p) => [f(limit(p[0])), f(p[1])].join(' ');
    let d = 'M'+v(points[0]);
    for(let i=0;i<points.length-1;i++){
      const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
      const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6];
      const c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
      d+=' C'+v(c1)+' '+v(c2)+' '+v(p2);
    }
    return d;
  };
  let active = false, frame = 0, resizeFrame = 0, progress = 0, intensity = 0, last = 0, scrollTime = 0;
  const pageProgress = () => clamp(scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1);
  function drawStrands() {
    resizeFrame = 0;
    active = false;
    layer.setAttribute('viewBox', '0 0 '+innerWidth+' '+innerHeight);
    const wrap = document.querySelector('#about .wrap') || document.querySelector('.wrap');
    const edge = wrap.getBoundingClientRect();
    for(const s of sides) {
      s.el.classList.remove('connected');
      if(!viewport.matches || !s.from.getBoundingClientRect().width || !s.to.getBoundingClientRect().width) continue;
      const a = point(s.from,s.a), b = point(s.to,s.b);
      if(!a || !b || b.y-a.y<26) continue;
      const lo = s.direction<0 ? 9 : edge.right+9;
      const hi = s.direction<0 ? edge.left-9 : innerWidth-9;
      if(hi-lo<28) continue;
      const limit = x => clamp(x,lo,hi);
      // Curves remain outside the content column. The left strand extends the
      // neuronal arbor; the right strand is a visual motif, not a pathway diagram.
      const d = b.y-a.y;
      const bend = Math.min(30,Math.max(12,(hi-lo)*.16));
      const start = [limit(a.x),a.y], end = [limit(b.x),b.y];
      // Leave paper-white at the right-hand ends: this is an illustration,
      // not a claim of a biological pathway connecting the motifs.
      if(s.direction>0){start[1]+=4;end[1]-=5;}
      const dir=s.direction, mid=(start[0]+end[0])*.5;
      const knots=[start,
        [limit(start[0]*.63+end[0]*.37+dir*bend*.78),a.y+d*.22],
        [limit(mid-dir*bend*.26),a.y+d*.47],
        [limit(mid+dir*bend*.74),a.y+d*.75],
        end];
      const dpath=curve(knots,limit);
      const thread=s.el.querySelector('.flow-thread');
      thread.setAttribute('d',dpath);
      s.el.querySelector('.flow-wash').setAttribute('d',dpath);
      s.el.querySelector('.flow-trace').setAttribute('d',dpath);
      // A loose, partly independent strand gives the continuous line a
      // hand-inked contour instead of the appearance of wiring.
      const length=thread.getTotalLength();
      const echoPoints=[];
      for(let i=0;i<6;i++){
        const t=i/5,p=thread.getPointAtLength(length*(.19+.64*t));
        const offset=dir*(3+14*Math.sin(Math.PI*t));
        echoPoints.push([limit(p.x+offset),p.y]);
      }
      s.el.querySelector('.flow-echo').setAttribute('d',curve(echoPoints,limit));
      const tip=s.el.querySelector('.flow-tip');
      const accent=thread.getPointAtLength(length*.36);
      tip.setAttribute('cx',f(limit(accent.x+dir*22)));
      tip.setAttribute('cy',f(accent.y+4));
      s.el.classList.add('connected');
      active=true;
    }
    progress = pageProgress();
    if(!active || reduced.matches) clear();
  }
  function clear(){
    if(frame)cancelAnimationFrame(frame);
    frame=0; intensity=0;last=0;
    for(const fig of figures) fig.style.removeProperty('--life-rise');
    for(const s of sides) s.el.querySelector('.flow-trace').style.opacity=0;
  }
  function scheduleResize(){if(!resizeFrame)resizeFrame=requestAnimationFrame(drawStrands);}
  function animate(now){
    frame=0;
    if(!active||reduced.matches||document.hidden) return clear();
    const dt=last?Math.min(50,now-last):16;last=now;
    const target=pageProgress();
    progress += (target-progress)*(1-Math.exp(-dt/165));
    const idle=now-scrollTime;
    const desired=idle<260?1:Math.max(0,1-(idle-260)/750);
    intensity+=(desired-intensity)*(1-Math.exp(-dt/115));
    const strength=Math.min(1,intensity);
    // One synchronized wash passes from the upper to the lower motifs.
    const upper=Math.exp(-Math.pow(progress/.36,2))*strength;
    const lower=Math.exp(-Math.pow((1-progress)/.36,2))*strength;
    leftTop.style.setProperty('--life-rise',upper.toFixed(3));
    rightTop.style.setProperty('--life-rise',upper.toFixed(3));
    leftBottom.style.setProperty('--life-rise',lower.toFixed(3));
    rightBottom.style.setProperty('--life-rise',lower.toFixed(3));
    for(const s of sides){
      const trace=s.el.querySelector('.flow-trace');
      trace.style.strokeDashoffset=(14-114*progress).toFixed(2);
      trace.style.opacity=(strength*.50*Math.sin(Math.PI*progress)).toFixed(3);
    }
    if(idle<1400||Math.abs(target-progress)>.002||intensity>.015) frame=requestAnimationFrame(animate);
    else clear();
  }
  function onScroll(){
    if(!active||reduced.matches||document.hidden)return;
    scrollTime=performance.now();
    if(!frame)frame=requestAnimationFrame(animate);
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',scheduleResize,{passive:true});
  viewport.addEventListener('change',scheduleResize);
  reduced.addEventListener('change',()=>{clear();scheduleResize()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else scheduleResize()});
  drawStrands();
})();
