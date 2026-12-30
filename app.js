'use strict';
const $=s=>document.querySelector(s), app=$('#app'),panel=$('#panel'), key='party8-v1',
games=['禁語猜謎','聯想 TEMPO','全員默契','排名猜猜看','ㄅㄆㄇ TEMPO','動詞 TEMPO'],
modes=[['3 個禁語','5 個禁語'],['經典','一字','三字']],
colors=['#ff6768','#ffeb24','#8397fa','#30efd3','#8295ff','#ff6b68'],
rules=[
'1 人提示，3 人猜。90 秒內每答對一題得 1 分，可跳過 3 題。<br>不能說答案中的字、完整禁語或其外語翻譯。可混用語言，禁止諧音、拆字、字數、動作及模仿聲音。犯規立即換題。',
'3 人輪流用中文提示，1 人隨時猜。經典模式每次限一個詞或短語。一字、三字模式必須剛好符合字數。<br>每 3 秒換人，提示不限輪數。按答對、犯規或跳過才換題。不可重複、接句、比動作、諧音、拆字或說答案中的字。90 秒內每題 1 分，可跳過 3 題。',
'先攻隊連答 10 題，再換另一隊。每隊 7 題開放題、3 題選擇題。看題後不能討論，倒數 5 秒，4 人一起喊。意思相同就算一致。<br>4 人一致得 3 分，3 人一致得 2 分，兩兩一致得 1 分，其他 0 分。',
'先攻隊連玩 4 題，再換另一隊。每人當一次主角。主角不限時私下排好 4 個選項，交給 3 位隊友在 60 秒內預測。<br>拖曳或按箭頭調整。鎖定或時間到後，請從第 4 名開始逐一點按揭曉，每個位置猜中得 1 分。',
'每隊 90 秒，每組最多 30 秒。可按「下一組」提前換題，不加扣分，總時間不停。依指定聲母順序說雙字詞，人名、地名、品牌都可以。聲調不限，同音不同字算重複。',
'每隊 90 秒，每組最多 30 秒。可按「下一組」提前換題，不加扣分，總時間不停。用指定動詞開頭造詞，字數不限，語意合理即可。只換人名、形容詞或數量算重複。'],
examples=['示範答案「火鍋」。可以說「冬天大家圍著吃」，不能說「鍋子」，也不能把禁語「湯」改說 soup。','示範答案「周杰倫」。經典可提示「歌手」「奶茶」「魔術」。一字可說「唱」，三字可說「鋼琴家」。','四人回答「拉麵、壽司、拉麵、拉麵」，三人一致得 2 分。','主角排 A B C D，隊友排 A C B D。第 1、4 名正確，共得 2 分。','示範「ㄉㄐ」。蛋捲、東京、豆漿都有效，「捲蛋」順序錯誤。','示範「打」。打球、打電話都有效，「打大球」與打球重複。'];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'), range=n=>Array.from({length:n},(_,i)=>i),shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},
btn=(label,act,c='')=>'<button class="'+c+'" data-do="'+act+'">'+label+'</button>',
row=(s,c='')=>'<div class="row '+c+'">'+s+'</div>',paper=(s,c='')=>'<div class="paper '+c+'">'+s+'</div>',bar=s=>'<div class="bar">'+s+'</div>', big=(s,a)=>btn(s,a,'yellow action'),closeBtn=btn('關閉','close'),fresh=()=>({rounds:[],seen:[],adjust:[0,0],turn:0}),
clock=()=>'<span class="clock" id="clock"></span>',back=btn('‹ 大廳','back','ghost'),names=t=>esc(S.teams[t]),player=(t,p)=>esc(S.people[4*t+p%4]),now=()=>performance.now();
let S={...fresh(),people:range(8).map(i=>'玩家 '+(i+1)),teams:['橘隊','綠隊'],archive:[],sound:true,used:[],bad:[],mode:[0,0]},db=[],r,at=0,audio,undo,storageOK=true,offline=false,editing=-1;
try{Object.assign(S,JSON.parse(localStorage.getItem(key))||{})}catch{storageOK=false}
// 僅更新舊版預設組合，保留自訂隊名和歷史戰績。
if(!S.teamColorsUpdated&&S.teams[0]==='橘隊'&&S.teams[1]==='藍隊')S.teams[1]='綠隊'
S.teamColorsUpdated=true
r=S.live;
function save(){S.live=r;try{localStorage.setItem(key,JSON.stringify(S))}catch{storageOK=false}}
function beep(f=650,d=.1){if(!audio||!S.sound)return;let o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.frequency.value=f;g.gain.setValueAtTime(.085,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.start();o.stop(audio.currentTime+d)}
function modal(h){panel.innerHTML='<section>'+h+'</section>';if(!panel.open)panel.showModal()}
function page(h,c=''){app.className=c;app.innerHTML=h;window.scrollTo(0,0);save();paint()}
function scores(){let p=S.adjust.slice();for(let a of S.rounds)if(!a.quick){let [x,y]=a.points;p[0]+=x===y?1:x>y?3:0;p[1]+=x===y?1:y>x?3:0}return p}
function hall(){
let [x,y]=scores()
page('<section class="home"><header><div class="brand" role="img" aria-label="玩一局"></div>'+btn(names(0)+' <strong>'+x+'</strong><i>VS</i><strong>'+y+'</strong> '+names(1),'teams','score')+row(btn('戰績','stats')+btn('⚙ 設定','settings'))+'</header><div class="grid">'+games.map((g,i)=>'<button class="tile" data-do="game:'+i+'" style="--c:'+colors[i]+'"><span class="art" style="--x:'+[-7,-114,-222][i%3]+'%;--y:'+(i<3?-65:-228)+'%"><img src="pop.png" alt=""></span><b>'+g+'</b></button>').join('')+'</div><footer>'+btn('✎ 分隊','teams','ghost')+btn(S.quick?'自由玩 · 不計積分':'積分賽 · 勝 3 平 1','quick','ghost')+'<small id="status">'+statusText()+'</small>'+btn('🏆 結算','end','yellow big')+'</footer></section>')
}
function statusText(){return !storageOK?'無法儲存進度':offline?'✓ 離線就緒':'本機進度'}
function teams(p=S.people,t=S.teams){modal('<h2>分隊 · 4 對 4</h2><p>上方填隊名，下方依出場順序填暱稱。</p><div class="team">'+[0,1].map(i=>'<div class="col">'+[t[i],...p.slice(i*4,i*4+4)].map((n,j)=>'<input aria-label="'+(i+1)+'隊'+(j?'玩家'+j:'名稱')+'" maxlength="'+(j?8:5)+'" value="'+esc(n)+'" class="'+(!j?i?'team-green':'team-orange':'')+'">').join('')+'</div>').join('')+'</div>'+row(closeBtn+btn('隨機分隊','shuffle','mint')+big('完成','keep')))}
function summary(a){return a.length?'<table><tr><th>單元</th><th>'+names(0)+'</th><th>'+names(1)+'</th></tr>'+a.map(b=>'<tr><td>'+games[b.g]+(b.quick?' · 自由玩':'')+'</td>'+b.points.map((p,i)=>'<td>'+p+(b.tries?.[i]?' <small>('+Math.round(p/b.tries[i]*100)+'%)</small>':'')+'</td>').join('')+'</tr>').join('')+'</table>':'尚未完成單元'}
function stats(end=false){let [x,y]=scores();modal('<h2>'+(end?(x===y?'平手！':'🏆 '+names(+(y>x))+' 勝出'):'本場戰績')+'</h2><h2>'+names(0)+' '+x+'：'+y+' '+names(1)+'</h2>'+summary(S.rounds)+'<small>括號為猜謎答對率，含跳題與超時。積分賽勝 3、平 1、負 0。</small>'+row([0,1].map(i=>'<div>'+names(i)+' '+btn('−','adjust:'+i)+btn('＋','adjust:'+(2+i))+'</div>').join(''))+'<details><summary>歷史比賽（'+S.archive.length+'）</summary>'+S.archive.map(a=>'<details><summary>'+esc(a.label)+'</summary>'+a.rows+'</details>').join('')+'</details>'+row(closeBtn+(end?big('存檔並開新場','new'):'')));if(end)party(panel)}
function settings(){modal('<h2>設定</h2>'+btn('音效　'+(S.sound?'開':'關'),'sound','mint')+btn('清除已玩紀錄（'+S.used.length+'）','clear')+btn('恢復標記的題目（'+S.bad.length+'）','unflag')+btn('重置本場比賽','reset','red')+closeBtn)}
function confirmBox(title,act){modal('<h2>'+title+'</h2>'+row(btn('取消','close')+btn('確定',act,'red')))}
function party(el=app){for(let i=0;i<30;i++){let b=document.createElement('i');b.className='confetti';b.style.cssText='left:'+Math.random()*98+'%;background:'+colors[i%6]+';animation-delay:'+Math.random()+'s';el.append(b);setTimeout(()=>b.remove(),3500)}}
function prepare(g){undo=null;r={g,phase:'prep',t:S.turn,first:S.turn,points:[0,0],tries:[0,0],index:0,role:[0,1].map(t=>{let last=S.rounds.slice().reverse().find(x=>x.g===g);return last?(last.role[t]+1)%4:0}),open:!S.seen.includes(g)};prep()}
function roles(){let {g,t,role}=r
if(g===3&&['predict','handover','reveal'].includes(r.phase))return '<h2>'+names(t)+' · 主角 '+player(t,role[t])+'</h2><p>'+(r.phase==='reveal'?'全隊一起看揭曉結果。':'由其餘三位隊員共同預測。')+'</p>'
return '<h2>'+names(t)+'　'+(g===0?'提示者':g===1?'猜題者':g===3?'主角':g>=4?'首位':'全員作答')+(g===2?'':' · '+player(t,role[t]))+'</h2><p>'+(g<2?'猜題者背對螢幕，其他人和裁判看題。':g===3?'只有主角可以看，請先關閉電視鏡像。':'全隊一起看螢幕。')+(g!==3?'　裁判 · '+player(1-t,role[1-t]):'')+'</p>'}
function firstTeamPicker(){
  const buttons=[0,1].map(t=>{
    const selected=r.t===t
    return '<button data-do="first:'+t+'" aria-pressed="'+selected+'" class="'+(t?'team-green':'team-orange')+'">'+(selected?'✓ ':'')+names(t)+'</button>'
  })
  return '<div class="first-team" role="group" aria-label="先攻隊伍"><b>誰先玩？</b>'+buttons.join('')+'</div>'
}
function prep(){
let g=r.g, options=modes[g]
page(bar(back+'<h1>'+games[g]+'</h1>'+btn('換人','role','ghost'))+paper(firstTeamPicker()+roles()+(options?row(options.map((m,i)=>btn(m,'mode:'+i,S.mode[g]===i?'selected':'')).join('')):'')+'<details '+(r.open?'open':'')+'><summary class="big">規則與範例</summary><div class="rule">'+rules[g]+(g>=4?'<br>每人滿 5 秒只提醒，可繼續作答，隊友可提示。裁判按「答對」得 1 分，按「答錯／重複」得 0 分，判分後才換人。':'')+'</div><div class="demo">'+examples[g]+'</div></details><small>'+amount(g)+' 題可用 · '+(S.quick?'自由玩':'積分賽')+'</small>')+'<nav class="row">'+big('開始遊戲　▶','start')+'</nav>')
}
function pool(g){let skip=new Set([...S.used,...S.bad]);return db[g].filter(o=>!skip.has(o.id))}
function amount(g){return pool(g).length}
function plan(){
let g=r.g,p=pool(g),n=[2,2,20,8,6,6][g]
if(p.length<n||(g===2&&(p.filter(o=>o.opts.length).length<6||p.filter(o=>!o.opts.length).length<14)))return modal('<h2>可用題目不足</h2>可重洗已玩題目，或在設定恢復標記題。'+row(closeBtn+btn('重洗題庫','wash','yellow')))
r.decks=[[],[]];let seq=shuffle([0,0,0,1,1,1,1,1,2,2]),forms=shuffle([1,1,1,0,0,0,0,0,0,0])
for(let j=0;j<(g<2||g>=4?Math.min(80,Math.floor(p.length/2)):n/2);j++){
if(j&&j%10===0)seq=shuffle(seq)
let list=shuffle(p.filter(o=>g!==2||+!!o.opts.length===forms[j])).sort((a,b)=>Math.abs(a.d-seq[j%10])-Math.abs(b.d-seq[j%10]))
let a=list[0],b=list.find(v=>v!==a&&v.d===a.d&&v.opts.length===a.opts.length)||list[1]
p=p.filter(x=>x!==a&&x!==b);shuffle([a,b]).forEach((o,t)=>r.decks[t].push(o.k))
}
if(!S.seen.includes(g))S.seen.push(g);beep(540);begin()
}
function begin(){
let {g,t}=r;undo=null;Object.assign(r,{left:90000,slot:0,pass:3,pos:0,p:0,phase:'count',delay:3000,paused:false,flags:[],limit:0})
if(g===2||g===3)r.byTeam=true
if(g===3)rankStart();else render()
}
function item(){return db[r.g][r.decks[r.t][r.pos]]}
function mark(){let o=item();if(!S.used.includes(o.id))S.used.push(o.id)}
let judgeAfter=0,undoUntil=null
function enter(){judgeAfter=0;if(r.g>=4)r.groupEnd=60000;r.phase='live';r.limit=r.g===2?5000:r.g===1?3000:r.g>=4?5000:0;r.slot=r.limit;mark();beep(900);render()}
function frame(){
let {g,t,points}=r;return bar(btn('Ⅱ 暫停','pause','ghost')+'<b>'+games[g]+' · '+names(t)+'　'+points[t]+' 分</b>'+clock())+'<progress id="progress" max="1"></progress>'
}
function live(){
let {g,t,role,p}=r,o=item(),a=frame(),head='',foot='',content='<div class="prompt">'+esc(o.q)+'</div>'
if(g<2){
head=g===0?player(t,role[t])+' 提示 · 禁用下列字詞':modes[1][S.mode[1]]+' · '+player(t,role[t]+1+p%3)+' 提示'
if(!g)content+=row(o.opts.slice(0,S.mode[0]?5:3).map(x=>'<span class="tag">'+esc(x)+'</span>').join(''),'wrap')
foot=btn('犯規','miss','red action')+(r.pass?btn('跳過 '+r.pass,'pass','action'):'<button disabled>跳過 0</button>')+btn('答對','hit','mint action')
}else if(g===2){
head='第 '+(1+r.pos)+' / 10 題　'+(r.phase==='judge'?'一起回答！':'想好先別說')
content='<div class="ask">'+esc(o.q)+'</div>'+row(o.opts.map((x,i)=>'<div class="demo">'+('ABCD'[i])+'　'+esc(x)+'</div>').join(''),'wrap')
if(r.phase==='judge')foot=['其他','兩兩一致','三人一致','全員一致'].map((x,i)=>btn(x+'<br>+'+i,'vote:'+i,['','blue','mint','yellow'][i])).join('')
}else{
head='第 '+(r.pos+1)+' 組 · 本組剩 <span id="groupSeconds"></span> 秒 · '+player(t,role[t]+p)+' 作答'
foot=btn('答錯／重複','miss','red action')+btn('下一組','skipGroup','yellow action')+btn('答對 +1','hit','mint action')
}
page(a+paper('<h2>'+head+'</h2>'+content,'stage')+row(foot)+bar((undo?btn('↶ 復原','undo','ghost'):'<small>裁判操作</small>')+(g>=4?btn('裁判參考','refs','ghost'):'')+btn(S.bad.includes(o.id)?'已標記':'標記問題','flag','ghost')))
}

// 每隊保留足夠題目，避免提前換組用掉最後幾組的配額。
function canSkipGroup(){
  return r.decks[r.t].length-r.pos-1>=Math.ceil(r.left/30000)
}
function changeGroup(manual){
  if(manual){
    if(!canSkipGroup())return
    snapshot()
    undoUntil=r.groupEnd
  }else{
    undo=null
  }
  r.pos++
  r.groupEnd=Math.max(0,(manual?r.left:r.groupEnd)-30000)
  r.slot=5000
  judgeAfter=now()+250
  mark();beep(870);render()
}
function snapshot(){undoUntil=null;undo=JSON.stringify(r)}
function answer(hit,pass=false){
let {g,t}=r;if(pass&&!r.pass)return
snapshot()
if(hit)r.points[t]++;if(pass)r.pass--;beep(hit?980:230)
if(g<2){r.tries[t]++;r.p=0;if(++r.pos>=r.decks[t].length)return finish();mark()}
else r.p++
r.slot=r.limit;render()
}
function advance(){
  const count=r.decks[r.t].length
  if(++r.index>=2*count)return finish()
  if(r.byTeam){
    r.pos=r.index%count
    if(r.pos===0)r.t=1-r.first
    else if(r.g===3)r.role[r.t]=(r.role[r.t]+1)%4
  }else{
    // 舊版進行中的交替場次沿用原順序，避免重出已完成的題目。
    if(r.g===3&&r.index%2===0)r.role=r.role.map(n=>(n+1)%4)
    r.t=1-r.t
    r.pos=Math.floor(r.index/2)
  }
  r.phase='next'
  render()
}
function nextTitle(){
  if(!r.byTeam)return '輪到 '+names(r.t)
  const progress='第 '+(r.pos+1)+' / '+r.decks[r.t].length+' 題'
  return (r.pos===0?'換隊！輪到 ':'')+names(r.t)+' · '+progress
}
function finish(){r.phase='done';beep(500,.25);render()}
function commit(){
let {points,g,tries}=r;undo=null
S.rounds.push({g,points,tries:g<2?tries:null,quick:S.quick,role:r.role});S.turn=1-r.first;r.phase='result';render();party()
}
function rankStart(){r.phase='private';r.order=shuffle(range(4));r.truth=null;mark();render()}
function predict(){r.phase='predict';r.order=shuffle(range(4));r.left=60000;render()}
function lockPrediction(){r.phase='reveal';r.shown=0;render()}
function rankPage(){
let {phase,order,truth,shown,t,role}=r,o=item(),privateTurn=phase==='private',show=phase==='reveal',score=show?order.filter((x,i)=>x===truth[i]).length:0
let content=bar(btn('Ⅱ 暫停','pause','ghost')+'<b>'+names(t)+' · '+player(t,role[t])+' 的排名 · 第 '+(r.pos+1)+' / 4 題</b>'+(privateTurn?'主角私下排序':show?'逐名揭曉':clock()))
if(show&&shown===0){
  return page(content+paper('<h1>準備揭曉</h1><p>預測已鎖定。大家都看得到螢幕後，再揭曉第 4 名。</p>','center')+row(big('揭曉第 4 名','rank')))
}
if(!show&&!privateTurn)content+='<progress id="progress" max="1"></progress>'
let lines=order.map((x,i)=>'<div class="sort" data-index="'+i+'">⠿　'+(i+1)+'<span>'+esc(o.opts[x])+'</span>'+btn('↑','up:'+i)+btn('↓','down:'+i)+'</div>').join('')
if(show)lines='<table><tr><th>名次</th><th>主角</th><th>預測</th><th>得分</th></tr>'+range(shown).map(k=>{let i=3-k;return '<tr><td>'+(i+1)+'</td><td>'+esc(o.opts[truth[i]])+'</td><td>'+esc(o.opts[order[i]])+'</td><td>'+(truth[i]===order[i]?'+1':'—')+'</td></tr>'}).join('')+'</table>'
page(content+paper('<h2>'+esc(o.q)+'</h2>'+lines+(show?shown===4?'<h2>本題 +'+score+' 分</h2>':'':'<small>上下拖曳或點箭頭，最符合的放第 1 名。</small>'))+row(btn(S.bad.includes(o.id)?'已標記':'標記問題','flag','ghost')+big(privateTurn?'確認並遮住答案':!show?'鎖定預測':shown<4?'揭曉第 '+(4-shown)+' 名':'確認得分','rank')))
}
let drag
app.addEventListener('pointerdown',e=>{let d=e.target.closest('.sort');if(!d||e.target.closest('button'))return;drag=+d.dataset.index;d.style.opacity='.6';app.setPointerCapture(e.pointerId)})
app.addEventListener('pointerup',e=>{if(drag==null)return;let a=drag;drag=null;let d=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sort');if(!r||!['private','predict'].includes(r.phase))return;if(d)r.order.splice(+d.dataset.index,0,r.order.splice(a,1)[0]);render()})
app.addEventListener('pointercancel',()=>{if(drag!=null){drag=null;render()}})
function render(){
at=now();if(!r)return hall()
let {phase,g,t,points,role}=r
if(r.paused)return page(paper('<h1>已暫停</h1>'+roles()+(r.refs?'<div class="demo">僅供裁判參考<br>'+item().opts.map(esc).join('、')+'</div>':'')+big('繼續遊戲','resume')+row(btn('放棄本單元','abort')+btn('儲存並離開','leave')),'center'))
switch(phase){
case 'prep':return prep()
case 'count':return page('<div class="center"><h1>'+names(t)+' 準備</h1><div class="count" id="count">3</div>'+btn('暫停','pause','ghost')+'</div>')
case 'judge':case 'live':return live()
case 'private':case 'predict':case 'reveal':return rankPage()
case 'handover':return page(paper('<h1>排名已隱藏</h1>請把 iPad 交給 '+names(t)+' 其餘三人。開始後有 60 秒討論。'+big('開始預測','predict'),'center'))
case 'next':return page(paper('<h1>'+nextTitle()+'</h1>'+roles()+row(btn('暫停','pause')+(undo?btn('復原上題','undo'):'')+big('準備好了','next')),'center'))
case 'done':return page(paper('<h1>確認得分</h1>'+row([0,1].map(j=>'<div>'+names(j)+'<h1>'+points[j]+'</h1>'+btn('−','fix:'+j)+btn('＋','fix:'+(2+j))+'</div>').join(''))+row((undo?btn('復原','undo'):'')+big(g!==2&&g!==3&&t===r.first?'交換隊伍':'單元結算','done')),'center'))
case 'result':return page(paper('<div><span class="sticker">'+games[g]+'</span></div><h1>'+(points[0]===points[1]?'平手！':names(+(points[1]>points[0]))+' 勝出！')+'</h1>'+summary(S.rounds.slice(-1))+'<h2>'+(S.quick?'自由玩 · 不計積分':'總積分　'+scores().join(' ： '))+'</h2>'+row(btn('回大廳','back')+big('再玩一輪','again')),'center'))
}}
function paint(){
if(!r||r.paused)return
let el=$('#clock'),g=r.g
if($('#count'))$('#count').textContent=Math.ceil(r.delay/1000)
if(!el)return
if(g>=4){
  $('#groupSeconds').textContent=Math.ceil((r.left-r.groupEnd)/1000)
  const skip=$('[data-do="skipGroup"]')
  skip.disabled=!canSkipGroup()
  const label=skip.disabled?(r.pos+1===r.decks[r.t].length?'最後一組':'保留後續題目'):'下一組'
  if(skip.textContent!==label)skip.textContent=label
}
let v=g===2?r.slot:r.left,limit=g===2?5000:g===3?60000:90000
el.textContent=r.phase==='judge'?'請判分':Math.ceil(v/1000)+' 秒'+(g>=4&&!r.slot?' · 已滿 5 秒':[1,4,5].includes(g)?' · '+Math.ceil(r.slot/1000)+'s':'')
el.style.color=v<=10000?'#ff8972':''
if($('progress'))$('progress').value=r.limit?r.slot/r.limit:v/limit
}
function tick(){
let time=now(),dt=time-at;at=time
if(!r||r.paused)return
let {phase,g}=r
if(phase==='count'){let a=Math.ceil(r.delay/1000);r.delay-=dt;if(r.delay<=0)return enter();if(a!==Math.ceil(r.delay/1000))beep();return paint()}
if(phase!=='live'&&phase!=='predict')return
// 默契每題獨立計時，不套用兩隊限時賽的 90 秒。
let prev=g===2?r.slot:r.left
if(g!==2)r.left=Math.max(0,r.left-dt)
let previousSlot=r.slot,remaining=r.slot-dt
r.slot=Math.max(0,remaining)
if(g>=4&&undo&&undoUntil!=null&&r.left<=undoUntil){
  undo=null
  const button=$('[data-do="undo"]')
  if(button)button.disabled=true
}
if(g!==2&&!r.left){if(g===3)return lockPrediction();if(g<2)r.tries[r.t]++;return finish()}
if(g>=4&&r.left<=r.groupEnd)return changeGroup(false)
// 文字遊戲只在倒數首次歸零時提醒，保留作答者及裁判的復原機會。
if(g>=4&&previousSlot>0&&!r.slot){beep(440,.18);save();return paint()}
if(g<4&&r.limit&&!r.slot){
if(g===2){r.phase='judge';beep(1050,.23);return render()}
// 聯想提示輪替保留計時器的零頭。
r.slot=Math.max(0,r.limit+remaining);r.p++;beep(440);return render()
}
if(Math.ceil(prev/1000)!==Math.ceil((g===2?r.slot:r.left)/1000)){save();if(r.left<=10000||g===2||g===1)beep(510,.05)}
paint()
}
function pause(){if(!r||(r.paused&&!r.refs))return;r.paused=true;r.refs=false;render()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&r&&!['prep','result','done'].includes(r.phase))pause()})
window.addEventListener('pagehide',()=>{if(r&&!['prep','result','done'].includes(r.phase))pause()})
function action(a,i){
switch(a){
case 'teams':return teams()
case 'keep':case 'shuffle':{
let v=Array.from(panel.querySelectorAll('input'),x=>x.value.trim()),t=[v[0]||'橘隊',v[5]||'綠隊'],p=v.filter((_,j)=>j%5).map((x,j)=>x||'玩家 '+(j+1))
if(a==='shuffle')return teams(shuffle(p),t);S.people=p;S.teams=t;panel.close();return hall()}
case 'stats':return stats()
case 'quick':S.quick=!S.quick;return hall()
case 'settings':return settings()
case 'sound':S.sound=!S.sound;save();beep();return settings()
case 'reset':return confirmBox('清除本場比分與進度？','resetOK')
case 'clear':return confirmBox('允許重新抽到玩過的題目？','clearOK')
case 'unflag':return confirmBox('讓所有標記題目重新加入？','unflagOK')
case 'unflagOK':S.bad=[];break
case 'clearOK':S.used=[];break
case 'end':return stats(true)
case 'new':if(S.rounds.length)S.archive.unshift({label:new Date().toLocaleDateString()+' · '+S.teams.join(' vs ')+'　'+scores().join('：'),rows:summary(S.rounds)});S.archive=S.archive.slice(0,40)
case 'resetOK':Object.assign(S,fresh());S.quick=false;break
case 'adjust':S.adjust[i%2]+=i<2?-1:1;save();hall();return stats(panel.querySelector('[data-do="new"]')!=null)
case 'close':return panel.close()
case 'again':return prepare(r.g)
case 'game':return prepare(i)
case 'back':break
case 'first':
  if(r.phase!=='prep'||r.t===i)return
  r.open=$('details').open
  r.first=r.t=i
  return prep()
case 'role':r.open=$('details').open;return modal('<h2>指定本輪出場順序</h2>'+[0,1].map(t=>'<label>'+names(t)+'　<select>'+range(4).map(j=>'<option '+(j===r.role[t]?'selected':'')+'>'+player(t,j)+'</option>').join('')+'</select></label>').join('')+big('完成','setRole'))
case 'setRole':r.role=Array.from(panel.querySelectorAll('select'),s=>s.selectedIndex);panel.close();return prep()
case 'mode':r.open=$('details').open;S.mode[r.g]=i;return prep()
case 'wash':S.used=[];panel.close();return prep()
case 'start':return plan()
case 'pause':return pause()
case 'refs':pause();return modal('<h2>裁判確認</h2>請先將畫面轉向裁判，避免其他人看到參考答案。'+row(btn('取消','hideRefs')+big('查看','showRefs')))
case 'showRefs':panel.close();r.refs=true;return render()
case 'hideRefs':panel.close();return action('resume')
case 'resume':r.refs=false;r.paused=false;return render()
case 'abort':return confirmBox('放棄這個單元的分數？','back')
case 'leave':return landing()
case 'recover':return render()
case 'flag':if(!S.bad.includes(item().id))S.bad.push(item().id);else S.bad=S.bad.filter(x=>x!==item().id);return render()
case 'undo':if(undo){let old=JSON.parse(undo);if((r.phase==='live'||r.phase==='done')&&old.g!==2){old.left=Math.min(r.left,old.left);if(!old.left){old.phase='done';old.tries=r.tries.slice()}if(old.g>=4&&old.pos!==r.pos&&old.left<=old.groupEnd)return}r=old;undo=null;return render()}return
case 'skipGroup':return changeGroup(true)
case 'miss':case 'pass':case 'hit':return answer(a==='hit',a==='pass')
case 'vote':snapshot();r.points[r.t]+=i;beep();return advance()
case 'next':undo=null;if(r.g===3)return rankStart();r.phase='count';r.delay=3000;r.p=0;return render()
case 'fix':r.points[i%2]=Math.max(0,r.points[i%2]+(i<2?-1:1));return render()
case 'done':if(r.g!==2&&r.g!==3&&r.first===r.t){r.t=1-r.t;r.phase='next';r.pos=0;r.left=90000;r.pass=3;undo=null;return render()}return commit()
case 'predict':return predict()
case 'up':case 'down':{let j=i+(a==='up'?-1:1);if(j>=0&&j<4)r.order.splice(j,0,r.order.splice(i,1)[0]);return render()}
case 'rank':if(r.phase==='private'){r.truth=r.order.slice();r.phase='handover';return render()}
if(r.phase==='predict')return lockPrediction()
if(r.shown<4){r.shown++;beep(430+100*r.shown);return render()}
r.points[r.t]+=r.order.filter((x,j)=>x===r.truth[j]).length;return advance()
default:return
}
panel.close();r=null;undo=null;hall()
}
function landing(){page(paper('<h1>玩一局</h1><h2>'+games[r.g]+' · '+names(r.t)+'</h2>'+big('繼續上次遊戲','recover')+btn('放棄本單元，回到大廳','abort'),'center'))}
document.addEventListener('click',e=>{
const b=e.target.closest('button[data-do]');if(!b||!b.isConnected||b.disabled)return
try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}
let [a,i]=b.dataset.do.split(':')
// 先結算點擊當下的時間，逾時重繪後舊按鈕失效。
if(r&&!r.paused&&['live','predict'].includes(r.phase)){
tick()
// 聯想輪替只更新提示者，同一題的判分仍有效。
if(!b.isConnected&&!(r.g===1&&r.phase==='live'&&['hit','miss','pass'].includes(a)))return
}
if(['hit','pass','miss','skipGroup'].includes(a)){
if(now()<judgeAfter)return
judgeAfter=now()+250
}
action(a,+i)
})
function load(banks){
db=banks.flat().map((list,g)=>list.map((raw,k)=>{
let [q,...opts]=(g<4?raw.slice(1):raw).split('|')
if(g===0||g>=4)opts=opts.join(' ').split(/\s+/)
return {q,opts,k,d:0,id:g<2?'w'+q:g+'-'+k,cat:g<4?raw[0]:0}
}))
for(let list of db)for(let cat of new Set(list.map(o=>o.cat))){let a=list.filter(o=>o.cat===cat);a.forEach((o,i)=>o.d=i/a.length<.3?0:i/a.length<.8?1:2)}
// 舊版每隊只有三組，保留既有順序，僅補入未使用、未預排的題目。
if(r?.g>=4&&r.decks&&r.groupEnd==null){
  r.groupEnd=Math.max(0,(2-r.pos)*30000)
  const reserved=new Set(r.decks.flat())
  const extra=shuffle(pool(r.g).filter(o=>!reserved.has(o.k)))
  for(let i=0;i+1<extra.length;i+=2){
    r.decks[0].push(extra[i].k)
    r.decks[1].push(extra[i+1].k)
  }
}
if(r&&r.phase!=='result'&&r.phase!=='prep'){r.paused=true;r.refs=false;landing()}else render()
setInterval(tick,50)
}
const files=['guess','social','words']
Promise.all(files.map(f=>fetch(f+'.json').then(x=>x.json()))).then(load).catch(()=>{app.innerHTML='<h1>題庫尚未載入</h1><p>請確認連線後再試。</p><button onclick="location.reload()">重新載入</button>'})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{offline=true;if($('#status'))$('#status').textContent=statusText()}).catch(()=>{})

