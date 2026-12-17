# Grandma's Flowers

A cozy, pixel-art countryside farming game made with plain HTML, CSS and JavaScript.

## Play

Open `index.html` in a modern desktop browser. No install or build step is needed.

> Desktop only: the game uses a mouse and keyboard, and smaller/touch screens show a friendly notice.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Till, plant, water and harvest; drag items from the inventory to the hotbar; press and pull the meadow to look around the wider world (it extends east and south of the farm) |
| `1`–`6` | Select a hotbar slot |
| `I` | Open or close the inventory |
| `B` | Open or close the seed shop |
| `H` | Open help |
| `Esc` | Open or close Settings, or close a panel |
| `F` | Toggle fullscreen |
| `Enter` | Start or continue from the title screen |

## What is in the garden?

- Hand-drawn pixel scenery: layered forests, fences and butterflies, plus a detailed timber-framed cottage with a shingled gable roof, stone chimney, flower boxes and a rain barrel. Every sprite and UI piece is drawn with a dark pixel outline.
- Depth-sorted scenery: trees with individually varied trunks, leans and root shapes, plus buildings, fences, bushes and props, drawn back-to-front by where they meet the ground.
- An 18-bed garden framed by a low fence, wooden edging and a worn grass clearing, reached by a winding stepping-stone path from the cottage porch. Lanterns at the four fence corners light with the house (19:00–21:00) and go out when Grandma sleeps. The explorable meadow is bigger than one screen and extends only east and south of the original view — press and pull the meadow to pan over the extra trees and grass; the camera stops at the world edges, a still press still clicks beds, the well and trees as before, and holding the well refills as usual.
- A living background: rustle the trees to shake loose leaves — very rarely (1 in 300 rustles) a bird bursts out of the canopy and flaps away across the meadow.
- A wild coin sometimes glitters in the forest (anywhere in the wider meadow, east and south included). It only spawns while you are out of the farm — on the title screen or with the game closed, after a random 2–5 minutes away — and waits where it landed until you come back and click it to collect exactly 1 coin. Only one wild coin exists at a time.
- Ten flower varieties with unique growth silhouettes: daisy, tulip, lavender, sunflower, rose, moonflower, poppy, iris, hydrangea and orchid.
- A seed inventory and a fixed six-slot hotbar. Collected seeds go to the hotbar first (a new stack takes the first free slot and becomes selected); only when all six slots hold other items does the extra stack stay in the inventory. You can also drag an item from the inventory into any slot, then select that slot with a click or `1`–`6` to plant it. Empty slots stay visible. When a stack reaches zero it leaves both the inventory and the hotbar until you buy or collect that item again.
- Plants are animated through quiet, continuous stages. There is intentionally **no visible growth bar** — growth is tracked internally and shown through the plants themselves and their hover stage names.
- A 24-hour day/night cycle that follows your computer's local clock at real-life speed. After 19:00, flowers grow at **half speed** until morning. The HUD and world lighting make the change clear.
- Growth is never paused by menus or by closing the game. Elapsed real time is applied to every plant when you return, so the garden keeps living while you are away.
- Coins earned by harvesting. The seed shop sells more varieties with increasing grow times and profits. Prices double up the ladder — a daisy seed costs 2 coins and sells for 4, the next tier 4/8, then 8/16 and so on up to the orchid at 1024/2048 — so coins are earned slowly and every tier must be worked for.
- Watering gives each plant a one-time growth boost — and plants do not grow at all while they are unwatered. Watering spends water from the meter in the top bar (next to the clock); hold the well on the right side of the field to refill it. A tilled bed left alone with nothing planted slowly grows back to grass.
- A safety seed from Grandma if the player ever runs completely out of coins, seeds and growing flowers.
- Grandma pops up from behind the hotbar dock on the left of the farm when something matters: she worries over dry sprouts, celebrates the first bloom of each flower you plant, and offers a nudge when planting clicks are not working. Visits are spaced out, disappear on their own and never pause the farm. She sleeps from 21:00 to 07:00 — the cottage lights go out at 21:00, little Zs drift from the house while she sleeps, and she makes no visits until 07:00.
- Ambient music: six tracks play in random order in the main menu and while you farm, one after another with no repeats back to back. Use the Settings SOUND panel's MUSIC and MASTER VOLUME bars to set their levels (they persist between visits; `M` toggles the music volume off or back on, and button clicks follow MASTER VOLUME only). The SOUND panel also switches the whole game between English and Chinese (中文）. The garden also keeps growing behind Settings — it never pauses.
- Automatic saving. Coins, inventory, hotbar, plots, plants, Grandma's discoveries and tutorial progress are restored through **Continue Farm** after a reload.

