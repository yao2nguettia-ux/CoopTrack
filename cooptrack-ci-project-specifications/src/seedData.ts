// ============================================================
// CoopTrack CI — Données de démonstration
// ============================================================
import { db, generateId, isDatabaseEmpty } from './database';
import {
  Cooperative, User, Section, Campagne, ConfigPrix,
  Membre, Achat, MouvementStock, OperationCaisse,
  Avance, Vente, Ristourne, Role
} from './types';

/*
╔══════════════════════════════════════════════════════════════════════════════╗
║                    IDENTIFIANTS DE TEST - CONFIDENTIEL                       ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  MOT DE PASSE UNIQUE : Coop@2026                                             ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  EMAIL                      │ RÔLE              │ NOM                        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  jkonan@coopaca.ci          │ Président         │ KONAN Kouadio Jean         ║
║  abamba@coopaca.ci          │ Gérant            │ BAMBA Adama                ║
║  ayao@coopaca.ci            │ Secrétaire        │ YAO Aya Marie              ║
║  mtraore@coopaca.ci         │ Trésorier         │ TRAORE Moussa              ║
║  ykouassi@coopaca.ci        │ Magasinier        │ KOUASSI Yves               ║
║  idiallo@coopaca.ci         │ Agent peseur      │ DIALLO Ibrahim             ║
║  skone@coopaca.ci           │ Délégué section   │ KONE Seydou                ║
║  fouattara@coopaca.ci       │ Comptable         │ OUATTARA Fatou             ║
╚══════════════════════════════════════════════════════════════════════════════╝
*/

