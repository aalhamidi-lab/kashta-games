import type { Command, PartyCommand, PlayerCommand } from "#game/commands.ts";

const PLAYER_COMMANDS: ReadonlySet<string> = new Set<PlayerCommand["type"]>([
  "join",
  "leave",
  "face",
  "changeTopic",
  "begin",
  "finish",
  "rate",
  "answer",
  "tell",
  "sure",
  "guess",
  "letter",
  "same",
  "arrange",
  "recall",
  "hit",
  "locate",
  "trace",
  "takeOver",
  "review",
  "openBox",
]);

const PARTY_COMMANDS: ReadonlySet<string> = new Set<PartyCommand["type"]>([
  "openCard",
  "closeCard",
  "nextPair",
  "askMore",
  "vote",
  "guessTopic",
  "describe",
  "takeCard",
  "gotWord",
  "passWord",
  "banWord",
  "passSpeaker",
  "answerBomb",
  "passBomb",
  "writeLie",
  "pickAnswer",
  "dropAnswer",
  "writeEnding",
  "chooseTale",
  "changeTale",
  "endTale",
  "judgeTale",
  "push",
]);

export const isPartyCommand = (command: Command): command is PartyCommand => PARTY_COMMANDS.has(command.type);
export const isPlayerCommand = (command: Command): command is PlayerCommand => PLAYER_COMMANDS.has(command.type);
