import type { Ingredient, NutritionInfo } from '../types';

export interface NutritionAiRequest {
  title: string;
  servings: number;
  ingredients: Ingredient[];
}

export interface NutritionAiService {
  isConfigured: () => boolean;
  estimateNutrition: (request: NutritionAiRequest) => Promise<NutritionInfo>;
}

/**
 * Servicio preparado para la Fase 9 (integración del bot de IA nutricional).
 * Por ahora devuelve un aviso controlado sin romper la aplicación.
 */
export const nutritionAiService: NutritionAiService = {
  isConfigured: () => false,
  estimateNutrition: async () => {
    throw new Error(
      'El bot de IA nutricional aún no está conectado. Se activará en la Fase 9.'
    );
  },
};