'use strict';
(() => {
const lifetime=new AbortController();
const {signal}=lifetime;
document.addEventListener('portfolio-unmount',()=>lifetime.abort(),{once:true});
const nav=document.querySelector('.chapters');
const menu=nav.querySelector('.chapter-menu');
const links=Array.from(nav.querySelectorAll('.segment>a'));
const rulers=links.map(link=>{
 const ticks=Array.from(link.parentElement.querySelectorAll('.ruler a'));
 link.parentElement.style.setProperty('--count',ticks.length);
 return ticks.map(tick=>({tick,section:document.getElementById(tick.hash.slice(1))}));
});
const sections=links.map(link=>document.getElementById(link.hash.slice(1)));
const mark=document.querySelector('.sqk-home');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.max(0,Math.min(1,n));
let stops=[],queued=false;

const toggles=nav.querySelectorAll('.ruler-toggle');
for(const toggle of toggles){
 toggle.addEventListener('click',()=>{
   const open=toggle.getAttribute('aria-expanded')==='false';
   for(const other of toggles)other.setAttribute('aria-expanded',String(open&&other===toggle));
   if(open)toggle.parentElement.parentElement.scrollTop=toggle.parentElement.offsetTop;
 });
}
function closeMenu(){
 for(const toggle of toggles)toggle.setAttribute('aria-expanded','false');
 menu.setAttribute('aria-expanded','false');
}
menu.addEventListener('click',()=>{
 if(menu.getAttribute('aria-expanded')==='true')closeMenu();
 else menu.setAttribute('aria-expanded','true');
});
document.body.addEventListener('click',event=>{
 if(!nav.contains(event.target)||event.target.closest('a'))closeMenu();
});
document.body.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
   closeMenu();
   menu.focus();
 }
});
nav.addEventListener('focusout',event=>{
 if(!nav.contains(event.relatedTarget))closeMenu();
});

// Each interval starts where the browser lands on the corresponding hash.
function measure(){
 const end=document.documentElement.scrollHeight-innerHeight;
 const position=section=>{
   const y=section.getBoundingClientRect().top+scrollY;
   return Math.max(0,Math.min(y-parseFloat(getComputedStyle(section).scrollMarginTop),end));
 };
 stops=sections.map(position);
 for(const group of rulers){
   for(const part of group)part.start=position(part.section);
 }
 stops.push(end);
 links.forEach((link,i)=>link.parentElement.style.setProperty('--size',Math.max(1,stops[i+1]-stops[i])));
 draw();
}
function draw(){
 queued=false;
 const y=scrollY;
 const visible=y>Math.min(stops[1]*.65,innerHeight*.5);
 nav.classList.toggle('shown',visible);
 if(!visible)closeMenu();
 mark.style.setProperty('--glass',clamp(y/(innerHeight*.14)));
 // Images settling after a deep link can shift its target by a few pixels.
 const cursor=y+8;
 const active=Math.max(0,stops.slice(0,-1).findLastIndex(start=>cursor>=start));
 links.forEach((link,i)=>{
   const progress=clamp((y-stops[i])/Math.max(1,stops[i+1]-stops[i]));
   link.style.setProperty('--progress',progress);
   if(i===active)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
   const current=i===active ? rulers[i].findLast(part=>part.start<=cursor) : null;
   for(const part of rulers[i]){
     if(part===current)part.tick.setAttribute('aria-current','location');
     else part.tick.removeAttribute('aria-current');
   }
 });
}
window.addEventListener('scroll',()=>{
 if(!queued){queued=true;requestAnimationFrame(draw)}
},{passive:true,signal});
window.addEventListener('resize',measure,{signal});
const layoutObserver=new ResizeObserver(measure);
layoutObserver.observe(document.querySelector('main'));
signal.addEventListener('abort',()=>layoutObserver.disconnect());
measure();

