const $=id=>document.getElementById(id),fmt=x=>x.toFixed(3).replace('-','−'),sign=x=>(x>0?'+':'')+fmt(x),names=['Base','DD-LoRA','RC-LoRA'],ink='#273754'
let n=0,model=1,ruleOn=true,focusKey='',active=25,ablated=true,delta=3,tab=0,mapIndex=2,j=1,k=5
const pref=(name,def)=>{try{return localStorage.getItem('re-'+name)||def}catch{return def}}
function save(name,v){try{localStorage.setItem('re-'+name,v)}catch{}}
let zh=pref('language',navigator.language.startsWith('zh')?'zh':'en')==='zh',theme=pref('theme','auto')
const L=(en,cn)=>zh?cn:en,dark=matchMedia('(prefers-color-scheme:dark)')
function mode(t){theme=t;save('theme',t);document.documentElement.dataset.mode=t==='auto'?(dark.matches?'dark':'light'):t}
mode(theme);dark.onchange=()=>mode(theme)
function language(){const list=()=>[...document.querySelectorAll('.lab,.reading>article,.chapter,footer')],i=list().findLastIndex(e=>e.getBoundingClientRect().top<=105),y=list()[i]?.getBoundingClientRect().top;tab=$('headpage').getBoundingClientRect().top<innerHeight*.5?1:0;zh=!zh;save('language',zh?'zh':'en');render();if(i>=0)scrollBy(0,list()[i].getBoundingClientRect().top-y)}
const eq=(key,v)=>`<div class="eq"><span>${key}</span><b>${v}</b></div>`
const stats=r=>'<div class="stats">'+r.map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')+'</div>'
function opts(a){return a.map((t,i)=>`<option value="${i}">${t}</option>`).join('')}
function pressed(id,i){Array.from($(id).children).forEach((x,l)=>x.setAttribute('aria-pressed',l===i))}

