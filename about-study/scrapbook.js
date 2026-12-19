// The crosses and guides sit outside the photo, so its animated alpha mask
// can soften the edges without clipping the construction drawing.
(()=>{
 const paper=document.querySelector('#sq-about .sq-scrap');
 const gallery=paper.querySelector('.sq-photos');
 const source=new URL('media/',document.currentScript.src);
 const labels={studio:'Studio portrait of Sun-Q',dj:'Sun-Q behind the decks',dive:'Underwater',canyon:'Horseshoe Bend',hack:'Hackathon'};
 for(const [key,alt] of Object.entries(labels)){
   const photo=document.createElement('figure'),image=new Image();
   photo.className='sq-snap';photo.dataset.key=key;
   image.src=new URL(key+'.jpg',source);image.alt=alt;image.draggable=false;
   photo.append(image);gallery.append(photo);
   // Decode ahead of the entrance without holding the greeting for the last photo.
   image.decode().catch(()=>{});
 }
 const photos=Array.from(paper.querySelectorAll('.sq-snap'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const replay=paper.querySelector('.sq-replay');
 const frames=photos.map((photo,index)=>{
   const guides=document.createElement('span');
   guides.className='sq-draft';
   guides.setAttribute('aria-hidden','true');
   guides.innerHTML='<i></i><i></i><i></i><i></i><b></b><b></b>';
   const cover=document.createElement('canvas');
   cover.setAttribute('aria-hidden','true');
   cover.hidden=true;
   photo.append(cover,guides);
   return {photo,guides,cover,index,ctx:cover.getContext('2d')};
 });

 // Keep the idle mask in place underneath a second, unmasked exposure.
 // Each square fills on its own clock. Reversing reuses the same progress.
 function installHover({photo,index}){
   const image=photo.querySelector('img'),fill=document.createElement('canvas');
   fill.className='sq-fill';fill.setAttribute('aria-hidden','true');fill.hidden=true;
   photo.insertBefore(fill,image.nextSibling);
   const ctx=fill.getContext('2d');
   let progress=0,target=0,last=0,id=0;
   function paintFill(){
     const {width,height}=photo.getBoundingClientRect();
     const dpr=Math.min(devicePixelRatio,2);
     const w=Math.round(width*dpr),h=Math.round(height*dpr);
     if(fill.width!==w||fill.height!==h){fill.width=w;fill.height=h}
     ctx.clearRect(0,0,w,h);
     const tile=Math.round(Math.max(4,width/58)*dpr);
     ctx.fillStyle='#000';
     for(let x=0;x<w;x+=tile)for(let y=0;y<h;y+=tile){
       const hash=Math.sin((x/tile)*23.14+(y/tile)*73.21+index*9.7)*31219;
       const edge=Math.min(x,y,w-x-tile,h-y-tile);
       const delay=.38*(hash-Math.floor(hash))+.21*Math.max(0,1-Math.max(0,edge)/(tile*6));
       const t=Math.min(1,Math.max(0,(progress-delay)/.41));
       if(!t)continue;
       ctx.globalAlpha=t*t*(3-2*t);
       ctx.fillRect(x,y,tile,tile);
     }
     ctx.globalAlpha=1;
     ctx.globalCompositeOperation='source-in';
     const fit=photo.dataset.key==='studio'?Math.min:Math.max;
     const scale=fit(w/image.naturalWidth,h/image.naturalHeight);
     const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale;
     const pos=parseFloat(getComputedStyle(image).objectPosition.split(' ')[1])/100;
     ctx.drawImage(image,(w-dw)/2,(h-dh)*pos,dw,dh);
     ctx.globalCompositeOperation='source-over';
   }
   function tick(now){
     const step=reduced.matches?1:Math.min(1,(now-last)/540);
     last=now;id=0;
     progress=target?Math.min(1,progress+step):Math.max(0,progress-step);
     fill.hidden=!progress;
     photo.classList.toggle('filling',progress>0);
     if(progress)paintFill();
     if(progress!==target)id=requestAnimationFrame(tick);
   }
   function move(next){
     if(!image.naturalWidth)return;
     target=next;
     if(!id){last=performance.now();id=requestAnimationFrame(tick)}
   }
   photo.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')move(1)});
   photo.addEventListener('pointerleave',()=>move(0));
   new ResizeObserver(()=>{if(progress)paintFill()}).observe(photo);
 }
 frames.forEach(installHover);

 function prepare(frame){
   const {photo,cover,ctx,index}=frame;
   const w=cover.width=Math.round(photo.clientWidth*2);
   const h=cover.height=Math.round(photo.clientHeight*2);
   const unit=Math.max(12,Math.round(w/23));
   const tiles=[];
   // Nearby tiles share part of their timing to give the same patchy
   // reveal as the project covers. Only the square sizes change in idle.
   for(let x=0;x<w;x+=unit)for(let y=0;y<h;y+=unit){
     const i=x/unit,j=y/unit;
     const noise=Math.sin(i*31.11+j*17.73+index*37.4)*43758.545;
     const n=noise-Math.floor(noise);
     const group=Math.sin((i>>2)*34+(j>>2)*117+index*61);
     const onset=.34+.15*group+.21*n;
     tiles.push({x,y,n,onset});
   }
   Object.assign(frame,{tiles,unit});
   photo.classList.add('drawing');
   photo.querySelector('img').hidden=true;
 }

 function paint(frame,progress){
   const {ctx,tiles,unit,cover}=frame;
   ctx.clearRect(0,0,cover.width,cover.height);
   for(const {x,y,n,onset} of tiles){
     const remaining=Math.min(1,1-(progress-onset)/.30);
     if(remaining<=0)continue;
     ctx.fillStyle='#fafafa';
     ctx.globalAlpha=remaining;
     ctx.fillRect(x,y,unit,unit);
     const dot=Math.min(1,(progress-onset+.23)/.20);
     if(dot<=0)continue;
     ctx.fillStyle=n<.3?'#bb8686':'#171717';
     ctx.globalAlpha=dot*(.14+.4*n)*remaining;
     const size=unit*(.09+.1*dot);
     for(let a=0;a<3;a++)for(let b=0;b<3;b++){
       ctx.fillRect(x+(a+.5)*unit/3-size/2,y+(b+.5)*unit/3-size/2,size,size);
     }
   }
   ctx.globalAlpha=1;
 }

 // All guides finish before the portrait starts developing. Hold them
 // until even the last supporting photo has resolved, then fade together.
 const sketchStart=300,sketchStagger=28,sketchDuration=240;
 const photoStart=sketchStart+sketchStagger*(frames.length-1)+sketchDuration;
 const photoStagger=32,photoDuration=360;
 const fadeStart=photoStart+photoStagger*(frames.length-1)+photoDuration;
 const finish=fadeStart+140;
 const effects=[];
 let raf;
 function reset(){
   cancelAnimationFrame(raf);
   for(const effect of effects)effect.cancel();
   effects.length=0;
   paper.classList.remove('pending','staging');
   for(const {photo,cover} of frames){
     cover.hidden=true;
     photo.querySelector('img').hidden=false;
     photo.classList.remove('drawing');
   }
 }
 function animate(node,keyframes,delay,duration){
   effects.push(node.animate(keyframes,{delay,duration,fill:'backwards',easing:'ease-out'}));
 }
 function draw(){
   reset();
   if(reduced.matches||!paper.clientWidth||paper.inert)return;
   paper.classList.add('staging');
   for(const frame of frames)prepare(frame);
   animate(paper.querySelector('h3'),{opacity:[0,1]},0,160);
   paper.querySelectorAll('.sq-copy p').forEach((node,i)=>{
     animate(node,{opacity:[0,1]},125+i*65,180);
   });
   animate(paper.querySelector('.sq-top'),{opacity:[0,1]},100,170);
   if(replay)animate(replay,{opacity:[0,1]},fadeStart,finish-fadeStart);
   for(const {guides,index} of frames){
     const delay=sketchStart+index*sketchStagger;
     effects.push(guides.animate([
       {opacity:0},{opacity:1,offset:55/(finish-delay)},
       {opacity:1,offset:(fadeStart-delay)/(finish-delay)},{opacity:0}
     ],{duration:finish-delay,delay,fill:'backwards'}));
     const [across,down]=guides.querySelectorAll('b');
     // Clip the strokes so individual dashes keep their length as they draw.
     const horizontal=index%2?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
     const vertical=index%3?'inset(0 0 100% 0)':'inset(100% 0 0 0)';
     animate(across,{clipPath:[horizontal,'inset(0)']},delay+30,sketchDuration-30);
     animate(down,{clipPath:[vertical,'inset(0)']},delay+55,sketchDuration-55);
   }
   const start=performance.now();
   function tick(now){
     const elapsed=now-start;
     if(elapsed>=finish){reset();return}
     for(const frame of frames){
       const time=elapsed-photoStart-frame.index*photoStagger;
       if(time<0)continue;
       const image=frame.photo.querySelector('img');
       if(image.hidden)image.hidden=false;
       if(time>=photoDuration){
         if(!frame.cover.hidden)frame.cover.hidden=true;
       }else{
         if(frame.cover.hidden)frame.cover.hidden=false;
         paint(frame,time/photoDuration);
       }
     }
     raf=requestAnimationFrame(tick);
   }
   raf=requestAnimationFrame(tick);
 }
 if(replay)replay.onclick=draw;
 reduced.addEventListener('change',reset);
 paper.addEventListener('focusin',event=>{
   if(event.target!==replay&&paper.classList.contains('staging'))reset();
 });
 let entered=false;
 function update(){
   const active=!paper.closest('section').hidden&&!paper.inert;
   if(active&&!entered&&!reduced.matches)draw();
   else if(!active||reduced.matches)reset();
   entered=active;
 }
 if(!replay){
   // Start as the section heading arrives, before the greeting or photos.
   // Only rearm after the entire collage leaves the viewport.
   function arm(){
     entered=false;
     reset();
     if(!reduced.matches)paper.classList.add('pending');
   }
   const arrival=new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(entry.isIntersecting)update();
       else arm();
     }
   });
   arrival.observe(paper);
   // Explicitly selecting About while it's already in view replays it too.
   window.addEventListener('portfolio-section',event=>{
     if(event.detail!=='about'||!entered||reduced.matches)return;
     arm();
     const rect=paper.getBoundingClientRect();
     if(rect.top<innerHeight&&rect.bottom>0)update();
   });
   return;
 }
 const observer=new MutationObserver(update);
 observer.observe(paper.closest('section'),{attributeFilter:['hidden']});
 observer.observe(paper,{attributeFilter:['inert']});
 update();
})();
