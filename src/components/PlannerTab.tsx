import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Copy,
  Pencil,
  Trash2,
  ShoppingCart,
  BookOpen,
  Utensils,
  X,
} from 'lucide-react';
import { createEmptyWeekGrid, db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type { AppSettings, DayOfWeek, MealEntry, MealPlan, MealType } from '../types';
import { getOrderedDays } from '../utils/dateUtils';

interface PlannerTabProps {
  t: Translations;
  settings: AppSettings;
}

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function PlannerTab({ t, settings }: PlannerTabProps) {
  const plans = useLiveQuery(() => db.mealPlans.orderBy('createdAt').toArray()) ?? [];
  const recipes = useLiveQuery(() => db.recipes.orderBy('title').toArray()) ?? [];

  const activePlan: MealPlan | undefined =
    plans.find((p) => p.isActive) ?? plans[0];

  const [editingSlot, setEditingSlot] = useState<{
    day: DayOfWeek;
    meal: MealType;
  } | null>(null);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [customText, setCustomText] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const orderedDays = getOrderedDays(settings.firstDayOfWeek);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleSelectPlan = async (planId: number) => {
    await db.transaction('rw', db.mealPlans, async () => {
      await db.mealPlans.toCollection().modify({ isActive: false });
      await db.mealPlans.update(planId, { isActive: true });
    });
  };

  const handleCreatePlan = async () => {
    const name = window.prompt(t.planner.newPlanPrompt, `Semana ${plans.length + 1}`);
    if (!name || !name.trim()) return;

    await db.transaction('rw', db.mealPlans, async () => {
      await db.mealPlans.toCollection().modify({ isActive: false });
      await db.mealPlans.add({
        name: name.trim(),
        isActive: true,
        days: createEmptyWeekGrid(),
        createdAt: Date.now(),
      });
    });
  };

  const handleDuplicatePlan = async () => {
    if (!activePlan) return;
    await db.transaction('rw', db.mealPlans, async () => {
      await db.mealPlans.toCollection().modify({ isActive: false });
      await db.mealPlans.add({
        name: `${activePlan.name} ${t.planner.copySuffix}`,
        isActive: true,
        days: structuredClone(activePlan.days),
        createdAt: Date.now(),
      });
    });
  };

  const handleRenamePlan = async () => {
    if (!activePlan?.id) return;
    const newName = window.prompt(t.planner.renamePlanPrompt, activePlan.name);
    if (!newName || !newName.trim()) return;
    await db.mealPlans.update(activePlan.id, { name: newName.trim() });
  };

  const handleDeletePlan = async () => {
    if (!activePlan?.id || plans.length <= 1) return;
    if (!window.confirm(t.planner.confirmDeletePlan)) return;

    const remaining = plans.filter((p) => p.id !== activePlan.id);
    await db.transaction('rw', db.mealPlans, async () => {
      await db.mealPlans.delete(activePlan.id!);
      if (remaining[0]?.id) {
        await db.mealPlans.update(remaining[0].id, { isActive: true });
      }
    });
  };

  const openSlotModal = (day: DayOfWeek, meal: MealType) => {
    if (!activePlan) return;
    const current = activePlan.days[day]?.[meal] ?? null;
    setSelectedRecipeId(current?.recipeId ? String(current.recipeId) : '');
    setCustomText(current?.customText ?? '');
    setEditingSlot({ day, meal });
  };

  const saveSlot = async (entry: MealEntry | null) => {
    if (!activePlan?.id || !editingSlot) return;
    const updatedDays = structuredClone(activePlan.days);
    updatedDays[editingSlot.day][editingSlot.meal] = entry;
    await db.mealPlans.update(activePlan.id, { days: updatedDays });
    setEditingSlot(null);
  };

  const handleSaveSlotClick = async () => {
    if (selectedRecipeId) {
      await saveSlot({ recipeId: Number(selectedRecipeId) });
    } else if (customText.trim()) {
      await saveSlot({ customText: customText.trim() });
    } else {
      await saveSlot(null);
    }
  };

  const handleSendToShopping = async () => {
    if (!activePlan) return;
    const recipeMap = new Map(recipes.map((r) => [r.id, r]));
    const itemsToAdd: { name: string; quantity: string }[] = [];

    for (const day of orderedDays) {
      for (const meal of MEAL_TYPES) {
        const entry = activePlan.days[day]?.[meal];
        if (entry?.recipeId) {
          const recipe = recipeMap.get(entry.recipeId);
          if (recipe) {
            for (const ing of recipe.ingredients) {
              itemsToAdd.push({
                name: ing.name,
                quantity: `${ing.quantity} ${ing.unit}`.trim(),
              });
            }
          }
        }
      }
    }

    if (itemsToAdd.length === 0) {
      showFeedback(t.planner.noIngredientsMsg);
      return;
    }

    const now = Date.now();
    await db.shoppingItems.bulkAdd(
      itemsToAdd.map((item, idx) => ({
        name: item.name,
        quantity: item.quantity,
        category: 'Otros',
        checked: false,
        createdAt: now + idx,
      }))
    );

    showFeedback(`${itemsToAdd.length} ${t.planner.sentToShoppingMsg}`);
  };

  const getEntryLabel = (entry: MealEntry | null) => {
    if (!entry) return null;
    if (entry.recipeId) {
      const found = recipes.find((r) => r.id === entry.recipeId);
      return { text: found ? found.title : 'Receta eliminada', isRecipe: true };
    }
    if (entry.customText) {
      return { text: entry.customText, isRecipe: false };
    }
    return null;
  };

  if (!activePlan) {
    return null;
  }

  return (
    <div className="space-y-5">
      {/* Cabecera y controles de combinaciones */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t.planner.title}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {activePlan.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <select
            aria-label={t.planner.activePlan}
            value={activePlan.id ?? ''}
            onChange={(e) => handleSelectPlan(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm font-medium"
          >
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreatePlan}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.planner.newPlan}
          </button>

          <button
            type="button"
            onClick={handleDuplicatePlan}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-medium cursor-pointer"
            title={t.planner.duplicatePlan}
          >
            <Copy className="w-4 h-4" />
            <span className="hidden sm:inline">{t.planner.duplicatePlan}</span>
          </button>

          <button
            type="button"
            onClick={handleRenamePlan}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-medium cursor-pointer"
            title={t.planner.renamePlan}
          >
            <Pencil className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDeletePlan}
            disabled={plans.length <= 1}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium cursor-pointer"
            title={t.planner.deletePlan}
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleSendToShopping}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 text-sm font-medium cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            {t.planner.sendToShopping}
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 font-medium no-print">
          {feedbackMsg}
        </div>
      )}

      {/* Cuadrícula semanal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {orderedDays.map((day) => (
          <div
            key={day}
            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col"
          >
            <div className="bg-red-600 text-white px-3 py-2 text-sm font-bold text-center">
              {t.days[day]}
            </div>

            <div className="p-2.5 space-y-2.5 flex-1">
              {MEAL_TYPES.map((meal) => {
                const entry = activePlan.days[day]?.[meal] ?? null;
                const info = getEntryLabel(entry);

                return (
                  <button
                    key={meal}
                    type="button"
                    onClick={() => openSlotModal(day, meal)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      info
                        ? 'bg-red-50/60 dark:bg-red-950/30 border-red-200 dark:border-red-900/60 hover:border-red-400'
                        : 'bg-gray-50 dark:bg-gray-800/60 border-dashed border-gray-200 dark:border-gray-700 hover:border-red-400'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {t.meals[meal]}
                    </p>
                    {info ? (
                      <p className="text-xs font-medium text-gray-900 dark:text-gray-100 mt-1 flex items-start gap-1">
                        {info.isRecipe ? (
                          <BookOpen className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                        ) : (
                          <Utensils className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                        )}
                        <span className="line-clamp-2">{info.text}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 italic">
                        {t.planner.emptySlot}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Ventana modal para asignar receta o plato libre */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">{t.planner.modalTitle}</h3>
                <p className="text-xs text-red-600 font-medium">
                  {t.days[editingSlot.day]} · {t.meals[editingSlot.meal]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlot(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t.planner.chooseRecipe}
                </label>
                {recipes.length > 0 ? (
                  <select
                    value={selectedRecipeId}
                    onChange={(e) => {
                      setSelectedRecipeId(e.target.value);
                      if (e.target.value) setCustomText('');
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                  >
                    <option value="">—</option>
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {t.planner.noRecipesYet}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {t.planner.orCustomDish}
                </label>
                <input
                  type="text"
                  placeholder={t.planner.customDishPlaceholder}
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    if (e.target.value) setSelectedRecipeId('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => saveSlot(null)}
                className="text-sm text-red-600 hover:underline cursor-pointer"
              >
                {t.planner.clearSlot}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-sm font-medium cursor-pointer"
                >
                  {t.actions.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleSaveSlotClick}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
                >
                  {t.actions.save}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}