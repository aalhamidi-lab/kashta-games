import { WordTokens } from "@/components/play-screen/word-tokens";

interface Props {
  words: string[];
}

export function StillWords({ words }: Props) {
  const places = [...words.keys()];

  return (
    <WordTokens>
      {places.map(word => (
        <WordTokens.Token key={word}>{words[word] ?? ""}</WordTokens.Token>
      ))}
    </WordTokens>
  );
}
