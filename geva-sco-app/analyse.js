/*
 * analyse.js — Analyse et rédaction assistées du GEVA-Sco (Gemma 4 via Albert)
 *
 * Méthode (fiche « Faire produire de la qualité à une IA ») :
 *  1. Soigner ce qui entre : guide de rédaction rempli par l'enseignant + sources importées,
 *     conservées brutes ; contexte et lexique transmis au modèle.
 *  2. Découper : une étape = un objectif (constats → cotations → rédaction → cohérence) ;
 *     sources traitées par tranches avec continuité ; une rubrique par appel.
 *  3. Consignes précises : rubriques décrites (textes officiels), longueur visée, conduite
 *     en cas de doute, dit / déduit séparés, citations exactes vérifiées par l'application.
 *  4. Garder la main : constats à valider, propositions jamais insérées sans accord,
 *     renvois aux constats, historique des versions, mesures de couverture.
 *
 * Ce fichier s'appuie sur les fonctions et l'état définis dans index.html.
 */
'use strict';

/* =====================================================================
   A. Référentiels
   ===================================================================== */
const CHECKS = {
  plans: [['PAI','PAI'],['Mesures-educatives','Mesures éducatives'],['Autres-plan-ou-projet-formalises','Autres']],
  soins: [['RASED','RASED'],['SAPAD','SAPAD'],['CNED','CNED'],['Soins-hospitaliers','Soins hospitaliers'],['CAMPS','CAMSP'],['CMP','CMP'],['CMPP','CMPP'],['EMS','EMS'],['SESSAD','SESSAD'],['Soins-en-liberal','Soins en libéral'],['Autres-accompagnements-et-soins','Autres']],
  materiel: [['Amenagements-adaptations-pedagogiques','Aménagements et adaptations pédagogiques'],['Outils-communication','Outils de communication'],['Materiel-informatique-audiovisuel','Matériel informatique et audiovisuel'],['Materiel-deficience-auditive','Matériel déficience auditive'],['Materiel-deficience-visuelle','Matériel déficience visuelle'],['Mobilier-et-petits-materiels','Mobilier et petits matériels'],['Transport','Transport'],['Autres-coditions-materielles','Autres']],
};

/* Rubriques rédigées par l'IA : code → champs du formulaire, section, contenu attendu. */
const RUBS = {
  plans:      {label:'Plan ou projets formalisés', sec:'cond', fields:['Plan-projets-formalises_Commentaires'], page:2,
               desc:'Plans et projets formalisés en place (PAI, mesures éducatives, autre) : lesquels, depuis quand, effets sur la scolarité.'},
  soins:      {label:'Accompagnement et soins en cours', sec:'cond', fields:['Accompagnement-soins_Commentaires'], page:2,
               desc:'Accompagnements et soins actuels : professionnels, fréquence, sur le temps scolaire ou non, effets sur la scolarité.'},
  materiel:   {label:'Conditions matérielles', sec:'cond', fields:['Conditions-materielles_Commentaires'], page:2,
               desc:'Aménagements pédagogiques, outils et matériel effectivement en place : situations d’usage, autonomie de l’élève, effets.'},
  niveau:     {label:'Niveau d’enseignement dans les apprentissages', sec:'eval', fields:['Niveau-d-enseignement-dans-les-apprentissages'], page:2,
               desc:'Niveau homogène ou non ; niveau de classe par domaine (lecture, écriture, nombres et calcul, problèmes…) avec les compétences maîtrisées ou en cours.'},
  g1: {group:'g1', sec:'obs1', page:4}, g2: {group:'g2', sec:'obs1', page:4}, g3: {group:'g3', sec:'obs1', page:4}, g4: {group:'g4', sec:'obs1', page:4},
  g5: {group:'g5', sec:'obs2', page:5},
  evolutions: {label:'Évolutions observées et perspectives', sec:'obs2', fields:['Evolutions-observées-et-persepectives-projet-professionnel'], page:5,
               desc:'Progrès constatés depuis le dernier examen, difficultés persistantes, perspectives évoquées.'},
  b_amen:     {label:'Bilan — aménagements et adaptations pédagogiques', sec:'bilan', fields:['Amenagements-et-adaptations-pedagogiques'], page:6,
               desc:'Aménagements et adaptations mis en œuvre depuis le PPS précédent et leurs résultats (accès aux apprentissages, acquisitions, temps de scolarisation).'},
  b_dispo:    {label:'Bilan — dispositif collectif de scolarisation (ULIS)', sec:'bilan', fields:['Dispositifs-collectifs-de-scolarisation'], page:6,
               desc:'Organisation entre regroupements ULIS et inclusion, objectifs travaillés, effets du dispositif.'},
  b_aesh:     {label:'Bilan — missions de l’aide humaine', sec:'bilan', fields:['Missions-realisees-par-la-personne-chargee-de-l-aide-humaine'], page:6,
               desc:'Type d’aide humaine, missions effectivement réalisées, impact sur la scolarité et part d’autonomie gagnée.'},
  b_soins:    {label:'Bilan — accompagnements et soins', sec:'bilan', fields:['Accompagnement-et-soins'], page:7,
               desc:'Accompagnements et soins sur la période : professionnels, fréquence, organisation, impact sur la scolarité.'},
  persp:      {label:'Perspectives — objectifs et axes à travailler', sec:'persp', fields:['Objectifs-pedagogiques-et-axes-a-travailler-pour-suite-parcours'], page:7,
               desc:'Objectifs pédagogiques et axes essentiels à travailler au regard du bilan ; ni conclusion, ni proposition de nouveau PPS.'},
  r_famille:  {label:'Remarques de l’élève et de ses parents', sec:'rem', fields:['Remarques-de-l-eleve-et-des-parents'], page:8,
               desc:'Propos de l’élève et de sa famille, attribués et rapportés fidèlement, attentes vis-à-vis de la scolarisation, désaccords éventuels.'},
  r_pro:      {label:'Remarques des professionnels', sec:'rem', fields:['Remarques-des-professionnels'], page:8,
               desc:'Remarques et attentes des professionnels, désaccords éventuels.'},
};
for (const id of ['g1','g2','g3','g4','g5']) {
  const g = GROUPS[id];
  Object.assign(RUBS[id], {label:g.title, fields:[g.c1, g.c2],
    desc:'Cadre 1 : obstacles à la réalisation des activités, surtout celles cotées C ou D. Cadre 2 : points d’appui, aides en place et efficaces, domaines où l’élève se réalise.'});
}
const RUB_ORDER = ['plans','soins','materiel','niveau','g1','g2','g3','g4','g5','evolutions','b_amen','b_dispo','b_aesh','b_soins','persp','r_famille','r_pro'];
const FIELD_RUB = {}; for (const [k,r] of Object.entries(RUBS)) r.fields.forEach(f=>FIELD_RUB[f]=k);

const SOURCE_TYPES = ['GEVA-Sco précédent','Bilan de période / PPI','Observation en ULIS','Observation en classe de référence','Retour de l’enseignant de la classe de référence','Retour de l’AESH','Échange avec la famille','Compte rendu de partenaire (SESSAD, orthophonie…)','Évaluations, productions de l’élève','Compte rendu d’ESS ou d’équipe éducative','Autre'];

const LEXIQUE = `ULIS : unité localisée pour l’inclusion scolaire (dispositif, l’élève est inscrit dans une classe de référence) ; regroupement ULIS / inclusion en classe de référence ; co-intervention.
AESH : accompagnant(e) d’élève en situation de handicap (aide individuelle ou mutualisée). PPS : projet personnalisé de scolarisation. PPI : projet pédagogique individualisé (outil interne au dispositif).
ESS : équipe de suivi de la scolarisation ; enseignant référent (ERSEH). MDPH, CDAPH. GEVA-Sco. PAI, PAP, PPRE. LPI : livret de parcours inclusif. PAS : pôle d’appui à la scolarité.
SESSAD, CMP, CMPP, CAMSP, IME, ITEP/DITEP, RASED, SAPAD, CNED, ESMS, EMS. Orthophonie, psychomotricité, ergothérapie. CAA : communication alternative et améliorée.
CUA : conception universelle des apprentissages. Désétayage : retrait progressif de l’aide. Escaliers de compétences, ceintures : outils de positionnement du dispositif.
Niveaux de classe : PS, MS, GS, CP, CE1, CE2, CM1, CM2.`;

/* =====================================================================
   B. Données et utilitaires
   ===================================================================== */
