import { DOMAIN_IDS, DOMAINS } from '@/data/domains';
import type { CismQuestion, DomainId } from '@/types/cism';

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a domain-weighted CISM mock exam matching the Nov 3, 2026 ISACA outline:
 * Domain 1: 18%, Domain 2: 20%, Domain 3: 33%, Domain 4: 29%.
 * Falls back cleanly to remaining domains if any single domain has fewer questions than requested.
 */
export function buildWeightedMockPool(
  allQuestions: CismQuestion[],
  requestedLength: number
): CismQuestion[] {
  const targetLen = Math.min(requestedLength, allQuestions.length);
  if (targetLen <= 0) return [];

  const buckets: Record<DomainId, CismQuestion[]> = {
    1: shuffleArray(allQuestions.filter((q) => q.domain === 1)),
    2: shuffleArray(allQuestions.filter((q) => q.domain === 2)),
    3: shuffleArray(allQuestions.filter((q) => q.domain === 3)),
    4: shuffleArray(allQuestions.filter((q) => q.domain === 4)),
  };

  // Compute exact integer quotas using largest-remainder apportionment
  const exactQuotas = DOMAIN_IDS.map((d) => {
    const exact = targetLen * DOMAINS[d].weightRatio;
    return { domain: d, floor: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });

  const quotas: Record<DomainId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let assigned = 0;
  for (const item of exactQuotas) {
    quotas[item.domain] = item.floor;
    assigned += item.floor;
  }

  exactQuotas
    .sort((a, b) => b.remainder - a.remainder)
    .forEach((item) => {
      if (assigned < targetLen) {
        quotas[item.domain]++;
        assigned++;
      }
    });

  const selected: CismQuestion[] = [];
  const usedIds = new Set<string>();

  for (const d of DOMAIN_IDS) {
    const take = Math.min(quotas[d], buckets[d].length);
    for (let i = 0; i < take; i++) {
      selected.push(buckets[d][i]);
      usedIds.add(buckets[d][i].id);
    }
  }

  // Top up from any remaining questions if a domain bucket ran short
  if (selected.length < targetLen) {
    const leftovers = shuffleArray(allQuestions.filter((q) => !usedIds.has(q.id)));
    for (const q of leftovers) {
      if (selected.length >= targetLen) break;
      selected.push(q);
    }
  }

  return shuffleArray(selected);
}

export function getWhyWrongForIndex(question: CismQuestion, optionIndex: number): string {
  if (optionIndex === question.answer) return question.whyRight;
  const wrongIdx = optionIndex > question.answer ? optionIndex - 1 : optionIndex;
  return question.whyWrong?.[wrongIdx] || 'Less aligned with CISM governance and risk-management priorities.';
}
