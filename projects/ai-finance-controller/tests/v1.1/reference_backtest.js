function run(){
let seed=20261203;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const members=["M1","M2","M3","M4","M5"], months=Array.from({length:12},(_,i)=>i===0?"2025-12":"2026-"+String(i).padStart(2,"0")), categories=["food","transport","utilities","leisure","other"];
const days=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate();
const tx=[],plans=[],commitments=[];
function add(m,d,u,c,a,type="expense",extra={}){let id="S"+(tx.length+1);let date=m+"-"+String(d).padStart(2,"0");const channel=extra.channel||"bank";tx.push({id,family_id:"F1",member_id:u,account_id:u+"-"+channel,source_system:"synthetic-"+channel,external_id:id,date,known_at:date,category_id:c,amount_minor:a,type,status:"confirmed",...extra});}
for(let mi=0;mi<12;mi++){let m=months[mi],n=days(m);for(let j=0;j<5;j++){let u=members[j];const daily={food:70000+j*6000,transport:26000+j*3000,leisure:18000+j*3000,other:13000+j*2000};let fixed=(mi===0||mi<=3||mi>=10?850000:450000)+j*30000;
for(const c of categories)plans.push({month:m,member_id:u,category_id:c,amount_minor:c==="utilities"?fixed:Math.round(daily[c]*n*1.08)});
commitments.push({id:m+"-"+u+"-U",month:m,member_id:u,category_id:"utilities",amount_minor:fixed,known_at:m+"-01",due_date:m+"-25"});
add(m,25,u,"utilities",fixed,"expense",{commitment_id:m+"-"+u+"-U"});
add(m,3,u,null,6500000+j*500000,"income");
for(let d=1;d<=n;d++)for(const c of Object.keys(daily)){let factor=1;if(mi===4&&d>20)factor=1.3;if((mi===6||mi===7)&&c==="leisure")factor=1.6;if(mi===9&&c==="other"&&d>20)factor=1.25;add(m,d,u,c,Math.round(daily[c]*factor*(0.8+0.4*rnd())),"expense",{channel:(d+j)%4===0?"cash":"bank"});}
if(mi===8&&j===2)add(m,26,u,"other",4500000,"expense",{event:"unexpected_repair"});
}
add(m,10,"M1",null,200000,"transfer_out",{transfer_pair_id:m+"-P",counterparty_member_id:"M2"});add(m,10,"M2",null,200000,"transfer_in",{transfer_pair_id:m+"-P",counterparty_member_id:"M1"});
}
const key=t=>[t.family_id,t.member_id,t.account_id,t.source_system,t.external_id].join("/");
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
function normalize(rows,allowed){const seen=new Map(),conflicts=new Set();for(const t of rows){if(t.family_id!=="F1"||!allowed.includes(t.member_id)||!t.account_id.startsWith(t.member_id+"-"))throw Error("scope");const k=key(t);if(seen.has(k)&&JSON.stringify(seen.get(k))!==JSON.stringify(t))conflicts.add(k);else if(!seen.has(k))seen.set(k,t)}return [...seen].filter(([k])=>!conflicts.has(k)).map(([,v])=>v)}
function scoped(rows,allowed){return normalize(rows.filter(t=>allowed.includes(t.member_id)),allowed)}
const net=t=>t.type==="expense"?t.amount_minor:t.type==="refund"?-t.amount_minor:0;
function actual(rows,c){return sum(rows.filter(t=>t.category_id===c&&t.status==="confirmed"),net)}
function report(m,cutoff,allowed,coverage){const rows=scoped(tx.filter(t=>t.date.startsWith(m)&&t.date<=cutoff&&t.known_at<=cutoff&&t.date<=coverage[t.member_id]),allowed);const complete=allowed.every(u=>coverage[u]>=cutoff);return {status:complete?"ok":"partial",rows:categories.map(c=>({category_id:c,plan_minor:sum(plans.filter(p=>p.month===m&&allowed.includes(p.member_id)&&p.category_id===c),p=>p.amount_minor),actual_minor:actual(rows,c)}))}}
function forecast(m,cutoff,allowed,coverage){let r=report(m,cutoff,allowed,coverage);if(r.status!=="ok")return {status:"blocked",base:null};let elapsed=+cutoff.slice(-2),remain=days(m)-elapsed;
return {status:"ok",rows:r.rows.map(x=>{let fixed=x.category_id==="utilities"?sum(commitments.filter(k=>k.month===m&&allowed.includes(k.member_id)&&k.known_at<=cutoff&&k.due_date>cutoff),k=>k.amount_minor):0;let variable=x.category_id==="utilities"?0:x.actual_minor/elapsed*remain;return {...x,low:Math.round(x.actual_minor+fixed+variable*.8),base:Math.round(x.actual_minor+fixed+variable),high:Math.round(x.actual_minor+fixed+variable*1.2)}})}}
const full=(cutoff)=>Object.fromEntries(members.map(u=>[u,cutoff]));
const backtest=[];for(const m of months){const cut=m+"-20",end=m+"-"+days(m),pred=forecast(m,cut,members,full(cut));const frozen=JSON.parse(JSON.stringify(pred));const truth=report(m,end,members,full(end));for(const x of frozen.rows){const y=truth.rows.find(z=>z.category_id===x.category_id);backtest.push({month:m,as_of:cut,category_id:x.category_id,plan:x.plan_minor,observed:x.actual_minor,low:x.low,base:x.base,high:x.high,actual:y.actual_minor,error:x.base-y.actual_minor})}}
const metrics=rows=>({n:rows.length,wape_pct:100*sum(rows,x=>Math.abs(x.error))/sum(rows,x=>Math.abs(x.actual)),mae_minor:sum(rows,x=>Math.abs(x.error))/rows.length,bias_pct:100*sum(rows,x=>x.error)/sum(rows,x=>Math.abs(x.actual)),interval_coverage_pct:100*rows.filter(x=>x.low<=x.actual&&x.actual<=x.high).length/rows.length,overrun_actual:rows.filter(x=>x.actual>x.plan).length,overrun_detected:rows.filter(x=>x.actual>x.plan&&x.base>x.plan).length});
const monthly=months.map(m=>{const r=backtest.filter(x=>x.month===m);return {month:m,plan:sum(r,x=>x.plan),observed:sum(r,x=>x.observed),base:sum(r,x=>x.base),actual:sum(r,x=>x.actual),...metrics(r)}});
const checks=[];function check(id,name,pass){checks.push({id,name,pass:!!pass})}
let m=months[0],cut=m+"-20",cov=full(cut),rows=tx.filter(t=>t.date.startsWith(m)),f=forecast(m,cut,members,cov);
check("T10","stable family forecast WAPE <=15%",metrics(backtest.filter(x=>x.month===m)).wape_pct<=15);
check("T11","late growth raises actual vs forecast",monthly[4].actual>monthly[4].base);
check("T12","known seasonal utility commitment accurately forecast",backtest.filter(x=>x.category_id==="utilities").every(x=>x.base===x.actual));
check("T13","unknown repair outside forecast is not fabricated",backtest.find(x=>x.month===months[8]&&x.category_id==="other").actual>backtest.find(x=>x.month===months[8]&&x.category_id==="other").high);
check("T14","family sum equals personal totals",categories.every(c=>actual(scoped(rows,members),c)===sum(members,u=>actual(scoped(rows,[u]),c))));
check("T14","matched transfer excluded from consumption",sum(rows.filter(t=>t.transfer_pair_id),net)===0);
check("T14","duplicate import idempotent",normalize([...rows,rows[0]],members).length===rows.length);
let foreign={...rows[0],member_id:"M2",account_id:"M2-bank"};check("T14","same external id across members not merged",normalize([rows[0],foreign],members).length===2);
let denied=false;try{normalize([foreign],["M1"])}catch(e){denied=true}check("T14","reject foreign row in personal import",denied);
check("T14","consent-filtered scope only",scoped(rows,["M1"]).every(t=>t.member_id==="M1"));
check("T15","stale member blocks full forecast",forecast(m,cut,members,{...cov,M5:m+"-15"}).status==="blocked");
check("T15","stale member yields partial report",report(m,cut,members,{...cov,M5:m+"-15"}).status==="partial");
check("T16","60 category-month predictions",backtest.length===60);
check("T16","all scenario bounds ordered",backtest.every(x=>x.low<=x.base&&x.base<=x.high));
check("T16","cutoff inputs exclude future transactions",months.every(m=>{let cut=m+"-20";return categories.every(c=>report(m,cut,members,full(cut)).rows.find(x=>x.category_id===c).actual_minor===sum(tx.filter(t=>t.date.startsWith(m)&&t.date<=cut&&t.known_at<=cut&&t.category_id===c),net))}));
check("T16","standard months WAPE <=15%",metrics(backtest.filter(x=>![months[4],months[8],months[9]].includes(x.month))).wape_pct<=15);
check("T16","all actual overruns detected",metrics(backtest).overrun_actual===metrics(backtest).overrun_detected);
return {dataset:{synthetic:true,seed:20261203,members,months,categories,transactions:tx,plans,commitments},results:{method:"Executed deterministic JS reference implementation, not LLM; category-month WAPE; cutoff day 20",counts:{transactions:tx.length,plans:plans.length,commitments:commitments.length},metrics:metrics(backtest),standard_metrics:metrics(backtest.filter(x=>![months[4],months[8],months[9]].includes(x.month))),monthly,backtest,checks,passed:checks.filter(x=>x.pass).length,total:checks.length}};
}

// Node.js: node reference_backtest.js
if (typeof require !== 'undefined' && require.main === module) {const fs=require('fs');const r=run();fs.writeFileSync('synthetic_dataset.json',JSON.stringify(r.dataset));fs.writeFileSync('backtest_results.json',JSON.stringify(r.results,null,2));console.log(JSON.stringify(r.results.metrics));}
