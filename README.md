# Black Gull

A pixel-art pirate game on the Spanish Main. Sail, fight, trade, gather, craft and hire a crew. Plain JavaScript and canvas, with no build step.

## Play it

Serve this folder with any web server and open it:

    npx serve .

On a phone, open the page and use Add to Home Screen. It gets its own icon and opens full screen.

## Saved loot

`loot.json` is the captain's own save: the Pirate Frigate (the biggest ship since the War Galleon and the Man-o'-War were taken out) and every other ship, every part, tool and officer she has room for, a full crew, and the story finished. New players never get it: everyone starts with an empty bag, no gold and a small sloop. It loads in two ways:

- In the game, open Settings and tap the word Settings seven times. A button appears that swaps it in for the save in that browser, after asking once more. The old save is kept beside it, and the same place puts it back.
- Through the page's address with `?captain` on the end, in a browser that has never played.

After that, progress is kept in that browser.

## What is where

| File | What it does |
| --- | --- |
| `game.js` | sailing, fighting, menus and saving |
| `deck.js`, `mate.js` | the ship's decks, the first mate and the furnace |
| `bag.js`, `life.js` | items, crafting, placing things, crew |
| `town.js`, `isles.js`, `inn.js` | towns, wild islands and taverns |
| `hills.js` | the terraces, paths and rock faces of the islands, and the grain on every surface |
| `grot.js` | cliffs, the skull, the waterfall and the caves |
| `world.js`, `view.js`, `pix.js`, `gfx.js`, `sound.js` | the map, drawing and sound |
| `make-icon.py` | draws the home screen icon |
| `tests/` | browser checks, which need `playwright-core` and `@sparticuz/chromium` |

The fonts are under the SIL Open Font License, in `OFL.txt`.