function ensureShape(e){
  e.notes = e.notes || {};
  e.ctx = e.ctx || {contexte:'', noms:''};
  e.guide = e.guide || {};
  e.sources = e.sources || [];
  e.constats = e.constats || [];
  e.drafts = e.drafts || {};
  e.cotProps = e.cotProps || {};
  e.alerts = e.alerts || [];
  e.history = e.history || [];
  e.pipe = Object.assign({srcDone:{}, cotDone:{}, redDone:{}, log:[], metrics:{}, paused:null}, e.pipe || {});
  e.nextS = e.nextS || (e.sources.length + 1);
  e.nextC = e.nextC || (e.constats.length + 1);
  return e;
}
function hash(s){ s=String(s); let h=5381; for (let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36); }
function wc(s){ return (String(s||'').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length; }
const normMatch = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’'`´]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();

function verifyCitation(cit, srcText){
  const n = normMatch(cit); if (n.length < 6) return 'absent';
  const src = normMatch(srcText);
  if (src.includes(n)) return 'ok';
  const words = n.split(' ').filter(w=>w.length>2); if (!words.length) return 'absent';
  const set = new Set(src.split(' '));
  const ratio = words.filter(w=>set.has(w)).length / words.length;
  return ratio >= 0.85 ? 'approx' : 'absent';
}
function chunkText(text, maxWords=1600){
  const paras = String(text).replace(/\r\n?/g,'\n').split(/\n+/).map(p=>p.trim()).filter(Boolean);
  const chunks=[]; let cur=[], n=0;
  const push=()=>{ if (cur.length){ chunks.push(cur.join('\n')); cur=[]; n=0; } };
  for (const p of paras){
    const w = wc(p);
    if (w > maxWords){ // paragraphe très long : découpe par phrases
      push();
      let buf=[], bn=0;
      for (const s of p.split(/(?<=[.!?…])\s+/)){ const sw=wc(s); if (bn+sw>maxWords && buf.length){ chunks.push(buf.join(' ')); buf=[]; bn=0; } buf.push(s); bn+=sw; }
      if (buf.length) chunks.push(buf.join(' '));
      continue;
    }
    if (n + w > maxWords) push();
    cur.push(p); n += w;
  }
  push();
  return chunks;
}
function parseJsonLoose(text, kind){
  let t = String(text||'').replace(/```(?:json)?/gi,'').trim();
  const open = kind==='array' ? '[' : '{', close = kind==='array' ? ']' : '}';
  const i = t.indexOf(open), j = t.lastIndexOf(close);
  if (i<0 || j<i) throw new Error('pas de JSON');
  t = t.slice(i, j+1);
  try { return JSON.parse(t); } catch(e){ return JSON.parse(t.replace(/,\s*([\]}])/g,'$1')); }
}
const REF_RE = /\[\s*([CG]\d+(?:\s*[,;]\s*[CG]\d+)*)\s*\]/g;
function refsIn(text){ const out=new Set(); String(text||'').replace(REF_RE,(m,g)=>{ g.split(/[,;]/).forEach(x=>out.add(x.trim())); return m; }); return [...out]; }
function stripRefs(text){ return String(text||'').replace(REF_RE,'').replace(/[ \t]+([.,;:!?)])/g,'$1').replace(/[ \t]{2,}/g,' ').replace(/[ \t]+\n/g,'\n').trim(); }
function highlightDraft(text, map){
  return esc(text)
    .replace(/\[\s*([CG]\d+(?:\s*[,;]\s*[CG]\d+)*)\s*\]/g, (m,g)=>`<span class="ref" title="${esc(g.split(/[,;]/).map(x=>x.trim()+' : '+(map?.[x.trim()]||'constat inconnu')).join('\n'))}">${esc(m)}</span>`)
    .replace(/\(à vérifier\)/g,'<mark class="doubt">(à vérifier)</mark>')
    .replace(/\[déduit\]/g,'<mark class="ded">[déduit]</mark>')
    .replace(/\(orthographe à vérifier\)/g,'<mark class="doubt">(orthographe à vérifier)</mark>');
}
function targetWords(f){ const c = capacity(f); return c ? Math.max(12, Math.round(c/7.2)) : 80; }
function rubOfSection(sec){ return RUB_ORDER.filter(r=>RUBS[r].sec===sec); }

/* Historique des versions : copie des données du formulaire avant chaque changement important. */
function snapshot(e, label){
  e.history = e.history || [];
  const last = e.history[0];
  if (last && last.label===label && Date.now()-new Date(last.at).getTime() < 90000) return;
  e.history.unshift({at:new Date().toISOString(), label, v:JSON.parse(JSON.stringify(e.v))});
  e.history = e.history.slice(0, 12);
}

/* Constats issus du guide de rédaction : chaque réponse = un constat « dit » de l'enseignant. */
function guideConstats(e, rub){
  const g = GUIDE.RUBRIQUES[rub]; if (!g) return [];
  const ans = e.guide?.[rub] || {};
  const out = [];
  for (const it of g.items){
    let v = ans[it.id];
    if (Array.isArray(v)) v = v.filter(Boolean);
    const other = ans[it.id+'__autre'];
    const parts = [].concat(Array.isArray(v)?v:(v?[v]:[]), other?[other]:[]).map(s=>String(s).trim()).filter(Boolean);
    if (!parts.length) continue;
    out.push({src:'guide', rub, texte:`${it.label} : ${parts.join(' ; ')}`, statut:'dit', verif:'ok', guide:true});
  }
  return out;
}
function usable(c){ return c.etat!=='ecarte' && (c.etat==='valide' || (c.statut==='dit' && c.verif!=='absent')); }
/* Constats disponibles pour une rubrique, numérotés : G1… (guide) puis C… (sources). */
function constatsFor(e, rub){
  const g = guideConstats(e, rub).map((c,i)=>Object.assign({}, c, {id:'G'+(i+1)}));
  const s = e.constats.filter(c=>c.rub===rub && usable(c));
  return g.concat(s);
}
function srcLabel(e, id){ if (id==='guide') return 'Guide de rédaction'; if (id==='manuel') return 'Ajout manuel'; const s=e.sources.find(x=>x.id===id); return s ? `${s.id} · ${s.type}${s.date?' · '+s.date:''}` : id; }

/* =====================================================================
   C. Appels au modèle
   ===================================================================== */
class Halt extends Error {}
const RUN = {busy:false, stop:false, eleveId:null, label:'', done:0, total:0};

async function askModel(messages, {maxTokens=2000}={}){
  const headers={'Content-Type':'application/json'}; if (settings.token) headers['X-App-Token']=settings.token;
  const ctrl = new AbortController(); const timer=setTimeout(()=>ctrl.abort(), 290000);
  let res;
  try {
    res = await fetch(settings.relay||'/api/albert', {method:'POST', headers, signal:ctrl.signal,
      body:JSON.stringify({messages, temperature:0.2, max_tokens:maxTokens, model:settings.model||'gemma-4-31b-it', thinking:!!settings.thinking})});
  } catch(err){ throw new Error(err.name==='AbortError' ? 'délai dépassé (5 min)' : 'relais injoignable (application ouverte hors Vercel ?)'); }
  finally { clearTimeout(timer); }
  let data={}; try { data = await res.json(); } catch(e){}
  if (!res.ok) throw new Error(data.error || `erreur ${res.status}`);
  if (!data.text) throw new Error('réponse vide');
  return data;
}
async function askJSON(messages, kind, maxTokens){
  const r = await askModel(messages, {maxTokens});
  if (r.truncated) throw new Halt('Réponse du modèle tronquée (trop longue). Réduisez la source ou relancez.');
  try { return parseJsonLoose(r.text, kind); }
  catch(e){
    const r2 = await askModel([...messages, {role:'assistant', content:r.text.slice(0,6000)},
      {role:'user', content:'Ta réponse n’est pas un JSON valide. Renvoie uniquement le JSON demandé, sans aucun texte autour.'}], {maxTokens});
    try { return parseJsonLoose(r2.text, kind); } catch(e2){ throw new Halt('Le modèle n’a pas renvoyé de réponse structurée (JSON) après deux essais.'); }
  }
}

const SYS_ANALYSE = `Tu es l’assistant d’un enseignant coordonnateur d’ULIS-école (premier degré) qui prépare le GEVA-Sco réexamen d’un élève : document de recueil d’informations, compte rendu de l’équipe de suivi de la scolarisation (ESS), transmis à la MDPH.
Tu travailles uniquement à partir du contenu fourni : aucun nom, chiffre, diagnostic ni référence qui n’y figure pas.
Principes du GEVA-Sco (textes officiels) :
${GUIDE.PRINCIPES.map(p=>'- '+p.t).join('\n')}
Lexique et sigles attendus :
${LEXIQUE}
L’élève est désigné par [ÉLÈVE] ; les personnes par des repères entre crochets ([PARENT1], [P1]…) : conserve-les tels quels.`;

function contextBlock(e){
  const lines = [];
  if (e.v['Classe-frequentee']) lines.push(`Classe fréquentée : ${e.v['Classe-frequentee']}.`);
  if (e.v._annee) lines.push(`Année scolaire : ${e.v._annee}.`);
  lines.push('Scolarisation en école élémentaire avec dispositif ULIS-école (regroupements ULIS et inclusion en classe de référence).');
  if (e.ctx.contexte) lines.push(pseudo(e.ctx.contexte, e));
  const people = parseNames(e.ctx.noms);
  if (people.length) lines.push('Personnes citées : ' + people.map((p,i)=>`[P${i+1}] = ${p[1]||'personne'}`).join(' ; ') + '.');
  return lines.join('\n');
}
function parseNames(txt){ return String(txt||'').split('\n').map(l=>l.split(';').map(s=>s.trim())).filter(p=>p[0]); }

function rubTextes(rub){
  const g = GUIDE.RUBRIQUES[rub]; const t = (g?.textes||[]).map(x=>`- ${x.t} (${GUIDE.REFS[x.ref]})`);
  return t.length ? t.join('\n') : '- (pas de précision spécifique dans les textes)';
}
function constatLine(e, c){
  const meta = c.guide ? 'Guide de rédaction rempli par l’enseignant, dit' : `${srcLabel(e,c.src)}, ${c.statut==='deduit'?'déduit':'dit'}`;
  return `[${c.id}] (${meta}) ${pseudo(c.texte,e)}${c.citation?` — citation : « ${pseudo(c.citation,e)} »`:''}${c.doute?` — doute : ${pseudo(c.doute,e)}`:''}`;
}

/* =====================================================================
   D. Étapes de la chaîne
   ===================================================================== */
function plog(e, msg, level='info'){ e.pipe.log.unshift({at:new Date().toISOString(), msg, level}); e.pipe.log = e.pipe.log.slice(0,80); save(); updateRunBox(); }
function checkStop(){ if (RUN.stop) throw new Halt('Arrêt demandé.'); }
function progress(label, done, total){ RUN.label=label; RUN.done=done; RUN.total=total; updateRunBox(); }

/* Étape 1 — constats, source par source, par tranches. */
async function stepExtract(e){
  const todo = e.sources.filter(s => e.pipe.srcDone[s.id] !== hash(s.texte));
  if (!todo.length){ plog(e, 'Étape 1 : toutes les sources sont déjà analysées.'); return; }
  const rubList = RUB_ORDER.map(r=>`- ${r} : ${RUBS[r].label} — ${RUBS[r].desc}`).join('\n');
  const actList = Object.entries(GROUPS).map(([g,G])=>`${g} : ${G.rows.map(r=>r[0]).join(', ')}`).join('\n');
  let k=0; const total = todo.reduce((n,s)=>n+chunkText(pseudo(s.texte,e)).length,0);
  for (const s of todo){
    const chunks = chunkText(pseudo(s.texte, e));
    const removed = e.constats.filter(c=>c.src===s.id);
    if (removed.some(c=>c.etat==='valide')) plog(e, `${s.id} a changé : ses anciens constats (dont des constats validés) sont remplacés.`, 'warn');
    e.constats = e.constats.filter(c=>c.src!==s.id);
    const m = {words:wc(s.texte), chunks:chunks.length, constats:0, ok:0, approx:0, absent:0};
    let prev = [];
    for (let i=0;i<chunks.length;i++){
      checkStop(); progress(`Étape 1 — ${s.id} (${s.type}), tranche ${i+1}/${chunks.length}`, k++, total);
      const words = wc(chunks[i]);
      const prompt = `Contexte :\n${contextBlock(e)}
Source ${s.id} — type : ${s.type}${s.auteur?` ; auteur : ${pseudo(s.auteur,e)}`:''}${s.date?` ; date : ${s.date}`:''}. Tranche ${i+1} sur ${chunks.length} (${words} mots).
Tâche : relever, dans CETTE tranche seulement, tous les constats utiles au GEVA-Sco. Un constat = une observation précise sur l’élève (ce qu’il fait, dans quelle situation, avec quelle aide, avec quel effet) ou une information factuelle sur sa scolarité (aménagement, accompagnement, organisation, niveau, propos rapportés).
Exhaustivité : ne résume pas, ne fusionne pas des observations différentes ; pour ${words} mots, on attend en général entre ${Math.max(2,Math.round(words/90))} et ${Math.max(4,Math.round(words/40))} constats si le texte parle de l’élève.
Rubriques (code : contenu) :\n${rubList}\n- autre : utile mais hors de ces rubriques
Pour les rubriques g1 à g5, indique l’activité concernée (code exact) :\n${actList}
En cas de doute :
- nom ou terme inconnu → garde-le tel quel et ajoute « (orthographe à vérifier) » dans le constat ;
- information ambiguë ou incertaine → décris l’incertitude dans "doute" ;
- ce que tu déduis toi-même, non écrit explicitement → "statut":"deduit".
Pièges connus : ne pas attribuer à l’élève ce qui concerne un autre élève ou le groupe ; garder l’auteur des propos rapportés (« selon la famille… », « l’AESH indique… ») ; ne pas transformer une hypothèse en fait ; ignorer les formules de politesse et l’en-tête des documents.
Citation : recopie mot pour mot un passage de la tranche (8 à 30 mots) qui fonde le constat.
${prev.length?`Continuité — constats déjà relevés dans la tranche précédente (ne pas les répéter) :\n${prev.map(x=>'- '+x).join('\n')}\n`:''}Format : réponds uniquement par un tableau JSON dont chaque élément est :
{"rubrique":"code","activite":"code ou null","constat":"phrase courte au présent, fidèle à la source","citation":"passage exact","statut":"dit" ou "deduit","doute":""}
Tranche :\n<<<\n${chunks[i]}\n>>>`;
      const arr = await askJSON([{role:'system',content:SYS_ANALYSE},{role:'user',content:prompt}], 'array', 4000);
      let n=0, abs=0;
      for (const it of (Array.isArray(arr)?arr:[])){
        if (!it || !it.constat) continue;
        let rub = String(it.rubrique||'autre').trim(); if (!RUBS[rub] && rub!=='autre') rub='autre';
        let act = it.activite && RUBS[rub]?.group ? String(it.activite).trim() : null;
        if (act && !GROUPS[rub].rows.some(r=>r[0]===act)) act=null;
        const verif = verifyCitation(it.citation, chunks[i]);
        if (verif==='absent') abs++; m[verif]++;
        e.constats.push({id:'C'+(e.nextC++), src:s.id, chunk:i+1, rub, act,
          texte:unpseudo(String(it.constat),e), citation:unpseudo(String(it.citation||''),e),
          statut: it.statut==='deduit'?'deduit':'dit', doute:unpseudo(String(it.doute||''),e), verif, etat:'a_verifier', at:new Date().toISOString()});
        n++;
      }
      m.constats += n;
      prev = (arr||[]).slice(-8).map(x=>x?.constat).filter(Boolean);
      plog(e, `${s.id} tranche ${i+1}/${chunks.length} : ${n} constat(s), ${abs} citation(s) introuvable(s).`, abs?'warn':'info');
      save();
      if (n>=3 && abs/n > 0.3){
        e.pipe.metrics[s.id]=m;
        throw new Halt(`${s.id}, tranche ${i+1} : ${abs} citations sur ${n} sont introuvables dans la source. Relisez ces constats (section Constats) avant de poursuivre.`);
      }
      if (!n && words > 250) plog(e, `${s.id} tranche ${i+1} : aucun constat relevé sur ${words} mots — à vérifier.`, 'warn');
    }
    e.pipe.metrics[s.id]=m; e.pipe.srcDone[s.id]=hash(s.texte); save();
  }
  progress('', total, total);
}

/* Étape 2 — cotations proposées, groupe par groupe. */
async function stepCot(e){
  const ids = Object.keys(GROUPS); let i=0;
  for (const g of ids){
    checkStop(); progress(`Étape 2 — cotations : ${GROUPS[g].title}`, i++, ids.length);
    const cs = constatsFor(e, g);
    if (!cs.length){ plog(e, `Cotations « ${GROUPS[g].title} » : aucun constat, groupe laissé à l’enseignant.`); continue; }
    const key = hash(cs.map(c=>c.id+c.texte+(c.act||'')).join('|'));
    if (e.pipe.cotDone[g]===key) continue;
    const G = GROUPS[g];
    const prompt = `Contexte :\n${contextBlock(e)}
Tâche : proposer une cotation pour chaque activité du groupe « ${G.title} » du GEVA-Sco, uniquement à partir des constats fournis.
Règles de cotation (textes officiels) :\n${GUIDE.COTATION.map(x=>'- '+x.t).join('\n')}
Activités (code : intitulé${Object.keys(GUIDE.DEFINITIONS).length?' — définition du manuel quand elle existe':''}) :
${G.rows.map(([f,l])=>`- ${f} : ${l}${GUIDE.DEFINITIONS[f]?' — '+GUIDE.DEFINITIONS[f]:''}`).join('\n')}
En cas de doute : si les constats ne permettent pas de coter une activité, mets "cotation": null — ne devine jamais. "SO" seulement si l’activité est explicitement sans objet pour cet élève.
Chaque cotation proposée cite les constats qui la fondent.
Format : réponds uniquement par un tableau JSON : [{"activite":"code","cotation":"A|B|C|D|SO" ou null,"justification":"une phrase","constats":["C4","G2"]}]
Constats :\n${cs.map(c=>constatLine(e,c)).join('\n')}`;
    const arr = await askJSON([{role:'system',content:SYS_ANALYSE},{role:'user',content:prompt}], 'array', 2000);
    const valid = new Set(cs.map(c=>c.id)); const map = Object.fromEntries(cs.map(c=>[c.id,c.texte]));
    let n=0, dropped=0;
    G.rows.forEach(([f])=>{ delete e.cotProps[f]; });
    for (const it of (Array.isArray(arr)?arr:[])){
      const f = String(it?.activite||'').trim(); if (!G.rows.some(r=>r[0]===f)) continue;
      const val = String(it.cotation||'').toUpperCase().replace('S.O.','SO');
      if (!['A','B','C','D','SO'].includes(val)) continue;
      const refs = (it.constats||[]).map(String).filter(x=>valid.has(x));
      if (!refs.length){ dropped++; continue; }
      e.cotProps[f] = {val, justif:unpseudo(String(it.justification||''),e), refs, map:Object.fromEntries(refs.map(r=>[r,map[r]])), at:new Date().toISOString()};
      n++;
    }
    e.pipe.cotDone[g]=key; save();
    plog(e, `Cotations « ${G.title} » : ${n} proposée(s)${dropped?`, ${dropped} écartée(s) faute de constat cité`:''}.`);
  }
  progress('', ids.length, ids.length);
}

/* Étape 3 — rédaction, une rubrique par appel. */
async function redactRub(e, rub, {force=false}={}){
  const R = RUBS[rub]; const cs = constatsFor(e, rub);
  if (!cs.length){
    R.fields.forEach(f=>{ e.drafts[f] = {nonAborde:true, at:new Date().toISOString()}; });
    return {nonAborde:true};
  }
  const targets = R.fields.map(targetWords);
  const key = hash(cs.map(c=>c.id+c.texte+c.statut+(c.doute||'')).join('|') + targets.join(',') + (R.group?GROUPS[R.group].rows.map(r=>e.v[r[0]]||'').join(''):''));
  if (!force && e.pipe.redDone[rub]===key && R.fields.every(f=>e.drafts[f])) return {skipped:true};
  const G = R.group ? GROUPS[R.group] : null;
  const cot = G ? G.rows.filter(([f])=>e.v[f]).map(([f,l])=>`- ${l} : ${e.v[f]==='SO'?'sans objet':e.v[f]}`).join('\n') : '';
  const format = G
    ? `{"cadre1":"obstacles à la réalisation de l’activité — environ ${targets[0]} mots","cadre2":"points d’appui et commentaires — environ ${targets[1]} mots"}`
    : `{"texte":"environ ${targets[0]} mots"}`;
  const prompt = `Contexte :\n${contextBlock(e)}
Tâche : rédiger UNIQUEMENT la rubrique « ${R.label} » du GEVA-Sco réexamen (page ${R.page}).
Contenu attendu : ${R.desc}
Ce que disent les textes officiels pour cette partie :\n${rubTextes(rub)}
${G?`Cotations retenues pour ce groupe :\n${cot||'(aucune cotation saisie)'}\nLe cadre 1 décrit d’abord les obstacles aux activités cotées C et D.\n`:''}Longueur visée : environ ${targets.join(' et ')} mots${G?' (cadre 1 et cadre 2)':''}. Le cadre papier est de taille fixe : ne dépasse pas ; si les constats sont nombreux, ne résume pas davantage que nécessaire.
Règles d’écriture : phrases courtes, au présent, factuelles et bienveillantes ; décrire ce que fait l’élève, dans quelles situations, avec quelle aide, avec quel effet ; aucun diagnostic ; aucune demande de décision (notification, orientation, aide humaine, matériel) ; ne pas renvoyer aux comptes rendus des professionnels ; attribuer les propos rapportés (« selon la famille », « l’AESH observe »).
Traçabilité : termine chaque phrase par les numéros des constats qui la fondent, entre crochets, par exemple [C4] ou [C4, G2]. Aucune phrase sans numéro, aucun numéro qui ne figure pas dans la liste.
En cas de doute : constat accompagné d’un doute → ajoute « (à vérifier) » après l’information concernée ; constat déduit → commence la phrase par « [déduit] » ; ${G?'cadre sans constat utile → "Non abordé"':'rien d’utile pour cette rubrique → "Non abordé"'}.
Format : réponds uniquement par l’objet JSON ${format}
Constats :\n${cs.map(c=>constatLine(e,c)).join('\n')}`;
  const obj = await askJSON([{role:'system',content:SYS_ANALYSE},{role:'user',content:prompt}], 'object', 2500);
  const texts = G ? [obj.cadre1, obj.cadre2] : [obj.texte];
  const valid = new Set(cs.map(c=>c.id)); const map = Object.fromEntries(cs.map(c=>[c.id,c.texte]));
  const problems = [];
  R.fields.forEach((f,i)=>{
    const raw = unpseudo(String(texts[i]||'').trim(), e);
    if (!raw || /^non abord[ée]\.?$/i.test(raw)){ e.drafts[f] = {nonAborde:true, at:new Date().toISOString()}; return; }
    const used = refsIn(raw); const unknown = used.filter(r=>!valid.has(r));
    const words = wc(stripRefs(raw));
    e.drafts[f] = {text:raw, used:used.filter(r=>valid.has(r)), unknown, provided:[...valid], map, words, target:targets[i], at:new Date().toISOString(), done:false};
    if (unknown.length) problems.push(`« ${AREAS[f]?.label||R.label} » renvoie à des constats inexistants (${unknown.join(', ')})`);
    if (words > targets[i]*1.6) plog(e, `« ${R.label} » : ${words} mots pour ${targets[i]} visés — la jauge indiquera s’il faut condenser.`, 'warn');
  });
  e.pipe.redDone[rub]=key; save();
  if (problems.length) throw new Halt(problems.join(' ; ') + '. Relisez la proposition avant de poursuivre.');
  return {ok:true};
}
async function stepRed(e){
  let i=0;
  for (const rub of RUB_ORDER){
    checkStop(); progress(`Étape 3 — rédaction : ${RUBS[rub].label}`, i++, RUB_ORDER.length);
    const r = await redactRub(e, rub);
    if (r.nonAborde) plog(e, `« ${RUBS[rub].label} » : Non abordé (aucun constat).`);
    else if (r.ok) plog(e, `« ${RUBS[rub].label} » : proposition rédigée.`);
  }
  progress('', RUB_ORDER.length, RUB_ORDER.length);
}

/* Étape 4 — relecture de cohérence, sans réécrire. */
async function stepCoh(e){
  checkStop(); progress('Étape 4 — relecture de cohérence', 0, 1);
  const parts = [];
  for (const rub of RUB_ORDER){
    const R = RUBS[rub];
    if (R.group){
      const G = GROUPS[R.group];
      parts.push(`[${rub}] ${G.title} — cotations : ${G.rows.map(([f,l])=>`${l} = ${e.v[f]||'non cotée'}`).join(' ; ')}`);
    }
    R.fields.forEach(f=>{
      const d = e.drafts[f];
      const t = String(e.v[f]||'').trim() || (d && !d.nonAborde && !d.done ? stripRefs(d.text)+' (proposition non encore insérée)' : '');
      parts.push(`[${rub}] ${AREAS[f]?.label||R.label} : ${t?pseudo(t,e):'(vide)'}`);
    });
  }
  const prompt = `Contexte :\n${contextBlock(e)}
Tâche : relire l’ensemble du GEVA-Sco ci-dessous et signaler les problèmes, SANS réécrire les textes.
À rechercher :
- cotation contredite par un texte (ex. « Lire » coté A alors qu’un cadre décrit une lecture non réalisée) ;
- activité cotée C ou D sans obstacle décrit dans le cadre 1 de son groupe ;
- informations contradictoires entre deux rubriques ;
- même information répétée dans plusieurs rubriques ;
- évaluation de la scolarité (rubrique obligatoire) vide ou imprécise ;
- propos de la famille ou d’un professionnel non attribués ;
- formulation de diagnostic, demande de décision à la CDAPH, renvoi à un compte rendu ;
- marques « (à vérifier) » ou « [déduit] » restantes.
Format : réponds uniquement par un tableau JSON : [{"rubrique":"code entre crochets","probleme":"…","extrait":"passage court concerné","suggestion":"…"}]. Tableau vide [] si rien à signaler. Au plus 15 éléments.
GEVA-Sco :\n${parts.join('\n')}`;
  const arr = await askJSON([{role:'system',content:SYS_ANALYSE},{role:'user',content:prompt}], 'array', 2500);
  e.alerts = (Array.isArray(arr)?arr:[]).filter(a=>a&&a.probleme).slice(0,15).map(a=>({rub:String(a.rubrique||'').replace(/[\[\]]/g,'').trim(), probleme:unpseudo(String(a.probleme),e), extrait:unpseudo(String(a.extrait||''),e), suggestion:unpseudo(String(a.suggestion||''),e)}));
  e.pipe.cohAt = new Date().toISOString(); save();
  plog(e, `Relecture de cohérence : ${e.alerts.length} point(s) signalé(s).`, e.alerts.length?'warn':'info');
  progress('', 1, 1);
}

const STEPS = [
  {id:'extract', n:1, title:'Relever les constats dans les sources', fn:stepExtract,
   rule:'Sources découpées en tranches d’environ 1 600 mots, avec continuité. Chaque constat porte une citation exacte, vérifiée automatiquement dans la source.'},
  {id:'cot', n:2, title:'Proposer les cotations A, B, C, D', fn:stepCot,
   rule:'Groupe par groupe, selon la règle de cotation du manuel. Activité non documentée : pas de cotation proposée.'},
  {id:'red', n:3, title:'Rédiger chaque partie', fn:stepRed,
   rule:'Une rubrique par consigne, longueur visée calculée sur le cadre du formulaire, chaque phrase renvoie à ses constats.'},
  {id:'coh', n:4, title:'Relire la cohérence d’ensemble', fn:stepCoh,
   rule:'Passe finale qui signale contradictions, répétitions et oublis, sans réécrire.'},
];

function preflight(e){
  if (!String(e.v._prenom||'').trim() || !String(e.v._nom||'').trim()) return 'Renseignez le prénom et le nom de l’élève (Identification) : ils sont indispensables pour les masquer avant l’envoi.';
  const hasGuide = RUB_ORDER.some(r=>guideConstats(e,r).length);
  if (!e.sources.length && !hasGuide) return 'Ajoutez au moins une source ou remplissez une partie du guide de rédaction.';
  return null;
}
async function runSteps(e, stepIds){
  const pf = preflight(e); if (pf){ toast(pf, true); return; }
  if (RUN.busy){ toast('Une analyse est déjà en cours.'); return; }
  Object.assign(RUN, {busy:true, stop:false, eleveId:e.id, label:'', done:0, total:0});
  e.pipe.paused = null; renderIfAnalyse();
  try {
    for (const st of STEPS.filter(s=>stepIds.includes(s.id))){ checkStop(); await st.fn(e); }
    plog(e, stepIds.length>1 ? 'Analyse terminée. Relisez les propositions dans chaque partie.' : 'Étape terminée.');
  } catch(err){
    e.pipe.paused = err instanceof Halt ? err.message : 'Erreur : ' + err.message;
    plog(e, 'Arrêt : ' + e.pipe.paused, 'stop');
  } finally {
    RUN.busy=false; RUN.stop=false; save(); render();
  }
}
async function runOneRub(e, rub, btn){
  const pf = preflight(e); if (pf){ toast(pf, true); return; }
  if (RUN.busy){ toast('Une analyse est déjà en cours.'); return; }
  RUN.busy = true; if (btn){ btn.disabled=true; btn.textContent='Rédaction en cours…'; }
  try {
    const r = await redactRub(e, rub, {force:true});
    toast(r.nonAborde ? 'Aucun constat pour cette partie : complétez le guide ou ajoutez une source.' : 'Proposition prête : relisez-la avant de l’insérer.');
  } catch(err){ toast((err instanceof Halt ? '' : 'Rédaction impossible : ') + err.message, true); }
  finally { RUN.busy=false; save(); render(); }
}
async function runCotGroup(e, g, btn){
  const pf = preflight(e); if (pf){ toast(pf, true); return; }
  if (RUN.busy) return toast('Une analyse est déjà en cours.');
  RUN.busy=true; if (btn){ btn.disabled=true; btn.textContent='Analyse en cours…'; }
  const saveIds = Object.keys(GROUPS);
  try {
    delete e.pipe.cotDone[g];
    // Ne traiter que ce groupe : on marque les autres comme faits le temps de l'appel.
    const backup = {...e.pipe.cotDone};
    saveIds.forEach(x=>{ if (x!==g) e.pipe.cotDone[x] = hash(constatsFor(e,x).map(c=>c.id+c.texte+(c.act||'')).join('|')); });
    await stepCot(e);
    saveIds.forEach(x=>{ if (x!==g) e.pipe.cotDone[x]=backup[x]; });
    toast('Cotations proposées : à accepter ou corriger dans la grille.');
  } catch(err){ toast(err.message, true); }
  finally { RUN.busy=false; save(); render(); }
}
function renderIfAnalyse(){ if (section==='analyse') render(); }
function updateRunBox(){
  const box = document.getElementById('run-box'); if (!box) return;
  const e = cur(); if (!e) return;
  box.innerHTML = runBoxHTML(e);
}
function runBoxHTML(e){
  const pct = RUN.total ? Math.round(RUN.done/RUN.total*100) : 0;
  const running = RUN.busy && RUN.eleveId===e.id;
  return `${running?`<div class="run-now"><span class="spin"></span><span>${esc(RUN.label||'Préparation…')}</span><span class="bar wide"><i style="width:${pct}%"></i></span><button class="btn small danger" data-x="stop">Arrêter</button></div>`:''}
    ${e.pipe.paused && !running ? `<div class="paused"><b>Arrêt :</b> ${esc(e.pipe.paused)}<div style="margin-top:8px"><button class="btn small primary" data-x="run-all">Reprendre l’analyse</button> <a data-go="constats">Voir les constats</a></div></div>`:''}
    <ol class="plog">${e.pipe.log.slice(0,14).map(l=>`<li class="${l.level}"><time>${new Date(l.at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</time> ${esc(l.msg)}</li>`).join('')}</ol>`;
}

/* =====================================================================
   E. Rendu : Sources, Analyse, Constats
   ===================================================================== */
RENDER.sources = function(){
  const e = cur();
  const rows = e.sources.map(s=>{
    const done = e.pipe.srcDone[s.id]===hash(s.texte), m = e.pipe.metrics[s.id];
    const st = done ? `<span class="badge ok">Analysée${m?` · ${m.constats} constats`:''}</span>` : (e.pipe.srcDone[s.id] ? '<span class="badge warn">Modifiée depuis l’analyse</span>' : '<span class="badge">À analyser</span>');
    return `<li class="src"><div class="src-main"><b>${s.id}</b> · ${esc(s.type)}${s.titre?` — ${esc(s.titre)}`:''}<div class="hint" style="margin:2px 0 0">${s.auteur?esc(s.auteur)+' · ':''}${s.date?esc(s.date)+' · ':''}${wc(s.texte)} mots</div></div>${st}
      <button class="btn small" data-x="src-edit" data-id="${s.id}">Voir, modifier</button><button class="btn small ghost" data-x="src-del" data-id="${s.id}" aria-label="Supprimer ${s.id}">Supprimer</button></li>`;
  }).join('');
  return `${head(S('sources'))}
    <p class="intro">Tout ce qui renseigne sur l’élève : GEVA-Sco précédent, bilans de période, retours de l’enseignant de la classe de référence et de l’AESH, observations, échanges avec la famille, comptes rendus. Les documents sont conservés tels quels ; l’IA en extrait des constats vérifiables. Le guide de rédaction, dans chaque partie du formulaire, complète ces sources.</p>
    <h3 class="sub">Contexte transmis à l’IA</h3>
    <div class="card"><div class="grid g2">
      <div class="fld span2"><label for="ctx-c">Contexte de la situation</label><textarea id="ctx-c" data-ctx="contexte" rows="3" placeholder="Ex. : élève de CE1 inclus en classe de référence le matin, regroupements ULIS l’après-midi sur le site 2 ; période couverte : depuis l’ESS de mars 2026.">${esc(e.ctx.contexte)}</textarea></div>
      <div class="fld span2"><label for="ctx-n">Personnes citées dans les sources — une par ligne : <em>Nom ; fonction</em></label>
        <textarea id="ctx-n" data-ctx="noms" rows="3" placeholder="Mme Martin ; AESH&#10;M. Durand ; enseignant de CE1&#10;Lina ; autre élève">${esc(e.ctx.noms)}</textarea>
        <p class="hint" style="margin-top:4px">Ces noms, comme ceux de l’élève et de ses responsables légaux, sont remplacés par des repères avant tout envoi à Albert, puis rétablis. Ajoutez aussi les prénoms d’autres élèves cités.</p></div>
    </div>
    <details class="lex"><summary>Lexique et principes transmis au modèle</summary><pre>${esc(LEXIQUE)}</pre><ul>${GUIDE.PRINCIPES.map(p=>`<li>${esc(p.t)} <span class="refn">${esc(GUIDE.REFS[p.ref])}</span></li>`).join('')}</ul></details></div>
    <h3 class="sub">Sources (${e.sources.length})</h3>
    <div class="export-box" style="margin-bottom:14px">
      <button class="btn" data-x="src-paste">Coller un texte</button>
      <button class="btn" data-x="src-file">Importer des fichiers (.docx, .pdf, .txt)</button>
      <button class="btn" data-x="src-geva">GEVA-Sco précédent (PDF rempli)</button>
    </div>
    ${rows?`<ul class="srclist">${rows}</ul>`:'<p class="hint">Aucune source pour l’instant.</p>'}
    <p style="margin-top:22px"><button class="btn primary" data-go="analyse">Passer à l’analyse</button></p>`;
};

RENDER.analyse = function(){
  const e = cur();
  const m = metricsOf(e);
  const ready = Object.entries(e.drafts).filter(([f,d])=>!d.done && !d.nonAborde);
  const na = RUB_ORDER.filter(r=>RUBS[r].fields.every(f=>e.drafts[f]?.nonAborde));
  const cotN = Object.keys(e.cotProps).filter(f=>e.v[f]!==e.cotProps[f].val).length;
  const running = RUN.busy && RUN.eleveId===e.id;
  const stepCards = STEPS.map(s=>`<div class="step"><div class="step-n">${s.n}</div><div class="step-b"><b>${s.title}</b><p class="hint" style="margin:2px 0 0">${s.rule}</p></div>
    <button class="btn small" data-x="run-step" data-step="${s.id}" ${running?'disabled':''}>Lancer</button></div>`).join('');
  return `${head(S('analyse'))}
    <p class="intro">Quatre étapes, une consigne par étape. L’enchaînement s’arrête dès qu’un problème est détecté (citations introuvables, réponse non structurée, renvoi à un constat inexistant) pour que vous repreniez la main. Rien n’est inséré dans le formulaire sans votre validation.</p>
    <div class="card run">
      <div class="run-head"><div><b>Analyse complète</b><div class="hint" style="margin:2px 0 0">Modèle : ${esc(settings.model||'gemma-4-31b-it')} via Albert${settings.thinking?' · raisonnement approfondi':''} · ${e.sources.length} source(s), ${RUB_ORDER.filter(r=>guideConstats(e,r).length).length} partie(s) du guide remplies</div></div>
        <button class="btn primary" data-x="run-all" ${running?'disabled':''}>${e.pipe.paused?'Reprendre l’analyse':'Lancer l’analyse complète'}</button></div>
      <div id="run-box">${runBoxHTML(e)}</div>
    </div>
    <div class="steps">${stepCards}</div>
    <h3 class="sub">Propositions à relire</h3>
    <div class="card">
      ${ready.length?`<ul class="props">${ready.map(([f,d])=>{ const r=RUBS[FIELD_RUB[f]]; return `<li><span>${esc(AREAS[f]?.label||f)}${r?.group?` <span class="hint">(${esc(GROUPS[r.group].title)})</span>`:''}</span><span class="hint">${d.words} mots / ${d.target} visés${d.unknown?.length?' · ⚠ renvois inconnus':''}</span><a data-go="${r?.sec||'verif'}">Relire</a></li>`; }).join('')}</ul>
        <p style="margin-bottom:0"><button class="btn small" data-x="insert-all-empty">Insérer les propositions dans les cadres encore vides</button> <span class="hint">Les marques « (à vérifier) » et « [déduit] » sont conservées pour être relues.</span></p>`
        :'<p class="hint" style="margin:0">Aucune proposition en attente.</p>'}
      ${cotN?`<p style="margin:12px 0 0">${cotN} cotation(s) proposée(s) en attente dans la grille : <a data-go="obs1">Observation des activités</a>, <a data-go="obs2">activités liées à la scolarité</a>.</p>`:''}
      ${na.length?`<p class="hint" style="margin:12px 0 0">Non abordé faute de constat : ${na.map(r=>esc(RUBS[r].label)).join(' ; ')}.</p>`:''}
    </div>
    ${e.alerts.length?`<h3 class="sub">Relecture de cohérence (${e.alerts.length})</h3><ul class="checklist">${e.alerts.map(a=>`<li class="a"><span><b>${esc(RUBS[a.rub]?.label||a.rub)}</b> — ${esc(a.probleme)}${a.extrait?` <em>« ${esc(a.extrait)} »</em>`:''}${a.suggestion?`<br><span class="hint">${esc(a.suggestion)}</span>`:''}</span>${RUBS[a.rub]?`<a data-go="${RUBS[a.rub].sec}">Aller à la section</a>`:''}</li>`).join('')}</ul>`:''}
    <h3 class="sub">Mesures — comparer le résultat aux sources</h3>
    <div class="card"><table class="metrics">
      <tr><td>Sources</td><td>${m.sources} · ${m.words} mots</td></tr>
      <tr><td>Constats relevés</td><td>${m.constats} (dont ${m.deduits} déduits) · ${m.retenus} retenus, ${m.ecartes} écartés, ${m.averifier} à vérifier</td></tr>
      <tr><td>Citations vérifiées dans la source</td><td>${m.ok} exactes, ${m.approx} approchées, <b>${m.absent} introuvables</b></td></tr>
      <tr><td>Réponses du guide utilisées</td><td>${m.guide}</td></tr>
      <tr><td>Constats repris dans les propositions</td><td>${m.used} sur ${m.provided}${m.provided?` (${Math.round(m.used/m.provided*100)} %)`:''}</td></tr>
      <tr><td>Parties rédigées / non abordées</td><td>${m.drafted} / ${na.length} sur ${RUB_ORDER.length}</td></tr>
    </table><p class="hint" style="margin:10px 0 0">Contrôle rapide conseillé : vérifier trois constats et trois citations dans les sources, et chaque marque « (à vérifier) ».</p></div>`;
};
function metricsOf(e){
  const m = {sources:e.sources.length, words:e.sources.reduce((n,s)=>n+wc(s.texte),0), constats:e.constats.length,
    deduits:e.constats.filter(c=>c.statut==='deduit').length, retenus:e.constats.filter(usable).length, ecartes:e.constats.filter(c=>c.etat==='ecarte').length,
    averifier:e.constats.filter(c=>!usable(c)&&c.etat!=='ecarte').length, ok:0, approx:0, absent:0,
    guide:RUB_ORDER.reduce((n,r)=>n+guideConstats(e,r).length,0), used:0, provided:0, drafted:0};
  e.constats.forEach(c=>m[c.verif]++);
  const usedAll=new Set(), provAll=new Set();
  for (const d of Object.values(e.drafts)){ if (d.nonAborde) continue; m.drafted++; (d.used||[]).forEach(x=>usedAll.add(x)); (d.provided||[]).forEach(x=>provAll.add(x)); }
  m.used=[...usedAll].filter(x=>x.startsWith('C')).length + [...usedAll].filter(x=>x.startsWith('G')).length;
  m.provided=provAll.size; m.drafted = RUB_ORDER.filter(r=>RUBS[r].fields.some(f=>e.drafts[f]&&!e.drafts[f].nonAborde)).length;
  return m;
}

let constatFilter = 'todo';
RENDER.constats = function(){
  const e = cur();
  const groups = [...RUB_ORDER, 'autre'];
  const f = constatFilter;
  const inFilter = (c, k) => k==='all' || (k==='todo' && !usable(c) && c.etat!=='ecarte') || (k==='ok' && usable(c)) || (k==='out' && c.etat==='ecarte');
  const keep = c => inFilter(c, f);
  const count = k => e.constats.filter(c=>inFilter(c, k)).length;
  const chips = [['todo','À vérifier'],['ok','Retenus'],['out','Écartés'],['all','Tous']].map(([k,l])=>`<button class="tool ${f===k?'on':''}" data-x="cfilter" data-k="${k}">${l} (${count(k)})</button>`).join(' ');
  let body='';
  for (const r of groups){
    const list = e.constats.filter(c=>c.rub===r && keep(c)); if (!list.length) continue;
    body += `<h3 class="sub">${esc(r==='autre'?'Autres constats':RUBS[r].label)} <span class="hint">(${list.length})</span></h3>` + list.map(c=>constatCard(e,c)).join('');
  }
  return `${head(S('constats'))}
    <p class="intro">Un constat est retenu automatiquement s’il est « dit » dans la source et que sa citation y a été retrouvée. Les constats déduits, douteux ou dont la citation est introuvable attendent votre décision. Les réponses du guide de rédaction sont toujours retenues.</p>
    <div class="export-box" style="margin-bottom:16px">${chips}<span style="flex:1"></span><button class="btn small" data-x="c-add">Ajouter un constat</button></div>
    ${body || '<p class="hint">Aucun constat dans ce filtre.</p>'}`;
};
function constatCard(e, c){
  const vb = {ok:'<span class="badge ok">citation retrouvée</span>', approx:'<span class="badge">citation approchée</span>', absent:'<span class="badge warn">citation introuvable</span>', manuel:'<span class="badge">ajout manuel</span>'}[c.verif]||'';
  const state = c.etat==='valide'?'<span class="badge ok">validé</span>':c.etat==='ecarte'?'<span class="badge">écarté</span>':(usable(c)?'<span class="badge ok">retenu</span>':'<span class="badge warn">à vérifier</span>');
  const act = c.act && RUBS[c.rub]?.group ? GROUPS[c.rub].rows.find(r=>r[0]===c.act)?.[1] : '';
  return `<div class="constat ${c.etat}" data-cid="${c.id}">
    <div class="c-meta"><b>${c.id}</b> ${state} <span class="badge ${c.statut==='deduit'?'warn':''}">${c.statut==='deduit'?'déduit':'dit'}</span> ${vb} <span class="hint">${esc(srcLabel(e,c.src))}${c.chunk?` · tranche ${c.chunk}`:''}${act?` · ${esc(act)}`:''}</span></div>
    <div class="c-text">${esc(c.texte)}</div>
    ${c.citation?`<div class="c-cit">« ${esc(c.citation)} »</div>`:''}
    ${c.doute?`<div class="c-doubt">Doute : ${esc(c.doute)}</div>`:''}
    <div class="c-act">
      ${c.etat!=='valide'?`<button class="tool" data-x="c-ok" data-id="${c.id}">Valider</button>`:''}
      ${c.etat!=='ecarte'?`<button class="tool" data-x="c-out" data-id="${c.id}">Écarter</button>`:`<button class="tool" data-x="c-reset" data-id="${c.id}">Rétablir</button>`}
      <button class="tool" data-x="c-edit" data-id="${c.id}">Modifier</button>
      ${c.src!=='manuel'?`<button class="tool" data-x="c-src" data-id="${c.id}">Voir dans la source</button>`:''}
    </div></div>`;
}

/* =====================================================================
   F. Guide de rédaction et propositions dans les parties du formulaire
   ===================================================================== */
function guidePanel(rub){
  const e = cur(); const g = GUIDE.RUBRIQUES[rub]; if (!e || !g) return '';
  const ans = e.guide[rub] || {};
  const n = guideConstats(e, rub).length;
  const open = openGuides.has(rub);
  const items = g.items.map(it=>{
    const key = `${rub}|${it.id}`;
    let ctrl='';
    if (it.type==='multi'){
      const v = ans[it.id]||[];
      ctrl = `<div class="chips">${it.options.map(o=>`<label class="chip"><input type="checkbox" data-guide="${esc(key)}" value="${esc(o)}" ${v.includes(o)?'checked':''}><span>${esc(o)}</span></label>`).join('')}</div>
        <input class="g-other" data-guide-other="${esc(key)}" value="${esc(ans[it.id+'__autre']||'')}" placeholder="Autre, précision…">`;
    } else if (it.type==='choice'){
      ctrl = `<div class="chips">${it.options.map(o=>`<label class="chip"><input type="radio" name="g-${esc(key)}" data-guide-choice="${esc(key)}" value="${esc(o)}" ${ans[it.id]===o?'checked':''}><span>${esc(o)}</span></label>`).join('')}</div>`;
    } else {
      ctrl = `<input class="g-text" data-guide-text="${esc(key)}" value="${esc(ans[it.id]||'')}" placeholder="${esc(it.ph?'Ex. : '+it.ph:'')}">`;
    }
    return `<div class="g-item"><div class="g-label">${esc(it.label)}${it.src?' <span class="refn">repères de terrain</span>':''}</div>${ctrl}</div>`;
  }).join('');
  const textes = (g.textes||[]).map(t=>`<li>${esc(t.t)} <span class="refn">${esc(GUIDE.REFS[t.ref])}</span></li>`).join('');
  const isGroup = !!RUBS[rub].group;
  return `<details class="guide" data-guidebox="${rub}" ${open?'open':''}>
    <summary><span>Guide de rédaction${n?` · ${n} réponse(s)`:''}</span><span class="hint">${isGroup?'cocher les observables, puis rédiger les cadres':'cocher ou compléter, puis rédiger cette partie'}</span></summary>
    ${textes?`<ul class="textes">${textes}</ul>`:''}
    ${isGroup?`<ul class="textes">${GUIDE.COTATION.map(t=>`<li>${esc(t.t)} <span class="refn">${esc(GUIDE.REFS[t.ref])}</span></li>`).join('')}</ul>`:''}
    <div class="g-items">${items}</div>
    <div class="g-actions">
      ${isGroup?`<button class="btn small" data-x="cot-group" data-g="${rub}">Proposer les cotations</button>`:''}
      <button class="btn small primary" data-x="red-rub" data-rub="${rub}">${isGroup?'Rédiger les cadres 1 et 2':'Rédiger cette partie'}</button>
      <span class="hint">Utilise ce guide et les constats des sources (${e.constats.filter(c=>c.rub===rub&&usable(c)).length} retenus).</span>
    </div></details>`;
}
const openGuides = new Set();

function draftPanel(f){
  const e = cur(); const d = e?.drafts?.[f]; if (!d || d.done) return '';
  if (d.nonAborde) return `<div class="draft na">Analyse : aucun constat dans le guide ni dans les sources pour cette partie (« Non abordé »). Complétez le guide ou ajoutez une source. <button class="tool" data-x="draft-dismiss" data-f="${esc(f)}">Masquer</button></div>`;
  const left = (d.provided||[]).filter(x=>!(d.used||[]).includes(x));
  return `<div class="draft">
    <div class="draft-head"><b>Proposition issue de l’analyse</b><span class="hint">${d.words} mots (visé : ${d.target}) · ${d.used?.length||0} constat(s) repris sur ${d.provided?.length||0}${left.length?` · non repris : ${left.join(', ')}`:''}</span></div>
    ${d.unknown?.length?`<p class="c-doubt">Renvois à des constats inexistants : ${esc(d.unknown.join(', '))} — passage à vérifier attentivement.</p>`:''}
    <div class="draft-text">${highlightDraft(d.text, d.map)}</div>
    <div class="draft-actions">
      <button class="btn small primary" data-x="draft-insert" data-f="${esc(f)}">${String(cur().v[f]||'').trim()?'Remplacer le texte':'Insérer'}</button>
      ${String(cur().v[f]||'').trim()?`<button class="btn small" data-x="draft-append" data-f="${esc(f)}">Ajouter à la suite</button>`:''}
      <button class="btn small ghost" data-x="draft-dismiss" data-f="${esc(f)}">Écarter</button>
      <span class="hint">Survolez un renvoi [C…] pour voir le constat. Les renvois sont retirés à l’insertion.</span>
    </div></div>`;
}
function cotBar(id){
  const e = cur(); const G = GROUPS[id];
  const props = G.rows.filter(([f])=>e.cotProps[f] && e.v[f]!==e.cotProps[f].val);
  if (!props.length) return '';
  return `<div class="cotbar"><div><b>Cotations proposées par l’analyse :</b> ${props.map(([f,l])=>`${esc(l)} → <b>${e.cotProps[f].val==='SO'?'S.O.':e.cotProps[f].val}</b>`).join(' ; ')}</div>
    <details><summary>Justifications</summary><ul>${props.map(([f,l])=>`<li><b>${esc(l)}</b> : ${esc(e.cotProps[f].justif)} <span class="hint">[${e.cotProps[f].refs.join(', ')}]</span></li>`).join('')}</ul></details>
    <div><button class="btn small primary" data-x="cot-accept" data-g="${id}">Accepter ces cotations</button> <button class="btn small ghost" data-x="cot-dismiss" data-g="${id}">Écarter</button></div></div>`;
}

/* =====================================================================
   G. Import des sources
   ===================================================================== */
async function fileToText(file){
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md')) return {text: await file.text()};
  if (name.endsWith('.docx')){
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.file('word/document.xml').async('string');
    const ta = document.createElement('textarea');
    const paras = xml.split(/<\/w:p>/).map(p=>{
      const t = (p.match(/<w:t[^>]*>[^<]*<\/w:t>|<w:tab\/>|<w:br\/>/g)||[]).map(x=>x.startsWith('<w:tab')?'\t':x.startsWith('<w:br')?'\n':x.replace(/<[^>]+>/g,'')).join('');
      ta.innerHTML = t; return ta.value;
    });
    return {text: paras.join('\n').replace(/\n{3,}/g,'\n\n').trim()};
  }
  if (name.endsWith('.pdf')){
    const bytes = new Uint8Array(await file.arrayBuffer());
    try { const r = await GevaExport.read(bytes.slice()); if (r.editable && (r.values['Nom-et-prenom-de-l-eleve']||r.values['Lire']!==undefined)) return {text: gevaToText(r.values), geva:true, values:r.values}; } catch(e){}
    const pdfjs = await import('./vendor/pdfjs/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/build/pdf.worker.mjs';
    const doc = await pdfjs.getDocument({data:bytes}).promise;
    let out='';
    for (let p=1;p<=doc.numPages;p++){
      const tc = await (await doc.getPage(p)).getTextContent();
      out += tc.items.map(it=>it.str+(it.hasEOL?'\n':' ')).join('') + '\n\n';
    }
    const text = out.replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();
    if (wc(text) < 20) throw new Error('PDF sans texte lisible (document scanné ?) : copiez-collez le texte à la place');
    return {text};
  }
  throw new Error('format non pris en charge (.docx, .pdf, .txt, .md)');
}
/* GEVA-Sco rempli (PDF formulaire) → texte structuré utilisable comme source. */
function gevaToText(values){
  const L = [];
  const put = (lab, v) => { v = String(v||'').trim(); if (v) L.push(`${lab} : ${v}`); };
  const dr = values['Date-reunion_Jour'] ? `${values['Date-reunion_Jour']}/${values['Date-reunion_Mois']}/20${values['Date-reunion_Annee']}` : '';
  L.push(`GEVA-Sco réexamen${dr?' — réunion de l’ESS du '+dr:''}`);
  put('Classe fréquentée', values['Classe-frequentee']);
  for (let i=1;i<=6;i++) put(`Parcours ${values['Parcours-de-scolarisation_Annee'+i]||''}`.trim(), values['Parcours-de-scolarisation_Scolarisation'+i]);
  for (const [k,list] of Object.entries(CHECKS)){ const on = list.filter(([f])=>values[f]).map(x=>x[1]); if (on.length) put({plans:'Plans ou projets formalisés',soins:'Accompagnement et soins',materiel:'Conditions matérielles'}[k], on.join(', ')); }
  for (const f of ['Plan-projets-formalises_Commentaires','Accompagnement-soins_Commentaires','Conditions-materielles_Commentaires','Niveau-d-enseignement-dans-les-apprentissages']) put(AREAS[f].label, values[f]);
  if (values['Scolarite']) put('Évaluation de la scolarité', values['Scolarite']==='#0'?'scolarité ayant permis les acquisitions attendues pour la classe d’âge':'scolarité n’ayant pas permis d’accéder aux acquisitions attendues pour la classe d’âge');
  DAYS.forEach(([d])=>['matin','midi','apres-midi'].forEach(m=>put(`Emploi du temps ${d} ${m.replace('apres-midi','après-midi')}`, values[`${d}-${m}`])));
  for (const G of Object.values(GROUPS)){
    const c = G.rows.filter(([f])=>values[f]).map(([f,l])=>`${l} = ${values[f]==='SO'?'sans objet':values[f]}`);
    if (c.length) put(`Cotations ${G.title}`, c.join(' ; '));
    put(`${G.title} — obstacles (cadre 1)`, values[G.c1]); put(`${G.title} — points d’appui (cadre 2)`, values[G.c2]);
  }
  if (values['Accessibilite-du-bati']) put('Accessibilité du bâti', values['Accessibilite-du-bati']);
  for (const f of ['Evolutions-observées-et-persepectives-projet-professionnel','Amenagements-et-adaptations-pedagogiques','Dispositifs-collectifs-de-scolarisation','Missions-realisees-par-la-personne-chargee-de-l-aide-humaine','Accompagnement-et-soins','Objectifs-pedagogiques-et-axes-a-travailler-pour-suite-parcours','Remarques-de-l-eleve-et-des-parents','Remarques-des-professionnels']) put(AREAS[f].label, values[f]);
  return L.join('\n');
}
function addSource(e, s){
  ensureShape(e);
  const src = Object.assign({id:'S'+(e.nextS++), type:'Autre', titre:'', auteur:'', date:'', texte:'', added:new Date().toISOString()}, s);
  e.sources.push(src); touch(); return src;
}
function sourceModal(e, s){
  const isNew = !s; s = s || {type:SOURCE_TYPES[1], titre:'', auteur:'', date:new Date().toISOString().slice(0,10), texte:''};
  modal(`<div class="modal wide"><div class="modal-head"><h2>${isNew?'Nouvelle source':esc(s.id+' — '+s.type)}</h2><button class="x" data-close aria-label="Fermer">×</button></div>
    <div class="modal-body">
      <div class="grid g4" style="margin-bottom:12px">
        <div class="fld"><label for="sm-type">Type</label><select id="sm-type">${SOURCE_TYPES.map(t=>`<option ${t===s.type?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
        <div class="fld"><label for="sm-titre">Titre</label><input id="sm-titre" value="${esc(s.titre)}"></div>
        <div class="fld"><label for="sm-auteur">Auteur, fonction</label><input id="sm-auteur" value="${esc(s.auteur)}" placeholder="AESH, enseignante de CE1…"></div>
        <div class="fld"><label for="sm-date">Date</label><input id="sm-date" type="date" value="${esc(s.date)}"></div>
      </div>
      <div class="fld"><label for="sm-texte">Texte de la source <span class="hint">(<span id="sm-wc">${wc(s.texte)}</span> mots)</span></label><textarea id="sm-texte" rows="18" style="font-size:14px">${esc(s.texte)}</textarea></div>
      ${!isNew && e.pipe.srcDone[s.id]?'<p class="hint">Modifier le texte relancera l’extraction de cette source lors de la prochaine analyse.</p>':''}
    </div>
    <div class="modal-foot"><button class="btn" data-close>Annuler</button><button class="btn primary" id="sm-ok">Enregistrer la source</button></div></div>`);
  $('#sm-texte').addEventListener('input', ()=>$('#sm-wc').textContent = wc($('#sm-texte').value));
  $('#sm-ok').onclick = ()=>{
    const data = {type:$('#sm-type').value, titre:$('#sm-titre').value.trim(), auteur:$('#sm-auteur').value.trim(), date:$('#sm-date').value, texte:$('#sm-texte').value};
    if (!data.texte.trim()) return toast('Le texte de la source est vide.', true);
    if (isNew) addSource(e, data); else { Object.assign(s, data); touch(); }
    closeModal(); render();
  };
}
async function importSourceFiles(files, asGeva){
  const e = cur(); let n=0;
  for (const file of files){
    try {
      const r = await fileToText(file);
      const type = r.geva ? 'GEVA-Sco précédent' : (asGeva ? 'GEVA-Sco précédent' : guessType(file.name));
      let date = '';
      if (r.values?.['Date-reunion_Jour']) date = `20${r.values['Date-reunion_Annee']}-${String(r.values['Date-reunion_Mois']).padStart(2,'0')}-${String(r.values['Date-reunion_Jour']).padStart(2,'0')}`;
      addSource(e, {type, titre:file.name.replace(/\.[^.]+$/,''), texte:r.text, date});
      n++;
    } catch(err){ toast(`${file.name} : ${err.message}`, true); }
  }
  if (n){ render(); toast(`${n} source(s) ajoutée(s). Vérifiez le type et l’auteur de chacune.`); }
}
function guessType(name){
  const n = name.toLowerCase();
  if (/geva/.test(n)) return 'GEVA-Sco précédent';
  if (/aesh/.test(n)) return 'Retour de l’AESH';
  if (/ppi|bilan/.test(n)) return 'Bilan de période / PPI';
  if (/sessad|ortho|cmp|camsp|psychomot/.test(n)) return 'Compte rendu de partenaire (SESSAD, orthophonie…)';
  if (/ess|equipe/.test(n)) return 'Compte rendu d’ESS ou d’équipe éducative';
  if (/observ/.test(n)) return 'Observation en ULIS';
  return 'Autre';
}
function showInSource(e, c){
  const s = e.sources.find(x=>x.id===c.src); if (!s) return toast('Source introuvable.', true);
  let html = esc(s.texte);
  const cit = c.citation && c.citation.trim();
  let found = false;
  if (cit){
    const idx = s.texte.toLowerCase().indexOf(cit.toLowerCase());
    if (idx>=0){ found=true; html = esc(s.texte.slice(0,idx)) + '<mark id="cit-mark">' + esc(s.texte.slice(idx, idx+cit.length)) + '</mark>' + esc(s.texte.slice(idx+cit.length)); }
  }
  modal(`<div class="modal wide"><div class="modal-head"><h2>${esc(c.id)} dans ${esc(s.id)} — ${esc(s.type)}</h2><button class="x" data-close aria-label="Fermer">×</button></div>
    <div class="modal-body"><p class="prop-note">${found?'Citation surlignée dans la source.':'La citation n’apparaît pas telle quelle dans la source : elle a pu être reformulée par le modèle. Vérifiez le constat.'}</p>
    <div class="srcview">${html}</div></div>
    <div class="modal-foot"><button class="btn" data-close>Fermer</button></div></div>`);
  setTimeout(()=>document.getElementById('cit-mark')?.scrollIntoView({block:'center'}), 50);
}
function constatModal(e, c){
  const isNew = !c; c = c || {rub:'plans', act:null, texte:'', statut:'dit'};
  const opts = [...RUB_ORDER,'autre'].map(r=>`<option value="${r}" ${r===c.rub?'selected':''}>${esc(r==='autre'?'Autre':RUBS[r].label)}</option>`).join('');
  modal(`<div class="modal"><div class="modal-head"><h2>${isNew?'Ajouter un constat':'Modifier '+esc(c.id)}</h2><button class="x" data-close aria-label="Fermer">×</button></div>
    <div class="modal-body">
      <div class="fld" style="margin-bottom:12px"><label for="cm-rub">Partie du GEVA-Sco</label><select id="cm-rub">${opts}</select></div>
      <div class="fld" style="margin-bottom:12px" id="cm-act-wrap"></div>
      <div class="fld"><label for="cm-texte">Constat</label><textarea id="cm-texte" rows="4">${esc(c.texte)}</textarea></div>
      <p class="hint">Un constat modifié ou ajouté par vous est considéré comme validé.</p>
    </div>
    <div class="modal-foot"><button class="btn" data-close>Annuler</button><button class="btn primary" id="cm-ok">Enregistrer</button></div></div>`);
  const actUI = ()=>{ const r=$('#cm-rub').value; const G=RUBS[r]?.group?GROUPS[r]:null;
    $('#cm-act-wrap').innerHTML = G?`<label for="cm-act">Activité concernée</label><select id="cm-act"><option value="">—</option>${G.rows.map(([f,l])=>`<option value="${f}" ${f===c.act?'selected':''}>${esc(l)}</option>`).join('')}</select>`:''; };
  $('#cm-rub').onchange = actUI; actUI();
  $('#cm-ok').onclick = ()=>{
    const texte = $('#cm-texte').value.trim(); if (!texte) return toast('Le constat est vide.', true);
    const rub = $('#cm-rub').value, act = $('#cm-act')?.value || null;
    if (isNew) e.constats.push({id:'C'+(e.nextC++), src:'manuel', rub, act, texte, citation:'', statut:'dit', doute:'', verif:'manuel', etat:'valide', at:new Date().toISOString()});
    else Object.assign(c, {rub, act, texte, etat:'valide'});
    touch(); closeModal(); render();
  };
}

/* =====================================================================
   H. Réimport du PDF modifié (enseignant référent) et historique
   ===================================================================== */
const ID_LABELS = {'Numero-dossier-MDPH':'N° de dossier MDPH','Numero-et-rue':'Adresse de l’élève','Code-postal':'Code postal de l’élève','Ville':'Ville de l’élève','Tel':'Téléphone de l’élève','Courriel':'Courriel de l’élève',
  'Coordonnees-enseignant_Nom':'Enseignant référent','Coordonnees-enseignant_Telephone':'Tél. enseignant référent','Coordonnees-enseignant_Courriel':'Courriel enseignant référent',
  'Etablissement-scolaire':'Établissement','Classe-frequentee':'Classe fréquentée','Etablissement-scolaire_Numero-et-rue':'Adresse de l’établissement','Points-saillants-scolarisation_Code-postal':'Code postal de l’établissement','Etablissement-scolaire_Ville':'Ville de l’établissement',
  'Scolarite':'Évaluation de la scolarité (case)','Accessibilite-du-bati':'Accessibilité du bâti'};
function fieldLabel(f){
  if (AREAS[f]) return (AREAS[f].group?AREAS[f].group+' › ':'') + AREAS[f].label;
  if (ID_LABELS[f]) return ID_LABELS[f];
  for (const G of Object.values(GROUPS)){ const r=G.rows.find(x=>x[0]===f); if (r) return `Cotation — ${r[1]}`; }
  for (const list of Object.values(CHECKS)){ const r=list.find(x=>x[0]===f); if (r) return `Case cochée — ${r[1]}`; }
  let m = f.match(/^Personne(\d)_?(.*)$/); if (m) return `Représentant légal ${m[1]}${m[2]?' — '+m[2].replace(/-/g,' '):' — civilité'}`;
  m = f.match(/^Parcours-de-scolarisation_(Annee|Scolarisation)(\d)$/); if (m) return `Parcours, ligne ${m[2]} — ${m[1]==='Annee'?'années':'scolarisation'}`;
  m = f.match(/^(Participant|Fonction)(\d+)$/); if (m) return `Participant ${m[2]} — ${m[1]==='Participant'?'nom':'fonction'}`;
  m = f.match(/^(\w+)-(matin|midi|apres-midi)$/); if (m) return `Emploi du temps — ${m[1]} ${m[2].replace('apres-midi','après-midi')}`;
  return f.replace(/[-_]/g,' ');
}
function sectionOfField(f){
  if (AREAS[f]) return AREAS[f].sec;
  if (/-(matin|midi|apres-midi)$/.test(f)) return 'edt';
  for (const [id,G] of Object.entries(GROUPS)) if (G.rows.some(r=>r[0]===f)) return G.page===4?'obs1':'obs2';
  if (/^(Participant|Fonction)/.test(f)) return 'rem';
  if (f==='Scolarite') return 'eval';
  if (Object.values(CHECKS).some(l=>l.some(x=>x[0]===f))) return 'cond';
  if (/^(Coordonnees-enseignant|Etablissement|Classe|Parcours|Points-saillants)/.test(f)) return 'scol';
  return 'ident';
}
function normPdf(f, v){
  const info = tpl?.fields?.[f];
  if (info?.kind==='button'){ if (v===true) return info.options.length===1 ? (info.options[0]||'Oui') : '#0'; return v===false||v==null ? '' : String(v); }
  let t = GevaExport.sanitize(String(v??'')).replace(/\r\n?/g,'\n').replace(/[ \t]+\n/g,'\n').trim();
  if (info && !info.multiline) t = t.replace(/\n+/g,' ');
  return t;
}
function diffPdf(e, values){
  const curV = toPdfValues(e); const items = [];
  const handled = new Set(['Nom-eleve']);
  // Regroupements : nom, année scolaire, dates
  const grp = (keys, label, before, after, apply) => { keys.forEach(k=>handled.add(k)); if (before!==after) items.push({label, sec:'ident', before, after, apply}); };
  const n = String(values['Nom-et-prenom-de-l-eleve']||'').trim();
  grp(['Nom-et-prenom-de-l-eleve'], 'Nom et prénom de l’élève', fullName(e), n, ee=>{ const w=n.split(/\s+/); const up=w.filter(x=>x===x.toUpperCase() && /\p{L}/u.test(x)); const nom=up.join(' ')||w[0]||''; const pre=w.filter(x=>!up.includes(x)).join(' '); ee.v._nom = nom.charAt(0)+nom.slice(1).toLowerCase(); ee.v._prenom = pre; });
  const ay = values['Annee-scolaire-debut'] ? `20${values['Annee-scolaire-debut']}-20${values['Annee-scolaire-fin']}` : '';
  grp(['Annee-scolaire-debut','Annee-scolaire-fin'], 'Année scolaire', e.v._annee||'', ay||e.v._annee||'', ee=>{ ee.v._annee=ay; });
  const dEss = values['Date-reunion_Jour'] ? `20${values['Date-reunion_Annee']}-${String(values['Date-reunion_Mois']).padStart(2,'0')}-${String(values['Date-reunion_Jour']).padStart(2,'0')}` : '';
  grp(['Date-reunion_Jour','Date-reunion_Mois','Date-reunion_Annee'], 'Date de réunion de l’ESS', e.v._dateEss||'', dEss, ee=>{ ee.v._dateEss=dEss; });
  const dN = values['Date-naissance_Jour'] ? `${values['Date-naissance_Annee']}-${String(values['Date-naissance_Mois']).padStart(2,'0')}-${String(values['Date-naissance_Jour']).padStart(2,'0')}` : '';
  grp(['Date-naissance_Jour','Date-naissance_Mois','Date-naissance_Annee'], 'Date de naissance', e.v._naissance||'', dN, ee=>{ ee.v._naissance=dN; });
  for (const [f, raw] of Object.entries(values)){
    if (handled.has(f) || !tpl?.fields?.[f]) continue;
    const before = normPdf(f, curV[f]), after = normPdf(f, raw);
    if (before===after) continue;
    const info = tpl.fields[f];
    items.push({label:fieldLabel(f), sec:sectionOfField(f), before, after, apply: ee=>{
      if (info.kind==='button') ee.v[f] = info.options.length===1 ? !!after : after;
      else ee.v[f] = after;
    }});
  }
  return items;
}
async function reimportPdf(file){
  if (!tpl) return toast('Formulaire officiel non chargé.', true);
  let r;
  try { r = await GevaExport.read(new Uint8Array(await file.arrayBuffer())); }
  catch(err){ return toast('Lecture du PDF impossible : '+err.message, true); }
  if (!r.editable) return toast('Ce PDF est figé (sans champs de formulaire) : il ne peut pas être réimporté. Seul le PDF modifiable peut l’être.', true);
  let e = r.eleveId && db.eleves.find(x=>x.id===r.eleveId);
  const nm = normMatch(r.values['Nom-et-prenom-de-l-eleve']||'');
  if (!e && nm) e = db.eleves.find(x=>normMatch(fullName(x))===nm);
  if (!e){
    modal(`<div class="modal"><div class="modal-head"><h2>PDF non reconnu</h2><button class="x" data-close aria-label="Fermer">×</button></div>
      <div class="modal-body"><p>Ce PDF (${esc(r.values['Nom-et-prenom-de-l-eleve']||'élève sans nom')}) ne correspond à aucun élève enregistré sur cet appareil.</p></div>
      <div class="modal-foot"><button class="btn" data-close>Annuler</button>${cur()?`<button class="btn" id="ri-cur">Comparer avec ${esc(displayName(cur()))}</button>`:''}<button class="btn primary" id="ri-new">Créer un nouvel élève à partir de ce PDF</button></div></div>`);
    $('#ri-new').onclick=()=>{ const ne=ensureShape(newEleve()); db.eleves.push(ne); db.currentId=ne.id; diffPdf(ne, r.values).forEach(it=>it.apply(ne)); save(); closeModal(); render(); toast('Élève créé à partir du PDF.'); };
    if ($('#ri-cur')) $('#ri-cur').onclick=()=>{ closeModal(); showDiff(cur(), r.values, file.name); };
    return;
  }
  showDiff(e, r.values, file.name);
}
function showDiff(e, values, fname){
  const items = diffPdf(e, values);
  if (db.currentId!==e.id){ db.currentId=e.id; render(); }
  if (!items.length) return toast('Aucune différence entre ce PDF et les données de l’application.');
  const cut = s => s.length>400 ? s.slice(0,400)+'…' : s;
  modal(`<div class="modal wide"><div class="modal-head"><h2>Modifications trouvées dans « ${esc(fname)} »</h2><button class="x" data-close aria-label="Fermer">×</button></div>
    <div class="modal-body"><p class="prop-note">${items.length} différence(s) avec les données de ${esc(displayName(e))}. Cochez celles à reprendre ; la version actuelle est conservée dans l’historique.</p>
    <p><button class="tool" id="df-all">Tout cocher</button> <button class="tool" id="df-none">Tout décocher</button></p>
    <ul class="difflist">${items.map((it,i)=>`<li><label class="chk"><input type="checkbox" data-di="${i}" checked> <b>${esc(it.label)}</b></label>
      <div class="diff"><div><span class="lab">Dans l’application</span><div class="before">${it.before?esc(cut(it.before)):'<em>vide</em>'}</div></div><div><span class="lab">Dans le PDF</span><div class="after">${it.after?esc(cut(it.after)):'<em>vide</em>'}</div></div></div></li>`).join('')}</ul></div>
    <div class="modal-foot"><button class="btn" data-close>Annuler</button><button class="btn primary" id="df-ok">Reprendre la sélection</button></div></div>`);
  $('#df-all').onclick=()=>document.querySelectorAll('[data-di]').forEach(c=>c.checked=true);
  $('#df-none').onclick=()=>document.querySelectorAll('[data-di]').forEach(c=>c.checked=false);
  $('#df-ok').onclick=()=>{
    const sel=[...document.querySelectorAll('[data-di]:checked')].map(c=>items[+c.dataset.di]);
    if (!sel.length) return closeModal();
    snapshot(e, `Avant réimport du PDF « ${fname} »`);
    sel.forEach(it=>it.apply(e)); touch(); closeModal(); render();
    toast(`${sel.length} modification(s) reprise(s). Version précédente dans l’historique.`);
  };
}
function openHistory(){
  const e = cur(); if (!e) return;
  modal(`<div class="modal"><div class="modal-head"><h2>Historique des versions — ${esc(displayName(e))}</h2><button class="x" data-close aria-label="Fermer">×</button></div>
    <div class="modal-body">${e.history.length?`<ul class="hist">${e.history.map((h,i)=>`<li><span><b>${new Date(h.at).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</b> — ${esc(h.label)}</span><button class="btn small" data-hi="${i}">Restaurer</button></li>`).join('')}</ul>`:'<p class="hint">Aucune version enregistrée. Une version est conservée avant chaque insertion de proposition, acceptation de cotations, réimport de PDF ou restauration.</p>'}
    <p class="hint">Les 12 dernières versions sont conservées. Les sources et les constats ne sont pas concernés : ils ne sont jamais modifiés par une restauration.</p></div>
    <div class="modal-foot"><button class="btn" data-close>Fermer</button></div></div>`);
  document.querySelectorAll('[data-hi]').forEach(b=>b.onclick=()=>{
    const h = e.history[+b.dataset.hi];
    if (!confirm(`Restaurer la version du ${new Date(h.at).toLocaleString('fr-FR')} ? La version actuelle sera conservée dans l’historique.`)) return;
    const v = JSON.parse(JSON.stringify(h.v)); snapshot(e, 'Avant restauration'); e.v = v; touch(); closeModal(); render(); toast('Version restaurée.');
  });
}

/* Vue « copier par rubrique » pour une saisie dans le LPI. */
function lpiBlock(){
  const e = cur(); const rows=[];
  for (const r of RUB_ORDER){ for (const f of RUBS[r].fields){ const t=String(e.v[f]||'').trim(); if (t) rows.push([f,t]); } }
  if (!rows.length) return '';
  return `<h3 class="sub">Copier rubrique par rubrique (saisie dans le LPI)</h3>
    <div class="card"><p class="hint" style="margin-top:0">Si l’enseignant référent finalise le GEVA-Sco dans le Livret de parcours inclusif, chaque texte se copie ici en un clic.</p>
    <ul class="lpi">${rows.map(([f,t])=>`<li><span><b>${esc(fieldLabel(f))}</b><span class="hint"> · ${wc(t)} mots</span></span><button class="btn small" data-x="copy" data-f="${esc(f)}">Copier</button></li>`).join('')}</ul></div>`;
}

/* Points de vérification ajoutés par l'analyse. */
function analyseIssues(e){
  const out = [];
  for (const [f,a] of Object.entries(AREAS)){
    const t = String(e.v[f]||'');
    const lab = a.group ? `${a.group} › ${a.label.replace(/ — .*/,'')}` : a.label;
    if (/\(à vérifier\)|\(orthographe à vérifier\)/.test(t)) out.push({level:'w', sec:a.sec, msg:`« ${lab} » contient une marque « (à vérifier) » à résoudre avant l’export.`});
    if (/\[déduit\]/.test(t)) out.push({level:'w', sec:a.sec, msg:`« ${lab} » contient un passage marqué « [déduit] » : à confirmer ou retirer.`});
    if (REF_RE.test(t)){ REF_RE.lastIndex=0; out.push({level:'w', sec:a.sec, msg:`« ${lab} » contient encore des renvois [C…] aux constats.`}); }
    REF_RE.lastIndex=0;
  }
  const pend = Object.entries(e.drafts||{}).filter(([f,d])=>!d.done&&!d.nonAborde).length;
  if (pend) out.push({level:'a', sec:'analyse', msg:`${pend} proposition(s) de l’analyse pas encore relue(s).`});
  for (const a of (e.alerts||[])) out.push({level:'a', sec:RUBS[a.rub]?.sec||'analyse', msg:`Cohérence — ${RUBS[a.rub]?.label||a.rub} : ${a.probleme}`});
  return out;
}

/* =====================================================================
   I. Événements
   ===================================================================== */
function analyseInput(t){
  const e = cur(); if (!e) return false;
  if (t.dataset.ctx){ e.ctx[t.dataset.ctx] = t.value; touch(); return true; }
  if (t.dataset.guideText || t.dataset.guideOther){
    const [rub,id] = (t.dataset.guideText||t.dataset.guideOther).split('|');
    e.guide[rub] = e.guide[rub]||{}; e.guide[rub][t.dataset.guideOther?id+'__autre':id] = t.value; touch(); updateGuideCount(rub); return true;
  }
  return false;
}
function analyseChange(t){
  const e = cur(); if (!e) return false;
  if (t.dataset.guide){
    const [rub,id] = t.dataset.guide.split('|'); e.guide[rub]=e.guide[rub]||{};
    const set = new Set(e.guide[rub][id]||[]); t.checked ? set.add(t.value) : set.delete(t.value);
    e.guide[rub][id] = [...set]; touch(); updateGuideCount(rub); return true;
  }
  if (t.dataset.guideChoice){
    const [rub,id] = t.dataset.guideChoice.split('|'); e.guide[rub]=e.guide[rub]||{}; e.guide[rub][id]=t.value; touch(); updateGuideCount(rub); return true;
  }
  return false;
}
function updateGuideCount(rub){
  const box = document.querySelector(`[data-guidebox="${rub}"] summary span`); if (!box) return;
  const n = guideConstats(cur(), rub).length; box.textContent = `Guide de rédaction${n?` · ${n} réponse(s)`:''}`;
}
document.addEventListener('toggle', ev=>{ const d=ev.target; if (d.dataset?.guidebox){ d.open ? openGuides.add(d.dataset.guidebox) : openGuides.delete(d.dataset.guidebox); } }, true);

function analyseClick(t){
  const x = t.dataset.x; if (!x) return false;
  const e = cur(); if (!e) return true;
  const c = t.dataset.id ? e.constats.find(k=>k.id===t.dataset.id) : null;
  switch (x){
    case 'run-all': runSteps(e, STEPS.map(s=>s.id)); break;
    case 'run-step': runSteps(e, [t.dataset.step]); break;
    case 'stop': RUN.stop = true; t.disabled = true; t.textContent='Arrêt après l’appel en cours…'; break;
    case 'red-rub': runOneRub(e, t.dataset.rub, t); break;
    case 'cot-group': runCotGroup(e, t.dataset.g, t); break;
    case 'src-paste': sourceModal(e, null); break;
    case 'src-file': pickFiles('.docx,.pdf,.txt,.md', files=>importSourceFiles(files,false)); break;
    case 'src-geva': pickFiles('.pdf', files=>importSourceFiles(files,true)); break;
    case 'src-edit': sourceModal(e, e.sources.find(s=>s.id===t.dataset.id)); break;
    case 'src-del': {
      const s = e.sources.find(k=>k.id===t.dataset.id);
      const n = e.constats.filter(k=>k.src===s.id).length;
      if (!confirm(`Supprimer ${s.id} (${s.type})${n?` et ses ${n} constats`:''} ?`)) break;
      e.sources = e.sources.filter(k=>k!==s); e.constats = e.constats.filter(k=>k.src!==s.id); delete e.pipe.srcDone[s.id]; touch(); render(); break;
    }
    case 'cfilter': constatFilter = t.dataset.k; render(); break;
    case 'c-ok': c.etat='valide'; touch(); render(); break;
    case 'c-out': c.etat='ecarte'; touch(); render(); break;
    case 'c-reset': c.etat='a_verifier'; touch(); render(); break;
    case 'c-edit': constatModal(e, c); break;
    case 'c-add': constatModal(e, null); break;
    case 'c-src': showInSource(e, c); break;
    case 'draft-insert': case 'draft-append': {
      const f = t.dataset.f, d = e.drafts[f]; const txt = stripRefs(d.text);
      snapshot(e, `Avant insertion — ${AREAS[f]?.label||f}`);
      const old = String(e.v[f]||'').trim();
      e.v[f] = x==='draft-append' && old ? old+'\n'+txt : txt; d.done = true; d.insertedAt = new Date().toISOString();
      touch(); render(); toast('Texte inséré : relisez-le dans son cadre.'); break;
    }
    case 'draft-dismiss': { const d=e.drafts[t.dataset.f]; if (d) d.done=true; touch(); render(); break; }
    case 'insert-all-empty': {
      snapshot(e, 'Avant insertion groupée des propositions'); let n=0;
      for (const [f,d] of Object.entries(e.drafts)) if (!d.done && !d.nonAborde && !String(e.v[f]||'').trim()){ e.v[f]=stripRefs(d.text); d.done=true; n++; }
      touch(); render(); toast(`${n} proposition(s) insérée(s) dans des cadres vides.`); break;
    }
    case 'cot-accept': {
      snapshot(e, `Avant cotations proposées — ${GROUPS[t.dataset.g].title}`);
      GROUPS[t.dataset.g].rows.forEach(([f])=>{ if (e.cotProps[f]) e.v[f]=e.cotProps[f].val; });
      touch(); render(); toast('Cotations reprises : vérifiez-les une à une.'); break;
    }
    case 'cot-dismiss': GROUPS[t.dataset.g].rows.forEach(([f])=>delete e.cotProps[f]); touch(); render(); break;
    case 'copy': navigator.clipboard.writeText(String(e.v[t.dataset.f]||'')).then(()=>toast('Texte copié.'), ()=>toast('Copie impossible dans ce navigateur.', true)); break;
    default: return false;
  }
  return true;
}
function pickFiles(accept, cb){
  const i = document.createElement('input'); i.type='file'; i.accept=accept; i.multiple=true;
  i.onchange = ()=>{ if (i.files.length) cb([...i.files]); }; i.click();
}
