function render() {
    for (const [id, p, fn] of [['topPlayer', 1, playerView], ['bottomPlayer', 0, playerView], ['topHand', 1, handView], ['bottomHand', 0, handView]])
        $(id).replaceChildren(fn(p));
    const mid = $('middle');
    mid.replaceChildren(el('b', '', `TURN ${state.turn} / P${state.active + 1}`), button('Pass turn', pass, 'primary'), button('Attack ↗', () => startArrow('attack'), mode === 'attack' ? 'active' : ''), button('Activate ↗', () => startArrow('activation'), mode === 'activation' ? 'active' : ''), button('Mark only', () => endArrow(null)), button('Clear indicators', () => change('Indicators cleared', () => state.arrows = [])), button('Cancel', () => { mode = null; sources = []; selected = null; render(); }));
    renderInspector();
    $('log').replaceChildren(...state.log.map(t => el('div', '', t)));
    $('undoBtn').disabled = !undo.length;
    $('redoBtn').disabled = !redo.length;
    requestAnimationFrame(drawArrows);
}
