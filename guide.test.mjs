import test from 'node:test';
import assert from 'node:assert/strict';
import {baseline,scenes,validate,publicCards} from './guide-library.mjs';
test('初始资料、适用场景和过期处理',()=>{
 validate(baseline);assert.equal(publicCards(baseline,scenes[0],'2026-12-12').length,2);assert.equal(publicCards(baseline,scenes[0],'2027-02-01').length,0);
 for(const scene of scenes.slice(2))assert.deepEqual(publicCards(baseline,scene,'2026-12-12'),[]);
});
test('适应证变动仅经审核可见，紧急撤回立即隐藏',()=>{
 const pack=structuredClone(baseline);pack.version++;let card=pack.cards[0];card.use='合成适应证变更';
 assert.throws(()=>validate(pack));card.status='draft';validate(pack);assert(!publicCards(pack,scenes[0],'2026-12-12').includes(card));
 card.status='approved';assert.throws(()=>validate(pack));pack.reviewed='2026-12-12';card.reviewRef='fixture-review';validate(pack);assert(publicCards(pack,scenes[0],'2026-12-12').includes(card));
 card.status='withdrawn';validate(pack);assert(!publicCards(pack,scenes[0],'2026-12-12').includes(card));
});
