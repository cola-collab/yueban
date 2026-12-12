import {baseline,scenes,validate,publicCards} from './guide-library.mjs';
import {localDay} from './journal.mjs';
const menu=document.querySelector('#symptoms'),answer=document.querySelector('#answer'),status=document.querySelector('#guideStatus');
const key='yueban.public-guide.v1';
let pack=baseline,selected=null,sync='等待检查',busy=false;
function element(tag,text,cls){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el}
function reference(text,url){const a=element('a',text);a.href=url;a.target='_blank';a.rel='noreferrer';return a}
function button(text,fn){const b=element('button',text,'guide-option');b.type='button';b.onclick=fn;return b}
function choose(scene,focus=true){
 selected=scene;menu.hidden=!!scene;answer.hidden=!scene;answer.replaceChildren();
 if(!scene)return;
 const title=element('h2',scene.subtitle);title.tabIndex=-1;
 answer.append(button('‹ 重新选择表现',()=>{choose(null);menu.querySelector('button')?.focus()}),title,element('p',scene.intro));
 const cards=publicCards(pack,scene,localDay());
 if(scene.cards.length&&!cards.length)answer.append(element('p','本场景的药物资料待复核，请携带具体药盒咨询药师。'));
 for(const card of cards){
 const box=element('details','', 'drug'),heading=element('summary',card.name+' · '+card.form);
 box.append(heading,element('p',card.use),element('p',card.risk),element('p',card.region),reference(card.org+' · 原始资料',card.source));
 if(card.label)box.append(reference('国家药监局 · 对应剂型说明书',card.label));
 box.append(element('small','来源核对 '+card.checked+' · '+(card.status==='approved'?'已审资料':'公开科普，待医学审核')));answer.append(box);
 }
 answer.append(element('p',scene.help,'consult'),reference('查看就医依据',scene.url));
 if(cards.length)answer.append(element('p','儿童、孕哺期、老人合并用药或正在服感冒药，请先让医生或药师核对。个人剂量以已确认的方案及对应说明书为准。','source-note'));
 if(focus)title.focus();
}
for(const scene of scenes){
 const b=button(scene.title,()=>choose(scene));b.append(element('small',scene.subtitle+' →'));menu.append(b)
}
document.querySelector('#skinUrgent').onclick=()=>document.querySelector('#emergency').showModal();
function showStatus(){status.textContent=(navigator.onLine?sync:'离线 · 使用已保存资料')+' · 资料包 '+pack.released+' · '+(pack.reviewed?'医学复核 '+pack.reviewed:'尚无专业医学审稿记录')+'。'+pack.change}
function adopt(next){validate(next);if(next.version<=pack.version)return;pack=next;choose(selected,false)}
try{const saved=JSON.parse(localStorage.getItem(key));if(saved)adopt(saved)}catch{}
async function check(){
 if(busy||document.hidden)return;busy=true;
 try{
 const opts={cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)};
 const manifest=await fetch('./guide-version.json',opts).then(r=>{if(!r.ok)throw Error();return r.json()});
 if(!Number.isSafeInteger(manifest.version)||manifest.version<pack.version||!/^[a-f0-9]{64}$/.test(manifest.sha256))throw Error();
 const result=await fetch('./guide-feed.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!result.ok)throw Error();const raw=await result.text();if(raw.length>300000)throw Error();
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==manifest.sha256)throw Error();
 const next=validate(JSON.parse(raw));if(next.version!==manifest.version)throw Error();if(next.version<pack.version)throw Error();
 if(next.version>pack.version){adopt(next);try{localStorage.setItem(key,raw)}catch{}}
 sync='资料同步于 '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
 }catch{sync='同步暂不可用，使用已保存资料'}finally{busy=false;showStatus()}
}
showStatus();check();window.addEventListener('online',check);window.addEventListener('offline',showStatus);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){choose(selected,false);check()}});
let renderedDay=localDay();setInterval(()=>{if(renderedDay!==localDay()){renderedDay=localDay();choose(selected,false)}check()},300000);
