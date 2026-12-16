import { defaults, type Settings } from './settings';

export async function readSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.local.get('settings');
  return (settings as Settings | undefined) ?? defaults();
}

export function saveSettings(settings: Settings) {
  return chrome.storage.local.set({ settings });
}

export interface PageStatus {
  hidden: number;
  showingAll: boolean;
  regexError: boolean;
}
