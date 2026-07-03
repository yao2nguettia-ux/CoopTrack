import { useState } from 'react';
import { Plus, Search, X, AlertTriangle, ArrowUpRight, ArrowDownRight, Wallet, CreditCard } from 'lucide-react';
import { User, OperationType } from '../types';
import { caisseStore, avancesStore, membresStore, cooperativesStore, generateId, canCreate, logAudit } from '../store';

interface Props { user: User; }

function formatFCFA(n: number) { return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA'; }

export default function CaissePage({ user }: Props) {
  const coopId = user.cooperativeId;
  const coop = cooperativesStore.getById(coopId)!;
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showAvanceForm, setShowAvanceForm] = useState(false);
  const [tab, setTab] = useState<'operations' | 'avances'>('operations');

  const operations = caisseStore.getByCooperative(coopId);
  const avances = avancesStore.getByCooperative(coopId);
  const membres = membresStore.getByCooperative(coopId).filter(m => m.actif);

  const canAdd = canCreate(user.role, 'caisse');

  const totalRecettes = operations.filter(o => o.type === 'recette').reduce((s, o) => s + o.montant, 0);
  const totalDepenses = operations.filter(o => o.type === 'depense').reduce((s, o) => s + o.montant, 0);
  const solde = totalRecettes - totalDepenses;
  const isLow = solde < coop.seuilCaisseMin;

  // Form state
  const [fType, setFType] = useState<OperationType>('recette');
  const [fCategorie, setFCategorie] = useState('');
  const [fDescription, setFDescription] = useState('');
  const [fMontant, setFMontant] = useState(0);
  const [fReference, setFReference] = useState('');

  // Avance form state
  const [aProducteurId, setAProducteurId] = useState('');
  const [aMontant, setAMontant] = useState(0);
  const [aMotif, setAMotif] = useState('');

  const filteredOps = operations
    .filter(o => `${o.categorie} ${o.description} ${o.reference}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleSaveOp = () => {
    if (fMontant <= 0 || !fCategorie) return;
    caisseStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: new Date().toISOString().slice(0, 10),
      type: fType,
      categorie: fCategorie,
      description: fDescription,
      montant: fMontant,
      reference: fReference,
      agent: `${user.prenom} ${user.nom}`,
      createdAt: new Date().toISOString()
    });
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, `Opération caisse ${fType}`, `${fCategorie} — ${formatFCFA(fMontant)}`);
    setShowForm(false);
    setFMontant(0);
    setFCategorie('');
    setFDescription('');
    setFReference('');
  };

  const handleSaveAvance = () => {
    if (aMontant <= 0 || !aProducteurId) return;
    avancesStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: new Date().toISOString().slice(0, 10),
      producteurId: aProducteurId,
      montant: aMontant,
      montantRembourse: 0,
      solde: aMontant,
      statut: 'en_cours',
      motif: aMotif,
      createdAt: new Date().toISOString()
    });
    // Record as expense
    caisseStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: new Date().toISOString().slice(0, 10),
      type: 'depense',
      categorie: 'Avance producteur',
      description: `Avance — ${membresStore.getById(aProducteurId)?.nom || ''} ${membresStore.getById(aProducteurId)?.prenom || ''}`,
      montant: aMontant,
      reference: '',
      agent: `${user.prenom} ${user.nom}`,
      createdAt: new Date().toISOString()
    });
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Avance consentie', `${formatFCFA(aMontant)} à ${membresStore.getById(aProducteurId)?.nom || ''}`);
    setShowAvanceForm(false);
    setAMontant(0);
    setAMotif('');
    setAProducteurId('');
  };

  return (
    <div className="space-y-6">
      {/* Alert */}
      {isLow && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <AlertTriangle size={18} className="text-red-500" />
          <span className="text-sm text-red-700">Solde de caisse ({formatFCFA(solde)}) sous le seuil minimal ({formatFCFA(coop.seuilCaisseMin)})</span>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><ArrowUpRight size={18} className="text-green-600" /></div>
            <p className="text-sm text-gray-500">Total recettes</p>
          </div>
          <p className="text-xl font-bold text-green-700">{formatFCFA(totalRecettes)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><ArrowDownRight size={18} className="text-red-600" /></div>
            <p className="text-sm text-gray-500">Total dépenses</p>
          </div>
          <p className="text-xl font-bold text-red-700">{formatFCFA(totalDepenses)}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isLow ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className="flex items-center gap-3 mb-2">
            <div className={`w-10 h-10 ${isLow ? 'bg-red-200' : 'bg-emerald-200'} rounded-lg flex items-center justify-center`}><Wallet size={18} className={isLow ? 'text-red-700' : 'text-emerald-700'} /></div>
            <p className="text-sm text-gray-500">Solde de caisse</p>
          </div>
          <p className={`text-xl font-bold ${isLow ? 'text-red-700' : 'text-emerald-700'}`}>{formatFCFA(solde)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        <button onClick={() => setTab('operations')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${tab === 'operations' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>
          Opérations
        </button>
        <button onClick={() => setTab('avances')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${tab === 'avances' ? 'bg-white shadow text-gray-800' : 'text-gray-500'}`}>
          Avances producteurs
        </button>
      </div>

      {tab === 'operations' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            {canAdd && (
              <button onClick={() => setShowForm(true)} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                <Plus size={16} /> Nouvelle opération
              </button>
            )}
          </div>

          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Catégorie</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Description</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Agent</th>
                </tr>
              </thead>
              <tbody>
                {filteredOps.map(o => (
                  <tr key={o.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">{o.date}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${o.type === 'recette' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {o.type === 'recette' ? 'Recette' : 'Dépense'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{o.categorie}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-500">{o.description}</td>
                    <td className={`px-4 py-3 text-right font-medium ${o.type === 'recette' ? 'text-green-700' : 'text-red-700'}`}>
                      {o.type === 'recette' ? '+' : '-'} {formatFCFA(o.montant)}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-500">{o.agent}</td>
                  </tr>
                ))}
                {filteredOps.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Aucune opération</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'avances' && (
        <>
          <div className="flex justify-end">
            {canAdd && (
              <button onClick={() => setShowAvanceForm(true)} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                <CreditCard size={16} /> Nouvelle avance
              </button>
            )}
          </div>
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Producteur</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Remboursé</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Solde dû</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Motif</th>
                </tr>
              </thead>
              <tbody>
                {avances.sort((a, b) => b.date.localeCompare(a.date)).map(a => {
                  const m = membresStore.getById(a.producteurId);
                  return (
                    <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3">{a.date}</td>
                      <td className="px-4 py-3">{m ? `${m.nom} ${m.prenom}` : '—'}</td>
                      <td className="px-4 py-3 text-right">{formatFCFA(a.montant)}</td>
                      <td className="px-4 py-3 text-right text-green-700">{formatFCFA(a.montantRembourse)}</td>
                      <td className="px-4 py-3 text-right font-medium">{formatFCFA(a.solde)}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.statut === 'rembourse' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                          {a.statut === 'rembourse' ? 'Remboursé' : 'En cours'}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-gray-500">{a.motif}</td>
                    </tr>
                  );
                })}
                {avances.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Aucune avance</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Operation form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Nouvelle opération</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                <select value={fType} onChange={e => setFType(e.target.value as OperationType)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="recette">Recette</option>
                  <option value="depense">Dépense</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Catégorie *</label>
                <input value={fCategorie} onChange={e => setFCategorie(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" placeholder="Ex: Vente produit, Fonctionnement..." />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <input value={fDescription} onChange={e => setFDescription(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Montant (FCFA) *</label>
                <input type="number" min={1} value={fMontant} onChange={e => setFMontant(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Référence</label>
                <input value={fReference} onChange={e => setFReference(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={handleSaveOp} disabled={fMontant <= 0 || !fCategorie} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Avance form */}
      {showAvanceForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Nouvelle avance producteur</h3>
              <button onClick={() => setShowAvanceForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Producteur *</label>
                <select value={aProducteurId} onChange={e => setAProducteurId(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">-- Sélectionner --</option>
                  {membres.map(m => <option key={m.id} value={m.id}>{m.nom} {m.prenom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Montant (FCFA) *</label>
                <input type="number" min={1} value={aMontant} onChange={e => setAMontant(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Motif</label>
                <input value={aMotif} onChange={e => setAMotif(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAvanceForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={handleSaveAvance} disabled={aMontant <= 0 || !aProducteurId} className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50">
                Enregistrer l'avance
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
