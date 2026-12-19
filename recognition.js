(()=>{
  const band=document.getElementById('recognition');
  if(!('IntersectionObserver' in window))return;
  band.querySelectorAll('li').forEach((item,i)=>item.style.setProperty('--index',i));

  // Keep the headings still. Start the line once there is space for the dates.
  const entrance=new IntersectionObserver(entries=>{
    const entry=entries[entries.length-1];
    if(!entry.isIntersecting){
      band.classList.replace('drawing','waiting');
    }else if(entry.intersectionRatio>=.4 || entry.boundingClientRect.top<=0){
      band.classList.replace('waiting','drawing');
    }
  },{threshold:[0,.4]});
  band.classList.add('waiting');
  entrance.observe(band);

  // Selecting Recognition while already here replays the entrance.
  window.addEventListener('portfolio-section',event=>{
    if(event.detail!=='recognition'||!band.classList.replace('drawing','waiting'))return;
    entrance.unobserve(band);
    entrance.observe(band);
  });
})();
