// Entry point. Scripts are deliberately ordered in index.html.
// The existing sandbox shares state across these classic scripts.
$('artBtn').onclick = () => $('artInput').click();
$('artInput').onchange = () => {
    for (const u of art.values())
        URL.revokeObjectURL(u);
    art.clear();
    for (const f of $('artInput').files)
        if (/\.(png|jpg|jpeg|webp|gif|avif)$/i.test(f.name))
            art.set(f.name.toLowerCase(), URL.createObjectURL(f));
    note(`${art.size} artwork files loaded.`);
    render();
};
$('csvBtn').onclick = async () => {
    try {
        await reloadDatabase();
        render();
        note(`${Object.keys(database).length} cards reloaded. Existing FORCE values unchanged.`);
    }
    catch (error) {
        note(error.message);
    }
};
$('undoBtn').onclick = () => rewind(undo, redo);
$('redoBtn').onclick = () => rewind(redo, undo);
$('settingsBtn').onclick = settings;
$('resetBtn').onclick = newMatch;
window.addEventListener('resize', () => {
    for (const [id, p] of [['topHand', 1], ['bottomHand', 0]])
        $(id).replaceChildren(handView(p));
    requestAnimationFrame(drawArrows);
});

async function initialize() {
    try {
        await reloadDatabase();
        render();
        note(`${Object.keys(database).length} cards loaded. Import two decks, then select New match.`);
    }
    catch (error) {
        console.error(error);
        note('Could not load the database. Run a local web server and check data/pectoDB.json. ' + error.message);
    }
}
initialize();
