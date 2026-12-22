import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  CustomCategory,
  CustomUnit,
  MealPlan,
  PantryItem,
  Recipe,
  ShoppingItem,
  WeekGrid,
} from '../types';

export const DEFAULT_UNITS = ['g', 'Kg', 'l', 'ud'];

export const DEFAULT_RECIPE_CATEGORIES = [
  'Desayuno',
  'Comida',
  'Merienda',
  'Cena',
  'Aperitivos y entrantes',
  'Arroces',
  'Bebidas',
  'Caldos y sopas',
  'Carnes',
  'Conservas',
  'Cremas',
  'Cumpleaños',
  'Económicas',
  'Ensaladas',
  'Especiales / Festivas',
  'Freidora de aire',
  'Guarniciones',
  'Guisos y estofados',
  'Huevos',
  'Legumbres',
  'Mariscos',
  'Navidad y fiestas',
  'Panes y masas',
  'Pastas',
  'Pescados',
  'Postres',
  'Robot de cocina',
  'Salsas',
  'Saludable',
  'Verduras y hortalizas',
];

export const DEFAULT_SHOPPING_CATEGORIES = [
  'Frutas y verduras',
  'Lácteos',
  'Carnes y pescados',
  'Panadería',
  'Congelados',
  'Conservas y enlatados',
  'Pastas y cereales',
  'Bebidas',
  'Limpieza y hogar',
  'Condimentos',
  'Otros',
];

export function createEmptyWeekGrid(): WeekGrid {
  const emptyDay = () => ({
    breakfast: null,
    lunch: null,
    snack: null,
    dinner: null,
  });
  return {
    0: emptyDay(),
    1: emptyDay(),
    2: emptyDay(),
    3: emptyDay(),
    4: emptyDay(),
    5: emptyDay(),
    6: emptyDay(),
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  language: 'es',
  firstDayOfWeek: 1, // Lunes
  calendar: 'gregory',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h',
  theme: 'light',
};

class KookiDatabase extends Dexie {
  recipes!: Table<Recipe, number>;
  mealPlans!: Table<MealPlan, number>;
  shoppingItems!: Table<ShoppingItem, number>;
  pantryItems!: Table<PantryItem, number>;
  customCategories!: Table<CustomCategory, number>;
  customUnits!: Table<CustomUnit, number>;
  settings!: Table<AppSettings, number>;

  constructor() {
    super('KookiDB');
    this.version(1).stores({
      recipes: '++id, title, createdAt, *categories',
      mealPlans: '++id, name, isActive, createdAt',
      shoppingItems: '++id, name, category, checked, createdAt',
      pantryItems: '++id, name, category, updatedAt',
      customCategories: '++id, type, name',
      customUnits: '++id, name',
      settings: 'id',
    });
  }
}

export const db = new KookiDatabase();

let initPromise: Promise<void> | null = null;

export function initializeDatabase(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const existingSettings = await db.settings.get(1);
      if (!existingSettings) {
        await db.settings.put(DEFAULT_SETTINGS);
      }

      const unitsCount = await db.customUnits.count();
      if (unitsCount === 0) {
        await db.customUnits.bulkAdd(DEFAULT_UNITS.map((name) => ({ name })));
      }

      const allCategories = await db.customCategories.toArray();
      if (allCategories.length === 0) {
        await db.customCategories.bulkAdd([
          ...DEFAULT_RECIPE_CATEGORIES.map((name) => ({ type: 'recipe' as const, name })),
          ...DEFAULT_SHOPPING_CATEGORIES.map((name) => ({ type: 'shopping' as const, name })),
        ]);
      } else {
        // Limpiar posibles duplicados de arranques previos
        const seen = new Set<string>();
        const duplicateIds: number[] = [];
        for (const cat of allCategories) {
          const key = `${cat.type}:${cat.name}`;
          if (seen.has(key) && cat.id !== undefined) {
            duplicateIds.push(cat.id);
          } else {
            seen.add(key);
          }
        }
        if (duplicateIds.length > 0) {
          await db.customCategories.bulkDelete(duplicateIds);
        }
      }

      const plansCount = await db.mealPlans.count();
      if (plansCount === 0) {
        await db.mealPlans.add({
          name: 'Semana 1',
          isActive: true,
          days: createEmptyWeekGrid(),
          createdAt: Date.now(),
        });
      }
    })();
  }
  return initPromise;
}