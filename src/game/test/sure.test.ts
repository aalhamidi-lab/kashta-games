import { describe, expect, it } from "vitest";

import { isReligious } from "#content/categories.ts";
import { CHOSEN_ALONE_MS, CHOSEN_MS, PUZZLES_PER_ROUND, SURE_MS, type RoundView, TRAVEL_MS } from "#game/index.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const sureOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "sure") throw new Error("nobody is asked how sure they are");
  return ask;
};

const roundSeenBy = (table: Table, device: string): RoundView => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no round on stage");
  return stage;
};

const toChoosing = (table: Table) => table.wait(sureOn(table).opensAt - SURE_MS - table.now);

const say = (table: Table, device: string, points: 5 | 10 | 20) =>
  table.act(device, { type: "sure", ask: sureOn(table).id, points, at: table.now });

const answer = (table: Table, device: string, isRight: boolean) => {
  const { id, right } = sureOn(table);
  const option = isRight ? (right ?? 0) : ((right ?? 0) + 1) % 4;
  return table.act(device, { type: "answer", ask: id, option, at: table.now });
};

const pointsOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.points;

const nextQuestion = (table: Table) => {
  table.host({ type: "next", ask: sureOn(table).id });
  const { stage } = table.game;
  if (stage?.kind === "round" && !stage.isOver) toChoosing(table);
};

const pair = () => {
  const table = setTable();
  table.join("أ", "ب");
  openRound(table, "sure");
  return table;
};