export async function seedDemoData(): Promise<void> {
  // Vérifier si des données existent déjà
  const isEmpty = await isDatabaseEmpty();
  if (!isEmpty) {
    console.log('📦 Base de données déjà initialisée');
    return;
  }

  console.log('🌱 Initialisation des données de démonstration...');

  const coopId = generateId();
  const sectionIds: string[] = [];
  const membreIds: string[] = [];

  // ========== COOPÉRATIVE ==========
  const coop: Cooperative = {
    id: coopId,
    nom: 'COOPACA de Soubré',
    agrementCCC: 'CCC-CI-2024-0158',
    region: 'Nawa',
    departement: 'Soubré',
    ville: 'Soubré',
    responsable: 'KONAN Kouadio Jean',
    telephone: '+225 07 08 09 10 11',
    email: 'contact@coopaca-soubre.ci',
    seuilCaisseMin: 500000,
    seuilStockMin: 1000,
    createdAt: '2024-01-15T08:00:00.000Z'
  };
  await db.cooperatives.save(coop);

  // ========== SECTIONS ==========
  const sectionsData = [
    { nom: 'Section Soubré Centre', village: 'Soubré' },
    { nom: 'Section Méagui', village: 'Méagui' },
    { nom: 'Section Grand-Zattry', village: 'Grand-Zattry' },
    { nom: 'Section Oupoyo', village: 'Oupoyo' },
    { nom: 'Section Buyo', village: 'Buyo' },
  ];

  for (const s of sectionsData) {
    const section: Section = {
      id: generateId(),
      cooperativeId: coopId,
      nom: s.nom,
      village: s.village,
      delegue: ''
    };
    sectionIds.push(section.id);
    await db.sections.save(section);
  }

  // ========== UTILISATEURS ==========
  const usersData: Array<{ nom: string; prenom: string; email: string; role: Role; tel: string }> = [
    { nom: 'KONAN', prenom: 'Kouadio Jean', email: 'jkonan@coopaca.ci', role: 'president', tel: '+225 07 01 00 00 01' },
    { nom: 'BAMBA', prenom: 'Adama', email: 'abamba@coopaca.ci', role: 'gerant', tel: '+225 07 01 00 00 02' },
    { nom: 'YAO', prenom: 'Aya Marie', email: 'ayao@coopaca.ci', role: 'secretaire', tel: '+225 07 01 00 00 03' },
    { nom: 'TRAORE', prenom: 'Moussa', email: 'mtraore@coopaca.ci', role: 'tresorier', tel: '+225 07 01 00 00 04' },
    { nom: 'KOUASSI', prenom: 'Yves', email: 'ykouassi@coopaca.ci', role: 'magasinier', tel: '+225 07 01 00 00 05' },
    { nom: 'DIALLO', prenom: 'Ibrahim', email: 'idiallo@coopaca.ci', role: 'peseur', tel: '+225 07 01 00 00 06' },
    { nom: 'KONE', prenom: 'Seydou', email: 'skone@coopaca.ci', role: 'delegue', tel: '+225 07 01 00 00 07' },
    { nom: 'OUATTARA', prenom: 'Fatou', email: 'fouattara@coopaca.ci', role: 'comptable', tel: '+225 07 01 00 00 08' },
  ];

  for (const u of usersData) {
    const user: User = {
      id: generateId(),
      cooperativeId: coopId,
      nom: u.nom,
      prenom: u.prenom,
      email: u.email,
      telephone: u.tel,
      role: u.role,
      section: u.role === 'delegue' ? sectionIds[0] : undefined,
      status: 'validated',
      active: true,
      password: 'Coop@2026',
      createdAt: '2024-01-15T08:00:00.000Z'
    };
    await db.users.save(user);
  }

  // ========== CAMPAGNES ==========
  const campagnePrincipale: Campagne = {
    id: generateId(),
    cooperativeId: coopId,
    nom: 'Campagne Principale 2025-2026',
    type: 'principale',
    dateDebut: '2025-10-01',
    dateFin: '2026-09-30',
    active: true
  };
  await db.campagnes.save(campagnePrincipale);

  const campagneIntermediaire: Campagne = {
    id: generateId(),
    cooperativeId: coopId,
    nom: 'Petite Traite 2025',
    type: 'intermediaire',
    dateDebut: '2025-04-01',
    dateFin: '2025-09-30',
    active: false
  };
  await db.campagnes.save(campagneIntermediaire);

  // ========== CONFIGURATION PRIX ==========
  const prixConfigs: Array<{ produit: 'cacao' | 'cafe'; qualite: 'grade1' | 'grade2' | 'tout-venant'; prix: number }> = [
    { produit: 'cacao', qualite: 'grade1', prix: 1000 },
    { produit: 'cacao', qualite: 'grade2', prix: 900 },
    { produit: 'cacao', qualite: 'tout-venant', prix: 800 },
    { produit: 'cafe', qualite: 'grade1', prix: 750 },
    { produit: 'cafe', qualite: 'grade2', prix: 650 },
    { produit: 'cafe', qualite: 'tout-venant', prix: 550 },
  ];

  for (const p of prixConfigs) {
    const config: ConfigPrix = {
      id: generateId(),
      cooperativeId: coopId,
      produit: p.produit,
      qualite: p.qualite,
      campagneId: campagnePrincipale.id,
      prixKg: p.prix,
      dateEffet: '2025-10-01'
    };
    await db.configPrix.save(config);
  }

  // ========== MEMBRES / PRODUCTEURS ==========
  const membresData = [
    { nom: 'COULIBALY', prenom: 'Drissa', village: 'Soubré', culture: 'cacao' as const, parcelles: 4, superficie: 8.5 },
    { nom: 'TANOH', prenom: 'Akissi Marguerite', village: 'Méagui', culture: 'les_deux' as const, parcelles: 3, superficie: 6.2 },
    { nom: 'GBAGBO', prenom: 'Michel', village: 'Grand-Zattry', culture: 'cafe' as const, parcelles: 2, superficie: 4.0 },
    { nom: 'SORO', prenom: 'Amadou', village: 'Soubré', culture: 'cacao' as const, parcelles: 5, superficie: 12.0 },
    { nom: 'ASSI', prenom: 'Berthe Yvonne', village: 'Méagui', culture: 'cacao' as const, parcelles: 3, superficie: 7.5 },
    { nom: 'DIABATE', prenom: 'Issouf', village: 'Oupoyo', culture: 'cacao' as const, parcelles: 6, superficie: 15.0 },
    { nom: 'KOFFI', prenom: 'Amani François', village: 'Buyo', culture: 'les_deux' as const, parcelles: 4, superficie: 9.0 },
    { nom: 'TOURE', prenom: 'Fatoumata', village: 'Grand-Zattry', culture: 'cafe' as const, parcelles: 2, superficie: 3.5 },
    { nom: 'ZOUNGRANA', prenom: 'Paul', village: 'Soubré', culture: 'cacao' as const, parcelles: 3, superficie: 7.0 },
    { nom: 'AHOUNOU', prenom: 'Celestine', village: 'Méagui', culture: 'cacao' as const, parcelles: 4, superficie: 8.0 },
    { nom: 'KOUAME', prenom: 'N\'Guessan Bernard', village: 'Oupoyo', culture: 'cacao' as const, parcelles: 5, superficie: 11.0 },
    { nom: 'SESSOU', prenom: 'Komlan', village: 'Buyo', culture: 'les_deux' as const, parcelles: 3, superficie: 6.5 },
    { nom: 'DIOMANDE', prenom: 'Lacina', village: 'Soubré', culture: 'cacao' as const, parcelles: 4, superficie: 9.5 },
    { nom: 'YEBOUA', prenom: 'Affoue Jeanne', village: 'Grand-Zattry', culture: 'cacao' as const, parcelles: 2, superficie: 4.5 },
    { nom: 'SANOGO', prenom: 'Bakary', village: 'Méagui', culture: 'cacao' as const, parcelles: 6, superficie: 14.0 },
  ];

  for (let i = 0; i < membresData.length; i++) {
    const m = membresData[i];
    const membre: Membre = {
      id: generateId(),
      cooperativeId: coopId,
      numero: `PRD-${String(i + 1).padStart(4, '0')}`,
      carteProducteurCCC: `CCC-CI-${String(100000 + i)}`,
      nom: m.nom,
      prenom: m.prenom,
      dateNaissance: `${1965 + (i % 25)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      lieuOrigine: m.village,
      numeroCNI: `CI${String(2000000 + i * 1234)}`,
      contact: `+225 05 ${String(i).padStart(2, '0')} ${String(10 + i).padStart(2, '0')} ${String(20 + i).padStart(2, '0')} ${String(30 + i).padStart(2, '0')}`,
      village: m.village,
      sectionId: sectionIds[i % sectionIds.length],
      nombreParcelles: m.parcelles,
      superficieTotale: m.superficie,
      typeCulture: m.culture,
      estimationProduction: Math.round(m.superficie * 450),
      compteMobileMoney: `+225 07 ${String(i).padStart(2, '0')} ${String(50 + i).padStart(2, '0')} ${String(60 + i).padStart(2, '0')} ${String(70 + i).padStart(2, '0')}`,
      operateur: (['Orange', 'MTN', 'Wave', 'Moov'] as const)[i % 4],
      actif: true,
      createdAt: '2024-02-01T10:00:00.000Z'
    };
    membreIds.push(membre.id);
    await db.membres.save(membre);
  }

  // ========== ACHATS ==========
  const achatsData = [
    { producteurIdx: 0, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 12, poidsBrut: 780, date: '2025-10-15' },
    { producteurIdx: 1, produit: 'cacao' as const, qualite: 'grade2' as const, nbSacs: 8, poidsBrut: 520, date: '2025-10-18' },
    { producteurIdx: 2, produit: 'cafe' as const, qualite: 'grade1' as const, nbSacs: 6, poidsBrut: 390, date: '2025-10-22' },
    { producteurIdx: 3, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 15, poidsBrut: 975, date: '2025-10-25' },
    { producteurIdx: 4, produit: 'cacao' as const, qualite: 'tout-venant' as const, nbSacs: 7, poidsBrut: 455, date: '2025-11-02' },
    { producteurIdx: 5, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 20, poidsBrut: 1300, date: '2025-11-05' },
    { producteurIdx: 6, produit: 'cafe' as const, qualite: 'grade2' as const, nbSacs: 9, poidsBrut: 585, date: '2025-11-10' },
    { producteurIdx: 7, produit: 'cafe' as const, qualite: 'grade1' as const, nbSacs: 5, poidsBrut: 325, date: '2025-11-12' },
    { producteurIdx: 0, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 18, poidsBrut: 1170, date: '2025-11-20' },
    { producteurIdx: 8, produit: 'cacao' as const, qualite: 'grade2' as const, nbSacs: 10, poidsBrut: 650, date: '2025-11-25' },
    { producteurIdx: 9, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 14, poidsBrut: 910, date: '2025-12-01' },
    { producteurIdx: 10, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 16, poidsBrut: 1040, date: '2025-12-05' },
    { producteurIdx: 11, produit: 'cacao' as const, qualite: 'tout-venant' as const, nbSacs: 8, poidsBrut: 520, date: '2025-12-10' },
    { producteurIdx: 12, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 22, poidsBrut: 1430, date: '2025-12-15' },
    { producteurIdx: 3, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 13, poidsBrut: 845, date: '2025-12-20' },
    { producteurIdx: 5, produit: 'cacao' as const, qualite: 'grade2' as const, nbSacs: 11, poidsBrut: 715, date: '2026-01-05' },
    { producteurIdx: 13, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 9, poidsBrut: 585, date: '2026-01-10' },
    { producteurIdx: 14, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 25, poidsBrut: 1625, date: '2026-01-15' },
    { producteurIdx: 1, produit: 'cafe' as const, qualite: 'grade1' as const, nbSacs: 7, poidsBrut: 455, date: '2026-01-20' },
    { producteurIdx: 6, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 12, poidsBrut: 780, date: '2026-01-25' },
    { producteurIdx: 0, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 20, poidsBrut: 1300, date: '2026-02-01' },
    { producteurIdx: 4, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 15, poidsBrut: 975, date: '2026-02-05' },
    { producteurIdx: 9, produit: 'cacao' as const, qualite: 'grade2' as const, nbSacs: 10, poidsBrut: 650, date: '2026-02-10' },
    { producteurIdx: 11, produit: 'cafe' as const, qualite: 'grade1' as const, nbSacs: 8, poidsBrut: 520, date: '2026-02-15' },
    { producteurIdx: 3, produit: 'cacao' as const, qualite: 'grade1' as const, nbSacs: 17, poidsBrut: 1105, date: '2026-02-20' },
  ];

  for (let i = 0; i < achatsData.length; i++) {
    const a = achatsData[i];
    const tareSac = 0.5;
    const tareTotal = a.nbSacs * tareSac;
    const poidsNet = a.poidsBrut - tareTotal;
    const prixKg = a.produit === 'cacao'
      ? (a.qualite === 'grade1' ? 1000 : a.qualite === 'grade2' ? 900 : 800)
      : (a.qualite === 'grade1' ? 750 : a.qualite === 'grade2' ? 650 : 550);
    const montantBrut = poidsNet * prixKg;
    const numero = `ACH-2026-${String(i + 1).padStart(5, '0')}`;

    const achat: Achat = {
      id: generateId(),
      cooperativeId: coopId,
      numero,
      date: a.date,
      producteurId: membreIds[a.producteurIdx],
      produit: a.produit,
      qualite: a.qualite,
      campagneId: campagnePrincipale.id,
      nbSacs: a.nbSacs,
      poidsBrut: a.poidsBrut,
      tareSac,
      tareTotal,
      poidsNet,
      humidite: 7 + Math.random() * 3,
      prixKg,
      montantBrut,
      avanceDeduite: 0,
      montantNet: montantBrut,
      modePaiement: i % 3 === 0 ? 'mobile_money' : 'especes',
      agentPeseur: 'DIALLO Ibrahim',
      statut: 'valide',
      createdAt: a.date + 'T10:00:00.000Z'
    };
    await db.achats.save(achat);

    // Mouvement de stock (entrée)
    const mouvement: MouvementStock = {
      id: generateId(),
      cooperativeId: coopId,
      date: a.date,
      type: 'entree',
      produit: a.produit,
      qualite: a.qualite,
      campagneId: campagnePrincipale.id,
      quantite: poidsNet,
      reference: numero,
      motif: 'Achat producteur',
      createdAt: a.date + 'T10:00:00.000Z'
    };
    await db.mouvements.save(mouvement);
  }

  // ========== OPÉRATIONS DE CAISSE ==========
  const caisseData = [
    { type: 'recette' as const, categorie: 'Apport initial', desc: 'Fond de caisse campagne 2025-2026', montant: 8000000, date: '2025-10-01' },
    { type: 'depense' as const, categorie: 'Achat produit', desc: 'Paiement achats octobre 2025', montant: 2500000, date: '2025-10-30' },
    { type: 'depense' as const, categorie: 'Fonctionnement', desc: 'Carburant véhicules', montant: 150000, date: '2025-11-05' },
    { type: 'depense' as const, categorie: 'Achat produit', desc: 'Paiement achats novembre 2025', montant: 3200000, date: '2025-11-28' },
    { type: 'recette' as const, categorie: 'Vente produit', desc: 'Vente cacao lot 1 - CARGILL', montant: 4500000, date: '2025-12-10' },
    { type: 'depense' as const, categorie: 'Fonctionnement', desc: 'Salaires personnel', montant: 450000, date: '2025-12-15' },
    { type: 'depense' as const, categorie: 'Achat produit', desc: 'Paiement achats décembre 2025', montant: 2800000, date: '2025-12-28' },
    { type: 'depense' as const, categorie: 'Fonctionnement', desc: 'Fournitures bureau', montant: 85000, date: '2026-01-05' },
    { type: 'recette' as const, categorie: 'Vente produit', desc: 'Vente cacao lot 2 - OLAM', montant: 5200000, date: '2026-01-20' },
    { type: 'depense' as const, categorie: 'Achat produit', desc: 'Paiement achats janvier 2026', montant: 3500000, date: '2026-01-30' },
    { type: 'depense' as const, categorie: 'Fonctionnement', desc: 'Entretien magasin', montant: 120000, date: '2026-02-05' },
    { type: 'recette' as const, categorie: 'Vente produit', desc: 'Vente café lot 1 - NESTLE', montant: 1800000, date: '2026-02-15' },
    { type: 'depense' as const, categorie: 'Fonctionnement', desc: 'Salaires personnel février', montant: 450000, date: '2026-02-20' },
  ];

  for (const op of caisseData) {
    const operation: OperationCaisse = {
      id: generateId(),
      cooperativeId: coopId,
      date: op.date,
      type: op.type,
      categorie: op.categorie,
      description: op.desc,
      montant: op.montant,
      reference: '',
      agent: 'TRAORE Moussa',
      createdAt: op.date + 'T14:00:00.000Z'
    };
    await db.caisse.save(operation);
  }

  // ========== AVANCES ==========
  const avancesData = [
    { producteurIdx: 2, montant: 150000, motif: 'Avance sur récolte', date: '2025-10-10' },
    { producteurIdx: 7, montant: 100000, motif: 'Besoin urgent famille', date: '2025-11-15' },
    { producteurIdx: 13, montant: 200000, motif: 'Achat intrants', date: '2025-12-01' },
  ];

  for (const av of avancesData) {
    const avance: Avance = {
      id: generateId(),
      cooperativeId: coopId,
      date: av.date,
      producteurId: membreIds[av.producteurIdx],
      montant: av.montant,
      montantRembourse: av.montant * 0.5,
      solde: av.montant * 0.5,
      statut: 'en_cours',
      motif: av.motif,
      createdAt: av.date + 'T09:00:00.000Z'
    };
    await db.avances.save(avance);
  }

  // ========== VENTES ==========
  const ventesData = [
    { acheteur: 'CARGILL CI', produit: 'cacao' as const, qualite: 'grade1' as const, qte: 3500, prixVente: 1250, date: '2025-12-10', statut: 'payee' as const },
    { acheteur: 'OLAM International', produit: 'cacao' as const, qualite: 'grade1' as const, qte: 4000, prixVente: 1280, date: '2026-01-20', statut: 'payee' as const },
    { acheteur: 'NESTLE Côte d\'Ivoire', produit: 'cafe' as const, qualite: 'grade1' as const, qte: 2400, prixVente: 950, date: '2026-02-15', statut: 'payee' as const },
    { acheteur: 'Barry Callebaut', produit: 'cacao' as const, qualite: 'grade2' as const, qte: 2000, prixVente: 1150, date: '2026-02-25', statut: 'livree' as const },
    { acheteur: 'SACO SA', produit: 'cacao' as const, qualite: 'grade1' as const, qte: 3000, prixVente: 1300, date: '2026-03-01', statut: 'en_cours' as const },
  ];

  for (let i = 0; i < ventesData.length; i++) {
    const v = ventesData[i];
    const coutMoyen = v.produit === 'cacao' ? (v.qualite === 'grade1' ? 1000 : 900) : 750;
    const montantTotal = v.qte * v.prixVente;
    const margeBrute = (v.prixVente - coutMoyen) * v.qte;
    const numero = `VTE-2026-${String(i + 1).padStart(5, '0')}`;

    const vente: Vente = {
      id: generateId(),
      cooperativeId: coopId,
      numero,
      date: v.date,
      acheteur: v.acheteur,
      produit: v.produit,
      qualite: v.qualite,
      campagneId: campagnePrincipale.id,
      quantite: v.qte,
      prixVenteKg: v.prixVente,
      montantTotal,
      coutAchatMoyen: coutMoyen,
      margeBrute,
      statut: v.statut,
      createdAt: v.date + 'T11:00:00.000Z'
    };
    await db.ventes.save(vente);

    // Mouvement de stock (sortie) pour ventes livrées ou payées
    if (v.statut !== 'en_cours') {
      const mouvement: MouvementStock = {
        id: generateId(),
        cooperativeId: coopId,
        date: v.date,
        type: 'sortie',
        produit: v.produit,
        qualite: v.qualite,
        campagneId: campagnePrincipale.id,
        quantite: v.qte,
        reference: numero,
        motif: `Vente ${v.acheteur}`,
        createdAt: v.date + 'T11:00:00.000Z'
      };
      await db.mouvements.save(mouvement);
    }
  }

  // ========== RISTOURNES ==========
  const ristourneParKg = 50;
  const ristourneProducteurs = [0, 3, 5, 12, 14];
  
  for (let i = 0; i < ristourneProducteurs.length; i++) {
    const idx = ristourneProducteurs[i];
    const producteurAchats = achatsData.filter(a => a.producteurIdx === idx);
    const totalKg = producteurAchats.reduce((sum, a) => {
      return sum + (a.poidsBrut - (a.nbSacs * 0.5));
    }, 0);

    const ristourne: Ristourne = {
      id: generateId(),
      cooperativeId: coopId,
      campagneId: campagnePrincipale.id,
      producteurId: membreIds[idx],
      totalAcheteKg: totalKg,
      montant: Math.round(totalKg * ristourneParKg),
      statut: i < 2 ? 'payee' : i < 4 ? 'validee' : 'calculee',
      datePaiement: i < 2 ? '2026-02-28' : undefined,
      createdAt: '2026-02-25T10:00:00.000Z'
    };
    await db.ristournes.save(ristourne);
  }

  console.log('✅ Données de démonstration chargées avec succès');
}
