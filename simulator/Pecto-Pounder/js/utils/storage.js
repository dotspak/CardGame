function download(name, data, type) { const url = URL.createObjectURL(new Blob([data], { type })), a = el('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
$('saveBtn').onclick = () => download('Pecto-match.json', JSON.stringify({ version: 1, state, cfg, cards }, null, 2), 'application/json');
$('loadBtn').onclick = () => $('matchInput').click();
$('matchInput').onchange = async () => {
    try {
        const x = JSON.parse(await $('matchInput').files[0].text());
        if (x.version !== 1 || !Array.isArray(x.state?.players) || x.state.players.length !== 2 || !Array.isArray(x.cards))
            throw Error('Invalid match file');
        for (const p of x.state.players) {
            if (!Number.isFinite(p.life) || !Array.isArray(p.board) || p.board.length !== 6 || !['deck', 'hand', 'discard', 'void', 'original'].every(k => Array.isArray(p[k])))
                throw Error('Invalid player state');
        }
        if (!confirm('Replace current match?'))
            return;
        state = x.state;
        Object.assign(cfg, x.cfg);
        cards = x.cards;
        index();
        undo = [];
        redo = [];
        selected = null;
        mode = null;
        sources = [];
        render();
        note('Match loaded.');
    }
    catch (e) {
        note(e.message);
    }
    finally {
        $('matchInput').value = '';
    }
};
