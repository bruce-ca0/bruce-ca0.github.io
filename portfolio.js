const copyButton=document.querySelector('#copyEmail');
let restore;
copyButton.onclick=async()=>{
  clearTimeout(restore);
  const link=document.querySelector('.email a');
  try{
    await navigator.clipboard.writeText(link.textContent);
    copyButton.textContent='Copied ✓';
  }catch{
    const range=document.createRange();
    range.selectNodeContents(link);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent='Selected · copy manually';
  }
  restore=setTimeout(()=>copyButton.textContent='Copy email',2500);
};

// Load each interactive module only when a visitor asks for it.
for (const panel of document.querySelectorAll('.demo[data-module]')) {
  function loadDemo() {
    if (!panel.open) return;
    panel.removeEventListener('toggle', loadDemo);
    const script = document.createElement('script');
    script.src = panel.dataset.module;
    script.onerror = () => {
      const lab = panel.querySelector('.lab');
      lab.textContent = 'Demo unavailable. Please reload or use the project links above.';
    };
    document.head.append(script);
  }
  panel.addEventListener('toggle', loadDemo);
  loadDemo();
}

const book=document.querySelector('#orderbook');
async function init(){
  if(!book.open)return;
  book.removeEventListener('toggle',init);
  const el=id=>book.querySelector('#'+id);
  const notes=[
    'The first buyer sets the best bid. There are no sellers yet.',
    'The new bid is higher, so it takes priority over order #1.',
    'The seller asks more than either buyer will pay. No trade occurs.',
    'Order #4 improves the best ask to 1001¢.',
    'Order #5 joins the queue behind #4 at the same price.',
    'At 1001¢, the earlier order fills first. Order #5 supplies the last 20 shares and keeps 40 in the queue.',
    'The buyer takes 40 shares at 1001¢ and 90 at 1005¢. The remaining 20 become the best bid at 1006¢.',
    'Removing order #2 leaves a gap between the two remaining bids.',
    'The seller receives the best available bid first, then fills the remaining 45 shares at 995¢.',
    'The last 35 shares trade at 995¢. Both sides are now empty.'
  ];
  try{
    const response=await fetch('replay.json');
    if(!response.ok)throw Error();
    const frames=await response.json();
    const step=el('step');
    step.max=frames.length;
    function paint(){
      const i=step.valueAsNumber-1;
      const {action,bids,asks,fills}=frames[i];
      el('stepNumber').textContent='Step '+(i+1)+' / '+frames.length;
      el('action').textContent=action;
      el('explanation').textContent=notes[i];
      el('earlier').disabled=el('start').disabled=i===0;
      el('later').disabled=i===frames.length-1;
      const table=el('depth');
      table.replaceChildren();
      for(const [side,orders] of [['Ask',asks],['Bid',bids]]){
        for(const [id,price,qty] of orders){
          const row=table.insertRow();
          [side,'#'+id,price,qty].forEach(v=>row.insertCell().textContent=v);
        }
      }
      if(!table.rows.length)table.insertRow().insertCell().textContent='Empty book';
      el('trades').textContent=fills.map(([id,p,q])=>'#'+id+' · '+q+' shares at '+p+'¢').join(' / ')||'No trades';
    }
    step.oninput=paint;
    el('earlier').onclick=()=>{step.stepDown();paint()};
    el('later').onclick=()=>{step.stepUp();paint()};
    el('start').onclick=()=>{step.value=1;paint()};
    paint();
  }catch{el('action').textContent='Replay unavailable. Open Replay data above.'}
}
book.addEventListener('toggle', init);
init();
