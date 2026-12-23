import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { focusManager } from "@tanstack/react-query";

import { saveGame } from "@/api/host";
import {
  createRoom,
  fetchRoom,
  joinRoom,
  sendAnswer,
  sendGuess,
  sendPick,
  sendRating,
  sendTalkDone,
} from "@/api/room/room.requests";
import { queryClient } from "@/lib/query-client";
import {
  fastOnStage,
  newGame,
  puzzleOnStage,
  quizOnStage,
  turnOnStage,
  type FastQuestion,
  type Game,
  type LinePuzzle,
  type PollQuestion,
  type QuizQuestion,
  type Segment,
  type TalkTurn,
  type WordPuzzle,
} from "@/modules/game";
import { openRoom, SOLO_CODE, type Host, type Room } from "@/modules/room";
import { device$ } from "@/stores/device-store";
import { hostedRooms$, hostedRoomsActions, hostKeyOf } from "@/stores/hosted-rooms-store";
import { library$ } from "@/stores/library-store";
import { myMoves$ } from "@/stores/my-moves-store";
import { solo$ } from "@/stores/solo-store";
import { startServer } from "@/test/real-server";

const RIGHT = "الصح";
const VERSE = "الخيل والليل | والبيداء تعرفني";
const WORD = "صقر الجزيرة";

const CONTENT = {
  qbank: 10,
  questions: ["سؤال ١", "سؤال ٢", "سؤال ٣"].map(text => [
    "تاريخ",
    text,
    RIGHT,
    ["غ١", "غ٢", "غ٣", "غ٤", "غ٥"],
    "المرجع",
    2,
  ]),
  topics: ["السفر", "الشتاء"],
  words: [["طائر", WORD]],
  lines: [[VERSE, "المتنبي"]],
  polls: [["ضعت في البر؟", ["أنتظر", "أمشي"]]],
};

const SAAD = "saad-phone";
const NOURA = "noura-phone";

let server: Awaited<ReturnType<typeof startServer>>;
let closing: (() => void)[] = [];

const closeApp = () => {
  for (const close of closing) close();
  closing = [];
};

beforeEach(async () => {
  server = await startServer(CONTENT);
  hostedRooms$.rooms.set([]);
  myMoves$.set({ answer: null, pick: null, guess: null, rating: null });
  solo$.names.set([]);
  solo$.game.set(newGame());
  library$.rawContent.set(null);
});

afterEach(() => {
  closeApp();
  focusManager.setFocused(undefined);
  server.stop();
});

const openApp = async (code: string): Promise<Room> => {
  const room = openRoom(code, hostKeyOf(code));
  queryClient.mount();
  closing.push(room.start(), () => {
    queryClient.unmount();
  });
  await server.pass(300);
  return room;
};

const hostOf = ({ host }: Room): Host => {
  if (host === null) throw new Error("this phone is not the host");
  return host;
};

const startHosting = async () => {
  const created = await createRoom();
  hostedRoomsActions.remember(created);
  const room = await openApp(created.code);
  return { code: created.code, room, actions: hostOf(room).actions };
};

const startGame = async (segment: Segment) => {
  const hosting = await startHosting();
  await joinRoom({ code: hosting.code, pid: SAAD, name: "saad" });
  await joinRoom({ code: hosting.code, pid: NOURA, name: "noura" });
  await server.pass(1500);
  hosting.actions.selectSegment(segment);
  await hosting.actions.startRound();
  await server.pass(200);
  return hosting;
};

const gameIn = (room: Room): Game => room.state$.game.peek();
const gameOnServer = async (code: string) => (await fetchRoom({ code, pid: SAAD })).game;

const present = <Question>(question: Question | null | undefined): Question => {
  if (question === null || question === undefined) throw new Error("nothing on stage");
  return question;
};
const quizIn = (room: Room): QuizQuestion | PollQuestion => present(quizOnStage(gameIn(room))?.q);
const raceIn = (room: Room): FastQuestion => present(fastOnStage(gameIn(room))?.q);
const puzzleIn = (room: Room): WordPuzzle | LinePuzzle => present(puzzleOnStage(gameIn(room))?.q);
const turnIn = (room: Room): TalkTurn => present(turnOnStage(gameIn(room)));

