import { aimDial, beginDial, changeDial, giveHint, passGiver, pushDial, secretOfDial, takeDial } from "#game/dial.ts";
import { handFor, holdsSecret } from "#game/in-hand.ts";
import { allowed, byHost, onTime, playsFor, type Move } from "#game/party-rights.ts";
import type { Dial, Sketch } from "#game/party-types.ts";
import {
  beginSketch,
  changeSketch,
  guessSketch,
  knewSketch,
  nameSketch,
  passArtist,
  pushSketch,
  secretOfSketch,
  takeSketch,
} from "#game/sketch.ts";
import type { Context, Game, Outcome } from "#game/types.ts";

export const playSketch = (game: Game, stage: Sketch, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  const { no, artist, step } = stage;
  const plays = playsFor(game, actor, artist, context);
  const draws = holdsSecret(game, secretOfSketch(stage), actor, context);
  switch (command.type) {
    case "takeTurn": {
      const hand = handFor(game, artist, actor.device);
      return allowed(plays, () => onTime(command.no === no, () => beginSketch(game, stage, hand, context)));
    }
    case "takeCard":
      return allowed(plays, () => onTime(command.no === no, () => takeSketch(game, stage, actor.device)));
    case "changeCard":
      return allowed(draws, () => onTime(command.no === no, () => changeSketch(game, stage, context)));
    case "guessSketch":
      return allowed(playsFor(game, actor, command.person, context), () =>
        onTime(command.no === no, () => guessSketch(game, stage, command, context))
      );
    case "knewSketch":
      return allowed(draws && game.isOnePhone, () =>
        onTime(command.no === no, () => knewSketch(game, stage, command.person, context))
      );
    case "nameSketch":
      return allowed(draws && game.isOnePhone, () =>
        onTime(command.no === no, () => nameSketch(game, stage, command.isNaming, context))
      );
    case "passSpeaker":
      return byHost(move, () => onTime(command.no === no, () => passArtist(game, stage)));
    case "push":
      return byHost(move, () => onTime(command.step === `${step}${no}`, () => pushSketch(game, stage)));
    default:
      return "movedOn";
  }
};

export const playDial = (game: Game, stage: Dial, move: Move, context: Context): Outcome => {
  const { actor, command } = move;
  const { no, giver, step } = stage;
  const plays = playsFor(game, actor, giver, context);
  const gives = holdsSecret(game, secretOfDial(stage), actor, context);
  switch (command.type) {
    case "takeTurn": {
      const hand = handFor(game, giver, actor.device);
      return allowed(plays, () => onTime(command.no === no, () => beginDial(game, stage, hand, context)));
    }
    case "takeCard":
      return allowed(plays, () => onTime(command.no === no, () => takeDial(game, stage, actor.device)));
    case "changeCard":
      return allowed(gives, () => onTime(command.no === no, () => changeDial(game, stage, context)));
    case "giveHint":
      return allowed(gives, () => onTime(command.no === no, () => giveHint(game, stage, command.text, context)));
    case "aim":
      return allowed(playsFor(game, actor, command.person, context), () =>
        onTime(command.no === no, () => aimDial(game, stage, command))
      );
    case "passSpeaker":
      return byHost(move, () => onTime(command.no === no, () => passGiver(game, stage)));
    case "push":
      return byHost(move, () => onTime(command.step === `${step}${no}`, () => pushDial(game, stage)));
    default:
      return "movedOn";
  }
};