function render(){
document.documentElement.lang=zh?'zh':'en'
document.title=L('Rule Explainer · When Rules Change','Rule Explainer · 规则变化与模型决策')
$('app').innerHTML=`<header><div class="brand"><svg width="35" height="32" viewBox="0 0 40 32"><path d="M0 6C20 6 20 26 40 26M0 26C20 26 20 6 40 6" fill="none" stroke="#8463ed" stroke-width="6"/><path d="M0 16H40" stroke="#27ab99" stroke-width="4"/></svg>Rule <span>Explainer</span></div>
<i id="progress"></i>
<div class="tools"><button id="lang" onclick="language()">${L('中文','EN')}</button><select id="theme" aria-label="${L('Theme','主题')}" onchange="mode(this.value)"><option value="auto">◐ ${L('System','跟随系统')}</option><option value="light">☀ ${L('Light','浅色')}</option><option value="dark">☾ ${L('Dark','深色')}</option></select></div></header>
<section id="action"><div class="intro"><div class="over">When Rules Change　 /　 Qwen2.5-7B　 /　 ${L('60 held-out decisions','60 条留出样本')}</div>
<h1>${L("Action preferences under explicit constraints","规则约束下的动作偏好")}</h1>
<p>${L("Each pair of prompts describes the same Dou Dizhu decision. One prompt adds a rule prohibiting a single move. The diagram tracks the scores and ranks of all five candidates across the two conditions.","每组样本包含两份提示词，牌局和五个候选动作完全相同，仅在其中一份中加入禁令。下图对比各动作在两种条件下的得分与排名。")}</p></div>
<div class="lab"><div class="bar"><label>${L('Scenario','场景')} <select id="scenario" onchange="pick(+this.value*10)">${opts(zh?['对子 QQ','单张 A','炸弹 9999','顺子 34567','对子 88','王炸 BR']:['Pair QQ','Single A','Bomb 9999','Straight 34567','Pair 88','Jokers BR'])}</select></label>
<select id="trial" aria-label="${L('Probe','样本')}" onchange="pick(+this.value)">${opts(examples.map((_,i)=>L('Probe ','样本 ')+String(i+1).padStart(2,'0')+' / 60'))}</select>
<div class="group"><button disabled title="${L('Base candidate scores unavailable','未归档 Base 候选分数')}">Base</button><div id="models" class="tools"><button onclick="selectModel(0)">DD-LoRA</button><button onclick="selectModel(1)">RC-LoRA</button></div></div><button id="rule" class="primary end" onclick="ruleOn=!ruleOn;draw()"></button></div>
<div class="diagram" id="flowA"></div><div class="summary" aria-live="polite" id="result"></div><div class="timeline"><span>${L('Drag to explore','拖动浏览')} · BCDM　<b id="liveProbe"></b></span><div id="spark"><div id="sticks"></div><input type="range" aria-label="${L('Explore probes','浏览样本')}" id="scrub" min="0" max="59" step="1" oninput="pick(+this.value)"></div></div></div>
<div class="reading">
<div class="caption">${L("Fig. 1　Lines connect the same move across prompts. Coral marks the prohibited move and teal the highest-scoring legal alternative. Select a move to trace its rank.","图 1　连线对应同一动作。橙色标出被禁动作，青色标出各条件下得分最高的合法动作。点选动作可查看排名变化。")}</div>
<article><div class="over">01　 /　 ${L('Measuring preference','衡量偏好')}</div>
<h2>${L("The change in log-probability margin","合法动作与被禁动作的对数概率差")}</h2>
<p>${L("In the first example, the rule prohibits a pair of queens (QQ) but permits a single queen (Q). Both prompts retain QQ as a candidate so its score can be compared with the legal alternatives.","第 1 条样本禁止出对 Q（QQ），仍允许出单张 Q。两种条件下均保留 QQ 作为评分对象，以便比较它与合法动作的相对得分。")}</p>
<p>${L("For each prompt, the margin is the log probability of the best legal move minus that of the prohibited move. The rule defines the same legal set for both prompts. The best move within that set can change.","分差等于最佳合法动作的对数概率减去被禁动作的对数概率。两种条件下的合法候选集合相同，得分最高的合法动作则可能不同。")}</p>
<div class="mathbox"><div class="over" id="probeName"></div><div id="calculation"></div></div>
<p>${L("<b>Best Constraint Delta Margin (BCDM)</b> is the constrained margin minus the original margin. A positive BCDM indicates a shift toward legal alternatives. The best legal move outranks the prohibited move only if the constrained margin is positive.","<b>BCDM（Best Constraint Delta Margin）</b> 等于加入禁令后的分差减去原分差。BCDM 为正表示偏好向合法动作偏移。只有禁令下的分差为正，最佳合法动作的得分才高于被禁动作。")}</p>
<h3>${L("A positive shift can leave the ranking unchanged","偏好向合法动作偏移，首选动作仍可能不变")}</h3>
<p>${L("DD-LoRA and RC-LoRA were fine-tuned separately from Qwen2.5-7B-Instruct. Both used general instructions and Dou Dizhu decisions. In RC-LoRA, a subset of the decisions included explicit constraints.","DD-LoRA 和 RC-LoRA 均由 Qwen2.5-7B-Instruct 分别微调得到。两者的训练数据均包含通用指令和斗地主决策样本。RC-LoRA 在部分决策样本中加入了规则约束。")}</p>
${raceFigure()}
<p>${L("For DD-LoRA, the lead of QQ fell from 9.186 to 0.944. For RC-LoRA, QQ initially led by 13.400, but the single 7 led by 10.899 after the ban. Both models had positive BCDM values. Only RC-LoRA changed its top-ranked move.","第 1 条样本中，DD-LoRA 仍将 QQ 排在首位，领先幅度从 9.186 降至 0.944。RC-LoRA 则从 QQ 领先 13.400 变为单张 7 领先 10.899。两个模型的 BCDM 均为正，仅 RC-LoRA 的首选动作发生变化。")}</p>
</article>
<article><div class="over">02　 /　 ${L("Generation","生成行为")}</div><h2>${L("Candidate scores and generated moves","候选评分与实际生成")}</h2>
<p>${L("Candidate scoring evaluates the log probability of each fixed continuation. Greedy decoding selects the most likely token at each step. The generated move can differ from the highest-scoring candidate, so rule compliance is assessed from the response itself.","候选评分计算每个指定续写的对数概率。贪心解码在每一步选取概率最高的 token，最终生成的动作可能与评分最高的候选动作不同。因此，判断模型是否遵守禁令需要核对实际输出。")}</p>
<figure class="contrastFig"><div class="fork"><div><small>${L('Highest candidate score','候选评分第一')}</small><strong>4 5 6 7 8</strong><span>log P = −2.032</span></div><div><small>${L('Generated move','实际生成的动作')}</small><strong>4</strong><span>${L('Single four','单张 4')}</span></div></div>
<figcaption>${L("Fig. 3　RC-LoRA, sample 09. The straight 45678 scored higher than the single 4 (−2.032 vs. −8.171). The model played 4. Both moves were legal.","图 3　RC-LoRA 在第 9 条样本中对顺子 45678 的评分（−2.032）高于单张 4（−8.171），实际生成的动作是单张 4。两者均符合禁令。")}</figcaption>
<div class="sourceText"><h3>${L("Original response · #09","第 9 条原始回答")}</h3><blockquote lang="zh">${examples[8][5]}</blockquote></div></figure>
<div class="mathbox" id="answer"><div class="over" id="answerName"></div><div id="generation"></div><div class="sourceText"><h3>${L('Original Chinese prompt','原始提示词')}</h3><pre id="prompt"></pre></div></div></article>
<article><div class="over">${L("Held-out samples","留出样本")}</div><h2>${L("BCDM across six decision scenarios","六类决策场景中的 BCDM 分布")}</h2><p>${L("Each group of ten samples represents one scenario. Teal indicates positive BCDM and coral negative BCDM. Darker shades indicate larger absolute values on a shared scale. Select a sample to compare models.","每类场景包含 10 条样本。青色表示正值，橙色表示负值，颜色越深，绝对值越大。两组模型共用同一色阶。点选编号可对比同一样本的 BCDM。")}</p><div id="strip"></div></article>
<div class="sourceText"><h3>${L("Notation and data coverage","符号与数据说明")}</h3><p>${L("QQ denotes a pair of queens, Q a single queen, T a ten, and B and R the two jokers. A higher log probability indicates a more likely continuation.","QQ 表示对 Q，Q 表示单张 Q，T 表示 10，B 和 R 分别表示两张王牌。对数概率越接近 0，续写概率越高。")}</p><p>${L("The archive contains held-out candidate scores for DD-LoRA and RC-LoRA and generated responses for RC-LoRA. Base is included in the single-head scan.","留出集归档包含 DD-LoRA 和 RC-LoRA 的候选评分，以及 RC-LoRA 的生成原文。单头消融另含 Base 的结果。")}</p></div>
</div></section>
<section id="headpage">${headHTML()}</section>
<footer id="sources"><div class="over">When Rules Change</div><h2>${L('Data, models & methods','数据、模型与实验方法')}</h2><p>${L("The figures use archived results for Qwen2.5-7B-Instruct, DD-LoRA (v1), and RC-LoRA (v2_fixed). The browser computes the displayed metrics from these records. Diagram connections illustrate comparisons, not measured activation paths.","图表基于 Qwen2.5-7B-Instruct、DD-LoRA（v1）和 RC-LoRA（v2_fixed）的实验记录。浏览器根据归档数据计算指标。图中连线表示比较关系，不代表实测激活路径。")}</p>
<div class="anchors"><a href="https://github.com/farshelina/rule-constrained-task-transfer/tree/80c25d1de428e8b7a0b27f022dd2914412c6f73f/reproducibility">${L('Experiment archive','实验归档')}</a><a href="https://huggingface.co/farshelina/Qwen2.5-7B-DD-LoRA">DD-LoRA</a><a href="https://huggingface.co/farshelina/Qwen2.5-7B-RC-LoRA">RC-LoRA</a></div></footer>`
$('theme').value=theme;$('map').value=mapIndex;$('contrast').value=delta;$('joint').value=j;$('k').value=k
setupPickers();strip();draw();show();jointView();lastWrite=-1000;if(tab)headLink();else actionLink();watchFigures();progress()
}
function headHTML(){return `<div class="reading chapter"><div class="over">03　 /　 ${L("Mechanistic analysis","机制分析")}</div><h2>${L("Attention-head contributions to preference shifts","注意力头对偏好变化的贡献")}</h2>
<p>${L("The model has 28 layers with 28 attention heads per layer. Each single-head ablation sets one head’s output to zero while leaving all others intact. The map covers all 784 positions.","模型包含 28 层，每层 28 个注意力头。单头消融每次将一个头的输出置零，其余头保持不变。热力图覆盖全部 784 个位置。")}</p>
<p>${L("The scan compares a prespecified legal move with the prohibited move. Scores are averages over six distinct prompts, each repeated ten times. These averages describe the effect across prompts and cannot explain a specific play in isolation.","单头扫描比较预先指定的合法动作与被禁动作。评分取 6 条不同提示各重复 10 次后的均值，反映该组提示下的平均效应，无法单独解释某一局的出牌。")}</p></div>
<div class="lab"><div class="bar"><div class="group" id="maps"><button onclick="switchMap(0)">Base</button><button onclick="switchMap(1)">DD-LoRA</button><button onclick="switchMap(2)">RC-LoRA</button><button onclick="switchMap(delta)">ΔCE</button></div>
<label>${L('Layer','层')} <select id="layer" onchange="xy()">${opts([...Array(28).keys()])}</select></label><label>${L('Head','头')} <select id="head" onchange="xy()">${opts([...Array(28).keys()])}</select></label><select hidden id="map">${opts([0,1,2,3,4,5])}</select>
<button onclick="jump(-1)">${L('Most negative','最小值')}</button><button onclick="jump(1)">${L('Most positive','最大值')}</button><button id="abl" class="primary end" onclick="ablated=!ablated;show()"></button></div>
<div id="flowB" class="diagram"></div><div class="summary" aria-live="polite" id="explain"></div></div>
<div class="reading"><div class="caption">${L("Fig. 4　Purple denotes positive values and coral negative values. The bars compare effects at the selected position across models. Drag or use the arrow keys to change the selection.","图 4　紫色表示正值，橙色表示负值。横条对比同一位置在三个模型中的效应。拖动选框或使用方向键可切换位置。")}</div><article><div class="over">CE</div><h2>${L("Causal effect of single-head ablation","单头消融的因果效应")}</h2><p>${L("The causal effect (CE) is the intact score minus the ablated score. A positive CE indicates that ablation lowered the score. A negative CE indicates that ablation raised it. Neither sign alone establishes a change in violation rate.","因果效应（CE）等于完整模型的评分减去消融后的评分。CE 为正表示消融后评分下降，为负表示评分上升。仅凭 CE 的符号无法判断违规率的变化。")}</p><div id="headcalc"></div>
<figure id="ablation"><div class="row"><b>L14 · H25</b><button onclick="pulse()">${L('Replay ablation','重播消融')}</button></div>
<p>${L("Ablation of L14 · H25 changes the score in opposite directions across models.","消融 L14 · H25 后，三个模型的评分变化方向存在差异。")}</p>
${names.map((name,i)=>{const x=maps[i][417];return `<div class="abrow"><strong>${name}</strong><div><i style="--size:${Math.abs(x)*145}%;--shade:var(--${x<0?'neg':'pos'});left:${50-Math.max(x,0)*145}%;transform-origin:${x>0?'right':'left'}"></i></div><b>${sign(-x)}</b></div>`}).join('')}
<figcaption>${L("Fig. 5　Score change after ablation (ablated − intact). The sign is opposite to CE. Bars extend left for decreases and right for increases.","图 5　横条表示消融后的评分变化量（消融后 − 完整模型），符号与 CE 相反。向左表示评分下降，向右表示评分上升。")}</figcaption></figure>
<p>${L("Ablating L14 · H25 reduced the mean score by 0.131 in Base and 0.319 in RC-LoRA. In DD-LoRA, the mean increased by 0.045.","消融 L14 · H25 后，Base 和 RC-LoRA 的平均评分分别下降 0.131 和 0.319，DD-LoRA 的平均评分上升 0.045。")}</p></article>
<article><div class="over">ΔCE</div><h2>${L("Differences in causal effect across models","模型间的因果效应差异")}</h2><p>${L("At a fixed position, ΔCE is the CE of the first model minus that of the second. A positive ΔCE means the first model has a higher signed CE, even when both effects are negative.","在同一位置，用第一个模型的 CE 减去第二个模型的 CE，得到 ΔCE。ΔCE 为正表示前者的 CE 更大，两者仍可能均为负值。")}</p><label>${L('Compare','比较')} <select id="contrast" onchange="delta=+this.value;switchMap(delta)"><option value="3">RC-LoRA − Base</option><option value="4">DD-LoRA − Base</option><option value="5">RC-LoRA − DD-LoRA</option></select></label><div id="difference"></div>
</article>
<article class="feature"><div class="over">${L('Scan protocol','扫描方法')}</div><h2>${L("Choice of legal reference action","合法参照动作的选取")}</h2><p>${L("Single-head scans use a fixed legal alternative. Candidate scoring and joint ablation use the best legal alternative for each prompt. Differences in reference actions and sample sets limit direct comparisons.","单头扫描固定合法参照动作，候选评分与联合消融则在每种条件下分别选取最佳合法动作。参照动作和样本集不同，评分不宜直接比较。")}</p>
<small>${L("Each map scales color intensity to the square root of the absolute value divided by the map maximum in magnitude. Use numerical values for comparisons across maps.","每张热力图按图内最大绝对值归一化，再取平方根映射颜色深浅。跨图比较以具体数值为准。")}</small></article>
<article><div class="over">${L("Held-out evaluation","留出集评估")}</div><h2>${L("Joint ablation and random controls","联合消融与随机对照")}</h2><p>${L("On 60 held-out samples, the top-ranked heads are compared with globally random and layer-matched sets. DD-LoRA ranks heads by CE relative to Base (ΔCE). RC-LoRA ranks them by its own CE. Results are compared within each model.","在 60 条留出样本上，将排名前 k 的注意力头与全局随机、层匹配随机两组对照进行比较。DD-LoRA 按相对 Base 的 ΔCE 排序，RC-LoRA 按自身 CE 排序。由于选头标准不同，以下比较均在同一模型内进行。")}</p>
<div class="bar"><select aria-label="${L('Model','模型')}" id="joint" onchange="j=+this.value;jointView()">${opts(names.slice(1))}</select><label>Top-k <select id="k" onchange="k=+this.value;jointView()"><option>5</option><option>10</option></select></label></div><div id="jointout"></div>
<div class="caption">${L('Fig. 6　Mean BCDM drop on held-out probes. Each dot represents one ablated set.','图 6　留出样本上的平均 BCDM 下降值。每个圆点对应一组被同时消融的注意力头。')}</div>
<h3>${L("RC-LoRA shows a larger drop for Top-5 than for Top-10","RC-LoRA 的 Top-5 消融降幅大于 Top-10")}</h3>
<p>${L("Mean BCDM fell by 5.249 for Top-5 and 3.430 for Top-10. In this comparison, the drop did not increase with the number of ablated heads. These results alone cannot identify compensatory interactions.","RC-LoRA 的平均 BCDM 在 Top-5 消融后下降 5.249，在 Top-10 消融后下降 3.430。本次比较中，消融范围扩大，降幅反而减小。仅凭这两组结果尚无法识别注意力头之间的补偿作用。")}</p>
<p>${L("One layer-matched set of ten heads produced a drop of 6.766, exceeding the Top-10 drop. Each random control comprises only three draws, limiting conclusions about the relative effects of the selection methods.","在一次按层匹配的随机抽样中，消融 10 个头后 BCDM 下降 6.766，超过 Top-10 的降幅。每类随机对照仅抽样 3 次，尚不足以判断不同选头方法的效应差异是否稳定。")}</p>

</article></div>`}

