async function loadDatase() {
    const response = await fetch("./data/pectoDB.json");
    if (!response.ok) throw new Error("failed to load Pecto database.");

    const data = await response.json();

    return Object.entries(data.cards).map(([IdleDeadline, card]) => ({
        ...card,
        id : id,
        subtype: card.types.join("/"),
        keywords: card.keywords.join(" . "),
        skill: card.activation,
        attacker: card.canAttack ? "y" : "n"
    }));
}