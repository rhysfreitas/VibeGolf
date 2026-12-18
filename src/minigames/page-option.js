// A start-screen choice the page has to be set up for (a scene, or a way of playing with its own turn flow): the kit
// shows the choice as one of its options, ?<opt>=<id> picks one, the pick is remembered, and a tap on another one
// reloads the page into it. The scenes of the newer games do this by hand; this is the same thing as a helper.
export function pageOption(gameId, opt, choices) {
  const KEY = `vibegolf.mg.${gameId}.opt.${opt}`;
  let stored = null; try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* private mode */ }
  const cur = choices.find(c => c.id === new URLSearchParams(location.search).get(opt)) || choices.find(c => c.id === stored) || choices[0];
  try { localStorage.setItem(KEY, JSON.stringify(cur.id)); } catch (e) { /* private mode */ }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest(`[data-opt="${opt}"]`); if (!b || b.dataset.val === cur.id) return;
    try { localStorage.setItem(KEY, JSON.stringify(b.dataset.val)); } catch (err) { /* private mode */ }
    const u = new URL(location.href); u.searchParams.set(opt, b.dataset.val); location.replace(u);
  }, true);
  return cur;
}
