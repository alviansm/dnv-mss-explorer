import { useEffect } from 'react';
import { DetailDrawer } from './components/layout/DetailDrawer';
import { TopNavbar } from './components/layout/TopNavbar';
import { MatrixView } from './components/matrix/MatrixView';
import { MindMapView } from './components/mindmap/MindMapView';
import { useComplianceStore } from './store/useComplianceStore';

export function App() {
  const { theme, viewMode, loadFromStorage, undo, redo } = useComplianceStore();

  useEffect(() => {
    void loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isEditable) return;

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        e.key.toLowerCase() === 'y' ||
        (e.key.toLowerCase() === 'z' && e.shiftKey)
      ) {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <TopNavbar />

      <main className="relative flex flex-1 overflow-hidden">
        {viewMode === 'mindmap' && (
          <div className="h-full w-full">
            <MindMapView />
          </div>
        )}

        {viewMode === 'matrix' && (
          <div className="h-full w-full">
            <MatrixView />
          </div>
        )}

        {viewMode === 'split' && (
          <div className="grid h-full w-full grid-cols-1 xl:grid-cols-2">
            <div className="h-full border-b border-slate-200 xl:border-r xl:border-b-0 dark:border-zinc-800">
              <MindMapView />
            </div>
            <div className="h-full overflow-hidden">
              <MatrixView />
            </div>
          </div>
        )}

        <DetailDrawer />
      </main>
    </div>
  );
}

export default App;
