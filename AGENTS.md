# ملح اللمّة: guide for whoever changes the code

A party game in Saudi Arabic. One person opens a room, the rest join with a five-letter code, and everyone plays from
their own phone. It is one Cloudflare Worker with a React page. The owner's document is [DOCS.md](DOCS.md), in Arabic:
what the game does, how it is published, what is known to be limited.

## Commands

```bash
npm ci
echo 'ADMIN_PIN=1234' > .dev.vars   # the owner's PIN on this machine
npm run dev                         # http://localhost:8787, with its real storage and sockets
npm run verify                      # every check there is, about three minutes
npm run fix                         # format, and fix what the linter can
npx vitest run --project rules      # the rules of the game alone, about a second
node scripts/arena/open.ts          # pretend phones and a pretend crowd, to play with from the command line
```

`npm run verify` must end with "Everything holds." before a push. GitHub runs the same on a clean machine
(`.github/workflows/verify.yml`).

## One tap, from a finger to every phone

1. A screen calls `act(command)` (`src/web/table/use-table.ts`).
2. `Outbox` gives the command an id and keeps it until it is answered, so a lost connection loses nothing.
3. `Room` (`src/server/room.ts`, one Durable Object for each room) checks its shape and hands it to `receive`, which
   passes over an id it has already handled.
4. `play(game, actor, command, context)` returns a new game, or a word that says why not. It is pure.
5. `advance` moves the game to where it should be now: closes a question, shows a letter, gives the points.
6. The room saves the game, sets its alarm to `nextWake`, and sends each phone its own `viewFor(...)`.

The page never works out a point or a right answer. It draws the view it was sent. One phone alone (`/solo`) runs the
same `play`, `advance` and `viewFor` in the browser (`src/web/table/solo-table.ts`), and that is why the rules are pure.

## Map

