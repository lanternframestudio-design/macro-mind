# macro-mind

## Macro Mind: Draft Day Scrim

A short browser strategy game for fans at an esports event booth. You coach a fictional five-player squad (Top, Jungle, Mid, Bot, Support) against an AI coach. Before each game you spend 10 points on strategy items, then watch four phases play out and read one line on why you won or lost each of them.

**Play it:** https://lanternframestudio-design.github.io/macro-mind/

Built with JetBrains Air.

### How a match works

1. A scout describes the enemy style. The report is right about 70% of the time.
2. You have 30 seconds and 10 points. Every game starts with nothing picked, and whatever is selected when time runs out is locked in. If that is over budget, the oldest picks are dropped until it fits.
3. The game plays through Early/Herald, Dragon, Baron and the Final Fight. Winning a phase takes a lead of 2 or more, and a gap of 1 or less is a draw.
4. The Final Fight starts in the mid lane and ends where the score says: at the enemy Nexus, at yours, or still contested in mid when the gap is 2 or less. This only changes the picture, so a lead of exactly 2 still counts as a win.
5. After three games against three different styles you get a score and a rank. Your best score is saved in the browser.

A game takes under a minute. It works with mouse and touch, on phones, tablets and large displays.

### Controls and quick guide

Everything works with a mouse, touch or the keyboard (Tab, Enter and Space).

- **Pick items:** tap a card to add it, and tap it again to remove it. Tabs switch between the five item groups.
- **Preset sets:** tap a set to add all its items. Its bonus counts once every item is picked, shown by the "Set active" badge.
- **Clear all:** empties your plan.
- **Start Scrim:** available once you have spent at least 1 point and are within budget.
- **During the fight:** switch between 1x and 2x speed, or skip the animation and go straight to the result.
- **Sound:** the speaker button in the top bar turns sound effects on or off, and the choice is remembered. Nothing plays before your first click. With reduced motion set on the device, sounds are shorter and fewer.
- **How to play:** on every screen. It opens a five-step guide and pauses the clock. The guide also opens by itself the first time you reach the draft on a device.
- **After a match:** "Play again" starts a new match with a scout report. "Change setup" starts one directly on the draft board.

### Scoring

| What | Points |
| --- | --- |
| Phase won / drawn | 100 / 40 |
| Each active set | 50 |
| Exactly 10 points of budget spent | 20 |
| Each further game won in a row | that game's score ×1.2, then ×1.44 |

You win a game by winning more phases than you lose. If that is level, the Final Fight decides.

| Rank | From |
| --- | --- |
| Bronze Shotcaller | 0 |
| Silver Strategist | 700 |
| Gold Macro Mind | 1050 |
| Cloud9 Head Coach | 1400 |

### Where the ideas come from

The strategy ideas come from community discussion of League macro play: split pushing, wave management, objective setup and vision control. All numbers are game-design simplifications. They are tuned to make a quick game fun and are not a model of real matches.

### Run it locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Then open the URL it prints, which ends in `/macro-mind/`. `npm test` checks the game rules, and `npm run build` type-checks and builds to `dist`.

### Code map

- `src/game` holds the rules with no UI: items, sets, enemy styles, phase scoring, explanations and match scoring.
- `src/battle` holds the battle map. `choreography.ts` decides where tokens stand, and never affects the result.
- `src/audio.ts` synthesises every sound effect with the Web Audio API. There are no audio files.
- `src/components` holds one component per screen, plus the shared cards and the guide.
- `src/theme.tsx` maps items, stats, phases and enemy styles to icons and colours.

### Deployment

Every push to `main` builds the game and publishes it with `.github/workflows/deploy.yml`. This needs **Settings → Pages → Source** set to **GitHub Actions** once per repository.

### Legal

Unofficial fan-made project. Not affiliated with or endorsed by Riot Games or Cloud9. It uses no team or publisher logos, champion names or game artwork. Icons come from the [lucide-react](https://lucide.dev) library (ISC license), except the dragon wing, which was drawn for this game. The typeface is Inter, under the SIL Open Font License.
