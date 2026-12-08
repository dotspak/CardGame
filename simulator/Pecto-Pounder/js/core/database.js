// Load printed card definitions; keep legacy fields for existing UI and saves.
let cards = [];
let db = new Map();
let art = new Map();
function index() {
    db = new Map(cards.map(card => [card.name.toLowerCase(), card]));
}
async function loadDatabase() {
    const response = await fetch('./data/pectoDB.json', { cache: 'no-store' });
    if (!response.ok)
        throw new Error(`Database request failed (${response.status}). Check data/pectoDB.json.`);
    const data = await response.json();
    if (!data.cards || Array.isArray(data.cards) || typeof data.cards !== 'object') {
        throw new Error('Invalid database: expected a cards object keyed by ID.');
    }
    const loaded = Object.entries(data.cards).map(([id, card]) => {
        if (!card.name || !Number.isFinite(card.lvl) || !Number.isFinite(card.force)) {
            throw new Error(`Invalid card definition: ${id}`);
        }
        return {
            ...card,
            id,
            subtype: (card.types || []).join('/'),
            keywords: (card.keywords || []).join(' · '),
            skill: card.activation || '',
            attacker: card.canAttack === false ? 'n' : 'y'
        };
    });
    if (!loaded.length)
        throw new Error('The database contains no cards.');
    return loaded;
}
async function reloadDatabase() {
    cards = await loadDatabase();
    index();
}
function cardData(c) { return db.get(c.name.toLowerCase()) || { name: c.name, lvl: '?', force: '?', subtype: '', keywords: '', text: 'Card not in current database.', skill: '', art: '' }; }
// Printed FORCE determines the badge, not the mutable in-game FORCE counter.
function forceKind(c) {
    const data = cardData(c);
    if (Number(data.force) === 0)
        return 'noforce';
    if (data.canAttack === false || data.attacker === 'n')
        return 'passive';
    return 'force';
}
