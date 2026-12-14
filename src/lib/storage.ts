import type { ProjectAuditFile } from '../types/dnv';

interface StorageAdapter {
  loadProject(): Promise<ProjectAuditFile | null>;
  saveProject(data: ProjectAuditFile): Promise<boolean>;
  pickEvidenceFile?(): Promise<string | null>;
}

const STORAGE_KEY = 'dnv_audit_project';

const isTauri = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export const storage: StorageAdapter = {
  async loadProject(): Promise<ProjectAuditFile | null> {
    if (isTauri()) {
      try {
        const coreModule = '@tauri-apps/api/core';
        const { invoke } = (await import(/* @vite-ignore */ coreModule)) as {
          invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
        };
        return await invoke<ProjectAuditFile>('load_audit_file');
      } catch (err) {
        console.warn('Tauri storage fallback to localStorage', err);
      }
    }
    const local = localStorage.getItem(STORAGE_KEY);
    return local ? (JSON.parse(local) as ProjectAuditFile) : null;
  },

  async saveProject(data: ProjectAuditFile): Promise<boolean> {
    if (isTauri()) {
      try {
        const coreModule = '@tauri-apps/api/core';
        const { invoke } = (await import(/* @vite-ignore */ coreModule)) as {
          invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
        };
        return await invoke<boolean>('save_audit_file', { payload: data });
      } catch (err) {
        console.warn('Tauri save failed, writing to localStorage', err);
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  },

  async pickEvidenceFile(): Promise<string | null> {
    if (isTauri()) {
      try {
        const dialogModule = '@tauri-apps/plugin-dialog';
        const { open } = (await import(/* @vite-ignore */ dialogModule)) as {
          open: (options?: Record<string, unknown>) => Promise<string | string[] | null>;
        };
        const selected = await open({
          multiple: false,
          filters: [
            {
              name: 'Evidence Documents',
              extensions: ['pdf', 'docx', 'xlsx', 'png', 'jpg', 'json'],
            },
          ],
        });
        return typeof selected === 'string' ? selected : null;
      } catch (err) {
        console.warn('Tauri dialog failed, falling back to prompt', err);
      }
    }
    return window.prompt('Enter relative path or URL to evidence document:');
  },
};