describe("how sure are you, and then the question", () => {
  it("shows the question once everyone has said how sure they are, and has seen the others", () => {
    const table = pair();
    say(table, "أ", 20);
    expect(sureOn(table).step).toBe("choosing");
    say(table, "ب", 5);
    expect(sureOn(table).step).toBe("chosen");
    expect(roundSeenBy(table, "ب").ask).toMatchObject({ text: "", options: [] });
    table.wait(CHOSEN_MS);
    expect(sureOn(table)).toMatchObject({ step: "out", opensAt: table.now, endsAt: table.now + 30_000 });
  });

  it.each([[["القرآن الكريم"]], [["تاريخ", "فقه وعبادات"]], [[]]])(
    "never lets anyone stake points on a religious question, whatever the host chose: %j",
    categories => {
      const table = setTable({ settings: { categories, quizCount: 20 } });
      table.join("أ", "ب");
      openRound(table, "sure");
      for (let turn = 1; turn <= PUZZLES_PER_ROUND; turn += 1) {
        const { category } = sureOn(table);
        expect(isReligious(category)).toBe(false);
        if (categories.length === 2) expect(category).toBe("تاريخ");
        say(table, "أ", 5);
        say(table, "ب", 5);
        table.wait(CHOSEN_MS);
        answer(table, "أ", true);
        answer(table, "ب", true);
        nextQuestion(table);
      }
    }
  );

  it("shows what everyone starts with from the beginning, so nobody who is wrong seems to win it", () => {
    const table = pair();
    const shown = () => table.view("أ").people.map(({ points }) => points);
    expect(shown()).toEqual([20, 20]);
    expect(table.points()).toEqual([0, 0]);
    say(table, "أ", 20);
    say(table, "ب", 5);
    table.wait(CHOSEN_MS);
    expect(shown()).toEqual([20, 20]);
    answer(table, "أ", false);
    answer(table, "ب", true);
    expect(shown()).toEqual([0, 25]);
    expect(table.points()).toEqual([0, 25]);
  });

  it("leaves nobody with a gift when the round stops before its first result", () => {
    const table = pair();
    table.host({ type: "stopRound", round: roundSeenBy(table, "أ").id });
    expect(table.view("أ").people.map(({ points }) => points)).toEqual([0, 0]);
  });

  it("lets whoever said nothing play for the least when the time is up", () => {
    const table = pair();
    say(table, "أ", 10);
    table.wait(SURE_MS + CHOSEN_MS);
    expect(roundSeenBy(table, "ب").ask).toMatchObject({ step: "out", mySure: 5 });
    answer(table, "أ", true);
    answer(table, "ب", true);
    expect([pointsOf(table, "أ"), pointsOf(table, "ب")]).toEqual([30, 25]);
  });

  it("adds what was said to whoever is right, and takes it from whoever is wrong or silent", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "sure");
    for (const name of ["أ", "ب", "ج"]) say(table, name, 10);
    table.wait(CHOSEN_MS);
    answer(table, "أ", true);
    answer(table, "ب", false);
    expect(sureOn(table).isRevealed).toBe(false);
    table.wait(32_000);
    expect(sureOn(table).awards.map(({ points }) => points)).toEqual([10, -10, -10]);
    expect(roundSeenBy(table, "أ").gains).toEqual(
      Object.fromEntries(table.game.people.map(({ id }, i) => [id, [30, 10, 10][i]]))
    );
    expect(table.points()).toEqual([30, 10, 10]);
  });

  it("never lets anyone play for more than they have, nor go below nothing", () => {
    const table = pair();
    say(table, "أ", 20);
    say(table, "ب", 10);
    table.wait(CHOSEN_MS);
    answer(table, "أ", false);
    answer(table, "ب", false);
    expect(table.points()).toEqual([0, 10]);

    nextQuestion(table);
    expect(say(table, "أ", 10)).toBe("movedOn");
    expect(say(table, "ب", 20)).toBe("movedOn");
    expect([say(table, "أ", 5), say(table, "ب", 10)]).toEqual([null, null]);
    table.wait(CHOSEN_MS);
    answer(table, "أ", false);
    answer(table, "ب", true);
    expect(table.points()).toEqual([0, 20]);
  });

  it("waits for the last one, who would lose by being slow", () => {
    const table = pair();
    say(table, "أ", 5);
    say(table, "ب", 20);
    table.wait(CHOSEN_MS);
    answer(table, "أ", true);
    table.wait(20_000);
    expect(sureOn(table).closedAt).toBeNull();
    expect(answer(table, "ب", true)).toBeNull();
    expect(table.points()).toEqual([25, 40]);
  });

  it("counts a choice from the last moment that lands a little late", () => {
    const table = pair();
    say(table, "أ", 5);
    table.wait(SURE_MS);
    const { id } = sureOn(table);
    const tapped = table.now - 100;
    table.wait(300);
    expect(table.act("ب", { type: "sure", ask: id, points: 20, at: tapped })).toBeNull();
    expect(roundSeenBy(table, "أ").ask).toMatchObject({ step: "chosen", mySure: 5 });
    expect(Object.values(sureOn(table).sure)).toEqual([5, 20]);
    expect(say(table, "ب", 5)).toBe("alreadyAnswered");
  });

  it("lets whoever comes in the middle of a question play for the least, and lose nothing by watching", () => {
    const table = pair();
    say(table, "أ", 10);
    say(table, "ب", 10);
    table.wait(CHOSEN_MS);
    table.join("ج", "د");
    expect(say(table, "ج", 20)).toBe("movedOn");
    for (const name of ["أ", "ب", "ج"]) answer(table, name, true);
    table.wait(32_000);
    expect(table.points()).toEqual([30, 30, 25, 0]);
  });

  it("lets the host go on without the slow ones, first to the question and then to the answer", () => {
    const table = pair();
    const reveal = () => table.host({ type: "reveal", ask: sureOn(table).id });
    expect(reveal()).toBeNull();
    expect(sureOn(table).step).toBe("chosen");
    expect(reveal()).toBe("tooEarly");
    table.wait(CHOSEN_MS);
    expect(reveal()).toBeNull();
    table.wait(TRAVEL_MS);
    expect(sureOn(table).isRevealed).toBe(true);
  });

  it("leaves nobody with a gift when the round stops before its first answer", () => {
    const table = pair();
    say(table, "أ", 20);
    say(table, "ب", 20);
    table.wait(CHOSEN_MS);
    answer(table, "أ", true);
    table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    expect(table.points()).toEqual([0, 0]);
    expect(table.game.stage).toBeNull();
  });

  it("takes no more than there is after the host has cleared the points", () => {
    const table = pair();
    say(table, "أ", 20);
    say(table, "ب", 5);
    table.wait(CHOSEN_MS);
    answer(table, "أ", true);
    answer(table, "ب", true);
    table.host({ type: "clearPoints" });
    nextQuestion(table);
    say(table, "أ", 20);
    table.wait(SURE_MS + CHOSEN_MS + 32_000);
    expect(table.points()).toEqual([0, 0]);
  });
});

