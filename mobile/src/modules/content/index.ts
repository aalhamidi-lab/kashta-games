import bundled from "@/modules/content/bundled-content.json";
import type { Content } from "@/modules/content/content.types";
import { parseContent } from "@/modules/content/parse-content";
import { upgradeContent } from "@/modules/content/upgrade-content";

export { activeCategories, quizCategories, toggleCategory, VERSE_CATEGORY } from "@/modules/content/categories";
export type { Bank, Content, Line, Poll, Question, Settings, Word } from "@/modules/content/content.types";
export { DEFAULT_SETTINGS, parseSettings } from "@/modules/content/parse-content";

export const bundledContent = (): Content => parseContent(bundled);

export const readContent = (raw: unknown): Content => upgradeContent(parseContent(raw), bundledContent().bank);
