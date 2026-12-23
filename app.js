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
const app=document.querySelector('#app');
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
let saved=read('aula-saved',[]), progress=read('aula-progress',{});
let currentCleanup=()=>{};
const icon=(name)=>{
 const paths={
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  play:'<path d="m8 4 13 8-13 8z"/>'
 };
 return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[name]+'</svg>';
};
const asset=(id,file)=>'assets/'+id+'/'+file;
function updateCount(){document.querySelector('#saved-count').textContent=saved.length}
function toggleSaved(id){
 saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];write('aula-saved',saved);updateCount();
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
 <p>精选西语视频，配合双语字幕、逐句精听与词汇讲解。找到适合自己的学习素材。</p>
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
const clock=t=>{t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
async function watch(id){
 const l=lessons.find(x=>x.id===id);
 if(!l){library();return}
 app.innerHTML='<div class="crumb"><a href="#library">素材库</a> / '+l.id+'</div>'+
 '<div class="detail-head"><div><div class="eyebrow">'+l.level+' · '+l.topic+'</div><h1 class="page-title">'+l.zh+'</h1><p class="subtle">'+l.title+'</p></div>'+bookmark(id)+'</div>'+
 '<div class="detail-grid"><div><div class="player"><video id="video" controls playsinline preload="metadata" poster="'+asset(id,'poster.jpg')+'" ></video><div class="caption" id="caption" aria-live="off"></div></div>'+
 '<div class="controls"><label>字幕 <select id="mode"><option value="both">中西双语</option><option value="es">仅西语</option><option value="zh">仅中文</option><option value="off">隐藏</option></select></label>'+
 '<label>倍速 <select id="speed"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>'+
 '<button class="secondary" id="loop">单句循环：关</button></div><p class="subtle" id="status">点击右侧句子可跳转播放。</p></div>'+
 '<section class="panel transcript"><div class="transcript-head"><h2>逐句阅读</h2><p>点击句子跳转至对应时间</p></div><div id="cue-list">正在加载字幕…</div></section></div>'+
 '<section class="panel notes"><h2>完整词汇与语法学生版</h2><p class="subtle">按章节展开，查看本期教学资料中的释义、原文片段、语法和练习。</p><div id="full-notes">正在加载学习资料…</div></section>';
 const video=document.querySelector('#video'), mode=document.querySelector('#mode'), cap=document.querySelector('#caption');
 const controller=new AbortController();let cues=[],active=-1,loop=false,disposed=false,lastSave=0,pendingSeek=null;
 currentCleanup=()=>{disposed=true;controller.abort();video.pause();if(video.dataset.objectUrl)URL.revokeObjectURL(video.dataset.objectUrl);if(video.currentTime>0) {progress[id]=video.currentTime;write('aula-progress',progress)}};
 loadParts(video,id,controller.signal);
 video.addEventListener('loadedmetadata',()=>{
  if(pendingSeek!==null){video.currentTime=pendingSeek;pendingSeek=null;video.play().catch(()=>{});}
  else if(progress[id]&&progress[id]<video.duration-3)video.currentTime=progress[id];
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
  if(Date.now()-lastSave>2000){progress[id]=t;write('aula-progress',progress);lastSave=Date.now()}
 });
 try{
  const response=await fetch(asset(id,'cues.json'),{signal:controller.signal});
  if(!response.ok)throw Error('字幕加载失败');
  cues=await response.json();if(disposed)return;
  document.querySelector('#cue-list').innerHTML=cues.map((c,i)=>'<button class="cue" data-cue="'+i+'"><time>'+clock(c.start)+'</time><b>'+escapeText(c.es)+'</b><small>'+escapeText(c.zh)+'</small></button>').join('');
  document.querySelector('#cue-list').onclick=e=>{
   const b=e.target.closest('[data-cue]');if(!b)return;
   const t=cues[Number(b.dataset.cue)].start;
   if(video.readyState===0){pendingSeek=t;video.load();return}
   video.currentTime=t;video.play().catch(()=>{});
  };
 }catch(e){if(!disposed)document.querySelector('#cue-list').textContent='字幕加载失败，请刷新页面。'}
 try{
  const response=await fetch(asset(id,'notes.json'),{signal:controller.signal});
  if(!response.ok)throw Error('学习资料加载失败');
  const sections=await response.json();if(disposed)return;
  const holder=document.querySelector('#full-notes');
  holder.innerHTML='<button class="secondary notes-toggle" id="notes-toggle">展开全部章节</button>'+sections.map((s,i)=>{
   const count=s.items.filter(x=>x.title).length;
   return '<details class="note-section" '+(i===0?'open':'')+'><summary>'+escapeText(s.title)+(count?' <small>'+count+' 项</small>':'')+'</summary><div class="note-items">'+
   s.items.map(x=>'<div class="note-entry">'+(x.title?'<h4>'+escapeText(x.title)+'</h4>':'')+x.paragraphs.map(t=>'<p>'+escapeText(t)+'</p>').join('')+'</div>').join('')+'</div></details>';
  }).join('');
  const toggle=document.querySelector('#notes-toggle');
  toggle.onclick=()=>{const all=[...holder.querySelectorAll('details')];const open=all.some(d=>!d.open);all.forEach(d=>d.open=open);toggle.textContent=open?'收起全部章节':'展开全部章节';};
  holder.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{
   toggle.textContent=[...holder.querySelectorAll('details')].every(x=>x.open)?'收起全部章节':'展开全部章节';
  }));
 }catch(e){if(!disposed)document.querySelector('#full-notes').textContent='学习资料加载失败，请刷新页面。'}
}
function escapeText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function guide(){
 app.innerHTML='<div class="guide-page"><div class="crumb"><a href="#library">素材库</a> / 学习指南</div><div class="eyebrow">STUDY GUIDE</div><h1 class="page-title">三步开始精听</h1><p class="subtle">每次选择一段适合自己的视频。</p>'+
 [['01','先盲听','隐藏字幕播放一遍，尝试概括主题和主要观点。'],['02','逐句复听','点击右侧时间码跳转。打开西语字幕，必要时开启单句循环。'],['03','复盘表达','切换双语字幕核对理解，阅读词汇语法，再用自己的话复述。']].map(s=>'<div class="panel"><span class="step-no">STEP '+s[0]+'</span><h2>'+s[1]+'</h2><p>'+s[2]+'</p></div>').join('')+
 '<p><a class="primary" href="#library">浏览素材库 →</a></p></div>';
}
function route(){
 currentCleanup();currentCleanup=()=>{};app._update=null;
 const hash=location.hash.slice(1)||'library';
 document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===hash));
 window.scrollTo(0,0);
 if(hash.startsWith('watch/'))watch(hash.slice(6));
 else if(hash==='guide')guide();
 else library(hash==='saved');
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-save]');if(!b)return;
 const id=b.dataset.save;toggleSaved(id);
 if(app._update)app._update();
 else {const holder=document.createElement('div');holder.innerHTML=bookmark(id);b.replaceWith(holder.firstElementChild)}
});
window.addEventListener('hashchange',route);
updateCount();route();


async function loadParts(video,id,signal){
 const status=document.querySelector('#status');
 if(status)status.textContent='正在准备视频，请稍候。';
 try{
  const count=id==='A2-002'?2:18;
  let completed=0;
  const parts=await Promise.all(Array.from({length:count},(_,i)=>fetch(id+'-video-'+String(i).padStart(2,'0')+'.bin',{signal}).then(r=>{if(!r.ok)throw Error('download');return r.arrayBuffer()}).then(b=>{completed++;if(status)status.textContent='正在准备视频 '+Math.round(completed/count*100)+'%';return b})));
  if(signal.aborted||!video.isConnected)return;
  const url=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
  video.dataset.objectUrl=url;video.src=url;
  if(status)status.textContent='点击右侧句子可跳转播放。';
 }catch(e){if(!signal.aborted&&status)status.textContent='视频加载失败，请刷新重试。'}
}
