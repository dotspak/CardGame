# Pecto Pounder — split source edition

Run from this folder: `python -m http.server 8000` (Windows: `py -m http.server 8000`). Open http://localhost:8000. Do not open index.html as a file.

Copy your existing card artwork into `assets/art/`. The exact filename in each JSON `art` field is used. Artwork folder picker remains available as a temporary override. Database and icons are included; individual card artwork is not.

Edit `data/pectoDB.json` and press Reload DB to refresh printed definitions. Match saves retain the embedded database snapshot for compatibility with older saves; reloading DB after loading a match switches back to current JSON.

The scripts are classic JavaScript scripts, deliberately loaded in dependency order in index.html. Shared state remains in core/state.js; there is no module build or central action dispatcher yet. This preserves existing gameplay while making the code easier to navigate. Move to ES modules and a dispatcher in a later networking refactor.

- config.js: starting game settings and asset paths
- core/: card database, match state, history, game actions and turn progression
- ui/: card display, board, hand, inspector, dialogs, arrows and rendering
- input/: mouse, drag and keyboard handlers
- utils/: DOM helpers, decklist parsing and match save/load
- main.js: startup and header controls

CSS comes from the previous split CSS package. If you have customized CSS or artwork locally, back it up before replacing files.
