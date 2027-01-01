(function(root,build) {
  'use strict';
  const api=build();
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.PickupPlan=api;
})(typeof window==='undefined'?null:window,function(){
  'use strict';
  const day=86400000, weekdays='日月火水木金土';
  const iso=ms=>new Date(ms).toISOString().slice(0,10);
  const jst=(ms=Date.now())=>iso(ms+9*3600000);
  function stamp(d) {
    if(typeof d!=='string'|| !/^20\d\d-\d\d-\d\d$/.test(d))throw new RangeError('日付は2000〜2099年で指定してください。');
    const n=Date.parse(d+'T00:00:00Z');
    if(!Number.isFinite(n)||iso(n)!==d)throw new RangeError('日付を確認してください。');
    return n;
  }
  function add(date,n){return iso(stamp(date)+n*day)}
  function display(date,year=false){
    const t=new Date(stamp(date));
    return (year?t.getUTCFullYear()+'年':'')+(t.getUTCMonth()+1)+'月'+t.getUTCDate()+'日（'+weekdays[t.getUTCDay()]+'）';
  }
  function validArray(a,lo,hi){
    return Array.isArray(a)&&a.length>0&&a.every(n=>Number.isInteger(n)&&n>=lo&&n<=hi);
  }
  function dates(list) {
    if(!Array.isArray(list)||list.length>365)throw new RangeError('日付が多すぎます。');
    list.forEach(stamp);
    return new Set(list);
  }
  function compute(settings) {
    if(!settings || !Array.isArray(settings.rules)||!settings.rules.length||settings.rules.length>15)throw new RangeError('品目は1〜15件を登録してください。');
    const a=stamp(settings.start), b=stamp(settings.end)-(settings.includeEnd?0:day);
    if(stamp(settings.end)<a)throw new RangeError('最終日は開始日以降にしてください。');
    if((stamp(settings.end)-a)/day>730)throw new RangeError('期間は開始日から730日以内にしてください。');
    const closed=dates(settings.closed);
    return settings.rules.map((r,i)=>{
      const label='品目'+(i+1)+'　';
      if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>32)throw new RangeError(label+'名前を32文字以内で入力してください。');
      const extra=dates(r.plus),remove=dates(r.minus);
      if(!['weekly','nth','biweekly','monthly','specific'].includes(r.freq))throw new RangeError(label+'収集方法を確認してください。');
      if(['weekly','nth'].includes(r.freq)&&!validArray(r.days,0,6))throw new RangeError(label+'曜日を選んでください。');
      if(r.freq==='nth'&&!validArray(r.nths,1,6))throw new RangeError(label+'何回目の曜日か選んでください。');
      if(r.freq==='monthly'&&!validArray([r.date],1,31))throw new RangeError(label+'日を1〜31で指定してください。');
      if(r.freq==='biweekly'&&!r.anchor)throw new RangeError(label+'基準になる収集日を選んでください。');
      const base=r.freq==='biweekly'?stamp(r.anchor):null;
      if(r.freq==='specific'&&!extra.size)throw new RangeError(label+'収集日を追加してください。');
      for(const d of extra)if(remove.has(d)||closed.has(d))throw new RangeError(label+display(d)+'が休止日と重なっています。日付を確認してください。');
      const list=[];
      for(let t=a;t<=b;t+=day){
        const s=iso(t);if(closed.has(s)||remove.has(s))continue;
        const d=new Date(t),date=d.getUTCDate(),dow=d.getUTCDay();
        let ok=extra.has(s);
        switch(r.freq) {
          case 'weekly':ok ||=r.days.includes(dow);break;
          case 'nth':ok ||=r.days.includes(dow)&&(r.nths.includes(Math.ceil(date/7))||(r.nths.includes(6)&&new Date(t+7*day).getUTCMonth()!==d.getUTCMonth()));break;
          case 'biweekly':ok ||=(t-base)%(14*day)===0;break;
          case 'monthly':ok ||=date===r.date;break;
        }
        if(ok)list.push(s);
      }
      return {name:r.name.trim(),id:i,list,count:list.length,last:list[list.length-1]||null};
    }).sort((x,y)=>(x.last||'').localeCompare(y.last||'') || x.id-y.id);
  }
  function toText(s,res){
    return [s.example?'【入力例】':'【収集日メモ】',display(s.start,true)+' から '+display(s.end,true)+(s.includeEnd?' まで（当日を含む）':' の前日まで'),...res.map(r=>r.name+'　'+(r.count?'最終 '+display(r.last,true)+' ／ 残り'+r.count+'回':'期間内の収集なし')),'変更や出す時間は自治体の案内でご確認ください。'].join('\n');
  }
  function calendar(s,results,now=new Date()) {
    const esc=v=>v.replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[;,]/g,x=>'\\'+x);
    const clean=v=>v.replace(/-/g,'');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//KAZ MIO//Final Pickup//JA','CALSCALE:GREGORIAN'];
    const dt=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
    for(const r of results){
      if(!r.last)continue;
      const uid=clean(r.last)+'-'+r.id+'-'+dt+'@kaz-mio.com';
      lines.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+dt,'DTSTART;VALUE=DATE:'+clean(r.last),'DTEND;VALUE=DATE:'+clean(add(r.last,1)),
        'SUMMARY:'+esc((s.example?'【例】':'')+'最終収集日　'+r.name),
        'DESCRIPTION:'+esc('入力した収集予定に基づく目安。自治体の案内で出す時間と変更を確認してください。'),'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const enc=new TextEncoder();
    return lines.map(line=>{
      let out='',len=0;
      for(const ch of line){const n=enc.encode(ch).length;if(len+n>73){out+='\r\n ';len=1}out+=ch;len+=n}
      return out;
    }).join('\r\n')+'\r\n';
  }
  return {stamp,add,display,compute,calendar,toText,jst,weekdays};
});
