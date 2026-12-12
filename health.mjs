import {newJournal,keyName,derive,newSalt,seal,openVault,localDay,duePlans,recordDose} from './journal.mjs';
const panel=document.querySelector('#journalPanel'), digest=document.querySelector('#healthDigest');
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const options=values=>values.map(v=>'<option>'+escape(v)+'</option>').join('');
const button=(label,act,id='')=>'<button type="button" data-health="'+act+'" data-id="'+escape(id)+'">'+label+'</button>';
const field=(label,name,type='text',required=true,value='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(required?'required':'')+' maxlength="180" value="'+escape(value)+'"></label>';
const select=(label,name,values)=>'<label>'+label+'<select name="'+name+'">'+options(values)+'</select></label>';
const nowLocal=()=>localDay()+'T'+new Date().toTimeString().slice(0,5);
let data=null,key=null,salt='',previous=null,tab='症状',busy=false,notice='',summary='';
function stored(){return localStorage.getItem(keyName)}
function reset(){key=null;data=null;previous=null;summary='';notice='';paint()}
function dateText(v){return new Date(v).toLocaleString('zh-CN',{hour12:false})}
function paint(){
 let body='';
 const title=document.querySelector('#homeTask'),action=document.querySelector('#homeAction');
 title.textContent='今天没有已安排的照护事项';action.textContent='查过敏与用药';action.dataset.go='skin';delete action.dataset.journalTab;
 if(!data){
 let exists=false;try{exists=!!stored()}catch{}
 body='<section><h2>'+ (exists?'解锁健康档案':'建立本机健康档案')+'</h2><p>症状和药单使用口令加密。忘记口令无法找回。经期参考日期沿用原来的本机设置。</p><form id="unlock">'+field('档案口令'+(exists?'':'（至少 8 个字符）'),'password','password')+(exists?'':field('再输入一次','confirm','password'))+'<button> '+(exists?'解锁':'建立档案')+'</button></form></section>'+backupImport();
 if(exists)title.textContent='私人待办已锁定';
 digest.innerHTML=exists?'<button class="home-link" data-go="journal">解锁查看私人待办</button>':'';
 }else{
 let active=data.episodes.filter(x=>!x.ended),due=duePlans(data.plans).filter(p=>!data.events.some(e=>e.planId===p.id&&e.day===localDay()&&e.status!=='稍后处理'));
 const next=due.sort((a,b)=>a.time.localeCompare(b.time))[0];
 if(next||active.length){
 title.textContent=next?'今日原方案 · '+next.time:'继续上次不适记录';
 const last=next&&data.events.filter(e=>e.planId===next.id).sort((a,b)=>b.stamp.localeCompare(a.stamp))[0];
 digest.textContent=last?'最近记录：'+dateText(last.stamp)+' · '+last.status:next?'今天还有 '+due.length+' 项计划待核对。':'上次记录：'+dateText(active.at(-1).start);
 action.textContent=next?'查看原方案用法':'继续记录';action.dataset.go='journal';action.dataset.journalTab=next?'用药':'症状';
 }else digest.textContent='';
 body='<p>'+escape(digest.textContent)+'</p>'+['症状','用药','档案'].map(t=>button(t===tab?'● '+t:t,'tab',t)).join('')+button('锁定','lock');
 if(tab==='症状')body+=episodes();
 if(tab==='用药')body+=plans();
 if(tab==='档案')body+=archive();
 }
 panel.innerHTML=(notice?'<p role="status" id="healthFeedback">'+escape(notice)+'</p>':'')+body;
}
function episodes(){
 return '<details '+(data.episodes.length?'':'open')+'><summary>记一次不适</summary><form id="episode">'+select('这次的情况','kind',['不确定','风团或疑似荨麻疹','干痒或湿疹护理','医生已诊断的荨麻疹','医生已诊断的湿疹','其他'])+field('实际开始时间','start','datetime-local',true,nowLocal())+field('部位与表现（可选）','symptom','text',false)+field('发作前接触过什么（可选）','contact','text',false)+'<button>保存本次记录</button></form></details>'+
 [...data.episodes].reverse().map(x=>'<section><h3>'+escape(x.kind)+'</h3><small>'+escape(dateText(x.start))+' · '+(x.ended?'已结束':'进行中')+'</small><p>'+escape(x.symptom)+'</p>'+(x.contact?'<p>发作前接触过：'+escape(x.contact)+'</p>':'')+x.notes.map(n=>'<p>'+escape(dateText(n.at))+' · '+escape(n.text)+'</p>').join('')+(!x.ended?'<form data-note="'+x.id+'">'+field('变化或采取的措施','note')+'<button>追加变化</button></form>'+button('结束本次','end',x.id):button('重新打开','reopen',x.id))+button('纠正表现','correct',x.id)+button('删除本次','deleteEpisode',x.id)+'</section>').join('');
}
function plans(){
 return '<p>只照录已有医嘱、药师确认或适用说明书。复杂用法保留原文待核。</p><details><summary>添加已有方案</summary><form id="plan">'+field('药品原名','name')+field('规格与剂型','spec')+select('给药途径','route',['口服','外用','其他'])+field('外用部位（外用必填）','site','text',false)+field('原方案每次用量和单位','dose')+select('执行方式','mode',['仅保存原文待核','每天固定时间','按需'])+field('固定时间（定时必填）','time','time',false)+field('开始日期','start','date',true,localDay())+field('结束日期（可选）','end','date',false)+field('方案来源与用法原文','source')+'<label><input type="checkbox" name="confirmed">我已核对药名、规格、用量、部位及适用日期</label><button>保存方案</button></form></details>'+
 data.plans.map(p=>'<section><h3>'+escape(p.name)+'</h3><p>'+escape([p.spec,p.route,p.site,p.dose,p.mode,p.time].filter(Boolean).join(' · '))+'</p><small>'+escape(p.start+' 起 · '+(p.end||'结束日未填')+' · 核对 '+p.checked)+'</small><p>'+escape(p.source)+'</p>'+
 (p.paused?'已停止':p.confirmed?'<details><summary>记录实际执行</summary><form data-dose="'+p.id+'">'+field('实际记录时间（可补记）','stamp','datetime-local',true,nowLocal())+select('结果','status',['已用','跳过','记不清','稍后处理'])+'<button>确认记录</button></form></details>':'待核实')+
 (!p.paused?button('停止未来任务','pause',p.id):'')+'</section>').join('')+
 '<h3>执行记录</h3>'+[...data.events].sort((a,b)=>b.stamp.localeCompare(a.stamp)).map(e=>'<p>'+escape(dateText(e.stamp)+' · '+e.name+' · '+e.dose+' · '+e.status)+button('撤销此条','undoDose',e.id)+'</p>').join('')+
 '<small>提醒只在应用内显示。需要锁屏提醒时，可在 iPhone「提醒事项」中手动创建通用标题“照护提醒”，设置后检查时间及通知权限。漏记或漏服时请核对原方案或咨询药师。</small>';
}
function backupImport(){
 return '<details><summary>从加密备份恢复</summary><form id="restoreVault"><label>选择安伴健康档案<input type="file" name="file" accept=".json" required></label>'+field('备份口令','password','password')+'<button>预览恢复内容</button></form></details>';
}
function archive(){return '<form id="summary">'+field('摘要开始日期','from','date',true,localDay())+field('摘要结束日期','to','date',true,localDay())+select('包含内容','scope',['症状和用药','仅症状','仅用药'])+'<button>预览就诊摘要</button></form>'+(summary?'<pre>'+escape(summary)+'</pre>'+button('复制此摘要','copy'):'')+'<p>备份含全部皮肤和用药记录，恢复需要原口令。经期设置可在“我的”单独备份。</p>'+button('导出加密备份','export')+backupImport()+button('删除皮肤和用药档案','erase');}
async function change(edit){
 const next=structuredClone(data);edit(next);
 const raw=JSON.stringify(await seal(next,key,salt));
 const save=()=>{if(stored()!==previous)throw Error('另一页面已修改档案，请锁定并重新打开。');localStorage.setItem(keyName,raw)};
 if(navigator.locks)await navigator.locks.request(keyName,save);else save();
 previous=raw;data=next;summary='';notice='已保存';paint();
}
function errorText(e){return e.name==='OperationError'?'口令有误或文件损坏，原档案已保留。':e.name==='QuotaExceededError'?'本机空间不足，未保存。':e.message||'操作未完成。'}
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){notice=errorText(e);let status=panel.querySelector('#healthFeedback');if(!status){status=document.createElement('p');status.id='healthFeedback';status.setAttribute('role','status');panel.prepend(status)}status.textContent=notice}finally{busy=false;if(document.hidden&&data)reset()}}
panel.onsubmit=e=>{e.preventDefault();const f=e.target,values=new FormData(f),v=Object.fromEntries(values);
 run(async()=>{
 if(f.id==='unlock'){
 const raw=stored(),box=raw&&JSON.parse(raw);
 if(!raw&&(v.password.length<8||v.password!==v.confirm))throw Error('请输入至少 8 个字符，且两次一致的口令。');
 const s=box?.salt||newSalt(),k=await derive(v.password,s),next=box?await openVault(box,k):newJournal();
 if(!box){const encoded=JSON.stringify(await seal(next,k,s));if(stored()!==raw)throw Error('已有新档案，请重新打开');localStorage.setItem(keyName,encoded);previous=encoded}else previous=raw;
 key=k;salt=s;data=next;notice='';paint();return;
 }
 if(f.id==='restoreVault'){
 if(v.file.size>6500000)throw Error('文件过大');let box=JSON.parse(await v.file.text());const k=await derive(v.password,box.salt),next=await openVault(box,k);
 if(!confirm('备份有 '+next.episodes.length+' 次不适、'+next.plans.length+' 个方案、'+next.events.length+' 条执行记录。覆盖本机皮肤及用药档案？'))return;
 const raw=JSON.stringify(box);localStorage.setItem(keyName,raw);previous=raw;salt=box.salt;key=k;data=next;notice='已恢复';paint();return;
 }
 if(!data)return;
 if(f.id==='episode'){if(new Date(v.start)>new Date())throw Error('开始时间不能在未来');return change(d=>d.episodes.push({...v,start:new Date(v.start).toISOString(),id:crypto.randomUUID(),entered:new Date().toISOString(),notes:[],ended:null}))}
 if(f.dataset.note)return change(d=>d.episodes.find(x=>x.id===f.dataset.note).notes.push({at:new Date().toISOString(),text:v.note}));
 if(f.id==='plan'){
 if(v.end&&v.end<v.start)throw Error('结束日期早于开始日期');
 if(v.route==='外用'&&!v.site.trim()||v.mode==='每天固定时间'&&!v.time)throw Error('请补全外用部位或定时时间');
 const confirmed=v.confirmed==='on'&&v.mode!=='仅保存原文待核';
 return change(d=>d.plans.push({...v,id:crypto.randomUUID(),confirmed,paused:false,checked:localDay()}))
 }
 if(f.dataset.dose){const stamp=new Date(v.stamp);if(stamp>new Date())throw Error('不能记录未来执行');return change(d=>recordDose(d,d.plans.find(x=>x.id===f.dataset.dose),stamp.toISOString(),v.status))}
 if(f.id==='summary'){
 if(v.to<v.from)throw Error('日期范围有误');const within=t=>localDay(new Date(t))>=v.from&&localDay(new Date(t))<=v.to;
 let lines=[v.from+' 至 '+v.to+' · 本人记录'];
 if(v.scope!=='仅用药')for(const x of data.episodes){if(within(x.start))lines.push(dateText(x.start)+' '+x.kind+' '+x.symptom+' '+x.contact);for(const n of x.notes)if(within(n.at))lines.push(dateText(n.at)+' '+x.kind+' '+n.text)}
 if(v.scope!=='仅症状')for(const x of data.events)if(within(x.stamp))lines.push(dateText(x.stamp)+' '+x.name+' '+x.dose+' '+x.status);
 summary=lines.length>1?lines.join('\n'):'该时段没有所选记录。';paint()
 }
 })};