describe("the host's phone runs a round by itself", () => {
  test("a quiz closes when one phone is left, pays who was right, asks the next and then ends", async () => {
    const { code, room, actions } = await startGame("quiz");
    actions.changeSettings({ qcount: 2 });
    await actions.startRound();
    await server.pass(200);

    const first = quizIn(room);
    await sendAnswer({ code, pid: SAAD }, first.qid, first.opts.indexOf(RIGHT));
    await server.pass(1500);
    expect(quizIn(room)).toMatchObject({ qid: first.qid, rev: true, a: RIGHT, win: ["saad"] });

    await server.pass(6500);
    expect(quizIn(room)).toMatchObject({ rev: false });
    expect(quizIn(room).qid).not.toBe(first.qid);

    await server.pass(31_000);
    expect(await gameOnServer(code)).toMatchObject({
      quiz: { active: false, n: 2, q: { rev: true, win: [] } },
      scores: { saad: 10 },
    });
  });

  test("a poll shows the votes and then waits for the host", async () => {
    const { code, room, actions } = await startGame("poll");
    const { qid } = quizIn(room);
    await sendAnswer({ code, pid: SAAD }, qid, 1);
    await sendAnswer({ code, pid: NOURA }, qid, 1);
    await server.pass(20_000);

    expect(await gameOnServer(code)).toMatchObject({ quiz: { n: 1, active: true, q: { qid, counts: [0, 2] } } });

    actions.nextPoll();
    expect(quizOnStage(gameIn(room))).toMatchObject({ n: 2, q: { rev: false } });
  });

  test("the fastest right answer ends the question and takes the ten alone", async () => {
    const { code, room } = await startGame("fast");
    await server.pass(3500);
    const { rid, opts } = raceIn(room);
    await sendPick({ code, pid: SAAD }, rid, opts.indexOf("غ١"));
    await sendPick({ code, pid: NOURA }, rid, opts.indexOf(RIGHT));
    await server.pass(1500);

    expect(await gameOnServer(code)).toMatchObject({
      fast: { q: { rid, done: true, a: RIGHT, winner: "noura" } },
      scores: { noura: 10 },
    });

    await server.pass(6500);
    expect(fastOnStage(gameIn(room))).toMatchObject({ n: 2, q: { done: false } });
    expect(server.timesAsked("PUT /api/secret")).toBe(2);
  });

  test("a word opens its letters one by one until somebody guesses it", async () => {
    const { code, room } = await startGame("word");
    const { rid } = puzzleIn(room);
    await server.pass(3000 + 12_500);
    const opened = puzzleIn(room);
    expect(opened.kind === "word" && Object.keys(opened.show)).toHaveLength(2);

    await sendGuess({ code, pid: SAAD }, rid, "صقر جزيره");
    await server.pass(1500);
    expect(await gameOnServer(code)).toMatchObject({
      puz: { q: { rid, done: true, a: WORD, winner: "saad", pts: 8 } },
      scores: { saad: 8 },
    });

    await server.pass(8500);
    expect(puzzleOnStage(gameIn(room))).toMatchObject({ n: 2, q: { done: false } });
  });

  test("arranging a verse pays the first ten and the next five", async () => {
    const { code, room } = await startGame("line");
    await server.pass(3500);
    const { rid } = puzzleIn(room);
    const answer = VERSE.replace("| ", "");
    await sendGuess({ code, pid: NOURA }, rid, answer);
    await server.pass(200);
    await sendGuess({ code, pid: SAAD }, rid, answer);
    await server.pass(1500);

    expect((await gameOnServer(code))?.scores).toEqual({ noura: 10, saad: 5 });
  });

  test("a turn goes from talking to rating to points without waiting for its time", async () => {
    const { code, room, actions } = await startGame("talk");
    actions.drawTurn();
    actions.startTalk();
    await server.pass(200);
    const { tid, name } = turnIn(room);
    expect(name).toBe("saad");

    await sendTalkDone({ code, pid: SAAD }, tid);
    await server.pass(1500);
    expect(turnIn(room).phase).toBe("rate");

    await sendRating({ code, pid: NOURA }, tid, 7);
    await server.pass(1500);
    expect(await gameOnServer(code)).toMatchObject({ talk: { phase: "done", avg: 7, n: 1 }, scores: { saad: 7 } });
  });
});

