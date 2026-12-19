(() => {
const lifetime = new AbortController();
const {signal} = lifetime;
// Play only the selected demo in each visible frame. A poster remains if autoplay is blocked.
const visible=new Set();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function start(video){
  if(signal.aborted || document.hidden || !visible.has(video) || video.closest('[aria-hidden="true"]'))return;
  if(reducedMotion.matches && (video.classList.contains('overview') || video.ended))return;
  video.muted=true;
  video.play().catch(()=>{ /* Browser playback preferences take precedence. */ });
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const video=entry.target;
    if(entry.isIntersecting && entry.intersectionRatio>=.35){
      visible.add(video);
      start(video);
    }else{
      visible.delete(video);
      video.pause();
    }
  }
},{threshold:[0,.35]});
const videos=document.querySelectorAll('video');
for(const video of videos){
  video.loop=!reducedMotion.matches && !video.classList.contains('overview');
  observer.observe(video);
}
document.addEventListener('visibilitychange',()=>{
  for(const video of visible)document.hidden?video.pause():start(video);
},{signal});
reducedMotion.addEventListener('change',()=>{
  for(const video of videos)video.loop=!reducedMotion.matches && !video.classList.contains('overview');
},{signal});

for(const figure of document.querySelectorAll('.demo figure')){
  const gallery=figure.querySelector('.gallery');
  const clips=[...gallery.querySelectorAll('.clip')];
  if(clips.length<2)continue;
  const previous=figure.querySelector('.previous');
  const next=figure.querySelector('.next');
  // The next slide peeks in even when a two-video gallery wraps around.
  const peek=document.createElement('div');
  peek.className='clip peek';
  peek.setAttribute('inert','');
  const poster=new Image();
  poster.alt='';
  peek.append(poster);
  gallery.append(peek);
  let active=0;
  function update(){
    const video=clips[active].querySelector('video');
    poster.src=clips[(active+1)%clips.length].querySelector('video').poster;
    const caption=figure.querySelector('figcaption span');
    caption.dataset.copy=video.dataset.caption;
    caption.textContent=video.getAttribute('aria-label');
    figure.querySelector('output').textContent='0'+(active+1)+' / 0'+clips.length;
  }
  function change(step){
    const outgoing=clips[active];
    const old=outgoing.querySelector('video');
    old.pause();
    visible.delete(old);
    outgoing.setAttribute('aria-hidden','true');
    active=(active+step+clips.length)%clips.length;
    const clip=clips[active];
    clip.removeAttribute('aria-hidden');
    const video=clip.querySelector('video');
    if(video.readyState)video.currentTime=0;
    update();
    visible.add(video);
    start(video);
    if(reducedMotion.matches)return;
    const left='translateX(calc(-1 * var(--stride)))',right='translateX(var(--stride))';
    function slide(el,from,to){
      el.animate({transform:[from,to],visibility:['visible','visible']},{duration:320,easing:'ease'});
    }
    slide(outgoing,'none',step>0?left:right);
    slide(clip,step>0?right:left,'none');
  }
  previous.addEventListener('click',()=>change(-1));
  next.addEventListener('click',()=>change(1));
  update();
}

const chapters=[...document.querySelectorAll('main section[id]')];
const links=[...document.querySelectorAll('.chapters a')];
const picker=document.querySelector('.picker select');
function updateChapter(){
 const edge=Math.min(window.innerHeight*.38,320);
 const atEnd = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 5;
 const current=atEnd ? chapters.at(-1) : chapters.filter(s=>s.getBoundingClientRect().top<=edge).at(-1) || chapters[0];
 for (const link of links) {
   if(link.hash==='#'+current.id)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
 }
 const value=chapters[0].getBoundingClientRect().top>edge?'top':current.id;
 if(picker.value!==value)picker.value=value;
}
picker.addEventListener('change',()=>{location.hash=picker.value});
window.addEventListener('scroll',updateChapter,{passive:true,signal});
window.addEventListener('resize',updateChapter,{signal});
updateChapter();

const dialog=document.querySelector('dialog');
document.querySelector('.enlarge').addEventListener('click',()=>{
 dialog.querySelector('img').src=document.querySelector('.enlarge img').src;
 dialog.showModal();
});
dialog.addEventListener('click',event=>{if(event.target===dialog || event.target.closest('button'))dialog.close()});

document.addEventListener('portfolio-unmount',()=>{
 lifetime.abort();
 observer.disconnect();
 visible.clear();
},{once:true});
})();
