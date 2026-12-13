import { GoogleGenAI } from '@google/genai';

/**
 * Two ways to reach Gemini, chosen in .env:
 *   USE_VERTEX=1  -> Vertex AI on your Google Cloud project (billed to the Cloud billing account / hackathon credits).
 *                    Needs GOOGLE_CLOUD_PROJECT, GOOGLE_CLOUD_LOCATION and `gcloud auth application-default login` locally
 *                    (on Cloud Run the service account is used automatically). No API key.
 *   otherwise     -> Gemini Developer API with GEMINI_API_KEY (AI Studio).
 */
export const USE_VERTEX = ['1', 'true', 'yes'].includes(String(process.env.USE_VERTEX ?? '').toLowerCase());

/** locationOverride lets one feature (e.g. voice) use a different Vertex region from the rest of the app. */
export function createGeminiClient(locationOverride?: string): GoogleGenAI {
  if (USE_VERTEX) {
    const project = process.env.GOOGLE_CLOUD_PROJECT;
    if (!project) {
      throw new Error('USE_VERTEX=1 but GOOGLE_CLOUD_PROJECT is not set in .env.');
    }
    return new GoogleGenAI({
      vertexai: true,
      project,
      location: locationOverride || process.env.GOOGLE_CLOUD_LOCATION || 'asia-south1',
      httpOptions: { timeout: 45000 },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 45000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}