for(const slider of document.querySelectorAll('.compare-box input')){
 const box=slider.parentElement;
 const set=()=>{
   const before=slider.valueAsNumber;
   box.style.setProperty('--split',before+'%');
   box.dataset.side=before>50?'before':before<50?'after':'equal';
   slider.setAttribute('aria-valuetext',before+'% Before, '+(100-before)+'% After');
 };
 slider.addEventListener('input',set);
 slider.addEventListener('dblclick',()=>{
   slider.value=slider.defaultValue;
   set();
 });
 set();
}

// Preview one annotation at the pointer, or anchor it beside its screenshot.
let annotation=null;
// Measure the final frame before animating so the pinned note clears it immediately.
function animateFrame(button,previousWidth){
 if(reduced.matches)return;
 const scale=previousWidth/button.offsetWidth;
 if(Math.abs(scale-1)<.01)return;
 button.animate([{transform:'scale('+scale+')'},{transform:'scale(1)'}],{
   duration:220,easing:'cubic-bezier(.2,.7,.25,1)'
 }).onfinish=placeNote;
}
function closeNote(){
 if(!annotation)return;
 const {button,note,pinned}=annotation;
 const width=button.offsetWidth;
 button.setAttribute('aria-expanded','false');
 note.hidden=true;
 note.classList.remove('pinned','below');
 if(pinned)animateFrame(button,width);
 annotation=null;
}
function placeNote(){
 if(!annotation)return;
 const {button,note,pinned,x,y}=annotation;
 const rect=button.getBoundingClientRect();
 const gap=16;
 const right=document.documentElement.clientWidth-rect.right;
 const room=Math.max(right,rect.left);
 const below=pinned&&room<260;
 note.classList.toggle('below',below);
 if(below){
   note.style.cssText='';
   note.style.top=(button.offsetTop+button.offsetHeight)+'px';
   if(button.parentElement.matches(':last-child')){
     const extra=note.offsetTop+note.offsetHeight-button.parentElement.offsetHeight;
     button.closest('.unit').style.setProperty('--note-clearance',Math.max(0,extra-110)+'px');
   }
   return;
 }
 if(rect.bottom<0||rect.top>innerHeight){closeNote();return}
 note.style.width=pinned?Math.min(304,room-2*gap)+'px':'';
 const w=note.offsetWidth,h=note.offsetHeight;
 let left=x+gap+w>innerWidth-gap?x-gap-w:x+gap;
 let top=y+gap;
 if(pinned){
   left=right>=rect.left?rect.right+gap:rect.left-gap-w;
   top=rect.top+(rect.height-h)/2;
 }
 note.style.left=Math.max(gap,Math.min(left,innerWidth-gap-w))+'px';
 note.style.top=Math.max(gap,Math.min(top,innerHeight-gap-h))+'px';
}
for(const button of document.querySelectorAll('.chat-step .guide-media')){
 const note=button.nextElementSibling;
 function show(pinned,event){
   if(annotation?.button!==button)closeNote();
   const width=pinned?button.offsetWidth:0;
   annotation={button,note,pinned,x:event.clientX,y:event.clientY};
   note.hidden=false;
   note.classList.toggle('pinned',pinned);
   button.setAttribute('aria-expanded','true');
   placeNote();
   if(pinned)animateFrame(button,width);
 }
 button.addEventListener('pointermove',event=>{
   if(!annotation?.pinned&&event.pointerType!=='touch')show(false,event);
 });
 button.addEventListener('pointerleave',()=>{
   if(annotation?.button===button&&!annotation.pinned)closeNote();
 });
 button.addEventListener('click',event=>{
   if(annotation?.button===button&&annotation.pinned)closeNote();
   else show(true,event);
 });
 note.querySelector('button').addEventListener('click',()=>{
   closeNote();
   button.focus({preventScroll:true});
 });
}
document.body.addEventListener('click',event=>{
 if(annotation&&!annotation.button.contains(event.target)&&!annotation.note.contains(event.target))closeNote();
});
document.body.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&annotation){
   if(annotation.note.contains(document.activeElement))annotation.button.focus({preventScroll:true});
   closeNote();
 }
});
window.addEventListener('scroll',()=>{
 if(annotation?.note.classList.contains('below'))return;
 if(annotation?.pinned)placeNote();
 else closeNote();
},{passive:true,signal});
window.addEventListener('resize',placeNote,{signal});

