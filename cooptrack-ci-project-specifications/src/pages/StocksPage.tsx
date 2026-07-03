import { useState } from 'react';
import { Plus, X, Package, ArrowUpRight, ArrowDownRight, AlertTriangle } from 'lucide-react';
import { User, MouvementType, Produit, Qualite } from '../types';
import { mouvementsStore, campagnesStore, cooperativesStore, generateId, canCreate, logAudit } from '../store';

interface Props { user: User; }

export default function StocksPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const coop = cooperativesStore.getById(coopId)!;
  const campagnes = campagnesStore.getByCooperative(coopId);
  const activeCampagne = campagnes.find(c => c.active);
  const mouvements = mouvementsStore.getByCooperative(coopId);
  const [showForm, setShowForm] = useState(false);
  const [filterProduit, setFilterProduit] = useState('');

  const canAdd = canCreate(user.role, 'stocks');

  // Form state
  const [fType, setFType] = useState<MouvementType>('entree');
  const [fProduit, setFProduit] = useState<Produit>('cacao');
  const [fQualite, setFQualite] = useState<Qualite>('grade1');
  const [fCampagneId, setFCampagneId] = useState(activeCampagne?.id || '');
  const [fQuantite, setFQuantite] = useState(0);
  const [fMotif, setFMotif] = useState('');
  const [fReference, setFReference] = useState('');

  // Stock calculation by product + qualite
  type StockKey = string;
  const stockMap = new Map<StockKey, { produit: Produit; qualite: Qualite; entrees: number; sorties: number }>();
  mouvements.forEach(m => {
    const key = `${m.produit}-${m.qualite}`;
    if (!stockMap.has(key)) stockMap.set(key, { produit: m.produit, qualite: m.qualite, entrees: 0, sorties: 0 });
    const entry = stockMap.get(key)!;
    if (m.type === 'entree' || m.type === 'ajustement') entry.entrees += m.quantite;
    else entry.sorties += m.quantite;
  });

  const stockSummary = Array.from(stockMap.values())
    .filter(s => !filterProduit || s.produit === filterProduit)
    .map(s => ({ ...s, disponible: s.entrees - s.sorties }));

  const totalDisponible = stockSummary.reduce((s, e) => s + e.disponible, 0);
  const isLow = totalDisponible < coop.seuilStockMin;

  const filteredMouvements = mouvements
    .filter(m => !filterProduit || m.produit === filterProduit)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 50);

  const handleSave = () => {
    if (fQuantite <= 0) return;
    mouvementsStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: new Date().toISOString().slice(0, 10),
      type: fType,
      produit: fProduit,
      qualite: fQualite,
      campagneId: fCampagneId,
      quantite: fQuantite,
      reference: fReference,
      motif: fMotif,
      createdAt: new Date().toISOString()
    });
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Mouvement stock', `${fType} ${fQuantite} kg ${fProduit}`);
    setShowForm(false);
    setFQuantite(0);
    setFMotif('');
    setFReference('');
  };

  const typeLabel = (t: string) => {
    switch (t) {
      case 'entree': return 'Entrée';
      case 'sortie': return 'Sortie';
      case 'perte': return 'Perte';
      case 'ajustement': return 'Ajustement';
      default: return t;
    }
  };

  return (
    <div className="space-y-6">
      {/* Alert */}
      {isLow && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-2">
          <AlertTriangle size={18} className="text-red-500" />
          <span className="text-sm text-red-700">Stock disponible ({Math.round(totalDisponible)} kg) sous le seuil minimal ({coop.seuilStockMin} kg)</span>
        </div>
      )}

      {/* Stock summary cards */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-sm font-semibold text-gray-700">Résumé des stocks</h3>
        <div className="flex gap-2">
          <select value={filterProduit} onChange={e => setFilterProduit(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none">
            <option value="">Tous produits</option>
            <option value="cacao">Cacao</option>
            <option value="cafe">Café</option>
          </select>
          {canAdd && (
            <button onClick={() => setShowForm(true)} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Plus size={16} /> Mouvement
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stockSummary.map((s, i) => (
          <div key={i} className="bg-white rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                {s.produit === 'cacao' ? 'Cacao' : 'Café'}
              </span>
              <span className="text-xs text-gray-500">{s.qualite === 'grade1' ? 'Grade 1' : s.qualite === 'grade2' ? 'Grade 2' : 'Tout-venant'}</span>
            </div>
            <p className="text-2xl font-bold text-gray-800">{new Intl.NumberFormat('fr-FR').format(Math.round(s.disponible))} <span className="text-sm font-normal text-gray-500">kg</span></p>
            <div className="flex gap-4 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><ArrowUpRight size={12} className="text-green-500" /> {Math.round(s.entrees)} kg</span>
              <span className="flex items-center gap-1"><ArrowDownRight size={12} className="text-red-500" /> {Math.round(s.sorties)} kg</span>
            </div>
          </div>
        ))}
        {stockSummary.length === 0 && (
          <div className="col-span-full text-center py-8 text-gray-400 text-sm">Aucun stock enregistré</div>
        )}
      </div>

      {/* Total */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center gap-3">
        <Package size={20} className="text-emerald-600" />
        <span className="text-sm font-medium text-emerald-800">
          Stock total disponible : {new Intl.NumberFormat('fr-FR').format(Math.round(totalDisponible))} kg
        </span>
      </div>

      {/* Mouvements history */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Derniers mouvements</h3>
        <div className="bg-white rounded-xl border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Produit</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Quantité</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Motif</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Référence</th>
              </tr>
            </thead>
            <tbody>
              {filteredMouvements.map(m => (
                <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">{m.date}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      m.type === 'entree' ? 'bg-green-100 text-green-800' :
                      m.type === 'sortie' ? 'bg-blue-100 text-blue-800' :
                      m.type === 'perte' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {typeLabel(m.type)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{m.produit === 'cacao' ? 'Cacao' : 'Café'} ({m.qualite})</td>
                  <td className="px-4 py-3 text-right font-medium">{new Intl.NumberFormat('fr-FR').format(m.quantite)} kg</td>
                  <td className="px-4 py-3 hidden md:table-cell text-gray-500">{m.motif}</td>
                  <td className="px-4 py-3 hidden md:table-cell font-mono text-xs">{m.reference}</td>
                </tr>
              ))}
              {filteredMouvements.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Aucun mouvement</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Nouveau mouvement de stock</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Type de mouvement</label>
                <select value={fType} onChange={e => setFType(e.target.value as MouvementType)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="entree">Entrée</option>
                  <option value="sortie">Sortie</option>
                  <option value="perte">Perte</option>
                  <option value="ajustement">Ajustement</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Produit</label>
                  <select value={fProduit} onChange={e => setFProduit(e.target.value as Produit)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value="cacao">Cacao</option>
                    <option value="cafe">Café</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Qualité</label>
                  <select value={fQualite} onChange={e => setFQualite(e.target.value as Qualite)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value="grade1">Grade 1</option>
                    <option value="grade2">Grade 2</option>
                    <option value="tout-venant">Tout-venant</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Campagne</label>
                <select value={fCampagneId} onChange={e => setFCampagneId(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  {campagnes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Quantité (kg) *</label>
                <input type="number" min={0} step={0.1} value={fQuantite} onChange={e => setFQuantite(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Motif</label>
                <input value={fMotif} onChange={e => setFMotif(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Référence</label>
                <input value={fReference} onChange={e => setFReference(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={handleSave} disabled={fQuantite <= 0} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
