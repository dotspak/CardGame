const player = () => ({ life: cfg.life, deck: [], hand: [], discard: [], void: [], board: Array(6).fill(null), original: [] });
let state = { players: [player(), player()], active: 0, turn: 1, next: 1, arrows: [], log: [] };
let undo = [], redo = [], selected = null, mode = null, sources = [], dragId = null;

function make(cardID) {
    const definition = getCard(cardID);

    if (!definition) {
        throw new Error(`Unknown card ID: ${cardID}`);
    }

    return {
        id: state.next++,
        cardID: cardID,
        force: definition.force,
        used: false,
        down: false,
        marks: 0
    };
}

function find(id) {
    for (let p = 0; p < 2; p++)
        for (const zone of ['deck', 'hand', 'discard', 'void', 'board']) {
            let i = state.players[p][zone].findIndex(c => c && c.id === id);
            if (i >= 0)
                return { p, zone, i, c: state.players[p][zone][i] };
        }
    return null;
}

function locLabel(z, i) { return z === 'board' ? (i < 3 ? 'front' : 'back') + ' ' + (i % 3 + 1) : z; }

function remove(l) {
    const a = state.players[l.p][l.zone];
    if (l.zone === 'board')
        a[l.i] = null;
    else
        a.splice(l.i, 1);
    return l.c;
}