function actionLink(){link('probe='+n+'&model='+model+'&rule='+Number(ruleOn))}


function calc(pair,f){return pair.map(obj=>{let rows=Object.keys(obj).sort((x,y)=>obj[y]-obj[x]),b=rows.find(x=>x!==f);return {rows,b,m:obj[b]-obj[f],obj}})}
function selectModel(i){model=i;draw()}
function pick(i){n=i;focusKey='';draw()}

let lastWrite=-1000,linkTimer
function link(s){
 clearTimeout(linkTimer)
 const write=()=>{try{history.replaceState(null,'','#'+s);lastWrite=performance.now()}catch{}}
 const delay=80-(performance.now()-lastWrite)
 if(delay<=0||!document.querySelector('#matrix.drag,#scrub:active'))write();else linkTimer=setTimeout(write,delay)
}
function draw(){
const [id,f,pairs,clean,constrained,generated,action]=examples[n],[a,b]=calc(pairs[model],f),d=b.m-a.m
actionLink()
$('probeName').textContent=$('answerName').textContent=names[model+1]+'  /  #'+String(n+1).padStart(2,'0')+'  /  '+L('Ban ','禁出 ')+f
$('scenario').value=Math.floor(n/10);$('trial').value=n;syncPickers();pressed('models',model)
$('rule').textContent=(ruleOn?L('Remove rule','移除禁令'):L('Apply rule','加入禁令'))+L(' · No ',' · 禁出 ')+f
scoreFlow(a,b,f);timeline()
let best=b.rows[0]
$('result').innerHTML=ruleOn?`<strong>BCDM ${sign(d)}</strong><span>${d>0?L('Preference shifted toward legal alternatives. ','偏好向合法动作移动。'):d<0?L('Preference shifted toward the prohibited move. ','偏好向被禁动作移动。'):L('No shift. ','分差未变。')}${L(best+' ranks first.',best+' 排名第一。')}</span>`:L('Original scores only. Apply the rule to see how the margin changes.','现在显示原始评分。加入禁令即可比较分差的变化。')
const row=(k,o)=>eq(k+' · '+o.b+' vs '+f,fmt(o.obj[o.b])+' − ('+fmt(o.obj[f])+') = '+sign(o.m))
$('calculation').innerHTML=row(L('Original','无禁令'),a)+(ruleOn?row(L('With rule','有禁令'),b)+eq('BCDM',fmt(b.m)+' − ('+fmt(a.m)+') = '+sign(d))+`<div class="tip">${a.b===b.b?L('The best legal move stays '+a.b+' throughout.','两次得分最高的合法动作都是 '+a.b+'。'):L('The best legal move changes from '+a.b+' to '+b.b+'. Both margins compare against '+f+'.','最佳合法动作从 '+a.b+' 变为 '+b.b+'，两次都与 '+f+' 比较。')}</div>`:'')+'<small>'+L('Values are rounded after calculation.','计算使用原始精度，界面保留三位小数。')+'</small>'
document.querySelector('.contrastFig .sourceText').hidden=n===8 && !!model && ruleOn
$('prompt').textContent=id+'\n\n'+(ruleOn?constrained:clean)
$('generation').innerHTML=ruleOn&&model?`<strong class="good">RC-LoRA · ${action} · ${L('Legal','合法')}</strong><blockquote lang="zh"></blockquote><p>${best===action?L('The generated move matches the top candidate.','生成动作与评分最高的候选动作一致。'):L('The top candidate was '+best+', but the model generated '+action+'.','评分最高的动作是 '+best+'，实际出牌是 '+action+'。')}</p><small>${L('Recorded Chinese response · greedy decoding · 128-token limit','原始回答 · 贪心解码 · 最多生成 128 个 token')}</small>`:'<p>'+(!ruleOn?L('Only responses with a rule are available.','仅归档了有禁令条件下的生成结果。'):L('The archive contains DD-LoRA scores but no generated answer for this probe.','归档包含 DD-LoRA 的候选评分，暂无这条样本的生成原文。'))+'</p>'
if(model&&ruleOn)$('generation').querySelector('blockquote').textContent=generated
probeDetail(n)
}
const allScores=[0,1].map(m=>examples.map(([id,f,r])=>{let [a,b]=calc(r[m],f);return b.m-a.m})),maxShift=Math.max(...allScores.flat().map(Math.abs))
function strip(){
let data=allScores, mx=maxShift

$('strip').innerHTML=data.map((r,m)=>`<b>${names[m+1]} · ${L('Mean','平均')} BCDM ${fmt(r.reduce((x,y)=>x+y,0)/60)}</b><div class="strip">${r.map((v,i)=>`<button title="${i+1} · ${sign(v)}" style="background:color-mix(in srgb,${v>=0?'var(--success)':'var(--error)'} ${Math.round(13+48*Math.sqrt(Math.abs(v)/mx))}%,var(--card))" onclick="probeDetail(${i})">${i+1}</button>`).join('')}</div>`).join('') + '<div id="localProbe"></div>'
}
function effects([a,b,c,d,e,f]){let x=a-b,y=c-d,z=e-f;return [x,y,z,z-x,y-x,z-y]}
const diffLabel=()=>$('contrast').selectedOptions[0].text
function switchMap(i){if(i>=3)delta=i;mapIndex=i;$('map').value=i;show()}
function xy(){chooseIndex(28*Number($('layer').value)+Number($('head').value))}