| Folder           | What it holds                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| `src/game`       | The rules: people, points, turns, rounds, answers. No network, no clock, no storage                 |
| `src/content`    | `bank.json` with every question, its schema, and the owner's edits laid over it                     |
| `src/protocol`   | The shape of what goes over the socket and the owner's API                                          |
| `src/server`     | The Worker: routes, `Room`, and `Site` (owner's content, pictures, numbers, limits)                 |
| `src/web`        | The page. `stage/` is what plays, `host/` runs the game, `room/` is around it, `owner/` is `/admin` |
| `src/web/tv`     | The screen at `/tv`: the same game, large and sideways, for a television or a mirrored phone        |
| `src/web/poster` | Draws the results as the picture that people share                                                  |
| `src/web/copy`   | Every sentence that is used in more than one place, and how Arabic counts                           |
| `src/web/art`    | The drawings, as symbols in SVG files                                                               |
| `src/offline`    | The service worker that opens the page without a connection                                         |
| `scripts/arena`  | Pretend phones that stay open between commands, and people who play like people do                  |
| `scripts/world`  | Draws the globe out of a map of the world: the file that the page turns, and who lies next to whom  |
| `tests/live`     | Tests against the real Worker with its real storage, sockets and alarms                             |
| `tests/phones`   | Tests on pretend phones in a real browser                                                           |

## Rules

- **The game's rules stay pure.** `src/game`, `src/content` and `src/protocol` get time and chance through `Context`.
  The linter refuses `Date.now`, `Math.random` and friends there.
- **A phone is told only what it may know.** Whatever a player could cheat with (the right option before the reveal, the
  hidden letters, the order of a line, someone's rating) never enters `viewFor`. `src/game/test/secrets.test.ts` guards it.
- **Whatever comes from outside is parsed** with its valibot schema before use: messages, requests, storage, old saves.
- **A room is named by its first code.** A code that the host chose is another room, without a game, that only knows the first one
  (`src/server/borrowed-code.ts`). Pages show the code in the table's state, never the one in the address.
- A room may have a number on its door. `src/server/door.ts` says who is in, and `answerDoor` in `src/server/doorman.ts` counts a wrong code or number
  before it is looked at. A phone that is shut out is never sent a view, so nothing about the game may reach it by another way.
- **Time comes from the server.** Draw a clock with the hooks in `src/web/table/use-clock.ts`, never with `Date.now()`.
- **Small files.** One component in a file, hooks in `.ts` files, 250 lines at most. The linter enforces it.
- **Comments say why**, start with `// why:` or `// what:`, and are rare.
- **Styling** takes its colours and sizes from `src/web/styles/tokens.css`.
- **Arabic**: Saudi dialect, short, direct. Digits go through `arabicNumber`, counted things through `counted`, points
  through `scoreText`. Never put «·» or a tatweel next to a digit: they look like a zero.
- **Names have no gender.** The game never asks whether a player is a man or a woman, and a name does not tell. A sentence about a player
  suits both: «ننتظر كلمة نورة», not «نورة يفكّر», and «وصل جواب فهد», not «فهد جاوب». A sentence to the player in front of the phone («اكتب»، «دورك») is
  in the masculine, as in most Arabic games.
- **Verses** are shown through `Scripture`, in the Mushaf font, with no jokes, no mascot and no faces beside them (`isWithoutFaces`, which covers the prophets too). Never retype a
  verse or a hadith: copy it from its source, and record the source in `docs/religious-review.csv`.

## Recipes

**Add or fix a question.** Edit `src/content/bank.json`. An id never changes and is never used again, because the owner's
edits and removals point to it. Religious content also needs a line in `docs/religious-review.csv`. Anything
with a right answer needs a line in `docs/sources.csv`: the page that was opened, and the words in it that prove the answer.
Every ending of a new verse needs its surah in `src/content/verse-origins.json`, taken from the text of the Mushaf by a script.
The table of counts in `DOCS.md` follows the bank, and a test compares the two.

**Add a setting.** `src/game/settings.ts` (schema, `withPatch`, default), then a row in `src/web/host/setting-chips.ts`, under
`contests` or `shares`. It shows up in the host's sheet and in the owner's page by itself. A room saved before it needs a
default: see "Change what a saved game looks like".

**Add a segment of an existing kind** (a new deck to talk about, or a new sort of question with options). Add its name to
`TalkDeck` or `ChoiceKind` in `src/game/types.ts` and follow the compiler: rules, wording, colour and drawing are all
records with one entry for each segment. Then add it to `WARMUPS`, `CONTESTS`, `SHARES` or `FAREWELLS` in `src/game/rules.ts` (the order there is the
order of the menu), to `UNSCORED` beside them when it gives no points, and to the list in `src/game/commands.ts`. Give it a
drawing `segment-<name>` in `src/web/art/segments.svg` and a ground in `tokens.css`. A deck of its own also goes into
`GROUP_DECKS` in `src/web/owner/deck-groups.ts`, or the owner will not find it.

**Take a segment out of the game, or bring it back.** The owner does it in `/admin`. The list travels as `bank.removed`, so the
picker, the home page, the settings and `play` all read the same one. Games that are open hear about it at once
(`Room.hearOwner`), and other edits reach them with the next round or turn. A site that has never been asked starts with all of them. The rules and the content of a removed segment stay, with their tests.

**See a change the way players do.** Send Abu Miteb, the critic (`.claude/agents/abu-miteb.md`). The owner wants him content
before hearing that something is ready. He plays in the arena, where each step is JavaScript with `phone`, `see`, `film` and
`crowd` at hand. Give him a copy of the folder when you mean to go on working: `wrangler dev` rebuilds the page at every change.

**Have the words and the answers checked.** Osama (`.claude/agents/osama.md`) reads every word that players see and opens the
source of every answer. Sheikh Abu Mohammed (`.claude/agents/abu-mohammed.md`) does the same for religious content. Ibrahim
(`.claude/agents/ibrahim.md`) checks the grammar, diacritics and metre of verse, such as the words of the nasheed. Salloum
(`.claude/agents/salloum.md`) rewrites whatever is said aloud in the Najdi dialect, spelled the way it sounds. They report
and change nothing. Mend what they find, and send it back to them until they are content.

**Add a new kind of question.** `word` is a good example to follow, and `balloons` when one question takes many answers. The
rules are in `src/game/asks/word.ts`, its command is `guess`, its part of the view is `WordView`, and its screen is
`src/web/stage/word/`. Start with tests in `src/game/test/puzzle.test.ts`. Mark the part that shows the answer with
`data-answer`: the card with the result and the names rises over the question, and `use-answer-in-view.ts` keeps that part above
it on every phone, also after the phone is turned.

**Change the new segments.** `land` («ربوع بلادي») puts the letters of a place from `bank.towns` in order, with the
tray and tiles of `line` and the same command, `arrange`. `prophet` («من النبي؟») asks a `clue`: the options of the quiz,
and one more clue every `CLUE_MS`, so a pick is worth less the more clues were out; a clue that is not out never enters the view.
Its clues come from the Quran, in our own words, and each is in `docs/religious-review.csv`. `recall` («تذكّر») shows
`looked` until `opensAt`, then only the options, and takes one `recall` command with every picture somebody remembers; what was marked and not sent goes out by itself when
the question closes.
`search` («وين الكلمة؟») hides words of `bank.searches` in a square of letters. `src/game/asks/search-grid.ts` lays them so that nothing in `rude-words.ts` can be read between them and each can be read
once only, and never backwards; its first column is the one on the right. A phone sends the two ends of a line with `trace`, and
the server reads the word. Where a word lies enters the view (`spots`) only after that phone found it, or at the end. The finger is in
`src/web/stage/search/use-search.ts`. The prize boxes are part of the closing: `boxesFor` fills them from `settings.prizes` and titles, and `openBox` is for a
winner's phone or a host.

**Change the party games.** `outsider` («برا السالفة»), `taboo` («قول بس لا تقول»), `bomb` («القنبلة»), `bluff` («مشّها عليهم!»), `funny` («ضحّكنا!») and `tale` («صدق ولا هياط؟») are stages of their own beside `Round` and `Turn`,
since most of them is played aloud. Types are in `src/game/party-types.ts`, rules in a file named after each, who may do what in `party.ts`,
and what each phone may see in `party-view.ts`. **A secret leaves the server only for the phone it belongs to:** `mine` is the card of the
phone's own person, `held` the card of whoever holds the host's phone, when it goes around, and `card` is for whoever describes
and the judge. A host's phone that has to stand in for a lost one first gets `mustHandOver`, and the card only after `takeCard`. The television draws none of the three, also when it runs on a host's phone. The screens are in
`src/web/stage/party/`, the bar in `src/web/host/party-steps.ts`. Whoever is out of it is drawn at random each time, the one exception
to equal turns. The words are `bank.outsiders`, `bank.taboos`, `bank.bombs`, `bank.bluffs`, `bank.openings` and `bank.tales`.
Whether a tale is true is `mine`, on the phone of whoever tells it and nowhere else before `shown`. When the bomb goes off (`explodesAt`) is never
in a view, and neither is which answer of a bluff is the true one before `shown`: not even for a host who checks them. **A host who plays reads
nothing before the others:** the step `checking` is there only for a host who is here and plays no part in the question (`hasReader` in `src/game/writers.ts`).

**Change the two that are played in turns.** `sketch` («ارسمها!») and `dial` («قرّبت!») are party games too, and everyone plays each of them once as
the one who draws or gives the word. Their rules are in `src/game/sketch.ts` and `dial.ts`, their commands in `craft-moves.ts`, and what a
phone may see in `craft-view.ts`: the word is for whoever draws, and the star for whoever gives the word, until `shown`. The words are `bank.sketches` and `bank.dials`.
**The drawing is not part of the game's record.** It has a message of its own, `ink` in `src/protocol/ink.ts`, since a finger moves far more often than a game changes:
`InkBoard` in `src/web/table/ink-board.ts` sends new lines five times a second, and `src/server/ink.ts` passes them on, only from the phone that
draws (`mayDraw`), and keeps them for whoever opens the page later. The screens are in `src/web/stage/sketch/` and `src/web/stage/dial/`.

**Change the narrator.** What he says is in `src/web/sound/narrator-script.ts`, when he says it in `narration.ts`, and `voices.ts` plays
`src/web/sound/voice/<moment>-<number>.mp3`. A line without a recording is silent, and with no recordings at all the setting for him is not shown.
Only the device that speaks for the room says anything, and never beside a verse, a prophet or a religious question.

**Change the evening's mix.** `Game.plan` holds the segments that are left and those that were played. `src/game/plan.ts` mixes them and guesses how
long each takes, so a new segment needs a line in `SECONDS` there and a place in `CALM` or `LIVELY`. The host edits it in `src/web/mix/`, and
`src/web/host/planned-step.ts` puts the next one on the big button.

**Change what somebody plays for.** `sure` asks the questions of the quiz, but first how sure everyone is. An ask of it goes through three
steps: `choosing`, `chosen` while the table looks at who said what, and `out`. The view holds the question back until `out`, and nobody
is told before `chosen` how sure the others are. What is in a hand (`purse`) is what this round has given so far, and the first result brings the
twenty that everyone started with. The amounts and the times are in `src/game/rules.ts`, the rest is in `src/game/asks/sure.ts`. It is
about being sure and not about betting, so words of betting stay out of it.

**Change the dish.** `dish` is the one question that goes around the table letter by letter. The word stays the same ask, and only `cook`,
`next`, `turnAt` and `endsAt` move (`src/game/cooking.ts`), so it is not `isHandedAround`: nobody passes the phone, and the host presses
for whoever has none. Whose turn it is comes from the part `letter` that everyone carries (`src/game/whose-letter.ts`), so it stays even
through words and rounds. A turn that runs out is a pinch too, which is what ends a word when nobody plays. `src/game/letters.ts` says
which shapes share a key.

**Change the globe.** The bank's `places` ask for a country by its two letters. `src/content/countries.json` holds the names and
capitals, which you may edit, and `near`, which the drawing works out. `node scripts/world/draw.ts MAP.geojson && npm run fix` draws
`src/web/globe/world.json` and `near` again; the script says where the map comes from. The owner chose nothing about borders yet, so
keep to the Saudi view of that map and tell them before you change it. In `src/web/globe`, `sphere.ts`, `pick.ts`, `overview.ts` and
`pin-layout.ts` are pure: where a place is on the screen, what a finger means, where the camera goes for the answer, and where the
names stand. A finger on land means the country under it, unless it touches a dot and that country's own heart is farther away
(`pick.ts`), so the two inside of Italy need the globe closer. `LiveGlobe` paints outside of React. In a test,
`answerWith(page, country)` from `tests/phones/on-globe.ts` turns the globe, brings it closer where it has to, and presses.

**Change a game of fingers.** `balloons` and `whack` are both a hunt: targets come up at set moments, whoever hits a right one gets two
points, and a wrong one takes two. `src/game/asks/hunt.ts` holds that rule for both, the command is `hit`, and `src/web/stage/hunt/` is
the part of the screen that they share. What comes up, and when, is in `balloons.ts` and `whack.ts` beside it. A third one starts by
adding its name to `HuntKind`. A face in `whack` is up for a second and a half, so in a test the page itself does the hitting
(`hitAsTheyCome` in `tests/phones/whack.test.ts`).

**Change whose turn it is.** `src/game/whose-turn.ts`. The owner's rule: everyone gets the same number of turns, chance only
sets their order, and the order is new in every lap. A turn counts from the moment the talk begins (`takeTurn`).
`src/game/test/whose-turn.test.ts` plays hundreds of laps to guard it. When one phone goes around for a hunt, `search`, the `globe` or `sure`, `withEveryTurn`
in `src/game/round.ts` holds to the same rule as people come and go. Whoever plays alone has nobody to hand the phone to and gets a
whole round (`slotFor` in `src/game/asks/in-turn.ts`).

**Change what a turn earns.** In `talk`, `story`, `wisdom`, `poll`, `taboo`, `tale`, `mates`, and in every segment that goes around on one phone, a lap has to be over before its points count, so that whoever was
called early is never ahead of people who had no chance. `src/game/lap.ts` keeps the open laps in `Game.laps`: `pay` puts the points in the ledger with
the name of their lap, `settleLaps` counts them once the lap waits for nobody, and `held` in a view is what still waits. Never add to `points` by
hand there. A new segment with a turn for each person goes into `LAPS`. Whatever takes the stage away in the middle of a turn gives it back with
`returnTurn`. `src/game/test/lap.test.ts` guards it. A turn is worth the `median` of its ratings, so one mark far from the rest does nothing.

**Change how people play.** The owner's rule: everyone on a phone of their own, or everyone around the host's, and never both at once.
`Game.isOnePhone` says which, `src/game/way.ts` changes it between segments, and screens read `useView().isOnePhone`. Around one phone every
person is only a name, and `Person.kept` remembers the phone they lent, so that it gets them back. Each of them has a turn
(`turns.ts`), and with phones everybody gets the same board at once (`boards.ts`). `Round.terms` keeps the level the same for a whole lap,
also after a cut. `src/game/test/way.test.ts` and `laps-around.test.ts` guard it. Do not add a button or a rule for one person without a phone.

**Change a sound.** `src/web/sound/effects.ts` makes them all out of noise and slides. The owner wants effects and no music, so
none of them may hold a tune.

**Give a new deed a title.** `titles` («ألقاب اللمّة») gives everyone one title for what they did this evening. `noteDeeds` in
`src/game/deeds.ts` runs after every command and every step, and writes into `Game.diary` what a question or a turn gave, once, when it shows how it went.
What counts is in `src/game/done.ts`, by the kind of question or stage. Add a `Deed` in `titles-types.ts`, count it there, give it a place and a
minimum in `LEAST` of `titles.ts`, and its two titles and its reason in `src/web/copy/titles.ts`. A title is a thing and not a description, it never
hurts. Right answers also count for their category (`src/game/topics.ts`). The sheikh chose the titles for the Quran, the prophets and the
religion, so ask him before you change one.

**Change what the closing asks.** The mark that the table sees is part of the game (`src/game/closing.ts`). What only the owner reads is a
`review` (`src/protocol/review.ts`): the page posts it by itself (`src/web/review`), keeps it until it has arrived, and the room never
sees it. That way it also works for one phone without a connection. The owner's numbers are added up in `src/server/review-summary.ts`.

**Change the nasheed.** `src/web/sound/nasheed.mp3` is the one recording, made by the owner. For another one, cut the silence at
its start and keep it near 1.5 MB. `useNasheed` plays it in every wait between the segments, and `nasheedWait` says which waits those
are: the lobby, the break, and the results once the applause is over. Two phones that play it at once are never
in time, so one plays it for the room: `Phones.speaker` picks a screen that has said `voice` (its page was touched, so it can be heard) before a host, and each view says beside it whether this is
the one (`isSpeaker`). A device whose line is weak falls silent by itself, and one that takes over in the middle of a wait lets
`TAKE_OVER_MS` go by first, so that the two are never heard together. `vite.config.ts` keeps it out of the files that every phone stores. A test hears it through `data-nasheed` on
the page (`tests/note-nasheed.js`).

**Hold a result back.** Points come with the view before the screen has told them. `useUnveiling` runs once for each screen and says
when they are out, and every list of points reads `useUnveiledPeople` in the place of `people`.

**Change what a saved game looks like.** Raise `RECORD_VERSION` in `src/server/room-record.ts` and `SAVED_VERSION` in
`src/web/table/solo-table.ts`. A table that stopped for the night comes back to its points, so a game that the live release saved
has to open in the next one: teach `upgradeGame` in `src/game/upgrade.ts` what is new, and keep a few games that the live release
itself wrote beside `src/game/test/upgrade.test.ts`. A question that is on at that moment starts again, so publish when nobody is
playing.

**Change a message or a view in a way an open page would misread.** Raise `PROTOCOL` in `src/protocol/messages.ts`. Open
pages then reload by themselves.

**Change a drawing.** Edit its symbol in `src/web/art/*.svg`. After changing the logo or the characters, run
`node scripts/draw-pictures.ts` to redraw the icons and the picture of a shared link.

**Change how a segment looks, or add one.** Run `npx playwright test --config scripts/looks/config.ts --trace off -g <segment>` to
take its picture in `src/web/looks` again: «خلطة اللمّة» shows it to the host. Look at the picture before you keep it.

**Change how invented answers are compared.** Our own rules in `src/game/alike.ts` come first and work everywhere. In a room a model then
looks at what is left: `bluff.ts` holds the question in `writing` while `context.compared` is null, `Comparing` in `src/server/comparing.ts`
asks once for each question and gives up after four seconds, and `compare` in `src/server/comparer.ts` holds the prompt. It must stay free:
`takeShare` stops it far below the free share of a day, so count again before you raise a limit there or send longer texts.
Tests never reach the real model. `tests/thinker/worker.ts` takes its place, and `wrangler dev --local` runs without any.

## Traps

- One address may open sixty rooms in a quarter of an hour, and the live tests come close to it. A new one that fails with
  «gave up … undefined» was refused a room: put its steps into a test that has one already.
- A phone is not sent a view that it already has (`Phones.show`). When something changes for one person alone, keep it out of
  what the others see, or thirty phones will hear of every tap. The balloons do this with `scores`.
- Android zooms out of a page that is wider than the phone, even for a moment, and the host's bar then slides out of sight.
  `.screen` clips what lands from twice its size, and `pages.test.ts` holds each screen against the width of the phone.
- `wrangler dev` builds into `dist/`. Two of them building at once break each other's page, so `verify` runs its two
  server suites one after the other.
- `exports` in `wrangler.jsonc` ties the Durable Object classes to their stored data. Cloudflare refuses to publish when one
  goes missing, `"state": "deleted"` wipes what it stored, and a new name needs `"state": "renamed"`.
- A push to `main` publishes the live site. A push to any other branch publishes a trial copy at an address of its own
  (DOCS.md, «النشر»). A binding that the trial copy needs goes in `previews` too.
- Never push to `main` while anyone is on the live site, and put up the page that announces a new version first. The steps
  are in DOCS.md, «النشر».
- Every release to `main` starts a new entry at the top of `src/web/copy/releases.ts`. The number on the page (`VERSION`) and
  everything that says what is new come from it: the sheet «وش الجديد؟», the page `/news`, and `version.json`, which the build
  writes and pages that are still open ask for (`newer-release.ts`). Write what a player notices, in their words, and leave out what only a builder sees. Until the
  owner has it published, everything added on `trial` belongs to that same entry: a new number starts only after `main` has the last one.
- A press that has a sound of its own calls `playCue` before the click is over, and every other button gets the common
  `press` by itself (`soundPresses`). Whatever acts on the way down carries `data-quiet`, or it would sound twice. What the
  others do is in `src/web/sound/moments.ts`, and one device (`isSpeaker`) plays it for the room.
- Motion moves `transform` and `opacity` only, and never the place of something that can be pressed already: the options of a
  question stand still and only their letters pop. `Curtain`, `Grains`, `useCounted` and `useSlide` are in `src/web/ui`. All of it
  rests when the device asks for calm (`wantsCalm`), and no salt falls beside a verse, a prophet or a religious question.
- `/tv` also runs in the browser of a television, which may be as old as Chrome 85. There `inset`, `aspect-ratio`, container
  queries and `:has` do nothing, and the build turns `top`, `right`, `bottom` and `left` of zero back into `inset`, so give a
  width and a height. Text that stands bare in a centred grid falls outside of it, so centre it with flex.
- Every size on `/tv` is a number of `--u`, which is a pixel of a 1920 by 1080 screen. `Fit` makes `--u` smaller when there is
  much to show. A part that phones also have takes its size from a variable, with the phone's size as its default.
- A wrong answer in `fast` stays with that person until the question ends. Tests that tap must know the right option:
  look it up in the bank.
- Two taps within 400 ms on the host's main button or on "are you sure?" count as one (`use-single-press.ts`). Tests have
  to wait between them.
- A button that the game itself turns into the next step is a `StepButton`. It takes no press for 400 ms after it changes,
  so a finger on its way down does not end a talk that has just started. Playwright waits for it by itself.
- Nothing that arrives late may move a button. Keep its place from the start, the way the home page does for the count of
  players, or lay it over the bar at the top, the way `weak-link.tsx` and `notice.tsx` do.
- Safari leaves about 550px of a small iPhone. All the options have to show above the host's bar there, so the stages have a
  tighter layout below 640px of height. `quiz.test.ts` holds a question against it.
- A host may hold the phone sideways, where the smallest leaves 320px of height. Every screen has a layout for it, under
  `(max-height: 480px) and (min-width: 520px)`, and `sideways.test.ts` holds them against the bar. A phone that shows `/tv` is
  held sideways too, so a part that both draw takes its size there from a variable.
- On Android the keyboard makes the page itself shorter, so an upright phone may be wider than it is high while someone writes.
  That is why the layouts above ask for a width and not for an orientation. The host's bar makes way for whoever writes on a
  page below 400px of height, `src/web/ui/writing.ts` keeps the box and its button above the keyboard, and `typing.test.ts` holds
  the places to write in against both.
- On this machine the phones are Chromium. GitHub runs the same tests on four Macs, with the engine of an iPhone (the
  `iphone` jobs), and keeps a picture of how each one ended for a week. Judge Arabic marks there: WebKit on Linux misplaces them in
  every font.
- Those Macs are five to ten times slower than this machine, and a question stays open for 30 seconds. A test does what it has to
  do on one question quickly, and leaves the rest to another test.
- A quiz closes when one person is left to answer. With two phones, the first answer closes it.

## Words

| Word    | Means                                                                                                     |
| ------- | --------------------------------------------------------------------------------------------------------- |
| room    | One running game with its code. A table seen from the server                                              |
| host    | The phone, or phones, that run the game. A host may also play                                             |
| person  | Someone at the table, with a name, a face and points. May have no phone                                   |
| device  | A phone, known by a random cookie                                                                         |
| segment | What is being played now: `talk`, `quiz`, `word`… `idle` is a break                                       |
| contest | A segment with a right answer to find                                                                     |
| share   | A segment where everyone brings something of their own                                                    |
| shelf   | A section in a list of segments: new, warmups, contests, shares, ending. `FAREWELLS` are in the last      |
| stage   | What is on now: a turn, a round, or nothing                                                               |
| turn    | One person talks about a topic, and the rest rate it                                                      |
| lap     | Everyone at the table has had one turn in a deck                                                          |
| part    | What falls to one person: a talk in one deck, being its friend, or picking a letter                       |
| round   | A row of questions, with results at the end                                                               |
| ask     | One question of a round: `choice`, `same`, `sure`, `word`, `dish`, `line`, `balloons`, `whack` or `globe` |
| cook    | Whoever picks the next letter of a `dish`                                                                 |
| pinch   | Salt that a wrong letter, or none in time, drops into the pot. Seven spoil the dish                       |
| warmup  | A segment for people who hardly know each other, at the start of an evening                               |
| habit   | A sentence that fits some at the table and not others, for `same`                                         |
| hello   | A card that somebody answers about themselves, for the talk deck `hello`                                  |
| taste   | A question with options about one person, whose own pick is the right answer, for `mates`                 |
| alike   | Whoever said "me too" to the sentence of `same`, in the order they said it                                |
| twins   | The two who said it together most often in a round of `same`. What few said counts for more               |
| sure    | How many points somebody plays for: five, ten or twenty, said before the question is out                  |
| purse   | What somebody can play for in this round of `sure`                                                        |
| hunt    | An ask where many targets come up and fingers hit them: `balloons` or `whack`                             |
| target  | One balloon, or one face that comes out of a pot (a popup). It is right or wrong                          |
| head    | Whoever may come out of the pots on one board: six people, or characters when there are fewer             |
| sign    | Whom to hit from this moment on. A board has three of them                                                |
| sky     | One topic of `balloons`, with everything that flies in it                                                 |
| place   | One question about a country, for the `globe`                                                             |
| near    | A country next door, by land or over a short stretch of sea. It gives a few points                        |
| pick    | The country that somebody pressed. A pin shows it once the answer is out                                  |
| queue   | Who still has to play when one phone goes around for a hunt, the `globe` or `sure`                        |
| board   | One sky, one row of pots or one square of letters that everybody gets together                            |
| way     | How a table plays: everyone on their own phone, or all around the phone of the host                       |
| terms   | How hard a lap is. It is set as the lap starts and holds until everyone has played                        |
| crowd   | Pretend people in the arena                                                                               |
| screen  | The game on a television, at `/tv`. It takes no part in the game                                          |
| nasheed | The owner's song, voices only, behind the waits between the segments                                      |
| speaker | The one phone or screen in a room that the nasheed comes out of                                           |
| closing | The end of an evening: the winner, and a mark for the game from each phone                                |
| evening | What was played since the table last closed one, up to ten hours back                                     |
| mark    | What one phone gives the game out of ten. The table sees the average                                      |
| review  | The same mark on its way to the owner, with the best segment, what tired the host and a remark. No name   |
| view    | What one phone is allowed to see of the game                                                              |
| bank    | All the content. A deck is one kind of it                                                                 |
| edit    | One thing the owner added, changed or removed, kept apart from the bank                                   |
| removed | A segment that the owner took out of the game. Its content is kept                                        |
| owner   | Whoever has the PIN of `/admin`                                                                           |
