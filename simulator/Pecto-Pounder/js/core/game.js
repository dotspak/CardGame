function pass() {
    change(`P${state.active + 1} ends turn`, () => {
        state.active = 1 - state.active;
        state.turn++;
        state.arrows = [];
        const q = state.players[state.active];
        if (cfg.ready)
            q.board.forEach(c => {
                if (c)
                    c.used = false;
            });
        if (cfg.draw)
            drawRaw(state.active, cfg.draw);
        record(`P${state.active + 1} begins turn ${state.turn}`);
    });
    selected = null;
    mode = null;
    sources = [];
    render();
}

function newMatch() {
    if (!confirm('Restart match with the currently imported decklists?'))
        return;
    change('New match started', () => {
        const names = state.players.map(q => q.original.slice());
        state = { players: [player(), player()], active: 0, turn: 1, next: 1, arrows: [], log: [] };
        names.forEach((list, p) => { const q = state.players[p]; q.original = list; q.deck = list.map(make); shuffle(q.deck); drawRaw(p, cfg.opening); });
        if (!cfg.skipFirst)
            drawRaw(0, cfg.draw);
        selected = null;
        mode = null;
        sources = [];
    });
    if ($('modal').open)
        close();
}
