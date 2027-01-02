(() => {
  const refresh = document.getElementById('refresh');
  const scores = document.getElementById('scores');
  const status = document.getElementById('rating-status');
  const formats = ['Bullet', 'Blitz'];
  const key = 'freezypopsicle.ratings.v1';
  let previous = null;
  let checked = '';
  let restoreLabel;

  function show({ ratings, time }) {
    if (!Array.isArray(ratings) || !formats.some((_, i) => Number.isInteger(ratings[i]))) throw Error('No ratings');
    const unchanged = previous !== null && formats.every((_, i) => ratings[i] === previous[i]);
    if (!unchanged) scores.replaceChildren(...formats.map((name, i) => {
      const group = document.createElement('div');
      const label = document.createElement('dt');
      const value = document.createElement('dd');
      label.textContent = name;
      value.textContent = Number.isInteger(ratings[i]) ? ratings[i] : '—';
      group.append(label, value);
      return group;
    }));
    scores.hidden = false;
    previous = ratings;
    checked = new Date(time).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'medium'});
    return unchanged;
  }

  async function update(manual = false) {
    if (refresh.disabled) return;
    clearTimeout(restoreLabel);
    refresh.disabled = true;
    refresh.textContent = 'Checking…';
    status.textContent = 'Checking Chess.com…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://api.chess.com/pub/player/freezypopsicle/stats',
        {signal: controller.signal, cache: 'no-store', credentials: 'omit'});
      if (response.status === 429) throw Error('rate-limit');
      if (!response.ok) throw Error('Ratings unavailable');
      const data = await response.json();
      const ratings = formats.map(name => data['chess_' + name.toLowerCase()]?.last?.rating ?? null);
      const snapshot = {ratings, time: Date.now()};
      const hadRatings = previous !== null;
      const unchanged = show(snapshot);
      const result = unchanged ? 'Ratings unchanged' : hadRatings ? 'Ratings updated' : 'Ratings loaded';
      status.textContent = (manual ? result + ' · ' : '') + 'Checked ' + checked +
        ' · Chess.com updates may be delayed.';
      refresh.textContent = manual ? 'Checked ✓' : 'Refresh';
      if (manual) restoreLabel = setTimeout(() => { refresh.textContent = 'Refresh'; }, 2400);
      try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch {}
    } catch (error) {
      refresh.textContent = 'Retry';
      const reason = controller.signal.aborted ? 'Check timed out.' :
        error?.message === 'rate-limit' ? 'Chess.com is busy. Try again later.' :
        'Couldn’t refresh ratings.';
      status.textContent = reason + (checked ? ' Showing ratings from ' + checked + '.' :
        ' You can view my Chess.com profile above.');
    } finally {
      clearTimeout(timer);
      refresh.disabled = false;
    }
  }

  try { show(JSON.parse(localStorage.getItem(key))); } catch {}
  refresh.hidden = false;
  refresh.addEventListener('click', () => update(true));
  update();
})();