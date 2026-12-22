export type Language = 'es' | 'ca' | 'en';
export type CalendarType = 'gregory' | 'islamic' | 'persian';
export type DateFormat = 'DD/MM/YYYY' | 'YYYY/MM/DD';
export type TimeFormat = '24h' | '12h';
export type ThemeMode = 'light' | 'dark';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Domingo, 1 = Lunes ... 6 = Sábado
export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface NutritionInfo {
  calories?: number; // kcal
  carbs?: number;    // g
  protein?: number;  // g
  fat?: number;      // g
  fiber?: number;    // g
  sugar?: number;    // g
}

export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
}

export interface Recipe {
  id?: number;
  title: string;
  description: string;
  servings: number;
  prepTime: string;
  ingredients: Ingredient[];
  steps: string[];
  categories: string[];
  nutrition: NutritionInfo;
  imageDataUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MealEntry {
  recipeId?: number;
  customText?: string;
}

export type DayMeals = Record<MealType, MealEntry | null>;
export type WeekGrid = Record<DayOfWeek, DayMeals>;

export interface MealPlan {
  id?: number;
  name: string;
  isActive: boolean;
  days: WeekGrid;
  createdAt: number;
}

export interface ShoppingItem {
  id?: number;
  name: string;
  quantity?: string;
  category: string;
  checked: boolean;
  createdAt: number;
}

export interface PantryItem {
  id?: number;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  minQuantity?: number;
  updatedAt: number;
}

export interface CustomCategory {
  id?: number;
  type: 'recipe' | 'shopping';
  name: string;
}

export interface CustomUnit {
  id?: number;
  name: string;
}

export interface AppSettings {
  id: number; // Siempre 1 (registro único)
  language: Language;
  firstDayOfWeek: DayOfWeek;
  calendar: CalendarType;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;
  theme: ThemeMode;
  githubToken?: string;
  githubGistId?: string;
}