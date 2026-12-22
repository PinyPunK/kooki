import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  CalendarDays,
  BookOpen,
  ShoppingCart,
  Package,
  Settings,
  ChefHat,
  Printer,
  FileDown,
} from 'lucide-react';
import { db, DEFAULT_SETTINGS, initializeDatabase } from './db/database';
import { TRANSLATIONS } from './i18n/translations';
import { formatAppDate } from './utils/dateUtils';
import { exportTabToPdf, type ExportTabId } from './utils/pdfExport';
import { RecipesTab } from './components/RecipesTab';
import { PlannerTab } from './components/PlannerTab';
import { ShoppingTab } from './components/ShoppingTab';
import { PantryTab } from './components/PantryTab';
import { SettingsTab } from './components/SettingsTab';

export default function App() {
  const [activeTab, setActiveTab] = useState<ExportTabId>('planner');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    initializeDatabase();
  }, []);

  const settings = useLiveQuery(() => db.settings.get(1)) ?? DEFAULT_SETTINGS;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  const t = TRANSLATIONS[settings.language];

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportTabToPdf(activeTab, settings, t);
    } finally {
      setExportingPdf(false);
    }
  };

  const tabs: { id: ExportTabId; label: string; icon: typeof CalendarDays }[] = [
    { id: 'planner', label: t.tabs.planner, icon: CalendarDays },
    { id: 'recipes', label: t.tabs.recipes, icon: BookOpen },
    { id: 'shopping', label: t.tabs.shopping, icon: ShoppingCart },
    { id: 'pantry', label: t.tabs.pantry, icon: Package },
    { id: 'settings', label: t.tabs.settings, icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 transition-colors">
      {/* Cabecera superior */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-20 no-print">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm">
              <ChefHat className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-none">Kooki</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {t.appSubtitle} · {formatAppDate(new Date(), settings)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">{t.actions.print}</span>
            </button>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer shadow-sm"
            >
              <FileDown className="w-4 h-4" />
              <span className="hidden sm:inline">{t.actions.pdf}</span>
            </button>
          </div>
        </div>

        {/* Barra de pestañas en escritorio */}
        <nav className="hidden md:block border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="max-w-6xl mx-auto px-4 flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-red-600 text-red-600 bg-red-50/50 dark:bg-red-950/30'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 pb-24 md:pb-8">
        {activeTab === 'planner' && <PlannerTab t={t} settings={settings} />}
        {activeTab === 'recipes' && <RecipesTab t={t} />}
        {activeTab === 'shopping' && <ShoppingTab t={t} />}
        {activeTab === 'pantry' && <PantryTab t={t} />}
        {activeTab === 'settings' && <SettingsTab t={t} settings={settings} />}
      </main>

      {/* Barra de pestañas inferior para móvil */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 z-20 no-print">
        <div className="grid grid-cols-5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-2.5 px-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-red-600' : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}