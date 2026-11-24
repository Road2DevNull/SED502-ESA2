import { GoogleGenAI } from '@google/genai';

export type GeminiConfig =
{
  client: GoogleGenAI;
  model: string;
};

/*
*****************************************************************************
*                           createGeminiClient                              *
* ------------------------------------------------------------------------- *
* Builds the Gemini client from GEMINI_API_KEY and GEMINI_MODEL.            *
* Returns: The client and model name, or throws a German message when a     *
* variable is missing so the server can stop before accepting requests.     *
*****************************************************************************
*/
export function createGeminiClient(): GeminiConfig
{
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();

  if (!apiKey)
  {
    throw new Error('GEMINI_API_KEY fehlt. Trage den Schlüssel in .env ein (siehe .env.example).');
  }

  if (!model)
  {
    throw new Error('GEMINI_MODEL fehlt. Trage das Modell in .env ein (siehe .env.example).');
  }

  return { client: new GoogleGenAI({ apiKey }), model };
}
