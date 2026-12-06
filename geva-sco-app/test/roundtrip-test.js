// Aller-retour : export modifiable → modification « comme l'enseignant référent » → relecture
const fs=require('fs'); const {PDFDocument, PDFName}=require('../vendor/pdf-lib.min.js');
const G=require('../geva-export.js');
const assert=require('node:assert/strict');
const tpl=fs.readFileSync(__dirname+'/../geva-sco-reexamen.pdf');
(async()=>{
 const v={'Nom-et-prenom-de-l-eleve':'DUPONT Léo','Nom-eleve':'DUPONT Léo','Lire':'C','PAI':true,'Scolarite':'#1',
   'Communication_Cadre1':'Texte initial du cadre.','Date-reunion_Jour':'12','Accessibilite-du-bati':'Partielle'};
 const bytes=await G.build(tpl,v,{flatten:false,eleveId:'abc123'});
 fs.writeFileSync(__dirname+'/rt-export.pdf',bytes);
 // Modifications par un tiers
 const d=await PDFDocument.load(bytes); const f=d.getForm();
 f.getTextField('Communication_Cadre1').setText('Texte modifié par l’enseignant référent en ESS.');
 f.getTextField('Remarques-des-professionnels').setText('Ajout en ESS : orthophonie à reprendre.');
 // décocher C, cocher B pour Lire (comme un clic dans un lecteur PDF)
 const lire=f.getField('Lire').acroField; lire.getWidgets().forEach(w=>{const on=w.getOnValue(); w.setAppearanceState(on.decodeText()==='B'?on:PDFName.of('Off'));});
 lire.dict.set(PDFName.of('V'),PDFName.of('B'));
 const pai=f.getField('PAI').acroField; pai.getWidgets()[0].setAppearanceState(PDFName.of('Off')); pai.dict.set(PDFName.of('V'),PDFName.of('Off'));
 const edited=await d.save(); fs.writeFileSync(__dirname+'/rt-edited.pdf',edited);
 const r=await G.read(edited);
 assert.equal(r.eleveId,'abc123');
 assert.equal(r.editable,true);
 assert.equal(r.values.Lire,'B');
 assert.equal(r.values.PAI,'');
 assert.equal(r.values.Scolarite,'#1');
 assert.equal(r.values.Communication_Cadre1,'Texte modifié par l’enseignant référent en ESS.');
 assert.equal(r.values['Remarques-des-professionnels'],'Ajout en ESS : orthophonie à reprendre.');
 console.log('id',r.eleveId,'editable',r.editable);
 for (const k of ['Nom-et-prenom-de-l-eleve','Lire','PAI','Scolarite','Communication_Cadre1','Remarques-des-professionnels','Accessibilite-du-bati','Ecrire']) console.log(k,'=>',JSON.stringify(r.values[k]));
 const flat=await G.build(tpl,v,{flatten:true}); const rf=await G.read(flat); console.log('flat editable',rf.editable);
 assert.equal(rf.editable,false);
 // DA after export
 const d2=await PDFDocument.load(bytes); console.log('DA', d2.getForm().getTextField('Communication_Cadre1').acroField.getWidgets()[0].getDefaultAppearance());
})().catch(e=>{console.error(e);process.exit(1)});
