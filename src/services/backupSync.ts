import { db } from '../db/database';
import type {
  AppSettings,
  CustomCategory,
  CustomUnit,
  MealPlan,
  PantryItem,
  Recipe,
  ShoppingItem,
} from '../types';

export interface KookiBackupPayload {
  version: number;
  exportedAt: string;
  recipes: Recipe[];
  mealPlans: MealPlan[];
  shoppingItems: ShoppingItem[];
  pantryItems: PantryItem[];
  customCategories: CustomCategory[];
  customUnits: CustomUnit[];
  settings?: Omit<AppSettings, 'githubToken' | 'githubGistId' | 'geminiApiKey'>;
}

const GIST_FILENAME = 'kooki-backup.json';

export async function buildBackupPayload(): Promise<KookiBackupPayload> {
  const [
    recipes,
    mealPlans,
    shoppingItems,
    pantryItems,
    customCategories,
    customUnits,
    settings,
  ] = await Promise.all([
    db.recipes.toArray(),
    db.mealPlans.toArray(),
    db.shoppingItems.toArray(),
    db.pantryItems.toArray(),
    db.customCategories.toArray(),
    db.customUnits.toArray(),
    db.settings.get(1),
  ]);

  let safeSettings:
    | Omit<AppSettings, 'githubToken' | 'githubGistId' | 'geminiApiKey'>
    | undefined;
  if (settings) {
    const { githubToken: _t, githubGistId: _g, geminiApiKey: _ai, ...rest } = settings;
    safeSettings = rest;
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    recipes,
    mealPlans,
    shoppingItems,
    pantryItems,
    customCategories,
    customUnits,
    settings: safeSettings,
  };
}

export function validateBackupPayload(data: unknown): data is KookiBackupPayload {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    Array.isArray(obj.recipes) &&
    Array.isArray(obj.mealPlans) &&
    Array.isArray(obj.shoppingItems) &&
    Array.isArray(obj.pantryItems) &&
    Array.isArray(obj.customCategories) &&
    Array.isArray(obj.customUnits)
  );
}

export async function restoreBackupPayload(payload: KookiBackupPayload): Promise<void> {
  const currentSettings = await db.settings.get(1);

  await db.transaction(
    'rw',
    [
      db.recipes,
      db.mealPlans,
      db.shoppingItems,
      db.pantryItems,
      db.customCategories,
      db.customUnits,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.recipes.clear(),
        db.mealPlans.clear(),
        db.shoppingItems.clear(),
        db.pantryItems.clear(),
        db.customCategories.clear(),
        db.customUnits.clear(),
      ]);

      if (payload.recipes.length > 0) await db.recipes.bulkAdd(payload.recipes);
      if (payload.mealPlans.length > 0) await db.mealPlans.bulkAdd(payload.mealPlans);
      if (payload.shoppingItems.length > 0) await db.shoppingItems.bulkAdd(payload.shoppingItems);
      if (payload.pantryItems.length > 0) await db.pantryItems.bulkAdd(payload.pantryItems);
      if (payload.customCategories.length > 0) {
        await db.customCategories.bulkAdd(payload.customCategories);
      }
      if (payload.customUnits.length > 0) await db.customUnits.bulkAdd(payload.customUnits);

      if (payload.settings) {
        await db.settings.put({
          ...payload.settings,
          id: 1,
          githubToken: currentSettings?.githubToken,
          githubGistId: currentSettings?.githubGistId,
          geminiApiKey: currentSettings?.geminiApiKey,
        });
      }
    }
  );
}

export async function downloadBackupFile(): Promise<void> {
  const payload = await buildBackupPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kooki-backup-${dateStr}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function uploadBackupToGithub(
  token: string,
  existingGistId?: string
): Promise<string> {
  const payload = await buildBackupPayload();
  const content = JSON.stringify(payload, null, 2);

  const isUpdate = Boolean(existingGistId && existingGistId.trim());
  const url = isUpdate
    ? `https://api.github.com/gists/${existingGistId!.trim()}`
    : 'https://api.github.com/gists';

  const response = await fetch(url, {
    method: isUpdate ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      description: 'Kooki - Copia de seguridad sincronizada',
      public: false,
      files: {
        [GIST_FILENAME]: { content },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Error de GitHub (${response.status}). Revisa tu Token y el ID del Gist.`);
  }

  const data = (await response.json()) as { id: string };
  return data.id;
}

export async function downloadBackupFromGithub(
  token: string,
  gistId: string
): Promise<void> {
  const response = await fetch(`https://api.github.com/gists/${gistId.trim()}`, {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
  });

  if (!response.ok) {
    throw new Error(`Error de GitHub (${response.status}). No se pudo descargar el Gist.`);
  }

  const data = (await response.json()) as {
    files?: Record<string, { content?: string }>;
  };

  const fileContent = data.files?.[GIST_FILENAME]?.content;
  if (!fileContent) {
    throw new Error(`No se encontró el archivo ${GIST_FILENAME} en ese Gist.`);
  }

  const parsed: unknown = JSON.parse(fileContent);
  if (!validateBackupPayload(parsed)) {
    throw new Error('El archivo descargado no tiene un formato válido de Kooki.');
  }

  await restoreBackupPayload(parsed);
}