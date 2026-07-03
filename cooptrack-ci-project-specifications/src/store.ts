// ============================================================
// CoopTrack CI — Store (Wrapper pour la compatibilité)
// Réexporte les fonctions de la base de données IndexedDB
// ============================================================

export {
  db,
  generateId,
  setSession,
  getSession,
  clearSession,
  logAudit,
  ROLE_LABELS,
  canAccess,
  canCreate,
  resetDatabase,
  isDatabaseEmpty,
  initDatabase
} from './database';

// Compteurs synchrones pour les numéros
const counters: Record<string, number> = {};

export function generateNumero(prefix: string): string {
  const year = new Date().getFullYear();
  const key = `${prefix}_${year}`;
  counters[key] = (counters[key] || 0) + 1;
  return `${prefix}-${year}-${String(counters[key]).padStart(5, '0')}`;
}

export { seedDemoData } from './seedData';

// Stores avec interface synchrone pour compatibilité
// Ces wrappers permettent un usage plus simple dans les composants
import { db } from './database';
import type {
  User, Cooperative, Section, Campagne, ConfigPrix,
  Membre, Achat, MouvementStock, OperationCaisse,
  Avance, Vente, Ristourne, AuditEntry
} from './types';

// Cache local pour les opérations synchrones
let _cache: {
  cooperatives: Cooperative[];
  users: User[];
  sections: Section[];
  campagnes: Campagne[];
  configPrix: ConfigPrix[];
  membres: Membre[];
  achats: Achat[];
  mouvements: MouvementStock[];
  caisse: OperationCaisse[];
  avances: Avance[];
  ventes: Vente[];
  ristournes: Ristourne[];
  audit: AuditEntry[];
} = {
  cooperatives: [],
  users: [],
  sections: [],
  campagnes: [],
  configPrix: [],
  membres: [],
  achats: [],
  mouvements: [],
  caisse: [],
  avances: [],
  ventes: [],
  ristournes: [],
  audit: []
};

// Charger toutes les données dans le cache
export async function loadAllData(): Promise<void> {
  _cache.cooperatives = await db.cooperatives.getAll();
  _cache.users = await db.users.getAll();
  _cache.sections = await db.sections.getAll();
  _cache.campagnes = await db.campagnes.getAll();
  _cache.configPrix = await db.configPrix.getAll();
  _cache.membres = await db.membres.getAll();
  _cache.achats = await db.achats.getAll();
  _cache.mouvements = await db.mouvements.getAll();
  _cache.caisse = await db.caisse.getAll();
  _cache.avances = await db.avances.getAll();
  _cache.ventes = await db.ventes.getAll();
  _cache.ristournes = await db.ristournes.getAll();
  _cache.audit = await db.audit.getAll();
}

// Stores synchrones utilisant le cache
export const cooperativesStore = {
  getAll: () => _cache.cooperatives,
  getById: (id: string) => _cache.cooperatives.find(c => c.id === id),
  save: async (item: Cooperative) => {
    await db.cooperatives.save(item);
    const idx = _cache.cooperatives.findIndex(c => c.id === item.id);
    if (idx >= 0) _cache.cooperatives[idx] = item;
    else _cache.cooperatives.push(item);
  }
};

export const usersStore = {
  getAll: () => _cache.users,
  getById: (id: string) => _cache.users.find(u => u.id === id),
  getByEmail: (email: string) => _cache.users.find(u => u.email.toLowerCase() === email.toLowerCase()),
  getByCooperative: (coopId: string) => _cache.users.filter(u => u.cooperativeId === coopId),
  save: async (item: User) => {
    await db.users.save(item);
    const idx = _cache.users.findIndex(u => u.id === item.id);
    if (idx >= 0) _cache.users[idx] = item;
    else _cache.users.push(item);
  },
  delete: async (id: string) => {
    await db.users.delete(id);
    _cache.users = _cache.users.filter(u => u.id !== id);
  }
};

export const sectionsStore = {
  getAll: () => _cache.sections,
  getById: (id: string) => _cache.sections.find(s => s.id === id),
  getByCooperative: (coopId: string) => _cache.sections.filter(s => s.cooperativeId === coopId),
  save: async (item: Section) => {
    await db.sections.save(item);
    const idx = _cache.sections.findIndex(s => s.id === item.id);
    if (idx >= 0) _cache.sections[idx] = item;
    else _cache.sections.push(item);
  },
  delete: async (id: string) => {
    await db.sections.delete(id);
    _cache.sections = _cache.sections.filter(s => s.id !== id);
  }
};

export const campagnesStore = {
  getAll: () => _cache.campagnes,
  getById: (id: string) => _cache.campagnes.find(c => c.id === id),
  getByCooperative: (coopId: string) => _cache.campagnes.filter(c => c.cooperativeId === coopId),
  save: async (item: Campagne) => {
    await db.campagnes.save(item);
    const idx = _cache.campagnes.findIndex(c => c.id === item.id);
    if (idx >= 0) _cache.campagnes[idx] = item;
    else _cache.campagnes.push(item);
  },
  delete: async (id: string) => {
    await db.campagnes.delete(id);
    _cache.campagnes = _cache.campagnes.filter(c => c.id !== id);
  }
};

