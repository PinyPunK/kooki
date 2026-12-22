import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Trash2,
  CheckSquare,
  Square,
  PackagePlus,
  ShoppingCart,
} from 'lucide-react';
import { db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type { ShoppingItem } from '../types';

interface ShoppingTabProps {
  t: Translations;
}

export function ShoppingTab({ t }: ShoppingTabProps) {
  const items = useLiveQuery(() => db.shoppingItems.orderBy('createdAt').toArray()) ?? [];
  const categories =
    useLiveQuery(() =>
      db.customCategories.where('type').equals('shopping').sortBy('name')
    ) ?? [];

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('Frutas y verduras');
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    await db.shoppingItems.add({
      name: trimmed,
      quantity: quantity.trim() || undefined,
      category: category || 'Otros',
      checked: false,
      createdAt: Date.now(),
    });
    setName('');
    setQuantity('');
  };

  const handleAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const exists = categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      await db.customCategories.add({ type: 'shopping', name: trimmed });
    }
    setCategory(trimmed);
    setNewCatName('');
    setShowNewCat(false);
  };

  const toggleChecked = async (item: ShoppingItem) => {
    if (!item.id) return;
    await db.shoppingItems.update(item.id, { checked: !item.checked });
  };

  const handleDelete = async (id: number) => {
    await db.shoppingItems.delete(id);
  };

  const handleClearChecked = async () => {
    const checkedIds = items.filter((i) => i.checked && i.id).map((i) => i.id!);
    if (checkedIds.length > 0) {
      await db.shoppingItems.bulkDelete(checkedIds);
    }
  };

  const handleMoveCheckedToPantry = async () => {
    const checkedItems = items.filter((i) => i.checked);
    if (checkedItems.length === 0) return;

    const now = Date.now();
    await db.transaction('rw', db.pantryItems, db.shoppingItems, async () => {
      for (const item of checkedItems) {
        const parsedQty = Number.parseFloat(item.quantity ?? '');
        const qtyToAdd = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

        const existing = await db.pantryItems
          .filter((p) => p.name.toLowerCase() === item.name.toLowerCase())
          .first();

        if (existing?.id) {
          await db.pantryItems.update(existing.id, {
            quantity: existing.quantity + qtyToAdd,
            updatedAt: now,
          });
        } else {
          await db.pantryItems.add({
            name: item.name,
            quantity: qtyToAdd,
            unit: 'ud',
            category: item.category,
            minQuantity: 1,
            updatedAt: now,
          });
        }
      }

      const idsToDelete = checkedItems.filter((i) => i.id).map((i) => i.id!);
      await db.shoppingItems.bulkDelete(idsToDelete);
    });

    showFeedback(`${checkedItems.length} ${t.shopping.movedToPantryMsg}`);
  };

  const pendingCount = items.filter((i) => !i.checked).length;
  const checkedCount = items.filter((i) => i.checked).length;

  // Agrupar por categoría
  const grouped = items.reduce<Record<string, ShoppingItem[]>>((acc, item) => {
    const key = item.category || 'Otros';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const sortedGroupKeys = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{t.shopping.title}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {pendingCount} {t.shopping.pendingCount}
          </p>
        </div>

        {checkedCount > 0 && (
          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={handleMoveCheckedToPantry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" />
              {t.shopping.moveCheckedToPantry} ({checkedCount})
            </button>
            <button
              type="button"
              onClick={handleClearChecked}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-medium cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {t.shopping.clearChecked}
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 font-medium no-print">
          {feedback}
        </div>
      )}

      {/* Formulario añadir producto */}
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-3 no-print"
      >
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            required
            placeholder={t.shopping.productPlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <input
            type="text"
            placeholder={t.shopping.quantityPlaceholder}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-40 px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
          />
          <select
            aria-label={t.shopping.categoryLabel}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id ?? c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowNewCat((v) => !v)}
            className="px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-bold cursor-pointer"
            title={t.shopping.newCategoryPlaceholder}
          >
            +
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.actions.add}
          </button>
        </div>

        {showNewCat && (
          <div className="flex gap-2 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
            <input
              type="text"
              placeholder={t.shopping.newCategoryPlaceholder}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium cursor-pointer"
            >
              {t.actions.save}
            </button>
          </div>
        )}
      </form>

      {/* Lista agrupada */}
      {items.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-10 text-center">
          <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">{t.shopping.emptyState}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {sortedGroupKeys.map((catName) => (
            <div
              key={catName}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden"
            >
              <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h3 className="font-semibold text-sm text-red-600">{catName}</h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {grouped[catName].length}
                </span>
              </div>

              <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                {grouped[catName].map((item) => (
                  <li
                    key={item.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecked(item)}
                      className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      {item.checked ? (
                        <CheckSquare className="w-4 h-4 text-red-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-gray-400 shrink-0" />
                      )}
                      <span
                        className={
                          item.checked
                            ? 'line-through text-gray-400 dark:text-gray-500'
                            : 'text-gray-800 dark:text-gray-100'
                        }
                      >
                        {item.name}
                        {item.quantity && (
                          <span className="ml-1.5 text-xs text-gray-500 dark:text-gray-400">
                            ({item.quantity})
                          </span>
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => item.id && handleDelete(item.id)}
                      className="text-gray-400 hover:text-red-600 cursor-pointer no-print"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}