// Load only nearby demos. A manual pause survives scrolling away and back.
for(const video of document.querySelectorAll('video')){
 const figure=video.closest('figure');
 const button=figure.querySelector('.transport');
 let onscreen=false,paused=false;
 function sync(){
   if(!button)return;
   figure.classList.toggle('playing',!video.paused);
   button.setAttribute('aria-label',(video.paused?'Play ':'Pause ')+button.dataset.name);
 }
 function toggle(){
   paused=!video.paused;
   if(paused)video.pause();
   else video.play().catch(sync);
 }
 function auto(){
   if(signal.aborted||!onscreen||document.hidden||reduced.matches)video.pause();
   else if(!paused)video.play().catch(sync);
 }
 // Only interactive demos have a transport button and click-to-pause.
 if(button){
   video.addEventListener('play',sync);
   video.addEventListener('pause',sync);
   video.addEventListener('click',toggle);
   button.addEventListener('click',toggle);
   video.controls=false;
   button.hidden=false;
 }
 const near=new IntersectionObserver(([entry],observer)=>{
   if(!entry.isIntersecting)return;
   video.preload='auto';
   observer.disconnect();
 },{rootMargin:'480px 0px'});
 near.observe(video);
 const playback=new IntersectionObserver(([entry])=>{
   onscreen=entry.intersectionRatio>=.25;
   auto();
 },{threshold:[0,.25]});
 playback.observe(video);
 signal.addEventListener('abort',()=>{near.disconnect();playback.disconnect()});
 document.addEventListener('visibilitychange',auto,{signal});
 reduced.addEventListener('change',auto,{signal});
}

const modal=document.querySelector('dialog');
const enlarged=modal.querySelector('img');
for(const plate of document.querySelectorAll('.plate button')){
 plate.addEventListener('click',()=>{
   const img=plate.querySelector('img');
   enlarged.parentElement.className=img.closest('.artwork')?.className || 'artwork';
   enlarged.src=img.dataset.original||img.currentSrc||img.src;
   enlarged.alt=img.alt;
   enlarged.classList.toggle("paper-image",img.hasAttribute("data-paper"));
   enlarged.style.setProperty("--paper-mask",img.style.getPropertyValue("--paper-mask"));
   modal.showModal();
 });
}
modal.addEventListener('click',event=>{
 if(event.target===enlarged)modal.classList.toggle('expanded');
 else modal.close();
});
modal.addEventListener('close',()=>{
 modal.classList.remove('expanded');
 enlarged.removeAttribute('src');
});

// Clear only near-white pixels reachable from the perimeter. Keep white
// screens and labels inside the illustration opaque.
function maskExterior(ctx,queue,mask,kind){
 const {width:w,height:h}=mask;
 const pixels=ctx.getImageData(0,0,w,h).data;
 // Deployment cards fade at the top and bottom of each moving column.
 // Close only rows with both side strokes so the grid cannot leak inside.
 if(kind==='deployment'){
   // Column centers on the 640 x 360 matte, from Runtime through Chip.
   for(const center of [262,314,367,420,469]){
     for(let y=146;y<280;y++){
       const row=y*w;
       let left=center-21,right=center+21;
       while(left<center-15 && pixels[(row+left)*4]>=249)left++;
       while(right>center+15 && pixels[(row+right)*4]>=249)right--;
       if(right-left>=33){
         for(let x=left;x<=right;x++)pixels[(row+x)*4]=0;
       }
     }
   }
 }
 // The workflow videos have faint box edges and a thin encoding seam.
 // Seal the white area between matching edges even during a zoom or fade.
 if(kind==='workflow'){
   const axis=Math.round(w*.514);
   for(let y=0;y<h;y++){
     const row=y*w*4;
     let left=4,right=w-5;
     while(left<axis && pixels[row+4*left]>=253)left++;
     while(right>axis && pixels[row+4*right]>=253)right--;
     // A caption sits to the right of the final nine-step overview.
     const radius=Math.min(axis-left,right-axis);
     if(radius>6){
       for(let x=axis-radius;x<=axis+radius;x++)pixels[row+4*x]=0;
     }
   }
 }
 let head=0,tail=0;
 function visit(i){
   const p=i*4;
   if(!pixels[p+3] || Math.min(pixels[p],pixels[p+1],pixels[p+2])<250)return;
   pixels[p+3]=0;
   queue[tail++]=i;
 }
 for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 while(head<tail){
   const i=queue[head++];
   if(i%w>0)visit(i-1);
   if(i%w<w-1)visit(i+1);
   if(i>=w)visit(i-w);
   if(i<w*(h-1))visit(i+w);
 }
 new Uint32Array(mask.data.buffer).fill(0xffffffff);
 for(let i=0;i<tail;i++)mask.data[queue[i]*4+3]=0;
 ctx.putImageData(mask,0,0);
}

