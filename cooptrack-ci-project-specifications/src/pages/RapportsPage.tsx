import { useState, useRef } from 'react';
import { 
  FileText, Download, Printer, Calendar, Users, TrendingUp, 
  Wallet, Package, Filter, ChevronRight, Building2
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { User, Cooperative } from '../types';
import { achatsStore, membresStore, campagnesStore, caisseStore, cooperativesStore, ventesStore, mouvementsStore } from '../store';

interface Props { user: User; }

function formatFCFA(n: number): string { 
  return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA'; 
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

const COLORS = ['#059669', '#d97706', '#dc2626', '#2563eb', '#7c3aed', '#ec4899', '#14b8a6', '#f59e0b'];

type ReportType = 'journalier' | 'campagne' | 'producteur' | 'financier' | 'stocks';

export default function RapportsPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const coop = cooperativesStore.getById(coopId) as Cooperative;
  const printRef = useRef<HTMLDivElement>(null);
  
  const [reportType, setReportType] = useState<ReportType>('campagne');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0, 10));
  const [filterProducteur, setFilterProducteur] = useState('');
  const [filterDateDebut, setFilterDateDebut] = useState('2025-10-01');
  const [filterDateFin, setFilterDateFin] = useState(new Date().toISOString().slice(0, 10));

  const campagnes = campagnesStore.getByCooperative(coopId);
  const activeCampagne = campagnes.find(c => c.active);
  const [filterCampagne, setFilterCampagne] = useState(activeCampagne?.id || '');
  
  const achats = achatsStore.getByCooperative(coopId).filter(a => a.statut === 'valide');
  const caisseOps = caisseStore.getByCooperative(coopId);
  const membres = membresStore.getByCooperative(coopId);
  const ventes = ventesStore.getByCooperative(coopId);
  const mouvements = mouvementsStore.getByCooperative(coopId);

  const handlePrint = () => { 
    window.print(); 
  };

  const handleExport = () => {
    let csvContent = '';
    let filename = '';

    if (reportType === 'journalier') {
      const dayAchats = achats.filter(a => a.date === filterDate);
      csvContent = 'N°;Date;Producteur;Produit;Qualité;Poids Net (kg);Montant Net (FCFA)\n';
      dayAchats.forEach(a => {
        const m = membresStore.getById(a.producteurId);
        csvContent += `${a.numero};${a.date};${m?.nom || ''} ${m?.prenom || ''};${a.produit};${a.qualite};${a.poidsNet};${a.montantNet}\n`;
      });
      filename = `rapport_journalier_${filterDate}.csv`;
    } else if (reportType === 'campagne') {
      csvContent = 'N°;Date;Producteur;Produit;Qualité;Poids Net (kg);Montant Net (FCFA)\n';
      achats.filter(a => a.campagneId === filterCampagne).forEach(a => {
        const m = membresStore.getById(a.producteurId);
        csvContent += `${a.numero};${a.date};${m?.nom || ''} ${m?.prenom || ''};${a.produit};${a.qualite};${a.poidsNet};${a.montantNet}\n`;
      });
      filename = `rapport_campagne.csv`;
    } else if (reportType === 'producteur' && filterProducteur) {
      csvContent = 'N°;Date;Produit;Qualité;Poids Net (kg);Montant Net (FCFA)\n';
      achats.filter(a => a.producteurId === filterProducteur).forEach(a => {
        csvContent += `${a.numero};${a.date};${a.produit};${a.qualite};${a.poidsNet};${a.montantNet}\n`;
      });
      filename = `rapport_producteur.csv`;
    } else if (reportType === 'financier') {
      csvContent = 'Date;Type;Catégorie;Description;Montant (FCFA)\n';
      caisseOps.forEach(o => {
        csvContent += `${o.date};${o.type};${o.categorie};${o.description};${o.montant}\n`;
      });
      filename = `rapport_financier.csv`;
    } else if (reportType === 'stocks') {
      csvContent = 'Date;Type;Produit;Qualité;Quantité (kg);Motif;Référence\n';
      mouvements.forEach(m => {
        csvContent += `${m.date};${m.type};${m.produit};${m.qualite};${m.quantite};${m.motif};${m.reference}\n`;
      });
      filename = `rapport_stocks.csv`;
    }

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // En-tête du rapport
  const ReportHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <div className="border-b-2 border-emerald-600 pb-4 mb-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center text-white shadow-lg">
            <Building2 size={32} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{coop.nom}</h1>
            <p className="text-sm text-slate-500">Agrément CCC : {coop.agrementCCC || 'N/A'}</p>
            <p className="text-sm text-slate-500">{coop.ville}, {coop.region} — Tél: {coop.telephone}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Généré le</p>
          <p className="text-sm font-medium text-slate-600">{new Date().toLocaleDateString('fr-FR', { 
            day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' 
          })}</p>
        </div>
      </div>
      <div className="mt-4 bg-emerald-50 rounded-lg px-4 py-2">
        <h2 className="text-lg font-bold text-emerald-800">{title}</h2>
        {subtitle && <p className="text-sm text-emerald-600">{subtitle}</p>}
      </div>
    </div>
  );

  // Carte statistique
  const StatCard = ({ label, value, icon, color }: { label: string; value: string; icon: React.ReactNode; color: string }) => (
    <div className={`${color} rounded-xl p-4 border`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-white/80 rounded-lg flex items-center justify-center shadow-sm">
          {icon}
        </div>
        <div>
          <p className="text-xs font-medium text-slate-600">{label}</p>
          <p className="text-lg font-bold text-slate-900">{value}</p>
        </div>
      </div>
    </div>
  );

  // ========== RAPPORT JOURNALIER ==========
  const renderJournalier = () => {
    const dayAchats = achats.filter(a => a.date === filterDate);
    const totalPoids = dayAchats.reduce((s, a) => s + a.poidsNet, 0);
    const totalMontant = dayAchats.reduce((s, a) => s + a.montantNet, 0);
    const cacaoKg = dayAchats.filter(a => a.produit === 'cacao').reduce((s, a) => s + a.poidsNet, 0);


    return (
      <div ref={printRef} className="bg-white rounded-2xl border shadow-sm p-8 print:shadow-none print:border-0">
        <ReportHeader 
          title="Rapport Journalier des Achats" 
          subtitle={`Date : ${formatDate(filterDate)}`} 
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard label="Nombre d'achats" value={String(dayAchats.length)} icon={<FileText size={18} className="text-blue-600" />} color="bg-blue-50" />
          <StatCard label="Poids total" value={`${Math.round(totalPoids)} kg`} icon={<Package size={18} className="text-emerald-600" />} color="bg-emerald-50" />
          <StatCard label="Cacao" value={`${Math.round(cacaoKg)} kg`} icon={<Package size={18} className="text-amber-600" />} color="bg-amber-50" />
          <StatCard label="Montant total" value={formatFCFA(totalMontant)} icon={<Wallet size={18} className="text-purple-600" />} color="bg-purple-50" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left px-4 py-3 font-semibold text-slate-700 rounded-l-lg">N° Bon</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Producteur</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Produit</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Qualité</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700">Poids net</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700 rounded-r-lg">Montant</th>
              </tr>
            </thead>
            <tbody>
              {dayAchats.map((a, i) => {
                const m = membresStore.getById(a.producteurId);
                return (
                  <tr key={a.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="px-4 py-3 font-mono text-xs">{a.numero}</td>
                    <td className="px-4 py-3 font-medium">{m?.nom} {m?.prenom}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {a.produit === 'cacao' ? 'Cacao' : 'Café'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{a.qualite === 'grade1' ? 'Grade 1' : a.qualite === 'grade2' ? 'Grade 2' : 'Tout-venant'}</td>
                    <td className="px-4 py-3 text-right font-medium">{new Intl.NumberFormat('fr-FR').format(a.poidsNet)} kg</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatFCFA(a.montantNet)}</td>
                  </tr>
                );
              })}
              {dayAchats.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">Aucun achat enregistré pour cette date</td></tr>
              )}
            </tbody>
            {dayAchats.length > 0 && (
              <tfoot>
                <tr className="bg-emerald-100 font-bold">
                  <td colSpan={4} className="px-4 py-3 rounded-l-lg">TOTAL</td>
                  <td className="px-4 py-3 text-right">{Math.round(totalPoids)} kg</td>
                  <td className="px-4 py-3 text-right text-emerald-800 rounded-r-lg">{formatFCFA(totalMontant)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    );
  };

  // ========== RAPPORT CAMPAGNE ==========
  const renderCampagne = () => {
    const campAchats = achats.filter(a => a.campagneId === filterCampagne);
    const campVentes = ventes.filter(v => v.campagneId === filterCampagne);
    const campagne = campagnes.find(c => c.id === filterCampagne);
    
    const totalPoids = campAchats.reduce((s, a) => s + a.poidsNet, 0);
    const totalMontantAchats = campAchats.reduce((s, a) => s + a.montantNet, 0);
    const totalMontantVentes = campVentes.reduce((s, v) => s + v.montantTotal, 0);
    const totalMarge = campVentes.reduce((s, v) => s + v.margeBrute, 0);
    
    const cacaoKg = campAchats.filter(a => a.produit === 'cacao').reduce((s, a) => s + a.poidsNet, 0);
    const cafeKg = campAchats.filter(a => a.produit === 'cafe').reduce((s, a) => s + a.poidsNet, 0);
    
    const producteursActifs = new Set(campAchats.map(a => a.producteurId)).size;

    // Données par mois
    const byMonth: Record<string, { cacao: number; cafe: number; montant: number }> = {};
    campAchats.forEach(a => {
      const m = a.date.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { cacao: 0, cafe: 0, montant: 0 };
      byMonth[m][a.produit] += a.poidsNet;
      byMonth[m].montant += a.montantNet;
    });
    const barData = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, v]) => ({ mois: m, Cacao: Math.round(v.cacao), Café: Math.round(v.cafe) }));

    // Répartition par qualité
    const qualiteData = [
      { name: 'Grade 1', value: campAchats.filter(a => a.qualite === 'grade1').reduce((s, a) => s + a.poidsNet, 0) },
      { name: 'Grade 2', value: campAchats.filter(a => a.qualite === 'grade2').reduce((s, a) => s + a.poidsNet, 0) },
      { name: 'Tout-venant', value: campAchats.filter(a => a.qualite === 'tout-venant').reduce((s, a) => s + a.poidsNet, 0) },
    ].filter(d => d.value > 0);

    // Évolution cumulative
    const cumulativeData = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .reduce((acc, [m, v], i) => {
        const prev = i > 0 ? acc[i - 1].total : 0;
        acc.push({ mois: m, total: prev + v.cacao + v.cafe });
        return acc;
      }, [] as { mois: string; total: number }[]);

    return (
      <div ref={printRef} className="bg-white rounded-2xl border shadow-sm p-8 print:shadow-none print:border-0">
        <ReportHeader 
          title="Rapport de Campagne" 
          subtitle={campagne?.nom || 'Campagne sélectionnée'} 
        />

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
          <StatCard label="Achats" value={String(campAchats.length)} icon={<FileText size={18} className="text-blue-600" />} color="bg-blue-50" />
          <StatCard label="Producteurs" value={String(producteursActifs)} icon={<Users size={18} className="text-teal-600" />} color="bg-teal-50" />
          <StatCard label="Volume total" value={`${Math.round(totalPoids)} kg`} icon={<Package size={18} className="text-emerald-600" />} color="bg-emerald-50" />
          <StatCard label="Cacao" value={`${Math.round(cacaoKg)} kg`} icon={<Package size={18} className="text-amber-600" />} color="bg-amber-50" />
          <StatCard label="Café" value={`${Math.round(cafeKg)} kg`} icon={<Package size={18} className="text-green-600" />} color="bg-green-50" />
          <StatCard label="Marge brute" value={formatFCFA(totalMarge)} icon={<TrendingUp size={18} className="text-purple-600" />} color="bg-purple-50" />
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 print:hidden">
          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Achats mensuels (kg)</h4>
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                  <Bar dataKey="Cacao" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Café" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>

          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Répartition par qualité</h4>
            {qualiteData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie 
                    data={qualiteData} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius={80}
                    label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  >
                    {qualiteData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${new Intl.NumberFormat('fr-FR').format(Number(v))} kg`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>
        </div>

        {/* Évolution cumulative */}
        <div className="bg-slate-50 rounded-xl p-5 mb-8 print:hidden">
          <h4 className="text-sm font-semibold text-slate-700 mb-4">Évolution cumulative des achats</h4>
          {cumulativeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={cumulativeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(v) => `${new Intl.NumberFormat('fr-FR').format(Number(v))} kg`} />
                <Area type="monotone" dataKey="total" stroke="#059669" fill="#059669" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400">Aucune donnée</div>
          )}
        </div>

        {/* Résumé financier */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl p-6 border border-emerald-200">
          <h4 className="text-sm font-semibold text-emerald-800 mb-4">Résumé financier</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-xs text-slate-500">Total achats</p>
              <p className="text-xl font-bold text-red-600">{formatFCFA(totalMontantAchats)}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-xs text-slate-500">Total ventes</p>
              <p className="text-xl font-bold text-green-600">{formatFCFA(totalMontantVentes)}</p>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <p className="text-xs text-slate-500">Marge brute</p>
              <p className={`text-xl font-bold ${totalMarge >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatFCFA(totalMarge)}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ========== RAPPORT PRODUCTEUR ==========
  const renderProducteur = () => {
    const m = membresStore.getById(filterProducteur);
    const prodAchats = achats.filter(a => a.producteurId === filterProducteur);
    const totalPoids = prodAchats.reduce((s, a) => s + a.poidsNet, 0);
    const totalMontant = prodAchats.reduce((s, a) => s + a.montantNet, 0);

    // Par produit
    const byProduit = [
      { name: 'Cacao', value: prodAchats.filter(a => a.produit === 'cacao').reduce((s, a) => s + a.poidsNet, 0) },
      { name: 'Café', value: prodAchats.filter(a => a.produit === 'cafe').reduce((s, a) => s + a.poidsNet, 0) },
    ].filter(d => d.value > 0);

    // Évolution mensuelle
    const byMonth: Record<string, number> = {};
    prodAchats.forEach(a => {
      const month = a.date.slice(0, 7);
      byMonth[month] = (byMonth[month] || 0) + a.poidsNet;
    });
    const lineData = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, v]) => ({ mois: m, kg: Math.round(v) }));

    if (!filterProducteur) {
      return (
        <div className="bg-white rounded-2xl border shadow-sm p-8 text-center">
          <Users size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-semibold text-slate-700 mb-2">Sélectionnez un producteur</h3>
          <p className="text-slate-500">Choisissez un producteur dans la liste ci-dessus pour générer son rapport détaillé.</p>
        </div>
      );
    }

    return (
      <div ref={printRef} className="bg-white rounded-2xl border shadow-sm p-8 print:shadow-none print:border-0">
        <ReportHeader 
          title="Fiche Producteur" 
          subtitle={m ? `${m.nom} ${m.prenom} — N° ${m.numero}` : 'Producteur'} 
        />

        {/* Infos producteur */}
        {m && (
          <div className="bg-slate-50 rounded-xl p-5 mb-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Carte CCC</p>
                <p className="font-medium">{m.carteProducteurCCC}</p>
              </div>
              <div>
                <p className="text-slate-500">Village</p>
                <p className="font-medium">{m.village}</p>
              </div>
              <div>
                <p className="text-slate-500">Contact</p>
                <p className="font-medium">{m.contact}</p>
              </div>
              <div>
                <p className="text-slate-500">Superficie</p>
                <p className="font-medium">{m.superficieTotale} ha ({m.nombreParcelles} parcelles)</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard label="Total livré" value={`${Math.round(totalPoids)} kg`} icon={<Package size={18} className="text-emerald-600" />} color="bg-emerald-50" />
          <StatCard label="Total perçu" value={formatFCFA(totalMontant)} icon={<Wallet size={18} className="text-blue-600" />} color="bg-blue-50" />
          <StatCard label="Livraisons" value={String(prodAchats.length)} icon={<FileText size={18} className="text-purple-600" />} color="bg-purple-50" />
          <StatCard label="Moyenne/livraison" value={prodAchats.length > 0 ? `${Math.round(totalPoids / prodAchats.length)} kg` : '0 kg'} icon={<TrendingUp size={18} className="text-teal-600" />} color="bg-teal-50" />
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 print:hidden">
          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Évolution des livraisons</h4>
            {lineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip formatter={(v) => `${v} kg`} />
                  <Line type="monotone" dataKey="kg" stroke="#059669" strokeWidth={2} dot={{ fill: '#059669' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>

          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Répartition par produit</h4>
            {byProduit.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie 
                    data={byProduit} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius={70}
                    label
                  >
                    {byProduit.map((_, i) => <Cell key={i} fill={i === 0 ? '#d97706' : '#059669'} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${new Intl.NumberFormat('fr-FR').format(Number(v))} kg`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>
        </div>

        {/* Historique */}
        <div className="overflow-x-auto">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Historique des livraisons</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left px-4 py-3 font-semibold text-slate-700 rounded-l-lg">N° Bon</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Produit</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Qualité</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700">Poids net</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700 rounded-r-lg">Montant</th>
              </tr>
            </thead>
            <tbody>
              {prodAchats.sort((a, b) => b.date.localeCompare(a.date)).map((a, i) => (
                <tr key={a.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-4 py-3 font-mono text-xs">{a.numero}</td>
                  <td className="px-4 py-3">{formatDate(a.date)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {a.produit === 'cacao' ? 'Cacao' : 'Café'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{a.qualite === 'grade1' ? 'G1' : a.qualite === 'grade2' ? 'G2' : 'TV'}</td>
                  <td className="px-4 py-3 text-right font-medium">{a.poidsNet} kg</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">{formatFCFA(a.montantNet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ========== RAPPORT FINANCIER ==========
  const renderFinancier = () => {
    const filteredOps = caisseOps.filter(o => o.date >= filterDateDebut && o.date <= filterDateFin);
    const totalRecettes = filteredOps.filter(o => o.type === 'recette').reduce((s, o) => s + o.montant, 0);
    const totalDepenses = filteredOps.filter(o => o.type === 'depense').reduce((s, o) => s + o.montant, 0);
    const solde = totalRecettes - totalDepenses;

    // Par catégorie
    const catMap = new Map<string, { recettes: number; depenses: number }>();
    filteredOps.forEach(o => {
      if (!catMap.has(o.categorie)) catMap.set(o.categorie, { recettes: 0, depenses: 0 });
      const e = catMap.get(o.categorie)!;
      if (o.type === 'recette') e.recettes += o.montant; else e.depenses += o.montant;
    });

    const pieData = Array.from(catMap.entries()).map(([name, v]) => ({ name, value: v.recettes + v.depenses }));

    // Évolution
    const byMonth: Record<string, { recettes: number; depenses: number }> = {};
    filteredOps.forEach(o => {
      const m = o.date.slice(0, 7);
      if (!byMonth[m]) byMonth[m] = { recettes: 0, depenses: 0 };
      if (o.type === 'recette') byMonth[m].recettes += o.montant;
      else byMonth[m].depenses += o.montant;
    });
    const lineData = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([m, v]) => ({ mois: m, Recettes: v.recettes, Dépenses: v.depenses }));

    return (
      <div ref={printRef} className="bg-white rounded-2xl border shadow-sm p-8 print:shadow-none print:border-0">
        <ReportHeader 
          title="Rapport Financier" 
          subtitle={`Période : ${formatDate(filterDateDebut)} au ${formatDate(filterDateFin)}`} 
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-green-50 rounded-xl p-5 border border-green-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <TrendingUp size={24} className="text-green-600" />
              </div>
              <div>
                <p className="text-sm text-green-600">Total Recettes</p>
                <p className="text-2xl font-bold text-green-700">{formatFCFA(totalRecettes)}</p>
              </div>
            </div>
          </div>
          <div className="bg-red-50 rounded-xl p-5 border border-red-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <TrendingUp size={24} className="text-red-600 rotate-180" />
              </div>
              <div>
                <p className="text-sm text-red-600">Total Dépenses</p>
                <p className="text-2xl font-bold text-red-700">{formatFCFA(totalDepenses)}</p>
              </div>
            </div>
          </div>
          <div className={`rounded-xl p-5 border ${solde >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${solde >= 0 ? 'bg-emerald-100' : 'bg-red-100'}`}>
                <Wallet size={24} className={solde >= 0 ? 'text-emerald-600' : 'text-red-600'} />
              </div>
              <div>
                <p className={`text-sm ${solde >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>Solde</p>
                <p className={`text-2xl font-bold ${solde >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{formatFCFA(solde)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 print:hidden">
          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Évolution mensuelle</h4>
            {lineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip formatter={(v) => formatFCFA(Number(v))} />
                  <Bar dataKey="Recettes" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Dépenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>

          <div className="bg-slate-50 rounded-xl p-5">
            <h4 className="text-sm font-semibold text-slate-700 mb-4">Répartition par catégorie</h4>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie 
                    data={pieData} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    outerRadius={80}
                    label={({ name }) => name}
                  >
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatFCFA(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-slate-400">Aucune donnée</div>
            )}
          </div>
        </div>

        {/* Détail par catégorie */}
        <div className="overflow-x-auto">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Détail par catégorie</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left px-4 py-3 font-semibold text-slate-700 rounded-l-lg">Catégorie</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700">Recettes</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700 rounded-r-lg">Dépenses</th>
              </tr>
            </thead>
            <tbody>
              {Array.from(catMap.entries()).map(([cat, v], i) => (
                <tr key={cat} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-4 py-3 font-medium">{cat}</td>
                  <td className="px-4 py-3 text-right text-green-700">{v.recettes > 0 ? formatFCFA(v.recettes) : '—'}</td>
                  <td className="px-4 py-3 text-right text-red-700">{v.depenses > 0 ? formatFCFA(v.depenses) : '—'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-200 font-bold">
                <td className="px-4 py-3 rounded-l-lg">TOTAL</td>
                <td className="px-4 py-3 text-right text-green-700">{formatFCFA(totalRecettes)}</td>
                <td className="px-4 py-3 text-right text-red-700 rounded-r-lg">{formatFCFA(totalDepenses)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  };

  // ========== RAPPORT STOCKS ==========
  const renderStocks = () => {
    const entrees = mouvements.filter(m => m.type === 'entree').reduce((s, m) => s + m.quantite, 0);
    const sorties = mouvements.filter(m => m.type === 'sortie').reduce((s, m) => s + m.quantite, 0);
    const pertes = mouvements.filter(m => m.type === 'perte').reduce((s, m) => s + m.quantite, 0);
    const stock = entrees - sorties - pertes;

    // Par produit
    const stockCacao = mouvements.filter(m => m.produit === 'cacao').reduce((s, m) => {
      if (m.type === 'entree') return s + m.quantite;
      return s - m.quantite;
    }, 0);
    const stockCafe = mouvements.filter(m => m.produit === 'cafe').reduce((s, m) => {
      if (m.type === 'entree') return s + m.quantite;
      return s - m.quantite;
    }, 0);

    return (
      <div ref={printRef} className="bg-white rounded-2xl border shadow-sm p-8 print:shadow-none print:border-0">
        <ReportHeader title="Rapport des Stocks" subtitle="État actuel et mouvements" />

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <StatCard label="Stock total" value={`${Math.round(stock)} kg`} icon={<Package size={18} className="text-emerald-600" />} color="bg-emerald-50" />
          <StatCard label="Cacao" value={`${Math.round(stockCacao)} kg`} icon={<Package size={18} className="text-amber-600" />} color="bg-amber-50" />
          <StatCard label="Café" value={`${Math.round(stockCafe)} kg`} icon={<Package size={18} className="text-green-600" />} color="bg-green-50" />
          <StatCard label="Entrées" value={`${Math.round(entrees)} kg`} icon={<TrendingUp size={18} className="text-blue-600" />} color="bg-blue-50" />
          <StatCard label="Sorties" value={`${Math.round(sorties)} kg`} icon={<TrendingUp size={18} className="text-red-600 rotate-180" />} color="bg-red-50" />
        </div>

        <div className="overflow-x-auto">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Derniers mouvements</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left px-4 py-3 font-semibold text-slate-700 rounded-l-lg">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Type</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Produit</th>
                <th className="text-right px-4 py-3 font-semibold text-slate-700">Quantité</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700">Motif</th>
                <th className="text-left px-4 py-3 font-semibold text-slate-700 rounded-r-lg">Référence</th>
              </tr>
            </thead>
            <tbody>
              {mouvements.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20).map((m, i) => (
                <tr key={m.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-4 py-3">{formatDate(m.date)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      m.type === 'entree' ? 'bg-green-100 text-green-800' :
                      m.type === 'sortie' ? 'bg-blue-100 text-blue-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {m.type === 'entree' ? 'Entrée' : m.type === 'sortie' ? 'Sortie' : 'Perte'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${m.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {m.produit === 'cacao' ? 'Cacao' : 'Café'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{Math.round(m.quantite)} kg</td>
                  <td className="px-4 py-3 text-slate-500">{m.motif}</td>
                  <td className="px-4 py-3 font-mono text-xs">{m.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Navigation des rapports
  const reportTabs = [
    { id: 'campagne' as const, label: 'Campagne', icon: <Calendar size={16} /> },
    { id: 'journalier' as const, label: 'Journalier', icon: <FileText size={16} /> },
    { id: 'producteur' as const, label: 'Producteur', icon: <Users size={16} /> },
    { id: 'financier' as const, label: 'Financier', icon: <Wallet size={16} /> },
    { id: 'stocks' as const, label: 'Stocks', icon: <Package size={16} /> },
  ];

  return (
    <div className="space-y-6">
      {/* Barre d'outils */}
      <div className="bg-white rounded-2xl border shadow-sm p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Onglets */}
          <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
            {reportTabs.map(t => (
              <button
                key={t.id}
                onClick={() => setReportType(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                  reportType === t.id 
                    ? 'bg-white shadow text-emerald-700' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {t.icon} 
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1" />

          {/* Filtres contextuels */}
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={16} className="text-slate-400" />
            
            {reportType === 'journalier' && (
              <input 
                type="date" 
                value={filterDate} 
                onChange={e => setFilterDate(e.target.value)} 
                className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" 
              />
            )}
            
            {reportType === 'campagne' && (
              <select 
                value={filterCampagne} 
                onChange={e => setFilterCampagne(e.target.value)} 
                className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {campagnes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            )}
            
            {reportType === 'producteur' && (
              <select 
                value={filterProducteur} 
                onChange={e => setFilterProducteur(e.target.value)} 
                className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 min-w-[200px]"
              >
                <option value="">— Sélectionner un producteur —</option>
                {membres.filter(m => m.actif).map(m => (
                  <option key={m.id} value={m.id}>{m.nom} {m.prenom} ({m.numero})</option>
                ))}
              </select>
            )}
            
            {reportType === 'financier' && (
              <>
                <input 
                  type="date" 
                  value={filterDateDebut} 
                  onChange={e => setFilterDateDebut(e.target.value)} 
                  className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" 
                />
                <ChevronRight size={16} className="text-slate-400" />
                <input 
                  type="date" 
                  value={filterDateFin} 
                  onChange={e => setFilterDateFin(e.target.value)} 
                  className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500" 
                />
              </>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button 
              onClick={handleExport} 
              className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              <Download size={16} /> Export
            </button>
            <button 
              onClick={handlePrint} 
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition print:hidden"
            >
              <Printer size={16} /> Imprimer
            </button>
          </div>
        </div>
      </div>

      {/* Contenu du rapport */}
      {reportType === 'journalier' && renderJournalier()}
      {reportType === 'campagne' && renderCampagne()}
      {reportType === 'producteur' && renderProducteur()}
      {reportType === 'financier' && renderFinancier()}
      {reportType === 'stocks' && renderStocks()}
    </div>
  );
}
