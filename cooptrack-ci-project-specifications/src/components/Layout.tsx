import { useState } from 'react';
import {
  LayoutGrid, Users, Scale, Warehouse, Banknote, TrendingUp,
  Gift, BarChart3, Settings, LogOut, Menu, X, ChevronDown, Leaf
} from 'lucide-react';
import { Page, User } from '../types';
import { canAccess, ROLE_LABELS, clearSession } from '../store';

interface LayoutProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  user: User;
  cooperativeName: string;
  onLogout: () => void;
  children: React.ReactNode;
}

const navItems: { page: Page; label: string; icon: React.ReactNode; module: string }[] = [
  { page: 'dashboard', label: 'Tableau de bord', icon: <LayoutGrid size={20} />, module: 'dashboard' },
  { page: 'membres', label: 'Producteurs', icon: <Users size={20} />, module: 'membres' },
  { page: 'achats', label: 'Achats', icon: <Scale size={20} />, module: 'achats' },
  { page: 'stocks', label: 'Stocks', icon: <Warehouse size={20} />, module: 'stocks' },
  { page: 'caisse', label: 'Trésorerie', icon: <Banknote size={20} />, module: 'caisse' },
  { page: 'ventes', label: 'Ventes', icon: <TrendingUp size={20} />, module: 'ventes' },
  { page: 'ristournes', label: 'Ristournes', icon: <Gift size={20} />, module: 'ristournes' },
  { page: 'rapports', label: 'Rapports', icon: <BarChart3 size={20} />, module: 'rapports' },
  { page: 'parametres', label: 'Paramètres', icon: <Settings size={20} />, module: 'parametres' },
];

export default function Layout({ currentPage, onNavigate, user, cooperativeName, onLogout, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const filteredNav = navItems.filter(item => canAccess(user.role, item.module));

  const handleLogout = () => {
    clearSession();
    onLogout();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-white transform transition-transform duration-300 ease-out lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 p-5 border-b border-slate-800">
          <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Leaf size={22} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold tracking-tight">CoopTrack CI</h1>
            <p className="text-xs text-slate-400 truncate">{cooperativeName}</p>
          </div>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="p-4 space-y-1 flex-1 overflow-y-auto">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-3 mb-3">Navigation</p>
          {filteredNav.map(item => (
            <button
              key={item.page}
              onClick={() => { onNavigate(item.page); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                currentPage === item.page
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className={currentPage === item.page ? 'text-white' : 'text-slate-400'}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/50 rounded-xl p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-lg">
                {user.prenom[0]}{user.nom[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.prenom} {user.nom}</p>
                <p className="text-xs text-slate-400 truncate">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-slate-600 hover:text-slate-900 transition-colors" onClick={() => setSidebarOpen(true)}>
              <Menu size={24} />
            </button>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {navItems.find(n => n.page === currentPage)?.label || 'CoopTrack CI'}
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">{cooperativeName}</p>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-3 text-sm text-slate-600 hover:text-slate-900 transition-colors bg-slate-50 hover:bg-slate-100 rounded-xl px-3 py-2"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white rounded-full flex items-center justify-center font-semibold text-xs shadow">
                {user.prenom[0]}{user.nom[0]}
              </div>
              <span className="hidden sm:inline font-medium">{user.prenom} {user.nom}</span>
              <ChevronDown size={16} className="text-slate-400" />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="font-semibold text-slate-900">{user.prenom} {user.nom}</p>
                    <p className="text-xs text-slate-500">{ROLE_LABELS[user.role]}</p>
                  </div>
                  <button
                    onClick={() => { onNavigate('parametres'); setUserMenuOpen(false); }}
                    className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                  >
                    <Settings size={16} className="text-slate-400" /> Paramètres
                  </button>
                  <hr className="my-1 border-slate-100" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <LogOut size={16} /> Déconnexion
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
