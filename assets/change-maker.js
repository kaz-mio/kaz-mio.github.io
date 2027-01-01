(function(){
  'use strict';
  const $=id=>document.getElementById(id), {values,total,solve,maxCount}=window.ChangePlan;
  const bill=$('bill'),unit=$('want-coin'),count=$('want-count'),result=$('money-result'),error=$('money-error');
  const fmt=n=>n.toLocaleString('ja-JP'), yen=n=>fmt(n)+'円';
  const read=text=>/^\d+$/.test(text.normalize('NFKC').trim())?Number(text.normalize('NFKC').trim()):NaN;
  const samples=[
    [750,100,3,[0,0,0,1,0,0,1,0,0,0]],
    [680,500,1,[0,0,0,1,0,1,1,3,0,0]],
    [467,10,4,[0,0,0,0,1,0,0,0,1,2]]
  ];
  for(const v of values.slice(4))unit.add(new Option(yen(v),v));
  for(let i=1;i<=maxCount;i++)count.add(new Option(i+'枚',i));
  const inputs=values.map(v=>{
    const row=document.createElement('div');
    row.className='coin-row';
    row.innerHTML='<button type="button" class="coin-plus" aria-label="'+yen(v)+'を1枚増やす">'+fmt(v)+' ＋</button><input type="text" inputmode="numeric" maxlength="2" autocomplete="off" value="0" aria-label="'+yen(v)+'の枚数"><button type="button" aria-label="'+yen(v)+'を1枚減らす">−</button>';
    $('wallet').append(row);
    const input=row.children[1];
    function delta(d){
      const before=read(input.value)||0;
      input.value=Math.max(0,Math.min(maxCount,before+d));update();
    }
    row.firstChild.addEventListener('click',()=>delta(1));
    row.lastChild.addEventListener('click',()=>delta(-1));
    input.addEventListener('focus',()=>input.select());
    input.addEventListener('blur',()=>{if(!input.value){input.value='0';update()}});
    input.addEventListener('input',update);
    return input;
  });
  function pieces(list) {
    let html='';
    list.forEach((n,i)=>{
      const v=values[i], kind=i<4?'paper':v===10?'copper':v===500||v===5?'gold':'silver';
      if(n)html+='<span class="coin-bit"><b class="'+kind+'">'+fmt(v)+'</b>円 × '+n+'枚</span>';
    });
    return '<div class="coin-bits">'+(html||'なし')+'</div>';
  }
  const blank='<div class="empty tight"><span class="kicker">PAYMENT</span><h2>会計のあと、何枚残る？</h2><p>金額と手持ちのお金を入れると、渡すお金と受け取るおつりをここに表示します。</p><p class="micro">例を試すには「ロッカー」をタップ。</p></div>';
  function update(){
    const text=bill.value.normalize('NFKC').trim();
    const amount=/^\d{1,3}(,\d{3})+$/.test(text)?read(text.replace(/,/g,'')):read(text);
    const wallet=inputs.map(input=>{
      const n=input.value?read(input.value):0;
      const row=input.parentElement;
      row.classList.toggle('filled',n>0);
      row.firstChild.disabled=n>=maxCount;row.lastChild.disabled=!n;
      return n;
    });
    const bad=wallet.some(n=>!Number.isInteger(n)||n>maxCount);
    const sum=bad?0:total(wallet);
    $('wallet-sum').textContent=bad?'—':yen(sum);
    const warn=bad?'財布の枚数を0〜20の整数で入力してください。':
      text&&(!Number.isInteger(amount)||amount<1||amount>99999)?'お会計は1〜99,999の整数で入力してください。':'';
    error.textContent=warn;
    if(warn||!text||!sum){result.innerHTML=warn?'<p class="problem">'+warn+'</p>':blank;return false}
    const v=Number(unit.value),need=Number(count.value);
    const {short,best,simple}=solve(amount,wallet,v,need);
    if(short){result.innerHTML='<div class="notice tight"><h2>'+yen(short)+' 足りません</h2><p>お会計は'+yen(amount)+'、財布の合計は'+yen(sum)+'です。手持ちのお金を確認してください。</p></div>';return true}
    const received=best.paid-amount;
    const title=best.missing?yen(v)+'があと'+best.missing+'枚足りません':yen(v)+'を'+best.remain+'枚残せます';
    const cmp=best.paid!==simple.paid||simple.remain!==best.remain;
    result.innerHTML='<div class="readout tight"><span class="kicker">PAYMENT　／　お会計 '+yen(amount)+'</span><div class="tender"><strong>渡す</strong><strong class="big">'+fmt(best.paid)+'<small>円</small></strong></div>'+pieces(best.give)+'<div class="spread"><span>おつり</span><strong>'+yen(received)+'</strong></div>'+pieces(best.take)+'</div>'+
      '<div class="boxed stack"><div class="tight coin-fact"><span><span class="tag'+(best.missing?' alert':'')+'">'+(best.missing?'この手持ちで不足が最も少ない案':'希望枚数を確保')+'</span></span><h2>'+title+'</h2><p class="micro">'+yen(v)+'は、手持ち'+wallet[values.indexOf(v)]+'枚 − 支払い'+best.n+'枚 ＋ おつり'+best.take[values.indexOf(v)]+'枚 ＝ '+best.remain+'枚</p></div>'+
      (cmp?'<div class="tight"><h3>少ない枚数で支払う場合</h3><p>'+yen(simple.paid)+'を渡すと、'+yen(v)+'は'+simple.remain+'枚残ります。</p>'+pieces(simple.give)+'</div>':'<p class="micro">この案は渡すお金の枚数も最少です。</p>')+
      '<details class="details"><summary>支払い後の財布　'+yen(sum-amount)+'</summary>'+pieces(best.left)+'</details></div>';
    return true;
  }
  function show(){
    if(update()){result.focus({preventScroll:true});result.scrollIntoView({block:window.matchMedia("(max-width:870px)").matches?"start":"nearest"})}
    else if(!error.textContent){error.textContent=bill.value.trim()?'財布に手持ちのお金を追加してください。':'お会計の金額を入力してください。';if(!bill.value.trim())bill.focus()}
  }
  function setup([a,v,n,items]){
    bill.value=a;unit.value=v;count.value=n;
    inputs.forEach((input,i)=>input.value=items[i]);update();
  }
  function reset(){setup(['',100,3,values.map(()=>0)])}
  $('money-examples').addEventListener('click',e=>{
    const b=e.target.closest('[data-example]');if(!b)return;
    setup(samples[Number(b.dataset.example)]);show();
  });
  for(const node of [bill,count,unit])node.addEventListener('input',update);
  $('reset-money').addEventListener('click',()=>{reset();bill.focus()});
  $('clear-wallet').addEventListener('click',()=>{inputs.forEach(input=>input.value='0');update()});
  $('calc-money').addEventListener('click',show);
  reset();
})();
