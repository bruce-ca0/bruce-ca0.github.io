const knot=document.querySelector('#knot');
const shape=document.querySelector('#shape');
const figures=[
  ['knot-0.webp','Trefoil knot'],
  ['knot-3.webp','Torus knot (3,4)'],
  ['knot-4.webp','Cinquefoil knot']
];
let mode=0;
shape.disabled=false;
shape.onclick=()=>{
  mode=(mode+1)%figures.length;
  const [src,name]=figures[mode];
  knot.src=src;
  knot.alt='Orange wireframe '+name;
  shape.querySelector('small').textContent='Fig. 0'+(mode+1)+'  '+name;
};
// Rotate the existing bitmap on drag instead of rebuilding thousands of faces.
let prev, rotation=0, pending=false;
knot.onpointerdown=e=>{knot.setPointerCapture(e.pointerId);prev=e.clientX};
knot.onpointermove=e=>{
  if(!knot.hasPointerCapture(e.pointerId))return;
  rotation+=(e.clientX-prev)*.45;prev=e.clientX;
  if(pending)return;
  pending=true;
  requestAnimationFrame(()=>{
    knot.style.transform='rotate('+rotation+'deg)';
    pending=false;
  });
};
// Only animate each element as it first enters the viewport.
if(typeof IntersectionObserver!=='undefined' && matchMedia('(prefers-reduced-motion: no-preference)').matches){
  const reveal=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      target.classList.add('arrive');
      reveal.unobserve(target);
    }
  });
  document.querySelectorAll('article,.row,#contact').forEach(el=>reveal.observe(el));
}
