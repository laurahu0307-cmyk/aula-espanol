const lessons = [
  {id:'A2-002', level:'A2', title:'El señor Noel', zh:'诺埃尔先生的圣诞秘密', topic:'故事叙述', length:'4:02', seconds:242,
   desc:'跟随圣诞老人的故事，练习过去时与日常叙事。',
   words:[['el desván','阁楼，阳性名词'],['el trineo','雪橇，阳性名词'],['la chimenea','烟囱，阴性名词'],['portarse bien','表现好'],['hacer ilusión','让人期待或开心'],['transformarse en','变成']],
   grammar:[['过去未完成时','había、vivía 描述过去的背景和习惯。'],['sin que + 虚拟式','Sin que nadie le reconociera 表示没有人认出他。'],['volver a + 不定式','表示再次做某事，例如 volvía a transformarse。']]},
  {id:'B2-002', level:'B2', title:'Hábitos de consumo y minimalismo', zh:'消费习惯与极简主义', topic:'生活观点', length:'11:12', seconds:672,
   desc:'从冲动购物到有意识消费，精听自然口语与观点表达。',
   words:[['concienciarse de','意识到，注意到'],['el capricho','一时的愿望，阳性名词'],['la inmediatez','即时性，阴性名词'],['darse cuenta de','意识到'],['replantearse','重新考虑'],['el presupuesto','预算，阳性名词']],
   grammar:[['soler + 不定式','solía comprar 表示过去经常购买。'],['a no ser que + 虚拟式','表示除非，例如 a no ser que tengas certeza。'],['过去完成时','no lo había usado 描述过去某时之前的情况。']]}
];
const CFG=window.AULA_CONFIG||{};
const P=CFG.storagePrefix||'aula-';
const KEY={saved:P+'saved',progress:P+'progress',words:P+'words',wrong:P+'dictation-wrong',review:P+'review',log:P+'review-log'};
const app=document.querySelector('#app');
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
let saved=read(KEY.saved,[]), progress=read(KEY.progress,{});
let words=read(KEY.words,[]), wrongs=read(KEY.wrong,[]);
let review=read(KEY.review,{}), reviewLog=read(KEY.log,{totalReviews:0,lastAt:null});
let currentCleanup=()=>{};
let noteWords=[], cues=[], dictState=null, currentLessonId='';
const icon=(name)=>{
 const paths={
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  play:'<path d="m8 4 13 8-13 8z"/>'
 };
 return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
};
const asset=(id,file)=>'assets/'+id+'/'+file;
const mediaUrl=(id)=>(CFG.mediaBase||'')+asset(id,'video.mp4');
async function fetchMedia(id,signal){
 const urls=[mediaUrl(id),CFG.mediaFallbackBase?CFG.mediaFallbackBase+asset(id,'video.mp4'):''].filter((v,i,a)=>v&&a.indexOf(v)===i);
 for(const url of urls){
  try{const r=await fetch(url,{signal});if(r.ok)return await r.blob()}
  catch(e){if(signal.aborted)throw e}
 }
 throw Error('video unavailable');
}
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=t=>{t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const norm=s=>String(s||'').toLowerCase().normalize('NFC').replace(/[¿?¡!.,;:…"']/g,'').replace(/\s+/g,' ').trim();
const wordKey=term=>'w:'+norm(term);

function updateCount(){
 const el=document.querySelector('#saved-count');if(el)el.textContent=saved.length;
 const r=document.querySelector('#review-count');if(r)r.textContent=words.length+wrongs.length;
}
function persistWords(){write(KEY.words,words);updateCount()}
function persistWrongs(){write(KEY.wrong,wrongs);updateCount()}
function wordExists(term){return words.some(w=>w.key===wordKey(term))}
function toggleWord(item){
 const key=item.key||wordKey(item.term);
 const i=words.findIndex(w=>w.key===key);
 if(i>=0)words.splice(i,1);
 else words.push({key,term:item.term,zh:item.zh||'',lessonId:item.lessonId||'',source:item.source||'字幕',context:item.context||'',cueIndex:item.cueIndex??null,start:item.start??null,addedAt:new Date().toISOString()});
 persistWords();
 return i<0;
}
function setMastery(key,status){
 review[key]={status,count:(review[key]?.count||0)+1,lastAt:new Date().toISOString()};
 reviewLog={totalReviews:(reviewLog.totalReviews||0)+1,lastAt:new Date().toISOString()};
 write(KEY.review,review);write(KEY.log,reviewLog);
}
function toggleSaved(id){
 saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];write(KEY.saved,saved);updateCount();
}
function bookmark(id){
 const on=saved.includes(id);
 return '<button class="icon-btn '+(on?'selected':'')+'" data-save="'+id+'" aria-label="'+(on?'取消收藏':'收藏')+'" aria-pressed="'+on+'">'+icon('bookmark')+'</button>';
}
function card(l){
 const pct=progress[l.id]?Math.min(100,Math.round(progress[l.id]/l.seconds*100)):0;
 return '<article class="card"><a class="cover" href="#watch/'+l.id+'"><img src="'+asset(l.id,'poster.jpg')+'" alt="'+l.zh+' 视频画面"><span class="badge">'+l.level+'</span><span class="duration">'+l.length+'</span></a>'+
 '<div class="card-body"><div class="tags"><span class="tag">'+l.topic+'</span><span class="tag">中西双语</span></div>'+
 '<h3><a href="#watch/'+l.id+'">'+l.zh+'</a></h3><p>'+l.title+' · '+l.desc+'</p>'+
 '<div class="card-bottom"><a class="text-link" href="#watch/'+l.id+'">进入精听 →</a>'+bookmark(l.id)+'</div>'+
 (pct?'<div class="subtle">学习进度 '+pct+'%</div>':'')+'</div></article>';
}
function library(onlySaved=false){
 const hero=onlySaved?'':`<div class="hero">
 <div class="hero-copy"><div class="hero-kicker">AULA ESPAÑOL · LISTENING LAB</div>
 <h1>在真实语境中，<br>听懂<em>西班牙语。</em></h1>
 <p>精选西语视频，配合双语字幕、逐句精听、挖空听写与词汇讲解。找到适合自己的学习素材。</p>
 <a class="primary" href="#watch/B2-002">体验精选视频 <span>→</span></a></div>
 <div class="hero-art"><a class="hero-frame" href="#watch/B2-002"><img src="assets/B2-002/poster.jpg" alt="消费习惯与极简主义视频画面">
 <span class="hero-play">▶</span><span class="frame-label">精选 · B2 / 11:12</span></a></div></div>`;
 app.innerHTML=hero+'<div class="section-head"><div><div class="eyebrow">'+(onlySaved?'YOUR COLLECTION':'VIDEO LIBRARY')+'</div><h2>'+(onlySaved?'我的收藏':'西语视频素材库')+'</h2><p>'+(onlySaved?'收藏的素材保存在当前浏览器。':'按等级和主题挑选视频，进入专属学习页。')+'</p></div><span class="count" id="result-count"></span></div>'+
 '<div class="filters"><label class="search">'+icon('search')+'<input id="search" placeholder="搜索标题、主题或编号" aria-label="搜索素材"></label>'+
 '<select id="level" aria-label="等级"><option value="">全部等级</option><option>A2</option><option>B2</option></select>'+
 '<select id="topic" aria-label="主题"><option value="">全部主题</option><option>故事叙述</option><option>生活观点</option></select></div><div class="cards" id="cards"></div>'+
 (!onlySaved?'<div class="guide-strip"><div><strong>第一次使用？</strong><p>从盲听到逐句复听，了解推荐的学习步骤。</p></div><a class="secondary" href="#guide">查看学习指南 →</a></div>':'');
 const update=()=>{
  const q=document.querySelector('#search').value.trim().toLowerCase();
  const lv=document.querySelector('#level').value,topic=document.querySelector('#topic').value;
  const list=lessons.filter(l=>(!onlySaved||saved.includes(l.id))&&(!lv||l.level===lv)&&(!topic||l.topic===topic)&&[l.id,l.title,l.zh,l.topic,l.desc].join(' ').toLowerCase().includes(q));
  document.querySelector('#result-count').textContent=list.length+' 个视频';
  document.querySelector('#cards').innerHTML=list.length?list.map(card).join(''):'<div class="empty">没有符合条件的素材。试试清除筛选条件。</div>';
 };
 document.querySelector('#search').addEventListener('input',update);
 document.querySelector('#level').addEventListener('change',update);
 document.querySelector('#topic').addEventListener('change',update);
 app._update=update;update();
}

/* ---------- 字幕分词与挖空 ---------- */
function tokenize(es){return es.split(/(\s+)/)}
function wordTokens(es){return [...new Set((es.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g)||[]).filter(w=>w.length>=3))]}
function makeBlanks(es,seed){
 const tokens=tokenize(es),idxs=[];
 tokens.forEach((t,i)=>{if(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+$/.test(t)&&t.length>=3)idxs.push(i)});
 const n=Math.min(4,Math.max(1,Math.round(idxs.length*0.3)));
 const chosen=[],stride=Math.max(1,Math.floor(idxs.length/n));
 for(let k=0;k<n&&k<idxs.length;k++){
  const idx=idxs[(seed*7+k*stride+Math.floor(k/2))%idxs.length];
  if(!chosen.includes(idx))chosen.push(idx);
 }
 return chosen.sort((a,b)=>a-b);
}

async function watch(id,params={}){
 const l=lessons.find(x=>x.id===id);
 if(!l){library();return}
 currentLessonId=id;
 app.innerHTML='<div class="crumb"><a href="#library">素材库</a> / '+l.id+'</div>'+
 '<div class="detail-head"><div><div class="eyebrow">'+l.level+' · '+l.topic+'</div><h1 class="page-title">'+l.zh+'</h1><p class="subtle">'+l.title+'</p></div>'+bookmark(id)+'</div>'+
 '<div class="detail-grid"><div><div class="player"><video id="video" controls playsinline preload="metadata" poster="'+asset(id,'poster.jpg')+'" src="'+mediaUrl(id)+'"></video><div class="caption" id="caption" aria-live="off"></div></div>'+
 '<div class="controls"><label>字幕 <select id="mode"><option value="both">中西双语</option><option value="es">仅西语</option><option value="zh">仅中文</option><option value="off">隐藏</option></select></label>'+
 '<label>倍速 <select id="speed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>'+
 '<button class="secondary" id="loop">单句循环：关</button></div><p class="subtle" id="status">点击右侧句子可跳转播放。</p></div>'+
 '<section class="panel transcript"><div class="transcript-head"><h2>逐句阅读</h2><p>点击句子跳转至对应时间；点击「选词收藏」收藏字幕中的词句</p></div><div id="cue-list">正在加载字幕…</div></section></div>'+
 '<section class="panel notes"><h2>完整词汇与语法学生版</h2><p class="subtle">按章节展开，查看本期教学资料中的释义、原文片段、语法和练习。词汇条目可直接收藏。</p><div id="full-notes">正在加载学习资料…</div></section>'+
 '<section class="panel dictation"><div class="dict-head"><div><div class="eyebrow">CLOZE DICTATION</div><h2>挖空听写</h2><p class="subtle">选句播放 → 补全被隐藏的西语词 → 检查、查看正确答案并重听</p></div><span class="count" id="dict-progress"></span></div>'+
 '<div class="dict-toolbar"><label>选择句子 <select id="dict-cue" aria-label="选择听写句子"></select></label>'+
 '<button class="primary" id="dict-play">▶ 选句播放</button><button class="secondary" id="dict-replay">↻ 重听本句</button></div>'+
 '<div class="dict-body" id="dict-body"></div>'+
 '<div class="dict-actions"><button class="primary" id="dict-check">检查答案</button><button class="secondary" id="dict-reveal">查看正确答案</button><button class="secondary" id="dict-reset">重置</button><button class="secondary" id="dict-next">下一句 →</button></div>'+
 '<div class="dict-feedback" id="dict-feedback"></div></section>';
 const video=document.querySelector('#video'), mode=document.querySelector('#mode'), cap=document.querySelector('#caption');
 const controller=new AbortController();let active=-1,loop=false,disposed=false,lastSave=0,pendingSeek=null;
 noteWords=[];cues=[];dictState=null;
 currentCleanup=()=>{disposed=true;controller.abort();video.pause();if(mediaObjectUrl)URL.revokeObjectURL(mediaObjectUrl);if(video.currentTime>0) {progress[id]=video.currentTime;write(KEY.progress,progress)}};
 let mediaObjectUrl=null,mediaLoad=null,pendingPlay=true;
 const status=document.querySelector('#status');
 function seekTo(t,autoplay=true){
  if(disposed)return;
  t=Math.max(0,Number(t)||0);
  if(video.readyState<1){pendingSeek=t;pendingPlay=autoplay;if(video.networkState===0)video.load();return}
  const canSeek=t===0||!!mediaObjectUrl||Array.from({length:video.seekable.length},(_,i)=>[video.seekable.start(i),video.seekable.end(i)]).some(([a,b])=>a<=t&&b>=t);
  if(!canSeek){
   pendingSeek=t;pendingPlay=autoplay;
   if(mediaLoad)return;
   if(status)status.textContent='正在准备可跳转的视频，请稍候…';
   mediaLoad=fetchMedia(id,controller.signal)
    .then(blob=>{if(disposed)return;mediaObjectUrl=URL.createObjectURL(blob);video.src=mediaObjectUrl})
    .catch(()=>{if(!disposed&&status)status.textContent='视频准备失败，请刷新后重试。';pendingSeek=null})
    .finally(()=>{mediaLoad=null});
   return;
  }
  video.currentTime=Math.min(t,Number.isFinite(video.duration)?Math.max(0,video.duration-0.01):t);
  if(status)status.textContent='已跳转至 '+clock(t);
  if(autoplay)video.play().catch(()=>{if(status)status.textContent='已跳转至 '+clock(t)+'，请点击播放。'});
 }
 video.addEventListener('loadedmetadata',()=>{
  if(pendingSeek!==null){const t=pendingSeek,play=pendingPlay;pendingSeek=null;seekTo(t,play);}
  else if(progress[id]&&progress[id]<video.duration-3)seekTo(progress[id],false);
 });
 document.querySelector('#speed').onchange=e=>video.playbackRate=Number(e.target.value);
 document.querySelector('#loop').onclick=e=>{loop=!loop;e.target.textContent='单句循环：'+(loop?'开':'关');e.target.classList.toggle('selected',loop)};
 function caption(){
  const c=cues[active];cap.replaceChildren();
  if(!c||mode.value==='off')return;
  const lines=mode.value==='both'?[c.es,c.zh]:[c[mode.value]];
  for(const line of lines){if(!line)continue;const div=document.createElement('div'),span=document.createElement('span');span.textContent=line;div.append(span);cap.append(div)}
 }
 mode.onchange=caption;
 video.addEventListener('timeupdate',()=>{
  const t=video.currentTime;
  if(loop&&active>=0&&t>=cues[active].end){video.currentTime=cues[active].start;return}
  const n=cues.findIndex(c=>t>=c.start&&t<c.end);
  if(n!==active){const old=document.querySelector('.cue.active');if(old)old.classList.remove('active');active=n;
   const el=document.querySelector('[data-cue="'+n+'"]');if(el)el.classList.add('active');caption()}
  if(Date.now()-lastSave>2000){progress[id]=t;write(KEY.progress,progress);lastSave=Date.now()}
 });
 try{
  const response=await fetch(asset(id,'cues.json'),{signal:controller.signal});
  if(!response.ok)throw Error('字幕加载失败');
  cues=await response.json();if(disposed)return;
  document.querySelector('#cue-list').innerHTML=cues.map((c,i)=>{
   const tokens=wordTokens(c.es);
   return '<div class="cue-row"><button class="cue" data-cue="'+i+'"><time>'+clock(c.start)+'</time><b>'+escapeText(c.es)+'</b><small>'+escapeText(c.zh)+'</small></button>'+
   '<div class="cue-foot"><button class="mini-btn" data-cue-star="'+i+'">选词收藏</button></div>'+
   '<div class="word-picker" id="picker-'+i+'" hidden>'+
   tokens.map(w=>'<button class="word-chip'+(wordExists(w)?' saved':'')+'" data-pick-cue="'+i+'" data-pick-word="'+escapeText(w)+'">'+escapeText(w)+'</button>').join('')+
   '<button class="word-chip sentence'+(wordExists(c.es)?' saved':'')+'" data-pick-cue="'+i+'" data-pick-sentence="1">整句收藏</button></div></div>';
  }).join('');
  document.querySelector('#cue-list').onclick=e=>{
   const b=e.target.closest('[data-cue]');if(!b)return;
   const t=cues[Number(b.dataset.cue)].start;seekTo(t,true);
  };
  initDictation(id,seekTo);
  if(params.t!==undefined&&!isNaN(Number(params.t)))seekTo(Number(params.t),true);
 }catch(e){if(!disposed)document.querySelector('#cue-list').textContent='字幕加载失败，请刷新页面。'}
 try{
  const response=await fetch(asset(id,'notes.json'),{signal:controller.signal});
  if(!response.ok)throw Error('学习资料加载失败');
  const sections=await response.json();if(disposed)return;
  const holder=document.querySelector('#full-notes');
  const vocab=/词汇|搭配|表达|辨析|动词/;
  holder.innerHTML='<button class="secondary notes-toggle" id="notes-toggle">展开全部章节</button>'+sections.map((s,i)=>{
   const count=s.items.filter(x=>x.title).length;
   return '<details class="note-section" '+(i===0?'open':'')+'><summary>'+escapeText(s.title)+(count?' <small>'+count+' 项</small>':'')+'</summary><div class="note-items">'+
   s.items.map(x=>{
    let btn='';
    if(x.title&&vocab.test(s.title)){
     const meaning=String(x.paragraphs[0]||'').split('原文片段')[0].split('例 ·')[0].trim().slice(0,140);
     const idx=noteWords.length;
     noteWords.push({key:wordKey(x.title),term:x.title,zh:meaning,lessonId:id,source:'笔记',context:x.paragraphs.join(' ')});
     btn='<button class="word-add'+(wordExists(x.title)?' on':'')+'" data-word-idx="'+idx+'">'+(wordExists(x.title)?'★ 已收藏':'☆ 收藏')+'</button>';
    }
    return '<div class="note-entry">'+(x.title?'<h4>'+escapeText(x.title)+btn+'</h4>':'')+x.paragraphs.map(t=>'<p>'+escapeText(t)+'</p>').join('')+'</div>';
   }).join('')+'</div></details>';
  }).join('');
  const toggle=document.querySelector('#notes-toggle');
  toggle.onclick=()=>{const all=[...holder.querySelectorAll('details')];const open=all.some(d=>!d.open);all.forEach(d=>d.open=open);toggle.textContent=open?'收起全部章节':'展开全部章节';};
  holder.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{
   toggle.textContent=[...holder.querySelectorAll('details')].every(x=>x.open)?'收起全部章节':'展开全部章节';
  }));
 }catch(e){if(!disposed)document.querySelector('#full-notes').textContent='学习资料加载失败，请刷新页面。'}
}

