import type { Observable } from "@legendapp/state";

import { ApiError } from "@/api/lib/client";
import { sendAnswer, sendGuess, sendPick, sendRating, sendTalkDone, type Device } from "@/api/room";
import { fastOnStage, puzzleOnStage, quizOnStage, subjectOf, turnOnStage, type Winner } from "@/modules/game";
import type { Notify } from "@/modules/room/room-state";
import type { PlayerActions, RoomState } from "@/modules/room/room.types";
import { myMoveOn, myMoves$ } from "@/stores/my-moves-store";
import { formatError } from "@/utils/format-error";

interface PlayerActionsOptions {
  device: Device;
  state$: Observable<RoomState>;
  notify: Notify;
}

interface Play<Reply> {
  subject: string;
  send: () => Promise<Reply>;
  onReply?: (reply: Reply) => void;
  onRefused?: (error: unknown) => void;
}

// what: the server explains a refused move only in words, so these words tell which refusal it was.
const refusedFor = (error: unknown, words: RegExp) =>
  error instanceof ApiError && error.status === 409 && words.test(error.message);

const CLOSED = /اتقفل/;
const ALREADY_PICKED = /قبل|انتهى/;
const NO_TRIES_LEFT = /محاولات|قبل/;

export const createPlayerActions = ({ device, state$, notify }: PlayerActionsOptions): PlayerActions => {
  const game = () => state$.game.peek();

  // why: a reply can land after the next question opened, and by then it says nothing about what is on screen.
  const play = async <Reply>({ subject, send, onReply, onRefused }: Play<Reply>) => {
    const isGone = () => subjectOf(game()) !== subject;
    try {
      const reply = await send();
      if (isGone()) return null;
      onReply?.(reply);
      return reply;
    } catch (error) {
      if (isGone()) return null;
      onRefused?.(error);
      notify(formatError(error));
      return null;
    }
  };

  const showWinner = (subject: string, winner: Winner | null) => {
    state$.signals.set(signals => (signals.subject === subject ? { ...signals, winner } : signals));
  };

  return {
    answer: async i => {
      const q = quizOnStage(game())?.q ?? null;
      if (q === null || myMoveOn("answer", q.qid) !== null) return;

      const move = { id: q.qid, i };
      myMoves$.answer.set({ ...move, isLate: false });
      await play({
        subject: move.id,
        send: () => sendAnswer(device, move.id, i),
        onRefused: error => {
          myMoves$.answer.set(refusedFor(error, CLOSED) ? { ...move, isLate: true } : null);
        },
      });
    },

    pick: async i => {
      const q = fastOnStage(game())?.q ?? null;
      if (q === null || myMoveOn("pick", q.rid) !== null) return null;

      const move = { id: q.rid, i, correct: null, won: false };
      myMoves$.pick.set(move);
      const verdict = await play({
        subject: move.id,
        send: () => sendPick(device, move.id, i),
        onReply: ({ correct, won, winner }) => {
          myMoves$.pick.set({ ...move, correct, won });
          showWinner(move.id, winner);
        },
        onRefused: error => {
          if (!refusedFor(error, ALREADY_PICKED)) myMoves$.pick.set(null);
        },
      });
      return verdict?.correct ?? null;
    },

    guess: async text => {
      const q = puzzleOnStage(game())?.q ?? null;
      if (q === null) return null;

      const move = { id: q.rid, text };
      const verdict = await play({
        subject: move.id,
        send: () => sendGuess(device, move.id, text),
        onReply: ({ correct, won, left, winner }) => {
          myMoves$.guess.set({ ...move, correct, won, left });
          showWinner(move.id, winner);
        },
        onRefused: error => {
          if (refusedFor(error, NO_TRIES_LEFT)) myMoves$.guess.set({ ...move, correct: false, won: false, left: 0 });
        },
      });
      return verdict?.correct ?? null;
    },

    finishTalk: async () => {
      const turn = turnOnStage(game());
      if (turn === null) return;

      await play({
        subject: turn.tid,
        send: () => sendTalkDone(device, turn.tid),
        onReply: () => {
          notify("تمام، الحين الشباب يقيّمونك");
        },
      });
    },

    rate: async value => {
      const turn = turnOnStage(game());
      if (turn === null) return;

      const before = myMoves$.rating.peek();
      myMoves$.rating.set({ id: turn.tid, value });
      await play({
        subject: turn.tid,
        send: () => sendRating(device, turn.tid, value),
        onRefused: () => {
          myMoves$.rating.set(before);
        },
      });
    },
  };
};