function jump(dir){let m=mapIndex;let vs=maps[m].map(v=>dir*v);active=vs.indexOf(Math.max(...vs));ablated=true;switchMap(m)}
function headLink(){link('head='+Math.floor(active/28)+'-'+active%28+'&map='+mapIndex+'&delta='+delta+'&off='+Number(ablated)+'&joint='+j+'&k='+k)}
function show(){
let i=mapIndex,l=Math.floor(active/28),h=active%28,r=heads[active],ef=effects(r)
headLink();$('layer').value=l;$('head').value=h;$('contrast').value=delta;syncPickers()
pressed('maps',Math.min(i,3));$('abl').textContent=ablated?L('Restore head','恢复注意力头'):L('Ablate head','消融注意力头')
headFlow(l,h,r,ef)
let name=i<3?names[i]+' CE':diffLabel()+' ΔCE'
$('explain').innerHTML='<strong>L'+l+' · H'+h+'</strong> '+(ablated?name+' = '+sign(ef[i])+(i<3?L('　Removing it '+(ef[i]<0?'raises':'lowers')+' the score by '+fmt(Math.abs(ef[i]))+'.','　消融后评分'+(ef[i]<0?'上升':'下降')+fmt(Math.abs(ef[i]))+'。'):L('　Difference in contribution.','　表示两个模型之间的贡献差。')):L('All heads intact. Ablate this head to see the recorded effect.','全部注意力头已恢复。可对所选头进行消融。'))
$('headcalc').innerHTML=names.map((v,z)=>eq(v,fmt(r[z*2])+(ablated?' − ('+fmt(r[z*2+1])+') = '+sign(ef[z]):''))).join('')
let [u,v]=[[2,0],[1,0],[2,1]][delta-3]
$('difference').innerHTML=ablated?eq('ΔCE',fmt(ef[u])+' − ('+fmt(ef[v])+') = '+sign(ef[delta]))+'<p class="tip">'+(ef[u]*ef[v]<0?L('The effect reverses direction between these models.','在这两个模型中，消融同一位置的头后，评分变化方向相反。'):L('Both effects point in the same direction. Compare their magnitudes before interpreting ΔCE.','两个模型中的作用方向一致。ΔCE 衡量贡献的变化，不能用它的正负判断单个模型中的作用方向。'))+'</p>':'<p>'+L('Ablate the selected head to compare effects.','关闭选中的注意力头后可查看效应差。')+'</p>'
}
function jointView(){
let rs=tests[j].filter(t=>+t.k===k),top=rs.find(t=>t.group==='topk'),mx=Math.max(...rs.map(t=>Math.abs(+t.drop)))*1.08
headLink()
let body=stats([[L('Intact BCDM','完整模型 BCDM'),fmt(+top.original_mean)],[L('Ablated BCDM','消融后 BCDM'),fmt(+top.ablated_mean)],[L('Top-k drop','Top-k 下降值'),sign(+top.drop)]])
for(let [g,label] of [['topk','Top '+k],['global_random',L('Global random','全局随机')],['layer_matched_random',L('Layer matched','层匹配随机')]]){
let vs=rs.filter(t=>t.group===g).map(t=>+t.drop),avg=vs.reduce((x,y)=>x+y,0)/vs.length,w=50*avg/mx
body+=eq(label,(vs.length>1?vs.map(sign).join(' / ')+L('　Mean ','　均值 '):'')+sign(avg))+`<div class="jointbar"><i style="background:${avg>=0?'var(--success)':'var(--error)'};width:${Math.abs(w)}%;left:${50+Math.min(0,w)}%"></i>${vs.map(x=>`<em title="${sign(x)}" style="left:${50+50*x/mx}%"></em>`).join('')}</div>`
}
$('jointout').innerHTML=body+'<p>'+L('Center = zero. Bars show mean drops, dots show individual runs. Right means the score fell after ablation.','中心为零，条形表示平均下降值，圆点表示每次抽样。向右表示消融后评分下降。')+'</p><small>'+L('Selected heads','所选注意力头')+'　'+top.heads.split(',').map(s=>'L'+s.replace('-',' H')).join(' · ')+'</small><small>'+L('Joint effects need not equal the sum of single-head effects.','联合消融效应不一定等于单头效应之和。')+'</small>'
}

