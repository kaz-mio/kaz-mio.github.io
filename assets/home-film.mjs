import {createVideoScrubber,limit,movieChapters,movieChapter} from './video-timeline.mjs';

const film=document.querySelector('#home-film');
const video=film.querySelector('video');
const startCopy=film.querySelector('.film-copy-start');
const startLinks=startCopy.querySelector('.film-links');
const endCopy=film.querySelector('.film-copy-end');
const dock=film.querySelector('.film-dock');
const playButton=document.querySelector('#film-play');
const playLabel=document.querySelector('#play-label');
const motionButton=document.querySelector('#film-motion');
const status=document.querySelector('#film-status');
const chapterLabel=document.querySelector('#film-chapter-label');
const time=document.querySelector('#film-time');
const chapters=[...film.querySelectorAll('[data-chapter]')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const short=matchMedia('(max-height:539px)');
const {gsap,ScrollTrigger:ST}=window;
const driver=createVideoScrubber(video);
const cursor={p:0};
const smooth=x=>{x=limit(x);return x*x*(3-2*x);};
let progress=0,controller=null,follow=null,playing=false,raf=0;
let enabled=!navigator.connection?.saveData,ready=false,failed=false;
let lastChapter=-1,lastSecond=-1,pendingPoint=null,loadDeadline=0;
let atStart=true,atEnd=false;

function draw(p){
  progress=limit(p);
  const chapter=movieChapter(progress);
  const second=Math.round(progress*24);
  film.style.setProperty('--home-start',String(1-smooth((progress-.022)/.06)));
  film.style.setProperty('--home-end',String(smooth((progress-.90)/.052)));
  film.style.setProperty('--film-position',String(55+15*smooth((progress-.8)/.15))+'%');
  if(atStart!==(progress<.07)){
    atStart=!atStart;
    startCopy.classList.toggle('is-away',!atStart);
    // Keep the document's only H1 available to assistive technology.
    startLinks.inert=!atStart;
  }
  if(atEnd!==(progress>=.93)){
    atEnd=!atEnd;
    endCopy.inert=!atEnd;
    endCopy.setAttribute('aria-hidden',String(!atEnd));
  }
  if(chapter!==lastChapter){
    lastChapter=chapter;
    chapterLabel.textContent=movieChapters[chapter].label;
    chapters.forEach((button,i)=>{
      if(i===chapter)button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
  }
  if(second!==lastSecond){
    lastSecond=second;
    time.textContent='0:'+String(second).padStart(2,'0')+' / 0:24';
  }
}

function sync(p){follow?.tween.pause();cursor.p=p;}
function stop(){
  if(!playing)return;
  playing=false;cancelAnimationFrame(raf);video.pause();
  driver.enable(true);sync(progress);
  playLabel.textContent='自動で見る';playButton.setAttribute('aria-pressed','false');
}
function seek(p){
  stop();
  if(!controller)return;
  const top=controller.start+(controller.end-controller.start)*limit(p);
  window.scrollTo({top,behavior:'instant'});ST.update();
  sync(p);draw(p);driver.seek(p);
}
function canMove(){
  return !failed&&enabled&&!short.matches&&!reduced.matches&&gsap&&ST;
}
function buildMotion(){
  if(!canMove()||controller)return;
  // Don't insert several viewports of pin space above a visitor already reading.
  if(window.scrollY>film.clientHeight*.45)return;
  gsap.registerPlugin(ST);
  follow=gsap.quickTo(cursor,'p',{duration:.28,ease:'power2.out',onUpdate(){
    draw(cursor.p);driver.seek(cursor.p);
  }});
  controller=ST.create({
    trigger:film,start:'top top',end:()=>'+='+Math.round(innerHeight*(innerWidth<700?3:3.8)),
    pin:true,anticipatePin:1,invalidateOnRefresh:true,
    onUpdate:self=>{
      if(!ready){
        // ScrollTrigger uses a small non-zero start when pinning at the top.
        if(window.scrollY>1&&self.progress>.0005&&self.progress<1)loadVideo();
        return;
      }
      if(!playing)follow(self.progress);
    },
    onRefresh:self=>{
      if(playing||!ready)return;
      sync(self.progress);draw(self.progress);driver.seek(self.progress);
    }
  });
  ST.refresh();
  if(ready&&pendingPoint!==null){seek(pendingPoint);pendingPoint=null;}
}
function removeMotion(){
  stop();
  const below=film.getBoundingClientRect().bottom<=0;
  const content=document.getElementById('everyday');
  const y=content.getBoundingClientRect().top;
  controller?.kill(true);controller=null;
  follow?.tween.kill();follow=null;
  if(below)window.scrollBy({top:content.getBoundingClientRect().top-y,behavior:'instant'});
  sync(0);draw(0);pendingPoint=null;
}
function loadVideo(){
  if(!canMove()||video.hasAttribute('src'))return;
  video.muted=true;video.src=video.dataset.src;video.preload='auto';video.load();
  // Release the pin on a slow connection instead of trapping visitors on a still.
  loadDeadline=window.setTimeout(()=>{
    if(!ready&&!playing&&controller)removeMotion();
  },1800);
}
function applyPreference(){
  const permitted=!reduced.matches&&!short.matches&&!failed&&!!gsap&&!!ST;
  dock.hidden=!permitted;
  film.classList.toggle('still',!enabled||!permitted);
  video.hidden=!canMove();
  motionButton.textContent=enabled?'動きをオフ':'動きをオン';
  if(!canMove()){
    removeMotion();
    status.textContent='静止画で表示しています。';
    return;
  }
  status.textContent='スクロールで森を進めます。';
  if(!location.hash||location.hash==='#top'||ready)buildMotion();
}
function onIntent(){
  if(window.scrollY<=4&&canMove()&&!document.querySelector('dialog[open]')){
    if(!controller)buildMotion();
    loadVideo();
  }
}
video.addEventListener('loadeddata',()=>{
  clearTimeout(loadDeadline);
  ready=true;film.classList.add('film-ready');
  if(!canMove())return;
  buildMotion();
  if(controller&&!playing){
    if(pendingPoint!==null){seek(pendingPoint);pendingPoint=null;}
    else {sync(controller.progress);draw(controller.progress);driver.seek(progress);}
  }
});
video.addEventListener('error',()=>{
  failed=true;applyPreference();
  status.textContent='動画を読み込めないため、静止画で表示しています。';
});
video.addEventListener('ended',()=>seek(1));
playButton.addEventListener('click',async()=>{
  if(playing){stop();return;}
  if(!canMove())return;
  loadVideo();
  if(progress>.99)seek(0);
  sync(progress);driver.enable(false);playing=true;
  playButton.setAttribute('aria-pressed','true');playLabel.textContent='一時停止';
  try{
    await video.play();
    if(!playing){video.pause();return;}
    const tick=()=>{
      if(!playing)return;
      const p=limit(video.currentTime/video.duration);
      draw(p);
      if(controller)window.scrollTo({top:controller.start+(controller.end-controller.start)*p,behavior:'instant'});
      if(video.ended){seek(1);return;}
      raf=requestAnimationFrame(tick);
    };
    tick();
  }catch{
    if(!playing)return;
    stop();status.textContent='自動再生できませんでした。スクロールでご覧ください。';
  }
});
motionButton.addEventListener('click',()=>{
  enabled=!enabled;
  applyPreference();
  window.scrollTo({top:0,behavior:'instant'});
  if(enabled)onIntent();
});
chapters.forEach((button,i)=>button.addEventListener('click',()=>{
  if(!canMove())return;
  stop();
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  pendingPoint=movieChapters[i].point;
  loadVideo();buildMotion();
  if(ready&&controller&&pendingPoint!==null){seek(pendingPoint);pendingPoint=null;}
}));
document.addEventListener('home:pause',stop);
document.addEventListener('home:navigate',event=>{
  stop();pendingPoint=null;
  if(ready&&controller&&event.detail!=='top'){sync(1);draw(1);driver.seek(1);}
});
function interrupt(){stop();onIntent();}
window.addEventListener('wheel',interrupt,{passive:true});
window.addEventListener('touchmove',interrupt,{passive:true});
window.addEventListener('scroll',()=>{
  if(!controller&&window.scrollY<=4&&(!video.hasAttribute('src')||ready))buildMotion();
},{passive:true});
window.addEventListener('keydown',e=>{
  if(e.target.closest('button,a,input,dialog,summary'))return;
  if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key))interrupt();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
reduced.addEventListener('change',applyPreference);
short.addEventListener('change',applyPreference);
playButton.disabled=false;
applyPreference();
draw(0);
