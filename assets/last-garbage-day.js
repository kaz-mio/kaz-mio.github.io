(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const {jst,add,display,compute,calendar,toText,weekdays}=window.PickupPlan;
  const KEY='km.lastPickup.v1', start=$('begin-date'),end=$('end-date'), allow=$('end-allowed'), err=$('pickup-error');
  const frequencies={weekly:'毎週',nth:'第何曜日・最終曜日',biweekly:'隔週（14日ごと）',monthly:'毎月の決まった日',specific:'日付を一つずつ指定'};
  function rule(name=''){return {name,freq:'weekly',days:[],nths:[],date:1,anchor:'',minus:[],plus:[]}}
  function initial(){return {start:jst(),end:add(jst(),28),includeEnd:false,closed:[],rules:[rule('燃やすごみ')],example:false}}
  let s=initial(),original=null,results=null;
  const make=(tag,cls,text)=>{
    const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;
  };
  const button=(text,fn,cls)=>{const b=make('button',cls,text);b.type='button';b.addEventListener('click',fn);return b};
  const inputDate=(label)=>{
    const input=make('input');input.type='date';input.min='2000-01-01';input.max='2099-12-31';input.setAttribute('aria-label',label);return input;
  };
  function labeled(title,control){const l=make('label');l.append(make('span','legend',title),control);return l}
  function dayList(label,dates){
    const wrap=make('div','tight'),bar=make('div','pickup-dates'),lst=make('div','date-list'),field=inputDate(label),feedback=make('p','feedback');
    feedback.setAttribute('role','status');
    function refresh(){
      lst.replaceChildren();
      for(const d of dates){
        const b=button(display(d,true)+' ×',()=>{dates.splice(dates.indexOf(d),1);feedback.textContent='';refresh();update()});
        b.setAttribute('aria-label',label+' '+display(d,true)+' を削除');lst.append(b);
      }
    }
    const addDate=button('追加',()=>{
      if(!field.value||!field.validity.valid){feedback.textContent='日付を選んでください。';return}
      if(dates.includes(field.value)){feedback.textContent='この日付は登録済みです。';return}
      if(dates.length>=365){feedback.textContent='登録は365日までです。';return}
      dates.push(field.value);dates.sort();field.value='';feedback.textContent='';
      refresh();update();
    });
    bar.append(field,addDate);wrap.append(make('span','legend',label),bar,feedback,lst);refresh();return wrap;
  }
  function selector(title,labels,selected,offset,kind){
    const group=make('fieldset'),options=make('div','choices '+kind);
    group.append(make('legend','',title),options);
    labels.forEach((text,index)=>{
      const v=index+offset;
      const b=button(text,()=>{
        const i=selected.indexOf(v);if(i<0)selected.push(v);else selected.splice(i,1);
        b.setAttribute('aria-pressed',String(selected.includes(v)));update();
      });
      b.setAttribute('aria-pressed',String(selected.includes(v)));options.append(b);
    });
    return group;
  }
  function editRule(r,index){
    const block=make('section','pickup-rule tight'),n=index+1;
    block.setAttribute('aria-label','品目'+n);
    const name=make('input');name.value=r.name;name.type='text';name.maxLength=32;name.placeholder='例　資源ごみ';name.setAttribute('aria-label','品目'+n+'の名前');
    name.addEventListener('input',()=>{r.name=name.value;update()});
    const top=make('div','rule-name');
    const del=button('削除',()=>{if(s.rules.length<=1||!confirm('この品目と収集予定を消しますか？'))return;s.rules.splice(index,1);render()},'minor plain danger');
    del.disabled=s.rules.length<=1;del.setAttribute('aria-label','品目'+n+'を削除');
    top.append(name,del);
    const select=make('select');
    for(const [v,t] of Object.entries(frequencies))select.add(new Option(t,v));
    select.value=r.freq;select.setAttribute('aria-label','品目'+n+'の収集方法');
    const config=make('div','tight');
    const drop=make('details');
    const summary=make('summary');
    const extra=make('div','tight');
    extra.append(dayList('この品目だけ休止',r.minus),dayList('追加・振替の収集日',r.plus));
    drop.append(summary,extra);
    const countOverrides=()=>{summary.textContent='休止日・追加日'+(r.minus.length+r.plus.length?'（'+(r.minus.length+r.plus.length)+'件）':'')};
    extra.addEventListener('click',countOverrides);countOverrides();
    function options(){
      config.replaceChildren();
      if(r.freq==='nth')config.append(selector('何回目の曜日？',['第1','第2','第3','第4','第5','最終'],r.nths,1,'nth'));
      if(['weekly','nth'].includes(r.freq))config.append(selector('収集曜日（複数選択可）',Array.from(weekdays),r.days,0,'week'));
      if(r.freq==='monthly'){
        const d=make('select');for(let i=1;i<=31;i++)d.add(new Option(i+'日',i));
        d.value=r.date;d.addEventListener('change',()=>{r.date=Number(d.value);update()});
        config.append(labeled('毎月何日？',d));
      }
      if(r.freq==='biweekly'){
        const d=inputDate('基準になる収集日');d.value=r.anchor;
        d.addEventListener('change',()=>{r.anchor=d.value;update()});
        config.append(labeled('基準になる収集日',d),make('p','micro','この日の前後を14日間隔で数えます。'));
      }
      drop.hidden=r.freq==='specific';
      if(drop.hidden)config.append(dayList('収集日',r.plus));
      else{extra.replaceChildren(dayList('この品目だけ休止',r.minus),dayList('追加・振替の収集日',r.plus));countOverrides()}
    }
    select.addEventListener('change',()=>{r.freq=select.value;if(r.freq==='specific')r.minus.splice(0);options();update()});
    options();block.append(make('h3','micro','品目 '+n),top,select,config,drop);return block;
  }
  function render(){
    start.value=s.start;end.value=s.end;allow.checked=s.includeEnd;
    $('closed-control').replaceChildren(dayList('全品目の休止日',s.closed));
    $('pickup-rules').replaceChildren(...s.rules.map(editRule));
    $('example-banner').hidden=!s.example;$('show-example').disabled=!!s.example;
    $('add-rule').disabled=s.rules.length>=15;
    $('save-settings').disabled=!!s.example;
    $('load-settings').disabled=!!s.example;
    update();
  }
  function update(showError=false){
    const report=$('pickup-report');
    $('closed-number').textContent=s.closed.length?'（'+s.closed.length+'日）':'';
    $('manual-copy').hidden=true;$('export-message').textContent='';$('storage-message').textContent='';
    err.textContent='';report.replaceChildren();results=null;
    $('pickup-export').hidden=true;
    try{results=compute(s)}catch(e){
      const blank=make('div','empty tight');
      blank.append(make('span','kicker','CALENDAR'),make('h2','','最終日と残り回数を確認'),make('p','',e.message));
      report.append(blank);if(showError)err.textContent=e.message;
      return false;
    }
    const zero=results.filter(r=>!r.count).length,one=results.filter(r=>r.count===1).length;
    const intro=make('div','readout tight');
    intro.append(make('span','kicker',s.example?'SAMPLE　／　架空の予定':'CALENDAR　／　入力した予定'),
      make('strong','',zero||one?'収集なし '+zero+'件　残り1回 '+one+'件':'最終日が早い順に '+results.length+'件'),
      make('p','',display(s.start,true)+' から '+display(s.end,true)+(s.includeEnd?' まで（当日を含む）':' の前日まで')));
    report.append(intro);
    if(s.example){
      const callout=make('div','notice tight');
      callout.append(make('p','','入力例です。実際の収集日には使わないでください。'),
        button('入力画面に戻る',()=>{$('leave-example').click();start.focus()},'minor noprint'));
      report.append(callout);
    }
    for(const r of results){
      const item=make('article','boxed tight rule-result'+(!r.count?' urgent':r.count===1?' soon':''));
      const row=make('div','spread');row.append(make('h3','',r.name),make('span','tag'+(r.count<=1?' alert':''),r.count?'残り '+r.count+' 回':'残り 0 回'));item.append(row);
      if(!r.last)item.append(make('strong','danger','期間内の収集なし'),make('p','micro','自治体の案内で持ち込み先や別の方法を確認してください。'));
      else{
        item.append(make('span','micro','最後に出せる日'),make('strong','last-date',display(r.last,r.last.slice(0,4)!==s.start.slice(0,4))));
        if(r.count===1)item.append(make('p','micro danger','この日を逃すと、期間内の収集はありません。'));
        else{
          const more=make('details','noprint details'),list=make('ul');
          for(const d of r.list)list.append(make('li','',display(d,true)));
          more.append(make('summary','','すべての収集日を見る（'+r.count+'回）'),list);item.append(more);
        }
      }
      report.append(item);
    }
    $('pickup-export').hidden=s.example;
    $('ics-schedule').disabled=zero===results.length;
    return true;
  }
  function jump(){
    if(!update(true))return;
    const out=$('pickup-output');out.focus({preventScroll:true});out.scrollIntoView({block:'start'});
  }
  start.addEventListener('change',()=>{s.start=start.value;update()});
  end.addEventListener('change',()=>{s.end=end.value;update()});
  allow.addEventListener('change',()=>{s.includeEnd=allow.checked;update()});
  function resetStart(offset){s.start=add(jst(),offset);start.value=s.start;update()}
  $('start-today').onclick=()=>resetStart(0);
  $('start-tomorrow').onclick=()=>resetStart(1);
  $('compute').onclick=jump;
  $('show-example').onclick=()=>{
    original=s;s=initial();s.example=true;s.end=add(s.start,18);
    s.rules=[{...rule('燃やすごみ'),days:[1,4]},{...rule('びん・缶'),freq:'nth',days:[3],nths:[2,4]},
      {...rule('古紙'),freq:'specific',plus:[add(s.start,5)]}];render();jump();
  };
  $('leave-example').onclick=()=>{s=original||initial();original=null;render()};
  $('add-rule').onclick=()=>{if(s.rules.length>=15)return;s.rules.push(rule());render();$('pickup-rules').lastChild.querySelector('input').focus()};
  $('clear-rules').onclick=()=>{if(confirm('画面の入力をリセットしますか？ 保存済みの設定は残ります。')){s=initial();original=null;render();start.focus()}};
  $('save-settings').onclick=()=>{
    if(s.example||!update(true))return;
    try{
      if(localStorage.getItem(KEY)&&!confirm('以前の設定を上書きしますか？'))return;
      localStorage.setItem(KEY,JSON.stringify(s));$('storage-message').textContent='このブラウザに保存しました。';
    }catch{$('storage-message').textContent='このブラウザには保存できませんでした。'}
  };
  $('load-settings').onclick=()=>{
    try{
      const raw=localStorage.getItem(KEY);
      if(!raw){$('storage-message').textContent='保存した設定がありません。';return}
      const next=JSON.parse(raw);compute(next);
      for(const r of next.rules)if(!Array.isArray(r.days)||!Array.isArray(r.nths))throw Error();
      if(!confirm('今の入力を保存した設定に置き換えますか？'))return;
      s=next;s.start=jst();s.example=false;original=null;render();
      $('storage-message').textContent=s.end<s.start?'退去日・出発日が過ぎています。新しい日付を指定してください。':'保存した設定を読み込みました。開始日は今日にしました。';
      if(s.end<s.start)end.focus();
    }catch{$('storage-message').textContent='保存データを読み込めません。'}
  };
  $('delete-settings').onclick=()=>{
    if(confirm('このブラウザに保存した収集設定を削除しますか？'))try{
      localStorage.removeItem(KEY);$('storage-message').textContent='保存した設定を削除しました。';
    }catch{$('storage-message').textContent='保存領域を利用できません。'}
  };
  $('print-schedule').onclick=()=>window.print();
  $('copy-schedule').onclick=async()=>{
    if(!results)return;
    const text=toText(s,results);
    try{await navigator.clipboard.writeText(text);$('export-message').textContent='収集日をコピーしました。'}
    catch{const t=$('manual-copy');t.value=text;t.hidden=false;t.focus();t.select();$('export-message').textContent='次の文章を選択してコピーしてください。'}
  };
  $('ics-schedule').onclick=()=>{
    if(!results||!results.some(r=>r.last))return;
    const link=make('a');link.href=URL.createObjectURL(new Blob([calendar(s,results)],{type:'text/calendar;charset=utf-8'}));
    link.download='last-pickup-'+s.end+'.ics';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    $('export-message').textContent='予定をファイルにしました。二重登録にご注意ください。';
  };
  render();
})();
