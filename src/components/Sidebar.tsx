import {
  Bookmark,
  BookOpen,
  FileText,
  Search,
  Upload,
  User,
} from 'lucide-react';
import type { PageId, UploaderRole } from '../types';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  savedCount: number;
  papersCount: number;
  notesCount: number;
  currentRole: UploaderRole;
  onRoleChange: (role: UploaderRole) => void;
}

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof Search;
  badge?: number;
}

export function Sidebar({
  activePage,
  onNavigate,
  savedCount,
  papersCount,
  notesCount,
  currentRole,
  onRoleChange,
}: SidebarProps) {
  const navItems: NavItem[] = [
    { id: 'search', label: 'Search', icon: Search },
    { id: 'papers', label: 'Papers', icon: FileText, badge: papersCount },
    { id: 'notes', label: 'Notes PDF', icon: BookOpen, badge: notesCount },
    { id: 'saved', label: 'Saved', icon: Bookmark, badge: savedCount },
    { id: 'upload', label: 'Upload', icon: Upload },
  ];

  return (
    <>
      <aside
        aria-label="Navigation"
        className="group/sidebar neu-raised-lg fixed inset-y-4 left-4 z-40 hidden w-[72px] flex-col justify-between overflow-hidden rounded-3xl p-3 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:w-60 md:flex"
      >
        <div>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="flex w-full items-center gap-3.5 rounded-2xl p-1 text-left"
          >
            <div className="neu-raised-sm flex h-10 w-10 shrink-0 items-center justify-center rounded-xl p-1.5">
              <img
                src="/logo.png"
                alt="GetNote"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="font-display -translate-x-2 text-base font-bold tracking-tight whitespace-nowrap text-slate-800 opacity-0 transition-all duration-300 ease-out group-hover/sidebar:translate-x-0 group-hover/sidebar:opacity-100">
              GetNote
            </span>
          </button>

          <div className="my-4 h-px w-full bg-slate-300/60" />

          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition-all duration-200 ${
                    isActive
                      ? 'neu-inset text-purple-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>

                  <div className="flex min-w-0 flex-1 -translate-x-2 items-center justify-between whitespace-nowrap opacity-0 transition-all duration-300 ease-out group-hover/sidebar:translate-x-0 group-hover/sidebar:opacity-100">
                    <span className="text-sm font-medium">{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="neu-raised-sm rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {item.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3">
          <div className="mb-3 h-px w-full bg-slate-300/60" />
          <button
            type="button"
            onClick={() => onRoleChange(currentRole === 'Student' ? 'Faculty' : 'Student')}
            className="neu-btn flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left"
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center text-slate-600">
              <User className="h-[18px] w-[18px]" />
            </div>
            <span className="-translate-x-2 text-xs font-semibold whitespace-nowrap text-slate-700 opacity-0 transition-all duration-300 ease-out group-hover/sidebar:translate-x-0 group-hover/sidebar:opacity-100">
              {currentRole}
            </span>
          </button>
        </div>
      </aside>

      <nav
        aria-label="Mobile navigation"
        className="neu-raised-lg fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-2xl p-1.5 md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium ${
                isActive ? 'neu-inset-sm text-purple-700' : 'text-slate-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