describe("the host steps in", () => {
  test.each(["quiz", "fast", "word", "line"] as const)(
    "a %s question can be revealed early or taken away",
    async segment => {
      const { room, actions } = await startGame(segment);
      const isOpen = () => {
        const { quiz, fast, puz } = gameIn(room);
        const isAsked = quiz?.q?.rev === false;
        return isAsked || fast?.q?.done === false || puz?.q?.done === false;
      };
      expect(isOpen()).toBe(true);
      await actions.revealNow();
      expect(isOpen()).toBe(false);

      await actions.startRound();
      expect(isOpen()).toBe(true);
      actions.stopRound();
      expect(isOpen()).toBe(false);
    }
  );

  test("points are taken back one by one or all at once", async () => {
    const { room, actions } = await startGame("idle");
    actions.givePoints("saad");
    actions.givePoints("noura");
    actions.undoPoints();
    expect(gameIn(room).scores).toEqual({ saad: 10, noura: 0 });
    actions.clearPoints();
    expect(gameIn(room).scores).toEqual({});
  });

  test("the speaker can get another topic before starting", async () => {
    const { room, actions } = await startGame("talk");
    actions.drawTurn();
    const { tid, text } = turnIn(room);
    actions.changeTopic();
    expect(turnIn(room).tid).toBe(tid);
    expect(turnIn(room).text).not.toBe(text);
  });
});

