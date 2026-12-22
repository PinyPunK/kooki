import type { Ingredient, NutritionInfo } from '../types';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GeminiModelItem {
  name?: string;
  supportedGenerationMethods?: string[];
}

const EXCLUDED_KEYWORDS = [
  'tts',
  'audio',
  'image',
  'imagen',
  'video',
  'veo',
  'live',
  'native',
  'embedding',
  'robotics',
  'computer',
  'aqa',
];

/**
 * Consulta los modelos activos en la cuenta de Google AI Studio y elige
 * automáticamente un modelo Flash de texto válido (descartando voz/imagen).
 */
async function pickAvailableModel(apiKey: string): Promise<string> {
  const res = await fetch(
    `${GEMINI_BASE_URL}/models?key=${encodeURIComponent(apiKey)}`
  );

  if (!res.ok) {
    return 'models/gemini-flash-latest';
  }

  const data = (await res.json()) as { models?: GeminiModelItem[] };
  const textModels = (data.models ?? []).filter((m) => {
    if (
      !m.name ||
      !Array.isArray(m.supportedGenerationMethods) ||
      !m.supportedGenerationMethods.includes('generateContent')
    ) {
      return false;
    }
    const lower = m.name.toLowerCase();
    return (
      lower.includes('gemini') &&
      !EXCLUDED_KEYWORDS.some((kw) => lower.includes(kw))
    );
  });

  const exactLatest = textModels.find(
    (m) => m.name?.toLowerCase() === 'models/gemini-flash-latest'
  );
  if (exactLatest?.name) {
    return exactLatest.name;
  }

  const flashModels = textModels.filter((m) =>
    m.name!.toLowerCase().includes('flash')
  );

  const chosen = flashModels[0] ?? textModels[0];
  return chosen?.name ?? 'models/gemini-flash-latest';
}

/**
 * Envía los ingredientes y las raciones a Google Gemini para estimar
 * los valores nutricionales por ración en formato JSON limpio.
 */
export async function calculateRecipeNutrition(
  ingredients: Ingredient[],
  servings: number,
  apiKey: string
): Promise<NutritionInfo> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('MISSING_API_KEY');
  }

  if (ingredients.length === 0) {
    throw new Error('NO_INGREDIENTS');
  }

  const ingredientsList = ingredients
    .map((i) => `- ${i.quantity} ${i.unit} de ${i.name}`)
    .join('\n');

  const prompt = `Actúa como nutricionista. Calcula los valores nutricionales aproximados POR RACIÓN para una receta de ${Math.max(1, servings)} raciones con estos ingredientes:
${ingredientsList}

Devuelve ÚNICAMENTE un objeto JSON válido con estas claves numéricas redondeadas a 1 decimal (sin texto adicional):
{
  "calories": número en kcal,
  "carbs": número en gramos,
  "protein": número en gramos,
  "fat": número en gramos,
  "fiber": número en gramos,
  "sugar": número en gramos
}`;

  const modelName = await pickAvailableModel(cleanKey);

  const response = await fetch(
    `${GEMINI_BASE_URL}/${modelName}:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Error al conectar con la IA (${response.status}). Revisa tu API Key.`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('La IA no devolvió ningún resultado.');
  }

  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  const toNum = (val: unknown): number | undefined => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : undefined;
  };

  return {
    calories: toNum(parsed.calories),
    carbs: toNum(parsed.carbs),
    protein: toNum(parsed.protein),
    fat: toNum(parsed.fat),
    fiber: toNum(parsed.fiber),
    sugar: toNum(parsed.sugar),
  };
}