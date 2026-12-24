import { useEffect } from "react";

// why: an iPhone in silent mode silences pages, and it would silence the television that shows the page.
export const useLoudSound = () => {
  useEffect(() => {
    const { audioSession } = navigator;
    if (audioSession === undefined) return undefined;
    audioSession.type = "playback";
    return () => {
      audioSession.type = "auto";
    };
  }, []);
};
