// Public education only. Private plans and records are maintained separately.
export const baseline = {
  schema:1, version:1, released:'2026-12-12', reviewed:null, change:'首次整理成人公开用药资料；医学审稿待完成。',
  cards:[
    {id:'cetirizine',name:'西替利嗪',form:'口服抗组胺药',use:'用于缓解荨麻疹引起的瘙痒、风团。',risk:'可能困倦。服后犯困时不要驾车；饮酒、合用其他抗过敏药或感冒药前请核对成分。肾功能问题请先问药师。',source:'https://www.nhs.uk/medicines/cetirizine/about-cetirizine/',org:'NHS',region:'英国患者资料；国内请核对本人所持制剂说明书。'},
    {id:'loratadine',name:'氯雷他定',form:'口服抗组胺药',use:'用于缓解荨麻疹相关症状。',risk:'仍可能困倦。肝功能问题、合用其他药物时请咨询药师。不能因两个药名同时出现就自行合用。',source:'https://www.nhs.uk/medicines/loratadine/about-loratadine/',org:'NHS',region:'中国大陆另有口腔崩解片说明书范本，其他剂型请查对应说明书。',label:'https://www.nmpa.gov.cn/directory/web/nmpa/images/1672728602691034318.pdf#page=39'},
    {id:'emollient',name:'润肤剂',form:'外用基础护理',use:'用于湿疹日常保湿；选择适合自己的乳霜或软膏。',risk:'涂过润肤剂的衣物和寝具请远离明火。出现疼痛、起疱、渗液或发热时应就医。',source:'https://www.nhs.uk/conditions/atopic-eczema/',org:'NHS',region:'成人一般护理资料。'},
    {id:'hydrocortisone',name:'氢化可的松',form:'外用糖皮质激素示例',use:'部分制剂可用于湿疹炎症。由医生或药师按部位、严重程度和具体制剂核对。',risk:'脸部、眼周、皮肤褶皱、破损或感染处先咨询专业人员。同名衍生制剂的效力可不同，儿童尤其要核对。',source:'https://www.nhs.uk/medicines/hydrocortisone-for-skin/',org:'NHS',region:'英国患者资料；国内具体产品适应证、规格及处方属性须另核。'}
  ].map(card=>({...card,status:'reference',checked:'2026-12-12',expires:'2027-01-12'}))
};
export const scenes=[
 {id:'hives',title:'一片片鼓起、很痒，位置会变化',subtitle:'风团与口服常用药',intro:'成人出现类似风团、没有急救信号时，可分别了解以下常见口服选择。',cards:['cetirizine','loratadine'],help:'首次不明皮疹、反复不缓解、范围扩大或伴发热不适，请联系医生。',url:'https://www.nhs.uk/conditions/hives/'},
 {id:'eczema',title:'局部干燥、脱屑，反复红痒',subtitle:'湿疹护理与外用药',intro:'已经确诊湿疹，可查看日常保湿与抗炎治疗的区别。首次出现或不能确定原因，先咨询医生。',cards:['emollient','hydrocortisone'],help:'疼痛加重、起疱、渗液结痂或发热，请尽快就医评估感染。',url:'https://www.nhs.uk/conditions/atopic-eczema/'},
 {id:'infection',title:'皮肤疼痛、渗液、结痂或发热',subtitle:'尽快就医评估感染',intro:'请尽快联系医生，说明何时加重、是否发热，以及已经用过什么。',cards:[],help:'不要只根据这些表现自行选择抗生素或激素复方。',url:'https://www.nhs.uk/conditions/atopic-eczema/'},
 {id:'medicine',title:'用了新药后起疹，或出现大片水疱',subtitle:'查看就医建议',intro:'请及时联系医生，带上药盒和开始用药的时间。大面积起疱、脱皮或累及眼口黏膜时立即急诊。',cards:[],help:'不要再次接触可疑药物来测试反应。若呼吸困难、喉紧或快晕倒，立即呼叫急救。',url:'https://www.nhs.uk/conditions/stevens-johnson-syndrome/'},
 {id:'unsure',title:'说不清，或有几种表现',subtitle:'先判断下一步',intro:'留意呼吸、吞咽和意识变化。没有紧急表现时，记下出现时间、部位与近期用药，请医生或药师帮助判断。',cards:[],help:'儿童、孕期或哺乳期、老人合并用药，应带上药盒核对具体制剂，不套用成人用法。',url:'https://www.nhs.uk/conditions/hives/'}
];
const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().startsWith(s);
const link=s=>{try{const u=new URL(s);return u.protocol==='https:'&&['www.nhs.uk','www.nmpa.gov.cn','www.nhc.gov.cn'].includes(u.host)&&!u.username&&!u.password}catch{return false}};
export function validate(pack) {
 if(pack?.schema!==1||!Number.isSafeInteger(pack.version)||pack.version<1||!date(pack.released)||typeof pack.change!=='string'||!(pack.reviewed===null||date(pack.reviewed))||!Array.isArray(pack.cards)||pack.cards.length>100)throw Error('资料包无效');
 const ids=new Set();
 for(const c of pack.cards){
 if(!/^[a-z][a-z0-9-]{0,64}$/.test(c.id)||ids.has(c.id)||!['reference','approved','withdrawn','draft'].includes(c.status)||!link(c.source)||c.label&&!link(c.label)||!date(c.checked)||!date(c.expires)||['name','form','risk','use','org','region'].some(k=>typeof c[k]!=='string'||!c[k]||c[k].length>1500))throw Error('条目无效');
 if(c.status==='approved'&&(!pack.reviewed||typeof c.reviewRef!=='string'||!c.reviewRef.trim()))throw Error('缺少医学审核凭据');
 if(c.status==='reference'&&!baseline.cards.some(original=>JSON.stringify(original)===JSON.stringify(c)))throw Error('变更条目须医学复核');
 ids.add(c.id);
 }return pack
}
export function publicCards(pack,scene,today){
 return pack.cards.filter(c=>(scene.cards.includes(c.id)||c.scene===scene.id)&&['reference','approved'].includes(c.status)&&c.expires>=today);
}
