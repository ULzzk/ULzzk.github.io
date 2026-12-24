/* Accessible bilingual controls and educational EEG / TriDim demonstrations. */
(() => {
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], root=document.documentElement;
  const cn=()=>root.lang.toLowerCase().startsWith('zh'), tr=(en,zh)=>cn()?zh:en;
  const lab=$('.brain-lab'), brain=window.brainExplorer;
  if(!lab)return;
  lab.hidden=false;
  const atlasNames=[
    ['Banks of superior temporal sulcus','颞上沟岸','temporal'],
    ['Caudal anterior cingulate','尾侧前扣带皮层','cingulate'],
    ['Caudal middle frontal gyrus','额中回尾部','frontal'],
    ['Cuneus','楔叶','visual'],
    ['Entorhinal cortex','内嗅皮层','memory'],
    ['Fusiform gyrus','梭状回','visual'],
    ['Inferior parietal lobule','顶下小叶','parietal'],
    ['Inferior temporal gyrus','颞下回','temporal'],
    ['Isthmus cingulate','扣带回峡部','cingulate'],
    ['Lateral occipital cortex','外侧枕叶皮层','visual'],
    ['Lateral orbitofrontal cortex','外侧眶额皮层','frontal'],
    ['Lingual gyrus','舌回','visual'],
    ['Medial orbitofrontal cortex','内侧眶额皮层','frontal'],
    ['Middle temporal gyrus','颞中回','temporal'],
    ['Parahippocampal gyrus','海马旁回','memory'],
    ['Paracentral lobule','中央旁小叶','sensorimotor'],
    ['Pars opercularis','额下回岛盖部','frontal'],
    ['Pars orbitalis','额下回眶部','frontal'],
    ['Pars triangularis','额下回三角部','frontal'],
    ['Pericalcarine cortex','距状沟周围皮层','visual'],
    ['Postcentral gyrus','中央后回','sensory'],
    ['Posterior cingulate','后扣带皮层','cingulate'],
    ['Precentral gyrus','中央前回','motor'],
    ['Precuneus','楔前叶','parietal'],
    ['Rostral anterior cingulate','头侧前扣带皮层','cingulate'],
    ['Rostral middle frontal gyrus','额中回头部','frontal'],
    ['Superior frontal gyrus','额上回','frontal'],
    ['Superior parietal lobule','顶上小叶','parietal'],
    ['Superior temporal gyrus','颞上回','auditory'],
    ['Supramarginal gyrus','缘上回','parietal'],
    ['Frontal pole','额极','frontal'],
    ['Temporal pole','颞极','temporal'],
    ['Transverse temporal gyrus','颞横回','auditory'],
    ['Insula','岛叶','insula']
  ];
  const functions={
    frontal:['Frontal association cortex is involved in executive control, planning and flexible behavior; specialization varies by region.','额叶联合皮层参与执行控制、规划和灵活行为，不同区域的具体分工有所不同。'],
    visual:['Part of the visual processing system, contributing to representation of visual features or objects.','视觉加工系统的一部分，参与视觉特征或物体表征。'],
    temporal:['Temporal association cortex contributes to auditory, semantic or multimodal information processing.','颞叶联合皮层参与听觉、语义或多模态信息加工。'],
    parietal:['Parietal association cortex supports spatial attention, sensory integration and related cognitive functions.','顶叶联合皮层参与空间注意、感觉整合及相关认知功能。'],
    memory:['Medial temporal cortical regions are closely associated with memory and contextual representation.','内侧颞叶皮层区域与记忆及情境表征密切相关。'],
    cingulate:['Cingulate regions participate in distributed networks for attention, memory, motivation and control.','扣带皮层参与注意、记忆、动机和控制等分布式网络。'],
    sensorimotor:['A medial continuation of sensorimotor cortex, including representations of the lower limb.','感觉运动皮层的内侧延伸，包括下肢的感觉运动表征。'],
    motor:['Primary motor cortex is located along the precentral gyrus and contributes to voluntary movement.','中央前回包含初级运动皮层，参与随意运动控制。'],
    sensory:['Primary somatosensory cortex lies along the postcentral gyrus and represents bodily sensation.','中央后回包含初级躯体感觉皮层，参与身体感觉表征。'],
    auditory:['This region participates in auditory processing; the transverse temporal gyrus includes primary auditory cortex.','参与听觉加工，其中颞横回包含初级听觉皮层。'],
    insula:['The insula participates in interoception and integration of bodily and affective information.','岛叶参与内感受及身体与情感信息整合。']
  };
  function region(id){
    if(!id)return null;
    const right=id>=42,index=right?id-42:id-1,row=atlasNames[index];
    if(!row)return null;
    return {name:tr(row[0],row[1]),side:tr(right?'Right hemisphere':'Left hemisphere',right?'右半球':'左半球'),detail:tr(...functions[row[2]])};
  }
  let mode='atlas',selected=0,hover=0,hemi='both';
  const info=$('#region-detail'),regionSelect=$('#region-select'),hoverTag=$('#atlas-hover');
  function fillRegions(){
    const previous=Number(regionSelect.value)||selected;
    regionSelect.replaceChildren();
    const empty=document.createElement('option');empty.value='0';empty.textContent=tr('Select a region…','选择一个脑区…');regionSelect.append(empty);
    for(const side of [0,1]){
      const group=document.createElement('optgroup');group.label=tr(side?'Right hemisphere':'Left hemisphere',side?'右半球':'左半球');
      atlasNames.forEach((row,i)=>{const opt=document.createElement('option');opt.value=String(i+1+side*41);opt.textContent=tr(row[0],row[1]);group.append(opt);});
      regionSelect.append(group);
    }
    regionSelect.value=String(previous);
  }
  function atlasDetail(){
    const id=hover||selected,x=region(id);
    const title=document.createElement('strong'),p=document.createElement('p');
    if(x){title.textContent=x.name+' · '+x.side;p.textContent=x.detail;}
    else{title.textContent=tr('Explore the cortex','探索大脑皮层');p.textContent=tr('Hover or click to inspect an atlas region. Use the dropdown to focus the view.','悬停或点击查看脑区，可通过下拉菜单调整视角。');}
    info.replaceChildren(title,p);
    hoverTag.hidden=!hover;
    if(hover){const h=region(hover);hoverTag.textContent=h?h.name+' · '+h.side:'';}
  }
  function hemiState(){
    hemi=brain?.hemisphere||hemi;
    $$('[data-hemi]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hemi===hemi)));
  }
  window.addEventListener('brainregion',e=>{
    ({selected,hover}=e.detail);regionSelect.value=String(selected);hemiState();atlasDetail();
  });
  regionSelect.addEventListener('change',()=>{selected=Number(regionSelect.value);brain?.select(selected);atlasDetail();});
  $$('[data-hemi]').forEach(b=>b.onclick=()=>{hemi=b.dataset.hemi;brain?.setHemi(hemi);if(selected&&((selected<42&&hemi==='right')||(selected>=42&&hemi==='left'))){brain?.clear();}hemiState();});
  $('#zoom-in').onclick=()=>brain?.zoom(1.15);$('#zoom-out').onclick=()=>brain?.zoom(1/1.15);
  function spinText(spin){
    const b=$('#brain-spin');b.setAttribute('aria-pressed',String(spin));b.textContent=spin?tr('Pause','暂停'):tr('Rotate','自转');
  }
  $('#brain-spin').onclick=()=>spinText(brain?.setSpin(!brain.spinning)||false);
  window.addEventListener('brainspin',e=>spinText(e.detail.spin));
  window.addEventListener('brainrendererror',()=>{info.textContent=tr('Graphics context interrupted. Reload if it does not recover.','图形渲染暂时中断，若未恢复请刷新网页。');});
  if(!brain){$('#atlas-info').textContent=tr('Cortical rendering is unavailable on this device.','此设备暂时无法渲染皮层模型。');}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const updateMotion=()=>{$('#brain-spin').disabled=reduce.matches||!brain;};
  reduce.addEventListener?.('change',updateMotion);updateMotion();
  // A 19-site illustrative scalp map (international 10–20 nomenclature);
  // these are schematic display coordinates, not coregistered electrode positions.
  const electrodes=[
    ['Fp1',-.27,-.82,'frontal'],['Fp2',.27,-.82,'frontal'],
    ['F7',-.75,-.52,'frontal'],['F3',-.37,-.42,'frontal'],['Fz',0,-.43,'frontal'],['F4',.37,-.42,'frontal'],['F8',.75,-.52,'frontal'],
    ['T7',-.86,0,'temporal'],['C3',-.43,0,'central'],['Cz',0,0,'central'],['C4',.43,0,'central'],['T8',.86,0,'temporal'],
    ['P7',-.75,.52,'posterior'],['P3',-.37,.42,'posterior'],['Pz',0,.43,'posterior'],['P4',.37,.42,'posterior'],['P8',.75,.52,'posterior'],
    ['O1',-.27,.82,'occipital'],['O2',.27,.82,'occipital']
  ];
  const bands=[
    {name:'Delta',cn:'δ Delta',range:'0.5–4 Hz',f:2,color:'#277fbb',detail:['Slow activity is often prominent during deep sleep.','慢波活动常在深睡眠中较明显。']},
    {name:'Theta',cn:'θ Theta',range:'4–8 Hz',f:6,color:'#148e9c',detail:['Theta rhythms are studied in memory, navigation and drowsiness.','Theta 节律常用于研究记忆、导航和困倦状态。']},
    {name:'Alpha',cn:'α Alpha',range:'8–13 Hz',f:10,color:'#3869e8',detail:['Posterior alpha activity is often prominent during relaxed eyes-closed wakefulness.','闭眼、清醒放松时，后部 Alpha 活动通常较明显。']},
    {name:'Beta',cn:'β Beta',range:'13–30 Hz',f:20,color:'#8255d6',detail:['Beta activity is studied in motor and cognitive processes.','Beta 活动常用于研究运动和认知过程。']},
    {name:'Gamma',cn:'γ Gamma',range:'30–45 Hz*',f:37,color:'#d66a23',detail:['This illustration uses 30–45 Hz; gamma definitions vary and scalp EEG can contain muscle artifacts.','此处示意采用 30–45 Hz；Gamma 定义会因研究而异，头皮信号也可能含肌电伪迹。']}
  ];
  let electrode='Cz',band=2;
  const scalp=$('#scalp'),bandRow=$('#eeg-bands');
  for(const [name,x,y]of electrodes){
    const b=document.createElement('button');b.type='button';b.className='electrode';b.textContent=name;b.dataset.electrode=name;
    b.style.left=(50+x*40.5)+'%';b.style.top=(50+y*40.5)+'%';b.setAttribute('aria-label',name+' electrode');b.setAttribute('aria-pressed',String(name===electrode));
    b.onclick=()=>{electrode=name;drawEEG();};scalp.append(b);
  }
  bands.forEach((item,i)=>{const b=document.createElement('button');b.type='button';b.dataset.band=String(i);b.onclick=()=>{band=i;drawEEG();};bandRow.append(b);});
  const ns='http://www.w3.org/2000/svg';
  function svg(tag,attrs={},text){
    const e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));
    if(text!==undefined)e.textContent=text;return e;
  }
  function drawEEG(){
    const b=bands[band],id=electrodes.findIndex(x=>x[0]===electrode),site=electrodes[id][3];
    $$('.electrode').forEach(x=>{x.setAttribute('aria-pressed',String(x.dataset.electrode===electrode));x.setAttribute('aria-label',tr('Electrode ','电极 ')+x.dataset.electrode);});
    $$('[data-band]').forEach(x=>{const i=Number(x.dataset.band);x.textContent=tr(bands[i].name,bands[i].cn);x.setAttribute('aria-pressed',String(i===band));});
    $('#eeg-name').textContent=electrode+' · '+b.name;$('#eeg-freq').textContent=b.range;
    const sites={frontal:['Frontal scalp','额区头皮'],central:['Central scalp','中央区头皮'],temporal:['Temporal scalp','颞区头皮'],posterior:['Parietal / posterior scalp','顶区 / 后部头皮'],occipital:['Occipital scalp','枕区头皮']};
    $('#eeg-detail-title').textContent=electrode+' · '+tr(...sites[site]);
    $('#eeg-detail').textContent=tr(...b.detail);
    const w=$('#eeg-wave');w.replaceChildren();
    for(let i=0;i<=4;i++)w.append(svg('line',{x1:12+i*64,y1:17,x2:12+i*64,y2:105,stroke:'var(--rule)','stroke-dasharray':'2 4'}));
    for(let i=0;i<3;i++)w.append(svg('line',{x1:12,y1:23+i*36,x2:268,y2:23+i*36,stroke:'var(--rule)'}));
    let d='';const n=320,phase=id*.39,samples=[];
    for(let i=0;i<=n;i++){
      const t=i/n;
      const amp=(site==='occipital'&&band===2?1.14:.80)+.16*Math.sin(2*Math.PI*t*1.4+phase);
      const value=amp*(Math.sin(2*Math.PI*b.f*t+phase)+.19*Math.sin(2*Math.PI*b.f*.73*t+.8)+.11*Math.sin(2*Math.PI*(b.f+2)*t+phase*2));
      if(i<n)samples.push(value);const y=60-22*value;
      d+=(i?'L':'M')+(12+256*t).toFixed(2)+' '+y.toFixed(2)+' ';
    }
    w.append(svg('path',{d,fill:'none',stroke:b.color,'stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round'}));
    for(const [x,t,anchor]of [[12,'0','start'],[140,'.5','middle'],[268,'1 s','end']])w.append(svg('text',{x,y:119,fill:'var(--quiet)','font-size':9,'text-anchor':anchor,'font-family':'monospace'},t));
    w.setAttribute('aria-label',tr('Simulated '+b.name+' waveform at '+electrode,'电极 '+electrode+' 的 '+b.name+' 模拟波形'));
    drawSpectrum(samples,b);
  }
  // Direct DFT of the displayed one-second simulated trace (relative magnitude).
  function drawSpectrum(samples,b){
    const chart=$('#eeg-spectrum');if(!chart)return;chart.replaceChildren();
    const bins=Array.from({length:51},(_,k)=>{
      let re=0,im=0;for(let i=0;i<samples.length;i++){
        const w=.5-.5*Math.cos(2*Math.PI*i/(samples.length-1));
        const a=2*Math.PI*k*i/samples.length;
        re+=samples[i]*w*Math.cos(a);im-=samples[i]*w*Math.sin(a);
      }return Math.hypot(re,im)/samples.length;
    });
    const max=Math.max(...bins,1e-9),left=24,right=464,baseline=68,top=10;
    const x=k=>left+(right-left)*k/50;
    const ranges=[[.5,4],[4,8],[8,13],[13,30],[30,45]],r=ranges[band];
    chart.append(svg('rect',{x:x(r[0]),y:top,width:x(r[1])-x(r[0]),height:baseline-top,rx:3,fill:b.color,opacity:.10}));
    for(let k=0;k<=50;k+=10){
      chart.append(svg('line',{x1:x(k),y1:top,x2:x(k),y2:baseline,stroke:'var(--rule)','stroke-dasharray':'2 3'}));
      chart.append(svg('text',{x:x(k),y:82,fill:'var(--quiet)','font-size':10,'text-anchor':'middle'},k===50?'50 Hz':String(k)));
    }
    for(let k=0;k<=50;k++){
      const v=bins[k]/max,h=v*(baseline-top);
      chart.append(svg('line',{x1:x(k),y1:baseline,x2:x(k),y2:baseline-h,stroke:k>=r[0]&&k<=r[1]?b.color:'var(--grid)','stroke-width':3,'stroke-linecap':'round'}));
    }
    const peak=bins.indexOf(Math.max(...bins));chart.append(svg('text',{x:Math.min(447,Math.max(37,x(peak)+8)),y:12,fill:b.color,'font-size':10,'font-weight':700},peak+' Hz'));
    chart.setAttribute('aria-label',tr('Relative magnitude spectrum, peak '+peak+' Hz','相对幅度谱，峰值 '+peak+' Hz'));
  }
  // TriDim demonstration: deterministic artificial trace samples are mapped continuously
  // from channel/time to segmented patches and then into C × S × L coordinates.
  let progress=0,axis='c';
  const tri=$('#tri-visual'),C=5,S=8,L=5;
  function wave(c,l,s){const t=(l*S+s)/(S*L);return Math.sin(t*(21+c*3)+c*.8)+.5*Math.sin(t*58+c);}
  function position(c,l,s,step){
    if(step===0)return [35+(l*S+s)*9.2,48+c*40+wave(c,l,s)*8];
    if(step===1)return [43+l*74+s*6.8,48+c*40+wave(c,l,s)*8];
    return [82+l*48+c*20,235-s*20-c*15];
  }
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const stages=[
    ['Multichannel EEG','多通道 EEG','Each trace is a channel; time runs left to right.','每条波形表示一个通道，时间从左向右。'],
    ['Windowed patches','时间切片','Split each channel into consecutive patches while keeping within-patch waveform samples.','将各通道划分为连续时间片段，保留片段内波形。'],
    ['Three-axis representation','三轴表示','Keep channels (C), within-patch samples (S) and patch positions (L) as separate axes.','分别保留通道（C）、片段内采样（S）和片段位置（L）三个轴。'],
    ['Cross-axis attention','跨轴注意力','Select an axis to highlight one illustrative interaction slice. Other axes remain explicit.','选择一个轴，观察示意交互切片；其余两个轴仍显式保留。']
  ];
  function drawTri(){
    const t=progress/100*3,step=Math.min(2,Math.floor(t)),frac=step===2?0:t-step,smooth=frac*frac*(3-2*frac),stage=Math.min(3,Math.round(t));
    tri.replaceChildren();
    function put(el){tri.append(el);}
    const blend=(c,l,s)=>lerp(position(c,l,s,step),position(c,l,s,step+1),smooth);
    const app=clamp(t-1,0,1),patchAlpha=clamp(t,0,1)*clamp(2-t,0,1);
    if(t<2){
      const a=1-app;
      for(let c=0;c<C;c++){
        const pts=[];for(let l=0;l<L;l++)for(let s=0;s<S;s++)pts.push(blend(c,l,s).join(','));
        put(svg('polyline',{points:pts.join(' '),fill:'none',stroke:'var(--blue)','stroke-width':1.25,opacity:a*.72}));
        put(svg('text',{x:11,y:52+c*40,fill:'var(--quiet)','font-size':10,opacity:a},'C'+(c+1)));
      }
      for(let l=0;l<L;l++)put(svg('rect',{x:37+l*74,y:24,width:55,height:204,rx:5,fill:'var(--wash)',stroke:'var(--grid)','stroke-dasharray':'4 3',opacity:patchAlpha*.8}));
      if(patchAlpha>.12)for(let l=0;l<L;l++)put(svg('text',{x:63+l*74,y:238,fill:'var(--quiet)','font-size':10,'text-anchor':'middle',opacity:patchAlpha},'P'+(l+1)));
      if(t<.65)put(svg('text',{x:220,y:257,'text-anchor':'middle',fill:'var(--quiet)','font-size':10,opacity:1-t/.65},tr('Time →','时间 →')));
    }
    const tensorAlpha=clamp(t-1,0,1);
    if(tensorAlpha>0){
      const a=position(0,0,0,2),ends=[position(C-1,0,0,2),position(0,0,S-1,2),position(0,L-1,0,2)];
      const lines=[
        [a,ends[0],tr('C · Channels','C · 通道'),ends[0][0]+8,ends[0][1]+15],
        [a,ends[1],tr('S · Within patch','S · 片段内'),ends[1][0]-13,ends[1][1]-10],
        [a,ends[2],tr('L · Across patches','L · 片段间'),ends[2][0]+10,ends[2][1]+23]
      ];
      for(const [p,q,txt,x,y]of lines){put(svg('line',{x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:'var(--grid)','stroke-width':2,opacity:tensorAlpha}));put(svg('text',{x,y,fill:'var(--quiet)','font-size':10,opacity:tensorAlpha},txt));}
    }
    const focus=clamp(t-2,0,1),on=(c,l,s)=>axis==='c'?l===2&&s===3:axis==='s'?c===2&&l===2:c===2&&s===3;
    for(let c=C-1;c>=0;c--)for(let l=0;l<L;l++)for(let s=0;s<S;s++){
      const p=blend(c,l,s),highlight=on(c,l,s);
      const opacity=focus>0?(highlight?.95:.76-focus*.38):(.48+tensorAlpha*.28);
      put(svg('circle',{cx:p[0].toFixed(2),cy:p[1].toFixed(2),r:(1.8+(highlight?focus*1.5:0)).toFixed(2),fill:highlight&&focus>.02?'#efab39':'var(--blue)',opacity:opacity.toFixed(2)}));
    }
    if(focus>.02){
      let points=[];
      if(axis==='c')for(let c=0;c<C;c++)points.push(position(c,2,3,2));
      if(axis==='s')for(let s=0;s<S;s++)points.push(position(2,2,s,2));
      if(axis==='l')for(let l=0;l<L;l++)points.push(position(2,l,3,2));
      put(svg('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#efab39','stroke-width':2.4,'stroke-linecap':'round',opacity:focus}));
    }
    const q=stages[stage];$('#tri-title').textContent=tr(q[0],q[1]);$('#tri-detail').textContent=tr(q[2],q[3]);
    $$('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(Math.min(3,Math.round(Number(b.dataset.step)/100*3))===stage)));
    $$('[data-axis]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.axis===axis)));
    $('#tri-progress').setAttribute('aria-valuetext',tr(q[0],q[1]));
  }
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
  $('#tri-progress').addEventListener('input',e=>{progress=Number(e.target.value);drawTri();});
  $$('[data-step]').forEach(b=>b.onclick=()=>{progress=Number(b.dataset.step);$('#tri-progress').value=progress;drawTri();});
  $$('[data-axis]').forEach(b=>b.onclick=()=>{axis=b.dataset.axis;progress=100;$('#tri-progress').value=100;drawTri();});
  const tabs=$$('[data-mode]');
  function updateCaption(){
    $('#brain-caption').textContent=mode==='atlas'?tr('Drag to rotate · click to inspect','拖动旋转 · 点击查看'):mode==='eeg'?tr('19 schematic scalp electrodes','19 个头皮电极示意'):tr('Drag the slider to explore','拖动滑块探索');
    $('#brain-source').textContent=mode==='atlas'?'fsaverage5 · Desikan–Killiany':mode==='eeg'?tr('10–20 system · simulated','10–20 系统 · 模拟信号'):tr('TriDim · conceptual','TriDim · 示意');
  }
  function setMode(m){
    mode=m;
    for(const b of tabs){const on=b.dataset.mode===m;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;}
    for(const name of ['atlas','eeg','ai'])$('#'+name+'-stage').hidden=name!==m;
    brain?.setActive(m==='atlas');if(m==='eeg')drawEEG();if(m==='ai')drawTri();updateCaption();
  }
  tabs.forEach((b,i)=>{
    b.onclick=()=>setMode(b.dataset.mode);
    b.addEventListener('keydown',e=>{
      const k=e.key;let next;
      if(k==='ArrowRight')next=(i+1)%tabs.length;else if(k==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;else if(k==='Home')next=0;else if(k==='End')next=tabs.length-1;else return;
      e.preventDefault();setMode(tabs[next].dataset.mode);tabs[next].focus();
    });
  });
  function translate(){
    for(const el of lab.querySelectorAll('[data-en][data-zh]'))el.textContent=cn()?el.dataset.zh:el.dataset.en;
    lab.querySelector('.lab-tabs').setAttribute('aria-label',tr('Brain explorer','大脑探索模式'));
    $('#zoom-in').setAttribute('aria-label',tr('Zoom in','放大'));$('#zoom-in').title=tr('Zoom in','放大');
    $('#zoom-out').setAttribute('aria-label',tr('Zoom out','缩小'));$('#zoom-out').title=tr('Zoom out','缩小');
    $('#brain').setAttribute('aria-label',tr('Cortical surface: drag to rotate, click a region, use plus or minus to zoom, Home to reset.','大脑皮层：拖动旋转，点击脑区，按加减号缩放，Home 键复位。'));
    fillRegions();atlasDetail();spinText(brain?.spinning||false);drawEEG();drawTri();updateCaption();
  }
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
  translate();setMode('atlas');
})();
