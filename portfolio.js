'use strict';
const $ = s=>document.querySelector(s), $$ = s=>[...document.querySelectorAll(s)];
const embedded = JSON.parse($('#portfolio-data').textContent);
let profile = embedded || structuredClone(original);
let lang = 0, mode = 'grid', playing = false, notice, audio, timer;
const tr = (a,b)=> lang?b:a;
const read = a=>Array.isArray(a)?(a[lang]||a[0]):a;
const esc = t=>String(t??'').replace(/[&<>"']/g, s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const safeLink = l => /^https?:\/\/[^\s]+$/i.test(l) ? esc(l) : '';
const safeImg = u=> typeof u==='string'&&/^(media-[\w.-]+|data:image\/(png|jpeg|webp|gif);base64,[\w+/=]+)$/.test(u)?u:'';
const icon = name=>`<svg aria-hidden="true" class="ic ${name==='play'?'solid':''}"><use href="#${name}"/></svg>`;
const external = (url,label,classes='')=>safeLink(url)?`<a class="${classes}" href="${safeLink(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:'';
function label(el,str){el.setAttribute('aria-label',str);el.title=str}
function toast(s){$('#toast').textContent=s;clearTimeout(notice);notice=setTimeout(()=>$('#toast').textContent='',3800)}
function showCards(){
  const list=profile.projects.filter(p=>!p.hidden);
  $('#cards').className='cards '+mode;
  $('#cards').innerHTML=list.map((p,i)=>{
    const cover=safeImg(p.cover);
    const season=read(p.context)?.split(' · ').at(-1);
    const meta=read(p.meta);
    const tag=season&&/\d{4}/.test(season)?`<span class="term">${esc(season)}</span>`:'';
    return `<button class="card${cover?(p.study?' study-project':p.wide?' wide-project':''):' text-project'}" type="button" data-index="${i}">
      <span class="card-copy">
        <span class="project-heading">
          <span class="title-row"><span class="card-title">${esc(p.title)}</span>${tag}</span>
          <span class="card-desc">${esc(meta)}</span>
        </span>
        ${mode==='list'||!cover?`<span class="summary">${esc(read(p.contribution))}</span>`:''}
      </span>
      ${cover?`<span class="cover"><img src="${cover}" alt="" loading="lazy" decoding="async"></span>`:`<span class="study-link">${p.study?tr('View study','查看研究'):tr('View project','查看项目')}</span>`}
    </button>`;
  }).join('');
  $$('.card').forEach((b,i)=>b.onclick=()=>openProject(list[i]));
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===mode));
}
function render(){
  const p=profile;
  document.documentElement.lang=tr('en','zh-CN');
  document.title=read(p.name)+tr(' · Game Design Portfolio',' · 游戏设计作品集');
  $$('[data-en]').forEach(el=>el.textContent=tr(el.dataset.en,el.dataset.zh));
  $$('[data-name]').forEach(el=>el.textContent=read(p.name));
  $('.monogram').setAttribute('aria-label',read(p.name));
  $('h1').classList.toggle('long',read(p.name).length>11);
  $('#lead').textContent=read(p.lead);$('#bio').textContent=read(p.bio);
  $('#tools').textContent=read(p.skills); const educationLine=$('#educationLine');if(educationLine)educationLine.textContent=read(p.education)||tr('Game Design · Second-year student','游戏设计专业 · 大二');$('#toolsLabel').hidden=!read(p.skills);
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===tr('en','zh')));
  label($('#navToggle'),tr('Menu','菜单'));label($('nav'),tr('Main navigation','主导航'));
  $$('button.close').forEach(b=>label(b,tr('Close','关闭')));
  label($('[data-view="grid"]'),tr('Grid view','网格视图'));
  label($('[data-view="list"]'),tr('List view','列表视图'));
  musicLabel();
  $('#links').innerHTML=(p.email?`<a class="btn primary" href="mailto:${esc(p.email)}">${icon('mail')}${esc(p.email)}</a>`:'')
     +external(p.itch,tr('View itch.io profile','查看 itch.io 主页'),p.email?'':'btn primary')
     +external(p.linkedin,'LinkedIn');
  showCards();
  if(window.refreshEditor)refreshEditor();
  highlight();
}
const detail=$('#detail');
function openDetail(html){
  $('#detailBody').innerHTML=html;
  detail.showModal();detail.scrollTop=0;
}
function openProject(p){
  const slides=(p.images?.length?p.images:[p.cover]).map(safeImg).filter(Boolean);
  const slideLabel=i=>esc(p.title+' · '+(read(p.captions?.[i])||tr('Image ','图片 ')+(i+1)));
  const gallery=slides.length?`<div class="gallery${p.study?' study-gallery':p.wide?' wide-gallery':''}">
    <div class="frame"><img id="still" src="${safeImg(slides[0])}" alt="${slideLabel(0)}">
    </div>
    ${p.captions?.length?`<div class="caption" role="status">${esc(read(p.captions[0]))}</div>`:''}
    ${slides.length>1?`<div class="thumbs">${slides.map((img,i)=>`<button class="thumb${i===p.trimHeaderAt?' trim-header':''}" aria-label="${slideLabel(i)}" aria-pressed="${i===0}"><img src="${safeImg(img)}" alt=""></button>`).join('')}</div>`:''}</div>`:'';
  openDetail(gallery+`<div class="padded">
    <p class="eyebrow">${esc(read(p.context))}</p><h2 id="detailTitle">${esc(p.title)}</h2>
    <p class="muted">${esc(read(p.meta))}</p>
    ${p.role?`<p class="muted">${esc(read(p.role))}</p>`:''}
    ${external(p.url,icon('play')+(/\.itch\.io\//.test(p.url)?tr('Play on itch.io','在 itch.io 上试玩'):tr('View project','打开项目')),'btn primary')}
    <h3>${tr('My contribution','我的工作')}</h3><div class="copy">${esc(read(p.contribution))}</div>
    ${p.sections.map(([title,content])=>`<h3>${esc(read(title))}</h3><div class="copy">${esc(read(content))}</div>`).join('')}
    </div>`);
  const thumbs=$$('.thumb');
  function select(i){
    $('#still').classList.toggle('trim-header',i===p.trimHeaderAt);
    $('#still').src=safeImg(slides[i]);$('#still').alt=read(p.captions?.[i])||p.title;
    if($('.caption'))$('.caption').textContent=read(p.captions[i])||'';
    thumbs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  }
  thumbs.forEach((b,i)=>b.onclick=()=>select(i));
  $('.thumbs')?.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const j=(thumbs.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+slides.length)%slides.length;
    thumbs[j].focus();select(j);
  });
}

function resumeSignature(model){
  const {name,skills,email,itch,linkedin,portfolio,resumeSummary,education,interests,languages,additionalProject}=model;
  const items=model.projects.filter(p=>!p.hidden).map(({title,meta,context,url,contribution,role})=>[title,meta,context,url,contribution,role]);
  return JSON.stringify([name,skills,email,itch,linkedin,portfolio,resumeSummary,education,interests,languages,additionalProject,items]);
}
function resumeMarkup(){
  const p=profile;
  const ready=embedded?!!p.pdfs:resumeSignature(p)===resumeSignature(original);
  const filename='Siyi-Lyu-Resume'+(lang?'-ZH':'')+'.pdf';
  const file=embedded?p.pdfs?.[lang]:filename;
  const pdfLink=ready&&file?'<a class="btn primary" href="'+esc(file)+'" download="'+filename+'">'+icon('file')+tr('Download PDF','下载 PDF')+'</a>':'';
  const contact=(p.email?`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`:'')+external(p.itch,esc(p.itch.replace(/^https?:\/\//,'').replace(/\/$/,'')))+external(p.linkedin,'LinkedIn')+external(p.portfolio,tr('Portfolio','个人网站'));
  return `<article class="padded resume"><p class="eyebrow">${tr('Resume','个人简历')}</p>
  <h2 id="detailTitle">${esc(read(p.name))}</h2>
  <div>${tr('Game Design Student · Level Design','游戏设计专业学生 · 关卡设计方向')}</div>
  <div class="resume-contact">${contact}</div>
  ${p.resumeSummary?`<h3>${tr('Professional Summary','专业能力概述')}</h3><div class="copy">${esc(read(p.resumeSummary))}</div>`:''}
  <h3>${tr('Education','教育背景')}</h3>
  <div class="copy"><b>ArtCenter College of Design</b> · ${tr('Pasadena, CA','美国加州帕萨迪纳')}<br>${esc(read(p.education)||tr('Game Design · Second-year student','游戏设计专业 · 大二在读'))}</div>
  <h3>${tr('Selected Projects','精选项目')}</h3>
  ${p.projects.filter(p=>!p.hidden).map(q=>`<div class="resume-row">${external(q.url,esc(q.title))||`<b>${esc(q.title)}</b>`} <span class="muted"> · ${esc(read(q.meta))}</span><div class="resume-context">${q.role?esc(read(q.role))+' · ':''}${esc(read(q.context))}</div><div class="copy">${esc(read(q.contribution))}</div></div>`).join('')}
  ${p.additionalProject?`<div class="resume-row"><b>${esc(p.additionalProject.title)}</b><div class="resume-context">${esc(read(p.additionalProject.role))} · ${esc(read(p.additionalProject.context))}</div><div class="copy">${esc(read(p.additionalProject.contribution))}</div></div>`:''}
  ${read(p.skills)?`<h3>${tr('Skills & tools','技能与工具')}</h3><div class="copy">${esc(read(p.skills))}</div>`:''}
  ${p.languages||p.interests?`<h3>${(p.languages?tr('Languages & interests','语言与兴趣'):tr('Personal interests','个人兴趣'))}</h3><div class="copy">${p.languages?esc(read(p.languages))+'\n':''}${esc(read(p.interests)||'')}</div>`:''}
  <div class="actions">${pdfLink}<button class="btn" id="print">${pdfLink?tr('Print','打印'):tr('Print / Save PDF','打印或另存为 PDF')}</button></div></article>`;
}
function openResume(){
  openDetail(resumeMarkup());
  $('#print').onclick=()=>window.print();
}
window.addEventListener('beforeprint',()=>{if(!$('.resume'))$('#detailBody').innerHTML=resumeMarkup()});
$$('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
});
$$('[data-resume]').forEach(b=>b.onclick=openResume);
$$('[data-view]').forEach(b=>b.onclick=()=>{mode=b.dataset.view;showCards()});
$$('[data-lang]').forEach((b,i)=>b.onclick=()=>{lang=i;render()});
function menu(open){
  $('#nav').classList.toggle('open',open);
  $('#navToggle').setAttribute('aria-expanded',open);
  $('#navToggle').innerHTML=icon(open?'close':'menu');
}
$('#navToggle').onclick=()=>menu(!$('#nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#navToggle')&&$('#nav').classList.contains('open'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('open')){menu(false);$('#navToggle').focus()}});
function highlight(){
  let id='home';
  for(const el of $$('main>section'))if(el.getBoundingClientRect().top<=innerHeight*.32)id=el.id;
  if(Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2)id='contact';
  if(['#about','#contact'].includes(location.hash)&&scrollY+innerHeight>document.documentElement.scrollHeight-5)id=location.hash.slice(1);
  $$('nav a').forEach(a=>{
    const active=a.hash==='#'+id;
    a.classList.toggle('current',active);
    if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('hashchange',highlight);
function musicLabel(){
  label($('#music'),playing?tr('Mute music','关闭音乐'):tr('Play ambient music','播放背景音乐'));
  $('#music').setAttribute('aria-pressed',playing);
  $('#music').innerHTML=icon(playing?'soundOn':'soundOff');
}
function turnOff(){
  playing=false;clearInterval(timer);
  if(audio){audio.close().catch(()=>{});audio=null}
  musicLabel();
}
$('#music').onclick=async()=>{
  if(playing)return turnOff();
  try{
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    audio=ctx;playing=true;musicLabel();
    await ctx.resume();
    if(ctx!==audio)return;
    let i=0;
    const notes=[62,69,76,78,81,78,76,69,59,66,73,74,78,74,73,66,55,62,69,71,74,71,69,62,57,64,71,73,76,73,71,64];
    const tick=()=>{
      let t=ctx.currentTime;
      function tone(m,d,vol,type){
        const o=ctx.createOscillator(),g=ctx.createGain();
        o.type=type;o.frequency.value=440*2**((m-69)/12);o.connect(g);g.connect(ctx.destination);
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.055);
        g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.05);
      }
      tone(notes[i],2.3,.035,'triangle');
      if(i%8===0)tone(notes[i]-12,5,.051,'sine');
      i=(i+1)%notes.length;
    };
    tick();timer=setInterval(tick,405);
  }catch{turnOff();toast(tr('Audio is unavailable in this browser.','此浏览器无法播放音频。'))}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)turnOff()});
render();
