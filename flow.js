// Persistent chart nodes. Only the score labels, paths and positions change.
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const bind=(id,s)=>{let e=$(id);if(e.textContent!==String(s))e.textContent=s}
function travelNumber(id,value){
 const el=$(id),old=Number(el.dataset.value)
 if(el.dataset.value===String(value))return
 el.dataset.value=value;cancelAnimationFrame(el.tick)
 if(!Number.isFinite(old)||quiet.matches){el.live=value;el.textContent=sign(value);return}
 let from=el.live??old,start=performance.now()
 function frame(t){
  let p=Math.max(0,Math.min(1,(t-start)/335))
  el.live=value+(from-value)*(1-p)**3
  el.textContent=sign(el.live)
  if(p<1)el.tick=requestAnimationFrame(frame)
 }
 el.tick=requestAnimationFrame(frame)
}
function actionCanvas(){
 const el=$('flowA')
 el.innerHTML=`<div class="rankBox"><div class="rankTitle"><span>${L('Original','无禁令')} <small>log P</small></span><span id="afterTitle"></span></div>
 <div id="paths"><svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:5},(_,i)=>`<path data-i="${i}" id="curve${i}"/>`).join('')}</svg>
 ${Array.from({length:5},(_,i)=>[0,1].map(z=>`<button id="tile${z}${i}" data-i="${i}" class="tile ${z?'rightTile':''}"><span></span><strong></strong></button>`).join('')).join('')}</div>
 <div class="trace" id="trace"></div></div>
 <div class="measure"><div class="row"><span class="over">${L('Preference shift','偏好变化')}</span><small>BCDM</small></div>
 <div id="dNum"></div><div id="comp"></div>
 <div class="scale"><div id="spine"></div><i id="startDot"></i><i id="finishDot"></i></div>
 <div class="row limits"><span>${L('Forbidden leads','被禁动作领先')}</span><span>${L('Legal leads','合法动作领先')}</span></div>
 <div class="marginLine"><span id="beforeMove"></span><b id="mBefore"></b></div>
 <div class="marginLine"><span id="afterMove"></span><b id="mAfter"></b></div>
 <div id="readMath"></div></div>`
 let path=$('paths')
 function item(e){return e.target.closest('[data-i]')?.dataset.i}
 path.onpointerover=e=>{if(e.pointerType==='mouse'&&item(e)!=null)highlight(+item(e))}
 path.onpointerleave=()=>highlight()
 path.onclick=e=>{if(item(e)==null)return;let key=path.keys[+item(e)];focusKey=focusKey===key?'':key;highlight()}
 path.onfocusin=e=>highlight(+item(e));path.onfocusout=()=>highlight()
 path.onkeydown=e=>{if(e.key==='Escape'){focusKey='';highlight()}}
}
function highlight(index){
 const el=$('paths'),k=el.keys[index]||focusKey
 for(let e of el.querySelectorAll('[data-i]')){
  let on=el.keys[e.dataset.i]===k
  e.classList.toggle('low',!!k&&!on)
  e.classList.toggle('lit',on)
  if(e.tagName==='BUTTON')e.setAttribute('aria-pressed',el.keys[e.dataset.i]===focusKey)
 }
 let [a,b]=el.pair
 bind('trace',k?k+'　'+L('Rank ','排名 ')+(a.rows.indexOf(k)+1)+L(' to ',' 至 ')+(b.rows.indexOf(k)+1)+'　 ·　 Δ log P  '+sign(b.obj[k]-a.obj[k]):'● '+L('Forbidden','被禁动作')+'　　 ● '+L('Best legal','最佳合法')+'　　 '+L('Select to trace','点选追踪'))
 if(!k)$('trace').innerHTML=`<span class="bad">● ${L('Forbidden','被禁动作')}</span>　<span class="good">● ${L('Best legal','最佳合法')}</span>　${L('Select to trace','点选追踪')}`
}
function scoreFlow(a,b,f){
 if(!$('paths'))actionCanvas()
 let el=$('paths'),q=ruleOn?b:a,keys=Object.keys(a.obj).sort()
 el.keys=keys;el.pair=[a,q]
 bind('afterTitle',ruleOn?L('No ','禁出 ')+f+'  ·  log P':L('Original · log P','无禁令 · log P'))
 const coords=[]
 keys.forEach((k,i)=>{
  const line=$('curve'+i)
  const positions=[a,q].map((o,z)=>{
   let e=$('tile'+z+i),rank=o.rows.indexOf(k)

   e.dataset.kind=k===f?'ban':k===o.b?'legal':'other'
   e.children[0].textContent=k;e.children[1].textContent=fmt(o.obj[k])
   e.setAttribute('aria-label',(z&&ruleOn?L('With rule ','有禁令 '):L('Original ','无禁令 '))+k+' '+fmt(o.obj[k]))
   return 30+rank*60
  })
  line.dataset.kind=k===f?'ban':k===a.b||k===q.b?'legal':'other'
  coords.push(positions)
 })
 // Interpolate from the current positions even when a previous transition is interrupted.
 cancelAnimationFrame(el.raf)
 let prev=el.coords||coords,start=performance.now()
 function paint(t){
  let p=quiet.matches?1:1-(1-Math.max(0,Math.min(1,(t-start)/420)))**3
  el.coords=coords.map((v,i)=>v.map((x,z)=>prev[i][z]+(x-prev[i][z])*p))
  el.coords.forEach(([y,h],i)=>{
   $('tile0'+i).style.transform='translateY('+((y-30)*100/60)+'%)'
   $('tile1'+i).style.transform='translateY('+((h-30)*100/60)+'%)'
   $('curve'+i).setAttribute('d',`M0 ${y} C135 ${y} 165 ${h} 300 ${h}`)})
  if(p<1)el.raf=requestAnimationFrame(paint)
 }
 paint(start);highlight()
 const bound=Math.max(1,Math.abs(a.m),Math.abs(b.m)),x=v=>50+45*v/bound
 let u=x(a.m),v=x(q.m)
 $('startDot').style.left=u+'%';$('finishDot').style.left=v+'%';$('finishDot').style.opacity=Number(ruleOn)
 $('spine').style.left=Math.min(u,v)+'%';$('spine').style.width=Math.abs(u-v)+'%'
 if(ruleOn)travelNumber('dNum',b.m-a.m)
 else{cancelAnimationFrame($('dNum').tick);delete $('dNum').dataset.value;bind('dNum','—')}
 bind('comp',ruleOn?fmt(b.m)+' − ('+fmt(a.m)+')':L('Apply the rule to compare','加入禁令查看差值'))
 bind('beforeMove',L('Original','无禁令')+'　'+a.b+' − '+f);bind('mBefore',sign(a.m))
 bind('afterMove',L('With rule','有禁令')+(ruleOn?'　'+b.b+' − '+f:''));bind('mAfter',ruleOn?sign(b.m):'—')
 bind('readMath',L('Margin = best legal log P − forbidden log P','分差 = 最佳合法动作 log P − 被禁动作 log P'))
}
function chooseIndex(i){active=i;show()}
const maps=Array.from({length:6},(_,i)=>heads.map(t=>{let x=t[0]-t[1],y=t[2]-t[3],z=t[4]-t[5];return [x,y,z,z-x,y-x,z-y][i]}))
function headCanvas(){
 $('flowB').innerHTML=`<div class="matrixBox"><div class="row"><b id="maplabel"></b><small>${L('Rows · layers / Columns · heads','行 · 层　列 · 头')}</small></div><div id="liveHead"></div><div class="axis"><span>0</span><span>7</span><span>14</span><span>21</span><span>27</span></div><div class="matrixWrap">
 <div class="axis vaxis"><span>0</span><span>7</span><span>14</span><span>21</span><span>27</span></div>
 <div id="matrix" tabindex="0" role="group" aria-label="${L('Select head with arrow keys','用方向键选择注意力头')}">${heads.map((_,i)=>`<i class="cell" data-id="${i}"></i>`).join('')}<div id="cursor"></div><div id="hoverHead"></div></div></div>
 <div class="limits row"><span id="minScale"></span><span class="spectrum"></span><span id="maxScale"></span></div></div>
 <div class="inspect"><div class="row"><span id="selectedHead"></span><b id="zero"></b></div>
 <div id="circuit"></div>
 <div class="tableTitle"><span>${L('Model','模型')}</span><span>${L('Intact','完整')}</span><span>${L('Ablated','消融后')}</span><span>CE</span></div>
 ${names.map((v,i)=>`<div class="headRow" id="hr${i}"><strong>${v}</strong><span></span><span></span><b></b><div class="rail"><i></i></div></div>`).join('')}
 <div class="row deltaResult"><span id="diff"></span><b id="diffval"></b></div>
 <small>${L('Mean scan scores · 60 records. Diagram shows where the head is zeroed.','扫描评分为 60 条记录的均值。连线仅示意置零位置。')}</small></div>`
 const grid=$('matrix'),bubble=$('hoverHead')
 let held=false,last=-1
 function at(e){
  let b=grid.getBoundingClientRect(),num=x=>Math.min(27,Math.max(0,Math.floor(x*28)))
  return num((e.clientY-b.top)/b.height)*28+num((e.clientX-b.left)/b.width)
 }
 function hover(e){
  let i=at(e);if(i===last)return;last=i
  if(held&&i!==active)chooseIndex(i)
  bubble.hidden=false;bubble.textContent='L'+Math.floor(i/28)+' H'+i%28+'　'+sign(maps[mapIndex][i])
  bubble.style.left=Math.min(79,Math.max(21,(i%28+.5)*100/28))+'%'
  bubble.style.top=(Math.floor(i/28)+(i<112?4:-3))*100/28+'%'
 }
 bubble.hidden=true
 grid.onpointerdown=e=>{held=true;grid.classList.add("drag");last=-1;grid.setPointerCapture(e.pointerId);hover(e)}
 grid.onpointermove=hover
 grid.onpointerleave=()=>{last=-1;bubble.hidden=true}
 grid.onpointerup=grid.onpointercancel=()=>{held=false;grid.classList.remove("drag");last=-1;bubble.hidden=true}
 grid.onkeydown=e=>{let off={ArrowLeft:-1,ArrowRight:1,ArrowUp:-28,ArrowDown:28}[e.key];if(off){e.preventDefault();chooseIndex(Math.min(783,Math.max(0,active+off)))}}
}
function headFlow(l,h,r,ef){
 if(!$('matrix'))headCanvas()
 const grid=$('matrix'),vs=maps[mapIndex]
 if(grid.dataset.mode!==String(mapIndex)){
  grid.dataset.mode=mapIndex
  const mx=Math.max(...vs.map(Math.abs))
  vs.forEach((v,i)=>{let e=grid.children[i];e.style.background=v<0?'var(--neg)':'var(--pos)';e.style.opacity=.09+.91*Math.sqrt(Math.abs(v)/mx)})
  bind('minScale',sign(-mx));bind('maxScale',sign(mx))
 }
 bind('maplabel',mapIndex<3?names[mapIndex]+' · CE':'ΔCE · '+diffLabel())
 $('cursor').style.transform=`translate(${h*100}%,${l*100}%)`
 bind('liveHead','L'+l+' · H'+h+'　'+sign(vs[active]))
 bind('selectedHead',L('Layer ','第 ')+l+L('  ·  Head ',' 层 · 第 ')+h+L('',' 个头'))
 bind('zero',ablated?L('Output × 0','输出 × 0'):L('Intact × 1','完整 × 1'))
 let ix=[0,1,2,3,4].map(i=>Math.min(23,Math.max(h-2,0))+i)
 if($('circuit').dataset.at!==String(active))$('circuit').innerHTML=`<svg viewBox="0 0 480 84">${ix.map((id,i)=>`<path class="${id===h?'sel':''}" d="M 14 42 C 90 42 73 ${10+16*i} 168 ${10+16*i} H312 C400 ${10+16*i} 390 42 466 42"/>`).join('')}</svg><div>${ix.map(id=>`<button aria-pressed="${id===h}" onclick="chooseIndex(${l*28+id})">H${id}</button>`).join('')}</div>`
 $('circuit').dataset.at=active
 let mx=Math.max(...ef.slice(0,3).map(Math.abs),.001)
 names.forEach((v,i)=>{
  let e=$('hr'+i),[_,u,w,d,rail]=e.children
  e.classList.toggle('active',mapIndex===i)
  u.textContent=fmt(r[i*2]);w.textContent=ablated?fmt(r[i*2+1]):'—';d.textContent=ablated?sign(ef[i]):'—'
  let width=ablated?ef[i]*50/mx:0;rail.firstChild.style.cssText=`left:${Math.min(50,50+width)}%;width:${Math.abs(width)}%;background:var(--${width<0?'neg':'pos'})`
  d.style.color=width<0?'var(--error)':'var(--purple)'
 })
 bind('diff','ΔCE · '+diffLabel());bind('diffval',ablated?sign(ef[delta]):'—')
}