panel.onclick=e=>{let b=e.target.closest('[data-health]');if(!b)return;const {health:a,id}=b.dataset;run(async()=>{
 if(a==='tab'){tab=id;summary='';notice='';return paint()}if(a==='lock')return reset();
 if(a==='copy'){await navigator.clipboard.writeText(summary);notice='已复制到系统剪贴板';return paint()}
 if(a==='export'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([previous],{type:'application/json'}));link.download='安伴-加密档案.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return}
 if(!confirm('确认此次修改？'))return;
 if(a==='erase'){localStorage.removeItem(keyName);return reset()}
 if(a==='correct'){const text=prompt('纠正部位与表现',data.episodes.find(x=>x.id===id).symptom);if(text!==null)await change(d=>d.episodes.find(x=>x.id===id).symptom=text.slice(0,180));return}
 await change(d=>{if(a==='end'||a==='reopen')d.episodes.find(x=>x.id===id).ended=a==='end'?new Date().toISOString():null;
 if(a==='deleteEpisode')d.episodes=d.episodes.filter(x=>x.id!==id);
 if(a==='pause')d.plans.find(x=>x.id===id).paused=true;
 if(a==='undoDose')d.events=d.events.filter(x=>x.id!==id)})
 })};
window.addEventListener('storage',e=>{if(e.key===keyName)reset()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&data&&!busy)reset()});
const region=document.querySelector('#region'),skinToggle=document.querySelector('#skinEnabled');
function preferences(){
 document.querySelector('.sos-call').hidden=region.value!=='中国大陆';
 document.querySelector('#skinToday').hidden=!skinToggle.checked;
}
try{region.value=localStorage.getItem('yueban.region')||'中国大陆';skinToggle.checked=localStorage.getItem('yueban.skinHome')!=='off'}catch{}
preferences();
for(const control of [region,skinToggle])control.onchange=()=>{preferences();try{localStorage.setItem('yueban.region',region.value);localStorage.setItem('yueban.skinHome',skinToggle.checked?'on':'off')}catch{}};

paint();

document.addEventListener('click',e=>{const to=e.target.closest('[data-journal-tab]');if(to){tab=to.dataset.journalTab;paint()}});
