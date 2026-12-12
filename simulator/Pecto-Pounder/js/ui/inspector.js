function appendFormattedWords(container, text) {
    const icons = {
        FORCE: "./assets/icons/forceicon4.webp",
        NULL: "./assets/icons/passiveIcon.webp"
    };

    const pattern = /(?<![A-Za-z_])[A-Z]{2,}\b/g;
    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
        const word = match[0];

        container.append(
            document.createTextNode(
                text.slice(lastIndex, match.index)
            )
        );

        if (Object.hasOwn(icons, word)) {
            const img = el("img", "inline-stat-icon");

            img.src = icons[word];
            img.alt = word;
            img.title = word;

            container.append(img);
        } else {
            container.append(
                el("span", "effect-keyword", word)
            );
        }

        lastIndex = match.index + word.length;
    }

    container.append(
        document.createTextNode(text.slice(lastIndex))
    );
}

function formatCardText(text, className = "rules") {
    const container = el("div", className);

    const triggers = [
        "ENTER",
        "PERISH",
        "BEGIN",
        "END",
        "VICTOR",
        "MOVE"
    ];

    const activations = [
        "SKILL",
        "SPELL",
        "REUSE",
        "ASSIST"
    ];

    const pattern = new RegExp(
        `^(\\s*)(RITUAL|${triggers.join("|")}|${activations.join("|")}):`
    );

    const lines = text.split("\n");

    lines.forEach((line, index) => {
        const match = line.match(pattern);

        if (match) {
            const type = match[2];

            let style;

            if (type === "RITUAL")
                style = "ritual-label";
            else if (activations.includes(type))
                style = "activation-label";
            else
                style = "trigger-label";

            container.append(
                document.createTextNode(match[1]),
                el("span", style, type + ":")
            );

            appendFormattedWords(
                container,
                line.slice(match[0].length)
            );
        } else {
            appendFormattedWords(container, line);
        }

        if (index < lines.length - 1) {
            container.append(document.createTextNode("\n"));
        }
    });

    return container;
}

function renderInspector() {
    const n = $('inspect'), l = find(selected);
    n.replaceChildren();
    
    if (!l) {
        n.append(el('div', 'placeholder', 'Select a card to inspect'), el('div', 'hint', 'Import a deck for each player to get started.'));
        return;
    }
    
    const c = l.c, d = cardData(c);
    if (c.down) {
        const back = el('img', 'bigart back-art');
        back.src = ASSETS.back;
        n.append(back, el('div', 'detailname', 'Face-down card'));
    } else {
        n.append(picture(c, true) || el('div', 'placeholder', 'Artwork unavailable'), el('div', 'detailname', cardName(c)), (() => { const row = el('div', 'inspector-stats'); row.append(statIcon('lvl', d.lvl), forceBadge(c), el('small', '', `Printed FORCE ${d.force} · ${d.types.join(" / ") || 'No type'}`)); return row; })());
        if (d.keywords.length) {
            const keywords = el("div", "keywords");

            keywords.append(
                el(
                    "span",
                    "effect-keyword",
                    d.keywords.join(" · ")
                )
            );

            n.append(keywords);
        }
        if (d.text) n.append(formatCardText(d.text));
        if (d.activation) {
            const k = d.activation.match(
                /^\s*(SKILL|REUSE|SPELL|ASSIST)\b/i)?.[1].toLowerCase() || "other";
            n.append(formatCardText(d.activation, "activation " + k));
        }
    }

    const a = el('div', 'actions');
    if (l.zone === 'board') {
        a.append(button(c.used ? 'Ready' : 'Use', () => toggle(c.id)), button('Flip', () => change('Card flipped', () => c.down = !c.down)), button('FORCE −', () => modify(c.id, 'force', -1)), button('FORCE +', () => modify(c.id, 'force', 1)), button('Reset FORCE', () => change('FORCE reset', () => c.force = Number(d.force) || 0)), button('Counter −', () => modify(c.id, 'marks', -1)), button('Counter +', () => modify(c.id, 'marks', 1)), button('Attack', () => startArrow('attack')), button('Activate', () => startArrow('activation')));
        if (forceKind(c) === 'noforce') {
            for (const b of a.querySelectorAll('button')) {
                if (b.textContent.includes('FORCE'))
                    b.disabled = true;
            }
        }
    }

    if (l.zone === 'hand') a.append(button('Set face down', () => placeDialog(c.id, true)), button('Place', () => placeDialog(c.id, false)));
    for (const [z, label, i] of [['hand', 'Hand', 0], ['discard', 'Discard', 0], ['void', 'Void', 0], ['deck', 'Deck top', 0], ['deck', 'Deck bottom', 1]])
        a.append(button(label, () => move(c.id, l.p, z, i)));
    n.append(a, el('div', 'hint', `P${l.p + 1} · ${locLabel(l.zone, l.i)}${c.marks ? ' · ' + c.marks + ' counter(s)' : ''}`));
}