describe("how sure are you, when one phone goes around", () => {
  const seated = (...names: string[]) => {
    const table = setTable();
    for (const name of names) table.host({ type: "seat", name });
    openRound(table, "sure");
    return table;
  };

  it("gives each of them one question, on the host's phone", () => {
    const table = seated("أ", "ب", "ج");
    const played = new Set<string>();
    for (const turn of [1, 2, 3]) {
      const { player } = sureOn(table);
      expect(roundSeenBy(table, "host-phone")).toMatchObject({ no: turn, total: 3, ask: { canPlay: true, player } });
      played.add(player ?? "");
      expect(say(table, "host-phone", 20)).toBeNull();
      expect(sureOn(table)).toMatchObject({ step: "chosen", opensAt: table.now + CHOSEN_ALONE_MS });
      table.wait(CHOSEN_ALONE_MS);
      expect(answer(table, "host-phone", turn === 1)).toBeNull();
      // why: nobody is ahead before the others have had their turn.
      if (turn < 3) expect(table.points()).toEqual([0, 0, 0]);
      nextQuestion(table);
    }
    expect(played.size).toBe(3);
    expect(table.points().sort((a, b) => b - a)).toEqual([40, 0, 0]);
  });

  it("lets whoever plays alone keep the same purse for a whole round", () => {
    const table = seated("أ");
    expect(roundSeenBy(table, "host-phone")).toMatchObject({ no: 1, total: 5 });
    say(table, "host-phone", 20);
    table.wait(CHOSEN_MS);
    answer(table, "host-phone", true);
    nextQuestion(table);
    expect(Object.values(sureOn(table).sure)).toEqual([]);
    expect(roundSeenBy(table, "host-phone").ask).toMatchObject({ purses: { [table.game.people[0]?.id ?? ""]: 40 } });
  });
});

describe("each on their own phone", () => {
  const HOST = "host-phone";

  // what: the host's phone, others who have none, and whoever else came in with a phone that sleeps by now.
  const begun = (guests: string[], sleeping: string[] = []) => {
    const table = setTable();
    table.join(HOST, ...sleeping);
    for (const name of sleeping) table.drop(name);
    for (const name of guests) table.host({ type: "seat", name });
    openRound(table, "sure");
    return table;
  };

  const wake = (table: Table, name: string) => {
    table.present.add(name);
    table.wait(0);
  };

  // what: lets the question run out, with nobody saying anything, and goes to the next one.
  const letPass = (table: Table) => {
    table.wait(SURE_MS + CHOSEN_MS + 32_000);
    nextQuestion(table);
  };

  it("does not send the host's phone around because another one sleeps", () => {
    const table = begun([], ["ب"]);
    expect(sureOn(table).player).toBeNull();
    wake(table, "ب");
    expect(say(table, "ب", 20)).toBeNull();
    letPass(table);
    expect(say(table, HOST, 5)).toBeNull();
    expect(say(table, "ب", 5)).toBeNull();
    expect(sureOn(table).step).toBe("chosen");
  });

  it("ends the lap with a turn for each, on their own phone once they have one", () => {
    const table = begun(["جدتي"], ["ب"]);
    wake(table, "ب");
    const called: (string | null)[] = [];
    for (let question = 0; question < 3; question += 1) {
      const { player } = sureOn(table);
      called.push(player);
      const isOwn = player === table.game.people.find(({ device }) => device === "ب")?.id;
      expect(say(table, "ب", 5)).toBe(isOwn ? null : "notYourTurn");
      expect(say(table, HOST, 5)).toBe(isOwn ? "notYourTurn" : null);
      letPass(table);
    }
    expect(table.game.stage).toMatchObject({ isOver: true });
    expect(new Set(called)).toEqual(new Set(table.game.people.map(({ id }) => id)));

    openRound(table, "sure");
    expect(sureOn(table).player).toBeNull();
  });

  it("goes around as long as the other phone stays away", () => {
    const table = begun(["جدتي"], ["ب"]);
    letPass(table);
    expect(sureOn(table).player).not.toBeNull();
  });
});
