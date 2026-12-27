const {sin,cos,PI,hypot}=Math, tau=2*PI;
const knot=document.querySelector('#knot'),ctx=knot.getContext('2d');
const unit=v=>v.map(x=>x/hypot(...v));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
let angle=-.33, mode=0;
function curve(t){
  const p=mode===1?3:2,q=mode===0?3:mode===1?4:5,r=2+.91*cos(q*t);
  return [r*cos(p*t),r*sin(p*t),1.15*sin(q*t)];
}
function draw(){
  const faces=[],n=mode?260:190,m=36;
  let last;
  for(let i=0;i<=n;i++){
    const t=tau*i/n,c=curve(t),d=unit(curve(t+.0001).map((x,k)=>x-c[k]));
    const u=unit(cross(d,[0,0,1])),v=cross(d,u),ring=[];
    for(let j=0;j<=m;j++){
      const a=j*tau/m;
      const [x,y,z]=c.map((x,k)=>x+(mode ? .44 : .77)*(cos(a)*u[k]+sin(a)*v[k]));
      const X=x*cos(angle)-y*sin(angle),Y=x*sin(angle)+y*cos(angle);
      ring.push([X,Y*.93-z*.367,z*.93+Y*.367]);
      if(i&&j){
        const points=[last[j-1],last[j],ring[j],ring[j-1]];
        faces.push({points,z:points.reduce((s,p)=>s+p[2],0)/4});
      }
    }
    last=ring;
  }
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const {points:[[x,y]]} of faces){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const scale=Math.min(1050/(right-left),860/(bottom-top));
  ctx.clearRect(0,0,1100,900);
  ctx.lineWidth=1.85;ctx.lineJoin='round';
  for(const {points,z} of faces.sort((a,b)=>a.z-b.z)){
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(550+(x-(left+right)/2)*scale,450+(y-(top+bottom)/2)*scale);
    ctx.closePath();
    ctx.fillStyle='hsl(22 100% '+(88+4*z)+'%)';
    ctx.fill();ctx.strokeStyle='#f54b0a';ctx.stroke();
  }
}
draw();
const shape=document.querySelector('#shape');
shape.onclick=()=>{
  mode=(mode+1)%3;
  const name=['Trefoil knot','Torus knot (3,4)','Cinquefoil knot'][mode];
  shape.querySelector('small').textContent='Fig. 0'+(mode+1)+'  '+name;
  knot.setAttribute('aria-label','Orange wireframe '+name);
  draw();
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
let seed=712;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const [chart,gan]=Array.from(document.querySelectorAll('article canvas'),el=>el.getContext('2d'));
function line(c,color,w,...xy){
  c.beginPath();
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function grid(c,bg,stroke,size){
  c.fillStyle=bg;c.fillRect(0,0,800,480);
  for(let i=0;i<=800;i+=size){
    line(c,stroke,1,i,0,i,480);line(c,stroke,1,0,i,800,i);
  }
}
grid(chart,'#142923','#365046',60);
let y=380;
for(let x=0;x<820;x+=16){
  let next=382-x*.34+50*sin(x/57)+25*sin(x/19)+70*(random()-.5);
  const color=next<y?'#bdff83':'#6ca18b';
  line(chart,color,2,x,Math.min(y,next)-random()*40,x,Math.max(y,next)+random()*40);
  chart.fillStyle=color;chart.fillRect(x-5,y,10,next-y||2);y=next;
}
gan.fillStyle='#251939';gan.fillRect(0,0,800,480);
for(let i=0;i<7800;i++){
  const r=random()**.7*470,a=i%3*tau/3+r/98+random()**3*.95;
  gan.fillStyle=['#caa1ff','#ffb099','#8770f5'][i%3];
  gan.fillRect(400+r*cos(a)+random()*25,240+.8*r*sin(a)+random()*16,4,4);
}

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