describe("a weak network", () => {
  test("points given offline reach the others once the network is back, and the host is told once", async () => {
    const { code, room, actions } = await startGame("idle");
    server.setNetwork("down");
    actions.givePoints("saad");
    await server.pass(200);
    expect(room.state$.notice.peek()).toStartWith("ما انحفظ");

    await server.pass(6000);
    expect(room.state$.notice.peek()).toBeNull();
    server.setNetwork("up");
    await server.pass(2500);
    expect((await gameOnServer(code))?.scores).toEqual({ saad: 10 });

    server.setNetwork("busy");
    actions.givePoints("noura");
    await server.pass(3000);
    expect(room.state$.notice.peek()).toStartWith("ما انحفظ");
    server.setNetwork("up");
    await server.pass(2500);
    expect((await gameOnServer(code))?.scores).toEqual({ saad: 10, noura: 10 });
  });

  test("a question that ends during an outage waits, and still pays who was right", async () => {
    const { code, room } = await startGame("fast");
    await server.pass(3500);
    const { rid, opts } = raceIn(room);
    server.setNetwork("down");
    await server.pass(30_000);
    server.setNetwork("up");
    await sendPick({ code, pid: SAAD }, rid, opts.indexOf(RIGHT));
    server.setNetwork("down");
    server.forgetAsked();
    await server.pass(7500);
    expect(raceIn(room)).toMatchObject({ rid, done: false });
    expect(server.timesAsked("GET /api/state")).toBeLessThan(15);

    server.setNetwork("up");
    await server.pass(2000);
    expect(raceIn(room)).toMatchObject({ rid, done: true, winner: "saad" });
  });

  test("a slow reply is waited for, not asked for again", async () => {
    const { code, room } = await startGame("quiz");
    const { qid } = quizIn(room);
    await sendAnswer({ code, pid: SAAD }, qid, 0);
    const release = server.holdReplies("/api/host");
    server.forgetAsked();
    await joinRoom({ code, pid: "khalid-phone", name: "khalid" });
    await server.pass(5000);
    release();

    const forTheAnswers = 1;
    const forTheNames = 1;
    expect(server.timesAsked("GET /api/host")).toBe(forTheAnswers + forTheNames);
  });

  test("an old look at the server that lands late does not undo a tap", async () => {
    const { room, actions } = await startGame("idle");
    const release = server.holdReplies("/api/state");
    await server.pass(1200);
    actions.givePoints("saad");
    await server.pass(200);
    release();
    await server.pass(50);
    expect(gameIn(room).scores).toEqual({ saad: 10 });
  });

  test("points tapped while a new question is on its way to the server are kept", async () => {
    const { room, actions } = await startGame("idle");
    actions.selectSegment("fast");
    const release = server.holdReplies("/api/secret");
    const started = actions.startRound();
    await server.pass(200);
    actions.givePoints("saad");
    release();
    await started;
    expect(gameIn(room)).toMatchObject({ scores: { saad: 10 }, fast: { n: 1, q: { done: false } } });
  });

  test("taps made while a save is travelling go out together after it", async () => {
    const { code, actions } = await startGame("idle");
    const release = server.holdReplies("/api/game");
    server.forgetAsked();
    actions.givePoints("saad");
    actions.givePoints("saad");
    actions.givePoints("noura");
    await server.pass(1000);
    expect(server.timesAsked("PUT /api/game")).toBe(1);

    release();
    await server.pass(200);
    expect(server.timesAsked("PUT /api/game")).toBe(2);
    expect((await gameOnServer(code))?.scores).toEqual({ saad: 20, noura: 10 });
  });

  test("an outage is tried again every two seconds, not on every tick", async () => {
    const { actions } = await startGame("idle");
    server.setNetwork("down");
    server.forgetAsked();
    actions.givePoints("saad");
    await server.pass(7000);

    expect(server.timesAsked("PUT /api/game")).toBeWithin(3, 6);
  });

  test("a game changed from another device replaces this one, and the host is told", async () => {
    const { code, room, actions } = await startGame("idle");
    const other = { ...(await gameOnServer(code)), ts: 1, scores: { noura: 50 } };
    await saveGame({ code, key: hostKeyOf(code) ?? "" }, { ...newGame(), ...other });
    actions.givePoints("saad");
    await server.pass(200);

    expect(gameIn(room).scores).toEqual({ noura: 50 });
    expect(room.state$.notice.peek()).toBe("تحدّثت اللعبة من جهاز ثاني");
  });

  test("a save whose reply was lost is not mistaken for another device", async () => {
    const { code, room, actions } = await startGame("idle");
    server.setNetwork("losing replies");
    actions.givePoints("saad");
    await server.pass(200);
    actions.givePoints("noura");
    await server.pass(200);
    server.setNetwork("up");
    await server.pass(2500);

    expect(gameIn(room).scores).toEqual({ saad: 10, noura: 10 });
    expect((await gameOnServer(code))?.scores).toEqual({ saad: 10, noura: 10 });
  });

  test("a fast question is not shown until the server holds its answer", async () => {
    const { room, actions } = await startGame("idle");
    actions.selectSegment("fast");
    await server.pass(200);
    server.setNetwork("down");
    await actions.startRound();
    expect(fastOnStage(gameIn(room))).toBeNull();
    expect(room.state$.notice.peek()).toBe("ما قدرت أجهز السؤال");
  });

  test("points tapped while the answers are being counted are kept", async () => {
    const { code, room, actions } = await startGame("quiz");
    const { qid, opts } = quizIn(room);
    const release = server.holdReplies("/api/host");
    await sendAnswer({ code, pid: SAAD }, qid, opts.indexOf(RIGHT));
    await server.pass(1500);
    actions.givePoints("noura");
    release();
    await server.pass(200);

    expect(gameIn(room)).toMatchObject({ scores: { saad: 10, noura: 10 }, quiz: { q: { rev: true } } });
  });

  test("answers that arrive after the round was stopped change nothing", async () => {
    const { code, room, actions } = await startGame("quiz");
    const { qid, opts } = quizIn(room);
    const release = server.holdReplies("/api/host");
    await sendAnswer({ code, pid: SAAD }, qid, opts.indexOf(RIGHT));
    await server.pass(1500);
    actions.stopRound();
    release();
    await server.pass(1500);

    expect(gameIn(room)).toMatchObject({ scores: {}, quiz: { active: false, q: null } });
  });

  test("the screen says the connection is weak after three misses, and recovers", async () => {
    const { room } = await startHosting();
    server.setNetwork("down");
    await server.pass(2500);
    expect(room.state$.link.peek()).toBe("live");
    await server.pass(1500);
    expect(room.state$.link.peek()).toBe("weak");

    server.setNetwork("up");
    await server.pass(1500);
    expect(room.state$.link.peek()).toBe("live");
    server.setNetwork("down");
    await server.pass(1500);
    expect(room.state$.link.peek()).toBe("live");
  });
});

