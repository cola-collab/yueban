const encoder = new TextEncoder();
const pack = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
function unpack(text) {
  if (typeof text !== 'string' || !/^(?:[a-f0-9]{2})+$/.test(text)) throw Error('档案格式错误');
  return Uint8Array.from(text.match(/../g), pair => parseInt(pair,16));
}
export const newJournal = () => ({version:1,episodes:[],plans:[],events:[]});
export const keyName = 'yueban.health.encrypted.v1';
export async function derive(password,salt) {
  const material = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:unpack(salt),iterations:310000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export const newSalt = () => pack(crypto.getRandomValues(new Uint8Array(16)));
export async function seal(data,key,salt) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(data)));
  return {type:'anban-health-1',salt,iv:pack(iv),cipher:pack(cipher)};
}
export async function openVault(box,key) {
  if(box.type!=='anban-health-1'||box.salt?.length!==32||box.iv?.length!==24||box.cipher?.length>6000000)throw Error('备份格式错误');
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(box.iv)},key,unpack(box.cipher));
  const data=JSON.parse(new TextDecoder().decode(plain));
  return validateJournal(data);
}
export const localDay = (date=new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
export function duePlans(plans,day=localDay()) {
  return plans.filter(p=>p.confirmed&&!p.paused&&p.mode==='每天固定时间'&&p.start<=day&&(!p.end||p.end>=day));
}
export function recordDose(data,plan,stamp,status,day=localDay(new Date(stamp))) {
  if(!plan.confirmed||plan.paused||day<plan.start||plan.end&&day>plan.end)throw Error('此日不在有效方案内');
  const scheduled=plan.mode==='每天固定时间';
  const id=[plan.id,scheduled?day:stamp,scheduled?plan.time:'按需'].join('/');
  const prior=data.events.find(x=>x.id===id);
  if(prior&&prior.status===status)return;
  if(prior)throw Error('请先撤销此条记录，再更正。');
  data.events.push({id,planId:plan.id,stamp,day,status,name:plan.name,dose:plan.dose,route:plan.route});
}
function safeFields(row,fields){
  return fields.every(k=>typeof row[k]==='string'&&row[k].length<=2000);
}
function timestamp(value){return typeof value==='string'&&Number.isFinite(Date.parse(value))}
export function validateJournal(d){
  const uuid=id=>typeof id==='string'&&/^[a-z0-9-]{1,64}$/i.test(id);
  const unique=rows=>new Set(rows.map(x=>x.id)).size===rows.length;
  if(!d||d.version!==1||!['episodes','plans','events'].every(k=>Array.isArray(d[k])&&d[k].length<=20000&&d[k].every(x=>x&&typeof x==='object')&&unique(d[k])))throw Error('备份结构不完整');
  for(const x of d.episodes){
    if(!uuid(x.id)||!safeFields(x,['kind','symptom','contact'])||!timestamp(x.start)||!timestamp(x.entered)||x.ended!==null&&!timestamp(x.ended)||!Array.isArray(x.notes)||!x.notes.every(n=>n&&timestamp(n.at)&&safeFields(n,['text'])))throw Error('症状记录损坏');
  }
  for(const x of d.plans){
    if(!uuid(x.id)||!safeFields(x,['name','spec','site','dose','route','mode','time','start','end','source','checked'])||!['按需','每天固定时间','仅保存原文待核'].includes(x.mode)||typeof x.confirmed!=='boolean'||typeof x.paused!=='boolean'||x.confirmed&&x.mode==='每天固定时间'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))throw Error('用药方案损坏');
  }
  for(const x of d.events){
    if(!safeFields(x,['id','name','dose','route','status','day'])||!d.plans.some(p=>p.id===x.planId)||!timestamp(x.stamp)||!['已用','跳过','记不清','稍后处理'].includes(x.status))throw Error('执行记录损坏');
  }
  return d;
}
