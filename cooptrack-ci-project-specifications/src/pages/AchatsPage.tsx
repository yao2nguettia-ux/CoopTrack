import { useState } from 'react';
import { Plus, Search, Eye, XCircle, X } from 'lucide-react';
import { User, Achat, Produit, Qualite, ModePaiement } from '../types';
import { achatsStore, membresStore, campagnesStore, configPrixStore, mouvementsStore, avancesStore, caisseStore, generateId, generateNumero, canCreate, logAudit } from '../store';

interface Props { user: User; }

function formatFCFA(n: number) { return new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA'; }

export default function AchatsPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<Achat | null>(null);

  const campagnes = campagnesStore.getByCooperative(coopId);
  const activeCampagne = campagnes.find(c => c.active);
  const membres = membresStore.getByCooperative(coopId).filter(m => m.actif);
  const allAchats = achatsStore.getByCooperative(coopId);
  const configs = configPrixStore.getByCooperative(coopId);

  // Form state
  const [producteurId, setProducteurId] = useState('');
  const [produit, setProduit] = useState<Produit>('cacao');
  const [qualite, setQualite] = useState<Qualite>('grade1');
  const [campagneId, setCampagneId] = useState(activeCampagne?.id || '');
  const [nbSacs, setNbSacs] = useState(1);
  const [poidsBrut, setPoidsBrut] = useState(0);
  const [tareSac, setTareSac] = useState(0.5);
  const [humidite, setHumidite] = useState(8);
  const [modePaiement, setModePaiement] = useState<ModePaiement>('especes');

  const tareTotal = nbSacs * tareSac;
  const poidsNet = Math.max(0, poidsBrut - tareTotal);
  const prixConfig = configs.find(c => c.produit === produit && c.qualite === qualite && c.campagneId === campagneId);
  const prixKg = prixConfig?.prixKg || 0;
  const montantBrut = poidsNet * prixKg;

  // Check for outstanding avances
  const avances = avancesStore.getByCooperative(coopId).filter(a => a.producteurId === producteurId && a.statut === 'en_cours');
  const totalAvanceDue = avances.reduce((s, a) => s + a.solde, 0);
  const avanceDeduite = Math.min(totalAvanceDue, montantBrut);
  const montantNet = montantBrut - avanceDeduite;

  const filtered = allAchats.filter(a => {
    const membre = membresStore.getById(a.producteurId);
    const membreName = membre ? `${membre.nom} ${membre.prenom}` : '';
    return `${a.numero} ${membreName} ${a.produit}`.toLowerCase().includes(search.toLowerCase());
  }).sort((a, b) => b.date.localeCompare(a.date));

  const canAdd = canCreate(user.role, 'achats');

  const resetForm = () => {
    setProducteurId('');
    setProduit('cacao');
    setQualite('grade1');
    setCampagneId(activeCampagne?.id || '');
    setNbSacs(1);
    setPoidsBrut(0);
    setTareSac(0.5);
    setHumidite(8);
    setModePaiement('especes');
  };

  const handleSave = () => {
    if (!producteurId || poidsNet <= 0 || montantNet < 0) return;

    const numero = generateNumero('ACH');
    const achat: Achat = {
      id: generateId(),
      cooperativeId: coopId,
      numero,
      date: new Date().toISOString().slice(0, 10),
      producteurId,
      produit,
      qualite,
      campagneId,
      nbSacs,
      poidsBrut,
      tareSac,
      tareTotal,
      poidsNet,
      humidite,
      prixKg,
      montantBrut,
      avanceDeduite,
      montantNet,
      modePaiement,
      agentPeseur: `${user.prenom} ${user.nom}`,
      statut: 'valide',
      createdAt: new Date().toISOString()
    };
    achatsStore.save(achat);

    // Create stock entry
    mouvementsStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: achat.date,
      type: 'entree',
      produit,
      qualite,
      campagneId,
      quantite: poidsNet,
      reference: numero,
      motif: 'Achat producteur',
      createdAt: new Date().toISOString()
    });

    // Create caisse depense
    caisseStore.save({
      id: generateId(),
      cooperativeId: coopId,
      date: achat.date,
      type: 'depense',
      categorie: 'Achat produit',
      description: `Achat ${produit} — ${numero}`,
      montant: montantNet,
      reference: numero,
      agent: `${user.prenom} ${user.nom}`,
      createdAt: new Date().toISOString()
    });

    // Deduct avances
    if (avanceDeduite > 0) {
      let remaining = avanceDeduite;
      avances.forEach(av => {
        if (remaining <= 0) return;
        const deduct = Math.min(av.solde, remaining);
        av.montantRembourse += deduct;
        av.solde -= deduct;
        if (av.solde <= 0) av.statut = 'rembourse';
        avancesStore.save(av);
        remaining -= deduct;
      });
    }

    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Achat enregistré', `${numero} — ${poidsNet} kg ${produit}`);
    setShowForm(false);
    resetForm();
  };

  const handleAnnuler = (achat: Achat) => {
    if (!confirm('Annuler cet achat ? Cette action est irréversible.')) return;
    achat.statut = 'annule';
    achatsStore.save(achat);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Achat annulé', achat.numero);
  };

  const getMembreName = (id: string) => {
    const m = membresStore.getById(id);
    return m ? `${m.nom} ${m.prenom}` : '—';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500" />
        </div>
        {canAdd && (
          <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Plus size={16} /> Nouvel achat
          </button>
        )}
      </div>

      <p className="text-sm text-gray-500">{filtered.length} achat(s)</p>

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="text-left px-4 py-3 font-medium text-gray-600">N° Bon</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Producteur</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Produit</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Poids net</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Montant net</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(a => (
              <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{a.numero}</td>
                <td className="px-4 py-3">{a.date}</td>
                <td className="px-4 py-3">{getMembreName(a.producteurId)}</td>
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {a.produit === 'cacao' ? 'Cacao' : 'Café'} — {a.qualite === 'grade1' ? 'G1' : a.qualite === 'grade2' ? 'G2' : 'TV'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right hidden md:table-cell">{new Intl.NumberFormat('fr-FR').format(a.poidsNet)} kg</td>
                <td className="px-4 py-3 text-right font-medium">{formatFCFA(a.montantNet)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.statut === 'valide' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {a.statut === 'valide' ? 'Validé' : 'Annulé'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setShowDetail(a)} className="p-1.5 text-gray-400 hover:text-blue-600" title="Voir"><Eye size={16} /></button>
                    {a.statut === 'valide' && canAdd && (
                      <button onClick={() => handleAnnuler(a)} className="p-1.5 text-gray-400 hover:text-red-600" title="Annuler"><XCircle size={16} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Aucun achat</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail modal */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold">Bon d'achat {showDetail.numero}</h3>
                <p className="text-sm text-gray-500">{showDetail.date}</p>
              </div>
              <button onClick={() => setShowDetail(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">Producteur :</span> {getMembreName(showDetail.producteurId)}</p>
              <p><span className="text-gray-500">Produit :</span> {showDetail.produit === 'cacao' ? 'Cacao' : 'Café'}</p>
              <p><span className="text-gray-500">Qualité :</span> {showDetail.qualite}</p>
              <p><span className="text-gray-500">Nombre de sacs :</span> {showDetail.nbSacs}</p>
              <p><span className="text-gray-500">Poids brut :</span> {showDetail.poidsBrut} kg</p>
              <p><span className="text-gray-500">Tare/sac :</span> {showDetail.tareSac} kg</p>
              <p><span className="text-gray-500">Tare totale :</span> {showDetail.tareTotal} kg</p>
              <p><span className="text-gray-500 font-semibold">Poids net :</span> <span className="font-semibold">{showDetail.poidsNet} kg</span></p>
              <p><span className="text-gray-500">Humidité :</span> {showDetail.humidite}%</p>
              <p><span className="text-gray-500">Prix/kg :</span> {formatFCFA(showDetail.prixKg)}</p>
              <hr />
              <p><span className="text-gray-500">Montant brut :</span> {formatFCFA(showDetail.montantBrut)}</p>
              <p><span className="text-gray-500">Avance déduite :</span> {formatFCFA(showDetail.avanceDeduite)}</p>
              <p className="text-base font-bold text-emerald-800">Montant net : {formatFCFA(showDetail.montantNet)}</p>
              <hr />
              <p><span className="text-gray-500">Paiement :</span> {showDetail.modePaiement === 'especes' ? 'Espèces' : 'Mobile Money'}</p>
              <p><span className="text-gray-500">Agent peseur :</span> {showDetail.agentPeseur}</p>
              <p><span className="text-gray-500">Statut :</span> {showDetail.statut === 'valide' ? '✅ Validé' : '❌ Annulé'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">Nouvel achat (pesée)</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Producteur *</label>
                <select value={producteurId} onChange={e => setProducteurId(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">-- Sélectionner --</option>
                  {membres.map(m => <option key={m.id} value={m.id}>{m.nom} {m.prenom} ({m.numero})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Produit</label>
                <select value={produit} onChange={e => setProduit(e.target.value as Produit)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="cacao">Cacao</option>
                  <option value="cafe">Café</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Qualité</label>
                <select value={qualite} onChange={e => setQualite(e.target.value as Qualite)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="grade1">Grade 1</option>
                  <option value="grade2">Grade 2</option>
                  <option value="tout-venant">Tout-venant</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Campagne</label>
                <select value={campagneId} onChange={e => setCampagneId(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  {campagnes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nombre de sacs</label>
                <input type="number" min={1} value={nbSacs} onChange={e => setNbSacs(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Poids brut (kg) *</label>
                <input type="number" min={0} step={0.1} value={poidsBrut} onChange={e => setPoidsBrut(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tare par sac (kg)</label>
                <input type="number" min={0} step={0.1} value={tareSac} onChange={e => setTareSac(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Taux d'humidité (%)</label>
                <input type="number" min={0} max={100} value={humidite} onChange={e => setHumidite(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Mode de paiement</label>
                <select value={modePaiement} onChange={e => setModePaiement(e.target.value as ModePaiement)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="especes">Espèces</option>
                  <option value="mobile_money">Mobile Money</option>
                </select>
              </div>
            </div>

            {/* Auto-calculated summary */}
            <div className="mt-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Tare totale :</span><span>{tareTotal.toFixed(1)} kg</span></div>
              <div className="flex justify-between font-medium"><span>Poids net :</span><span>{poidsNet.toFixed(1)} kg</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Prix/kg :</span><span>{prixKg > 0 ? formatFCFA(prixKg) : '⚠️ Non configuré'}</span></div>
              <hr className="border-emerald-200" />
              <div className="flex justify-between"><span className="text-gray-600">Montant brut :</span><span>{formatFCFA(montantBrut)}</span></div>
              {avanceDeduite > 0 && (
                <div className="flex justify-between text-red-600"><span>Avance déduite :</span><span>- {formatFCFA(avanceDeduite)}</span></div>
              )}
              <div className="flex justify-between text-lg font-bold text-emerald-800"><span>Montant net :</span><span>{formatFCFA(montantNet)}</span></div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button
                onClick={handleSave}
                disabled={!producteurId || poidsNet <= 0 || prixKg <= 0}
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Enregistrer l'achat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
