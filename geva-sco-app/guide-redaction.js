/*
 * guide-redaction.js — Guide de rédaction du GEVA-Sco réexamen
 *
 * Pour chaque partie du formulaire :
 *  - "textes" : ce que disent les textes officiels (reformulé, avec la référence) ;
 *  - "items"  : observables à cocher ou à compléter rapidement par l'enseignant.
 *    Les réponses deviennent des constats « dits » (source : Guide de rédaction) que l'IA
 *    utilise pour rédiger, au même titre que les constats tirés des documents importés.
 *
 * Références :
 *  [ARR]  Arrêté du 6 février 2015 relatif au document de recueil d'informations (GEVA-Sco), BO n° 8 du 19 février 2015.
 *  [MAN]  Manuel d'utilisation du GEVA-Sco, DGESCO / CNSA, septembre 2016 (éduscol).
 *  [LPI]  Fiche métier « Création d'un GEVA-Sco réexamen », Livret de parcours inclusif, DGESCO, avril 2025.
 *  [NORD] Document d'aide à l'utilisation du GEVA-Sco, DSDEN du Nord, octobre 2018.
 *
 * Les listes d'observables marquées « proposition » ne viennent pas des textes : ce sont des repères
 * de terrain, non exhaustifs, à enrichir. Ce fichier peut être modifié librement.
 */
