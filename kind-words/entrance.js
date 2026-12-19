(()=>{
 const wall=document.querySelector('#words #wall');
 const heading=document.getElementById('words-title');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 if(!wall||!heading||!window.IntersectionObserver||!wall.animate)return;

 const overlay=document.createElement('canvas');
 overlay.setAttribute('aria-hidden','true');
 const ctx=overlay.getContext('2d');
 if(!ctx)return;
 const effects=[];
 let raf;
 function reset(){
   cancelAnimationFrame(raf);
   for(const effect of effects)effect.cancel();
   effects.length=0;
   overlay.remove();
   wall.classList.remove('pending','drawing');
 }
 function reveal(node,delay,duration){
   effects.push(node.animate({opacity:[0,1]},{delay,duration,easing:'ease-out',fill:'backwards'}));
 }

 // Group nearby squares as in the About photo reveal, leaving the dot grid visible.
 function clusters(w,h,index){
   const tiles=[],unit=Math.max(15,Math.round(w/26));
   for(let x=8,i=0;x+unit<w-8;x+=unit,i++)for(let y=8,j=0;y+unit<h-8;y+=unit,j++){
     const noise=Math.sin(i*31.11+j*17.73+index*37.4)*43758.545;
     const n=noise-Math.floor(noise);
     const group=Math.sin((i>>2)*34+(j>>2)*117+index*61);
     tiles.push({x,y,n,step:unit/3,onset:155+95*y/h+45*group+75*n});
   }
   return tiles;
 }
 function paint({x,y,tiles},time){
   ctx.save();
   ctx.translate(x,y);
   for(const {x,y,n,step,onset} of tiles){
     const t=(time-onset)/245;
     if(t<=0||t>=1)continue;
     const pulse=Math.sin(t*Math.PI);
     const size=step*(.22+.28*pulse);
     ctx.globalAlpha=pulse*(.12+.26*n);
     ctx.fillStyle=n<.3?'#af6969':'#171717';
     for(let a=0;a<3;a++)for(let b=0;b<3;b++){
       ctx.fillRect(x+(a+.5)*step-size/2,y+(b+.5)*step-size/2,size,size);
     }
   }
   ctx.restore();
 }

 function draw(){
   reset();
   if(reduced.matches)return;
   const bounds=wall.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return;
   // DOM order goes down one column at a time. Use visual height for both layouts.
   const frames=Array.from(wall.querySelectorAll('figure'),(card,index)=>{
     const rect=card.getBoundingClientRect();
     const x=rect.left-bounds.left,y=rect.top-bounds.top,w=rect.width,h=rect.height;
     const delay=800*y/bounds.height+(x>1?35:0);
     return {card,x,y,delay,tiles:clusters(w,h,index)};
   });
   const finish=Math.max(...frames.map(frame=>frame.delay))+650;
   const scale=Math.min(2,devicePixelRatio);
   overlay.width=Math.round(bounds.width*scale);
   overlay.height=Math.round(bounds.height*scale);
   ctx.setTransform(overlay.width/bounds.width,0,0,overlay.height/bounds.height,0,0);
   wall.classList.add('drawing');
   wall.append(overlay);
   // Reveal the actual solid rules, keeping 8px clear for the corner crosses.
   // The right edge trails the left by 18% of the 800ms top-to-bottom sweep.
   effects.push(wall.animate({clipPath:[
     'polygon(-8px -8px, calc(100% + 8px) -8px, calc(100% + 8px) -18%, -8px -8px)',
     'polygon(-8px -8px, calc(100% + 8px) -8px, calc(100% + 8px) calc(100% + 8px), -8px 118%)'
   ]},{duration:944,easing:'linear'}));
   for(const {card,delay} of frames){
     for(const tick of card.querySelectorAll('.tick'))reveal(tick,delay,100);
     reveal(card.querySelector('.mark'),delay+250,180);
     reveal(card.querySelector('blockquote'),delay+320,210);
     reveal(card.querySelector('figcaption'),delay+410,200);
   }
   for(const tick of wall.querySelectorAll('.tick.low'))reveal(tick,finish-450,100);
   const start=performance.now();
   function tick(now){
     const elapsed=now-start;
     if(elapsed>=finish){reset();return}
     ctx.clearRect(0,0,bounds.width,bounds.height);
     for(const frame of frames)if(elapsed>=frame.delay)paint(frame,elapsed-frame.delay);
     raf=requestAnimationFrame(tick);
   }
   raf=requestAnimationFrame(tick);
 }
 // Watch the heading only while waiting. Crossing the line starts a single clock.
 function stopWatching(){
   window.removeEventListener('scroll',checkHeading);
   window.removeEventListener('resize',checkHeading);
 }
 function checkHeading(){
   if(heading.getBoundingClientRect().top>innerHeight*2/3)return;
   stopWatching();
   draw();
 }
 function arm(){
   stopWatching();
   reset();
   if(!reduced.matches)wall.classList.add('pending');
 }
 arm();
 new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting){arm();continue}
     if(reduced.matches)continue;
     window.addEventListener('scroll',checkHeading,{passive:true});
     window.addEventListener('resize',checkHeading);
     checkHeading();
   }
 }).observe(document.getElementById('words'));
 window.addEventListener('portfolio-section',event=>{
   if(event.detail==='words'&&!wall.classList.contains('pending')&&!reduced.matches)draw();
 });
 reduced.addEventListener('change',()=>{stopWatching();reset()});
 matchMedia('(max-width:760px)').addEventListener('change',()=>{
   if(wall.classList.contains('drawing'))reset();
 });
})();
