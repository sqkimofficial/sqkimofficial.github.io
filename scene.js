'use strict';
const $=selector=>document.querySelector(selector);
const hero=$('.hero'),intro=$('.intro'),runway=$('.runway'),work=$('#work');
const canvas=$('.flow'),pause=$('.pause');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const surface=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
const field=makeFlow(surface);
const {draw,cfg}=field;
const state={...cfg,opacity:23,pitch:16};
// Draw one fixed grid across both the clear text area and the animated print.
// The contrast changes gradually, with a little extra detail at the edges.
const dots=hero.querySelector('.sq-gridfield');
function paintGrid(){
 const w=hero.clientWidth,h=hero.clientHeight;
 if(!w||!h)return;
 const d=Math.min(3,Math.max(2,window.devicePixelRatio||1));
 dots.width=Math.round(w*d);dots.height=Math.round(h*d);
 const ctx=dots.getContext('2d');
 const small=w<=560;
 const unit=Math.min(1.27,Math.max(.76,w/1200));
 const spacing=state.pitch*unit;
 const gx=small?.05*w:field.guides.left*w/1200;
 const gy=small?.065*h:.30*h;
 const shiftX=(gx%spacing+spacing)%spacing,shiftY=gy%spacing;
 const smooth=(edge,fade,v)=>Math.min(1,Math.max(0,(v-edge)/fade));
 ctx.fillStyle='#131313';
 for(let j=0,y=shiftY;y<h;j++,y+=spacing){
   for(let k=0,x=shiftX;x<w;k++,x+=spacing){
     const x1=x/w,y1=y/h;
     const field=.5+.26*Math.sin(8*x1+5*y1)+.18*Math.cos(19*y1-14*x1)+.06*Math.sin(28*x1);
     const textX=small?.89:.53, textY=small?.39:.57;
     const quiet=smooth(.05,.09,x1)*smooth(.075,.095,y1)*(1-smooth(textX-.08,.14,x1))*(1-smooth(textY-.05,.1,y1));
     const major=(j%4===0&&k%4===0);
     const size=Math.max(2,Math.round(d*(major?1.84:1.29)*unit));
     ctx.globalAlpha=state.opacity/100*(.64+.76*field)*(major?1.28:1)*(1-.46*quiet);
     ctx.fillRect(Math.round(x*d-size/2),Math.round(y*d-size/2),size,size);
   }
 }
}

