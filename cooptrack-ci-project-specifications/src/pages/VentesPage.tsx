import { useState } from 'react';
import { Plus, Search, X, Eye } from 'lucide-react';
import { User, Produit, Qualite, VenteStatus, Vente } from '../types';
import { ventesStore, achatsStore, mouvementsStore, caisseStore, campagnesStore, generateId, generateNumero, canCreate, logAudit } from '../store';

interface Props { user: User; }

function formatFCFA(n: number) { return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA'; }

export default function VentesPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<Vente | null>(null);

  const campagnes = campagnesStore.getByCooperative(coopId);
  const activeCampagne = campagnes.find(c => c.active);
  const allVentes = ventesStore.getByCooperative(coopId);
  const allAchats = achatsStore.getByCooperative(coopId).filter(a => a.statut === 'valide');
  const canAdd = canCreate(user.role, 'ventes');

  // Form
  const [fAcheteur, setFAcheteur] = useState('');
  const [fProduit, setFProduit] = useState<Produit>('cacao');
  const [fQualite, setFQualite] = useState<Qualite>('grade1');
  const [fCampagneId, setFCampagneId] = useState(activeCampagne?.id || '');
  const [fQuantite, setFQuantite] = useState(0);
  const [fPrixVenteKg, setFPrixVenteKg] = useState(0);

  // Calculate cost
  const relevantAchats = allAchats.filter(a => a.produit === fProduit && a.qualite === fQualite);
  const totalPoidsAchats = relevantAchats.reduce((s, a) => s + a.poidsNet, 0);
  const totalCoutAchats = relevantAchats.reduce((s, a) => s + a.montantBrut, 0);
  const coutMoyen = totalPoidsAchats > 0 ? totalCoutAchats / totalPoidsAchats : 0;
  const montantTotal = fQuantite * fPrixVenteKg;
  const margeBrute = (fPrixVenteKg - coutMoyen) * fQuantite;

  const filtered = allVentes
    .filter(v => `${v.numero} ${v.acheteur} ${v.produit}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  const handleSave = () => {
    if (!fAcheteur || fQuantite <= 0 || fPrixVenteKg <= 0) return;
    const numero = generateNumero('VTE');
    const vente: Vente = {
      id: generateId(),
      cooperativeId: coopId,
      numero,
      date: new Date().toISOString().slice(0, 10),
      acheteur: fAcheteur,
      produit: fProduit,
      qualite: fQualite,
      campagneId: fCampagneId,
      quantite: fQuantite,
      prixVenteKg: fPrixVenteKg,
      montantTotal,
      coutAchatMoyen: Math.round(coutMoyen),
      margeBrute: Math.round(margeBrute),
      statut: 'en_cours',
      createdAt: new Date().toISOString()
    };
    ventesStore.save(vente);

    // Stock sortie
    mouvementsStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: vente.date,
      type: 'sortie',
      produit: fProduit,
      qualite: fQualite,
      campagneId: fCampagneId,
      quantite: fQuantite,
      reference: numero,
      motif: `Vente — ${fAcheteur}`,
      createdAt: new Date().toISOString()
    });

    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Vente enregistrée', `${numero} — ${fQuantite} kg à ${fAcheteur}`);
    setShowForm(false);
    setFAcheteur('');
    setFQuantite(0);
    setFPrixVenteKg(0);
  };

  const updateStatus = (v: Vente, statut: VenteStatus) => {
    v.statut = statut;
    ventesStore.save(v);
    if (statut === 'payee') {
      caisseStore.save({
        id: generateId(),
        cooperativeId: coopId,
        date: new Date().toISOString().slice(0, 10),
        type: 'recette',
        categorie: 'Vente produit',
        description: `Paiement vente ${v.numero} — ${v.acheteur}`,
        montant: v.montantTotal,
        reference: v.numero,
        agent: `${user.prenom} ${user.nom}`,
        createdAt: new Date().toISOString()
      });
    }
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, `Vente ${statut}`, v.numero);
  };

  const statusLabel = (s: string) => {
    switch (s) {
      case 'en_cours': return { text: 'En cours', class: 'bg-yellow-100 text-yellow-800' };
      case 'livree': return { text: 'Livrée', class: 'bg-blue-100 text-blue-800' };
      case 'payee': return { text: 'Payée', class: 'bg-green-100 text-green-800' };
      default: return { text: s, class: 'bg-gray-100 text-gray-800' };
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        {canAdd && (
          <button onClick={() => setShowForm(true)} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Plus size={16} /> Nouvelle vente
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="text-left px-4 py-3 font-medium text-gray-600">N° Bon</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Acheteur</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Produit</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Quantité</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Montant</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600 hidden lg:table-cell">Marge</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(v => {
              const st = statusLabel(v.statut);
              return (
                <tr key={v.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-xs">{v.numero}</td>
                  <td className="px-4 py-3">{v.date}</td>
                  <td className="px-4 py-3">{v.acheteur}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${v.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {v.produit === 'cacao' ? 'Cacao' : 'Café'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right hidden md:table-cell">{new Intl.NumberFormat('fr-FR').format(v.quantite)} kg</td>
                  <td className="px-4 py-3 text-right font-medium">{formatFCFA(v.montantTotal)}</td>
                  <td className={`px-4 py-3 text-right hidden lg:table-cell font-medium ${v.margeBrute >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatFCFA(v.margeBrute)}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${st.class}`}>{st.text}</span></td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setShowDetail(v)} className="p-1.5 text-gray-400 hover:text-blue-600"><Eye size={16} /></button>
                      {v.statut === 'en_cours' && canAdd && (
                        <button onClick={() => updateStatus(v, 'livree')} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200">Livrée</button>
                      )}
                      {v.statut === 'livree' && canAdd && (
                        <button onClick={() => updateStatus(v, 'payee')} className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200">Payée</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Aucune vente</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Vente {showDetail.numero}</h3>
              <button onClick={() => setShowDetail(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">Date :</span> {showDetail.date}</p>
              <p><span className="text-gray-500">Acheteur :</span> {showDetail.acheteur}</p>
              <p><span className="text-gray-500">Produit :</span> {showDetail.produit === 'cacao' ? 'Cacao' : 'Café'} ({showDetail.qualite})</p>
              <p><span className="text-gray-500">Quantité :</span> {new Intl.NumberFormat('fr-FR').format(showDetail.quantite)} kg</p>
              <p><span className="text-gray-500">Prix vente/kg :</span> {formatFCFA(showDetail.prixVenteKg)}</p>
              <p><span className="text-gray-500">Montant total :</span> {formatFCFA(showDetail.montantTotal)}</p>
              <hr />
              <p><span className="text-gray-500">Coût achat moyen :</span> {formatFCFA(showDetail.coutAchatMoyen)}/kg</p>
              <p className={`font-bold ${showDetail.margeBrute >= 0 ? 'text-green-700' : 'text-red-700'}`}>Marge brute : {formatFCFA(showDetail.margeBrute)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Nouvelle vente</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Acheteur / Exportateur *</label>
                <input value={fAcheteur} onChange={e => setFAcheteur(e.target.value)} placeholder="Ex: CARGILL CI" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Quantité (kg) *</label>
                  <input type="number" min={0} value={fQuantite} onChange={e => setFQuantite(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Prix vente/kg (FCFA) *</label>
                  <input type="number" min={0} value={fPrixVenteKg} onChange={e => setFPrixVenteKg(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
              </div>
            </div>

            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-1 text-sm">
              <div className="flex justify-between"><span>Montant total :</span><span className="font-medium">{formatFCFA(montantTotal)}</span></div>
              <div className="flex justify-between"><span>Coût achat moyen :</span><span>{formatFCFA(coutMoyen)}/kg</span></div>
              <div className={`flex justify-between font-bold ${margeBrute >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                <span>Marge brute :</span><span>{formatFCFA(margeBrute)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={handleSave} disabled={!fAcheteur || fQuantite <= 0 || fPrixVenteKg <= 0} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">
                Enregistrer la vente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
