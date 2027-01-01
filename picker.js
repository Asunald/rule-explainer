// Present the native options in compact, themed grids.
let picker=null
function syncPickers(){
 for(const s of document.querySelectorAll('select.enhanced')){
  const b=s.nextElementSibling
  const title=s.selectedOptions[0]?.text || ''
  if(b.textContent!==title)b.textContent=title
  b.setAttribute('aria-label',b.dataset.label+' '+title)
 }
}
function setupPickers(){
 closePicker()
 for(const s of document.querySelectorAll('select:not([hidden])')){
  const b=document.createElement('button')
  b.className='choice';b.type='button';b.id=s.id+'Choice'
  b.dataset.label=s.getAttribute('aria-label')||s.closest('label')?.firstChild.textContent.trim()||''
  b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false')
  s.className='enhanced';s.hidden=true;s.after(b)
  if(b.parentElement.tagName==='LABEL')b.parentElement.htmlFor=b.id
  s.addEventListener('change',syncPickers)
  b.onclick=()=>picker?.b===b?closePicker():openPicker(s,b)
  b.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openPicker(s,b)}}
 }
 syncPickers()
}
function closePicker(restore=false){
 if(!picker)return
 const {b,panel}=picker
 picker=null;panel.remove();b.setAttribute('aria-expanded','false');b.removeAttribute('aria-controls')
 if(restore)b.focus({preventScroll:true})
}
function positionPicker(){
 if(!picker)return
 const {b,panel}=picker,r=b.getBoundingClientRect(),w=innerWidth,h=innerHeight
 if(r.bottom<0||r.top>h)return closePicker()
 const below=h-r.bottom-14,above=r.top-14,down=below>=panel.scrollHeight+3||below>=above
 panel.style.maxHeight=Math.max(100,down?below:above)+'px'
 panel.style.left=Math.max(8,Math.min(w-panel.offsetWidth-8,r.left))+'px'
 panel.style.top=(down?r.bottom+6:r.top-panel.offsetHeight-6)+'px'
}
function openPicker(s,b){
 closePicker()
 const panel=document.createElement('div'),trial=s.id==='trial',numbered=['head','layer'].includes(s.id)
 panel.id='options';panel.className='options '+(trial?'probes':numbered?'numbers':'simple')
 panel.setAttribute('role','listbox');panel.setAttribute('aria-label',b.dataset.label)
 picker={b,panel}
 b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','true')
 const buttons=[]
 let row=panel
 function move(i){
  const el=buttons[i];if(!el)return
  el.focus({preventScroll:true})
  const pos=el.getBoundingClientRect(),box=panel.getBoundingClientRect()
  if(pos.bottom>box.bottom-6)panel.scrollTop+=pos.bottom-box.bottom+6
  if(pos.top<box.top+6)panel.scrollTop+=pos.top-box.top-6
 }
 Array.from(s.options).forEach((opt,i)=>{
  if(trial&&i%10===0){
   row=document.createElement('div');row.className='scenarioRow'
   const label=document.createElement('span');label.textContent=$('scenario').options[i/10].text
   row.append(label);panel.append(row)
  }
  const el=document.createElement('button');buttons.push(el);el.tabIndex=-1
  el.setAttribute('role','option');el.setAttribute('aria-selected',opt.selected)
  el.textContent=trial?String(i+1).padStart(2,'0'):opt.text
  if(trial)el.setAttribute('aria-label',row.firstChild.textContent+' '+opt.text)
  el.onclick=()=>{s.selectedIndex=i; closePicker(true);s.dispatchEvent(new Event('change',{bubbles:true}))}
  el.onkeydown=e=>{
   let step=trial?(innerWidth<540?5:10):numbered?7:1
   const dst={ArrowDown:i+step,ArrowUp:i-step,ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[e.key]
   if(dst!==undefined){e.preventDefault();move(dst)}
   if(e.key==='Escape'||e.key==='Tab')closePicker(true)
  }
  row.append(el)
 })
 document.body.append(panel);positionPicker();move(s.selectedIndex)
}
document.addEventListener('pointerdown',e=>{
 if(picker&&!picker.panel.contains(e.target)&&!picker.b.contains(e.target))closePicker()
})
addEventListener('resize',positionPicker)
addEventListener('scroll',positionPicker,{passive:true})