/* ---------- 挖空听写 ---------- */
function initDictation(id,seekTo){
 if(!cues.length)return;
 const sel=document.querySelector('#dict-cue');
 sel.innerHTML=cues.map((c,i)=>'<option value="'+i+'">'+clock(c.start)+' · '+escapeText(c.es.slice(0,58))+(c.es.length>58?'…':'')+'</option>').join('');
 const initial=Number.isInteger(Number(dictStateInit(id)))&&dictStateInit(id)!==null?Number(dictStateInit(id)):0;
 dictState={cueIndex:Math.min(Math.max(0,initial),cues.length-1),blanks:[],values:{},checked:false,revealed:false};
 buildBlanks();
 sel.onchange=()=>{dictState.cueIndex=Number(sel.value);buildBlanks()};
 document.querySelector('#dict-play').onclick=()=>seekTo(cues[dictState.cueIndex].start,true);
 document.querySelector('#dict-replay').onclick=()=>seekTo(cues[dictState.cueIndex].start,true);
 document.querySelector('#dict-check').onclick=()=>checkDictation(id);
 document.querySelector('#dict-reveal').onclick=()=>{dictState.revealed=true;renderDictation();showDictHint('已显示正确答案，可点击「重听本句」再听一遍。')};
 document.querySelector('#dict-reset').onclick=()=>{dictState.values={};dictState.checked=false;dictState.revealed=false;renderDictation();document.querySelector('#dict-feedback').innerHTML=''};
 document.querySelector('#dict-next').onclick=()=>{dictState.cueIndex=(dictState.cueIndex+1)%cues.length;sel.value=dictState.cueIndex;buildBlanks()};
 document.querySelector('#dict-body').addEventListener('input',e=>{
  const inp=e.target.closest('[data-blank]');if(!inp)return;
  dictState.values[inp.dataset.blank]=inp.value;
  inp.classList.remove('ok','bad');
 });
 document.querySelector('#dict-body').addEventListener('keydown',e=>{
  if(e.key==='Enter'){const inp=e.target.closest('[data-blank]');if(inp){e.preventDefault();const next=inp.parentElement.querySelector('[data-blank="'+(Number(inp.dataset.blank)+1)+'"]');if(next)next.focus();else document.querySelector('#dict-check').click()}}
 });
}
function dictStateInit(id){
 try{const q=new URLSearchParams((location.hash.split('?')[1]||''));return q.get('dict')}catch{return null}
}
function buildBlanks(){
 const c=cues[dictState.cueIndex];
 dictState.blanks=makeBlanks(c.es,dictState.cueIndex+1);
 dictState.values={};dictState.checked=false;dictState.revealed=false;
 document.querySelector('#dict-cue').value=dictState.cueIndex;
 renderDictation();
 document.querySelector('#dict-feedback').innerHTML='';
}
function renderDictation(){
 const c=cues[dictState.cueIndex],tokens=tokenize(c.es);
 const html=tokens.map((tk,i)=>{
  const bi=dictState.blanks.indexOf(i);
  if(bi<0)return escapeText(tk);
  if(dictState.revealed)return '<span class="dict-answer">'+escapeText(tk)+'</span>';
  const cls=dictState.checked?(norm(dictState.values[bi])===norm(tk)?' ok':' bad'):'';
  return '<input class="dict-input'+cls+'" data-blank="'+bi+'" value="'+escapeText(dictState.values[bi]||'')+'" placeholder="填词" autocomplete="off" spellcheck="false" style="width:'+Math.max(6,tk.length+2)+'ch" aria-label="第 '+(bi+1)+' 个空">';
 }).join('');
 document.querySelector('#dict-body').innerHTML=html;
 document.querySelector('#dict-progress').textContent='第 '+(dictState.cueIndex+1)+' / '+cues.length+' 句 · '+dictState.blanks.length+' 个空';
}
function showDictHint(html){document.querySelector('#dict-feedback').innerHTML=html}
function checkDictation(id){
 const c=cues[dictState.cueIndex],tokens=tokenize(c.es);
 let correct=0;const details=[];
 dictState.blanks.forEach((ti,bi)=>{
  const ans=tokens[ti],user=dictState.values[bi]||'';
  const ok=norm(user)===norm(ans);
  if(ok)correct++;else details.push({answer:ans,userAnswer:user});
  const inp=document.querySelector('#dict-body [data-blank="'+bi+'"]');
  if(inp)inp.classList.toggle('ok',ok),inp.classList.toggle('bad',!ok);
 });
 dictState.checked=true;
 const key='d:'+id+':'+dictState.cueIndex;
 if(details.length){
  const rec={key,lessonId:id,cueIndex:dictState.cueIndex,start:c.start,es:c.es,zh:c.zh,details,updatedAt:new Date().toISOString()};
  wrongs=[rec,...wrongs.filter(w=>w.key!==key)];persistWrongs();
 }else{
  wrongs=wrongs.filter(w=>w.key!==key);persistWrongs();
  if(review[key])delete review[key],write(KEY.review,review);
 }
 const accentTip=details.some(d=>norm(d.userAnswer).normalize('NFD').replace(/[\u0300-\u036f]/g,'')===norm(d.answer).normalize('NFD').replace(/[\u0300-\u036f]/g,''))?'（有答案仅差重音符号，请注意西语重音）':'';
 showDictHint('<div class="feedback-box '+(details.length?'warn':'good')+'"><p><strong>'+(details.length?'答对 '+correct+' / '+dictState.blanks.length+' 空，已加入「听写错题」':'全部正确！已从错题库移除')+'</strong>'+accentTip+'</p>'+
  '<p>中文参考：'+escapeText(c.zh)+'</p>'+
  (details.length?'<p>正确答案：'+details.map(d=>'<span class="dict-answer">'+escapeText(d.answer)+'</span>').join(' ')+'</p>':'')+
  '<p class="dict-hint">可点击「重听本句」核对发音，或「查看正确答案」查看完整句子。</p></div>');
}

