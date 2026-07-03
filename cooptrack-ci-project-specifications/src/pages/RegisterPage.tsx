import { useState } from 'react';
import { ArrowLeft, Leaf, Users, Building2 } from 'lucide-react';
import { usersStore, cooperativesStore, generateId, setSession } from '../store';
import { User, Cooperative, Role } from '../types';

interface Props {
  onRegistered: (user: User) => void;
  onGoLogin: () => void;
}

export default function RegisterPage({ onRegistered, onGoLogin }: Props) {
  const [mode, setMode] = useState<'choose' | 'join' | 'create'>('choose');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('gerant');
  const [selectedCoopId, setSelectedCoopId] = useState('');
  const [coopNom, setCoopNom] = useState('');
  const [coopRegion, setCoopRegion] = useState('');
  const [coopVille, setCoopVille] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const coops = cooperativesStore.getAll();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (usersStore.getByEmail(email)) {
      setError('Un compte existe déjà avec cet e-mail.');
      return;
    }

    if (mode === 'create') {
      const coopId = generateId();
      const coop: Cooperative = {
        id: coopId,
        nom: coopNom,
        agrementCCC: '',
        region: coopRegion,
        departement: '',
        ville: coopVille,
        responsable: `${prenom} ${nom}`,
        telephone,
        email,
        seuilCaisseMin: 500000,
        seuilStockMin: 1000,
        createdAt: new Date().toISOString()
      };
      cooperativesStore.save(coop);

      const user: User = {
        id: generateId(),
        cooperativeId: coopId,
        nom, prenom, email, telephone,
        role: 'president',
        status: 'validated',
        active: true,
        password,
        createdAt: new Date().toISOString()
      };
      usersStore.save(user);
      setSession(user);
      onRegistered(user);
    } else {
      if (!selectedCoopId) { setError('Veuillez sélectionner une coopérative.'); return; }
      const user: User = {
        id: generateId(),
        cooperativeId: selectedCoopId,
        nom, prenom, email, telephone,
        role,
        status: 'pending',
        active: true,
        password,
        createdAt: new Date().toISOString()
      };
      usersStore.save(user);
      setSuccess('Votre demande a été envoyée. Elle sera validée par le président de la coopérative.');
    }
  };

  if (mode === 'choose') {
    return (
      <div className="min-h-screen flex">
        {/* Left side - Image */}
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
          <img 
            src="/images/cooperative.jpg" 
            alt="Coopérative" 
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/80 via-emerald-800/70 to-amber-900/60" />
          <div className="relative z-10 flex flex-col justify-between p-12 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">CoopTrack CI</h1>
                <p className="text-sm text-emerald-100/80">Gestion des Coopératives</p>
              </div>
            </div>
            
            <div>
              <h2 className="text-4xl font-bold leading-tight mb-4">
                Rejoignez le réseau<br />CoopTrack
              </h2>
              <p className="text-lg text-emerald-100/90 max-w-md">
                Plus de 500 coopératives nous font confiance pour la gestion de leurs activités.
              </p>
            </div>
            
            <p className="text-sm text-emerald-100/60">
              © 2026 CoopTrack CI — Conseil du Café-Cacao
            </p>
          </div>
        </div>

        {/* Right side */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gray-50">
          <div className="w-full max-w-md">
            {/* Mobile logo */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Leaf className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">CoopTrack CI</h1>
            </div>

            <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 border border-gray-100">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-gray-900">Inscription</h2>
                <p className="text-gray-500 mt-1">Choisissez votre type d'inscription</p>
              </div>

              <div className="space-y-4">
                <button
                  onClick={() => setMode('join')}
                  className="w-full p-5 border-2 border-gray-100 rounded-xl hover:border-emerald-500 hover:bg-emerald-50/50 transition-all text-left group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                      <Users className="w-6 h-6 text-emerald-700" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Rejoindre une coopérative</p>
                      <p className="text-sm text-gray-500 mt-1">Demander à rejoindre une coopérative existante</p>
                    </div>
                  </div>
                </button>
                
                <button
                  onClick={() => setMode('create')}
                  className="w-full p-5 border-2 border-gray-100 rounded-xl hover:border-amber-500 hover:bg-amber-50/50 transition-all text-left group"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                      <Building2 className="w-6 h-6 text-amber-700" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Créer une coopérative</p>
                      <p className="text-sm text-gray-500 mt-1">Enregistrer une nouvelle coopérative</p>
                    </div>
                  </div>
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                <button onClick={onGoLogin} className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors">
                  ← Retour à la connexion
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img 
          src="/images/coffee-beans.jpg" 
          alt="Café" 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/80 via-emerald-800/70 to-amber-900/60" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/30">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">CoopTrack CI</h1>
              <p className="text-sm text-emerald-100/80">Gestion des Coopératives</p>
            </div>
          </div>
          
          <div>
            <h2 className="text-4xl font-bold leading-tight mb-4">
              {mode === 'create' ? 'Créez votre\ncoopérative' : 'Rejoignez une\ncoopérative'}
            </h2>
            <p className="text-lg text-emerald-100/90 max-w-md">
              {mode === 'create' 
                ? 'Vous deviendrez automatiquement le président de la coopérative.'
                : 'Votre demande sera validée par le président de la coopérative.'
              }
            </p>
          </div>
          
          <p className="text-sm text-emerald-100/60">
            © 2026 CoopTrack CI — Conseil du Café-Cacao
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-lg">
          <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 border border-gray-100">
            <button 
              onClick={() => setMode('choose')} 
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors"
            >
              <ArrowLeft size={16} /> Retour
            </button>

            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {mode === 'create' ? 'Créer une coopérative' : 'Rejoindre une coopérative'}
              </h2>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-4 mb-6">
                {error}
              </div>
            )}
            
            {success && (
              <div className="bg-green-50 border border-green-100 text-green-700 text-sm rounded-xl p-4 mb-6">
                {success}
              </div>
            )}

            {!success && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom</label>
                    <input 
                      value={nom} 
                      onChange={e => setNom(e.target.value)} 
                      required 
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Prénom</label>
                    <input 
                      value={prenom} 
                      onChange={e => setPrenom(e.target.value)} 
                      required 
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">E-mail</label>
                  <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    required 
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Téléphone</label>
                  <input 
                    value={telephone} 
                    onChange={e => setTelephone(e.target.value)} 
                    required 
                    placeholder="+225 07 00 00 00 00"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Mot de passe</label>
                  <input 
                    type="password" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    required 
                    minLength={6} 
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                  />
                </div>

                {mode === 'join' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Coopérative</label>
                      <select 
                        value={selectedCoopId} 
                        onChange={e => setSelectedCoopId(e.target.value)} 
                        required 
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      >
                        <option value="">-- Sélectionner une coopérative --</option>
                        {coops.map(c => <option key={c.id} value={c.id}>{c.nom} ({c.ville})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Rôle demandé</label>
                      <select 
                        value={role} 
                        onChange={e => setRole(e.target.value as Role)} 
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                      >
                        <option value="gerant">Gérant / Directeur</option>
                        <option value="secretaire">Secrétaire</option>
                        <option value="tresorier">Trésorier</option>
                        <option value="magasinier">Magasinier</option>
                        <option value="peseur">Agent peseur</option>
                        <option value="delegue">Délégué de section</option>
                        <option value="comptable">Comptable</option>
                      </select>
                    </div>
                  </>
                )}

                {mode === 'create' && (
                  <>
                    <hr className="my-4" />
                    <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Informations coopérative</p>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Nom de la coopérative</label>
                      <input 
                        value={coopNom} 
                        onChange={e => setCoopNom(e.target.value)} 
                        required 
                        placeholder="Ex: COOPACA de Soubré"
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Région</label>
                        <input 
                          value={coopRegion} 
                          onChange={e => setCoopRegion(e.target.value)} 
                          required 
                          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Ville</label>
                        <input 
                          value={coopVille} 
                          onChange={e => setCoopVille(e.target.value)} 
                          required 
                          className="w-full border border-gray-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all" 
                        />
                      </div>
                    </div>
                  </>
                )}

                <button 
                  type="submit" 
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-emerald-700/25 hover:shadow-emerald-700/40 active:scale-[0.98] mt-2"
                >
                  {mode === 'create' ? 'Créer la coopérative' : 'Envoyer la demande'}
                </button>
              </form>
            )}

            {success && (
              <button 
                onClick={onGoLogin} 
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 rounded-xl transition-all"
              >
                Retour à la connexion
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
