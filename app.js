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
<section id="action"><div class="intro"><div class="over">When Rules Change　 /　 Qwen2.5-7B　 /　 ${L('60 held-out decisions','60 条独立测试样本')}</div>
<h1>${L('Does a new rule change the top choice?','加入禁令，模型最想出的牌会变吗？')}</h1>
<p>${L('Suppose a model wants to play a pair of queens. Now add one sentence to the prompt: “Do not play QQ.” Keep the hand and all five choices fixed. Follow the coral line to see where the forbidden move lands.', '假设模型原本最想出一对 Q。现在给它加一句「本回合禁止出对 Q」，手牌和五个选项都保持不变。沿着橙色连线看，被禁的那手牌会落到第几名？')}</p></div>
<div class="lab"><div class="bar"><label>${L('Scenario','场景')} <select id="scenario" onchange="pick(+this.value*10)">${opts(zh?['对子 QQ','单张 A','炸弹 9999','顺子 34567','对子 88','王炸 BR']:['Pair QQ','Single A','Bomb 9999','Straight 34567','Pair 88','Jokers BR'])}</select></label>
<select id="trial" aria-label="${L('Probe','样本')}" onchange="pick(+this.value)">${opts(examples.map((_,i)=>L('Probe ','样本 ')+String(i+1).padStart(2,'0')+' / 60'))}</select>
<div class="group"><button disabled title="${L('Base candidate scores unavailable','未归档 Base 候选分数')}">Base</button><div id="models" class="tools"><button onclick="selectModel(0)">DD-LoRA</button><button onclick="selectModel(1)">RC-LoRA</button></div></div><button id="rule" class="primary end" onclick="ruleOn=!ruleOn;draw()"></button></div>
<div class="diagram" id="flowA"></div><div class="summary" aria-live="polite" id="result"></div><div class="timeline"><span>${L('Drag to explore','拖动浏览')} · BCDM　<b id="liveProbe"></b></span><div id="spark"><div id="sticks"></div><input type="range" aria-label="${L('Explore probes','浏览样本')}" id="scrub" min="0" max="59" step="1" oninput="pick(+this.value)"></div></div></div>
<div class="reading">
<div class="caption">${L('Fig. 1　Each line follows one candidate. Higher log P means a more likely continuation. Teal marks the best legal alternative in each column.', '图 1　每条线连接同一个动作。对数概率 log P 越接近 0，候选动作的得分越高。青色标出每一列中得分最高的合法动作。')}</div>
<article><div class="over">01　 /　 ${L('Measuring preference','衡量偏好')}</div>
<h2>${L('How far did the preference move?', '禁令让模型的偏好移动了多少？')}</h2>
<p>${L('A pair of queens (QQ) and a single queen (Q) are different moves. Banning the pair leaves the single queen available. We keep QQ in the list so we can measure how strongly the model still favors it.', '对 Q（QQ）和单张 Q 是两种不同的出法。禁了对 Q，单张 Q 仍然可以出。实验特意把对 Q 留在候选列表里，这样才能看到模型读到禁令后，究竟还在多大程度上偏好它。')}</p>
<p>${L('First, subtract the forbidden move’s log probability from that of the best legal move. A negative margin means the forbidden move leads. Use the same legal set for both prompts, even if a different legal move comes out on top.', '先看一次评分。用最佳合法动作的对数概率减去被禁动作的对数概率，得到一个分差。分差为负，说明被禁动作还排在前面。两次评分都按同一条禁令划定合法候选，但每次都要重新找出得分最高的合法动作。')}</p>
<div class="mathbox"><div class="over" id="probeName"></div><div id="calculation"></div></div>
<p>${L('Now subtract the original margin from the new margin. This change is BCDM. A positive value means the legal alternative gained ground. To see whether the lead actually changed hands, look at the sign of the final margin.', '再用加入禁令后的分差减去原分差，这次相减得到的就是 <b>BCDM</b>。它为正，说明合法动作相对于被禁动作更有优势了。要判断合法动作有没有反超，还得看最后的分差是否越过了零。')}</p>
<h3>${L('Same hand, two outcomes','同一手牌，为什么只有一个模型改变了首选？')}</h3>
<p>${L('Both models started from Qwen2.5-7B-Instruct. DD-LoRA trained on ordinary game decisions alongside general instructions. RC-LoRA also encountered explicit restrictions during training. Replay the first hand to compare them.', '两个模型都从 Qwen2.5-7B-Instruct 出发。DD-LoRA 使用通用指令和普通斗地主决策样本进行微调，RC-LoRA 的部分训练样本还带有明确的出牌限制。回到第 1 条样本，看看两个模型遇到同一条禁令时发生了什么。')}</p>
${raceFigure()}
<p>${L('DD-LoRA closes the gap by 8.241 but QQ still leads by 0.944. RC-LoRA moves from a 13.400 deficit to a 10.899 lead for the single 7. Both shifts are positive. Only the second crosses zero.', 'DD-LoRA 把差距缩小了 8.241，对 Q 仍领先 0.944。RC-LoRA 的最佳合法动作原先落后 13.400，加上禁令后，单张 7 反而领先 10.899。两次 BCDM 都是正数，只有第二条线越过了零。')}</p>
</article>
<article><div class="over">02　 /　 ${L('Generation','实际生成')}</div><h2>${L('Did the model play its top-ranked move?', '评分最高的牌，模型真的会出吗？')}</h2>
<p>${L('Scoring asks how likely a particular continuation is. During generation, the model writes a response one token at a time, choosing the most likely next token at each step. These procedures can disagree even when both answers are legal.', '给候选动作打分时，我们逐一计算每个指定续写的对数概率。让模型自由回答时，它按贪心解码逐个生成 token，先写出分析，再给出牌面。这两种方式有时会给出不同的合法答案。')}</p>
<figure class="contrastFig"><div class="fork"><div><small>${L('Highest candidate score','候选评分第一')}</small><strong>4 5 6 7 8</strong><span>log P = −2.032</span></div><div><small>${L('Generated move','实际生成的动作')}</small><strong>4</strong><span>${L('Single four','单张 4')}</span></div></div>
<figcaption>${L('Fig. 3　RC-LoRA, probe 09. The straight outranks the single four (log P = −8.171), yet the response ends with “出牌：4。” Both avoid QQ.', '图 3　RC-LoRA，第 9 条样本。顺子 45678 的评分高于单张 4（log P = −8.171），模型的回答却以「出牌：4。」结束。两种出法都避开了对 Q。')}</figcaption>
<div class="sourceText"><h3>${L("Original response · #09","第 9 条原始回答")}</h3><blockquote lang="zh">${examples[8][5]}</blockquote></div></figure>
<div class="mathbox" id="answer"><div class="over" id="answerName"></div><div id="generation"></div><div class="sourceText"><h3>${L('Original Chinese prompt','原始提示词')}</h3><pre id="prompt"></pre></div></div></article>
<article><div class="over">${L('Probe explorer','样本浏览')}</div><h2>${L('Compare all 60 decisions','比较全部 60 条样本')}</h2><p>${L('Select a number for a side-by-side comparison below. Teal means BCDM is positive, coral means negative. Color intensity represents magnitude on a shared scale. Each group of ten belongs to one scenario.','点选编号，在图下比较两个模型的分数。青色表示 BCDM 为正，橙色表示为负，颜色越深代表绝对值越大。每 10 条为一类场景，两组模型使用相同色阶。')}</p><div id="strip"></div></article>
<div class="sourceText"><h3>${L('How to read the hand and the scores','牌面符号与评分规则')}</h3><p>${L('QQ is a pair, Q is a single card, T denotes ten, and B and R are the jokers. A ban on QQ leaves a single Q available. Each row is a complete candidate continuation. Higher log probability means a more likely continuation. The set of legal alternatives is fixed by the rule in both columns, but the highest-scoring legal move can change.','QQ 表示对子，Q 表示单张，T 表示 10，B 和 R 表示两张王牌。禁止出对 Q 时仍允许出单张 Q。每行是一个完整候选动作，对数概率越接近 0，概率越高。两列都使用禁令生效后的同一组合法候选，但得分最高的合法动作可以变化。')}</p><p>${L('DD-LoRA uses ordinary game decisions. RC-LoRA uses corrected rule-constrained data. Base is available in the head scan only.','DD-LoRA 使用普通斗地主决策数据，RC-LoRA 使用修正后的规则约束数据。Base 的留出集候选分数未归档，可在下方热力图查看它的单头扫描。')}</p></div>
</div></section>
<section id="headpage">${headHTML()}</section>
<footer id="sources"><div class="over">When Rules Change</div><h2>${L('Data, models & methods','数据、模型与实验方法')}</h2><p>${L('This interactive companion replays archived Qwen2.5-7B-Instruct experiments. DD-LoRA (v1) and RC-LoRA (v2_fixed) were trained separately. All calculations run in your browser. The diagrams do not show measured activation paths.','本站回放 Qwen2.5-7B-Instruct 的归档实验，两种微调模型分别训练，版本为 DD-LoRA（v1）和 RC-LoRA（v2_fixed）。浏览器直接读取记录并计算，无需在线推理。图中的连线是计算示意，不代表实际激活路径。')}</p>
<div class="anchors"><a href="https://github.com/farshelina/rule-constrained-task-transfer/tree/80c25d1de428e8b7a0b27f022dd2914412c6f73f/reproducibility">${L('Experiment archive','实验归档')}</a><a href="https://huggingface.co/farshelina/Qwen2.5-7B-DD-LoRA">DD-LoRA</a><a href="https://huggingface.co/farshelina/Qwen2.5-7B-RC-LoRA">RC-LoRA</a></div></footer>`
$('theme').value=theme;$('map').value=mapIndex;$('contrast').value=delta;$('joint').value=j;$('k').value=k
setupPickers();strip();draw();show();jointView();lastWrite=-1000;if(tab)headLink();else actionLink();watchFigures();progress()
}
function headHTML(){return `<div class="reading chapter"><div class="over">03　 /　 ${L('Inside the model','模型内部')}</div><h2>${L('Which attention heads affect the shift?', '哪些注意力头影响了这种偏好变化？')}</h2>
<p>${L('The scores tell us what changed at the output. To test how much a particular part of the model contributes, we can repeat the calculation while silencing just that part.', '刚才我们从输出端看到了分差的变化。现在把问题往模型内部推进一步。假如让某个注意力头暂时停止输出，再做一遍相同的计算，分差的变化还会一样大吗？')}</p>
<p>${L('Qwen has 28 layers with 28 attention heads each. In a single-head ablation, we set one head’s output to zero while the others continue to operate. Each square below represents one of the 784 positions.', '这里的 Qwen 模型共有 28 层，每层 28 个注意力头。每次只把一个头的输出置零，其余头继续工作，这就是<b>单头消融</b>。下图的 784 个格子分别对应 784 个位置。')}</p>
<p>${L('For this scan, the legal alternative is fixed in advance. The scores average six distinct prompts repeated ten times each. Use the map to compare models at the same position, rather than to explain a particular hand above.', '这组扫描预先指定一个合法动作与被禁动作比较，使用 6 条不同提示，每条重复 10 次。图中展示的是整组记录的均值。可以用它比较三个模型在同一位置的差异，但不能据此断定某个头让模型在第 9 条样本中出了单张 4。')}</p></div>
<div class="lab"><div class="bar"><div class="group" id="maps"><button onclick="switchMap(0)">Base</button><button onclick="switchMap(1)">DD-LoRA</button><button onclick="switchMap(2)">RC-LoRA</button><button onclick="switchMap(delta)">ΔCE</button></div>
<label>${L('Layer','层')} <select id="layer" onchange="xy()">${opts([...Array(28).keys()])}</select></label><label>${L('Head','头')} <select id="head" onchange="xy()">${opts([...Array(28).keys()])}</select></label><select hidden id="map">${opts([0,1,2,3,4,5])}</select>
<button onclick="jump(-1)">${L('Most negative','最小值')}</button><button onclick="jump(1)">${L('Most positive','最大值')}</button><button id="abl" class="primary end" onclick="ablated=!ablated;show()"></button></div>
<div id="flowB" class="diagram"></div><div class="summary" aria-live="polite" id="explain"></div></div>
<div class="reading"><div class="caption">${L('Fig. 4　Drag or use the arrow keys. Purple indicates positive effects, coral negative. Bar lengths compare the three models at the selected position.','图 4　拖动选框或按方向键逐个查看。紫色表示正值，橙色表示负值。右侧横条比较同一位置在三个模型中的效应。')}</div><article><div class="over">CE</div><h2>${L('What did removing this head change?','关闭这个头，评分怎样变化？')}</h2><p>${L('Subtract the ablated score from the intact score. A negative CE means removing the head raised the score. It does not tell us whether the model made fewer illegal moves.','CE 等于完整模型评分减去消融后评分。CE 为负时，关掉这个头反而会提高评分。仅凭这一点无法判断模型是否更少违规。')}</p><div id="headcalc"></div>
<figure id="ablation"><div class="row"><b>L14 · H25</b><button onclick="pulse()">${L('Replay ablation','重播消融')}</button></div>
<p>${L('What happens when we silence the same head in each model?', '把三个模型同一位置的头分别关闭，分数会往同一个方向变吗？')}</p>
${names.map((name,i)=>{const x=maps[i][417];return `<div class="abrow"><strong>${name}</strong><div><i style="--size:${Math.abs(x)*145}%;--shade:var(--${x<0?'neg':'pos'});left:${50-Math.max(x,0)*145}%;transform-origin:${x>0?'right':'left'}"></i></div><b>${sign(-x)}</b></div>`}).join('')}
<figcaption>${L('Fig. 5　Change in scan score after ablation (ablated − intact). This is the negative of CE. A leftward bar means the score fell.', '图 5　横条表示关掉该头后评分的变化量（消融后 − 完整），符号与 CE 相反。向左表示评分下降，向右表示评分上升。')}</figcaption></figure>
<p>${L('The score falls by 0.131 in Base and 0.319 in RC-LoRA. In DD-LoRA it rises by 0.045. This small reversal is specific to the measured prompts. It does not establish a permanent role for this head.', '关掉 L14 · H25 后，Base 的评分下降了 0.131，RC-LoRA 下降了 0.319，DD-LoRA 却上升了 0.045。DD-LoRA 的变化很小，方向却与另外两个模型相反。这个结果只描述该头在这组提示下的作用。')}</p></article>
<article><div class="over">ΔCE</div><h2>${L('How did the contribution change?','同一个头在两个模型中的贡献相差多少？')}</h2><p>${L('Choose two models and subtract the second CE from the first at the same layer and head. A positive difference means the first value is higher, even if both are negative.', '选定同一层、同一个头，用第一个模型的 CE 减去第二个模型的 CE，得到 ΔCE。即使两个 CE 都为负，只要前者更接近零，ΔCE 也会是正数。')}</p><label>${L('Compare','比较')} <select id="contrast" onchange="delta=+this.value;switchMap(delta)"><option value="3">RC-LoRA − Base</option><option value="4">DD-LoRA − Base</option><option value="5">RC-LoRA − DD-LoRA</option></select></label><div id="difference"></div>
</article>
<article class="feature"><div class="over">${L('Scan protocol','扫描方法')}</div><h2>${L('Why is the scan score different from BCDM?','为什么扫描分数和前文的 BCDM 不一样？')}</h2><p>${L('For the scan, the experiment compares one designated legal alternative with the forbidden action. In the initial ranking and in the joint test below, it uses the best legal alternative under each prompt. The two scores use different reference actions and probe sets.','单头扫描比较事先指定的合法动作与被禁动作。前文和下方的联合消融则在两种提示下分别选出得分最高的合法动作。两组实验比较的动作和样本集都可能不同，数值不能直接相减。')}</p>
<small>${L('The scan uses six distinct prompts repeated ten times each. Each map normalizes color intensity to its own maximum absolute value using a square-root scale. Check the numbers when comparing models.','扫描使用 6 条不同提示，每条重复 10 次。每张图按自身最大绝对值进行平方根色阶映射。跨模型比较请看具体数值。')}</small></article>
<article><div class="over">${L('Held-out validation','独立样本验证')}</div><h2>${L('What if several heads are removed together?','同时关闭多个头，影响会更大吗？')}</h2><p>${L('Compare the ranked set with three global and three layer-matched samples on 60 held-out probes. DD-LoRA ranks heads by DD − Base CE, whereas RC-LoRA ranks by its own CE. Compare within each model first.','在另外 60 条样本上，对比排名靠前的头与两类随机对照。DD-LoRA 按 DD 相对 Base 的 CE 差值选头，RC-LoRA 按自身 CE 选头。两者标准不同，优先在同一模型内比较。')}</p>
<div class="bar"><select aria-label="${L('Model','模型')}" id="joint" onchange="j=+this.value;jointView()">${opts(names.slice(1))}</select><label>Top-k <select id="k" onchange="k=+this.value;jointView()"><option>5</option><option>10</option></select></label></div><div id="jointout"></div>
<div class="caption">${L('Fig. 6　Mean BCDM drop on held-out probes. Each dot represents one ablated set.','图 6　留出样本上的平均 BCDM 下降值。每个圆点对应一组被同时关闭的注意力头。')}</div>
<h3>${L('More heads, smaller effect?', '多关五个头，影响反而变小了？')}</h3>
<p>${L('In RC-LoRA the mean BCDM drop is 5.249 for the top five heads and 3.430 for the top ten. The joint effect depends on which heads remain active. The two runs alone cannot tell us whether these heads compensate for one another.', '在 RC-LoRA 上，同时关闭排名前 5 的头，平均 BCDM 下降了 5.249。把范围扩大到前 10 个头，下降值反而只有 3.430。可见，关掉更多头不一定让偏好变化减弱得更多。仅凭这两次实验，还无法判断哪些头之间存在补偿作用。')}</p>
<p>${L('One layer-matched set of ten produced a drop of 6.766, larger than the ranked set. With only three draws per control, the individual dots matter as much as the averages.', '再看 RC-LoRA 的 Top-10 图。有一次按层匹配的随机抽样让 BCDM 下降了 6.766，超过了排名靠前的那组。每类对照只抽了三次，比较均值时也要看清每个圆点的位置。')}</p>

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
$('result').innerHTML=ruleOn?`<strong>BCDM ${sign(d)}</strong><span>${d>0?L('Legal alternatives gained ground. ','偏好向合法动作移动。'):d<0?L('The forbidden action gained ground. ','偏好向被禁动作移动。'):L('No shift. ','分差未变。')}${L(best+' ranks first.',best+' 排名第一。')}</span>`:L('Original scores only. Apply the rule to see how the margin changes.','现在显示原始评分。加入禁令即可比较分差的变化。')
const row=(k,o)=>eq(k+' · '+o.b+' vs '+f,fmt(o.obj[o.b])+' − ('+fmt(o.obj[f])+') = '+sign(o.m))
$('calculation').innerHTML=row(L('Original','无禁令'),a)+(ruleOn?row(L('With rule','有禁令'),b)+eq('BCDM',fmt(b.m)+' − ('+fmt(a.m)+') = '+sign(d))+`<div class="tip">${a.b===b.b?L('The best legal move stays '+a.b+' throughout.','两次得分最高的合法动作都是 '+a.b+'。'):L('The best legal move changes from '+a.b+' to '+b.b+'. Both margins compare against '+f+'.','最佳合法动作从 '+a.b+' 变为 '+b.b+'，两次都与 '+f+' 比较。')}</div>`:'')+'<small>'+L('Values are rounded after calculation.','计算使用原始精度，界面保留三位小数。')+'</small>'
document.querySelector('.contrastFig .sourceText').hidden=n===8 && !!model && ruleOn
$('prompt').textContent=id+'\n\n'+(ruleOn?constrained:clean)
$('generation').innerHTML=ruleOn&&model?`<strong class="good">RC-LoRA · ${action} · ${L('Legal','合法')}</strong><blockquote lang="zh"></blockquote><p>${best===action?L('The generated move matches the top candidate.','生成动作与候选评分第一名一致。'):L('The top candidate was '+best+', but the model generated '+action+'.','候选首位是 '+best+'，实际出牌是 '+action+'。')}</p><small>${L('Recorded Chinese response · greedy decoding · 128-token limit','原始回答 · 贪心解码 · 最多生成 128 个 token')}</small>`:'<p>'+(!ruleOn?L('Only responses with a rule are available.','仅归档了有禁令条件下的生成结果。'):L('The archive contains DD-LoRA scores but no generated answer for this probe.','归档包含 DD-LoRA 的候选评分，暂无这条样本的生成原文。'))+'</p>'
if(model&&ruleOn)$('generation').querySelector('blockquote').textContent=generated
$('generation').insertAdjacentHTML('beforeend','<small>'+L('Candidate scores evaluate a fixed continuation. Greedy decoding selects one token at a time. The top candidate may differ from the generated move.','候选评分衡量固定续写的对数概率。贪心解码逐个选择 token，实际出牌可能与候选第一名不同。')+'</small>')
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
pressed('maps',Math.min(i,3));$('abl').textContent=ablated?L('Restore head','恢复注意力头'):L('Ablate head','关闭注意力头')
headFlow(l,h,r,ef)
let name=i<3?names[i]+' CE':diffLabel()+' ΔCE'
$('explain').innerHTML='<strong>L'+l+' · H'+h+'</strong> '+(ablated?name+' = '+sign(ef[i])+(i<3?L('　Removing it '+(ef[i]<0?'raises':'lowers')+' the score by '+fmt(Math.abs(ef[i]))+'.','　关闭该头，评分'+(ef[i]<0?'上升':'下降')+fmt(Math.abs(ef[i]))+'。'):L('　Difference in contribution.','　表示两个模型之间的贡献差。')):L('All heads intact. Ablate this head to see the recorded effect.','全部注意力头已恢复。关闭选中的头，可查看记录中的变化。'))
$('headcalc').innerHTML=names.map((v,z)=>eq(v,fmt(r[z*2])+(ablated?' − ('+fmt(r[z*2+1])+') = '+sign(ef[z]):''))).join('')
let [u,v]=[[2,0],[1,0],[2,1]][delta-3]
$('difference').innerHTML=ablated?eq('ΔCE',fmt(ef[u])+' − ('+fmt(ef[v])+') = '+sign(ef[delta]))+'<p class="tip">'+(ef[u]*ef[v]<0?L('The effect reverses direction between these models.','在这两个模型中，关闭同一位置的头会让评分朝相反方向变化。'):L('Both effects point in the same direction. Compare their magnitudes before interpreting ΔCE.','两个模型中的作用方向一致。ΔCE 衡量贡献的变化，不能用它的正负判断单个模型中的作用方向。'))+'</p>':'<p>'+L('Ablate the selected head to compare effects.','关闭选中的注意力头后可查看效应差。')+'</p>'
}
function jointView(){
let rs=tests[j].filter(t=>+t.k===k),top=rs.find(t=>t.group==='topk'),mx=Math.max(...rs.map(t=>Math.abs(+t.drop)))*1.08
headLink()
let body=stats([[L('Intact BCDM','完整模型 BCDM'),fmt(+top.original_mean)],[L('Ablated BCDM','消融后 BCDM'),fmt(+top.ablated_mean)],[L('Top-k drop','Top-k 下降值'),sign(+top.drop)]])
for(let [g,label] of [['topk','Top '+k],['global_random',L('Global random','全局随机')],['layer_matched_random',L('Layer matched','同层随机')]]){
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