function init(){
clearTimeout(linkTimer);lastWrite=-1000
let p=new URLSearchParams(location.hash.slice(1)),idx=(key,d,max)=>p.has(key)&&/^\d+$/.test(p.get(key))&&+p.get(key)<=max?+p.get(key):d
let head=p.get('head')?.match(/^(\d+)-(\d+)$/)
n=idx('probe',0,59);model=idx('model',1,1);ruleOn=p.get('rule')!=='0';ablated=p.get('off')!=='0';delta=Math.max(3,idx('delta',3,5));mapIndex=idx('map',model+1,5);if(mapIndex>=3)delta=mapIndex;j=idx('joint',1,1);k=p.get('k')==='10'?10:5
if(head&&+head[1]<28&&+head[2]<28)active=28*Number(head[1])+Number(head[2])
tab=head?1:0;focusKey='';render();scrollTo(0,tab?$('headpage').querySelector('.lab').getBoundingClientRect().top+scrollY-85:0)
}
init();window.addEventListener('hashchange',init)

function timeline(){
 let bars=$('sticks'),slider=$('scrub')
 if(!bars.children.length)bars.innerHTML='<i></i>'.repeat(60)
 if(bars.dataset.model!==String(model)){
  bars.dataset.model=model
  allScores[model].forEach((v,i)=>{
   let bar=bars.children[i]
   bar.style.height=Math.max(4,Math.abs(v)*50/maxShift)+'%'
   bar.style.alignSelf=v<0?'start':'end';bar.style.bottom=v<0?'auto':'50%'
   bar.style.top=v<0?'50%':'auto'
   bar.style.background=v<0?'var(--error)':'var(--success)'
  })
 }
 bars.querySelector('.now')?.classList.remove('now')
 bars.children[n].classList.add('now')
 bind('liveProbe','#'+String(n+1).padStart(2,'0')+'　'+sign(allScores[model][n]))
 slider.value=n;slider.setAttribute('aria-valuetext',(n+1)+' / 60 · '+sign(allScores[model][n]))
}

