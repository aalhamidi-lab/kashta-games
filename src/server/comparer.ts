import * as v from "valibot";

import type { Thinker } from "#server/env.ts";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MOST_TEXTS = 16;
const MOST_TOKENS = 160;

const RULES = `You compare made-up quiz answers written by players in Saudi (Najdi) Arabic dialect, with typos.
Find answers that are the SAME idea in other words, spelling, plural or dialect, so that listing both would look like a repeat.
Same: «غسل السيارة» and «تنظيف الموتر»; «بزر» and «طفل صغير»; «نص ساعة» and «٣٠ دقيقة».
Not the same: things that only share a word or a topic, such as «تفاح» and «عصير تفاح», «كرسي» and «كرسي متحرك», «بايع خضار» and «بايع سمك», «يزيد» and «ينقص».
When unsure, keep them apart. Reply with JSON only: {"same":[[1,4],[2,3]]} with the numbers of answers that are the same, or {"same":[]}.`;

const ReplySchema = v.object({
  choices: v.pipe(v.array(v.object({ message: v.object({ content: v.string() }) })), v.minLength(1)),
});

const SameSchema = v.object({ same: v.array(v.array(v.pipe(v.number(), v.integer(), v.minValue(1)))) });

const groupsIn = (reply: unknown, texts: string[]) => {
  const content = v.parse(ReplySchema, reply).choices[0]?.message.content ?? "";
  const { same } = v.parse(SameSchema, JSON.parse(/\{.*\}/su.exec(content)?.[0] ?? ""));
  return same.map(group => group.flatMap(no => texts[no - 1] ?? [])).filter(group => group.length > 1);
};

// what: the groups of answers that mean the same. Only the answers are sent: no name, no code and no question.
export const compare = async (thinker: Thinker, all: string[]) => {
  const texts = all.slice(0, MOST_TEXTS);
  const reply = await thinker.run(MODEL, {
    messages: [
      { role: "system", content: RULES },
      { role: "user", content: texts.map((text, at) => `${at + 1}. ${text.replaceAll(/\s+/gu, " ")}`).join("\n") },
    ],
    max_tokens: MOST_TOKENS,
    temperature: 0,
    chat_template_kwargs: { enable_thinking: false },
  });
  return groupsIn(reply, texts);
};
