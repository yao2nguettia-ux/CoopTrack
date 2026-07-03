import { Scale, Warehouse, Banknote, Users, TrendingUp, AlertTriangle, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { User, Cooperative } from '../types';
import { achatsStore, membresStore, mouvementsStore, caisseStore, campagnesStore, cooperativesStore, ventesStore } from '../store';

interface Props { user: User; }

const COLORS = ['#059669', '#d97706', '#dc2626', '#2563eb', '#7c3aed', '#ec4899'];

function formatFCFA(n: number) {
  return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' F';
}

export default function DashboardPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const coop = cooperativesStore.getById(coopId) as Cooperative;
  const activeCampagne = campagnesStore.getByCooperative(coopId).find(c => c.active);

  const membres = membresStore.getByCooperative(coopId).filter(m => m.actif);
  const achats = achatsStore.getByCooperative(coopId).filter(a => a.statut === 'valide');
  const mouvements = mouvementsStore.getByCooperative(coopId);
  const caisseOps = caisseStore.getByCooperative(coopId);
  const ventes = ventesStore.getByCooperative(coopId);

  // KPIs
  const totalAchatsCacao = achats.filter(a => a.produit === 'cacao').reduce((s, a) => s + a.poidsNet, 0);
  const totalAchatsCafe = achats.filter(a => a.produit === 'cafe').reduce((s, a) => s + a.poidsNet, 0);
  const totalRecettes = caisseOps.filter(o => o.type === 'recette').reduce((s, o) => s + o.montant, 0);
  const totalDepenses = caisseOps.filter(o => o.type === 'depense').reduce((s, o) => s + o.montant, 0);
  const soldeCaisse = totalRecettes - totalDepenses;

  const stockEntrees = mouvements.filter(m => m.type === 'entree').reduce((s, m) => s + m.quantite, 0);
  const stockSorties = mouvements.filter(m => m.type === 'sortie' || m.type === 'perte').reduce((s, m) => s + m.quantite, 0);
  const stockDisponible = stockEntrees - stockSorties;

  const totalMarge = ventes.reduce((s, v) => s + v.margeBrute, 0);

  // Alerts
  const alerts: string[] = [];
  if (soldeCaisse < coop.seuilCaisseMin) alerts.push(`Solde de caisse sous le seuil minimal (${formatFCFA(coop.seuilCaisseMin)})`);
  if (stockDisponible < coop.seuilStockMin) alerts.push(`Stock disponible sous le seuil minimal (${coop.seuilStockMin} kg)`);

  // Charts data
  const achatsByMonth: Record<string, { cacao: number; cafe: number }> = {};
  achats.forEach(a => {
    const month = a.date.slice(0, 7);
    if (!achatsByMonth[month]) achatsByMonth[month] = { cacao: 0, cafe: 0 };
    achatsByMonth[month][a.produit] += a.poidsNet;
  });
  const barData = Object.entries(achatsByMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({ mois: month, Cacao: Math.round(val.cacao), Café: Math.round(val.cafe) }));

  const qualiteData = [
    { name: 'Grade 1', value: achats.filter(a => a.qualite === 'grade1').reduce((s, a) => s + a.poidsNet, 0) },
    { name: 'Grade 2', value: achats.filter(a => a.qualite === 'grade2').reduce((s, a) => s + a.poidsNet, 0) },
    { name: 'Tout-venant', value: achats.filter(a => a.qualite === 'tout-venant').reduce((s, a) => s + a.poidsNet, 0) },
  ].filter(d => d.value > 0);

  const kpis = [
    { label: 'Cacao acheté', value: `${new Intl.NumberFormat('fr-FR').format(Math.round(totalAchatsCacao))} kg`, icon: <Scale size={22} />, color: 'from-amber-500 to-orange-600', bg: 'bg-amber-50' },
    { label: 'Café acheté', value: `${new Intl.NumberFormat('fr-FR').format(Math.round(totalAchatsCafe))} kg`, icon: <Scale size={22} />, color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50' },
    { label: 'Solde trésorerie', value: formatFCFA(soldeCaisse), icon: <Banknote size={22} />, color: soldeCaisse < coop.seuilCaisseMin ? 'from-red-500 to-rose-600' : 'from-blue-500 to-indigo-600', bg: soldeCaisse < coop.seuilCaisseMin ? 'bg-red-50' : 'bg-blue-50' },
    { label: 'Stock disponible', value: `${new Intl.NumberFormat('fr-FR').format(Math.round(stockDisponible))} kg`, icon: <Warehouse size={22} />, color: stockDisponible < coop.seuilStockMin ? 'from-red-500 to-rose-600' : 'from-purple-500 to-violet-600', bg: stockDisponible < coop.seuilStockMin ? 'bg-red-50' : 'bg-purple-50' },
    { label: 'Producteurs actifs', value: String(membres.length), icon: <Users size={22} />, color: 'from-teal-500 to-cyan-600', bg: 'bg-teal-50' },
    { label: 'Marge brute', value: formatFCFA(totalMarge), icon: <TrendingUp size={22} />, color: 'from-indigo-500 to-blue-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Campagne active */}
      {activeCampagne && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl px-6 py-4 flex items-center justify-between flex-wrap gap-3 text-white shadow-lg shadow-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-sm text-emerald-100">Campagne active</p>
              <p className="font-bold">{activeCampagne.nom}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-emerald-100">Période</p>
            <p className="font-medium">{activeCampagne.dateDebut} → {activeCampagne.dateFin}</p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div key={i} className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle size={16} className="text-red-600" />
              </div>
              <span className="text-sm font-medium text-red-800">{a}</span>
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi, i) => (
          <div key={i} className={`${kpi.bg} rounded-2xl p-5 border border-slate-100`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">{kpi.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{kpi.value}</p>
              </div>
              <div className={`w-12 h-12 bg-gradient-to-br ${kpi.color} rounded-xl flex items-center justify-center text-white shadow-lg`}>
                {kpi.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar chart: achats par mois */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-5">Achats par mois</h3>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="mois" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Bar dataKey="Cacao" fill="#d97706" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Café" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-slate-400">
              <p>Aucun achat enregistré</p>
            </div>
          )}
        </div>

        {/* Pie chart: répartition par qualité */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-5">Répartition par qualité</h3>
          {qualiteData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie 
                  data={qualiteData} 
                  dataKey="value" 
                  nameKey="name" 
                  cx="50%" 
                  cy="50%" 
                  outerRadius={100} 
                  label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  labelLine={{ stroke: '#94a3b8' }}
                >
                  {qualiteData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  formatter={(value) => `${new Intl.NumberFormat('fr-FR').format(Number(value))} kg`}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-slate-400">
              <p>Aucune donnée</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">{achats.length}</p>
          <p className="text-xs text-slate-500 mt-1">Achats enregistrés</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">{ventes.length}</p>
          <p className="text-xs text-slate-500 mt-1">Ventes réalisées</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">{caisseOps.length}</p>
          <p className="text-xs text-slate-500 mt-1">Opérations caisse</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{ventes.filter(v => v.statut === 'payee').length}</p>
          <p className="text-xs text-slate-500 mt-1">Ventes encaissées</p>
        </div>
      </div>
    </div>
  );
}
