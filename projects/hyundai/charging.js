// Watch the stationary anchors so a sliding label never changes its own trigger.
const motion=matchMedia('(prefers-reduced-motion:reduce)');
const pieces=document.querySelectorAll('.charge-panel > *');
function setMotion(){
 observer.disconnect();
 for(const piece of pieces){
   piece.classList.toggle('entering',!motion.matches);
   if(!motion.matches)observer.observe(piece);
 }
}
const observer=new IntersectionObserver(entries=>{
 for(const entry of entries){
   entry.target.classList.toggle('entering',entry.intersectionRatio<.5);
 }
},{threshold:.5});
motion.addEventListener('change',setMotion);
setMotion();

// A fit-to-height preview can be smaller than these tall diagrams on the page.
// Start at reading size, centered on the first row. A second click fits the overview.
const viewer=document.querySelector('dialog');
for(const trigger of document.querySelectorAll('#personas .plate button, #journey .plate button')){
 trigger.addEventListener('click',()=>{
   viewer.classList.add('expanded');
   const centerDiagram=()=>{
     viewer.scrollTo({left:(viewer.scrollWidth-viewer.clientWidth)/2,top:0});
   };
   const diagram=viewer.querySelector('img');
   if(diagram.complete)centerDiagram();
   else diagram.addEventListener('load',centerDiagram,{once:true});
 });
}
