import { useState } from 'react';
import { Calculator, CheckCircle, Banknote, X } from 'lucide-react';
import { User, Ristourne, RistourneStatus } from '../types';
import { ristournesStore, achatsStore, membresStore, campagnesStore, generateId, canCreate, logAudit } from '../store';

interface Props { user: User; }

function formatFCFA(n: number) { return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA'; }

export default function RistournesPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const campagnes = campagnesStore.getByCooperative(coopId);
  const activeCampagne = campagnes.find(c => c.active);
  const [selectedCampagne, setSelectedCampagne] = useState(activeCampagne?.id || '');
  const [ristourneParKg, setRistourneParKg] = useState(50);
  const [showCalcModal, setShowCalcModal] = useState(false);

  const ristournes = ristournesStore.getByCooperative(coopId).filter(r => r.campagneId === selectedCampagne);
  const achats = achatsStore.getByCooperative(coopId).filter(a => a.campagneId === selectedCampagne && a.statut === 'valide');
  const canManage = canCreate(user.role, 'ristournes');

  const calculateRistournes = () => {
    // Group achats by producteur
    const byProducteur = new Map<string, number>();
    achats.forEach(a => {
      byProducteur.set(a.producteurId, (byProducteur.get(a.producteurId) || 0) + a.poidsNet);
    });

    // Create ristournes
    byProducteur.forEach((totalKg, producteurId) => {
      const existing = ristournes.find(r => r.producteurId === producteurId);
      if (existing) {
        existing.totalAcheteKg = totalKg;
        existing.montant = Math.round(totalKg * ristourneParKg);
        if (existing.statut === 'calculee') existing.statut = 'calculee';
        ristournesStore.save(existing);
      } else {
        ristournesStore.save({
          id: generateId(),
          cooperativeId: coopId,
          campagneId: selectedCampagne,
          producteurId,
          totalAcheteKg: totalKg,
          montant: Math.round(totalKg * ristourneParKg),
          statut: 'calculee',
          createdAt: new Date().toISOString()
        });
      }
    });

    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Calcul ristournes', `Campagne ${selectedCampagne} — ${ristourneParKg} FCFA/kg`);
    setShowCalcModal(false);
  };

  const updateStatus = (r: Ristourne, statut: RistourneStatus) => {
    r.statut = statut;
    if (statut === 'payee') r.datePaiement = new Date().toISOString().slice(0, 10);
    ristournesStore.save(r);
    const m = membresStore.getById(r.producteurId);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, `Ristourne ${statut}`, `${m?.nom || ''} — ${formatFCFA(r.montant)}`);
  };

  const totalMontant = ristournes.reduce((s, r) => s + r.montant, 0);
  const totalPayees = ristournes.filter(r => r.statut === 'payee').reduce((s, r) => s + r.montant, 0);

  const statusLabel = (s: string) => {
    switch (s) {
      case 'calculee': return { text: 'Calculée', class: 'bg-yellow-100 text-yellow-800' };
      case 'validee': return { text: 'Validée', class: 'bg-blue-100 text-blue-800' };
      case 'payee': return { text: 'Payée', class: 'bg-green-100 text-green-800' };
      default: return { text: s, class: 'bg-gray-100 text-gray-800' };
    }
  };

  // Refresh ristournes list
  const currentRistournes = ristournesStore.getByCooperative(coopId).filter(r => r.campagneId === selectedCampagne);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={selectedCampagne} onChange={e => setSelectedCampagne(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500">
          {campagnes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
        {canManage && (
          <button onClick={() => setShowCalcModal(true)} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Calculator size={16} /> Calculer les ristournes
          </button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Producteurs concernés</p>
          <p className="text-2xl font-bold text-gray-800">{currentRistournes.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Total ristournes</p>
          <p className="text-2xl font-bold text-amber-700">{formatFCFA(totalMontant)}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Total payé</p>
          <p className="text-2xl font-bold text-green-700">{formatFCFA(totalPayees)}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Producteur</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Total acheté (kg)</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Montant ristourne</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Date paiement</th>
              {canManage && <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {currentRistournes.map(r => {
              const m = membresStore.getById(r.producteurId);
              const st = statusLabel(r.statut);
              return (
                <tr key={r.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{m ? `${m.nom} ${m.prenom}` : '—'}</td>
                  <td className="px-4 py-3 text-right">{new Intl.NumberFormat('fr-FR').format(Math.round(r.totalAcheteKg))} kg</td>
                  <td className="px-4 py-3 text-right font-medium text-amber-700">{formatFCFA(r.montant)}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${st.class}`}>{st.text}</span></td>
                  <td className="px-4 py-3 hidden md:table-cell text-gray-500">{r.datePaiement || '—'}</td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {r.statut === 'calculee' && (
                          <button onClick={() => updateStatus(r, 'validee')} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 flex items-center gap-1">
                            <CheckCircle size={12} /> Valider
                          </button>
                        )}
                        {r.statut === 'validee' && (
                          <button onClick={() => updateStatus(r, 'payee')} className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 flex items-center gap-1">
                            <Banknote size={12} /> Payer
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            {currentRistournes.length === 0 && (
              <tr><td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-400">Aucune ristourne pour cette campagne</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Calc modal */}
      {showCalcModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Calculer les ristournes</h3>
              <button onClick={() => setShowCalcModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-4 text-sm">
              <p className="text-gray-600">Le calcul sera effectué pour tous les producteurs ayant livré sur la campagne sélectionnée.</p>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Montant ristourne par kg (FCFA)</label>
                <input type="number" min={1} value={ristourneParKg} onChange={e => setRistourneParKg(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div className="bg-amber-50 rounded-lg p-3">
                <p className="text-xs text-amber-800">
                  <strong>{achats.length}</strong> achats pour <strong>{new Set(achats.map(a => a.producteurId)).size}</strong> producteurs
                  <br />
                  Total : <strong>{new Intl.NumberFormat('fr-FR').format(Math.round(achats.reduce((s, a) => s + a.poidsNet, 0)))} kg</strong>
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowCalcModal(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={calculateRistournes} className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700">
                Calculer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
