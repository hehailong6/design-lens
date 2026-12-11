import { PrismaClient } from "@prisma/client";
import { SEED_GLOSSARY } from "./seed-data/glossary";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding DesignLens glossary terms...");
  for (const term of SEED_GLOSSARY) {
    await prisma.glossaryTerm.upsert({
      where: { termEn: term.termEn },
      update: {
        aliases: term.aliases,
        termZh: term.termZh,
        category: term.category,
        shortDefZh: term.shortDefZh,
        detailZh: term.detailZh,
        exampleZh: term.exampleZh,
        keepEnglish: term.keepEnglish,
      },
      create: term,
    });
  }
  console.log(`  ✓ ${SEED_GLOSSARY.length} glossary terms synced`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
