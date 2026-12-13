/**
 * PUBLIC STUB. The production card collector (crawls issuer sites, downloads MITC documents and
 * builds the verified card database) is proprietary and not included in this repository.
 */
import { getVerifiedCardCatalogue } from '../engine/rulesCatalogue.ts';

export interface CardsDatabaseFile {
  updatedAt: string;
  source: string;
  cards: ReturnType<typeof getVerifiedCardCatalogue>;
}

export async function loadCardsDatabase(): Promise<CardsDatabaseFile> {
  return { updatedAt: 'demo', source: 'public demo catalogue (fictional cards)', cards: getVerifiedCardCatalogue() };
}

export async function runCollectorCrawl(_urls?: string[]): Promise<never> {
  throw new Error('The card collector is part of the private SimplGainX engine and is not included in the public repository.');
}
