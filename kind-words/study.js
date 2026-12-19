(()=>{
const wall=document.querySelector('#wall'),reader=document.querySelector('#reader');
const motion=document.querySelector('#motion'),people=reader?.querySelector('.people');
const feature=reader?.querySelector('.feature');
const small=matchMedia('(max-width:760px)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
const ticker=()=>reader&&location.hash==='#scroll'&&!reduce.matches;
function mark(){
 const glyph=document.createElement('span');
 glyph.className='mark';glyph.setAttribute('aria-hidden','true');
 const shape=['0011100111','0110001100','1100011000','1111011110','1111011110','1111011110'];
 shape.forEach((row,y)=>[...row].forEach((value,x)=>{
   if(value==='0')return;
   const cell=document.createElement('i');
   cell.style.gridArea=(y+1)+' / '+(x+1);cell.style.setProperty('--phase',-((y*7+x*31)%21)/10+'s');
   glyph.append(cell);
 }));
 return glyph;
}
function credit(q){
 const name=document.createElement('strong'),role=document.createElement('span');
 name.textContent=q.name;role.textContent=q.role;role.className='role';return [name,role];
}
function ticks(parent,where){
 for(const position of where){
  const tick=document.createElement('i');tick.className='tick '+position;tick.setAttribute('aria-hidden','true');parent.append(tick);
 }
}
function compose(q,card=document.createElement('figure')){
 const block=document.createElement('blockquote'),by=document.createElement('figcaption');
 block.textContent=q.quote;by.append(...credit(q));card.replaceChildren(mark(),block,by);
 ticks(card,['','right']);return card;
}
function select(index){
 compose(kindWords[index],feature);ticks(feature,['low','low right']);
 for(const [i,person] of [...people.children].entries())person.setAttribute('aria-pressed',String(i===index));
 if(!reduce.matches)feature.querySelector('blockquote').animate([{opacity:.1},{opacity:1}],{duration:260});
}
if(reader){
kindWords.forEach((q,i)=>{
 const person=document.createElement('button');person.className='person';person.append(...credit(q));
 person.onclick=()=>select(i);people.append(person);
});
select(0);
}
function pause(value){
 motion.setAttribute('aria-pressed',String(value));motion.textContent=value?'Play':'Pause';wall.classList.toggle('paused',value);
}
if(motion)motion.onclick=()=>pause(!wall.classList.contains('paused'));
function display(){
 if(reader){
 const active=location.hash==='#index'?'#index':ticker()?'#scroll':'#grid';
 for(const link of document.querySelectorAll('.chooser nav a')){
  if(link.hash===active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  link.hidden=link.hash==='#scroll'&&reduce.matches;
 }
 reader.hidden=active!=='#index';wall.hidden=!reader.hidden;
 motion.hidden=!ticker();pause(false);
 }
 wall.classList.toggle('moving',ticker());wall.replaceChildren();
 if(wall.hidden)return;
 const cols=small.matches?[kindWords]:[kindWords.filter((q,i)=>i%2===0),kindWords.filter((q,i)=>i%2)];
 cols.forEach(list=>{
  const col=document.createElement('div'),strip=document.createElement('div'),chunk=document.createElement('div');
  col.className='column';strip.className='strip';strip.append(chunk);col.append(strip);wall.append(col);
  for(const q of list)chunk.append(compose(q));
  if(ticker()){
   const second=chunk.cloneNode(true);second.className='copy';second.setAttribute('aria-hidden','true');strip.append(second);
   strip.style.setProperty('--duration',Math.round(chunk.offsetHeight/22)+'s');
  }else ticks(col,['low','low right']);
 });
}
for(const mq of [small,reduce])mq.addEventListener('change',display);
if(reader)window.addEventListener('hashchange',display);
display();
})();