describe("running the room", () => {
  test("closing the app and coming back continues the same question", async () => {
    const { code, room } = await startGame("quiz");
    const before = gameIn(room);
    closeApp();
    await server.pass(2000);

    const again = await openApp(code);
    expect(gameIn(again)).toEqual(before);
    expect(hostOf(again).state$.seats.peek()).toMatchObject([{ name: "saad" }, { name: "noura" }]);
    expect(again.state$.notice.peek()).toBeNull();
  });

  test("a room that was left asks the server nothing more", async () => {
    await startGame("quiz");
    closeApp();
    await server.pass(200);
    server.forgetAsked();
    await server.pass(35_000);
    expect(server.timesAsked("GET /api/state") + server.timesAsked("GET /api/host")).toBe(0);
  });

  test("the last of several quick choices is the one that stays", async () => {
    const { code, actions } = await startHosting();
    actions.changeSettings({ dur: 30 });
    actions.changeSettings({ dur: 120 });
    actions.changeSettings({ dur: 90, title: "جمعة الأهل" });
    await server.pass(200);
    expect(await gameOnServer(code)).toMatchObject({ title: "جمعة الأهل" });
    closeApp();

    const again = await openApp(code);
    expect(hostOf(again).state$.content.settings.peek()).toMatchObject({ dur: 90, title: "جمعة الأهل" });
  });

  test("a guest takes turns without holding up the questions, and can be removed", async () => {
    const { code, room, actions } = await startGame("idle");
    expect(await actions.addGuest("khalid")).toBe(true);
    await server.pass(200);
    expect(await gameOnServer(code)).toMatchObject({
      roster: ["saad", "noura", "khalid"],
      devs: 2,
      manual: ["khalid"],
    });

    expect(await actions.addGuest("khalid")).toBe(false);
    expect(room.state$.notice.peek()).toBe("الاسم مأخوذ، اكتب اسم ثاني");
    expect(hostKeyOf(code)).not.toBeNull();

    await actions.removeSeat(SAAD);
    await server.pass(200);
    expect(await gameOnServer(code)).toMatchObject({ roster: ["noura", "khalid"], devs: 1 });
  });

  test("a new game clears the players and the points and keeps the settings", async () => {
    const { code, actions, room } = await startGame("quiz");
    actions.changeSettings({ slots: 9 });
    actions.givePoints("saad");
    await server.pass(200);
    await actions.restart();
    await server.pass(1500);

    expect(await gameOnServer(code)).toMatchObject({ mode: "idle", roster: [], scores: {}, quiz: null, slots: 9 });
    expect(hostOf(room).state$.seats.peek()).toEqual([]);
  });

  test("a phone whose key the server refuses forgets it", async () => {
    const { code } = await startHosting();
    closeApp();
    hostedRooms$.rooms.set([{ code, key: "wrong" }]);

    await openApp(code);
    expect(hostKeyOf(code)).toBeNull();
  });

  test("a round cannot start on an empty bank, and the host is told", async () => {
    const { room, actions } = await startGame("verse");
    expect(room.state$.notice.peek()).toBe("ما فيه محتوى لهذي الفقرة");
    expect(quizOnStage(gameIn(room))).toBeNull();

    actions.selectSegment("kind");
    await actions.clearSeats();
    actions.drawTurn();
    expect(room.state$.notice.peek()).toBe("ما فيه لاعبين مسجلين");
  });
});

