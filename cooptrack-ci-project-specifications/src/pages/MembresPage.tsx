import { useState } from 'react';
import { Plus, Search, Edit2, UserCheck, UserX, Eye, X } from 'lucide-react';
import { User, Membre } from '../types';
import { membresStore, sectionsStore, generateId, canCreate, logAudit } from '../store';

interface Props { user: User; }

const emptyMembre = (): Partial<Membre> => ({
  nom: '', prenom: '', dateNaissance: '', lieuOrigine: '', numeroCNI: '', contact: '',
  village: '', sectionId: '', carteProducteurCCC: '', nombreParcelles: 1,
  superficieTotale: 1, typeCulture: 'cacao', estimationProduction: 0,
  compteMobileMoney: '', operateur: 'Orange', actif: true
});

export default function MembresPage({ user }: Props) {
  const coopId = user.cooperativeId;
  const [search, setSearch] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterCulture, setFilterCulture] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState<Membre | null>(null);
  const [editData, setEditData] = useState<Partial<Membre>>(emptyMembre());
  const [editId, setEditId] = useState<string | null>(null);

  const sections = sectionsStore.getByCooperative(coopId);
  const allMembres = membresStore.getByCooperative(coopId);

  const filtered = allMembres.filter(m => {
    const matchSearch = `${m.nom} ${m.prenom} ${m.village} ${m.numero}`.toLowerCase().includes(search.toLowerCase());
    const matchSection = !filterSection || m.sectionId === filterSection;
    const matchCulture = !filterCulture || m.typeCulture === filterCulture;
    return matchSearch && matchSection && matchCulture;
  });

  const canEdit = canCreate(user.role, 'membres');

  const openCreate = () => {
    setEditData(emptyMembre());
    setEditId(null);
    setShowForm(true);
  };

  const openEdit = (m: Membre) => {
    setEditData({ ...m });
    setEditId(m.id);
    setShowForm(true);
  };

  const handleSave = () => {
    if (!editData.nom || !editData.prenom) return;
    const membre: Membre = {
      id: editId || generateId(),
      cooperativeId: coopId,
      numero: editId ? (membresStore.getById(editId)?.numero || '') : `PRD-${String(allMembres.length + 1).padStart(4, '0')}`,
      carteProducteurCCC: editData.carteProducteurCCC || '',
      nom: editData.nom!,
      prenom: editData.prenom!,
      dateNaissance: editData.dateNaissance || '',
      lieuOrigine: editData.lieuOrigine || '',
      numeroCNI: editData.numeroCNI || '',
      contact: editData.contact || '',
      village: editData.village || '',
      sectionId: editData.sectionId || '',
      nombreParcelles: editData.nombreParcelles || 1,
      superficieTotale: editData.superficieTotale || 0,
      typeCulture: editData.typeCulture || 'cacao',
      estimationProduction: editData.estimationProduction || 0,
      compteMobileMoney: editData.compteMobileMoney || '',
      operateur: editData.operateur || 'Orange',
      actif: editData.actif !== undefined ? editData.actif : true,
      createdAt: editId ? (membresStore.getById(editId)?.createdAt || new Date().toISOString()) : new Date().toISOString()
    };
    membresStore.save(membre);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, editId ? 'Modification membre' : 'Création membre', `${membre.prenom} ${membre.nom}`);
    setShowForm(false);
  };

  const toggleActif = (m: Membre) => {
    const updated = { ...m, actif: !m.actif };
    membresStore.save(updated);
    logAudit(coopId, user.id, `${user.prenom} ${user.nom}`, m.actif ? 'Désactivation membre' : 'Activation membre', `${m.prenom} ${m.nom}`);
  };

  const sectionName = (id: string) => sections.find(s => s.id === id)?.nom || '—';

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un membre..."
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select value={filterSection} onChange={e => setFilterSection(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none">
          <option value="">Toutes les sections</option>
          {sections.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
        </select>
        <select value={filterCulture} onChange={e => setFilterCulture(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none">
          <option value="">Toute culture</option>
          <option value="cacao">Cacao</option>
          <option value="cafe">Café</option>
          <option value="les_deux">Les deux</option>
        </select>
        {canEdit && (
          <button onClick={openCreate} className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Plus size={16} /> Nouveau membre
          </button>
        )}
      </div>

      {/* Count */}
      <p className="text-sm text-gray-500">{filtered.length} membre(s) trouvé(s)</p>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b">
              <th className="text-left px-4 py-3 font-medium text-gray-600">N°</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Nom & Prénom</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Village</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden lg:table-cell">Section</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Culture</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(m => (
              <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-mono text-xs">{m.numero}</td>
                <td className="px-4 py-3 font-medium">{m.nom} {m.prenom}</td>
                <td className="px-4 py-3 hidden md:table-cell">{m.village}</td>
                <td className="px-4 py-3 hidden lg:table-cell">{sectionName(m.sectionId)}</td>
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                    m.typeCulture === 'cacao' ? 'bg-amber-100 text-amber-800' :
                    m.typeCulture === 'cafe' ? 'bg-emerald-100 text-emerald-800' :
                    'bg-purple-100 text-purple-800'
                  }`}>
                    {m.typeCulture === 'les_deux' ? 'Cacao & Café' : m.typeCulture === 'cacao' ? 'Cacao' : 'Café'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${m.actif ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {m.actif ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => setShowDetail(m)} className="p-1.5 text-gray-400 hover:text-blue-600 rounded" title="Voir"><Eye size={16} /></button>
                    {canEdit && (
                      <>
                        <button onClick={() => openEdit(m)} className="p-1.5 text-gray-400 hover:text-amber-600 rounded" title="Modifier"><Edit2 size={16} /></button>
                        <button onClick={() => toggleActif(m)} className="p-1.5 text-gray-400 hover:text-red-600 rounded" title={m.actif ? 'Désactiver' : 'Activer'}>
                          {m.actif ? <UserX size={16} /> : <UserCheck size={16} />}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Aucun membre trouvé</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Detail modal */}
      {showDetail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowDetail(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">{showDetail.prenom} {showDetail.nom}</h3>
              <button onClick={() => setShowDetail(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-500">N° :</span> {showDetail.numero}</p>
              <p><span className="text-gray-500">Carte CCC :</span> {showDetail.carteProducteurCCC}</p>
              <p><span className="text-gray-500">CNI :</span> {showDetail.numeroCNI}</p>
              <p><span className="text-gray-500">Date naissance :</span> {showDetail.dateNaissance}</p>
              <p><span className="text-gray-500">Contact :</span> {showDetail.contact}</p>
              <p><span className="text-gray-500">Village :</span> {showDetail.village}</p>
              <p><span className="text-gray-500">Section :</span> {sectionName(showDetail.sectionId)}</p>
              <p><span className="text-gray-500">Parcelles :</span> {showDetail.nombreParcelles} ({showDetail.superficieTotale} ha)</p>
              <p><span className="text-gray-500">Culture :</span> {showDetail.typeCulture === 'les_deux' ? 'Cacao & Café' : showDetail.typeCulture}</p>
              <p><span className="text-gray-500">Production estimée :</span> {showDetail.estimationProduction} kg</p>
              <p><span className="text-gray-500">Mobile Money :</span> {showDetail.operateur} — {showDetail.compteMobileMoney}</p>
            </div>
          </div>
        </div>
      )}

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold">{editId ? 'Modifier le membre' : 'Nouveau membre'}</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nom *</label>
                <input value={editData.nom || ''} onChange={e => setEditData({ ...editData, nom: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Prénom *</label>
                <input value={editData.prenom || ''} onChange={e => setEditData({ ...editData, prenom: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Date de naissance</label>
                <input type="date" value={editData.dateNaissance || ''} onChange={e => setEditData({ ...editData, dateNaissance: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Lieu d'origine</label>
                <input value={editData.lieuOrigine || ''} onChange={e => setEditData({ ...editData, lieuOrigine: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">N° CNI</label>
                <input value={editData.numeroCNI || ''} onChange={e => setEditData({ ...editData, numeroCNI: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Contact</label>
                <input value={editData.contact || ''} onChange={e => setEditData({ ...editData, contact: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Village</label>
                <input value={editData.village || ''} onChange={e => setEditData({ ...editData, village: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Section</label>
                <select value={editData.sectionId || ''} onChange={e => setEditData({ ...editData, sectionId: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="">-- Choisir --</option>
                  {sections.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Carte producteur CCC</label>
                <input value={editData.carteProducteurCCC || ''} onChange={e => setEditData({ ...editData, carteProducteurCCC: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Type de culture</label>
                <select value={editData.typeCulture || 'cacao'} onChange={e => setEditData({ ...editData, typeCulture: e.target.value as any })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="cacao">Cacao</option>
                  <option value="cafe">Café</option>
                  <option value="les_deux">Les deux</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Nombre de parcelles</label>
                <input type="number" min={0} value={editData.nombreParcelles || 0} onChange={e => setEditData({ ...editData, nombreParcelles: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Superficie totale (ha)</label>
                <input type="number" min={0} step={0.1} value={editData.superficieTotale || 0} onChange={e => setEditData({ ...editData, superficieTotale: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Estimation production (kg)</label>
                <input type="number" min={0} value={editData.estimationProduction || 0} onChange={e => setEditData({ ...editData, estimationProduction: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Opérateur mobile</label>
                <select value={editData.operateur || 'Orange'} onChange={e => setEditData({ ...editData, operateur: e.target.value as any })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500">
                  <option value="Orange">Orange</option>
                  <option value="MTN">MTN</option>
                  <option value="Wave">Wave</option>
                  <option value="Moov">Moov</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Compte Mobile Money</label>
                <input value={editData.compteMobileMoney || ''} onChange={e => setEditData({ ...editData, compteMobileMoney: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Annuler</button>
              <button onClick={handleSave} className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800">
                {editId ? 'Enregistrer' : 'Créer le membre'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
