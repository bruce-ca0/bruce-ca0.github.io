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

const root=document.querySelector('#market'), $=s=>root.querySelector(s);
const ticker=$('#ticker'), year=$('#year'), basis=$('#basis'), order=$('#order');
const source=['Registry results','FDA submission status','Issuer disclosure'];
const status=$('.metric');
try{
  const response=await fetch('events.json');
  if(!response.ok)throw Error();
  // Each row stores ticker, event date, source index, observed return and saved prediction.
  const data=await response.json();
  for(const name of [...new Set(data.map(r=>r[0]))].sort())ticker.add(new Option(name,name));
  let page=0, rows=[];
  const err=r=>Math.abs(r[3]-r[4]);
  const pct=x=>(x>0?'+':'')+x.toFixed(2)+'%';
  function render(){
    const count=rows.length;
    const pages=Math.ceil(count/5);
    $('#page').textContent=count?(page+1)+' / '+pages:'No events';
    $('#back').disabled=!page;
    $('#next').disabled=page+1>=pages;
    $('.export').disabled=!count;
    $('tbody').replaceChildren();
    for(const r of rows.slice(page*5,page*5+5)){
      const tr=$('tbody').insertRow();
      tr.insertCell().textContent=r[0];
      const date=document.createElement('sub');
      date.textContent=r[1];
      tr.cells[0].append(date);
      [pct(r[4]),pct(r[3]),err(r).toFixed(2)].forEach(v=>tr.insertCell().textContent=v);
    }
  }
  function filter(){
    page=0;
    rows=data.filter(([t,d,b])=>(!ticker.value||ticker.value===t)&&d.startsWith(year.value)&&(!basis.value||+basis.value===b));
    rows.sort([(a,b)=>err(b)-err(a),(a,b)=>err(a)-err(b),(a,b)=>b[1].localeCompare(a[1]),(a,b)=>Math.abs(b[3])-Math.abs(a[3])][order.value]);
    const chart=$('#distribution');
    chart.replaceChildren();
    if(rows.length){
      const title=document.createElement('strong');
      title.textContent='Absolute error · events by range (pp)';
      chart.append(title);
      const bins=[0,1,2,5,10,20,Infinity];
      bins.slice(0,-1).forEach((lo,i)=>{
        const hi=bins[i+1];
        const count=rows.filter(r=>err(r)>=lo&&err(r)<hi).length;
        const line=document.createElement('div'),bar=document.createElement('i');
        bar.style.width=(count/rows.length*100)+'%';
        line.append(hi===Infinity?'20+':lo+' to <'+hi,bar,count+' ('+(100*count/rows.length).toFixed(1)+'%)');
        chart.append(line);
      });
    }
    $('#errors').replaceChildren();
    if(rows.length){
      const mean=fn=>rows.reduce((sum,r)=>sum+fn(r),0)/rows.length;
      const model=mean(err),base=mean(r=>Math.abs(r[3]));
      const delta=Math.abs(model-base);
      status.textContent=rows.length+(rows.length===1?' event':' events')+' · Mean absolute error';
      for(const [name,value] of [['XGBoost',model],['Zero return',base]]){
        const line=document.createElement('div'),bar=document.createElement('i');
        bar.style.width=100*value/Math.max(model,base,.0001)+'%';
        line.append(name,bar,value.toFixed(3)+' pp');
        $('#errors').append(line);
      }
      const note=document.createElement('div');
      note.textContent=delta<.0005?'Errors equal to three decimals':'Model error is '+delta.toFixed(3)+' pp '+(model<base?'lower':'higher')+' than baseline.';
      $('#errors').append(note);
    }else status.textContent='No matching events. Try a different year or source.';
    render();
  }
  root.querySelectorAll('select').forEach(el=>el.onchange=filter);
  $('#back').onclick=()=>{page--;render()};
  $('#next').onclick=()=>{page++;render()};
  $('.reset').onclick=()=>{root.querySelectorAll('select').forEach(s=>s.selectedIndex=0);filter()};
  $('.export').onclick=()=>download('catalyst-results',[['Ticker','Date','Source','Predicted %','Observed %','Absolute error pp'],...rows.map(r=>[r[0],r[1],source[r[2]],r[4],r[3],err(r)])]);
  filter();
}catch{status.textContent='Results unavailable. Open Source data below for the original CSV.'}
})();