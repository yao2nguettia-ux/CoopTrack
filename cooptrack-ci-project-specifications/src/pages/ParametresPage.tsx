import { useState } from 'react';
import { Save, UserCheck, UserX, Shield, Clock, Database, Plus, X } from 'lucide-react';
import { User, Cooperative, Campagne, Produit, Qualite } from '../types';
import {
  cooperativesStore, usersStore, campagnesStore, configPrixStore,
  auditStore, generateId, logAudit, ROLE_LABELS, setSession
} from '../store';

interface Props { user: User; onUserUpdate: (u: User) => void; }

type Tab = 'compte' | 'cooperative' | 'prix' | 'campagnes' | 'comptes' | 'audit' | 'sauvegardes';

export default function ParametresPage({ user, onUserUpdate }: Props) {
  const coopId = user.cooperativeId;
  const coop = cooperativesStore.getById(coopId)!;
  const isPresident = user.role === 'president';
  const isGerant = user.role === 'gerant';

  const [tab, setTab] = useState<Tab>('compte');
  const [msg, setMsg] = useState('');

  // Mon compte
  const [nom, setNom] = useState(user.nom);
  const [prenom, setPrenom] = useState(user.prenom);
  const [telephone, setTelephone] = useState(user.telephone);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Cooperative
  const [cNom, setCNom] = useState(coop.nom);
  const [cAgrement, setCAgrement] = useState(coop.agrementCCC);
  const [cRegion, setCRegion] = useState(coop.region);
  const [cDepartement, setCDepartement] = useState(coop.departement);
  const [cVille, setCVille] = useState(coop.ville);
  const [cResponsable, setCResponsable] = useState(coop.responsable);
  const [cTelephone, setCTelephone] = useState(coop.telephone);
  const [cEmail, setCEmail] = useState(coop.email);
  const [cSeuilCaisse, setCSeuilCaisse] = useState(coop.seuilCaisseMin);
  const [cSeuilStock, setCSeuilStock] = useState(coop.seuilStockMin);

  // Prix form
  const [showPrixForm, setShowPrixForm] = useState(false);
  const [pProduit, setPProduit] = useState<Produit>('cacao');
  const [pQualite, setPQualite] = useState<Qualite>('grade1');
  const [pPrix, setPPrix] = useState(0);
  const [pCampagneId, setPCampagneId] = useState('');

  // Campagne form
  const [showCampForm, setShowCampForm] = useState(false);
  const [campNom, setCampNom] = useState('');
  const [campType, setCampType] = useState<'principale' | 'intermediaire'>('principale');
  const [campDebut, setCampDebut] = useState('');
  const [campFin, setCampFin] = useState('');

  const campagnes = campagnesStore.getByCooperative(coopId);
  const prixConfigs = configPrixStore.getByCooperative(coopId);
  const coopUsers = usersStore.getByCooperative(coopId);
  const pendingUsers = coopUsers.filter(u => u.status === 'pending');
  const auditEntries = auditStore.getByCooperative(coopId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 200);

  const showMsg = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const saveAccount = () => {
    user.nom = nom;
    user.prenom = prenom;
    user.telephone = telephone;
    if (newPassword && oldPassword === user.password) {
      user.password = newPassword;
    }
    usersStore.save(user);
    setSession(user);
    onUserUpdate({ ...user });
    showMsg('Compte mis à jour');
  };

  const saveCoop = () => {
    const updated: Cooperative = {
      ...coop,
      nom: cNom, agrementCCC: cAgrement, region: cRegion, departement: cDepartement,
      ville: cVille, responsable: cResponsable, telephone: cTelephone, email: cEmail,
      seuilCaisseMin: cSeuilCaisse, seuilStockMin: cSeuilStock
    };
    cooperativesStore.save(updated);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Modification coopérative', cNom);
    showMsg('Informations coopérative mises à jour');
  };

  const savePrix = () => {
    if (pPrix <= 0 || !pCampagneId) return;
    const existing = prixConfigs.find(p => p.produit === pProduit && p.qualite === pQualite && p.campagneId === pCampagneId);
    if (existing) {
      existing.prixKg = pPrix;
      existing.dateEffet = new Date().toISOString().slice(0, 10);
      configPrixStore.save(existing);
    } else {
      configPrixStore.save({
        id: generateId(),
        cooperativeId: coopId,
        produit: pProduit,
        qualite: pQualite,
        campagneId: pCampagneId,
        prixKg: pPrix,
        dateEffet: new Date().toISOString().slice(0, 10)
      });
    }
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Configuration prix', `${pProduit} ${pQualite} = ${pPrix} FCFA/kg`);
    setShowPrixForm(false);
    showMsg('Prix configuré');
  };

  const saveCampagne = () => {
    if (!campNom || !campDebut || !campFin) return;
    campagnesStore.save({
      id: generateId(),
      cooperativeId: coopId,
      nom: campNom,
      type: campType,
      dateDebut: campDebut,
      dateFin: campFin,
      active: false
    });
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Nouvelle campagne', campNom);
    setShowCampForm(false);
    showMsg('Campagne créée');
  };

  const toggleCampagne = (c: Campagne) => {
    // Deactivate all others
    campagnes.forEach(camp => { camp.active = camp.id === c.id ? !camp.active : false; campagnesStore.save(camp); });
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Activation campagne', c.nom);
    showMsg('Campagne mise à jour');
  };

  const approveUser = (u: User) => {
    u.status = 'validated';
    usersStore.save(u);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Validation compte', `${u.prenom} ${u.nom}`);
    showMsg(`Compte de ${u.prenom} ${u.nom} validé`);
  };

  const refuseUser = (u: User) => {
    u.status = 'refused';
    usersStore.save(u);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Refus compte', `${u.prenom} ${u.nom}`);
    showMsg(`Compte de ${u.prenom} ${u.nom} refusé`);
  };

  const resetUserPassword = (u: User) => {
    u.password = 'reset1234';
    usersStore.save(u);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Reset mot de passe', `${u.prenom} ${u.nom}`);
    showMsg(`Mot de passe de ${u.prenom} ${u.nom} réinitialisé à "reset1234"`);
  };

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'compte', label: 'Mon compte', show: true },
    { id: 'cooperative', label: 'Coopérative', show: isPresident || isGerant },
    { id: 'prix', label: 'Prix', show: isPresident || isGerant },
    { id: 'campagnes', label: 'Campagnes', show: isPresident || isGerant },
    { id: 'comptes', label: 'Comptes', show: isPresident },
    { id: 'audit', label: 'Journal d\'audit', show: isPresident },
    { id: 'sauvegardes', label: 'Sauvegardes', show: isPresident },
  ];

  return (
    <div className="space-y-4">
      {msg && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl px-4 py-3">{msg}</div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-gray-100 rounded-lg p-1">
        {tabs.filter(t => t.show).map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-md text-sm font-medium transition ${tab === t.id ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Mon compte */}
      {tab === 'compte' && (
        <div className="bg-white rounded-xl border p-6 max-w-lg space-y-4">
          <h3 className="text-lg font-bold">Mon compte</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nom</label>
              <input value={nom} onChange={e => setNom(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Prénom</label>
              <input value={prenom} onChange={e => setPrenom(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
          </div>
          <div className="text-sm">
            <label className="block text-xs font-medium text-gray-700 mb-1">Téléphone</label>
            <input value={telephone} onChange={e => setTelephone(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <hr />
          <p className="text-xs font-semibold text-gray-500 uppercase">Changer le mot de passe</p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ancien mot de passe</label>
              <input type="password" value={oldPassword} onChange={e => setOldPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
          </div>
          <button onClick={saveAccount} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Save size={16} /> Enregistrer
          </button>
        </div>
      )}

      {/* Cooperative */}
      {tab === 'cooperative' && (
        <div className="bg-white rounded-xl border p-6 max-w-2xl space-y-4">
          <h3 className="text-lg font-bold">Informations coopérative</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Nom de la coopérative</label>
              <input value={cNom} onChange={e => setCNom(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Agrément CCC</label>
              <input value={cAgrement} onChange={e => setCAgrement(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Responsable</label>
              <input value={cResponsable} onChange={e => setCResponsable(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Région</label>
              <input value={cRegion} onChange={e => setCRegion(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Département</label>
              <input value={cDepartement} onChange={e => setCDepartement(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ville</label>
              <input value={cVille} onChange={e => setCVille(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Téléphone</label>
              <input value={cTelephone} onChange={e => setCTelephone(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">E-mail</label>
              <input value={cEmail} onChange={e => setCEmail(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Seuil caisse min (FCFA)</label>
              <input type="number" min={0} value={cSeuilCaisse} onChange={e => setCSeuilCaisse(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Seuil stock min (kg)</label>
              <input type="number" min={0} value={cSeuilStock} onChange={e => setCSeuilStock(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
          </div>
          {(isPresident || isGerant) && (
            <button onClick={saveCoop} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Save size={16} /> Enregistrer
            </button>
          )}
        </div>
      )}

      {/* Prix */}
      {tab === 'prix' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold">Configuration des prix</h3>
            <button onClick={() => { setPCampagneId(campagnes.find(c => c.active)?.id || ''); setShowPrixForm(true); }} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Plus size={16} /> Configurer un prix
            </button>
          </div>
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Produit</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Qualité</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Prix/kg</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Campagne</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date effet</th>
                </tr>
              </thead>
              <tbody>
                {prixConfigs.map(p => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.produit === 'cacao' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {p.produit === 'cacao' ? 'Cacao' : 'Café'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{p.qualite === 'grade1' ? 'Grade 1' : p.qualite === 'grade2' ? 'Grade 2' : 'Tout-venant'}</td>
                    <td className="px-4 py-3 text-right font-medium">{new Intl.NumberFormat('fr-FR').format(p.prixKg)} FCFA</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{campagnes.find(c => c.id === p.campagneId)?.nom || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{p.dateEffet}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showPrixForm && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold">Configurer un prix</h3>
                  <button onClick={() => setShowPrixForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Produit</label>
                      <select value={pProduit} onChange={e => setPProduit(e.target.value as Produit)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                        <option value="cacao">Cacao</option>
                        <option value="cafe">Café</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Qualité</label>
                      <select value={pQualite} onChange={e => setPQualite(e.target.value as Qualite)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                        <option value="grade1">Grade 1</option>
                        <option value="grade2">Grade 2</option>
                        <option value="tout-venant">Tout-venant</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Campagne</label>
                    <select value={pCampagneId} onChange={e => setPCampagneId(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                      <option value="">-- Choisir --</option>
                      {campagnes.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Prix par kg (FCFA)</label>
                    <input type="number" min={1} value={pPrix} onChange={e => setPPrix(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setShowPrixForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
                  <button onClick={savePrix} disabled={pPrix <= 0} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800 disabled:opacity-50">Enregistrer</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Campagnes */}
      {tab === 'campagnes' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold">Campagnes</h3>
            <button onClick={() => setShowCampForm(true)} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
              <Plus size={16} /> Nouvelle campagne
            </button>
          </div>
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Début</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Fin</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {campagnes.map(c => (
                  <tr key={c.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{c.nom}</td>
                    <td className="px-4 py-3">{c.type === 'principale' ? 'Principale' : 'Intermédiaire'}</td>
                    <td className="px-4 py-3">{c.dateDebut}</td>
                    <td className="px-4 py-3">{c.dateFin}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => toggleCampagne(c)} className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200">
                        {c.active ? 'Désactiver' : 'Activer'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {showCampForm && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold">Nouvelle campagne</h3>
                  <button onClick={() => setShowCampForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
                </div>
                <div className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Nom</label>
                    <input value={campNom} onChange={e => setCampNom(e.target.value)} placeholder="Ex: Campagne Principale 2026-2027" className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Type</label>
                    <select value={campType} onChange={e => setCampType(e.target.value as 'principale' | 'intermediaire')} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                      <option value="principale">Principale</option>
                      <option value="intermediaire">Intermédiaire</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Date début</label>
                      <input type="date" value={campDebut} onChange={e => setCampDebut(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Date fin</label>
                      <input type="date" value={campFin} onChange={e => setCampFin(e.target.value)} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setShowCampForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
                  <button onClick={saveCampagne} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800">Créer</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Comptes (président) */}
      {tab === 'comptes' && isPresident && (
        <div className="space-y-6">
          {/* Pending */}
          {pendingUsers.length > 0 && (
            <div>
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2"><Shield size={18} className="text-amber-600" /> Demandes en attente ({pendingUsers.length})</h3>
              <div className="bg-white rounded-xl border overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-amber-50 border-b">
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">E-mail</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Rôle demandé</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingUsers.map(u => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="px-4 py-3">{u.prenom} {u.nom}</td>
                        <td className="px-4 py-3">{u.email}</td>
                        <td className="px-4 py-3">{ROLE_LABELS[u.role]}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => approveUser(u)} className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 mr-2 inline-flex items-center gap-1">
                            <UserCheck size={12} /> Valider
                          </button>
                          <button onClick={() => refuseUser(u)} className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 inline-flex items-center gap-1">
                            <UserX size={12} /> Refuser
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* All users */}
          <div>
            <h3 className="text-lg font-bold mb-3">Tous les comptes</h3>
            <div className="bg-white rounded-xl border overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">E-mail</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Rôle</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coopUsers.map(u => (
                    <tr key={u.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-3">{u.prenom} {u.nom}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3">{ROLE_LABELS[u.role]}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.status === 'validated' ? 'bg-green-100 text-green-800' :
                          u.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {u.status === 'validated' ? 'Validé' : u.status === 'pending' ? 'En attente' : 'Refusé'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.id !== user.id && (
                          <button onClick={() => resetUserPassword(u)} className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200">
                            Reset MDP
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Audit */}
      {tab === 'audit' && isPresident && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2"><Clock size={18} className="text-gray-500" /> Journal d'audit (200 dernières actions)</h3>
          <div className="bg-white rounded-xl border overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Date/Heure</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Utilisateur</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Action</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Détail</th>
                </tr>
              </thead>
              <tbody>
                {auditEntries.map(e => (
                  <tr key={e.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs">{new Date(e.timestamp).toLocaleString('fr-FR')}</td>
                    <td className="px-4 py-3">{e.userName}</td>
                    <td className="px-4 py-3 font-medium">{e.action}</td>
                    <td className="px-4 py-3 text-gray-500">{e.detail}</td>
                  </tr>
                ))}
                {auditEntries.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Aucune entrée dans le journal</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sauvegardes */}
      {tab === 'sauvegardes' && isPresident && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-2"><Database size={18} className="text-gray-500" /> Sauvegardes</h3>
          <div className="bg-white rounded-xl border p-6">
            <p className="text-sm text-gray-600 mb-4">
              Les données sont stockées localement dans le navigateur (localStorage). Vous pouvez exporter une sauvegarde complète au format JSON.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  const data: Record<string, string> = {};
                  for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key && key.startsWith('cooptrack_')) {
                      data[key] = localStorage.getItem(key) || '';
                    }
                  }
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `cooptrack_backup_${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, 'Sauvegarde manuelle', 'Export JSON');
                  showMsg('Sauvegarde téléchargée');
                }}
                className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
              >
                <Database size={16} /> Exporter la sauvegarde
              </button>
              <label className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer">
                <Database size={16} /> Restaurer
                <input type="file" accept=".json" className="hidden" onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      const data = JSON.parse(reader.result as string);
                      Object.entries(data).forEach(([key, value]) => {
                        localStorage.setItem(key, value as string);
                      });
                      showMsg('Sauvegarde restaurée — rechargez la page');
                    } catch {
                      showMsg('Erreur lors de la restauration');
                    }
                  };
                  reader.readAsText(file);
                }} />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
