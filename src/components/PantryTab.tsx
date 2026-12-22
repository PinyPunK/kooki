import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  Minus,
  Trash2,
  Search,
  ShoppingCart,
  Package,
  AlertTriangle,
} from 'lucide-react';
import { db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type { PantryItem } from '../types';

interface PantryTabProps {
  t: Translations;
}

export function PantryTab({ t }: PantryTabProps) {
  const items = useLiveQuery(() => db.pantryItems.orderBy('name').toArray()) ?? [];
  const categories =
    useLiveQuery(() =>
      db.customCategories.where('type').equals('shopping').sortBy('name')
    ) ?? [];
  const units = useLiveQuery(() => db.customUnits.toArray()) ?? [];

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('ud');
  const [category, setCategory] = useState('Otros');
  const [minQuantity, setMinQuantity] = useState('1');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    await db.pantryItems.add({
      name: trimmed,
      quantity: Math.max(0, Number(quantity) || 0),
      unit: unit || 'ud',
      category: category || 'Otros',
      minQuantity: Math.max(0, Number(minQuantity) || 0),
      updatedAt: Date.now(),
    });
    setName('');
    setQuantity('1');
  };

  const adjustQuantity = async (item: PantryItem, delta: number) => {
    if (!item.id) return;
    const next = Math.max(0, Number((item.quantity + delta).toFixed(2)));
    await db.pantryItems.update(item.id, { quantity: next, updatedAt: Date.now() });
  };

  const handleSendToShopping = async (item: PantryItem) => {
    await db.shoppingItems.add({
      name: item.name,
      category: item.category || 'Otros',
      checked: false,
      createdAt: Date.now(),
    });
    showFeedback(`"${item.name}" ${t.pantry.sentToShoppingMsg}`);
  };

  const handleDelete = async (id: number) => {
    await db.pantryItems.delete(id);
  };

  const filtered = items.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || item.name.toLowerCase().includes(q);
    const matchCat = !catFilter || item.category === catFilter;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">{t.pantry.title}</h2>

      {feedback && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 font-medium no-print">
          {feedback}
        </div>
      )}

      {/* Formulario añadir producto a despensa */}
      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm no-print"
      >
        <div className="flex flex-wrap gap-2 items-end">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-gray-500 mb-1">
              {t.pantry.productPlaceholder}
            </label>
            <input
              type="text"
              required
              placeholder={t.pantry.productPlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
          </div>

          <div className="w-24">
            <label className="block text-xs text-gray-500 mb-1">
              {t.pantry.quantityLabel}
            </label>
            <input
              type="number"
              step="any"
              min={0}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
          </div>

          <div className="w-24">
            <label className="block text-xs text-gray-500 mb-1">
              {t.recipes.fields.unit}
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              {units.map((u) => (
                <option key={u.id ?? u.name} value={u.name}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="w-40">
            <label className="block text-xs text-gray-500 mb-1">
              {t.shopping.categoryLabel}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id ?? c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="w-24">
            <label className="block text-xs text-gray-500 mb-1">
              {t.pantry.minQuantityLabel}
            </label>
            <input
              type="number"
              step="any"
              min={0}
              value={minQuantity}
              onChange={(e) => setMinQuantity(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.actions.add}
          </button>
        </div>
      </form>

      {/* Buscador y filtro */}
      <div className="flex flex-col sm:flex-row gap-3 no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.pantry.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="sm:w-56 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-sm"
        >
          <option value="">{t.pantry.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id ?? c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Listado de despensa */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-10 text-center">
          <Package className="w-12 h-12 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">{t.pantry.emptyState}</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm divide-y divide-gray-100 dark:divide-gray-800">
          {filtered.map((item) => {
            const isOut = item.quantity <= 0;
            const isLow = !isOut && item.minQuantity !== undefined && item.quantity <= item.minQuantity;

            return (
              <div
                key={item.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{item.name}</span>
                    {isOut && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                        <AlertTriangle className="w-3 h-3" />
                        {t.pantry.outOfStock}
                      </span>
                    )}
                    {isLow && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="w-3 h-3" />
                        {t.pantry.lowStock}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {item.category}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                    <button
                      type="button"
                      onClick={() => adjustQuantity(item, -1)}
                      className="p-2 hover:text-red-600 cursor-pointer no-print"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-bold min-w-[68px] text-center">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustQuantity(item, 1)}
                      className="p-2 hover:text-red-600 cursor-pointer no-print"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendToShopping(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 hover:bg-red-100 text-xs font-medium cursor-pointer no-print"
                    title={t.pantry.sendToShopping}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.pantry.sendToShopping}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => item.id && handleDelete(item.id)}
                    className="p-2 text-gray-400 hover:text-red-600 cursor-pointer no-print"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}