/* ---------- 复习中心 ---------- */
let reviewTab='all',flash=null;
function reviewItems(){
 const list=[
  ...words.map(w=>({kind:'word',key:w.key,title:w.term,zh:w.zh,lessonId:w.lessonId,source:w.source,context:w.context,start:w.start,cueIndex:w.cueIndex,addedAt:w.addedAt})),
  ...wrongs.map(d=>({kind:'dict',key:d.key,title:d.es,zh:d.zh,lessonId:d.lessonId,source:'听写错题',context:'答错词：'+d.details.map(x=>x.answer+(x.userAnswer?'（你填：'+x.userAnswer+'）':'')).join('、'),start:d.start,cueIndex:d.cueIndex,addedAt:d.updatedAt}))
 ];
 return list.map(x=>({...x,status:review[x.key]?.status||'learning'}));
}
function reviewPage(){
 const all=reviewItems(),known=all.filter(x=>x.status==='known').length;
 const pct=all.length?Math.round(known/all.length*100):0;
 const tabs=[['all','全部'],['word','收藏单词'],['dict','听写错题'],['learning','待复习'],['known','已掌握']];
 const list=all.filter(x=>reviewTab==='all'||reviewTab==='learning'&&x.status==='learning'||reviewTab==='known'&&x.status==='known'||reviewTab===x.kind);
 app.innerHTML='<div class="crumb"><a href="#library">素材库</a> / 复习中心</div>'+
 '<div class="eyebrow">REVIEW CENTER</div><h1 class="page-title">复习中心</h1><p class="subtle">集中复习收藏单词与听写错题，记录掌握状态与复习进度。</p>'+
 '<div class="notice">学习数据说明：收藏、听写错题与复习进度仅保存在<strong>当前设备浏览器</strong>（localStorage），不会跨设备同步；清除浏览器数据或换设备后会丢失。可通过上方「导出学习数据」备份。</div>'+
 '<div class="stats"><div class="stat"><b>'+words.length+'</b><span>收藏单词</span></div><div class="stat"><b>'+wrongs.length+'</b><span>听写错题</span></div>'+
 '<div class="stat"><b>'+known+'</b><span>已掌握</span></div><div class="stat"><b>'+pct+'%</b><span>复习进度<div class="progress-bar"><i style="width:'+pct+'%"></i></div></span></div></div>'+
 '<div class="review-toolbar"><button class="primary" id="start-flash">开始逐条复习</button>'+
 '<button class="secondary" id="export-data">导出学习数据</button><button class="secondary" id="import-data">导入学习数据</button><input type="file" id="import-file" accept="application/json" hidden>'+
 (reviewLog.lastAt?'<span class="subtle" style="align-self:center">最近复习：'+escapeText(reviewLog.lastAt.slice(0,16).replace('T',' '))+' · 累计操作 '+(reviewLog.totalReviews||0)+' 次</span>':'')+'</div>'+
 '<div id="flash-holder"></div>'+
 '<div class="tabs">'+tabs.map(t=>'<button class="tab'+(reviewTab===t[0]?' active':'')+'" data-review-tab="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+
 '<div class="review-list" id="review-list"></div>';
 renderFlash();
 document.querySelector('#review-list').innerHTML=list.length?list.map(reviewCard).join(''):'<div class="empty">这里还没有内容。可在字幕、词汇笔记中收藏词句，或在「挖空听写」中完成练习。</div>';
 document.querySelector('#start-flash').onclick=()=>{
  const queue=all.filter(x=>x.status==='learning').map(x=>x.key);
  if(!queue.length){flash=null;renderFlash();return}
  flash={queue,idx:0,revealed:false};renderFlash();
 };
 document.querySelector('#export-data').onclick=()=>{
  const blob=new Blob([JSON.stringify({saved,progress,words,wrongs,review,reviewLog},null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='aula-espanol-study-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 document.querySelector('#import-data').onclick=()=>document.querySelector('#import-file').click();
 document.querySelector('#import-file').onchange=e=>{
  const file=e.target.files[0];if(!file)return;
  const reader=new FileReader();reader.onload=()=>{
   try{const d=JSON.parse(reader.result);
    if(Array.isArray(d.words))words=d.words;if(Array.isArray(d.wrongs))wrongs=d.wrongs;
    if(d.review&&typeof d.review==='object')review=d.review;if(Array.isArray(d.saved))saved=d.saved;
    if(d.progress&&typeof d.progress==='object')progress=d.progress;if(d.reviewLog)reviewLog=d.reviewLog;
    write(KEY.words,words);write(KEY.wrong,wrongs);write(KEY.review,review);write(KEY.saved,saved);write(KEY.progress,progress);write(KEY.log,reviewLog);
    updateCount();reviewPage();
   }catch{alert('导入失败：文件不是有效的学习数据 JSON。')}
  };reader.readAsText(file);
 };
}
function reviewCard(x){
 const isKnown=x.status==='known';
 const playUrl=x.lessonId&&x.start!=null?'#watch/'+x.lessonId+'?t='+x.start:'#watch/'+x.lessonId;
 const dictUrl=x.kind==='dict'?'#watch/'+x.lessonId+'?dict='+x.cueIndex+'&t='+x.start:'';
 return '<article class="review-item'+(isKnown?' known':'')+'"><div class="review-top"><div>'+
 '<div class="review-term">'+escapeText(x.title)+'</div>'+
 (x.zh?'<div class="review-meaning">'+escapeText(x.zh)+'</div>':'')+
 '<div class="review-meta"><span class="pill red">'+escapeText(x.lessonId||'')+'</span><span class="pill">'+escapeText(x.source)+'</span>'+
 '<span class="pill '+(isKnown?'green':'')+'">'+(isKnown?'已掌握':'待复习')+'</span></div>'+
 (x.context?'<div class="review-meaning" style="margin-top:7px">'+escapeText(x.context)+'</div>':'')+
 '</div></div><div class="review-actions">'+
 (x.lessonId?'<a class="'+(x.kind==='dict'?'':'primary')+'" href="'+playUrl+'">▶ 播放原句</a>':'')+
 (dictUrl?'<a href="'+dictUrl+'">✎ 再练一次</a>':'')+
 '<button data-review-act="master" data-key="'+escapeText(x.key)+'">'+(isKnown?'重新标为待复习':'✓ 标记已掌握')+'</button>'+
 (x.kind==='word'?'<button data-review-act="del-word" data-term="'+escapeText(x.title)+'">取消收藏</button>':'<button data-review-act="del-dict" data-key="'+escapeText(x.key)+'">移除错题</button>')+
 '</div></article>';
}
function renderFlash(){
 const holder=document.querySelector('#flash-holder');if(!holder)return;
 if(!flash||flash.idx>=flash.queue.length){holder.innerHTML='';return}
 const item=reviewItems().find(x=>x.key===flash.queue[flash.idx]);
 if(!item){flash.idx++;renderFlash();return}
 holder.innerHTML='<div class="flashcard"><div class="eyebrow">FLASHCARD · '+(flash.idx+1)+' / '+flash.queue.length+'</div>'+
 '<h3>'+escapeText(item.title)+'</h3><div class="subtle" style="color:#FFE8E4">'+escapeText(item.source)+' · '+escapeText(item.lessonId)+'</div>'+
 (flash.revealed?'<div class="answer"><strong>释义 / 参考：</strong>'+escapeText(item.zh||'')+(item.context?'<br>'+escapeText(item.context):'')+'</div>':'')+
 '<div class="review-actions">'+(flash.revealed?'<button class="primary" data-flash="known">✓ 已掌握</button><button data-flash="again">↻ 需加强</button>':'<button class="primary" data-flash="reveal">显示答案</button>')+
 '<button data-flash="skip">跳过</button></div></div>';
}
function guide(){
 app.innerHTML='<div class="guide-page"><div class="crumb"><a href="#library">素材库</a> / 学习指南</div><div class="eyebrow">STUDY GUIDE</div><h1 class="page-title">三步开始精听</h1><p class="subtle">每次选择一段适合自己的视频。</p>'+
 [['01','先盲听','隐藏字幕播放一遍，尝试概括主题和主要观点。'],['02','逐句复听','点击右侧时间码跳转。打开西语字幕，必要时开启单句循环。'],['03','复盘表达','切换双语字幕核对理解，阅读词汇语法，用「选词收藏」积累词句，再做挖空听写到复习中心巩固。']].map(s=>'<div class="panel"><span class="step-no">STEP '+s[0]+'</span><h2>'+s[1]+'</h2><p>'+s[2]+'</p></div>').join('')+
 '<p><a class="primary" href="#library">浏览素材库 →</a></p></div>';
}
function route(){
 currentCleanup();currentCleanup=()=>{};app._update=null;flash=null;
 const raw=location.hash.slice(1)||'library';
 const hash=raw.split('?')[0],params=new URLSearchParams(raw.split('?')[1]||'');
 document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===hash));
 window.scrollTo(0,0);
 if(hash.startsWith('watch/'))watch(hash.slice(6),{t:params.get('t'),dict:params.get('dict')});
 else if(hash==='guide')guide();
 else if(hash==='review')reviewPage();
 else library(hash==='saved');
}

/* ---------- 全局交互 ---------- */
document.addEventListener('click',e=>{
 let b;
 if((b=e.target.closest('[data-save]'))){
  const id=b.dataset.save;toggleSaved(id);
  if(app._update)app._update();
  else {const holder=document.createElement('div');holder.innerHTML=bookmark(id);b.replaceWith(holder.firstElementChild)}
  return;
 }
 if((b=e.target.closest('[data-word-idx]'))){
  const item=noteWords[Number(b.dataset.wordIdx)];if(!item)return;
  const on=toggleWord(item);
  b.classList.toggle('on',on);b.textContent=on?'★ 已收藏':'☆ 收藏';
  document.querySelectorAll('[data-pick-word="'+CSS.escape(item.term)+'"]').forEach(c=>c.classList.toggle('saved',on));
  return;
 }
 if((b=e.target.closest('[data-cue-star]'))){
  const picker=document.querySelector('#picker-'+b.dataset.cueStar);if(picker)picker.hidden=!picker.hidden;
  return;
 }
 if((b=e.target.closest('[data-pick-cue]'))){
  const i=Number(b.dataset.pickCue),c=cues[i];if(!c)return;
  const term=b.dataset.pickSentence?'整句':b.dataset.pickWord;
  const zh=b.dataset.pickSentence?c.zh:c.zh;
  const on=toggleWord({term,zh,lessonId:currentLessonId,source:b.dataset.pickSentence?'字幕整句':'字幕',context:c.es,cueIndex:i,start:c.start});
  b.classList.toggle('saved',on);
  return;
 }
 if((b=e.target.closest('[data-review-tab]'))){reviewTab=b.dataset.reviewTab;reviewPage();return}
 if((b=e.target.closest('[data-review-act]'))){
  const act=b.dataset.reviewAct,key=b.dataset.key;
  if(act==='master'){if(review[key]?.status==='known')delete review[key];else setMastery(key,'known');write(KEY.review,review)}
  else if(act==='del-word'){toggleWord({term:b.dataset.term});delete review[key];write(KEY.review,review)}
  else if(act==='del-dict'){wrongs=wrongs.filter(w=>w.key!==key);delete review[key];persistWrongs();write(KEY.review,review)}
  reviewPage();return;
 }
 if((b=e.target.closest('[data-flash]'))){
  if(!flash)return;
  const act=b.dataset.flash;
  if(act==='reveal')flash.revealed=true;
  else if(act==='known'||act==='again'){setMastery(flash.queue[flash.idx],act==='known'?'known':'learning');flash.idx++;flash.revealed=false}
  else if(act==='skip'){flash.idx++;flash.revealed=false}
  if(act==='known'||act==='again'||flash.idx>=flash.queue.length)reviewPage();
  else renderFlash();
  return;
 }
});
window.addEventListener('hashchange',route);
updateCount();route();

