let database = {};
let nameIndex = new Map();
let art = new Map();

async function reloadDatabase() {
    const response = await fetch("./data/pectoDB.json", {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(`Database request failed (${response.status})`);
    }

    const data = await response.json();

    if (
        !data.cards ||
        typeof data.cards !== "object" ||
        Array.isArray(data.cards)
    ) {
        throw new Error("Invalid card database.");
    }

    database = data.cards;

    nameIndex = new Map(
        Object.entries(database).map(([id, card]) => [
            card.name.trim().toLowerCase(),
            id
        ])
    );
}

function getCard(id) { return database[id]; }
function getCardID(name) { return nameIndex.get(name.trim().toLowerCase()); }
function cardName(c) { return cardData(c).name; }

function cardData(c) {
    return getCard(c.cardID) || {
        name: "Unknown card",
        lvl: "?",
        force: "?",
        types: [],
        keywords: [],
        canAttack: false,
        text: "Card not in current database.",
        activation: "",
        art: ""
    };
}



function forceKind(c) {
    const data = cardData(c);

    if (data.force === 0) return "noforce";
    if (!data.canAttack) return "passive";

    return "force";
}