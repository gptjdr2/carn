import { useState } from 'react';
import { BookOpen, PenSquare, SlidersHorizontal } from 'lucide-react';
import type { User } from 'firebase/auth';
import { BrandMark } from '@/src/components/BrandMark';
import { CaptureView } from '@/src/components/CaptureView';
import { ReadView } from '@/src/components/ReadView';
import { SettingsView } from '@/src/components/SettingsView';
import { useCarnetData } from '@/src/hooks/useCarnetData';
import type { TabId } from '@/src/types/carnet';

interface CarnetShellProps {
  user: User;
  onSignOut: () => Promise<void>;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof PenSquare }[] = [
  { id: 'capture', label: 'Saisie', icon: PenSquare },
  { id: 'read', label: 'Lecture', icon: BookOpen },
  { id: 'settings', label: 'Réglages', icon: SlidersHorizontal },
];

export function CarnetShell({ user, onSignOut }: CarnetShellProps) {
  const [activeTab, setActiveTab] = useState<TabId>('capture');
  const { presets, people, notes, loading, syncError } = useCarnetData(user.uid);

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] pb-20 md:pb-10">
      <header className="sticky top-0 z-30 h-12 bg-[#0B0B0D]/90 backdrop-blur-md border-b border-[#232329]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <span className="inline-flex items-center gap-2 font-display text-base font-semibold tracking-tight whitespace-nowrap shrink-0">
            <BrandMark size="sm" />
            Carnet
          </span>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[40px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-amber-400 border-amber-400'
                      : 'text-[#8E8E98] border-transparent hover:text-[#F4F4F5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <span className="text-xs font-mono-nums text-[#8E8E98] whitespace-nowrap shrink-0">
            {notes.length} {notes.length > 1 ? 'notes' : 'note'}
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {syncError && (
          <p role="alert" className="mb-4 text-xs text-red-400">
            {syncError}
          </p>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-[#8E8E98]">
            Chargement…
          </div>
        ) : activeTab === 'capture' ? (
          <CaptureView
            uid={user.uid}
            presets={presets}
            people={people}
            onOpenSettings={() => setActiveTab('settings')}
          />
        ) : activeTab === 'read' ? (
          <ReadView notes={notes} people={people} presets={presets} />
        ) : (
          <SettingsView
            uid={user.uid}
            userEmail={user.email}
            presets={presets}
            people={people}
            onSignOut={onSignOut}
          />
        )}
      </main>

      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0B0D]/95 backdrop-blur-md border-t border-[#232329] pb-safe"
      >
        <div className="grid grid-cols-3 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-amber-400' : 'text-[#8E8E98] hover:text-[#F4F4F5]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
