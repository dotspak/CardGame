function parseDeck(t) {
    const names = [], bad = [];
    for (const raw of t.replace(/^\uFEFF/, '').split(/\r?\n/)) {
        const s = raw.trim();
        if (!s || s.startsWith('#'))
            continue;
        const m = s.match(/^(\d+)\s+(.+)$/);
        if (!m || +m[1] < 1 || +m[1] > 200) {
            bad.push(s);
            continue;
        }
        const d = db.get(m[2].trim().toLowerCase());
        if (!d) {
            bad.push(s);
            continue;
        }
        for (let i = 0; i < +m[1]; i++)
            names.push(d.name);
    }
    return { names, bad };
}
