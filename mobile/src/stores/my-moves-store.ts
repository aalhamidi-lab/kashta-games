import { observable } from "@legendapp/state";

import { persist } from "@/lib/storage";

interface Move {
  id: string;
}

export interface MyAnswer extends Move {
  i: number;
  isLate: boolean;
}

export interface MyPick extends Move {
  i: number;
  correct: boolean | null;
  won: boolean;
}

export interface MyGuess extends Move {
  text: string;
  correct: boolean;
  won: boolean;
  left: number;
}

export interface MyRating extends Move {
  value: number;
}

interface MyMovesState {
  answer: MyAnswer | null;
  pick: MyPick | null;
  guess: MyGuess | null;
  rating: MyRating | null;
}

const initialState = (): MyMovesState => ({ answer: null, pick: null, guess: null, rating: null });

export const myMoves$ = observable<MyMovesState>(initialState());

persist(myMoves$, "my-moves");

export const myMoveOn = <Kind extends keyof MyMovesState>(kind: Kind, id: string | null): MyMovesState[Kind] | null => {
  const move = myMoves$.get()[kind];
  return move?.id === id ? move : null;
};
