import './contact.js?v=4';
import {prepareDither,smooth} from './nav-dither.js?v=2';
const style=document.createElement('link');
style.rel='stylesheet';
style.href='navigation.css?v=9';
document.head.append(style);
const host=document.createElement('div');
host.className='nav-study';
host.hidden=true;
host.innerHTML=`
 <a class="sqk-home" href="#top" aria-label="Sun-Q Kim, home">
  <svg viewBox="0 0 512 512" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="25" stroke-linecap="round" stroke-linejoin="round">
   <path d="M256 47H66.5V143.5H256.5V428.5H66.5V238H256.5M162.5 392V464.5M445.5 238L256.5 333L445 428"/>
  </svg>
 </a>
 <nav aria-label="Portfolio" class="top-bar">
  <button data-link="work">Work</button>
  <button data-link="about">About</button>
  <div class="insert" inert>
   <div class="extra"><button data-link="words">Kind words</button><button data-link="recognition">Recognition</button></div>
   <canvas aria-hidden="true"></canvas>
  </div>
  <sq-contact><a class="email" href="mailto:sqkim@berkeley.edu">Contact ↗</a></sq-contact>
 </nav>
`;
document.body.append(host);
const q=s=>host.querySelector(s);
const insert=q('.insert'),extra=q('.extra'),grain=q('.insert canvas');
const buttons=Array.from(host.querySelectorAll('[data-link]'));
host.dataset.surface='glass';
const identity=document.querySelector('.hero header'),title=document.querySelector('.intro h1');
function arrange(){
 title.before(identity);
 window.dispatchEvent(new Event('resize'));
}
q('.sqk-home').onclick=e=>{
 e.preventDefault();document.querySelector('.name').click();
 if(expanded)toggle(false);
};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let expanded=false,t=0,raf=0,width=0,drawDither;
const clamp=x=>Math.max(0,Math.min(x,1));
function render(){
 const amount=smooth(0,.74,t),alpha=smooth(.65,1,t);
 const opening=width*amount;
 insert.style.width=opening+'px';insert.inert=alpha<.85;
 extra.style.opacity=alpha;extra.style.transform='translateY('+(1-alpha)*3+'px)';
 drawDither(t,opening);
}
function measure(){
 width=Math.ceil(extra.getBoundingClientRect().width);
 drawDither=prepareDither(grain,width,extra.offsetHeight);
 render();
}
const sections=['recognition','words','about'].map(id=>document.getElementById(id));
function currentSection(){
 // The compact final row may never reach the top third of the viewport.
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-2 &&
    sections[0].getBoundingClientRect().top<innerHeight)return 'recognition';
 return sections.find(section=>section.getBoundingClientRect().top<innerHeight*.35)?.id||'work';
}
let highlighted;
function updateCurrent(){
 const id=expanded?currentSection():'';
 if(id===highlighted)return;
 highlighted=id;
 for(const button of buttons){
   if(button.dataset.link===id)button.setAttribute('aria-current','location');
   else button.removeAttribute('aria-current');
 }
}
function toggle(next){
 cancelAnimationFrame(raf);expanded=next;updateCurrent();
 const from=t,to=Number(next),start=performance.now(),ms=(next?1100:660)*Math.abs(to-from);
 if(reduce.matches||ms===0){t=to;render();return}
 function tick(now){
   const p=clamp((now-start)/ms);t=from+(to-from)*p;render();
   if(p<1)raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
}
let lastY=scrollY;
const inWork=()=>scrollY>innerHeight*.14;
const logo=q('.sqk-home');
function syncLogo(){
 // Track actual scroll independently of the navigation preview controls.
 const glass=reduce.matches?Number(scrollY>0):smooth(0,innerHeight*.14,scrollY);
 logo.style.setProperty('--glass',glass);
}
addEventListener('resize',syncLogo);
reduce.addEventListener('change',syncLogo);
function syncBar(){
 const y=scrollY;
 syncLogo();

 if(y>lastY && inWork() && !expanded)toggle(true);
 if(y<lastY && y<=innerHeight*.12 && expanded)toggle(false);
 if(expanded)updateCurrent();
 lastY=y;
}
addEventListener('scroll',syncBar,{passive:true});
for(const b of buttons)b.onclick=()=>{
 const id=b.dataset.link;
 if(id==='work'){
   if(scrollY<innerHeight*.38)document.querySelector('.jump').click();
   else document.getElementById('work').scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
 }else{
   window.dispatchEvent(new CustomEvent('portfolio-section',{detail:id}));
 }
 if(!expanded)toggle(true);
};
function show(){
 document.body.classList.add('with-nav');

 arrange();syncLogo();
 host.hidden=false;measure();lastY=scrollY;t=Number(inWork());toggle(inWork());
 new ResizeObserver(measure).observe(extra);
}
export const ready=new Promise(resolve=>{
 if(style.sheet){show();resolve();return}
 style.onload=()=>{show();resolve()};
 style.onerror=resolve;
});
