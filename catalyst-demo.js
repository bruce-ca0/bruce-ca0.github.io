// Illustrative quotes remain fixed while the visitor moves the decision date.
const decision = document.querySelector('#decision');
const expiries = [11,18,25];
function compareDates() {
  const day = Number(decision.value);
  const date = 'Jun ' + day;
  decision.setAttribute('aria-valuetext',date);
  document.querySelector('#when').textContent = date;
  document.querySelectorAll('.quotes div').forEach((cell,i)=>{
    const gap = expiries[i]-day;
    cell.querySelector('em').textContent = gap<0?'Before':gap===0?'Same day':'After';
    cell.classList.toggle('next',i===expiries.findIndex(d=>d>day));
  });
}
decision.addEventListener('input',compareDates);
compareDates();

decision.closest('.play').hidden=false;
