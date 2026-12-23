import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

const CHIME: number = require("../../assets/sounds/chime.wav");

let player: AudioPlayer | null = null;

const openPlayer = () => {
  void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" });
  return createAudioPlayer(CHIME);
};

export const playChime = () => {
  player ??= openPlayer();
  void player.seekTo(0);
  player.play();
};
