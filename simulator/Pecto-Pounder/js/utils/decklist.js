function parseDeck(t) {
    const cardIDs = [];
    const bad = [];

    for (const raw of t.replace(/^\uFEFF/, "").split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;

        const match = line.match(/^(\d+)\s+(.+)$/);
        if (!match || +match[1] < 1 || +match[1] > 200) {
            bad.push(line);
            continue;
        }

        const id = getCardID(match[2].trim());
        if (!id) {
            bad.push(line);
            continue;
        }

        for (let i = 0; i < +match[1]; i++) cardIDs.push(id);
    }

    return { cardIDs, bad };
}