document.body.classList.add('section-lines');
const figures=Array.from(work.querySelectorAll('figure'));
const reveal=makeReveal($('#reveal'),field,figures,surface,$('.stream'));
const actions=$('.actions');
const heading=$('.work-heading'),footer=$('footer');
work.dataset.edges='pixels';
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// Scroll opens the channel. The clock owns every frame from the first
// guide to the last title. Leave a short beat to see the open stream.
const openMs=1430,holdMs=130,formMs=1440;
const finishMs=openMs+holdMs+formMs;
// Take over just before the last flecks vanish. Small scroll rebounds
// should not cancel a reveal that is already running.
const startAt=.82,resetAt=.71;
let forming=false,playhead=0;
function frameProgress(delta,returnTime){
  if(reduced.matches){
    forming=progress>.34;
    playhead=forming?finishMs:0;
    return forming?1.04:0;
  }
  if(returnTime!==undefined){
    // Scrub the same artwork in reverse without restarting automatic formation.
    playhead=returnTime;
    forming=playhead===finishMs;
  }else if(!forming&&progress>=startAt){
    forming=true;

    playhead=Math.max(playhead,startAt*openMs);
    delta=0;
  }else if(forming&&progress<resetAt){
    forming=false;
  }
  if(returnTime===undefined){
    if(forming)playhead=Math.min(finishMs,playhead+delta);
    else playhead=Math.max(progress*openMs,playhead-delta*finishMs/480);
  }
  if(playhead<=openMs)return .28*playhead/openMs;
  const t=clamp((playhead-openMs-holdMs)/formMs);
  // Accelerate gently into the grid, with a longer finish on the photos.
  return .28+.76*(t-.08*Math.sin(2*Math.PI*t));
}
let textRight,distance,progress=0,time=1.2,frame=0,last=0,printed=-Infinity,paintedAt=-1;
let playing=!reduced.matches,animation=null;
// A deferred scroll reset on a direct #work visit can otherwise rewind the
// reveal on first focus. Stop protecting the entry position as soon as the
// visitor scrolls, uses the keyboard or starts a navigation animation.
let enteringWork=location.hash==='#work';
function releaseWorkEntry(){enteringWork=false}
for(const event of ['wheel','touchmove','keydown','hashchange']){
  window.addEventListener(event,releaseWorkEntry,{once:true,passive:true});
}
window.addEventListener('pointerdown',event=>{
  if(event.target===document.documentElement || event.button===1)releaseWorkEntry();
},{passive:true});
function restoreWorkEntry(){
  if(!enteringWork)return;
  if(scrollY>distance+1){releaseWorkEntry();return}
  if(scrollY<distance-1)scrollTo(0,distance);
}
// Cap the document before a single fast wheel or touch gesture can pass
// the work section. Freeze the viewport only while the clock owns the reveal.
const root=document.documentElement;
function syncScroll(){
  const pending=!reduced.matches&&playhead<finishMs;
  root.classList.toggle('before-work',pending);
  root.classList.toggle('forming-work',pending&&forming);
}
function resize(){
  const initial=distance===undefined;
  distance=Math.max(1,runway.offsetHeight-hero.offsetHeight);
  paintGrid();
  const title=intro.querySelector("h1");
  textRight=canvas.clientHeight<hero.clientHeight ? .39 : Math.min(.63,(intro.offsetLeft+title.offsetLeft+title.offsetWidth)/hero.clientWidth);
  // Keep a restored reading position or a direct link to the projects.
  if(initial&&(scrollY>=distance-1||enteringWork)){
    forming=true;playhead=finishMs;
  }
  restoreWorkEntry();
  syncScroll();
  if(initial||reduced.matches)progress=clamp(scrollY/distance);
  work.style.transform='translateY('+Math.min(0,scrollY-distance)+'px)';
  // Below the runway the live grid has already scrolled up. Record the
  // reveal at the end of the runway, even on a deep link or late image load.
  const scrollPast=Math.max(0,scrollY-distance);
  reveal.resize(canvas,intro.offsetTop+actions.offsetTop+actions.offsetHeight/2,scrollPast);
  printed=-Infinity;wake();
}
// The gray forms fade in with the headline. Gate only the live red stream.
let streamEntrance=root.classList.contains('home-arrival')?0:1;
addEventListener('portfolio-home',event=>{
  streamEntrance=event.detail;
  wake();
});
function update(now){
  frame=0;
  if(document.hidden){last=0;return}
  restoreWorkEntry();
  const delta=last?now-last:0;
  const dt=Math.min(65,delta);
  last=now;
  const automated=!!animation;
  let returnTime;
  if(animation){
    const {from,to,begin,duration,rewind,travel}=animation;
    const r=clamp((now-begin)/duration);
    if(rewind!==undefined){
      const ms=r*duration;
      if(ms<travel){
        // Get back to the grid before reversing its reveal.
        scrollTo(0,from+(distance-from)*ease(0,travel,ms));
      }else{
        const phase=ease(travel,duration,ms);
        returnTime=rewind*(1-phase);
        // Keep the grid registered until its last guides become the stream.
        const startY=Math.min(from,distance);
        const remaining=Math.min(1,returnTime/Math.min(openMs,rewind||1));
        scrollTo(0,startY*remaining);
      }
    }else scrollTo(0,from+(to-from)*ease(0,1,r));
    if(r>=1){animation=null;}
  }
  const target=clamp(scrollY/distance);
  // Let a slow scroll scrub the opening, but pace a fling over the same
  // duration as the button. Reversing direction stays responsive.
  const follow=(target-progress)*(1-Math.exp(-dt/52));
  progress+=automated||reduced.matches ? target-progress : Math.min(dt/openMs,follow);
  if(Math.abs(progress-target)<.0005)progress=target;
  const p=frameProgress(delta,returnTime);
  // A short gesture can stop just past the trigger. Consume the rest of
  // the sticky runway now so the first scroll after release moves the grid.
  if(forming&&!automated&&!reduced.matches&&playhead<finishMs&&scrollY<distance-1){
    scrollTo(0,distance);
  }
  const live=playing&&p<.57;
  if(live)time+=dt*.001;
  // Only the idle sway is throttled. Draw every moving dissolve frame.
  const refresh=now-printed>95||p!==paintedAt;
  if(p<.32){
    if(refresh){printed=now;paintedAt=p}
    draw(canvas,time,p/.28,refresh,textRight);
  }
  canvas.style.visibility=p<.32?'visible':'hidden';
  // Keep the dot field in the viewport once the sticky hero scrolls out.
  dots.style.transform='translateY('+Math.max(0,scrollY-distance)+'px)';
  const leave=ease(.104,.274,p);
  intro.style.opacity=1-leave;
  intro.style.transform='translateY('+(-60*leave)+'px)';
  intro.inert=leave>.95;
  work.style.transform='translateY('+Math.min(0,scrollY-distance)+'px)';
  work.style.visibility=p<.22?'hidden':'visible';
  heading.style.opacity=ease(.277,.406,p);
  footer.style.opacity=ease(.78,.995,p);
  // The channel is open at takeover. Fade through the hold, even while p
  // stays at .28, and reach ink before the particles move into the frames.
  const inkAmount=ease(startAt*openMs,openMs+holdMs,playhead);
  reveal.paint(p,time,Math.max(0,scrollY-distance),reduced.matches,inkAmount,streamEntrance);
  syncScroll();
  const inFlight=forming?playhead<finishMs:playhead>progress*openMs;
  if(animation||progress!==target||inFlight||live)wake();
  else last=0;
}
function wake(){if(!frame)frame=requestAnimationFrame(update)}
function scrollToWork(to,duration){
  releaseWorkEntry();
  if(reduced.matches){scrollTo(0,to);wake();return}
  animation={from:scrollY,to,duration,begin:performance.now()};
  wake();
}
function manual(){animation=null}
for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,manual,{passive:true});
$('.jump').onclick=e=>{e.preventDefault();scrollToWork(distance,openMs)};
document.querySelectorAll('[href="#top"]').forEach(link=>link.onclick=e=>{
  e.preventDefault();
  releaseWorkEntry();
  if(location.hash)history.replaceState(history.state,'',location.pathname+location.search);
  if(reduced.matches){manual();scrollTo(0,0);wake();return}
  if(!scrollY&&!playhead)return;
  const travel=Math.max(0,scrollY-distance)/innerHeight;
  const travelMs=Math.min(1050,540*Math.sqrt(travel));
  animation={from:scrollY,begin:performance.now(),rewind:playhead,travel:travelMs,
    duration:travelMs+Math.max(420,1760*Math.sqrt(playhead/finishMs))};
  wake();
});
// A direct section link can skip the introductory scroll, just like a
// restored reading position. Ordinary scrolling still waits for all projects.
function goToSection(id){
  if(!['about','words','recognition'].includes(id))return;
  const skip=playhead<finishMs;
  manual();forming=true;playhead=finishMs;progress=1;syncScroll();
  const target=document.getElementById(id);
  target.scrollIntoView({behavior:skip||reduced.matches?'instant':'smooth'});
  wake();
}
window.addEventListener('portfolio-section',event=>goToSection(event.detail));
window.addEventListener('hashchange',()=>goToSection(location.hash.slice(1)));
work.addEventListener('focusin',e=>{
  if(!e.target.matches(':focus-visible'))return;
  // Keyboard navigation must not wait for a thumbnail to become visible.
  manual();forming=true;playhead=finishMs;progress=1;syncScroll();
  if(scrollY<distance)scrollTo(0,distance);
  wake()
});
work.addEventListener('focusout',wake);
function setPlaying(on){
  playing=on;
  root.classList.toggle("motion-paused",!on);
  const label=(on?'Pause':'Play')+' animation';
  pause.setAttribute('aria-label',label);pause.title=label;
  pause.querySelector('path').setAttribute('d',on?'M4 2H6V14H4ZM10 2H12V14H10Z':'M4 2L14 8L4 14Z');
  wake();
}
pause.onclick=()=>setPlaying(!playing);
reduced.addEventListener('change',()=>{manual();setPlaying(!reduced.matches);resize()});
addEventListener('scroll',wake,{passive:true});
addEventListener('resize',resize);
addEventListener('pageshow',resize);
document.addEventListener('visibilitychange',wake);
for(const image of work.querySelectorAll('img'))if(!image.complete)image.addEventListener('load',resize,{once:true});
setPlaying(!reduced.matches);
resize();
goToSection(location.hash.slice(1));
