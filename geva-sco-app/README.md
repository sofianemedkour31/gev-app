# GEVA-Sco · Réexamen — application ULIS

Saisie du GEVA-Sco « réexamen » élève par élève, analyse et rédaction assistées par **Gemma 4** (API Albert), export du **formulaire officiel** (GEVA-Sco v2, décembre 2014) rempli et **modifiable** par l'enseignant référent, puis réimport du PDF retouché.

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Application (interface, saisie, export) |
| `analyse.js` | Analyse assistée : sources, constats, chaîne en 4 étapes, réimport, historique |
| `guide-redaction.js` | **Guide de rédaction** : textes officiels et observables par partie — à enrichir librement |
| `geva-export.js` | Remplissage et relecture des 187 champs du PDF officiel |
| `geva-sco-reexamen.pdf` | Formulaire officiel servant de gabarit |
| `vendor/` | pdf-lib, JSZip (Word), pdf.js (PDF) — embarqués, sans CDN |
| `api/albert.js` | Relais Vercel vers Albert (la clé ne quitte pas le serveur) |
| `vercel.json` | Durée maximale du relais (300 s) pour les analyses longues |
| `test/` | Tests Node de l'export et de l'aller-retour PDF |

## Méthode d'analyse (fiche « Faire produire de la qualité à une IA »)

1. **Ce qui entre** : guide de rédaction coché par l'enseignant + sources (GEVA-Sco précédent, bilans, retours AESH et enseignant, observations, comptes rendus) importées en .docx, .pdf, .txt ou collées, conservées telles quelles. Contexte, lexique ULIS/MDPH et principes officiels transmis au modèle.
2. **Découpage** : ① constats, par tranches de ~1 600 mots avec continuité ; ② cotations A/B/C/D par groupe ; ③ rédaction, une partie par consigne, longueur visée calculée sur le cadre ; ④ relecture de cohérence sans réécriture.
3. **Consignes** : partie décrite d'après les textes officiels, aucun apport extérieur, « (à vérifier) », « [déduit] », « Non abordé », citations exactes **vérifiées par l'application** dans la source, chaque phrase renvoie à ses constats.
4. **Garder la main** : constats à valider ou écarter, propositions jamais insérées sans accord, arrêt de l'enchaînement au premier problème, historique des 12 dernières versions, mesures de couverture.

Pseudonymisation avant chaque envoi : élève, responsables légaux et personnes déclarées dans « Sources et contexte » remplacés par des repères, téléphones et courriels masqués.

## Références du guide de rédaction

- Arrêté du 6 février 2015 relatif au document de recueil d'informations (GEVA-Sco), BO n° 8 du 19 février 2015.
- Manuel d'utilisation du GEVA-Sco, DGESCO / CNSA, septembre 2016 (éduscol).
- Fiche « Création d'un GEVA-Sco réexamen », Livret de parcours inclusif, DGESCO, avril 2025.
- Document d'aide à l'utilisation du GEVA-Sco, DSDEN du Nord, octobre 2018.

Les listes d'observables marquées « repères de terrain » ne viennent pas des textes : ce sont des propositions à compléter.

## Déploiement Vercel

Le dépôt `sofianemedkour31/gev-app` est relié au projet Vercel **gev-app**. Les envois sur `main` publient sur [gev-app.vercel.app](https://gev-app.vercel.app), avec `geva-sco-app` comme dossier racine.

1. Projet **sans framework** (« Other »), aucune commande de build.
2. Variables d'environnement :
   - `ALBERT_API_KEY` — obligatoire ;
   - `ALBERT_MODEL` — facultatif, `gemma-4-31b-it` par défaut (repli automatique sur un modèle Gemma disponible si l'identifiant change) ;
   - `APP_TOKEN` — facultatif : si défini, saisir le même jeton dans Paramètres.
3. `vercel.json` fixe la durée maximale du relais à 300 s (valeur maximale du plan Hobby avec Fluid compute, activé par défaut sur les nouveaux projets). Si Vercel refuse le déploiement, ramener la valeur à 60.
4. Ouvrir l'URL, puis Paramètres › Tester la connexion. Option « raisonnement approfondi » : plus lent, plus rigoureux.

## Export et enseignant référent

- **Exporter le PDF** : formulaire officiel rempli, champs **modifiables** (Acrobat Reader, Edge, Chrome, Firefox) ; la police s'ajuste au cadre quand un champ est retouché. L'identifiant de l'élève est inscrit dans les propriétés du PDF.
- **Réimporter un PDF modifié (ESS)** (menu ⋯) : l'application compare le PDF à ses données, liste chaque différence (avant / après) et ne reprend que ce qui est coché ; la version précédente reste dans l'historique.
- **PDF figé** (menu ⋯) : pour l'archivage ; il ne peut pas être réimporté.
- Si le GEVA-Sco est finalisé dans le **LPI**, la section Vérification propose de copier chaque rubrique en un clic.

## Données

Stockage dans le navigateur (localStorage, ~5 Mo, usage affiché dans Paramètres). Sauvegarde/restauration en `.json` via le menu ⋯. Les notes rapides et les sources ne sont jamais exportées dans le PDF.

La mise à jour conserve les clés `gevasco-ulis-v1` et `gevasco-ulis-settings`, les identifiants, les champs du formulaire, les notes et les anciennes références. Au démarrage, seuls les attributs manquants de l’analyse sont ajoutés en mémoire ; aucun enregistrement n’est supprimé ni réécrit. Retrouver ses dossiers nécessite la même adresse et le même navigateur/profil qu’avant.

Vérifications : `node --test test/albert-test.js test/guidance-import-test.js test/update-compatibility-test.js`, `node test/build-test.js` et `node test/roundtrip-test.js`. Les tests de compatibilité utilisent des dossiers fictifs de l’ancienne version : ouverture, enregistrement, affichage de toutes les sections, sauvegarde JSON et export PDF.
