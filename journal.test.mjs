import test from 'node:test';
import assert from 'node:assert/strict';
import {derive,seal,openVault,newJournal,newSalt,duePlans,recordDose} from './journal.mjs';
test('带口令的加密备份可恢复，错误口令或破坏密文拒绝',async()=>{
 const salt=newSalt(),key=await derive('synthetic-test',salt),data=newJournal();data.episodes.push({id:'a',symptom:'canary-private',kind:'不确定',contact:'',start:'2026-12-11T18:00Z',entered:'2026-12-11T18:00Z',ended:null,notes:[]});
 const a=await seal(data,key,salt),b=await seal(data,key,salt);
 assert.notEqual(a.iv,b.iv);assert(!JSON.stringify(a).includes('canary-private'));assert.deepEqual(await openVault(a,key),data);
 await assert.rejects(openVault(a,await derive('incorrect',salt)));
 await assert.rejects(openVault({...a,cipher:a.cipher.slice(0,-2)},key));
});
const plan={id:'plan',confirmed:true,mode:'每天固定时间',time:'08:30',start:'2026-12-01',end:'2026-12-12',dose:'原方案',name:'合成',route:'外用'};
test('按需、未确认、暂停和到期无定时任务',()=>{
 assert.deepEqual(duePlans([plan,{...plan,confirmed:false},{...plan,paused:true},{...plan,mode:'按需'}],'2026-12-12'),[plan]);assert.equal(duePlans([plan],'2026-12-13').length,0);
});
test('补记、重复点击、更正和历史快照',()=>{
 const d=newJournal(),day='2026-12-10',t=day+'T01:22:00Z';
 for(let i=0;i<2;i++)recordDose(d,plan,t,'已用',day);
 assert.equal(d.events.length,1);assert.throws(()=>recordDose(d,plan,t,'跳过',day));assert.throws(()=>recordDose(d,plan,t,'已用','2026-12-13'));
 recordDose(d,{...plan,dose:'新规格'},t,'已用','2026-12-11');assert.equal(d.events[0].dose,'原方案')
});