Sound effects play for the everyday farm actions: a spade thump when you till a bed, a soft tap when you plant a seed, a short pour when you water, and a bright chime when coins come in (from harvests and wild coins). They follow MASTER VOLUME. Run `node scripts/make-sfx.js` to regenerate them. Extra systems are reserved for a later pass.

## Android app (APK)

A ready-to-install APK is committed at `dist/GrandmasFlowers.apk`
(Android 7.0 and newer, landscape). To install it, copy the file to the
phone, allow installs from that source (in Files or Chrome settings), and
tap the file. The app is the same web game in a thin native shell
(`android-app/`): it runs fullscreen in landscape, supports touch
controls and the hold-to-refill well, and saves live in the app's own
local storage (separate from the browser save).

To rebuild the APK after changing the game, run this from the repo root
(needs the Android SDK with build-tools + a platform, and JDK 21):

```
powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
```

It stages `index.html`, `style.css`, `data/`, `src/` and `assets/` into
the APK, compiles the shell, aligns and signs the result. Signing uses a
locally generated key at `build/signing.keystore` (git-ignored — keep it
safe so rebuilt APKs install as updates over the same signature).

## Saving

Progress is stored in the browser's local storage. The game saves every
second, immediately after important actions, and whenever the tab is hidden,
frozen or closed, so a refresh never loses more than a moment of growth.
Every save also keeps the previous copy in a backup slot; if the main save
is ever corrupt, loading falls back to the backup automatically. The title
screen changes to **Continue Farm** when a saved garden is available.

Installing a new APK version over the old one keeps the save (same app,
same signing key). The Android app also keeps a copy of your farm in a
device file (`Download/GrandmasFlowers-save.json`). The copy is written
automatically while you play (at most every 5 seconds), whenever the app
goes to the background, and when the game closes. On launch the app
restores from that file when local storage is empty or older, so
uninstalling and reinstalling the APK keeps your farm on Android 10 and
newer. Clearing the app's storage in Android settings does not remove the
device file, so use **Settings → Controls → CLEAR SAVE DATA** to start over.

The sky follows your computer's local time, so the farm has the same time of
day as the room around you, even after a reload. The garden also keeps growing
while the game is closed: when you return, the elapsed time is applied to every
plant, with the hours between 19:00 and 06:00 counted at half speed. Come back
later and you may find a bed full of blooms waiting to be harvested.

Saves belong to the browser and the copy of the game you opened. Clearing the
site's stored data removes the save. Progress is only erased by **Settings → Controls → CLEAR SAVE DATA**,
which removes the save from browser storage and the device file (language
and volume settings are kept). A desktop browser keeps the save in its own
storage, since a web page cannot write a device file on its own. Older save versions are migrated quietly; version
3 adds Grandma's discoveries and the per-plant thirst timers, and version 4
adds the water meter and per-bed grass regrowth.

## Project files

