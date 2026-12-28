(async()=>{
function download(name,rows){
  const csv=rows.map(row=>row.map(value=>{
    let s=String(value);
    if(typeof value==='string' && /^[\s]*[=+@-]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download=name+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

const root=document.querySelector('#music'), $=s=>root.querySelector(s);
const finder=$('#finder'), seed=$('#seed'), unique=$('#unique'), status=$('#matches');
try{
  const response=await fetch('tracks.json?v=8');
  if(!response.ok)throw Error();
  const tracks=await response.json();
  const names=['Danceability','Energy','Acousticness','Valence','Tempo'];
  const title=t=>t[1]+' — '+t[2];
  const ranges=names.map((_,i)=>{
    const values=tracks.map(t=>t[i+3]);
    return Math.max(...values)-Math.min(...values)||1;
  });
  const weights=names.map(name=>{
    const label=document.createElement('label'),w=document.createElement('input'),value=document.createElement('output');
    w.type='range';w.min=0;w.max=5;w.value=2;
    w.setAttribute('aria-label',name+' weight');
    value.textContent=w.value;
    label.append(name,w,value);
    $('#weights').append(label);
    w.oninput=()=>{value.textContent=w.value;rank()};
    return w;
  });
  let picks=[];
  function select(index){
    finder.value='';
    search(index);
  }
  function search(index){
    const q=finder.value.trim().toLowerCase();
    const options=[];
    tracks.forEach((t,i)=>{
      if(title(t).toLowerCase().includes(q))options.push(new Option(title(t),i));
    });
    seed.replaceChildren(...options);
    if(index!==undefined)seed.value=index;
    seed.disabled=!options.length;
    rank();
  }
  function rank(){
    const start=tracks[seed.value];
    const w=weights.map(el=>el.valueAsNumber);
    const total=w.reduce((a,b)=>a+b,0);
    const list=$('#ranked');
    list.replaceChildren();
    $('.export').disabled=true;
    if(!start||!total){
      status.textContent=!start?'No matches. Try another search.':'Raise at least one weight.';
      return;
    }
    const artists=new Set(start[2].toLowerCase().split(', '));
    const sorted=tracks.map((track,index)=>{
      const squares=w.map((v,i)=>v*((start[i+3]-track[i+3])/ranges[i])**2);
      const score=100*(1-Math.sqrt(squares.reduce((a,b)=>a+b,0)/total));
      return {track,index,score};
    }).sort((a,b)=>b.score-a.score);
    picks=[];
    for(const item of sorted){
      const credits=item.track[2].toLowerCase().split(', ');
      if(item.track[0]===start[0]||(unique.checked&&credits.some(a=>artists.has(a))))continue;
      credits.forEach(a=>artists.add(a));
      picks.push(item);
      if(picks.length===5)break;
    }
    status.textContent='Top '+picks.length+' · Tap to compare';
    for(const {track,index,score} of picks){
      const d=document.createElement('details'),summary=document.createElement('summary');
      const text=document.createElement('div'),artist=document.createElement('sub'),badge=document.createElement('b');
      artist.textContent=track[2];text.append(track[1],artist);
      badge.textContent=score.toFixed(1)+'%';summary.append(text,badge);
      const table=document.createElement('table');
      const add=values=>{const row=table.insertRow();for(const x of values)row.insertCell().textContent=x};
      add(['Feature','Seed','Match']);
      names.forEach((name,i)=>add([name,...[start,track].map(t=>i===4?Math.round(t[i+3])+' BPM':t[i+3].toFixed(2))]));
      const use=document.createElement('button');
      use.textContent='Use as seed →';
      use.onclick=()=>{select(index);seed.focus()};
      d.append(summary,table,use);list.append(d);
    }
    $('.export').disabled=!picks.length;
  }
  finder.oninput=()=>search();
  seed.onchange=unique.onchange=rank;
  $('#shuffle').onclick=()=>select(Math.floor(Math.random()*tracks.length));
  $('.reset').onclick=()=>{
    unique.checked=true;
    weights.forEach(w=>{w.value=2;w.nextElementSibling.textContent='2'});
    select(0);
  };
  $('.export').onclick=()=>download('playlist',[['Seed','Track','Artist','Similarity %',...names,...names.map(n=>n+' weight')],...picks.map(({track,score})=>[title(tracks[seed.value]),track[1],track[2],score.toFixed(2),...track.slice(3),...weights.map(w=>w.value)])]);
  select(0);
}catch{status.textContent='Catalog unavailable. See the project on GitHub above.'}
})();