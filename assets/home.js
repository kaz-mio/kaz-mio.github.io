(function(root){
  'use strict';
  function calculateStock(stockValue,dailyValue){
    if(String(stockValue).trim()==='' || String(dailyValue).trim()==='') return {error:'残り枚数と1日の使用枚数を入力してください。'};
    var stock=Number(stockValue),daily=Number(dailyValue);
    if(!Number.isInteger(stock)||stock<0||stock>9999) return {error:'残り枚数は0〜9999の整数で入力してください。',field:'stock-count'};
    if(!Number.isInteger(daily)||daily<1||daily>100) return {error:'1日の使用枚数は1〜100の整数で入力してください。',field:'stock-daily'};
    var days=stock/daily;
    return {days:days,text:stock===0?'手元のおむつは0枚です。':days<1?'目安は1日未満です。':'目安は約'+(Math.floor(days*10)/10).toLocaleString('ja-JP',{maximumFractionDigits:1})+'日分です。'};
  }
  if(typeof module==='object'&&module.exports){module.exports={calculateStock:calculateStock};return;}
  document.documentElement.classList.add('js');
  function track(name,params){if(typeof root.kazMioTrack==='function')root.kazMioTrack(name,params);}
  var form=document.getElementById('stock-form');
  var count=document.getElementById('stock-count'),daily=document.getElementById('stock-daily');
  var error=document.getElementById('stock-error'),result=document.getElementById('stock-result'),answer=document.getElementById('stock-answer');
  var started=false;
  function start(){if(!started){started=true;track('kazmio_tool_start',{tool_slug:'home_diaper_stock',placement:'home_hero'});}}
  form.addEventListener('input',function(){start();result.hidden=true;error.hidden=true;count.removeAttribute('aria-invalid');daily.removeAttribute('aria-invalid');});
  form.addEventListener('submit',function(event){
    event.preventDefault();start();
    var calculated=calculateStock(count.value,daily.value);
    count.removeAttribute('aria-invalid');daily.removeAttribute('aria-invalid');
    if(calculated.error){error.textContent=calculated.error;error.hidden=false;result.hidden=true;var field=document.getElementById(calculated.field)||(count.value===''?count:daily);field.setAttribute('aria-invalid','true');field.focus();return;}
    error.hidden=true;answer.textContent=calculated.text;result.hidden=false;
    track('kazmio_tool_complete',{tool_slug:'home_diaper_stock',placement:'home_hero'});
  });
  const header=document.querySelector('.site-header');
  const menu=document.getElementById('menu-toggle');
  const dialog=document.getElementById('site-search');
  const searchButton=document.getElementById('search-open');
  const query=document.getElementById('site-query');
  const output=document.getElementById('site-results');
  const searchStatus=document.getElementById('site-status');
  const navLinks=Array.from(header.querySelectorAll('nav a[href^="#"]'));
  const sections=navLinks.map(link=>document.querySelector(link.hash));
  const mobile=matchMedia('(max-width:860px)');
  const search=root.KMSearch;
  const entries=[];
  let scope='all';

  function updateHeader(){
    const offset=header.offsetHeight+6;
    const overContent=sections[0].getBoundingClientRect().top<=offset;
    header.classList.toggle('on-paper',overContent||header.classList.contains('menu-open'));
    let active=-1;
    sections.forEach((section,i)=>{if(section.getBoundingClientRect().top<=offset+60)active=i;});
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=sections.length-1;
    navLinks.forEach((link,i)=>{
      if(i===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    });
  }
  function showMenu(open){
    header.classList.toggle('menu-open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');
    updateHeader();
    if(open)navLinks[0].focus({preventScroll:true});
  }
  header.querySelector('.header-actions').hidden=false;
  menu.addEventListener('click',()=>showMenu(!header.classList.contains('menu-open')));
  mobile.addEventListener('change',()=>showMenu(false));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&header.classList.contains('menu-open')){
      showMenu(false);menu.focus({preventScroll:true});
    }
  });
  function dismissMenu(event){
    if(header.classList.contains('menu-open')&&!header.contains(event.target))showMenu(false);
  }
  document.addEventListener('pointerdown',dismissMenu);
  document.addEventListener('focusin',dismissMenu);
  let pending=false;
  function scheduleHeader(){
    if(pending)return;
    pending=true;
    requestAnimationFrame(()=>{pending=false;updateHeader();});
  }
  window.addEventListener('scroll',scheduleHeader,{passive:true});
  window.addEventListener('resize',scheduleHeader);
  window.addEventListener('pageshow',scheduleHeader);
  updateHeader();

  // The four routes share one spot. Keep the stock form mounted so its values survive.
  const pathSwitch=document.querySelector('.path-switch');
  if(pathSwitch){
    const topics=pathSwitch.querySelectorAll('button[data-topic]');
    const sectionsByTopic=document.querySelectorAll('#everyday [data-path]');
    topics.forEach(button=>button.addEventListener('click',()=>{
      const topic=button.dataset.topic;
      if(button.getAttribute('aria-pressed')==='true')return;
      topics.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      sectionsByTopic.forEach(item=>{item.hidden=item.dataset.path!==topic;});
      track('kazmio_home_topic',{topic});
    }));
    pathSwitch.hidden=false;
  }

  // Keep real links in the page. Both the full lists and the dialog use this one index.
  document.querySelectorAll('[data-search]').forEach(input=>{
    const list=document.getElementById(input.dataset.search);
    const state=document.getElementById(list.id+'-status');
    const type=list.id==='tools-list'?'tools':'articles';
    const items=Array.from(list.querySelectorAll('[data-search-item]'),item=>{
      const link=item.querySelector('a'),href=link.getAttribute('href').split('/').pop();
      const entry={item,link,href,type,key:search.index(link.textContent,href)};
      entries.push(entry);return entry;
    });
    function filter(){
      const terms=search.terms(input.value);
      let total=0;
      items.forEach(entry=>{
        entry.item.hidden=!search.matches(entry.key,terms);
        if(!entry.item.hidden)total++;
      });
      state.textContent=terms.length?(total?total+'件見つかりました。':'見つかりませんでした。別の言葉でお試しください。'):'全'+items.length+'件';
    }
    input.addEventListener('input',filter);filter();
    const panel=list.closest('details');
    const opener=document.querySelector('a[href="#'+panel.id+'"]');
    panel.addEventListener('toggle',()=>{
      opener.setAttribute('aria-expanded',String(panel.open));
      if(!panel.open){
        input.value='';filter();
        if(location.hash==='#'+panel.id)history.replaceState(null,'',location.pathname+location.search);
        opener.focus({preventScroll:true});opener.scrollIntoView({block:'nearest',behavior:'instant'});
      }
    });
    opener.setAttribute('aria-expanded',String(panel.open));
    opener.setAttribute('aria-controls',panel.id);
  });

  const scopes=Array.from(dialog.querySelectorAll('[data-scope]'));
  const starts=['kids_size_check','outing_checklist','family_stay_search','furusato_tax_limit_check','diaper_size_check','toy_storage_guide','morning_outing_guide','school_prep_checklist'];
  const featured=entries.filter(e=>starts.includes(e.href.split('.')[0]));
  function renderSearch(){
    const terms=search.terms(query.value);
    const initial=!terms.length&&scope==='all';
    const matches=(initial?featured:entries).filter(e=>(scope==='all'||scope===e.type)&&search.matches(e.key,terms));
    searchStatus.textContent=initial?'こんなときに':matches.length?matches.length+'件見つかりました。':'該当するページがありません。';
    const rows=document.createDocumentFragment();
    matches.forEach(entry=>{
      const item=document.createElement('li'),link=entry.link.cloneNode(true);
      link.dataset.placement='home_search';
      if(entry.href==='family_trip_meal_guide.html'&&terms.some(t=>/れんたかー|送迎|空港|移動/.test(t))){
        link.hash='stay-transport';link.textContent='子連れ旅行｜宿までの送迎とレンタカーの確認ポイント';
      }
      if(entry.href==='school_prep_checklist.html')link.hash='prep-start';
      if(entry.href==='morning_outing_guide.html'&&terms.some(t=>/ふたり|朝じたく|きょうだい|兄弟|姉妹|支度ぼーど|支度表|はみがき|洗面所/.test(t))){
        link.hash='futari-asa';link.textContent='ふたりの朝じたく｜きょうだいのお支度ボードと無料印刷見本';
      }
      if(entry.href==='myfirst_article.html'&&terms.some(t=>/かめら|insta|ぷれぜんと/.test(t))){
        link.hash='insta20-gift';link.textContent='myFirstのキッズカメラ｜子どもへのプレゼント選び';
      }
      const label=document.createElement('small');
      label.textContent=entry.type==='tools'?'ツール':'記事';
      const arrow=document.createElement('span');arrow.className='icon i-arrow';arrow.setAttribute('aria-hidden','true');
      link.prepend(label);link.append(arrow);item.append(link);rows.append(item);
    });
    if(!matches.length){
      const item=document.createElement('li'),reset=document.createElement('button');
      reset.type='button';reset.textContent='条件をリセットする';
      reset.addEventListener('click',()=>{query.value='';setScope('all');query.focus();});
      item.append(reset);rows.append(item);
    }
    output.replaceChildren(rows);output.scrollTop=0;
  }
  function setScope(value){
    scope=value;scopes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===value)));renderSearch();
  }
  scopes.forEach(button=>button.addEventListener('click',()=>setScope(button.dataset.scope)));
  query.addEventListener('input',renderSearch);
  searchButton.addEventListener('click',()=>{
    showMenu(false);document.dispatchEvent(new Event('home:pause'));
    query.value='';setScope('all');dialog.showModal();query.focus();
  });
  document.getElementById('search-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>searchButton.focus({preventScroll:true}));

  // One handler owns fragment navigation, including links from older articles.
  function goTo(id,clicked){
    if(['reviews','search-guides'].includes(id))id='articles';
    const target=document.getElementById(id);
    if(!target)return;
    document.dispatchEvent(new CustomEvent('home:navigate',{detail:id}));
    const catalog=target.tagName==='DETAILS';
    if(catalog)target.open=true;
    const focus=catalog?target.querySelector('input'):id==='top'?header.querySelector('.wordmark'):target;
    if(id==='top')window.scrollTo({top:0,behavior:'instant'});
    else target.scrollIntoView({block:'start',behavior:'instant'});
    if(clicked||!catalog)focus.focus({preventScroll:true});
    if(clicked&&catalog)track('kazmio_home_catalog_open',{catalog:id});
    updateHeader();
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    const id=link.hash.slice(1);
    if(!document.getElementById(id))return;
    event.preventDefault();showMenu(false);
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    goTo(id,true);
  });
  function followHash(){
    if(!location.hash)return;
    try{goTo(decodeURIComponent(location.hash.slice(1)),false);}catch(e){if(!(e instanceof URIError))throw e;}
  }
  window.addEventListener('hashchange',followHash);
  if(location.hash)requestAnimationFrame(followHash);
})(typeof window==='object'?window:globalThis);