// Sample the mask separately to preserve the original image resolution.
function maskPaper(img) {
 const ratio=Math.min(1,2048/img.naturalWidth);
 const canvas=document.createElement('canvas');
 const w=canvas.width=Math.round(img.naturalWidth*ratio);
 const h=canvas.height=Math.round(img.naturalHeight*ratio);
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0,w,h);
 maskExterior(ctx,new Uint32Array(w*h),ctx.createImageData(w,h));
 // The white circulation area opens onto the road. Protect it even where
 // there is no closed outline between the road and the surrounding paper.
 if(img.dataset.paper==='plan'){
   ctx.fillStyle='#fff';
   ctx.beginPath();
   ctx.arc(w*.465,h*.546,w*.228,0,Math.PI*2);
   ctx.fill();
 }
 const css='url("'+canvas.toDataURL()+'")';
 img.style.setProperty('--paper-mask',css);
 if(enlarged.src===img.currentSrc)enlarged.style.setProperty('--paper-mask',css);
}
for(const img of document.querySelectorAll('img[data-paper]')){
 const refresh=()=>{
   img.style.removeProperty('--paper-mask');
   if(img.naturalWidth && !(img.dataset.paper==='thread' && img.currentSrc!==img.src))maskPaper(img);
 };
 if(img.complete)refresh();
 img.addEventListener('load',refresh);
}

// The animations move across a flattened white background. Reuse a small matte
// per decoded frame, then draw the original pixels at display resolution.
for(const video of document.querySelectorAll('video[data-paper]')){
 if(!video.requestVideoFrameCallback)continue;
 const matte=document.createElement('canvas');
 const w=matte.width=640,h=matte.height=Math.round(w*video.height/video.width);
 const kind=video.dataset.paper;
 const sample=matte.getContext('2d',{willReadFrequently:true});
 const queue=new Uint32Array(w*h),mask=sample.createImageData(w,h);
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 const output=canvas.getContext('2d');
 function drawFrame(){
   if(video.readyState<2)return;
   const width=Math.min(video.videoWidth,Math.round(video.getBoundingClientRect().width*devicePixelRatio));
   if(!width)return;
   if(canvas.width!==width){
     canvas.width=width;
     canvas.height=Math.round(width*video.videoHeight/video.videoWidth);
   }
   sample.drawImage(video,0,0,w,h);
   maskExterior(sample,queue,mask,kind);
   if(kind==='workflow'){
     sample.clearRect(0,0,w,1);
     sample.clearRect(0,0,1,h);
   }
   output.globalCompositeOperation='copy';
   output.drawImage(video,0,0,canvas.width,canvas.height);
   output.globalCompositeOperation='destination-in';
   output.drawImage(matte,0,0,canvas.width,canvas.height);
   if(!canvas.isConnected)video.after(canvas);
 }
 function render(){
   if(signal.aborted)return;
   drawFrame();
   video.requestVideoFrameCallback(render);
 }
 video.requestVideoFrameCallback(render);
 video.addEventListener('loadeddata',drawFrame);
 new ResizeObserver(drawFrame).observe(video);
}

})();
