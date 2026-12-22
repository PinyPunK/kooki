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
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMsg, setAiMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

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
    setAiMsg(null);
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
    setAiMsg(null);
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
    setAiMsg(null);
    const apiKey = settings?.geminiApiKey?.trim() ?? '';
    if (!apiKey) {
      setAiMsg({ type: 'error', text: t.recipes.fields.aiMissingKey });
      return;
    }
    if (ingredients.length === 0) {
      setAiMsg({ type: 'error', text: t.recipes.fields.aiNoIngredients });
      return;
    }

    setAiLoading(true);
    try {
      const result = await calculateRecipeNutrition(ingredients, servings, apiKey);
      setNutrition(result);
      setAiMsg({ type: 'ok', text: t.recipes.fields.aiSuccess });
    } catch {
      setAiMsg({ type: 'error', text: t.recipes.fields.aiError });
    } finally {
      setAiLoading(false);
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
                className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t.recipes.fields.prepTime}</label>
              <input
                type="text"
                placeholder="Ej: 30 min"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">{t.recipes.fields.image}</label>
            {imageDataUrl ? (
              <div className="relative inline-block">
                <img
                  src={imageDataUrl}
                  alt="Vista previa"
                  className="h-40 w-60 object-cover rounded-xl border border-gray-200 dark:border-gray-700"
                />
                <button
                  type="button"
                  onClick={() => setImageDataUrl(undefined)}
                  className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full shadow cursor-pointer"
                  title={t.recipes.fields.removeImage}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:border-red-500 hover:text-red-600 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                {t.recipes.fields.uploadImage}
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
          <h3 className="font-semibold text-lg">{t.recipes.fields.ingredients}</h3>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              placeholder={t.recipes.fields.ingredientName}
              value={ingName}
              onChange={(e) => setIngName(e.target.value)}
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <input
              type="number"
              step="any"
              min={0}
              placeholder={t.recipes.fields.quantity}
              value={ingQty}
              onChange={(e) => setIngQty(e.target.value)}
              className="w-24 px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <select
              value={ingUnit}
              onChange={(e) => setIngUnit(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              {units.map((u) => (
                <option key={u.id ?? u.name} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewUnitInput((v) => !v)}
              className="px-2.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-bold cursor-pointer"
              title={t.recipes.fields.newUnitPlaceholder}
            >
              +
            </button>
            <button
              type="button"
              onClick={handleAddIngredient}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.actions.add}
            </button>
          </div>

          {showNewUnitInput && (
            <div className="flex gap-2 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
              <input
                type="text"
                placeholder={t.recipes.fields.newUnitPlaceholder}
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
              />
              <button
                type="button"
                onClick={handleAddCustomUnit}
                className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium cursor-pointer"
              >
                {t.actions.save}
              </button>
            </div>
          )}

          {ingredients.length > 0 && (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {ingredients.map((ing) => (
                <li key={ing.id} className="py-2 flex items-center justify-between text-sm">
                  <span>
                    <strong>
                      {ing.quantity} {ing.unit}
                    </strong>{' '}
                    · {ing.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIngredients((prev) => prev.filter((item) => item.id !== ing.id))}
                    className="text-gray-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-3">
          <h3 className="font-semibold text-lg">{t.recipes.fields.steps}</h3>
          {steps.map((step, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="mt-2 w-7 h-7 shrink-0 rounded-full bg-red-50 dark:bg-red-950/50 text-red-600 text-xs font-bold flex items-center justify-center">
                {index + 1}
              </span>
              <textarea
                rows={2}
                placeholder={`${t.recipes.fields.stepLabel} ${index + 1}...`}
                value={step}
                onChange={(e) => {
                  const copy = [...steps];
                  copy[index] = e.target.value;
                  setSteps(copy);
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
              />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => moveStep(index, -1)}
                  disabled={index === 0}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveStep(index, 1)}
                  disabled={index === steps.length - 1}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== index))}
                    className="p-1 rounded text-gray-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setSteps((prev) => [...prev, ''])}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.recipes.fields.addStep} {steps.length + 1}
          </button>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
          <h3 className="font-semibold text-lg">{t.recipes.fields.categories}</h3>
          <div className="flex flex-wrap gap-2">
            {recipeCategories.map((cat) => {
              const active = selectedCategories.includes(cat.name);
              return (
                <button
                  key={cat.id ?? cat.name}
                  type="button"
                  onClick={() => toggleCategory(cat.name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-red-400'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 pt-2">
            <input
              type="text"
              placeholder={t.recipes.fields.newCategoryPlaceholder}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
            <button
              type="button"
              onClick={handleAddCustomCategory}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-gray-800 dark:bg-gray-700 text-white text-sm font-medium hover:bg-gray-900 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {t.actions.add}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-lg">{t.recipes.fields.nutrition}</h3>
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleCalculateAi}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-900 hover:bg-red-100 disabled:opacity-50 text-xs font-semibold cursor-pointer transition-colors"
            >
              {aiLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {aiLoading ? t.recipes.fields.calculatingAi : t.recipes.fields.calculateAi}
            </button>
          </div>

          {aiMsg && (
            <p
              className={`text-xs font-medium px-3 py-2 rounded-xl border ${
                aiMsg.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              {aiMsg.text}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(
              [
                ['calories', t.recipes.fields.calories],
                ['carbs', t.recipes.fields.carbs],
                ['protein', t.recipes.fields.protein],
                ['fat', t.recipes.fields.fat],
                ['fiber', t.recipes.fields.fiber],
                ['sugar', t.recipes.fields.sugar],
              ] as [keyof NutritionInfo, string][]
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</label>
                <input
                  type="number"
                  step="any"
                  min={0}
                  value={nutrition[key] ?? ''}
                  onChange={(e) => updateNutritionField(key, e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setView('list')}
            className="px-5 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm font-medium hover:bg-gray-200 cursor-pointer"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium shadow-sm cursor-pointer"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{t.recipes.title}</h2>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium shadow-sm cursor-pointer no-print"
        >
          <Plus className="w-4 h-4" />
          {t.recipes.newRecipe}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.recipes.searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <select
          value={selectedCategoryFilter}
          onChange={(e) => setSelectedCategoryFilter(e.target.value)}
          className="sm:w-60 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm"
        >
          <option value="">{t.recipes.allCategories}</option>
          {recipeCategories.map((cat) => (
            <option key={cat.id ?? cat.name} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {filteredRecipes.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-10 text-center">
          <ChefHat className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">{t.recipes.emptyState}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe.id}
              onClick={() => recipe.id && openDetail(recipe.id)}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm hover:shadow-md hover:border-red-300 transition-all cursor-pointer flex flex-col"
            >
              {recipe.imageDataUrl ? (
                <img src={recipe.imageDataUrl} alt={recipe.title} className="w-full h-40 object-cover" />
              ) : (
                <div className="w-full h-40 bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-300">
                  <ChefHat className="w-12 h-12" />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-bold text-lg line-clamp-1">{recipe.title}</h3>
                {recipe.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mt-1">
                    {recipe.description}
                  </p>
                )}
                <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-3">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-red-600" />
                    {recipe.servings}
                  </span>
                  {recipe.prepTime && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-red-600" />
                      {recipe.prepTime}
                    </span>
                  )}
                </div>
                {recipe.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                    {recipe.categories.slice(0, 3).map((cat) => (
                      <span
                        key={cat}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}