describe("a player's phone", () => {
  const joinGame = async (segment: Segment) => {
    const hosting = await startHosting();
    hostedRooms$.rooms.set([]);
    const { code } = hosting;
    await joinRoom({ code, pid: device$.pid.peek(), name: "huda" });
    await joinRoom({ code, pid: SAAD, name: "saad" });
    await joinRoom({ code, pid: NOURA, name: "noura" });
    await server.pass(1500);
    hosting.actions.selectSegment(segment);
    await hosting.actions.startRound();
    await server.pass(200);
    const phone = await openApp(code);
    expect(phone.host).toBeNull();
    expect(phone.state$.me.peek()).toBe("huda");
    return { ...hosting, phone };
  };

  test("a code nobody made says so and stops asking", async () => {
    const phone = await openApp("ZZZZZ");
    expect(phone.state$.link.peek()).toBe("missing");
    server.forgetAsked();
    await server.pass(6000);
    expect(server.timesAsked("GET /api/state")).toBe(0);
  });

  test("a game opened with no network says so, and opens by itself once the network is back", async () => {
    const { code } = await createRoom();
    server.setNetwork("down");
    const phone = await openApp(code);
    expect(phone.state$.link.peek()).toBe("connecting");
    await server.pass(6000);
    expect(phone.state$.link.peek()).toBe("unreachable");

    server.setNetwork("up");
    await server.pass(2500);
    expect(phone.state$.link.peek()).toBe("live");
  });

  test("a phone in a pocket asks nothing, and looks again the moment the app is opened", async () => {
    const { code } = await createRoom();
    await openApp(code);
    focusManager.setFocused(false);
    server.forgetAsked();
    await server.pass(10_000);
    expect(server.timesAsked("GET /api/state")).toBe(0);

    focusManager.setFocused(true);
    await server.pass(100);
    expect(server.timesAsked("GET /api/state")).toBe(1);
  });

  test("an answer that arrives after the others closed the question is marked late", async () => {
    const { code, phone } = await joinGame("quiz");
    const { qid } = quizIn(phone);
    const release = server.holdReplies("/api/host");
    await sendAnswer({ code, pid: SAAD }, qid, 0);
    await sendAnswer({ code, pid: NOURA }, qid, 0);
    await phone.actions.answer(0);
    expect(myMoves$.answer.peek()).toEqual({ id: qid, i: 0, isLate: true });
    release();
  });

  test("the first answer is final", async () => {
    const { phone } = await joinGame("quiz");
    await phone.actions.answer(2);
    await phone.actions.answer(1);
    expect(myMoves$.answer.peek()).toMatchObject({ i: 2 });
  });

  test("an answer that never left can be sent again", async () => {
    const { phone } = await joinGame("quiz");
    server.setNetwork("down");
    await phone.actions.answer(0);
    expect(myMoves$.answer.peek()).toBeNull();

    server.setNetwork("up");
    await phone.actions.answer(1);
    expect(myMoves$.answer.peek()).toMatchObject({ i: 1, isLate: false });
  });

  test("a wrong pick closes the question for this phone only", async () => {
    const { phone } = await joinGame("fast");
    await server.pass(3500);
    const { opts } = raceIn(phone);
    expect(await phone.actions.pick(opts.indexOf("غ٢"))).toBe(false);
    expect(await phone.actions.pick(opts.indexOf(RIGHT))).toBeNull();
    expect(myMoves$.pick.peek()).toMatchObject({ i: opts.indexOf("غ٢"), correct: false });
    await server.pass(1500);
    expect(raceIn(phone).done).toBe(false);
  });

  test("a pick that never left can be made again, and one the server already has cannot", async () => {
    const { phone } = await joinGame("fast");
    await server.pass(3500);
    const { rid, opts } = raceIn(phone);
    server.setNetwork("down");
    await phone.actions.pick(opts.indexOf("غ١"));
    expect(myMoves$.pick.peek()).toBeNull();
    expect(phone.state$.notice.peek()).toBe("ما قدرنا نوصل للسيرفر، تأكد من النت.");

    server.setNetwork("up");
    await sendPick({ code: phone.code, pid: device$.pid.peek() }, rid, opts.indexOf("غ١"));
    await phone.actions.pick(opts.indexOf(RIGHT));
    expect(myMoves$.pick.peek()).toMatchObject({ id: rid, correct: null });
    expect(await phone.actions.pick(opts.indexOf(RIGHT))).toBeNull();
  });

  test("the winner is on screen before the next look at the server", async () => {
    const { phone } = await joinGame("fast");
    await server.pass(3500);
    const { opts } = raceIn(phone);
    expect(await phone.actions.pick(opts.indexOf(RIGHT))).toBe(true);
    expect(phone.state$.signals.winner.peek()).toMatchObject({ name: "huda" });
    expect(myMoves$.pick.peek()).toMatchObject({ won: true });
  });

  test("a word has three tries", async () => {
    const { phone } = await joinGame("word");
    await server.pass(3500);
    expect(await phone.actions.guess("حمامة")).toBe(false);
    expect(myMoves$.guess.peek()).toMatchObject({ correct: false, left: 2 });
    await phone.actions.guess("عصفور");
    await phone.actions.guess("نسر");
    await phone.actions.guess(WORD);
    expect(myMoves$.guess.peek()).toMatchObject({ correct: false, left: 0 });
  });

  test("the speaker ends their own talk", async () => {
    const { phone, actions, room } = await joinGame("talk");
    actions.drawTurn();
    actions.startTalk();
    await server.pass(5500);
    expect(turnIn(phone)).toMatchObject({ name: "huda", phase: "talk" });
    await phone.actions.finishTalk();
    await server.pass(1500);
    expect(turnIn(room).phase).toBe("rate");
  });

  test("a right word is known at once", async () => {
    const { phone } = await joinGame("word");
    await server.pass(3500);
    expect(await phone.actions.guess(WORD)).toBe(true);
    expect(phone.state$.signals.winner.peek()).toMatchObject({ name: "huda" });
  });

  test("a rating that did not arrive goes back to the one that did", async () => {
    const { phone, actions, room } = await joinGame("talk");
    actions.drawTurn();
    actions.startTalk();
    actions.stopTalk();
    await server.pass(3000);
    actions.drawTurn();
    actions.startTalk();
    actions.stopTalk();
    await server.pass(5500);
    const { tid, name } = turnIn(room);
    expect(name).toBe("saad");

    await phone.actions.rate(6);
    server.setNetwork("down");
    await phone.actions.rate(9);
    expect(myMoves$.rating.peek()).toEqual({ id: tid, value: 6 });
  });

  test.each(["up", "losing replies"] as const)(
    "a reply that lands after the next question opened does not touch it (network %s)",
    async network => {
      const { phone, actions } = await joinGame("fast");
      await server.pass(3500);
      const release = server.holdReplies("/api/fast");
      const sent = phone.actions.pick(0);
      await server.pass(200);
      actions.stopRound();
      await actions.startRound();
      await server.pass(3000);
      const next = { id: raceIn(phone).rid, i: 2, correct: null, won: false };
      myMoves$.pick.set(next);

      server.setNetwork(network);
      release();
      await sent;
      expect(myMoves$.pick.peek()).toEqual(next);
      expect(phone.state$.notice.peek()).toBeNull();
    }
  );
});

