import { BASE_QUESTIONS } from '@/data/baseQuestions';
import type { CismQuestion } from '@/types/cism';
import domain1A from './domain1_a.json';
import domain1B from './domain1_b.json';
import domain2A from './domain2_a.json';
import domain2B from './domain2_b.json';
import domain3A from './domain3_a.json';
import domain3B from './domain3_b.json';
import domain3C from './domain3_c.json';
import domain4A from './domain4_a.json';
import domain4B from './domain4_b.json';

/**
 * Complete 500-question original ISACA CISM (Nov 3, 2026 Outline) question bank:
 * - Domain 1 — Information Security Governance (18%): 90 questions
 * - Domain 2 — Information Risk Management (20%): 100 questions
 * - Domain 3 — Information Security Program (33%): 165 questions
 * - Domain 4 — Incident Management (29%): 145 questions
 */
export const SEED_QUESTIONS: CismQuestion[] = [
  ...BASE_QUESTIONS,
  ...(domain1A as CismQuestion[]),
  ...(domain1B as CismQuestion[]),
  ...(domain2A as CismQuestion[]),
  ...(domain2B as CismQuestion[]),
  ...(domain3A as CismQuestion[]),
  ...(domain3B as CismQuestion[]),
  ...(domain3C as CismQuestion[]),
  ...(domain4A as CismQuestion[]),
  ...(domain4B as CismQuestion[]),
];
