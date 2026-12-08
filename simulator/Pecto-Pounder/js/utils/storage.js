function download(name, data, type) { const url = URL.createObjectURL(new Blob([data], { type })), a = el('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
$('saveBtn').onclick = () => download(
    'Pecto-match.json',
    JSON.stringify({
        version: 2,
        state,
        cfg
    }, null, 2),
    'application/json'
);

$('loadBtn').onclick = () => $('matchInput').click();

$('matchInput').onchange = async () => {
    try {
        if (x.version !== 2 || !Array.isArray(x.state?.players) || x.state.players.length !== 2) throw Error("Invalid match file");
        if (!confirm('Replace current match?')) return;
        
        state = x.state;
        Object.assign(cfg, x.cfg);
        undo = [];
        redo = [];
        selected = null;
        mode = null;
        sources = [];
        render();
        note('Match loaded.');
    }
    catch (e) { note(e.message); }
    finally { $('matchInput').value = ''; }
};
