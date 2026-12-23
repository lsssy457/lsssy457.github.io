'use strict';
const form=$('#profileForm'),editor=$('#editor');
const key='level-portfolio-v2';
const dbReady=new Promise((resolve,reject)=>{
  const req=indexedDB.open(key,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
});
async function localDraft(value){
  const db=await dbReady;
  return new Promise((ok,no)=>{
    const tx=db.transaction('drafts',value?'readwrite':'readonly'),store=tx.objectStore('drafts');
    const job=value?store.put(value,'level-design'):store.get('level-design');
    tx.oncomplete=()=>ok(job.result);tx.onabort=tx.onerror=()=>no(tx.error);
  });
}
// Keep previous edits and uploads, replacing retired stock assets with current project media.
function restoreDraft(d){
  const available=new Set(original.projects.flatMap(p=>[p.cover,...p.images]).filter(Boolean));
  const valid=src=>safeImg(src)&&(available.has(src)||src.startsWith('data:image/'));
  for(const k of ["portfolio","resumeSummary","education","interests","languages","additionalProject"])if(d[k]==null&&original[k]!=null)d[k]=structuredClone(original[k]);
  d.projects.forEach((q,i)=>{
    // Apply the new featured selection to older drafts, keeping uploaded art and text edits.
    const published=original.projects[i];
    if(!q.role&&published?.role)q.role=structuredClone(published.role);
    if(published?.wide && q.url===published.url && !q.wide){
      q.hidden=false;
      q.wide=true;
      if(q.images.every(src=>published.images.includes(src))){
        q.images=[...published.images];
        q.captions=structuredClone(published.captions);
      }
    }
    const keep=q.images.filter(valid);
    if(keep.length!==q.images.length)delete q.captions;
    q.images=keep;
    if(!valid(q.cover))q.cover=keep.find(src=>src.startsWith('data:'))||original.projects[i]?.cover||keep[0]||'';
    delete q.art;delete q.coverDiagram;delete q.diagrams;
  });
  return d;
}
localDraft().then(d=>{if(d&&!editor.open){profile=restoreDraft(d);render()}}).catch(()=>{});
function field(k,l,v,kind='text',full=false,required=false){
  const props=`name="${k}" ${required?'required':''}`;
  return `<label class="${full?'full':''}">${esc(l)}${kind==='long'?`<textarea ${props} rows="4">${esc(v)}</textarea>`:`<input ${props} type="${kind}" value="${esc(v)}" ${kind==='url'?'pattern="https?://.+"':''}>`}</label>`;
}
function both(key,l,v,kind='text',req=false){
  return field(key+'0',l+' · EN',v[0],kind,false,req)+field(key+'1',l+' · 中文',v[1],kind);
}
function editorContent(){
  const p=profile;
  form.innerHTML=`<h2 id="editorTitle">${tr('Edit portfolio','编辑作品集')}</h2>
    <p>${tr('Changes stay in this browser. Export a standalone HTML page to share your edits without these controls. Hidden projects are excluded.','修改只保存在当前浏览器，不会更新线上链接。导出的独立 HTML 可直接打开，不含编辑按钮或隐藏项目。')}</p>
    <div class="form-grid">
      ${both('name',tr('Name','姓名'),p.name,'text',true)}
      ${field('email',tr('Contact email','求职邮箱'),p.email,'email')}
      ${field('linkedin','LinkedIn URL',p.linkedin,'url')}
      ${field('itch','itch.io URL',p.itch,'url',true)}
    </div>
    <details style="margin-top:20px"><summary>${tr('Introduction & skills','个人介绍与技能')}</summary><div class="form-grid">
      ${both('lead',tr('Headline','首页简介'),p.lead,'long',true)}
      ${both('bio',tr('About','关于我'),p.bio,'long',true)}
      ${both('skills',tr('Skills','技能'),p.skills,'long')}
      ${both('resumeSummary',tr('Professional summary','专业能力概述'),p.resumeSummary||['',''],'long')}
      ${both('education',tr('Education','教育背景'),p.education||['',''])}
      ${both('interests',tr('Personal interests','个人兴趣'),p.interests||['',''])}
      ${both('languages',tr('Languages','语言'),p.languages||['',''])}
    </div></details>
    ${p.projects.map((q,i)=>`<details><summary>${esc(q.title)}</summary><div class="form-grid">
      <label class="full"><input type="checkbox" name="show${i}" ${q.hidden?'':'checked'}>${tr('Include in portfolio and résumé','在作品集和简历中展示')}</label>
      ${field('title'+i,tr('Project title','项目名称'),q.title,'text',false,true)}
      ${field('url'+i,tr('Project URL','作品链接'),q.url,'url')}
      ${both('meta'+i,tr('Role, genre & engine','职责、类型与引擎'),q.meta)}
      ${both('context'+i,tr('Project type','项目背景'),q.context)}
      ${both('role'+i,tr('Project role','项目职责'),q.role||['',''])}
      ${both('contribution'+i,tr('My contribution','我的工作'),q.contribution,'long',true)}
      ${q.sections.map(([a,b],j)=>both('h'+i+j,tr('Section heading','小标题'),a)+both('s'+i+j,tr('Details','详情'),b,'long')).join('')}
      <label>${tr('New cover (up to 12 MB)','更换封面（不超过 12 MB）')}<input type="file" name="cover${i}" accept="image/png,image/jpeg,image/webp"></label>
      <label>${tr('Replace screenshots (up to 4)','替换截图（最多 4 张）')}<input name="shots${i}" type="file" accept="image/png,image/jpeg,image/webp" multiple></label>
      ${q.study?`<small class="full muted">${tr('Upload the views in display order. You can choose a separate cover.','请按展示顺序上传截图，封面可单独选择。')}</small>`:''}
    </div></details>`).join('')}
    <div id="editorError" role="alert"></div>
    <div class="actions"><button type="submit" value="save" class="btn primary">${tr('Save in this browser','保存到此浏览器')}</button>
    <button type="submit" value="export" class="btn">${tr('Export HTML','导出 HTML')}</button></div>`;
}
$('#edit').onclick=()=>{editorContent();editor.showModal();editor.scrollTop=0};
form.addEventListener('invalid',e=>{const box=e.target.closest('details');if(box)box.open=true},true);
function dataURL(blob){return new Promise((ok,no)=>{let f=new FileReader();f.onload=()=>ok(f.result);f.onerror=no;f.readAsDataURL(blob)})}
async function uploaded(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12582912)throw Error(tr('Use a PNG, JPEG or WebP image up to 12 MB.','请使用不超过 12 MB 的 PNG、JPEG 或 WebP 图片。'));
  const src=await dataURL(file),img=new Image();img.src=src;await img.decode();return src;
}
async function collect(){
  const data=new FormData(form),p=structuredClone(profile);
  const val=k=>String(data.get(k)||'').trim(),pair=k=>[val(k+'0'),val(k+'1')];
  for(const k of ['name','lead','skills','bio','resumeSummary','education','interests','languages'])p[k]=pair(k);
  if(!p.languages.some(Boolean))delete p.languages;
  for(const k of ['email','linkedin','itch'])p[k]=val(k);
  if(!p.name[0]||!p.lead[0]||!p.bio[0])throw Error(tr('Complete the English name and introduction.','请补充英文姓名和个人简介。'));
  if(!p.itch&&!p.email&&!p.linkedin)throw Error(tr('Add an email or a profile link.','请填写邮箱或个人主页链接。'));
  for(const [i,q] of p.projects.entries()){
    q.hidden=!data.has('show'+i);
    q.title=val('title'+i);q.url=val('url'+i);
    for(const k of ['meta','context','contribution','role'])q[k]=pair(k+i);
    q.sections=q.sections.map((_,j)=>[pair('h'+i+j),pair('s'+i+j)]);
    const cover=data.get('cover'+i),shots=data.getAll('shots'+i).filter(f=>f.size);
    if(cover?.size)q.cover=await uploaded(cover);
    if(shots.length>4)throw Error(tr('Choose up to four screenshots per project.','每个项目最多选四张截图。'));
    if(shots.length){
      q.images=await Promise.all(shots.map(uploaded));
      if(!q.cover)q.cover=q.images[0];
      delete q.captions;delete q.trimHeaderAt;
    }
    if(!q.title||!q.contribution[0])throw Error(tr('Add a title and contribution.','请填写项目名称与职责。'));
  }
  if(!p.projects.some(q=>!q.hidden))throw Error(tr('Keep at least one project visible.','请至少展示一个项目。'));
  return p;
}
async function standalone(model){
  async function readFile(path,binary=false){
    const r=await fetch(path);if(!r.ok)throw Error('Cannot load '+path);
    return binary?dataURL(await r.blob()):r.text();
  }
  const [source,styles,script,font,license]=await Promise.all([readFile('index.html'),readFile('style.css'),readFile('portfolio.js'),readFile('media-space-grotesk.ttf',true),readFile('media-space-license.txt')]);
  const css=styles.replaceAll('media-space-grotesk.ttf',font);
  const p=structuredClone(model);
  p.projects=p.projects.filter(q=>!q.hidden);
  if(resumeSignature(p)===resumeSignature(original))
    p.pdfs=await Promise.all(['Siyi-Lyu-Resume.pdf','Siyi-Lyu-Resume-ZH.pdf'].map(path=>readFile(path,true)));
  const embed=s=>s.startsWith('media-')?readFile(s,true):s;
  for(const q of p.projects){q.cover=await embed(q.cover);q.images=await Promise.all(q.images.map(embed))}
  const doc=new DOMParser().parseFromString(source,'text/html');
  doc.querySelectorAll('script[src], link[rel="preload"],link[rel="stylesheet"],#editor,#edit').forEach(e=>e.remove());
  doc.title=p.name[0]+' · Game Design Portfolio';
  doc.querySelector('meta[name="description"]').content=p.lead[0];
  doc.querySelectorAll('[data-name]').forEach(e=>e.textContent=p.name[0]);
  const style=doc.createElement('style');style.textContent='/*'+license+'*/\n'+css;doc.head.append(style);
  doc.querySelector('#portfolio-data').textContent=JSON.stringify(p).replaceAll('<','\\u003c');
  const s=doc.createElement('script');s.textContent=script;doc.body.append(s);
  return '<!doctype html>\n'+doc.documentElement.outerHTML;
}
form.onsubmit=async e=>{
  e.preventDefault();
  const exportFile=e.submitter?.value==='export',buttons=[...form.querySelectorAll('button')];
  buttons.forEach(b=>b.disabled=true);$('#editorError').textContent='';
  try{
    const draft=await collect();
    if(exportFile){
      const file=new Blob([await standalone(draft)],{type:'text/html;charset=utf-8'});
      const a=document.createElement('a');a.download='Siyi-Lyu-Portfolio.html';a.href=URL.createObjectURL(file);
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      $('#editorError').textContent=tr('HTML exported. Save separately to keep your changes here.','HTML 已导出。如需在此浏览器保留更改，请再点击保存。');
    }else{
      try{await localDraft(draft)}catch{throw Error(tr('Local storage unavailable. Export HTML to keep a copy.','无法使用本地存储。请用导出 HTML 保存副本。'))}
      profile=draft;render();editor.close();toast(tr('Saved in this browser.','已保存到此浏览器。'));
    }
  }catch(err){$('#editorError').textContent=err.message}
  finally{buttons.forEach(b=>b.disabled=false)}
};
