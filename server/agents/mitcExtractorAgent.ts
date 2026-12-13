/**
 * PUBLIC STUB. The production bank-terms (MITC) extractor — Gemini prompts, schema and validation that turn a
 * bank PDF into draft card rules for human (maker-checker) approval — is proprietary and not included here.
 */
import type { ExtractedMitcRuleDraft } from '../../src/types/simplgainx.ts';

export async function extractRulesFromMitc(_params: {
  rawText?: string;
  fileBase64?: string;
  mimeType?: string;
}): Promise<ExtractedMitcRuleDraft[]> {
  throw new Error('The bank-terms extractor is part of the private SimplGainX engine and is not included in the public repository.');
}
