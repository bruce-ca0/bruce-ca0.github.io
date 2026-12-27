// This small demo ranks fictional tracks by one feature. No audio or API calls.
const tracks = [
  ['Slow Tide',5], ['Dusk',17], ['Glass Lake',26], ['Summer Rain',35],
  ['Night Bus',46], ['Side Streets',58], ['After Hours',67],
  ['Overdrive',78], ['Rapid Transit',89], ['Final Lap',98]
];
const energy = document.querySelector('#energy');
function rankTracks(){
  const target = energy.valueAsNumber;
  const distance = track => Math.abs(track[1]-target);
  const top = tracks.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,3);
  document.querySelector('#level').textContent = target+'%';
  document.querySelector('#tracks').replaceChildren(...top.map(([title,value],i)=>{
    const row = document.createElement('li');
    const score = document.createElement('b');
    score.textContent = value+'%';
    row.append('0'+(i+1)+'   '+title,score);
    return row;
  }));
}
energy.addEventListener('input',rankTracks);
rankTracks();
energy.closest('.play').hidden=false;
