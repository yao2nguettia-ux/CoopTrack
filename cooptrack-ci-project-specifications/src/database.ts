// ============================================================
// CoopTrack CI — IndexedDB Database
// Base de données persistante côté client
// ============================================================
import { openDB, IDBPDatabase } from 'idb';
import {
  User, Cooperative, Section, Campagne, ConfigPrix,
  Membre, Achat, MouvementStock, OperationCaisse,
  Avance, Vente, Ristourne, AuditEntry, Role
} from './types';

const DB_NAME = 'CoopTrackCI';
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

// Initialisation de la base de données
export async function initDatabase(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Créer les object stores
      const stores = [
        'cooperatives', 'users', 'sections', 'campagnes', 'configPrix',
        'membres', 'achats', 'mouvements', 'caisse', 'avances', 'ventes',
        'ristournes', 'audit', 'counters'
      ];
      
      stores.forEach(storeName => {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      });
    },
  });

  return dbInstance;
}

// Obtenir l'instance de la DB
export async function getDB(): Promise<IDBPDatabase> {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

// ============================================================
// Utilitaires
// ============================================================

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export async function generateNumero(prefix: string): Promise<string> {
  const db = await getDB();
  const year = new Date().getFullYear();
  const key = `${prefix}_${year}`;
  
  let counter = await db.get('counters', key);
  const newValue = (counter?.value || 0) + 1;
  await db.put('counters', { id: key, value: newValue });
  
  return `${prefix}-${year}-${String(newValue).padStart(5, '0')}`;
}

// ============================================================
// Database API
// ============================================================

export const db = {
  // ---- Cooperatives ----
  cooperatives: {
    async getAll(): Promise<Cooperative[]> {
      const database = await getDB();
      return database.getAll('cooperatives');
    },
    async getById(id: string): Promise<Cooperative | undefined> {
      const database = await getDB();
      return database.get('cooperatives', id);
    },
    async save(item: Cooperative): Promise<void> {
      const database = await getDB();
      await database.put('cooperatives', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('cooperatives', id);
    }
  },

  // ---- Users ----
  users: {
    async getAll(): Promise<User[]> {
      const database = await getDB();
      return database.getAll('users');
    },
    async getById(id: string): Promise<User | undefined> {
      const database = await getDB();
      return database.get('users', id);
    },
    async getByEmail(email: string): Promise<User | undefined> {
      const database = await getDB();
      const all = await database.getAll('users') as User[];
      return all.find(u => u.email.toLowerCase() === email.toLowerCase());
    },
    async getByCooperative(coopId: string): Promise<User[]> {
      const database = await getDB();
      const all = await database.getAll('users') as User[];
      return all.filter(u => u.cooperativeId === coopId);
    },
    async save(item: User): Promise<void> {
      const database = await getDB();
      await database.put('users', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('users', id);
    }
  },

  // ---- Sections ----
  sections: {
    async getAll(): Promise<Section[]> {
      const database = await getDB();
      return database.getAll('sections');
    },
    async getById(id: string): Promise<Section | undefined> {
      const database = await getDB();
      return database.get('sections', id);
    },
    async getByCooperative(coopId: string): Promise<Section[]> {
      const database = await getDB();
      const all = await database.getAll('sections') as Section[];
      return all.filter(s => s.cooperativeId === coopId);
    },
    async save(item: Section): Promise<void> {
      const database = await getDB();
      await database.put('sections', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('sections', id);
    }
  },

  // ---- Campagnes ----
  campagnes: {
    async getAll(): Promise<Campagne[]> {
      const database = await getDB();
      return database.getAll('campagnes');
    },
    async getById(id: string): Promise<Campagne | undefined> {
      const database = await getDB();
      return database.get('campagnes', id);
    },
    async getByCooperative(coopId: string): Promise<Campagne[]> {
      const database = await getDB();
      const all = await database.getAll('campagnes') as Campagne[];
      return all.filter(c => c.cooperativeId === coopId);
    },
    async save(item: Campagne): Promise<void> {
      const database = await getDB();
      await database.put('campagnes', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('campagnes', id);
    }
  },

  // ---- ConfigPrix ----
  configPrix: {
    async getAll(): Promise<ConfigPrix[]> {
      const database = await getDB();
      return database.getAll('configPrix');
    },
    async getById(id: string): Promise<ConfigPrix | undefined> {
      const database = await getDB();
      return database.get('configPrix', id);
    },
    async getByCooperative(coopId: string): Promise<ConfigPrix[]> {
      const database = await getDB();
      const all = await database.getAll('configPrix') as ConfigPrix[];
      return all.filter(c => c.cooperativeId === coopId);
    },
    async save(item: ConfigPrix): Promise<void> {
      const database = await getDB();
      await database.put('configPrix', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('configPrix', id);
    }
  },

  // ---- Membres ----
  membres: {
    async getAll(): Promise<Membre[]> {
      const database = await getDB();
      return database.getAll('membres');
    },
    async getById(id: string): Promise<Membre | undefined> {
      const database = await getDB();
      return database.get('membres', id);
    },
    async getByCooperative(coopId: string): Promise<Membre[]> {
      const database = await getDB();
      const all = await database.getAll('membres') as Membre[];
      return all.filter(m => m.cooperativeId === coopId);
    },
    async save(item: Membre): Promise<void> {
      const database = await getDB();
      await database.put('membres', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('membres', id);
    }
  },

  // ---- Achats ----
  achats: {
    async getAll(): Promise<Achat[]> {
      const database = await getDB();
      return database.getAll('achats');
    },
    async getById(id: string): Promise<Achat | undefined> {
      const database = await getDB();
      return database.get('achats', id);
    },
    async getByCooperative(coopId: string): Promise<Achat[]> {
      const database = await getDB();
      const all = await database.getAll('achats') as Achat[];
      return all.filter(a => a.cooperativeId === coopId);
    },
    async save(item: Achat): Promise<void> {
      const database = await getDB();
      await database.put('achats', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('achats', id);
    }
  },

  // ---- Mouvements ----
  mouvements: {
    async getAll(): Promise<MouvementStock[]> {
      const database = await getDB();
      return database.getAll('mouvements');
    },
    async getById(id: string): Promise<MouvementStock | undefined> {
      const database = await getDB();
      return database.get('mouvements', id);
    },
    async getByCooperative(coopId: string): Promise<MouvementStock[]> {
      const database = await getDB();
      const all = await database.getAll('mouvements') as MouvementStock[];
      return all.filter(m => m.cooperativeId === coopId);
    },
    async save(item: MouvementStock): Promise<void> {
      const database = await getDB();
      await database.put('mouvements', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('mouvements', id);
    }
  },

  // ---- Caisse ----
  caisse: {
    async getAll(): Promise<OperationCaisse[]> {
      const database = await getDB();
      return database.getAll('caisse');
    },
    async getById(id: string): Promise<OperationCaisse | undefined> {
      const database = await getDB();
      return database.get('caisse', id);
    },
    async getByCooperative(coopId: string): Promise<OperationCaisse[]> {
      const database = await getDB();
      const all = await database.getAll('caisse') as OperationCaisse[];
      return all.filter(c => c.cooperativeId === coopId);
    },
    async save(item: OperationCaisse): Promise<void> {
      const database = await getDB();
      await database.put('caisse', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('caisse', id);
    }
  },

  // ---- Avances ----
  avances: {
    async getAll(): Promise<Avance[]> {
      const database = await getDB();
      return database.getAll('avances');
    },
    async getById(id: string): Promise<Avance | undefined> {
      const database = await getDB();
      return database.get('avances', id);
    },
    async getByCooperative(coopId: string): Promise<Avance[]> {
      const database = await getDB();
      const all = await database.getAll('avances') as Avance[];
      return all.filter(a => a.cooperativeId === coopId);
    },
    async save(item: Avance): Promise<void> {
      const database = await getDB();
      await database.put('avances', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('avances', id);
    }
  },

  // ---- Ventes ----
  ventes: {
    async getAll(): Promise<Vente[]> {
      const database = await getDB();
      return database.getAll('ventes');
    },
    async getById(id: string): Promise<Vente | undefined> {
      const database = await getDB();
      return database.get('ventes', id);
    },
    async getByCooperative(coopId: string): Promise<Vente[]> {
      const database = await getDB();
      const all = await database.getAll('ventes') as Vente[];
      return all.filter(v => v.cooperativeId === coopId);
    },
    async save(item: Vente): Promise<void> {
      const database = await getDB();
      await database.put('ventes', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('ventes', id);
    }
  },

  // ---- Ristournes ----
  ristournes: {
    async getAll(): Promise<Ristourne[]> {
      const database = await getDB();
      return database.getAll('ristournes');
    },
    async getById(id: string): Promise<Ristourne | undefined> {
      const database = await getDB();
      return database.get('ristournes', id);
    },
    async getByCooperative(coopId: string): Promise<Ristourne[]> {
      const database = await getDB();
      const all = await database.getAll('ristournes') as Ristourne[];
      return all.filter(r => r.cooperativeId === coopId);
    },
    async save(item: Ristourne): Promise<void> {
      const database = await getDB();
      await database.put('ristournes', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('ristournes', id);
    }
  },

  // ---- Audit ----
  audit: {
    async getAll(): Promise<AuditEntry[]> {
      const database = await getDB();
      return database.getAll('audit');
    },
    async getById(id: string): Promise<AuditEntry | undefined> {
      const database = await getDB();
      return database.get('audit', id);
    },
    async getByCooperative(coopId: string): Promise<AuditEntry[]> {
      const database = await getDB();
      const all = await database.getAll('audit') as AuditEntry[];
      return all.filter(a => a.cooperativeId === coopId);
    },
    async save(item: AuditEntry): Promise<void> {
      const database = await getDB();
      await database.put('audit', item);
    },
    async delete(id: string): Promise<void> {
      const database = await getDB();
      await database.delete('audit', id);
    }
  }
};

// ============================================================
// Session Management
// ============================================================

const SESSION_KEY = 'cooptrack_session';

export function setSession(user: User): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function getSession(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

// ============================================================
// Audit Logger
// ============================================================

export async function logAudit(
  coopId: string,
  userId: string,
  userName: string,
  action: string,
  detail: string
): Promise<void> {
  const entry: AuditEntry = {
    id: generateId(),
    cooperativeId: coopId,
    userId,
    userName,
    action,
    detail,
    timestamp: new Date().toISOString()
  };
  await db.audit.save(entry);
}

// ============================================================
// Role Labels & Permissions
// ============================================================

export const ROLE_LABELS: Record<Role, string> = {
  president: 'Président du CA',
  gerant: 'Gérant / Directeur',
  secretaire: 'Secrétaire',
  tresorier: 'Trésorier',
  magasinier: 'Magasinier',
  peseur: 'Agent peseur',
  delegue: 'Délégué de section',
  comptable: 'Comptable'
};

export function canAccess(role: Role, module: string): boolean {
  const matrix: Record<string, Role[]> = {
    dashboard: ['president', 'gerant', 'secretaire', 'tresorier', 'magasinier', 'peseur', 'delegue', 'comptable'],
    membres: ['president', 'gerant', 'secretaire', 'tresorier', 'magasinier', 'peseur', 'delegue', 'comptable'],
    achats: ['president', 'gerant', 'secretaire', 'tresorier', 'magasinier', 'peseur', 'delegue', 'comptable'],
    stocks: ['president', 'gerant', 'secretaire', 'tresorier', 'magasinier', 'comptable'],
    caisse: ['president', 'gerant', 'tresorier', 'comptable'],
    ventes: ['president', 'gerant', 'secretaire', 'tresorier', 'magasinier', 'comptable'],
    ristournes: ['president', 'gerant', 'secretaire', 'tresorier', 'delegue', 'comptable'],
    rapports: ['president', 'gerant', 'secretaire', 'tresorier', 'comptable'],
    parametres: ['president', 'gerant', 'secretaire'],
  };
  return matrix[module]?.includes(role) ?? false;
}

export function canCreate(role: Role, module: string): boolean {
  const matrix: Record<string, Role[]> = {
    membres: ['president', 'gerant', 'secretaire', 'peseur'],
    achats: ['president', 'gerant', 'peseur'],
    stocks: ['president', 'gerant', 'magasinier'],
    caisse: ['president', 'gerant', 'tresorier'],
    ventes: ['president', 'gerant', 'magasinier'],
    ristournes: ['president', 'gerant', 'tresorier'],
  };
  return matrix[module]?.includes(role) ?? false;
}

// ============================================================
// Réinitialisation de la base de données
// ============================================================

export async function resetDatabase(): Promise<void> {
  const database = await getDB();
  const storeNames = [
    'cooperatives', 'users', 'sections', 'campagnes', 'configPrix',
    'membres', 'achats', 'mouvements', 'caisse', 'avances', 'ventes',
    'ristournes', 'audit', 'counters'
  ];
  
  for (const store of storeNames) {
    try {
      await database.clear(store);
    } catch (e) {
      console.warn(`Could not clear store ${store}`, e);
    }
  }
}

// ============================================================
// Vérifier si la DB a des données
// ============================================================

export async function isDatabaseEmpty(): Promise<boolean> {
  const coops = await db.cooperatives.getAll();
  return coops.length === 0;
}