```
Grandma's Flowers/
├─ index.html        page shell + the ordered script list
├─ style.css         page framing, pixel scaling, desktop-only notice
├─ assets/granny/    transparent Grandma portrait: grandma.png
├─ assets/well.png   transparent well texture (refill spot on the right)
├─ assets/music/     ambient music tracks (mp3)
├─ assets/sound/     button click, leaf rustle, well windlass, tilling, planting, watering and coin effects (wav)
├─ android-app/      Android shell project (manifest, MainActivity, icon)
├─ scripts/          build-apk.ps1 — builds the Android APK; make-sfx.js — regenerates the farm sound effects
├─ dist/             GrandmasFlowers.apk (installable Android app)
├─ data/             everything you edit to change the game's look and text
│  ├─ textures.js    colours, tone ramps, coin/cursor grids, bitmap font
│  ├─ settings.js    resolution, day length, growth rates, farm grid, Grandma timing, new-game start
│  ├─ flowers.js     species names, prices, grow times, shop blurbs, bloom shapes
│  ├─ items.js       inventory item definitions, generated from the flower list
│  ├─ scenery.js     cottage, tree, bush and stepping-stone placement
│  └─ words.js       every label, help sentence and Grandma line
├─ src/              engine code (you normally leave this alone)
│  ├─ engine.js      canvas, colour helpers, pixel primitives, text renderer
│  ├─ gameplay.js    state, inventory, hotbar, time of day, plot logic, update step
│  ├─ world.js       sky, sun, clouds, meadow texture, farm base
│  ├─ props.js       trees, bushes, meadow flowers, cottage, fence, path stones
│  ├─ plants.js      leaves, stems, six blossom shapes, beds, particles
│  ├─ ui.js          coin, panels, buttons, portraits, HUD, hotbar, inventory items
│  ├─ granny.js      Grandma's visit state, reactions, speech bubble and portrait drawing
│  ├─ screens.js     title menu, inventory, shop, help, settings, render pass
│  ├─ save.js        localStorage save, load and autosave wiring
│  ├─ music.js       shuffled ambient music player (no repeats, volume bars)
│  └─ main.js        input wiring, drag and drop, frame loop and boot
└─ README.md
```

The game still runs by double-clicking `index.html`: every file is a classic
script sharing one page, with no modules, no build step and no dependencies.
Scripts load in the order shown in `index.html`; keep that order if you add a
file.

## Editing the game

Save a file, then refresh the browser. Nothing needs compiling.

### Change a colour or texture

Open `data/textures.js` and edit the hex values. The file is grouped by subject:
`grass`, `foliage`, `flowers`, `sky`, `cottage`, `wood`, `soil`, `stone`,
`ui` and `sprites`.

- `palette` holds the shared named colours (`C.gold`, `C.leaf`, `C.water`…)
  used throughout the engine.
- Tone sets such as `foliage.oak` and `foliage.pine` are lists: each tree picks
  one by position. Add a fourth set and the trees gain another variation. The
  extra species (`birch`, `willow`, `poplar`, `maple`) each have a tone set and
  an optional trunk ramp under `foliage.barkVariants`.
- `sky.forestRows` holds the three haze-shifted woodland tone sets used by the
  title backdrop. They fuse distant trees into continuous ridges.
- `sky.fog` holds the two mist tones painted in slow, drifting banks.
- `sprites.coin` and `sprites.cursor` are literal pixel grids. Each row is a
  string, and the legend maps characters to colours (`'.'` is transparent).
- The 5×7 bitmap font lives under `sprites.glyphs`. Edit the `0`/`1` rows to
  redraw a character.
- Density numbers (`grass.clumps`, `worldPatches`, …) control how much scatter
  is drawn.

Fine shading flecks for the cottage, tree bark and small props live
beside their drawing code in `src/props.js`; the main tone ramps for every
system are in `textures.js`.

### Change prices, growth or a flower

Open `data/flowers.js`. Each entry has:

| Field | Meaning |
| --- | --- |
| `name` | Label in the shop and inventory |
| `shape` | Which blossom to draw: `daisy`, `tulip`, `lavender`, `sunflower`, `rose`, `moonflower` |
| `cost` / `sell` | Seed price and harvest value in coins |
| `grow` | Seconds from planting to bloom (at normal daytime speed) |
| `height` | Stem height in pixels |
| `blurb` | One-line shop description |

To add a flower, copy an entry, give it a new key, and reuse an existing
`shape`. Add the key to `SEED_ORDER` at the bottom of the file and to the
`STARTING.seeds` list in `settings.js`. A matching seed item is created
automatically, so no engine edit is needed.

Petal and centre colours for each species are under `flowers` in
`textures.js`.

### Change the inventory or hotbar

