(() => {
  const refresh = document.getElementById('refresh');
  const scores = document.getElementById('scores');
  const status = document.getElementById('rating-status');
  const formats = ['Bullet', 'Blitz'];
  const key = 'freezypopsicle.ratings.v1';
  let checked = '';

  function show({ ratings, time }) {
    if (!Array.isArray(ratings) || !formats.some((_, i) => Number.isInteger(ratings[i]))) throw Error('No ratings');
    scores.replaceChildren(...formats.map((name, i) => {
      const group = document.createElement('div');
      const label = document.createElement('dt');
      const value = document.createElement('dd');
      label.textContent = name;
      value.textContent = Number.isInteger(ratings[i]) ? ratings[i] : '—';
      group.append(label, value);
      return group;
    }));
    scores.hidden = false;
    checked = new Date(time).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
  }

  async function update() {
    refresh.disabled = true;
    status.textContent = 'Checking Chess.com…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://api.chess.com/pub/player/freezypopsicle/stats',
        {signal: controller.signal, cache: 'no-store', credentials: 'omit'});
      if (!response.ok) throw Error('Ratings unavailable');
      const data = await response.json();
      const ratings = formats.map(name => data['chess_' + name.toLowerCase()]?.last?.rating ?? null);
      const snapshot = {ratings, time: Date.now()};
      show(snapshot);
      status.textContent = 'Checked ' + checked + ' · Chess.com ratings may be delayed.';
      try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch {}
    } catch {
      status.textContent = checked ? 'Offline copy · Last checked ' + checked :
        'Ratings unavailable. Open my Chess.com profile above to see them.';
    } finally {
      clearTimeout(timer);
      refresh.disabled = false;
    }
  }

  try { show(JSON.parse(localStorage.getItem(key))); } catch {}
  refresh.hidden = false;
  refresh.addEventListener('click', update);
  update();
})();