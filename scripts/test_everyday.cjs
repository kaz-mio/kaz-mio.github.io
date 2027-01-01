'use strict';
const assert=require('node:assert/strict');
const coin=require('../assets/change-plan.js');
const dates=require('../assets/last-pickup-plan.js');
const {values,total,solve}=coin;
const wallet=coins=>values.map(v=>coins.filter(c=>c===v).length);
let n=0;
function example(price,have,unit,need,expect,back) {
  const {best}=solve(price,wallet(have),unit,need);
  assert.equal(best.paid,expect);assert.deepStrictEqual(best.take,wallet(back));
}
example(750,[1000,50],100,3,1050,[100,100,100]);
example(680,[1000,100,50,10,10,10],500,1,1180,[500]);
example(467,[500,5,1,1],10,4,507,[10,10,10,10]);
example(500,[500,100,100,100],100,3,500,[]);
assert.equal(solve(300,wallet([50]),5,1).short,250);
assert.deepStrictEqual(coin.change(2999),wallet([1000,1000,500,100,100,100,100,50,10,10,10,10,5,1,1,1,1]));
for(const bill of [0,-4,1.2,100000,NaN]) assert.throws(()=>solve(bill,wallet([500]),50,1));
assert.throws(()=>solve(333,[3],1,1));assert.throws(()=>solve(333,wallet([1000]),3,1));
assert.throws(()=>solve(333,wallet([1000]),10,0));
assert.throws(()=>solve(333,Array(10).fill(21),10,1));
function crossCheck(price,have,unit,need){
 const w=wallet(have),ti=values.indexOf(unit);
 const out=solve(price,w,unit,need);
 if(total(w)<price){assert.equal(out.short,price-total(w));return;}
 let expected;
 for(let i=1;i<1<<have.length;i++){
  const offered=have.filter((_,k)=>(i>>k)&1);
  const t=offered.reduce((a,b)=>a+b,0);
  if(t<price || t-price>=10000) continue;
  const change=t-price;
  const num=unit===500?Math.floor(change%1000/500):Math.floor(change%(unit*([1,10,100].includes(unit)?5:2))/unit);
  const count=w[ti]-offered.filter(x=>x===unit).length+num;
  const rank=[Math.max(0,need-count),offered.length,t];
  if(!expected||rank[0]<expected[0]||(rank[0]===expected[0]&&(rank[1]<expected[1]||(rank[1]===expected[1]&&rank[2]<expected[2]))))expected=rank;
 }
 const b=out.best;
 assert.equal(total(b.give)-total(b.take),price);
 assert.equal(total(b.left),total(w)-price);
 assert.ok(b.give.every((v,i)=>v>=0&&v<=w[i]));
 assert.deepStrictEqual([b.missing,b.paidCount,b.paid],expected,JSON.stringify({price,have,unit,need}));
 assert.equal(b.left[ti],b.remain);
 n++;
}
for(const [have,unit,need] of [[[1000,50],100,3],[[1000,100,50,10,10,10],500,1],[[500,5,1,1],10,4]]) {
 for(let price=1;price<=total(wallet(have));price++) crossCheck(price,have,unit,need);
}
let seed=1378;
function random(n){seed=(seed*16807)%2147483647;return seed%n}
for(let j=0;j<500;j++){
 const have=Array.from({length:1+random(9)},()=>values[random(10)]);
 crossCheck(1+random(Math.min(total(wallet(have)),99999)),have,values[4+random(6)],1+random(10));
}
assert.equal(total(solve(99999,Array(10).fill(20),1,20).best.left),total(Array(10).fill(20))-99999);
console.log('Payment search passed',n,'independent checks + boundary cases');
const {stamp,jst,compute,display,add,calendar,toText}=dates;
const basic={name:'資源',freq:'weekly',days:[1,4],minus:[],plus:[]};
const s={start:'2027-01-01',end:'2027-01-31',includeEnd:true,rules:[basic],closed:[]};
function one(rule={},settings={}){return compute({...s,rules:[{...basic,...rule}],...settings})[0]}
assert.equal(jst(Date.parse('2026-12-31T15:00:00Z')),'2027-01-01');
assert.equal(add('2028-02-28',1),'2028-02-29');
assert.throws(()=>stamp('2027-02-29'));assert.throws(()=>stamp('2027-01-1'));
assert.equal(one().count,8);assert.equal(one().last,'2027-01-28');
assert.equal(one({days:[0]},{includeEnd:false}).last,'2027-01-24');
assert.equal(one({days:[0]},{includeEnd:true}).last,'2027-01-31');
assert.equal(one({days:[1]}, {start:'2027-01-04',end:'2027-01-04',includeEnd:false}).count,0);
assert.equal(one({days:[1]}, {start:'2027-01-04',end:'2027-01-04',includeEnd:true}).count,1);
assert.deepEqual(one({freq:'nth',nths:[2,4],days:[5]}).list,['2027-01-08','2027-01-22']);
assert.deepEqual(one({freq:'nth',nths:[5,6],days:[5]}).list,['2027-01-29']);
assert.equal(one({freq:'nth',nths:[5],days:[1]}).last,null);
assert.equal(one({freq:'nth',nths:[6],days:[1]}).last,'2027-01-25');
assert.deepEqual(one({freq:'biweekly',anchor:'2027-01-15'}).list,['2027-01-01','2027-01-15','2027-01-29']);
assert.deepEqual(one({freq:'monthly',date:31},{end:'2027-02-28'}).list,['2027-01-31']);
assert.equal(one({freq:'monthly',date:29},{start:'2028-02-01',end:'2028-02-29'}).last,'2028-02-29');
assert.equal(one({freq:'specific',plus:['2027-01-03','2027-01-03','2027-02-01']}).count,1);
assert.equal(one({plus:['2027-01-04','2027-01-29'],minus:['2027-01-28']},{closed:['2027-01-25']}).count,7);
assert.throws(()=>one({days:[]}));assert.throws(()=>one({freq:'biweekly'}));assert.throws(()=>one({freq:'specific'}));
assert.throws(()=>one({plus:['2027-01-02']},{closed:['2027-01-02']}));
assert.throws(()=>one({}, {end:'2026-12-31'}));assert.throws(()=>one({}, {end:'2030-01-01'}));
assert.throws(()=>one({name:''}));assert.throws(()=>one({days:[9]}));
assert.equal(display('2027-01-02'),'1月2日（土）');
const out=compute({...s,rules:[basic,{...basic,days:[2]},{...basic,freq:'monthly',date:31,minus:['2027-01-31']}]});
assert.deepStrictEqual(out.map(r=>r.id),[2,1,0]);
const ics=calendar(s,[...out,{last:'2027-12-31',name:'紙,資源;いろいろ\nEND:VEVENT',id:4}]);
assert.match(ics,/DTEND;VALUE=DATE:20280101/);
assert.match(ics,/紙\\,資源\\;いろいろ\\nEND:VEVENT/);
assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,3);
assert.match(toText(s,out),/期間内の収集なし/);
console.log('Calendar passed: leap day, JST, 5 patterns, inclusivity, exceptions, ordering and iCalendar.');
