import OpenAI from "openai";

// OpenRouter setup for embeddings and LLM calls
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";

export const openrouter = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: OPENROUTER_API_KEY,
  defaultHeaders: {
    "HTTP-Referer": "https://justice.gouv.km", // As per python code
    "X-Title": "RAG Droit Comorien",
  }
});

export const EMBED_MODEL = "openai/text-embedding-3-small";
export const MODEL_RAPIDE = "deepseek/deepseek-chat";
export const MODEL_EXPERT = "deepseek/deepseek-r1";

export async function getEmbeddings(text: string): Promise<number[]> {
  const response = await openrouter.embeddings.create({
    model: EMBED_MODEL,
    input: [text],
  });
  return response.data[0].embedding;
}

export function chooseModel(question: string): { model: string; info: string } {
  const q = question.toLowerCase();
  const complexSignals = [
    "pourquoi", "comment interpréter", "contradiction", "conflit",
    "évolution", "comparaison", "quelle différence", "analyse",
    "est-ce que", "peut-on", "a-t-on le droit", "est-il légal",
    "peine", "sanction", "responsabilité", "recours", "procédure",
  ];
  if (complexSignals.some(s => q.includes(s))) {
    return { model: MODEL_EXPERT, info: "DeepSeek R1 (question complexe)" };
  }
  return { model: MODEL_RAPIDE, info: "DeepSeek V3 (recherche directe)" };
}
