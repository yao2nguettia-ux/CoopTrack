// ============================================================
// CoopTrack CI — Types & Interfaces
// ============================================================

export type Role =
  | 'president'
  | 'gerant'
  | 'secretaire'
  | 'tresorier'
  | 'magasinier'
  | 'peseur'
  | 'delegue'
  | 'comptable';

export type AccountStatus = 'validated' | 'pending' | 'refused';

export interface User {
  id: string;
  cooperativeId: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  role: Role;
  section?: string;
  status: AccountStatus;
  active: boolean;
  password: string; // hashed in real app, plain for demo
  createdAt: string;
}

export interface Cooperative {
  id: string;
  nom: string;
  agrementCCC: string;
  region: string;
  departement: string;
  ville: string;
  responsable: string;
  telephone: string;
  email: string;
  seuilCaisseMin: number;
  seuilStockMin: number;
  logo?: string;
  createdAt: string;
}

export interface Section {
  id: string;
  cooperativeId: string;
  nom: string;
  village: string;
  delegue: string;
}

export interface Campagne {
  id: string;
  cooperativeId: string;
  nom: string;
  type: 'principale' | 'intermediaire';
  dateDebut: string;
  dateFin: string;
  active: boolean;
}

export type Produit = 'cacao' | 'cafe';
export type Qualite = 'grade1' | 'grade2' | 'tout-venant';
export type ModePaiement = 'especes' | 'mobile_money';

export interface ConfigPrix {
  id: string;
  cooperativeId: string;
  produit: Produit;
  qualite: Qualite;
  campagneId: string;
  prixKg: number;
  dateEffet: string;
}

export interface Membre {
  id: string;
  cooperativeId: string;
  numero: string;
  carteProducteurCCC: string;
  nom: string;
  prenom: string;
  dateNaissance: string;
  lieuOrigine: string;
  numeroCNI: string;
  contact: string;
  village: string;
  sectionId: string;
  nombreParcelles: number;
  superficieTotale: number;
  typeCulture: 'cacao' | 'cafe' | 'les_deux';
  estimationProduction: number;
  compteMobileMoney: string;
  operateur: 'Orange' | 'MTN' | 'Wave' | 'Moov';
  actif: boolean;
  createdAt: string;
}

export type AchatStatus = 'valide' | 'annule';

export interface Achat {
  id: string;
  cooperativeId: string;
  numero: string;
  date: string;
  producteurId: string;
  produit: Produit;
  qualite: Qualite;
  campagneId: string;
  nbSacs: number;
  poidsBrut: number;
  tareSac: number;
  tareTotal: number;
  poidsNet: number;
  humidite: number;
  prixKg: number;
  montantBrut: number;
  avanceDeduite: number;
  montantNet: number;
  modePaiement: ModePaiement;
  agentPeseur: string;
  statut: AchatStatus;
  createdAt: string;
}

export type MouvementType = 'entree' | 'sortie' | 'perte' | 'ajustement';

export interface MouvementStock {
  id: string;
  cooperativeId: string;
  date: string;
  type: MouvementType;
  produit: Produit;
  qualite: Qualite;
  campagneId: string;
  quantite: number;
  reference: string;
  motif: string;
  createdAt: string;
}

export type OperationType = 'recette' | 'depense';

export interface OperationCaisse {
  id: string;
  cooperativeId: string;
  date: string;
  type: OperationType;
  categorie: string;
  description: string;
  montant: number;
  reference: string;
  agent: string;
  createdAt: string;
}

export interface Avance {
  id: string;
  cooperativeId: string;
  date: string;
  producteurId: string;
  montant: number;
  montantRembourse: number;
  solde: number;
  statut: 'en_cours' | 'rembourse';
  motif: string;
  createdAt: string;
}

export type VenteStatus = 'en_cours' | 'livree' | 'payee';

export interface Vente {
  id: string;
  cooperativeId: string;
  numero: string;
  date: string;
  acheteur: string;
  produit: Produit;
  qualite: Qualite;
  campagneId: string;
  quantite: number;
  prixVenteKg: number;
  montantTotal: number;
  coutAchatMoyen: number;
  margeBrute: number;
  statut: VenteStatus;
  createdAt: string;
}

export type RistourneStatus = 'calculee' | 'validee' | 'payee';

export interface Ristourne {
  id: string;
  cooperativeId: string;
  campagneId: string;
  producteurId: string;
  totalAcheteKg: number;
  montant: number;
  statut: RistourneStatus;
  datePaiement?: string;
  createdAt: string;
}

export interface AuditEntry {
  id: string;
  cooperativeId: string;
  userId: string;
  userName: string;
  action: string;
  detail: string;
  timestamp: string;
}

// Navigation
export type Page =
  | 'dashboard'
  | 'membres'
  | 'achats'
  | 'stocks'
  | 'caisse'
  | 'ventes'
  | 'ristournes'
  | 'rapports'
  | 'parametres'
  | 'login'
  | 'register';
