import { useState, useEffect } from 'react';
import { Page, User } from './types';
import { getSession, cooperativesStore, initDatabase, loadAllData, isDatabaseEmpty, seedDemoData } from './store';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MembresPage from './pages/MembresPage';
import AchatsPage from './pages/AchatsPage';
import StocksPage from './pages/StocksPage';
import CaissePage from './pages/CaissePage';
import VentesPage from './pages/VentesPage';
import RistournesPage from './pages/RistournesPage';
import RapportsPage from './pages/RapportsPage';
import ParametresPage from './pages/ParametresPage';
import { Leaf, Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<Page>('dashboard');
  const [authPage, setAuthPage] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(true);
  const [, setRefresh] = useState(0);

  useEffect(() => {
    async function init() {
      try {
        // Initialiser la base de données
        await initDatabase();
        
        // Vérifier si la base est vide et charger les données de démo
        const empty = await isDatabaseEmpty();
        if (empty) {
          await seedDemoData();
        }
        
        // Charger toutes les données dans le cache
        await loadAllData();
        
        // Restaurer la session
        const session = getSession();
        if (session) {
          setUser(session);
        }
      } catch (error) {
        console.error('Erreur initialisation:', error);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleLogin = (u: User) => {
    setUser(u);
    setPage('dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setAuthPage('login');
  };

  const handleUserUpdate = (u: User) => {
    setUser(u);
    setRefresh(r => r + 1);
  };

  // Écran de chargement
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-emerald-500/30">
            <Leaf size={40} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">CoopTrack CI</h1>
          <p className="text-emerald-200 mb-6">Chargement de l'application...</p>
          <Loader2 size={32} className="animate-spin text-emerald-400 mx-auto" />
        </div>
      </div>
    );
  }

  // Non connecté
  if (!user) {
    if (authPage === 'register') {
      return <RegisterPage onRegistered={handleLogin} onGoLogin={() => setAuthPage('login')} />;
    }
    return <LoginPage onLogin={handleLogin} onGoRegister={() => setAuthPage('register')} />;
  }

  const coop = cooperativesStore.getById(user.cooperativeId);

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage user={user} />;
      case 'membres': return <MembresPage user={user} />;
      case 'achats': return <AchatsPage user={user} />;
      case 'stocks': return <StocksPage user={user} />;
      case 'caisse': return <CaissePage user={user} />;
      case 'ventes': return <VentesPage user={user} />;
      case 'ristournes': return <RistournesPage user={user} />;
      case 'rapports': return <RapportsPage user={user} />;
      case 'parametres': return <ParametresPage user={user} onUserUpdate={handleUserUpdate} />;
      default: return <DashboardPage user={user} />;
    }
  };

  return (
    <Layout
      currentPage={page}
      onNavigate={setPage}
      user={user}
      cooperativeName={coop?.nom || 'CoopTrack CI'}
      onLogout={handleLogout}
    >
      {renderPage()}
    </Layout>
  );
}