(function (root) {
  'use strict';

  const REFS = {
    ARR: 'Arrêté du 6 février 2015 (GEVA-Sco), BO n° 8 du 19 février 2015',
    MAN: 'Manuel d’utilisation du GEVA-Sco, DGESCO-CNSA, septembre 2016',
    LPI: 'Fiche « Création d’un GEVA-Sco réexamen », Livret de parcours inclusif, DGESCO, avril 2025',
    NORD: 'Document d’aide à l’utilisation du GEVA-Sco, DSDEN du Nord, octobre 2018',
  };

  // Principes généraux transmis à l'IA et affichés dans l'application.
  const PRINCIPES = [
    { t: 'Le GEVA-Sco réexamen est renseigné lors de la réunion de l’équipe de suivi de la scolarisation (ESS) et en constitue le compte rendu.', ref: 'ARR' },
    { t: 'C’est un document collectif : l’analyse croise les observations de chacun, la famille y est associée ; il ne se remplit pas comme un questionnaire individuel.', ref: 'MAN' },
    { t: 'Il décrit des observations sur la scolarité : ce n’est ni une conclusion de l’équipe ni une prescription, et son contenu n’est pas opposable comme une décision de la CDAPH.', ref: 'MAN' },
    { t: 'Il ne couvre que les temps de vie liés à la scolarité.', ref: 'MAN' },
    { t: 'Il reste synthétique et ne renvoie pas aux comptes rendus ou bilans des professionnels.', ref: 'MAN' },
    { t: 'Les points de vue divergents de l’élève, de la famille ou des professionnels peuvent être notés.', ref: 'MAN' },
    { t: 'L’équipe éducative le complète en partie avant l’ESS ; l’enseignant référent le finalise pendant la réunion.', ref: 'NORD' },
    { t: 'Dans le LPI, seuls l’enseignant référent et le directeur d’école peuvent finaliser le GEVA-Sco réexamen.', ref: 'LPI' },
  ];

  const COTATION = [
    { t: 'La réalisation est comparée à celle attendue d’un élève de la même classe d’âge sans problème de santé, en tenant compte de la fatigabilité, de la lenteur ou de la douleur.', ref: 'MAN' },
    { t: 'On cote la réalisation habituelle (fréquence, régularité), telle qu’elle se fait au quotidien dans l’environnement de l’élève.', ref: 'MAN' },
    { t: 'Les aides en place influencent la cote et sont décrites dans les cadres 1 et 2. En réexamen, l’aide humaine est prise en compte.', ref: 'MAN' },
    { t: 'C et D exigent un commentaire ; commenter aussi A et B est fortement conseillé.', ref: 'MAN' },
    { t: 'La cotation n’est pas une note et ne valorise pas un progrès ; on ne coche pas entre deux cases.', ref: 'MAN' },
    { t: '« Sans objet » s’applique aux activités non pertinentes pour la situation de l’élève : D ne le remplace pas.', ref: 'MAN' },
  ];

  // Définitions données par le manuel (les autres activités n'y sont pas définies).
  const DEFINITIONS = {
    'Orientation-dans-le-temps': 'Avoir conscience du jour, de la veille, du lendemain, de la date, du mois, de l’année.',
    'Orientation-dans-l-espace': 'Savoir où l’on se trouve, de l’environnement immédiat jusqu’à la ville ou au pays.',
    'Gerer-sa-securite': 'Éviter les risques de blessure ou de nuisance, contourner les obstacles, signaler un incident et demander de l’aide.',
    'Respecter-les-regles-de-vie': 'Comprendre et suivre les consignes de fonctionnement de la vie collective.',
    'Relations-avec-autrui': 'Agir de façon autonome dans ses relations en respectant les conventions liées à son rôle et à sa position.',
    'Se-deplacer': 'Déplacer tout le corps d’un endroit à l’autre (portes, escaliers, obstacles) dans l’école, la classe, la cour, la cantine ou entre établissements.',
    'Produire-recevoir-des-messages-non-verbaux': 'Utiliser et comprendre gestes, symboles et dessins pour transmettre un message.',
    'Parler': 'Combiner des mots en phrases, au regard des attendus de l’âge.',
    'Lire': 'Au regard des attendus de fin de cycle (livret scolaire unique).',
    'Ecrire': 'Au regard des attendus de fin de cycle (livret scolaire unique).',
    'Calculer': 'Au regard des attendus de fin de cycle ; en maternelle, « découvrir les nombres ».',
    'Prendre-des-notes': 'Retranscrire sur un support les informations ou messages compris.',
    'Utiliser-du-materiel-adapte-a-son-handicap': 'Comprendre et utiliser les fonctionnalités du matériel.',
  };

  // Types d'items : multi (cases à cocher + « autre »), choice (une réponse), text (réponse courte)
  const P = 'proposition';
  const RUBRIQUES = {
    plans: {
      textes: [
        { t: 'Indiquer les plans et projets en place (PAI, mesures éducatives…) ; si une case est cochée, les commentaires sont indispensables.', ref: 'MAN' },
        { t: 'Les mesures éducatives sont celles de l’aide sociale à l’enfance ou d’une décision judiciaire. PPRE et PAP ne concernent que la première demande.', ref: 'MAN' },
      ],
      items: [
        { id: 'plans', type: 'multi', label: 'Plans ou projets formalisés en place', options: ['PAI', 'Mesures éducatives (ASE ou décision judiciaire)', 'Autre plan ou projet formalisé'] },
        { id: 'depuis', type: 'text', label: 'Depuis quand, pour quel objet (sans détail médical)', ph: 'PAI depuis 2023 (protocole d’urgence)' },
        { id: 'effets', type: 'text', label: 'Effets sur la scolarité', ph: 'Aucune absence liée ; l’équipe connaît le protocole' },
      ],
    },
    soins: {
      textes: [
        { t: 'Préciser les professionnels qui interviennent, la fréquence et le type d’accompagnement, et leurs effets sur la scolarité.', ref: 'MAN' },
      ],
      items: [
        { id: 'qui', type: 'multi', label: 'Accompagnements et soins en cours', options: ['RASED', 'SESSAD', 'CMP', 'CMPP', 'CAMSP', 'Orthophonie en libéral', 'Psychomotricité en libéral', 'Ergothérapie', 'Suivi hospitalier'] },
        { id: 'rythme', type: 'text', label: 'Fréquence et organisation (sur le temps scolaire ou non)', ph: 'SESSAD : éducatrice 1 h/sem. en classe ; orthophonie 2 × 30 min hors temps scolaire' },
        { id: 'effets', type: 'multi', src: P, label: 'Effets observés à l’école', options: ['Réinvestissement en classe des stratégies travaillées', 'Meilleure disponibilité pour apprendre', 'Fatigue liée aux séances', 'Temps de classe perdu (sorties sur le temps scolaire)', 'Bonne articulation avec l’équipe'] },
        { id: 'precis', type: 'text', label: 'Précisions', ph: '' },
      ],
    },
    materiel: {
      textes: [
        { t: 'Décrire les aménagements et le matériel effectivement en place ; si une case est cochée, les commentaires sont indispensables.', ref: 'MAN' },
      ],
      items: [
        { id: 'amenag', type: 'multi', src: P, label: 'Aménagements et adaptations pédagogiques', options: ['Consignes reformulées ou segmentées', 'Lecture des consignes par l’adulte', 'Supports aérés, agrandis ou police adaptée', 'Codage couleur / syllabes', 'Quantité de travail réduite', 'Temps supplémentaire', 'Outils de référence (sous-main, affichages)', 'Plan de travail ou emploi du temps visuel', 'Matériel de manipulation', 'Place adaptée dans la classe', 'Tutorat entre pairs'] },
        { id: 'materiel', type: 'multi', src: P, label: 'Matériel et outils', options: ['Ordinateur ou tablette', 'Logiciel (synthèse ou dictée vocale, correcteur…)', 'Outil de communication (pictogrammes, CAA)', 'Casque anti-bruit', 'Time timer', 'Mobilier adapté', 'Petit matériel adapté (ciseaux, guide-doigts…)', 'Transport adapté'] },
        { id: 'autonomie', type: 'choice', src: P, label: 'Utilisation par l’élève', options: ['Les utilise seul', 'Les utilise avec un rappel de l’adulte', 'Les utilise avec l’aide de l’adulte', 'Ne les utilise pas encore'] },
        { id: 'situations', type: 'text', label: 'Dans quelles situations, avec quels effets', ph: 'Utilise le sous-main des sons en lecture ; plus d’autonomie pour démarrer' },
      ],
    },
    niveau: {
      textes: [
        { t: 'Rubrique obligatoire dans tous les cas.', ref: 'MAN' },
        { t: 'Indiquer si le niveau d’enseignement est homogène (même niveau dans tous les apprentissages) ou non, en précisant si besoin le niveau par matière.', ref: 'MAN' },
      ],
      items: [
        { id: 'homogene', type: 'choice', label: 'Niveau d’enseignement', options: ['Homogène (même niveau dans tous les apprentissages)', 'Non homogène (niveau différent selon les domaines)'] },
        { id: 'lecture', type: 'text', label: 'Lecture, compréhension', ph: 'CP — décode les syllabes simples, lit des mots courts' },
        { id: 'ecriture', type: 'text', label: 'Écriture, production d’écrits', ph: 'CP — copie des mots, écrit une phrase dictée avec aide' },
        { id: 'nombres', type: 'text', label: 'Nombres et calcul', ph: 'CE1 — nombres jusqu’à 100, additions posées' },
        { id: 'problemes', type: 'text', label: 'Résolution de problèmes', ph: 'Problèmes additifs à une étape avec manipulation' },
        { id: 'autres', type: 'text', label: 'Autres domaines (grandeurs, espace, questionner le monde…)', ph: '' },
        { id: 'outils', type: 'text', label: 'Sur quoi s’appuie ce positionnement', ph: 'Évaluations repères, escaliers de compétences ULIS, livret scolaire' },
      ],
    },
    g1: {
      textes: [],
      items: [
        { id: 'appuis', type: 'multi', src: P, label: 'Points d’appui observés', options: ['Se repère avec l’emploi du temps visuel', 'Maintient son attention en petit groupe', 'Mémorise bien les routines', 'Respecte les règles en présence de l’adulte', 'Recherche le contact avec ses pairs', 'Accepte l’aide', 'Exprime ses besoins ou ses émotions'] },
        { id: 'obstacles', type: 'multi', src: P, label: 'Obstacles observés', options: ['Se repère difficilement dans la journée ou la semaine', 'Attention de courte durée', 'Très sensible aux distracteurs (bruit, mouvement)', 'Oublie d’une séance à l’autre', 'Se met en danger', 'Difficultés lors des transitions et des changements', 'Conflits fréquents avec les pairs', 'Difficulté à gérer la frustration', 'Fatigabilité'] },
        { id: 'aides', type: 'multi', src: P, label: 'Aides efficaces en place', options: ['Emploi du temps visuel, pictogrammes', 'Time timer', 'Rappel individualisé des règles', 'Place proche de l’adulte', 'Pauses programmées', 'Anticipation des changements', 'Renforcement positif, contrat de comportement', 'Présence de l’AESH sur les temps collectifs'] },
        { id: 'precis', type: 'text', label: 'Précisions (situations, fréquence, durée)', ph: 'Attention soutenue 10 min en collectif, 20 min en petit groupe' },
      ],
    },
    g2: {
      textes: [],
      items: [
        { id: 'appuis', type: 'multi', src: P, label: 'Points d’appui observés', options: ['Se déplace seul dans l’école', 'Motricité globale fonctionnelle', 'Manipule les outils scolaires usuels'] },
        { id: 'obstacles', type: 'multi', src: P, label: 'Obstacles observés', options: ['Lenteur ou fatigue dans les déplacements', 'Escaliers difficiles', 'Motricité fine coûteuse (tracé, découpage, manipulation)', 'Tenue de l’outil scripteur difficile', 'Accès impossible à certains locaux'] },
        { id: 'aides', type: 'multi', src: P, label: 'Aides en place', options: ['Accompagnement dans les déplacements', 'Matériel ergonomique', 'Aménagement des locaux', 'Temps supplémentaire'] },
        { id: 'bati', type: 'text', label: 'Accessibilité du bâti : nature des difficultés', ph: '' },
      ],
    },
    g3: {
      textes: [],
      items: [
        { id: 'appuis', type: 'multi', src: P, label: 'Points d’appui observés', options: ['Autonome aux toilettes', 'S’habille seul', 'Mange seul à la cantine', 'Signale une douleur ou un malaise'] },
        { id: 'obstacles', type: 'multi', src: P, label: 'Obstacles observés', options: ['A besoin d’aide aux toilettes', 'A besoin d’aide pour s’habiller (manteau, chaussures)', 'A besoin d’aide au repas (couper, ouvrir)', 'Signale difficilement une douleur ou un malaise'] },
        { id: 'aides', type: 'multi', src: P, label: 'Aides en place', options: ['Aide ponctuelle de l’adulte', 'Repères visuels', 'Protocole du PAI'] },
        { id: 'precis', type: 'text', label: 'Précisions', ph: '' },
      ],
    },
    g4: {
      textes: [],
      items: [
        { id: 'appuis', type: 'multi', src: P, label: 'Points d’appui observés', options: ['S’exprime par phrases simples', 'Comprend les consignes courtes', 'Utilise gestes ou pictogrammes', 'Prend la parole en petit groupe'] },
        { id: 'obstacles', type: 'multi', src: P, label: 'Obstacles observés', options: ['Parole peu intelligible', 'Phrases courtes ou incomplètes', 'Comprend difficilement les consignes longues ou complexes', 'Prend difficilement la parole en grand groupe', 'Comprend difficilement l’implicite'] },
        { id: 'aides', type: 'multi', src: P, label: 'Aides efficaces en place', options: ['Consignes reformulées ou segmentées', 'Supports visuels', 'Communication alternative (pictogrammes, classeur)', 'Temps de réponse allongé', 'Vérification de la compréhension'] },
        { id: 'precis', type: 'text', label: 'Précisions', ph: '' },
      ],
    },
    g5: {
      textes: [],
      items: [
        { id: 'appuis', type: 'multi', src: P, label: 'Points d’appui observés', options: ['Décode des mots simples', 'Écrit des mots ou des phrases simples', 'Apprend en manipulant', 'S’installe seul', 'Suit une consigne simple', 'Participe aux sorties scolaires'] },
        { id: 'obstacles', type: 'multi', src: P, label: 'Obstacles observés', options: ['Lecture lente ou peu fluide', 'Compréhension de l’écrit fragile', 'Copie coûteuse', 'Graphie difficile', 'Calcul mental fragile', 'Organise difficilement son matériel et son travail', 'Contrôle difficilement son travail', 'Refuse ou évite certaines tâches', 'A besoin de l’adulte pour démarrer', 'Lenteur'] },
        { id: 'aides', type: 'multi', src: P, label: 'Aides efficaces en place', options: ['Textes adaptés ou lus par l’adulte', 'Copie réduite', 'Outils de référence', 'Matériel de manipulation', 'Plan de travail, liste de vérification', 'Ordinateur ou dictée vocale', 'AESH pour démarrer la tâche', 'Fiche d’autocorrection'] },
        { id: 'precis', type: 'text', label: 'Précisions', ph: '' },
      ],
    },
    evolutions: {
      textes: [],
      items: [
        { id: 'domaines', type: 'multi', label: 'Progrès constatés depuis le dernier examen', options: ['Lecture', 'Écriture', 'Nombres et calcul', 'Autonomie dans le travail', 'Comportement, relations', 'Communication', 'Participation en classe de référence'] },
        { id: 'exemples', type: 'text', label: 'Exemples précis de progrès', ph: 'Lit désormais des textes courts de 5 lignes' },
        { id: 'persistent', type: 'text', label: 'Difficultés qui persistent', ph: '' },
        { id: 'projet', type: 'text', label: 'Perspectives évoquées (projet de l’élève et de la famille)', ph: '' },
      ],
    },
    b_amen: {
      textes: [
        { t: 'Faire le bilan au regard du PPS précédent, en mettant en avant les éléments facilitateurs.', ref: 'MAN' },
        { t: 'Indiquer les aménagements et adaptations pédagogiques mis en œuvre récemment et leurs résultats.', ref: 'MAN' },
      ],
      items: [
        { id: 'mis', type: 'text', label: 'Aménagements mis en place depuis le dernier PPS', ph: 'Textes lus par l’adulte, plan de travail visuel, réduction de la copie' },
        { id: 'resultats', type: 'multi', label: 'Résultats', options: ['Ont facilité l’accès aux apprentissages', 'Ont permis de nouvelles acquisitions', 'Ont permis d’augmenter le temps de scolarisation ou d’inclusion', 'Effet limité', 'À poursuivre', 'À faire évoluer'] },
        { id: 'preuves', type: 'text', label: 'Sur quoi s’appuie ce bilan (évaluations, productions)', ph: '' },
      ],
    },
    b_dispo: {
      textes: [
        { t: 'Indiquer le dispositif de scolarisation et ses effets.', ref: 'MAN' },
      ],
      items: [
        { id: 'orga', type: 'text', label: 'Organisation : regroupements ULIS et temps d’inclusion', ph: '6 h/sem. en regroupement ULIS (lecture, maths), inclusion en CE1 le reste du temps' },
        { id: 'objectifs', type: 'multi', label: 'Objectifs travaillés en ULIS', options: ['Code, décodage', 'Compréhension', 'Production d’écrits', 'Numération', 'Calcul', 'Résolution de problèmes', 'Autonomie, méthodologie', 'Habiletés sociales'] },
        { id: 'effets', type: 'multi', label: 'Effets observés', options: ['Progrès dans les domaines travaillés', 'Réinvestissement en classe de référence', 'Confiance en soi renforcée', 'Participation accrue en classe de référence', 'Temps d’inclusion augmenté', 'Réinvestissement encore difficile'] },
        { id: 'precis', type: 'text', label: 'Précisions', ph: '' },
      ],
    },
    b_aesh: {
      textes: [
        { t: 'Indiquer, le cas échéant, l’impact de l’aide humaine.', ref: 'MAN' },
      ],
      items: [
        { id: 'type', type: 'choice', label: 'Aide humaine', options: ['AESH individuelle', 'AESH mutualisée', 'Pas d’aide humaine'] },
        { id: 'temps', type: 'text', label: 'Temps de présence auprès de l’élève', ph: '12 h par semaine' },
        { id: 'missions', type: 'multi', src: P, label: 'Missions réalisées', options: ['Accès aux activités d’apprentissage (reformulation, lecture des consignes)', 'Aide à l’organisation et au démarrage', 'Aide à la communication et aux relations', 'Sécurité et confort', 'Actes de la vie quotidienne', 'Vie sociale (récréation, cantine, sorties)', 'Aide à l’écriture ou à la manipulation'] },
        { id: 'impact', type: 'multi', src: P, label: 'Impact', options: ['Permet l’accès aux apprentissages', 'Favorise la participation en classe', 'Autonomie en progrès (désétayage engagé)', 'Dépendance à l’adulte à travailler'] },
        { id: 'precis', type: 'text', label: 'Précisions (situations, désétayage)', ph: '' },
      ],
    },
    b_soins: {
      textes: [
        { t: 'Indiquer les accompagnements et soins : professionnels, fréquence, organisation et impact sur la scolarité.', ref: 'MAN' },
      ],
      items: [
        { id: 'qui', type: 'text', label: 'Accompagnements et soins sur la période (qui, fréquence, organisation)', ph: '' },
        { id: 'impact', type: 'text', label: 'Impact sur la scolarité', ph: '' },
      ],
    },
    persp: {
      textes: [
        { t: 'Indiquer les objectifs pédagogiques et les axes essentiels à travailler, au regard du bilan.', ref: 'MAN' },
        { t: 'Ce n’est ni une conclusion ni une proposition de nouveau PPS.', ref: 'MAN' },
      ],
      items: [
        { id: 'axes', type: 'multi', label: 'Axes prioritaires', options: ['Lecture', 'Écriture', 'Nombres et calcul', 'Résolution de problèmes', 'Autonomie, organisation', 'Attention, mémorisation', 'Communication', 'Comportement, relations', 'Participation en classe de référence'] },
        { id: 'objectifs', type: 'text', label: 'Objectifs pédagogiques prioritaires', ph: 'Lire un texte court avec fluidité ; résoudre des problèmes additifs à une étape' },
        { id: 'conditions', type: 'text', label: 'Conditions qui les rendent atteignables', ph: 'Poursuite des textes adaptés, manipulation' },
      ],
    },
    r_famille: {
      textes: [
        { t: 'Reporter les remarques et observations de l’élève et de ses parents, y compris les divergences, ainsi que leurs attentes vis-à-vis de la scolarisation.', ref: 'MAN' },
      ],
      items: [
        { id: 'propos', type: 'text', label: 'Ce que disent l’élève et sa famille (leurs mots)', ph: '' },
        { id: 'attentes', type: 'text', label: 'Attentes vis-à-vis de la scolarisation', ph: '' },
        { id: 'divergences', type: 'text', label: 'Points de désaccord éventuels', ph: '' },
      ],
    },
    r_pro: {
      textes: [
        { t: 'Reporter les remarques des professionnels, y compris leurs divergences, et leurs attentes vis-à-vis de la scolarisation.', ref: 'MAN' },
      ],
      items: [
        { id: 'remarques', type: 'text', label: 'Remarques et attentes des professionnels', ph: '' },
        { id: 'divergences', type: 'text', label: 'Points de désaccord éventuels', ph: '' },
      ],
    },
  };

  // Les cadres 1 et 2 de la grille partagent les mêmes repères officiels.
  for (const g of ['g1', 'g2', 'g3', 'g4', 'g5']) {
    RUBRIQUES[g].textes = [
      { t: 'Cadre 1 : obstacles à la réalisation de l’activité. Cadre 2 : points d’appui et commentaires, dont les aides en place.', ref: 'MAN' },
      { t: 'Les commentaires ne renvoient pas aux comptes rendus des professionnels.', ref: 'MAN' },
    ];
  }

  root.GUIDE = { REFS, PRINCIPES, COTATION, DEFINITIONS, RUBRIQUES };
})(typeof self !== 'undefined' ? self : this);
