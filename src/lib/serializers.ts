import type { GlossaryTerm } from "@prisma/client";
import type { GlossaryItem } from "./types";

export function serializeGlossary(term: GlossaryTerm): GlossaryItem {
  return {
    id: term.id,
    termEn: term.termEn,
    aliases: term.aliases,
    termZh: term.termZh,
    category: term.category,
    shortDefZh: term.shortDefZh,
    detailZh: term.detailZh,
    exampleZh: term.exampleZh,
    keepEnglish: term.keepEnglish,
  };
}
