import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type { AppSettings, MealType } from '../types';
import { formatAppDate, getOrderedDays } from './dateUtils';

export type ExportTabId = 'planner' | 'recipes' | 'shopping' | 'pantry' | 'settings';

const KOOKI_RED: [number, number, number] = [220, 38, 38];
const KOOKI_GRAY_BG: [number, number, number] = [249, 250, 251];
const KOOKI_TEXT: [number, number, number] = [17, 24, 39];

function addHeader(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(...KOOKI_RED);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`Kooki · ${title}`, 14, 14);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(subtitle, doc.internal.pageSize.getWidth() - 14, 14, { align: 'right' });

  doc.setTextColor(...KOOKI_TEXT);
}

export async function exportTabToPdf(
  tab: ExportTabId,
  settings: AppSettings,
  t: Translations
): Promise<void> {
  const dateStr = formatAppDate(new Date(), settings);
  const fileDate = new Date().toISOString().slice(0, 10);

  if (tab === 'planner') {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const plans = await db.mealPlans.toArray();
    const recipes = await db.recipes.toArray();
    const activePlan = plans.find((p) => p.isActive) ?? plans[0];

    addHeader(
      doc,
      `${t.planner.title}${activePlan ? ` (${activePlan.name})` : ''}`,
      dateStr
    );

    if (activePlan) {
      const recipeMap = new Map(recipes.map((r) => [r.id, r.title]));
      const orderedDays = getOrderedDays(settings.firstDayOfWeek);
      const mealTypes: MealType[] = ['breakfast', 'lunch', 'snack', 'dinner'];

      const head = [['', ...orderedDays.map((d) => t.days[d])]];
      const body = mealTypes.map((meal) => [
        t.meals[meal],
        ...orderedDays.map((day) => {
          const entry = activePlan.days[day]?.[meal];
          if (!entry) return '—';
          if (entry.recipeId) return recipeMap.get(entry.recipeId) ?? '—';
          return entry.customText ?? '—';
        }),
      ]);

      autoTable(doc, {
        startY: 28,
        head,
        body,
        theme: 'grid',
        headStyles: { fillColor: KOOKI_RED, textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: KOOKI_GRAY_BG },
        styles: { fontSize: 9, cellPadding: 3, textColor: KOOKI_TEXT },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 28 } },
      });
    }

    doc.save(`kooki-planificador-${fileDate}.pdf`);
    return;
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  if (tab === 'recipes') {
    const recipes = await db.recipes.orderBy('title').toArray();
    addHeader(doc, t.recipes.title, dateStr);

    const body = recipes.map((r) => [
      r.title,
      String(r.servings),
      r.prepTime || '—',
      r.categories.join(', ') || '—',
      r.nutrition?.calories !== undefined ? `${r.nutrition.calories} kcal` : '—',
    ]);

    autoTable(doc, {
      startY: 28,
      head: [[
        t.recipes.fields.title,
        t.recipes.fields.servings,
        t.recipes.fields.prepTime,
        t.recipes.fields.categories,
        t.recipes.fields.calories,
      ]],
      body: body.length > 0 ? body : [['—', '—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: KOOKI_RED, textColor: 255 },
      styles: { fontSize: 9, textColor: KOOKI_TEXT },
    });

    doc.save(`kooki-recetas-${fileDate}.pdf`);
    return;
  }

  if (tab === 'shopping') {
    const items = await db.shoppingItems.orderBy('category').toArray();
    addHeader(doc, t.shopping.title, dateStr);

    const body = items.map((item) => [
      item.checked ? '[X]' : '[ ]',
      item.name,
      item.quantity || '—',
      item.category,
    ]);

    autoTable(doc, {
      startY: 28,
      head: [['OK', t.shopping.productPlaceholder.split(' ')[0], t.recipes.fields.quantity, t.shopping.categoryLabel]],
      body: body.length > 0 ? body : [['—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: KOOKI_RED, textColor: 255 },
      styles: { fontSize: 9, textColor: KOOKI_TEXT },
      columnStyles: { 0: { cellWidth: 14, halign: 'center' } },
    });

    doc.save(`kooki-compra-${fileDate}.pdf`);
    return;
  }

  if (tab === 'pantry') {
    const items = await db.pantryItems.orderBy('name').toArray();
    addHeader(doc, t.pantry.title, dateStr);

    const body = items.map((item) => {
      const isOut = item.quantity <= 0;
      const isLow =
        !isOut && item.minQuantity !== undefined && item.quantity <= item.minQuantity;
      const status = isOut ? t.pantry.outOfStock : isLow ? t.pantry.lowStock : 'OK';
      return [item.name, `${item.quantity} ${item.unit}`, item.category, status];
    });

    autoTable(doc, {
      startY: 28,
      head: [[t.pantry.productPlaceholder.split(' ')[0], t.pantry.quantityLabel, t.shopping.categoryLabel, 'Stock']],
      body: body.length > 0 ? body : [['—', '—', '—', '—']],
      theme: 'striped',
      headStyles: { fillColor: KOOKI_RED, textColor: 255 },
      styles: { fontSize: 9, textColor: KOOKI_TEXT },
    });

    doc.save(`kooki-despensa-${fileDate}.pdf`);
    return;
  }

  // Configuración
  const [recipesCount, plansCount, shoppingCount, pantryCount] = await Promise.all([
    db.recipes.count(),
    db.mealPlans.count(),
    db.shoppingItems.count(),
    db.pantryItems.count(),
  ]);

  addHeader(doc, t.settings.title, dateStr);

  autoTable(doc, {
    startY: 28,
    head: [[t.settings.generalTitle, '']],
    body: [
      [t.settings.language, settings.language.toUpperCase()],
      [t.settings.firstDay, t.days[settings.firstDayOfWeek]],
      [t.settings.calendar, t.settings.calendars[settings.calendar]],
      [t.settings.dateFormat, settings.dateFormat],
      [t.settings.timeFormat, settings.timeFormat],
      [t.settings.theme, settings.theme === 'dark' ? t.settings.darkMode : t.settings.lightMode],
      [t.tabs.recipes, String(recipesCount)],
      [t.tabs.planner, String(plansCount)],
      [t.tabs.shopping, String(shoppingCount)],
      [t.tabs.pantry, String(pantryCount)],
    ],
    theme: 'striped',
    headStyles: { fillColor: KOOKI_RED, textColor: 255 },
    styles: { fontSize: 10, textColor: KOOKI_TEXT },
  });

  doc.save(`kooki-configuracion-${fileDate}.pdf`);
}