import { describe, expect, it } from "vitest";

import { COUNTDOWN_MS, FULL_POINTS, HANDOVER_MS, NEAR_POINTS, PUZZLES_PER_ROUND, SETTLE_MS } from "#game/index.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

const globeOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "globe") throw new Error("no globe on stage");
  return ask;
};

const seenBy = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "globe") throw new Error("no globe in view");
  return stage.ask;
};

const press = (table: Table, device: string, country: string) =>
  table.act(device, { type: "locate", ask: globeOn(table).id, country, at: table.now });

// what: a country next door to the one that is asked for, and one that is far from it.
const around = (table: Table) => {
  const { country } = globeOn(table);
  const near = table.countries.get(country)?.near[0] ?? "";
  const far = [...table.countries.keys()].find(
    id => id !== country && table.countries.get(country)?.near.includes(id) !== true
  );
  return { country, near, far: far ?? "" };
};

const endAsk = (table: Table) => {
  table.wait(globeOn(table).endsAt + SETTLE_MS - table.now);
  table.host({ type: "next", ask: globeOn(table).id });
};

const isPlaying = ({ game: { stage } }: Table) => stage?.kind === "round" && !stage.isOver;

describe("where is the country", () => {
  it("gives ten for the country, three for one next to it, and nothing for the rest", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "globe");
    const { country, near, far } = around(table);
    expect([press(table, "أ", far), press(table, "ب", near), press(table, "ج", country)]).toEqual([null, null, null]);
    table.wait(SETTLE_MS);
    expect(table.points()).toEqual([0, NEAR_POINTS, FULL_POINTS]);
    expect(globeOn(table).awards.map(({ points }) => points)).toEqual([FULL_POINTS, NEAR_POINTS]);
  });

  it("takes one answer from each, and only a country that is on the globe", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "globe");
    expect(press(table, "أ", "atlantis")).toBe("movedOn");
    expect(press(table, "أ", "JP")).toBeNull();
    expect(press(table, "أ", "EG")).toBe("alreadyAnswered");
    expect(press(table, "stranger", "EG")).toBe("notSeated");
    expect(globeOn(table).picks).toMatchObject({ [table.game.people[0]?.id ?? ""]: { country: "JP" } });
  });

  it("waits for the last phone, and not only for all but one", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "globe");
    press(table, "أ", "JP");
    press(table, "ب", "JP");
    expect(globeOn(table).closedAt).toBeNull();
    press(table, "ج", "JP");
    expect(globeOn(table).closedAt).not.toBeNull();
  });

  it("still takes what a phone sends the moment the time is up", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "globe");
    const { id, country, endsAt } = globeOn(table);
    table.wait(endsAt + 300 - table.now);
    expect(table.act("أ", { type: "locate", ask: id, country, at: endsAt - 50 })).toBeNull();
    expect(table.act("ب", { type: "locate", ask: id, country, at: endsAt + 200 })).toBe("late");
    table.wait(SETTLE_MS);
    expect(table.points()).toEqual([FULL_POINTS, 0]);
  });

  it("starts each of its five questions for everyone together, and gives time enough to turn the globe", () => {
    const table = setTable({ settings: { answerSeconds: 5 } });
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "globe" });
    table.host({ type: "startRound" });
    const waits = Array.from({ length: PUZZLES_PER_ROUND }, () => {
      const { opensAt, endsAt } = globeOn(table);
      const wait = [opensAt - table.now, endsAt - opensAt];
      endAsk(table);
      return wait;
    });
    expect(waits).toEqual(waits.map(() => [COUNTDOWN_MS, 20_000]));
    expect(isPlaying(table)).toBe(false);
  });

  it("gets harder along the round, unless the host chose a level", () => {
    const levelsWith = (level: 1 | 2 | 3 | null) => {
      const table = setTable({ settings: { level } });
      table.join("أ", "ب");
      openRound(table, "globe");
      return Array.from({ length: PUZZLES_PER_ROUND }, () => {
        const { level: asked, text } = globeOn(table);
        const written = table.bank.places.find(place => place.text === text)?.level;
        endAsk(table);
        return [asked, written];
      });
    };
    expect(levelsWith(null)).toEqual([1, 1, 2, 2, 3].map(level => [level, level]));
    expect(levelsWith(3)).toEqual([3, 3, 3, 3, 3].map(level => [level, level]));
  });

  it("does not come back to a country while its level has others", () => {
    const table = setTable({ settings: { level: 1 } });
    table.join("أ", "ب");
    const easy = new Set(table.bank.places.filter(({ level }) => level === 1).map(({ country }) => country));
    const seen: string[] = [];
    while (seen.length < easy.size) {
      if (!isPlaying(table)) openRound(table, "globe");
      seen.push(globeOn(table).country);
      endAsk(table);
    }
    expect(new Set(seen)).toEqual(easy);
  });

  it("keeps the answer and everybody's countries until it is out", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "globe");
    const { country, near } = around(table);
    press(table, "أ", near);
    const hidden = { right: null, picks: [], isMineRight: null, awards: [] };
    expect(seenBy(table, "أ")).toMatchObject({ ...hidden, mine: near });
    expect(seenBy(table, "ب")).toMatchObject({ ...hidden, mine: null });
    expect(JSON.stringify(seenBy(table, "ب"))).not.toMatch(/"country"|"level"/);
    press(table, "ب", country);
    table.wait(SETTLE_MS);
    const [first, second] = table.game.people.map(({ id }) => id);
    expect(seenBy(table, "screen")).toMatchObject({
      right: country,
      mine: null,
      picks: [
        { person: first, country: near, points: NEAR_POINTS },
        { person: second, country, points: FULL_POINTS },
      ],
    });
    expect(seenBy(table, "ب").isMineRight).toBe(true);
  });
});

