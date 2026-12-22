import { useState, type ChangeEvent } from 'react';
import {
  Sun,
  Moon,
  Download,
  Upload,
  CloudUpload,
  CloudDownload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { db } from '../db/database';
import type { Translations } from '../i18n/translations';
import type {
  AppSettings,
  CalendarType,
  DateFormat,
  DayOfWeek,
  Language,
  ThemeMode,
  TimeFormat,
} from '../types';
import { formatAppDate, formatAppTime } from '../utils/dateUtils';
import {
  downloadBackupFile,
  downloadBackupFromGithub,
  restoreBackupPayload,
  uploadBackupToGithub,
  validateBackupPayload,
} from '../services/backupSync';

interface SettingsTabProps {
  t: Translations;
  settings: AppSettings;
}

export function SettingsTab({ t, settings }: SettingsTabProps) {
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const showStatus = (type: 'ok' | 'error', text: string) => {
    setStatus({ type, text });
    setTimeout(() => setStatus(null), 5000);
  };

  const updateSetting = async <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    await db.settings.put({ ...settings, id: 1, [key]: value });
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        showStatus('error', t.settings.importError);
        return;
      }
      await restoreBackupPayload(parsed);
      showStatus('ok', t.settings.importSuccess);
    } catch {
      showStatus('error', t.settings.importError);
    } finally {
      e.target.value = '';
    }
  };

  const handleGithubUpload = async () => {
    if (!settings.githubToken?.trim()) {
      showStatus('error', t.settings.githubMissingToken);
      return;
    }
    setBusy(true);
    try {
      const gistId = await uploadBackupToGithub(
        settings.githubToken,
        settings.githubGistId
      );
      await updateSetting('githubGistId', gistId);
      showStatus('ok', t.settings.githubUploadOk);
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Error al subir a GitHub');
    } finally {
      setBusy(false);
    }
  };

  const handleGithubDownload = async () => {
    if (!settings.githubToken?.trim()) {
      showStatus('error', t.settings.githubMissingToken);
      return;
    }
    if (!settings.githubGistId?.trim()) {
      showStatus('error', t.settings.githubMissingGist);
      return;
    }
    setBusy(true);
    try {
      await downloadBackupFromGithub(settings.githubToken, settings.githubGistId);
      showStatus('ok', t.settings.githubDownloadOk);
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Error al descargar de GitHub');
    } finally {
      setBusy(false);
    }
  };

  const now = new Date();
  const dayOptions: DayOfWeek[] = [1, 2, 3, 4, 5, 6, 0];

  return (
    <div className="space-y-6 max-w-3xl">
      <h2 className="text-2xl font-bold">{t.settings.title}</h2>

      {status && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2 no-print ${
            status.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          {status.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {/* Preferencias generales */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4">
        <h3 className="font-semibold text-lg">{t.settings.generalTitle}</h3>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.language}</label>
            <select
              value={settings.language}
              onChange={(e) => updateSetting('language', e.target.value as Language)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="es">Español</option>
              <option value="ca">Català</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.firstDay}</label>
            <select
              value={settings.firstDayOfWeek}
              onChange={(e) =>
                updateSetting('firstDayOfWeek', Number(e.target.value) as DayOfWeek)
              }
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              {dayOptions.map((d) => (
                <option key={d} value={d}>
                  {t.days[d]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.calendar}</label>
            <select
              value={settings.calendar}
              onChange={(e) => updateSetting('calendar', e.target.value as CalendarType)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="gregory">{t.settings.calendars.gregory}</option>
              <option value="islamic">{t.settings.calendars.islamic}</option>
              <option value="persian">{t.settings.calendars.persian}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.dateFormat}</label>
            <select
              value={settings.dateFormat}
              onChange={(e) => updateSetting('dateFormat', e.target.value as DateFormat)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="DD/MM/YYYY">DD/MM/AAAA</option>
              <option value="YYYY/MM/DD">AAAA/MM/DD</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.timeFormat}</label>
            <select
              value={settings.timeFormat}
              onChange={(e) => updateSetting('timeFormat', e.target.value as TimeFormat)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="24h">24h</option>
              <option value="12h">12h (AM/PM)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t.settings.theme}</label>
            <div className="grid grid-cols-2 gap-2">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => {
                const active = settings.theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSetting('theme', mode)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-gray-50 dark:bg-gray-800 border-gray-300 dark:border-gray-700'
                    }`}
                  >
                    {mode === 'light' ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                    {mode === 'light' ? t.settings.lightMode : t.settings.darkMode}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-300 flex items-center justify-between">
          <span>{t.settings.previewLabel}:</span>
          <strong className="text-red-600">
            {formatAppDate(now, settings)} · {formatAppTime(now, settings)}
          </strong>
        </div>
      </section>

      {/* Bot de IA nutricional */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4 no-print">
        <div className="flex items-start gap-2.5">
          <Sparkles className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-lg leading-tight">{t.settings.aiTitle}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {t.settings.aiDesc}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            {t.settings.aiKeyLabel}
          </label>
          <input
            type="password"
            placeholder={t.settings.aiKeyPlaceholder}
            value={settings.geminiApiKey ?? ''}
            onChange={(e) => updateSetting('geminiApiKey', e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
            {t.settings.aiKeyHint}
          </p>
        </div>
      </section>

      {/* Copia de seguridad JSON */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4 no-print">
        <div>
          <h3 className="font-semibold text-lg">{t.settings.backupTitle}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t.settings.backupDesc}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={downloadBackupFile}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {t.settings.exportJson}
          </button>

          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-sm font-medium cursor-pointer">
            <Upload className="w-4 h-4" />
            {t.settings.importJson}
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* Sincronización con GitHub */}
      <section className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm space-y-4 no-print">
        <div>
          <h3 className="font-semibold text-lg">{t.settings.githubTitle}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t.settings.githubDesc}
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">
              {t.settings.githubTokenLabel}
            </label>
            <input
              type="password"
              placeholder={t.settings.githubTokenPlaceholder}
              value={settings.githubToken ?? ''}
              onChange={(e) => updateSetting('githubToken', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              {t.settings.githubGistLabel}
            </label>
            <input
              type="text"
              placeholder={t.settings.githubGistPlaceholder}
              value={settings.githubGistId ?? ''}
              onChange={(e) => updateSetting('githubGistId', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleGithubUpload}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />
            {t.settings.uploadGithub}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleGithubDownload}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 text-sm font-medium cursor-pointer"
          >
            <CloudDownload className="w-4 h-4" />
            {t.settings.downloadGithub}
          </button>
        </div>
      </section>
    </div>
  );
}