export const configPrixStore = {
  getAll: () => _cache.configPrix,
  getById: (id: string) => _cache.configPrix.find(c => c.id === id),
  getByCooperative: (coopId: string) => _cache.configPrix.filter(c => c.cooperativeId === coopId),
  save: async (item: ConfigPrix) => {
    await db.configPrix.save(item);
    const idx = _cache.configPrix.findIndex(c => c.id === item.id);
    if (idx >= 0) _cache.configPrix[idx] = item;
    else _cache.configPrix.push(item);
  },
  delete: async (id: string) => {
    await db.configPrix.delete(id);
    _cache.configPrix = _cache.configPrix.filter(c => c.id !== id);
  }
};

export const membresStore = {
  getAll: () => _cache.membres,
  getById: (id: string) => _cache.membres.find(m => m.id === id),
  getByCooperative: (coopId: string) => _cache.membres.filter(m => m.cooperativeId === coopId),
  save: async (item: Membre) => {
    await db.membres.save(item);
    const idx = _cache.membres.findIndex(m => m.id === item.id);
    if (idx >= 0) _cache.membres[idx] = item;
    else _cache.membres.push(item);
  },
  delete: async (id: string) => {
    await db.membres.delete(id);
    _cache.membres = _cache.membres.filter(m => m.id !== id);
  }
};

export const achatsStore = {
  getAll: () => _cache.achats,
  getById: (id: string) => _cache.achats.find(a => a.id === id),
  getByCooperative: (coopId: string) => _cache.achats.filter(a => a.cooperativeId === coopId),
  save: async (item: Achat) => {
    await db.achats.save(item);
    const idx = _cache.achats.findIndex(a => a.id === item.id);
    if (idx >= 0) _cache.achats[idx] = item;
    else _cache.achats.push(item);
  },
  delete: async (id: string) => {
    await db.achats.delete(id);
    _cache.achats = _cache.achats.filter(a => a.id !== id);
  }
};

export const mouvementsStore = {
  getAll: () => _cache.mouvements,
  getById: (id: string) => _cache.mouvements.find(m => m.id === id),
  getByCooperative: (coopId: string) => _cache.mouvements.filter(m => m.cooperativeId === coopId),
  save: async (item: MouvementStock) => {
    await db.mouvements.save(item);
    const idx = _cache.mouvements.findIndex(m => m.id === item.id);
    if (idx >= 0) _cache.mouvements[idx] = item;
    else _cache.mouvements.push(item);
  },
  delete: async (id: string) => {
    await db.mouvements.delete(id);
    _cache.mouvements = _cache.mouvements.filter(m => m.id !== id);
  }
};

export const caisseStore = {
  getAll: () => _cache.caisse,
  getById: (id: string) => _cache.caisse.find(c => c.id === id),
  getByCooperative: (coopId: string) => _cache.caisse.filter(c => c.cooperativeId === coopId),
  save: async (item: OperationCaisse) => {
    await db.caisse.save(item);
    const idx = _cache.caisse.findIndex(c => c.id === item.id);
    if (idx >= 0) _cache.caisse[idx] = item;
    else _cache.caisse.push(item);
  },
  delete: async (id: string) => {
    await db.caisse.delete(id);
    _cache.caisse = _cache.caisse.filter(c => c.id !== id);
  }
};

export const avancesStore = {
  getAll: () => _cache.avances,
  getById: (id: string) => _cache.avances.find(a => a.id === id),
  getByCooperative: (coopId: string) => _cache.avances.filter(a => a.cooperativeId === coopId),
  save: async (item: Avance) => {
    await db.avances.save(item);
    const idx = _cache.avances.findIndex(a => a.id === item.id);
    if (idx >= 0) _cache.avances[idx] = item;
    else _cache.avances.push(item);
  },
  delete: async (id: string) => {
    await db.avances.delete(id);
    _cache.avances = _cache.avances.filter(a => a.id !== id);
  }
};

export const ventesStore = {
  getAll: () => _cache.ventes,
  getById: (id: string) => _cache.ventes.find(v => v.id === id),
  getByCooperative: (coopId: string) => _cache.ventes.filter(v => v.cooperativeId === coopId),
  save: async (item: Vente) => {
    await db.ventes.save(item);
    const idx = _cache.ventes.findIndex(v => v.id === item.id);
    if (idx >= 0) _cache.ventes[idx] = item;
    else _cache.ventes.push(item);
  },
  delete: async (id: string) => {
    await db.ventes.delete(id);
    _cache.ventes = _cache.ventes.filter(v => v.id !== id);
  }
};

export const ristournesStore = {
  getAll: () => _cache.ristournes,
  getById: (id: string) => _cache.ristournes.find(r => r.id === id),
  getByCooperative: (coopId: string) => _cache.ristournes.filter(r => r.cooperativeId === coopId),
  save: async (item: Ristourne) => {
    await db.ristournes.save(item);
    const idx = _cache.ristournes.findIndex(r => r.id === item.id);
    if (idx >= 0) _cache.ristournes[idx] = item;
    else _cache.ristournes.push(item);
  },
  delete: async (id: string) => {
    await db.ristournes.delete(id);
    _cache.ristournes = _cache.ristournes.filter(r => r.id !== id);
  }
};

export const auditStore = {
  getAll: () => _cache.audit,
  getById: (id: string) => _cache.audit.find(a => a.id === id),
  getByCooperative: (coopId: string) => _cache.audit.filter(a => a.cooperativeId === coopId),
  save: async (item: AuditEntry) => {
    await db.audit.save(item);
    const idx = _cache.audit.findIndex(a => a.id === item.id);
    if (idx >= 0) _cache.audit[idx] = item;
    else _cache.audit.push(item);
  },
  delete: async (id: string) => {
    await db.audit.delete(id);
    _cache.audit = _cache.audit.filter(a => a.id !== id);
  }
};
