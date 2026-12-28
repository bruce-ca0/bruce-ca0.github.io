(() => {
  const root = document.querySelector('#filter');
  const el = id => root.querySelector('#'+id);
  const r = el('ohms'), f = el('hz');
  // Unity-gain Sallen–Key with equal resistors and C1/C2 = 2 gives Q = 1/sqrt(2).
  const cutoff = () => 1 / (2 * Math.PI * r.valueAsNumber * Math.sqrt(20e-9 * 10e-9));
  const x = hz => 38 + 304 * Math.log10(hz / 100) / 3;
  const y = db => 14 - 128 * db / 60;
  const db = (hz, fc) => -10 * Math.log10(1 + (hz / fc) ** 4);
  const toHz = step => 100 * 10 ** (step / 200);
  const kHz = hz => (hz/1000).toFixed(2) + ' kHz';
  let inputHz;
  function draw() {
    const fc = cutoff();
    const points = [];
    for (let i=0; i<=600; i+=4) {
      const hz = toHz(i);
      points.push(x(hz).toFixed(2) + ',' + y(db(hz, fc)).toFixed(2));
    }
    el('curve').setAttribute('d', 'M' + points.join('L'));
    el('cut-line').setAttribute('d', 'M' + x(fc) + ' 14V142');
    el('resistance').textContent = (r.valueAsNumber/1000).toFixed(3) + ' kΩ';
    r.setAttribute('aria-valuetext', r.value + ' ohms');
    el('fc').textContent = kHz(fc);
    probe(inputHz);
  }
  function probe(hz = toHz(f.valueAsNumber)) {
    inputHz = hz;
    const value = db(hz, cutoff());
    const mv = 1000 * 10 ** (value/20);
    el('probe').setAttribute('cx', x(hz));
    el('probe').setAttribute('cy', y(value));
    el('frequency').textContent = kHz(hz);
    f.setAttribute('aria-valuetext', kHz(hz));
    el('gain').textContent = Number(value.toFixed(2)) + ' dB';
    el('volts').textContent = mv.toFixed(1) + ' mVpp';
    el('plot-title').textContent = 'At ' + kHz(hz) + ' the gain is ' + el('gain').textContent + '. Cutoff ' + kHz(cutoff());
  }
  function setFrequency(hz) {
    f.value = 200 * Math.log10(hz/100);
    probe(hz);
  }
  function reset() {
    r.value = r.defaultValue;
    draw();
    setFrequency(cutoff());
  }
  r.oninput = draw;
  f.oninput = () => probe();
  root.querySelectorAll('[data-ratio]').forEach(button => {
    button.onclick = () => setFrequency(cutoff() * Number(button.dataset.ratio));
  });
  root.querySelector('.reset').onclick = reset;
  reset();
})();