describe("one phone without a network", () => {
  test("the host's rating gives the points at once, and the game is there next time", async () => {
    server.setNetwork("down");
    const room = await openApp(SOLO_CODE);
    const { actions } = hostOf(room);
    await actions.addGuest("saad");
    await actions.addGuest("noura");
    actions.selectSegment("story");
    actions.drawTurn();
    actions.startTalk();
    actions.stopTalk();
    await room.actions.rate(9);
    expect(gameIn(room)).toMatchObject({ talk: { phase: "done", avg: 9 }, scores: { saad: 9 } });

    closeApp();
    const again = await openApp(SOLO_CODE);
    expect(gameIn(again).scores).toEqual({ saad: 9 });
    expect(hostOf(again).state$.seats.peek()).toHaveLength(2);
  });

  test("the names and the choices stay for next time, and no name is written twice", async () => {
    server.setNetwork("down");
    const room = await openApp(SOLO_CODE);
    const { actions } = hostOf(room);
    actions.changeSettings({ dur: 120 });
    await actions.addGuest("saad");
    await actions.addGuest("noura");
    await actions.addGuest("khalid");
    expect(await actions.addGuest("noura")).toBe(false);
    await actions.removeSeat("noura");
    closeApp();

    const again = await openApp(SOLO_CODE);
    expect(hostOf(again).state$.content.settings.dur.peek()).toBe(120);
    expect(gameIn(again)).toMatchObject({ roster: ["saad", "khalid"], devs: 0 });

    await hostOf(again).actions.restart();
    expect(solo$.names.peek()).toEqual([]);
  });

  test("the questions are the last ones a server sent to this phone", async () => {
    await startHosting();
    closeApp();
    server.setNetwork("down");
    const room = await openApp(SOLO_CODE);
    expect(
      hostOf(room)
        .state$.content.bank.questions.peek()
        .map(question => question.text)
    ).toEqual(["سؤال ١", "سؤال ٢", "سؤال ٣"]);
  });

  test("a question is revealed by its time and pays nobody", async () => {
    server.setNetwork("down");
    const room = await openApp(SOLO_CODE);
    const { actions } = hostOf(room);
    actions.selectSegment("fast");
    await actions.startRound();
    await server.pass(3000 + 30_500);
    expect(raceIn(room)).toMatchObject({ done: true, winner: null });
    expect(gameIn(room).scores).toEqual({});
  });
});