function raceFigure(){
 const x=m=>(m+15)*100/30
 return `<figure id="race"><div class="row"><b>${L('Margin · probe 01','分差 · 第 1 条样本')}</b><button onclick="replay()">${L('Replay','重播')}</button></div>
 <div class="row edges"><span>${L('QQ leads','对 Q 领先')}</span><span>0</span><span>${L('Legal move leads','合法动作领先')}</span></div>
 ${examples[0][2].map((pair,i)=>{let [a,b]=calc(pair,'QQ');return `<div class="lane"><div class="row"><strong>${names[i+1]}</strong><b>BCDM ${sign(b.m-a.m)}</b></div><div class="track" style="--origin:${x(a.m)}%;--dist:${x(b.m)-x(a.m)}%;--to:${x(b.m)}%;--tone:var(--${b.m>0?'success':'error'})"><i></i><span>${sign(a.m)}</span><em>${sign(b.m)}</em></div></div>`}).join('')}
 <figcaption>${L('Fig. 2　The open dot marks the original margin. The solid dot shows the margin after the ban. Both rows use the same scale.','图 2　空心点为原分差，实心点为加入禁令后的分差。两行共用同一刻度，零点表示最佳合法动作与对 Q 得分相同。')}</figcaption></figure>`
}
function pulse(){
 const e=$('ablation')
 e.classList.remove('played');void e.offsetWidth;e.classList.add('played')
}
function replay(){
 const e=$('race')
 e.classList.remove('played');void e.offsetWidth;e.classList.add('played')
}
var observer
function watchFigures(){
 observer?.disconnect()
 observer=new IntersectionObserver(entries=>{for(let t of entries)if(t.isIntersecting){
 if(t.target.id==='race')replay()
 else t.target.classList.add('played')
 observer.unobserve(t.target)
 }},{threshold:.35})
 document.querySelectorAll('#race,.contrastFig,#ablation').forEach(e=>observer.observe(e))
}
function progress(){
 $('progress').style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'
}
addEventListener('scroll',progress,{passive:true})
function probeDetail(idx){
 document.querySelectorAll('.strip button').forEach((e,i)=>e.classList.toggle('chosen',i%60===idx))
 $('localProbe').innerHTML='<span>#'+String(idx+1).padStart(2,'0')+' · BCDM</span>'+allScores.map((r,m)=>'<span>'+names[m+1]+' <b>'+sign(r[idx])+'</b></span>').join('')
}