describe("the globe on one phone", () => {
  const seated = (...names: string[]) => {
    const table = setTable();
    table.present.clear();
    for (const name of names) table.host({ type: "seat", name });
    openRound(table, "globe");
    return table;
  };

  it("goes around: everyone finds one country, all of the same level, and the next round is harder", () => {
    const table = seated("سعد", "نورة", "خالد");
    const playRound = () => {
      const turns: { player: string | null; level: number }[] = [];
      while (isPlaying(table)) {
        const { player, level, country, opensAt } = globeOn(table);
        expect(opensAt - table.now).toBeLessThanOrEqual(HANDOVER_MS);
        table.wait(Math.max(0, opensAt - table.now));
        turns.push({ player, level });
        expect(press(table, HOST, country)).toBeNull();
        table.wait(SETTLE_MS);
        expect(globeOn(table)).toMatchObject({ isRevealed: true, nextAt: null });
        table.host({ type: "next", ask: globeOn(table).id });
      }
      return turns;
    };
    const rounds = [playRound()];
    for (const _ of [2, 3, 4]) {
      table.host({ type: "startRound" });
      rounds.push(playRound());
    }
    for (const turns of rounds) expect(new Set(turns.map(({ player }) => player)).size).toBe(3);
    expect(rounds.map(turns => turns.map(({ level }) => level))).toEqual([
      [1, 1, 1],
      [2, 2, 2],
      [3, 3, 3],
      [3, 3, 3],
    ]);
    expect(table.points()).toEqual([4 * FULL_POINTS, 4 * FULL_POINTS, 4 * FULL_POINTS]);
  });

  it("does not make it harder for the others when somebody's turn is put off", () => {
    const table = seated("سعد", "نورة", "خالد");
    const { player } = globeOn(table);
    endAsk(table);
    expect(table.host({ type: "passTurn", ask: globeOn(table).id })).toBeNull();
    expect(globeOn(table)).toMatchObject({ level: 1 });
    expect(globeOn(table).player).not.toBe(player);
  });

  it("is played by the one in turn only, on their own phone if they have one", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "seat", name: "ضيف" });
    openRound(table, "globe");
    const own = table.game.people[0]?.id;
    while (isPlaying(table)) {
      table.wait(Math.max(0, globeOn(table).opensAt - table.now));
      const isOwn = globeOn(table).player === own;
      expect(seenBy(table, "أ").canPlay).toBe(isOwn);
      expect(press(table, isOwn ? HOST : "أ", "JP")).toBe("notYourTurn");
      expect(press(table, isOwn ? "أ" : HOST, "JP")).toBeNull();
      endAsk(table);
    }
  });

  it("asks for players when there are none", () => {
    const table = setTable();
    table.host({ type: "segment", segment: "globe" });
    expect(table.host({ type: "startRound" })).toBe("noPlayers");
  });
});