Open `data/items.js`. Seed items are generated from every entry in
`SEED_ORDER`; a future collectible can be added with its own `kind`, `name`
and icon handling, then listed in `ITEM_ORDER`. Draw its sprite in
`drawItemIcon` in `src/ui.js` and add a use branch where hotbar items are
consumed in `src/gameplay.js`.

- `HOTBAR_SLOTS` in `settings.js` is fixed at six slots.
- Inventory counts live in `game.inventory`; `game.hotbar` only stores item
  ids, so a stack can disappear everywhere when its count reaches zero.
- The inventory and hotbar are saved with the rest of the farm.

### Change Grandma's visits

- `GRANNY` in `data/settings.js` controls how long a dry plant waits before
  Grandma worries, the gap between repeatable visits, how many failed planting
  clicks count as stuck, the idle nudge and how long a visit stays on screen.
- `WORDS.granny` in `data/words.js` holds every line she says, including the
  first-bloom and all-six-blooms celebrations.
- The portrait is `assets/granny/grandma.png` (bust portrait, waving, pink
  cardigan), a transparent PNG cropped to its visible pixels with the
  checkerboard background removed. `GRANNY.portraitHeight`
  controls its on-screen height (91 pixels by default, about half the width
  of the hotbar info panel as in the reference picture). Placement follows
  that picture: she sits on top of the hotbar information menu on the left
  (`HOTBAR_INFO_PANEL` in `src/ui.js`: her left edge starts about a third of
  the way across the panel) and is drawn before the hotbar dock, so the
  dock's top edge at `TRAY_Y` cuts off her lower body and she appears to pop
  up from behind it. If you replace the portrait, remove any background to
  transparency, keep the body cut off at the bottom edge and the head near
  the top-center, because the speech bubble sits above her.
- `src/granny.js` decides when she appears: dry plants trigger a sad visit once
  each, the first bloom of every flower the player planted triggers a cheerful
  visit once per species, and repeated empty-handed planting clicks or a long
  idle spell can trigger a happy hint. Starter flowers do not count as a first
  bloom, so a new farm starts quietly.

### Change the world or the start of the game

- `data/settings.js` — canvas size, HUD/dock heights, hotbar slot count, farm
  grid and bed size, day length, night growth multiplier, watering boost,
  Grandma's visit timing, starting coins, seeds, tilled plots and starter
  plants. `REAL_TIME = true` keeps the garden on your computer's clock; set it
  to `false` to use a faster `DAY_SECONDS` cycle instead. The `SAVE` block holds
  the storage key, save version and autosave interval.
- `data/scenery.js` — cottage position and scale, tree lists for the title
  screen and farm, and the stepping-stone spine. Trees use `{ x, y, s, v }`:
  `x/y` is the point where the trunk meets the ground, `s` scales the tree and
  `v` picks the crown style — `'oak'`, `'pine'`, `'birch'`, `'willow'`,
  `'poplar'` or `'maple'`. Trees are sorted by their ground `y`, so moving a
  tree also changes whether it sits in front of nearby props.
- `data/words.js` — menus, HUD buttons, inventory copy, shop copy, help steps,
  settings labels, stage names and Grandma's dialogue. Entries
  that use a function fill in a flower name or price, e.g. `WORDS.shop.buy(6)`.

### Change how something is drawn

That is engine work, and each file has one job:

| Want to change… | File |
| --- | --- |
| Sky bands, sun, clouds, meadow texture | `src/world.js` |
| Trees, bushes, meadow flowers, cottage, fence, path stones | `src/props.js` |
| Stems, leaves, blossom geometry, bed art, plant particles | `src/plants.js` |
| Coin, panels, buttons, portraits, HUD, hotbar, item portraits | `src/ui.js` |
| Grandma's visit rules, speech bubble and portrait placement | `src/granny.js` |
| Menu layout, inventory layout, shop layout, help page, settings, night window light | `src/screens.js` |
| Tilling, planting, watering, harvesting, inventory use, time, day/night | `src/gameplay.js` |
| Saving, loading and autosave timing | `src/save.js` |
| Input, drag and drop, resize, fullscreen, frame loop | `src/main.js` |

The engine uses an internal 640×360 canvas scaled with nearest-neighbour
filtering, so all coordinates are in those pixels.

