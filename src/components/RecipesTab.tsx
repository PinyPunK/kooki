import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Search,
  Clock,
  Users,
  Trash2,
  Pencil,
  ArrowLeft,
  ImagePlus,
  X,
  ArrowUp,
  ArrowDown,
  ChefHat,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type { Ingredient, NutritionInfo, Recipe } from '../types';
import { resizeImageFile } from '../utils/imageUtils';
import { calculateRecipeNutrition } from '../services/nutritionAi';

interface RecipesTabProps {
  t: Translations;
}

type ViewMode = 'list' | 'form' | 'detail';

export function RecipesTab({ t }: RecipesTabProps) {
  const recipes = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().toArray()) ?? [];
  const recipeCategories =
    useLiveQuery(() => db.customCategories.where('type').equals('recipe').sortBy('name')) ?? [];
  const units = useLiveQuery(() => db.customUnits.toArray()) ?? [];
  const settings = useLiveQuery(() => db.settings.get(1));

  const [view, setView] = useState<ViewMode>('list');
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [servings, setServings] = useState(2);
  const [prepTime, setPrepTime] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [ingName, setIngName] = useState('');
  const [ingQty, setIngQty] = useState('1');
  const [ingUnit, setIngUnit] = useState('g');
  const [showNewUnitInput, setShowNewUnitInput] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [steps, setSteps] = useState<string[]>(['']);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [nutrition, setNutrition] = useState<NutritionInfo>({});
  const [calculatingAi, setCalculatingAi] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setServings(2);
    setPrepTime('');
    setImageDataUrl(undefined);
    setIngredients([]);
    setIngName('');
    setIngQty('1');
    setIngUnit(units[0]?.name ?? 'g');
    setShowNewUnitInput(false);
    setNewUnitName('');
    setSteps(['']);
    setSelectedCategories([]);
    setNewCategoryName('');
    setNutrition({});
    setAiStatus(null);
  };

  const openNewForm = () => {
    resetForm();
    setView('form');
  };

  const openEditForm = (recipe: Recipe) => {
    setEditingId(recipe.id ?? null);
    setTitle(recipe.title);
    setDescription(recipe.description);
    setServings(recipe.servings);
    setPrepTime(recipe.prepTime);
    setImageDataUrl(recipe.imageDataUrl);
    setIngredients(recipe.ingredients);
    setSteps(recipe.steps.length > 0 ? recipe.steps : ['']);
    setSelectedCategories(recipe.categories);
    setNutrition(recipe.nutrition ?? {});
    setIngUnit(units[0]?.name ?? 'g');
    setAiStatus(null);
    setView('form');
  };

  const openDetail = (id: number) => {
    setSelectedRecipeId(id);
    setView('detail');
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageFile(file);
      setImageDataUrl(resized);
    } catch {
      window.alert('No se pudo cargar la imagen. Prueba con otro archivo JPG o PNG.');
    }
  };

  const handleAddIngredient = () => {
    const trimmed = ingName.trim();
    if (!trimmed) return;
    setIngredients((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmed,
        quantity: Number(ingQty) || 0,
        unit: ingUnit,
      },
    ]);
    setIngName('');
    setIngQty('1');
  };

  const handleAddCustomUnit = async () => {
    const trimmed = newUnitName.trim();
    if (!trimmed) return;
    const exists = units.some((u) => u.name.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      await db.customUnits.add({ name: trimmed });
    }
    setIngUnit(trimmed);
    setNewUnitName('');
    setShowNewUnitInput(false);
  };

  const handleAddCustomCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const exists = recipeCategories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      await db.customCategories.add({ type: 'recipe', name: trimmed });
    }
    if (!selectedCategories.includes(trimmed)) {
      setSelectedCategories((prev) => [...prev, trimmed]);
    }
    setNewCategoryName('');
  };

  const toggleCategory = (catName: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catName) ? prev.filter((c) => c !== catName) : [...prev, catName]
    );
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setSteps(copy);
  };

  const updateNutritionField = (field: keyof NutritionInfo, raw: string) => {
    setNutrition((prev) => ({
      ...prev,
      [field]: raw === '' ? undefined : Number(raw),
    }));
  };

  const handleCalculateAi = async () => {
    setAiStatus(null);
    setCalculatingAi(true);
    try {
      const result = await calculateRecipeNutrition(
        ingredients,
        servings,
        settings?.geminiApiKey ?? ''
      );
      setNutrition(result);
      setAiStatus({ type: 'ok', text: t.recipes.fields.aiSuccess });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'MISSING_API_KEY') {
        setAiStatus({ type: 'error', text: t.recipes.fields.aiMissingKey });
      } else if (msg === 'NO_INGREDIENTS') {
        setAiStatus({ type: 'error', text: t.recipes.fields.aiNoIngredients });
      } else {
        setAiStatus({ type: 'error', text: msg || 'Error al calcular con IA.' });
      }
    } finally {
      setCalculatingAi(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);
    const now = Date.now();

    const payload: Omit<Recipe, 'id'> = {
      title: title.trim(),
      description: description.trim(),
      servings: Math.max(1, Number(servings) || 1),
      prepTime: prepTime.trim(),
      ingredients,
      steps: cleanSteps,
      categories: selectedCategories,
      nutrition,
      imageDataUrl,
      createdAt: now,
      updatedAt: now,
    };

    if (editingId !== null) {
      const existing = await db.recipes.get(editingId);
      await db.recipes.update(editingId, {
        ...payload,
        createdAt: existing?.createdAt ?? now,
      });
      setSelectedRecipeId(editingId);
      setView('detail');
    } else {
      const newId = await db.recipes.add(payload);
      setSelectedRecipeId(newId);
      setView('detail');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t.recipes.confirmDelete)) return;
    await db.recipes.delete(id);
    setSelectedRecipeId(null);
    setView('list');
  };

  const filteredRecipes = recipes.filter((r) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      r.title.toLowerCase().includes(query) ||
      r.ingredients.some((i) => i.name.toLowerCase().includes(query));
    const matchesCategory =
      !selectedCategoryFilter || r.categories.includes(selectedCategoryFilter);
    return matchesSearch && matchesCategory;
  });

  if (view === 'detail' && selectedRecipeId !== null) {
    const recipe = recipes.find((r) => r.id === selectedRecipeId);
    if (!recipe) {
      return (
        <button
          type="button"
          onClick={() => setView('list')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t.actions.back}
        </button>
      );
    }

    const hasNutrition = Object.values(recipe.nutrition ?? {}).some(
      (v) => v !== undefined && v !== null
    );

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setView('list')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-red-600 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.actions.back}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditForm(recipe)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              {t.actions.edit}
            </button>
            <button
              type="button"
              onClick={() => recipe.id && handleDelete(recipe.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {t.actions.delete}
            </button>
          </div>
        </div>

        <article className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          {recipe.imageDataUrl && (
            <img
              src={recipe.imageDataUrl}
              alt={recipe.title}
              className="w-full h-64 object-cover"
            />
          )}
          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-2xl font-bold">{recipe.title}</h2>
              {recipe.description && (
                <p className="text-gray-600 dark:text-gray-300 mt-2">{recipe.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-gray-600 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-red-600" />
                  {recipe.servings} {t.recipes.fields.servings.toLowerCase()}
                </span>
                {recipe.prepTime && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-red-600" />
                    {recipe.prepTime}
                  </span>
                )}
              </div>
              {recipe.categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {recipe.categories.map((cat) => (
                    <span
                      key={cat}
                      className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-gray-100 dark:border-gray-800">
              <div>
                <h3 className="font-semibold text-lg mb-3">{t.recipes.fields.ingredients}</h3>
                <ul className="space-y-2">
                  {recipe.ingredients.map((ing) => (
                    <li
                      key={ing.id}
                      className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-800 text-sm"
                    >
                      <span>{ing.name}</span>
                      <span className="font-medium text-red-600">
                        {ing.quantity} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-3">{t.recipes.fields.steps}</h3>
                <ol className="space-y-3">
                  {recipe.steps.map((step, idx) => (
                    <li key={idx} className="flex gap-3 text-sm">
                      <span className="w-6 h-6 shrink-0 rounded-full bg-red-600 text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{step}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {hasNutrition && (
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <h3 className="font-semibold text-lg mb-3">{t.recipes.fields.nutrition}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                  {[
                    { label: t.recipes.fields.calories, value: recipe.nutrition.calories },
                    { label: t.recipes.fields.carbs, value: recipe.nutrition.carbs },
                    { label: t.recipes.fields.protein, value: recipe.nutrition.protein },
                    { label: t.recipes.fields.fat, value: recipe.nutrition.fat },
                    { label: t.recipes.fields.fiber, value: recipe.nutrition.fiber },
                    { label: t.recipes.fields.sugar, value: recipe.nutrition.sugar },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-center"
                    >
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">{item.label}</p>
                      <p className="text-base font-bold text-red-600 mt-0.5">
                        {item.value ?? '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </div>
    );
  }

  if (view === 'form') {
    return (
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">
            {editingId !== null ? t.recipes.editRecipe : t.recipes.newRecipe}
          </h2>
          <button
            type="button"
            onClick={() => setView('list')}
            className="text-sm text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
          >
            {t.actions.cancel}
          </button>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t.recipes.fields.title} *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t.recipes.fields.description}</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t.recipes.fields.servings}</label>
              <input
                type="number"
                min={1}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="w-full px-3.