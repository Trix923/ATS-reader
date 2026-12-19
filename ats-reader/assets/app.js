/* ATS Reader : simulation d'un logiciel de tri de CV.
 * Tout s'exécute dans le navigateur ; aucun fichier n'est envoyé.
 * Dépendances (CDN) : pdf.js 3.11.174 (lecture des PDF), mammoth 1.6.0 (lecture des .docx, chargé à la demande).
 */
// Ajoute le nom de colonne aux cellules des tableaux .stack (affichage mobile)
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});

(() => {
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=s=>Array.from(String(s),c=>{if(c.length>1)return c;const d=c.normalize('NFD')[0].toLowerCase();return d.length===1?d:c;}).join('');
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const B='(?<![a-z0-9+#])',A="(?![a-z0-9+#'’])";

const SAMPLE=`Camille MARTIN
Étudiante en 2e année de BUT Informatique
Recherche un stage de 10 semaines à partir d'avril 2027
camille.martin@exemple.fr · 06 00 00 00 00 · Lyon (69)
linkedin.com/in/camille-martin-exemple

MON PARCOURS
2025 – 2027 · BUT Informatique, IUT Lyon 1
2025 · Baccalauréat général, spécialités NSI et Mathématiques

PROJETS
Application de gestion de tournois · 2026
• Site web en PHP et MySQL pour inscrire des équipes et générer les matchs
• Travail en équipe de 3, versionné avec Git

COMPÉTENCES
Langages : Python, Java, PHP, SQL, HTML, CSS
Outils : Git, VS Code, Figma

LANGUES
Anglais : B2 · Espagnol : A2

CENTRES D'INTÉRÊT
Esport, jeux de stratégie, escalade`;

const PRESETS={
 dev:'Python, Java, C++, SQL, Git, Linux, JavaScript, API, UML, tests, anglais, travail en équipe',
 esport:'esport, jeu vidéo, Python, JavaScript, Unity, data, API, streaming, communauté, anglais, travail en équipe, Photoshop',
 data:'Python, SQL, PostgreSQL, Excel, data, statistiques, Power BI, pandas, anglais, visualisation'
};

const SECT=[
 ['Profil',['profil','a propos','resume','summary','objectif','presentation','infos','about']],
 ['Contact',['contact','coordonnees','infos personnelles','informations personnelles','informations','coordonnees linkedin']],
 ['Formation',['formation','formations','education','etudes','diplomes','cursus','parcours scolaire','parcours academique','formation et diplomes','diplomes et formations','formations et diplomes','diplomes et formation']],
 ['Expérience',['experience','experiences','experience professionnelle','experiences professionnelles','experiences professionnelles et associatives','experiences et engagements','parcours professionnel','stages','emplois','engagements','experiences associatives']],
 ['Projets',['projets','projet','projets personnels','projets academiques','realisations']],
 ['Compétences',['competences','competences techniques','skills','savoir faire','outils','principales competences','top skills']],
 ['Langues',['langues','languages','langue']],
 ['Certifications',['certifications','certificats','certification']],
 ['Soft skills',['softskills','soft skills','atouts','qualites','savoir etre']],
 ["Centres d'intérêt",['centres d interet','centres d interets','loisirs','interets','hobbies','activites','passions']]
];
const KEY=['Formation','Expérience','Compétences'];
const headingOf=s=>{const n=N(s).replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim();if(!n||n.length>48)return null;for(const [name,l] of SECT)if(l.includes(n))return name;return null;};

const SK=[['Python','python'],['Java','java(?!script)'],['JavaScript','javascript|js'],['TypeScript','typescript'],['C','c'],['C++','c\\+\\+'],['C#','c#'],['SQL','sql'],['PostgreSQL','postgresql|postgres'],['MySQL','mysql'],['PHP','php'],['HTML','html5?'],['CSS','css3?'],['Bootstrap','bootstrap'],['React','react'],['Node.js','node\\.?js'],['Git','git'],['GitHub','github'],['GitLab','gitlab'],['Linux','linux'],['Windows','windows'],['UML','uml'],['Tkinter','tkinter'],['Pygame','pygame'],['OpenGL','opengl'],['Unity','unity'],['Godot','godot'],['Unreal','unreal'],['Photoshop','photoshop'],['Figma','figma'],['Canva','canva'],['Excel','excel'],['Word','word'],['PowerPoint','powerpoint'],['Docker','docker'],['API','apis?'],['Kotlin','kotlin'],['Scala','scala'],['Matlab','matlab'],['Arduino','arduino'],['VS Code','vs ?code|visual studio code'],['pandas','pandas'],['Power BI','power ?bi']].map(([l,p])=>[l,new RegExp(B+'(?:'+p+')'+A,'g')]);
const LANGS=['francais','anglais','espagnol','allemand','italien','japonais','chinois','coreen','arabe','portugais','russe','neerlandais'];
const LVL=/\b(a1|a2|b1|b2|c1|c2|natif|native or bilingual|native|maternelle|courant|bilingue|toeic\s*\d{3}|notions|intermediaire|debutant|full professional|professional working|limited working|elementary|capacite professionnelle(?: complete| limitee)?|langue natale)\b/;
const DIPL=[['Baccalauréat','\\bbac\\b|baccalaureat'],['BUT / DUT','\\b(but|dut)\\b'],['BTS','\\bbts\\b'],['Licence','\\blicence\\b'],['Master','\\bmaster\\b'],['Cycle ingénieur','ingenieur'],['Classe prépa','prepa|peip|cpge|preparatoire'],['Doctorat','doctorat']];
const RX={email:/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,phone:/(?:\+33\s?|0)[1-9](?:[\s.\-]?\d{2}){4}/g,li:/linkedin\.com\/in\/[\w\-]+/gi,gh:/github\.com\/[\w\-]+/gi};

let doc=null,view='line',canvasDone=false;

function buildLines(items,pw){
 const out=[],byP={};
 items.forEach(it=>(byP[it.p]??=[]).push(it));
 Object.keys(byP).sort((a,b)=>a-b).forEach(p=>{
  let cur=null;
  byP[p].slice().sort((a,b)=>b.y-a.y||a.x-b.x).forEach(it=>{
   if(cur&&Math.abs(it.y-cur.y)<=Math.max(1.5,Math.min(it.h,cur.h)*0.45))cur.items.push(it);
   else{cur={p:+p,y:it.y,items:[it]};out.push(cur);}
  });
 });
 out.forEach(l=>{
  l.items.sort((a,b)=>a.x-b.x);let t='',mix=false;
  l.items.forEach((it,k)=>{
   if(k){const pr=l.items[k-1],gap=it.x-(pr.x+pr.w);
    if(gap>pw*0.1){mix=true;t+='     ';}
    else if(gap>pr.h*0.15&&!/\s$/.test(t)&&!/^\s/.test(it.s))t+=' ';}
   t+=it.s;
  });
  l.t=t.replace(/\s+$/,'');l.mix=mix;l.side=l.items[0].x<pw*0.3?'L':'R';
 });
 const res=out.filter(l=>l.t.trim());
 if(pw>1){const nL=res.filter(l=>l.side==='L').length,nR=res.length-nL;
  if(nL>=4&&nR>=4){let alt=0;res.forEach((l,i)=>{if(i&&l.p===res[i-1].p&&l.side!==res[i-1].side)alt++;});
   if(alt>=4)res.forEach((l,i)=>{if(i&&l.p===res[i-1].p&&l.side!==res[i-1].side)l.mix=true;});}}
 return res;
}
function streamText(items){
 let t='';
 items.forEach((it,k)=>{const nx=items[k+1];t+=it.s;
  if(!nx)return;
  if(it.eol||nx.p!==it.p||Math.abs(nx.y-it.y)>it.h*0.5)t+='\n';
  else if(!/\s$/.test(it.s)&&!/^\s/.test(nx.s)&&nx.x-(it.x+it.w)>it.h*0.15)t+=' ';
 });
 return t;
}

function fromText(txt){
 const ls=txt.replace(/\r/g,'').split('\n');
 const items=ls.map((s,i)=>({s,x:0,y:-i,w:0,h:1,p:1,eol:true}));
 const lines=ls.map((s,i)=>({p:1,y:-i,t:s,mix:false,items:[items[i]]}));
 return {mode:'text',items,lines,stream:txt,pages:1,pw:1,raw:txt};
}

async function fromPdf(file){
 if(!window.pdfjsLib)throw new Error('lib');
 pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
 const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
 const items=[];let first=null,vp1=null;
 for(let p=1;p<=pdf.numPages;p++){
  const page=await pdf.getPage(p);
  if(p===1){first=page;vp1=page.getViewport({scale:1});}
  const tc=await page.getTextContent();
  tc.items.forEach(it=>{
   if(!('str' in it))return;
   const tr=it.transform,h=Math.hypot(tr[2],tr[3])||Math.abs(tr[3])||10;
   if(!it.str.trim()){if(it.hasEOL&&items.length)items[items.length-1].eol=true;return;}
   items.push({s:it.str,x:tr[4],y:tr[5],w:it.width,h,p,eol:it.hasEOL});
  });
 }
 const pw=vp1.width;
 return {mode:'pdf',items,lines:buildLines(items,pw),stream:streamText(items),pages:pdf.numPages,pw,page:first,vp:vp1,name:file.name};
}

function kwList(){return $('kw').value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean).filter((v,i,a)=>a.findIndex(x=>N(x)===N(v))===i);}
function kwRe(k){const n=N(k);return new RegExp(B+reEsc(n).replace(/\s+/g,'[\\s-]+')+A,'g');}
const hits=(t,re)=>{re.lastIndex=0;const r=[];let m;while((m=re.exec(t))){if(!m[0].length){re.lastIndex++;continue;}r.push([m.index,m.index+m[0].length]);}return r;};

function analyze(d){
 const T=d.stream+'\n'+d.lines.map(l=>l.t).join('\n');
 const NT=N(T);
 const f={};
 f.email=(T.match(RX.email)||[])[0]||'';
 f.phone=(T.match(RX.phone)||[])[0]||'';
 f.li=(T.match(RX.li)||[])[0]||'';
 f.gh=(T.match(RX.gh)||[])[0]||'';
 const anchor=Math.max(T.indexOf(f.email),T.indexOf(f.phone));
 const cands=[...T.matchAll(/([A-ZÀ-Ý][A-Za-zÀ-ÿ'’\-]+(?:[ \-](?:[A-ZÀ-Ý][A-Za-zÀ-ÿ'’\-]+|sur|sous|en|le|la|les|de|du)){0,2})\s*\((\d{2}|2A|2B)\)/g),...T.matchAll(/\b\d{5}\s+[A-ZÀ-Ý][A-Za-zÀ-ÿ'’\-]+/g)].filter(m=>anchor<0||Math.abs(m.index-anchor)<300).sort((a,b)=>Math.abs(a.index-anchor)-Math.abs(b.index-anchor));
 f.city=cands.length?cands[0][0].trim():'';
 f.permis=/permis\s*b\b/.test(NT);
 // name
 let name='';
 if(d.mode==='pdf'){
  const p1=d.lines.filter(l=>l.p===1);let best=null;
  p1.forEach(l=>l.items.forEach(it=>{if(/[a-zA-ZÀ-ÿ]/.test(it.s)&&!/[@\d]/.test(it.s)&&(!best||it.h>best.it.h))best={it,l};}));
  if(best)f._nl=d.lines.indexOf(best.l);
  if(best)name=best.l.items.filter(it=>it.h>=best.it.h*0.9).map(it=>it.s).join(' ').replace(/\s+/g,' ').trim();
 }else{
  const l=d.lines.find(l=>l.t.trim());name=l?l.t.trim():'';f._nl=d.lines.indexOf(l);
 }
 if(name.split(/\s+/).length>5||/[@\d]/.test(name))name='';
 f.name=name;
 // sections
 const secs=[];
 const src=d.mode==='pdf'?d.items:d.items;
 src.forEach(it=>{const h=headingOf(it.s);if(h&&!secs.find(s=>s.name===h))secs.push({name:h,raw:it.s.trim()});it.head=h;});
 f.secs=secs;
 f.skills=SK.filter(([l,re])=>hits(NT,re).length).map(([l])=>l);
 f.langs=[];
 LANGS.forEach(L=>{const i=NT.search(new RegExp('\\b'+L+'\\b'));if(i>=0){const m=NT.slice(i,i+40).match(LVL);f.langs.push(m?(L==='francais'?'Français':cap(L))+' ('+m[1].toUpperCase().replace('MATERNELLE','langue maternelle').replace('NATIF','langue maternelle')+')':(L==='francais'?'Français':cap(L))+' (niveau non lu)');}});
 f.dipl=DIPL.filter(([l,p])=>new RegExp(p).test(NT)).map(([l])=>l);
 const ys=(T.match(/\b(19[89]\d|20[0-3]\d)\b/g)||[]).map(Number);
 f.years=ys.length?[Math.min(...ys),Math.max(...ys)]:null;
 f.chars=d.stream.replace(/\s/g,'').length;
 f.mixed=d.lines.filter(l=>l.mix);
 if(d.mode==='pdf'){
  let tot=0,small=0;d.items.forEach(it=>{const n=it.s.replace(/\s/g,'').length;tot+=n;if(it.h<7.5)small+=n;});
  f.smallShare=tot?small/tot:0;
 }
 // keywords
 const kws=kwList();
 f.kwFound=kws.filter(k=>hits(NT,kwRe(k)).length);
 f.kwMiss=kws.filter(k=>!f.kwFound.includes(k));
 f.kwTotal=kws.length;
 // score
 const sText=f.chars>=200?20:f.chars>=50?10:0;
 const sContact=(f.email?8:0)+(f.phone?6:0)+(f.li?3:0)+(f.city?3:0);
 const sSec=KEY.reduce((a,k)=>a+(secs.find(s=>s.name===k)?(k==='Compétences'?6:7):0),0);
 const sKw=f.kwTotal?Math.round(40*f.kwFound.length/f.kwTotal):0;
 f.parts=[['Texte lisible',sText,20],['Coordonnées',sContact,20],['Sections clés',sSec,20],["Mots-clés de l'offre",sKw,40]];
 f.score=f.chars<50?Math.min(10,sText+sContact+sSec+sKw):sText+sContact+sSec+sKw;
 return f;
}
const cap=s=>s[0].toUpperCase()+s.slice(1);

function classify(s,kwRes){
 const n=N(s);
 if(headingOf(s))return 'h';
 for(const k of ['email','phone','li','gh']){RX[k].lastIndex=0;if(RX[k].test(s))return 'c';}
 if(kwRes.some(re=>hits(n,re).length))return 'k';
 return '';
}
function markLine(s,kwRes){
 const n=N(s);const r=[];
 for(const k of ['email','phone','li','gh'])hits(s,new RegExp(RX[k].source,'gi')).forEach(([a,b])=>r.push([a,b,'c']));
 kwRes.forEach(re=>hits(n,re).forEach(([a,b])=>r.push([a,b,'k'])));
 r.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);
 let out='',i=0;
 r.forEach(([a,b,c])=>{if(a<i)return;out+=esc(s.slice(i,a))+'<mark class="'+c+'">'+esc(s.slice(a,b))+'</mark>';i=b;});
 return out+esc(s.slice(i));
}

async function drawPaper(){
 const P=$('paper');const d=doc;
 const kwRes=[...SK.map(x=>x[1]),...kwList().map(kwRe)];
 if(d.mode==='text'){
  P.innerHTML='<div class="txtpaper">'+d.lines.map(l=>'<div class="'+(headingOf(l.t)?'h':'')+'">'+markLine(l.t,kwRes)+'</div>').join('')+'</div>';
  $('cap').textContent='Texte collé : pas de mise en page à analyser.';
  return;
 }
 if(!canvasDone){
  P.innerHTML='<canvas id="cv"></canvas><div class="ov" id="ov"></div>';
  const c=$('cv'),w=Math.min(P.clientWidth||600,900),dpr=Math.min(window.devicePixelRatio||1,2);
  const vp=d.page.getViewport({scale:w*dpr/d.vp.width});
  c.width=vp.width;c.height=vp.height;
  await d.page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  canvasDone=true;
 }
 const vw=d.vp.width,vh=d.vp.height;
 $('ov').innerHTML=d.items.filter(it=>it.p===1).map(it=>{const c=classify(it.s,kwRes);if(!c)return'';const [x,y]=d.vp.convertToViewportPoint(it.x,it.y);
  return '<span class="'+c+'" style="left:'+(x/vw*100)+'%;top:'+((y-it.h*0.95)/vh*100)+'%;width:'+(Math.max(it.w,2)/vw*100)+'%;height:'+(it.h*1.2/vh*100)+'%"></span>';}).join('');
 $('cap').textContent=(d.name?d.name+' · ':'')+'page 1'+(d.pages>1?' sur '+d.pages:'')+(d.pages>1?' (le texte de toutes les pages est analysé)':'');
}

function render(){
 if(!doc)return;
 const f=analyze(doc);
 $('score').innerHTML=f.score+'<small>/100</small>';
 $('verdict').textContent=f.chars<50?'Le robot ne voit presque aucun texte : ce CV est sans doute une image.':f.score>=75?'Bien lu par le robot : il retrouve l\'essentiel de ton profil.':f.score>=50?'Lisible, mais le robot passe à côté de plusieurs éléments.':'Risque d\'être écarté : le robot rate trop d\'informations.';
 $('bars').innerHTML=f.parts.map(([l,v,m])=>'<div class="bar"><b>'+l+'</b><div class="track"><i style="width:'+(v/m*100)+'%"></i></div><em>'+v+'/'+m+'</em></div>').join('');
 const C=[];
 C.push(f.chars<50?['bad','Aucun texte lisible','Le PDF contient sans doute une image du CV. Exporte-le à nouveau en PDF avec du texte sélectionnable.']:['ok','Texte lisible',f.chars.toLocaleString('fr-FR')+' caractères extraits.']);
 C.push(f.email?['ok','E-mail trouvé',f.email]:['bad','E-mail introuvable','Écris-le en toutes lettres, pas dans une image ou une icône seule.']);
 C.push(f.phone?['ok','Téléphone trouvé',f.phone]:['bad','Téléphone introuvable','Format conseillé : 06 12 34 56 78 ou +33 6 12 34 56 78.']);
 const miss=KEY.filter(k=>!f.secs.find(s=>s.name===k));
 C.push(!miss.length?['ok','Sections clés reconnues','Formation, Expérience et Compétences sont identifiées.']:[miss.length>1?'bad':'warn','Section'+(miss.length>1?'s':'')+' non reconnue'+(miss.length>1?'s':'')+' : '+miss.join(', '),'Utilise des titres standard (« Formation », « Expériences », « Compétences »). Un titre comme « Mon parcours » n\'est pas compris.']);
 if(doc.mode==='pdf'){
  C.push(f.mixed.length>=3?['warn','Colonnes lues dans le désordre ('+f.mixed.length+' sauts)','Lu ligne par ligne, le texte de la bande latérale s\'intercale avec celui de la colonne principale : un titre peut se retrouver séparé de son contenu. Voir le texte brut plus bas.']:['ok','Ordre de lecture correct','Peu ou pas de lignes mélangées entre colonnes.']);
  if(f.smallShare>0.15)C.push(['warn','Texte très petit',Math.round(f.smallShare*100)+' % du texte fait moins de 7,5 pt.']);
  if(doc.pages>1)C.push(['warn',doc.pages+' pages','Pour un stage, une page suffit en général.']);
 }
 C.push(f.kwTotal?[f.kwFound.length/f.kwTotal>=0.5?'ok':'warn',f.kwFound.length+' mots-clés sur '+f.kwTotal,f.kwMiss.length?'Manquants : '+f.kwMiss.slice(0,6).join(', ')+(f.kwMiss.length>6?'…':''):'Tous les mots-clés de l\'offre sont présents.']:['warn','Aucun mot-clé d\'offre','Ajoute les mots-clés d\'une annonce plus bas.']);
 $('check').innerHTML=C.map(([c,t,d])=>'<li class="'+c+'"><div><strong>'+esc(t)+'</strong><span>'+esc(d)+'</span></div></li>').join('');
 const F=[
  ['Nom',f.name],
  ['E-mail',f.email],
  ['Téléphone',f.phone],
  ['Ville',f.city],
  ['LinkedIn',f.li],
  ['GitHub',f.gh],
  ['Permis B',f.permis?'Oui':''],
  ['Diplômes',f.dipl.join(', ')],
  ['Années citées',f.years?f.years[0]+(f.years[1]!==f.years[0]?' – '+f.years[1]:''):''],
  ['Sections',f.secs.map(s=>s.name+(N(s.raw).replace(/[^a-z]/g,'')!==N(s.name).replace(/[^a-z]/g,'')?' (« '+s.raw.replace(/[-–—_=*·•:]{2,}/g,'').trim()+' »)':'')).join(', ')],
  ['Compétences',f.skills.join(', ')],
  ['Langues',f.langs.join(', ')]
 ];
 $('fiche').innerHTML=F.map(([k,v])=>'<tr><td>'+k+'</td><td>'+(v?esc(v):'<span style="color:var(--mute)">—</span>')+'</td><td><span class="st '+(v?'y':'n')+'">'+(v?'Trouvé':'Non trouvé')+'</span></td></tr>').join('');
 $('kwpct').textContent=(f.kwTotal?Math.round(100*f.kwFound.length/f.kwTotal):0)+' %';
 $('kwcount').textContent=f.kwFound.length+' sur '+f.kwTotal+' mots-clés retrouvés (accents et majuscules ignorés).';
 $('found').innerHTML=f.kwFound.map(k=>'<span class="chip">'+esc(k)+'</span>').join('')||'<span class="cap">Aucun pour l\'instant.</span>';
 $('miss').innerHTML=f.kwMiss.map(k=>'<span class="chip miss">'+esc(k)+'</span>').join('')||'<span class="cap">Aucun.</span>';
 lastCv=f;renderLi();
 drawRaw();
 drawPaper().catch(e=>{$('cap').textContent='Aperçu impossible : '+e.message;});
}
function drawRaw(){
 if(!doc)return;
 const ls=view==='line'?doc.lines:doc.stream.split('\n').map(t=>({t,mix:false}));
 $('raw').innerHTML=ls.map(l=>'<div'+(l.mix?' class="mix" title="Saut d&#39;une colonne à l&#39;autre"':'')+'>'+esc(l.t)+'</div>').join('');
}

const LI_SAMPLE=`Camille Martin
Étudiante en BUT Informatique | Développement web
Lyon, Auvergne-Rhône-Alpes, France
Coordonnées
www.linkedin.com/in/camille-martin-4b2a19c7 (LinkedIn)
Principales compétences
PHP
MySQL
Travail d'équipe
Langues
Anglais (Professional Working Proficiency)
Formation
IUT Lyon 1
BUT Informatique · (2025 - 2027)
Expérience
Centre de loisirs
Animatrice
juillet 2025 - août 2025 (2 mois)`;

let li=null,liDemo=false,lastCv=null,liF=null,sampleFn=null,aiBusy=false;
const MAMMOTH='https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js';
function loadMammoth(){
 if(window.mammoth)return Promise.resolve(window.mammoth);
 return new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src=MAMMOTH;sc.onload=()=>window.mammoth?ok(window.mammoth):ko(new Error('lecteur Word indisponible'));sc.onerror=()=>ko(new Error('lecteur Word indisponible'));document.head.appendChild(sc);});
}
function clearLi(){li=null;liDemo=false;$('listatus').textContent='';}
const chips=(a,c)=>a.length?a.map(k=>'<span class="chip'+(c?' '+c:'')+'">'+esc(k)+'</span>').join(''):'<span class="cap">Aucune.</span>';

function cvTitleLine(){
 if(!doc||!lastCv)return '';
 const i=lastCv._nl;const ls=doc.lines;
 for(let k=(i>=0?i+1:0);k<Math.min(ls.length,(i>=0?i:0)+6);k++){const t=ls[k].t.replace(/\s{2,}.*$/,'').trim();if(/etudiant|ingenieur|developpeu|stagiaire|alternan|informati|but |licence|master/.test(N(t)))return t;}
 return '';
}
function cvGoalLine(){
 if(!doc)return '';
 const l=doc.lines.slice(0,14).map(l=>l.t.replace(/\s{2,}.*$/,'').trim()).find(t=>/recherche|stage|alternance/.test(N(t))&&t.length<90);
 return l||'';
}
function suggestHeadline(){
 const f=lastCv;if(!f)return '';
 let title=cvTitleLine()||'Étudiant en informatique';
 const kwHit=f.kwFound.filter(k=>f.skills.some(s=>N(s)===N(k)));
 const sk=[...new Set([...kwHit,...f.skills])].slice(0,3);
 let goal=cvGoalLine().replace(/^recherche\s+/i,'Recherche ').replace(/\s*avec possibilit.*$/i,'');
 let h=[title,sk.join(' · '),goal].filter(Boolean).join(' | ');
 if(h.length>220)h=[title,sk.join(' · ')].filter(Boolean).join(' | ');
 return h.slice(0,220);
}
function liHeadline(d,f){
 const ls=d.lines,i=f._nl;
 if(i==null||i<0)return '';
 const base=ls[i];const out=[];
 for(let k=i+1;k<ls.length&&out.length<2;k++){
  const l=ls[k];if(l.p!==base.p)break;
  if(d.mode==='pdf'&&l.side!==base.side)continue;
  const t=l.t.trim();if(!t)continue;
  if(headingOf(t)||/france|belgique|suisse|canada|region|ile-de-france/.test(N(t)))break;
  out.push(t);if(d.mode!=='pdf')break;
 }
 return out.join(' ');
}
function renderLi(){
 const f=lastCv;if(!f)return;
 const cvSk=f.skills;
 $('headline').textContent=suggestHeadline();
 $('hlcount').textContent=$('headline').textContent.length+' / 220 caractères';
 if(!li){
  liF=null;
  $('liscore').textContent='–';
  $('liverdict').textContent='En attente de ton profil LinkedIn';
  $('licheck').innerHTML='<li class="warn"><div><strong>Aucun profil importé</strong><span>Exporte ton profil en PDF (étapes à gauche) et dépose-le ici pour comparer.</span></div></li>';
  $('both').innerHTML='<span class="cap">Importe ton profil pour comparer.</span>';$('cvonly').innerHTML=chips(cvSk,'b');$('lionly').innerHTML='<span class="cap">—</span>';
  $('toadd').innerHTML=chips([...new Set([...cvSk,...f.kwFound])]);
  return;
 }
 const g=analyze(li);liF=g;
 const T=N(li.stream);
 const head=liHeadline(li,g);
 const slug=((li.stream.match(/linkedin\.com\/in\/([\w\-%]+)/i)||[])[1])||'';
 const rand=/-[0-9a-f]{6,}$/i.test(slug)||(slug.replace(/\D/g,'').length>=4);
 const liSk=g.skills;
 const both=cvSk.filter(s=>liSk.includes(s)),cvOnly=cvSk.filter(s=>!liSk.includes(s)),liOnly=liSk.filter(s=>!cvSk.includes(s));
 const kwOnHead=lastCv.kwFound.filter(k=>hits(N(head),kwRe(k)).length).concat(SK.filter(([l,re])=>hits(N(head),re).length).map(x=>x[0]));
 const has=n=>g.secs.some(s=>s.name===n);
 const C=[];let sc=0;
 if(!slug){C.push(['warn','URL du profil non trouvée','Elle apparaît normalement sous « Coordonnées » dans l\'export PDF.']);}
 else if(rand){C.push(['bad','URL non personnalisée','linkedin.com/in/'+slug+' : dans LinkedIn, « Modifier le profil public et l\'URL » pour obtenir une adresse propre à mettre sur ton CV.']);}
 else{sc+=15;C.push(['ok','URL personnalisée','linkedin.com/in/'+slug]);}
 if(!head){C.push(['bad','Titre introuvable','Le titre sous ton nom est le premier texte lu par les recruteurs.']);}
 else{sc+=10;if(kwOnHead.length){sc+=10;C.push(['ok','Titre avec mots-clés','« '+head+' »']);}else C.push(['warn','Titre sans mot-clé','« '+head+' » : ajoute ton domaine et 2 ou 3 compétences recherchées.']);}
 if(has('Profil')){sc+=15;C.push(['ok','Section « Infos » remplie','Elle est indexée par la recherche LinkedIn.']);}else C.push(['bad','Section « Infos » vide','Quelques phrases avec tes mots-clés : c\'est ce que la recherche des recruteurs lit en plus de ton titre.']);
 if(has('Expérience')){sc+=10;C.push(['ok','Expérience renseignée','']);}else C.push(['warn','Aucune expérience','Ajoute tes projets ou engagements, même associatifs.']);
 if(has('Formation')){sc+=10;C.push(['ok','Formation renseignée','']);}else C.push(['bad','Formation absente','Ajoute ton école et tes dates.']);
 const skPts=(has('Compétences')?7:0)+(liSk.length>=3?8:Math.round(liSk.length*8/3));sc+=skPts;
 C.push([skPts>=12?'ok':'warn',liSk.length+' compétence'+(liSk.length>1?'s':'')+' technique'+(liSk.length>1?'s':'')+' repérée'+(liSk.length>1?'s':''),liSk.length?liSk.join(', '):'Ajoute tes langages et outils dans la section Compétences.']);
 if(g.langs.length){sc+=5;}
 C.push([g.langs.length?'ok':'warn',g.langs.length?'Langues renseignées':'Langues absentes',g.langs.join(', ')||'Ajoute au moins ton niveau d\'anglais.']);
 const coh=cvSk.length?both.length/cvSk.length:1;sc+=Math.round(10*Math.min(1,coh/0.6));
 C.push([coh>=0.6?'ok':'warn','Cohérence avec ton CV : '+Math.round(coh*100)+' %',cvOnly.length?'Présentes sur ton CV mais pas sur LinkedIn : '+cvOnly.slice(0,8).join(', '):'Toutes les compétences de ton CV sont aussi sur ton profil.']);
 const a=N(f.name||'').replace(/[^a-z]/g,''),b=N(g.name||'').replace(/[^a-z]/g,'');
 if(a&&b&&a!==b&&!a.includes(b)&&!b.includes(a))C.push(['warn','Nom différent','CV : « '+f.name+' » · LinkedIn : « '+g.name+' ». Le recruteur doit pouvoir faire le lien.']);
 sc=Math.min(100,sc);
 $('liscore').innerHTML=sc+'<small>/100</small>';
 $('liverdict').textContent=sc>=75?'Profil complet et cohérent avec ton CV.':sc>=50?'Profil correct, mais il manque des éléments que les recruteurs cherchent.':'Profil incomplet : les recruteurs risquent de ne pas te trouver.';
 $('licheck').innerHTML=C.map(([c,t,d])=>'<li class="'+c+'"><div><strong>'+esc(t)+'</strong>'+(d?'<span>'+esc(d)+'</span>':'')+'</div></li>').join('');
 $('both').innerHTML=chips(both);$('cvonly').innerHTML=chips(cvOnly,'b');$('lionly').innerHTML=chips(liOnly,'miss');
 const add=[...new Set([...cvOnly,...lastCv.kwFound.filter(k=>!hits(T,kwRe(k)).length)])];
 $('toadd').innerHTML=chips(add);
}
async function openLi(file){
 if(!file)return;
 if(!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){$('listatus').textContent='LinkedIn exporte ton profil en PDF : dépose ce fichier.';return;}
 $('listatus').textContent='Lecture du profil…';
 try{li=await fromPdf(file);liDemo=false;renderLi();$('listatus').textContent='Profil analysé : '+file.name;}
 catch(e){$('listatus').textContent='Impossible de lire ce PDF ('+e.message+').';}
}
async function runAi(){
 if(!sampleFn||aiBusy||!doc)return;
 aiBusy=true;const btn=$('aibtn');btn.disabled=true;btn.textContent='Rédaction en cours…';
 const out=$('aiout');out.innerHTML='<p class="cap">Claude lit ton CV…</p>';
 const cv=(doc.stream||'').slice(0,7000);
 const prompt='Tu es un expert du recrutement tech en France. À partir du CV ci-dessous et des mots-clés de l\'offre visée, rédige en français des éléments de profil LinkedIn. N\'invente aucun fait : utilise seulement ce qui figure dans le CV. Écris la section Infos à la première personne.\n\n'
 +'Réponds uniquement en JSON avec ces clés :\n- "titre" : titre LinkedIn de 220 caractères maximum (poste ou statut, domaine, 2 à 3 compétences clés, objectif)\n- "infos" : section « Infos » de 120 à 180 mots, sobre, qui reprend naturellement les mots-clés pertinents\n- "competences" : tableau de 10 compétences présentes dans le CV, les plus utiles pour l\'offre en premier\n- "conseils" : tableau de 3 conseils courts et concrets pour améliorer le profil\n\n'
 +'Mots-clés de l\'offre : '+kwList().join(', ')+'\n\nCV (entre les lignes de tirets) :\n-----\n'+cv+'\n-----';
 try{
  const r=await sampleFn.json(prompt,{modelTier:'default'});
  const titre=String(r?.titre||'').slice(0,220),infos=String(r?.infos||''),comp=Array.isArray(r?.competences)?r.competences.map(String).slice(0,10):[],cons=Array.isArray(r?.conseils)?r.conseils.map(String).slice(0,3):[];
  out.innerHTML='<div class="box"><p class="label">Titre</p><p id="ai-t"></p><button type="button" data-cp="ai-t">Copier</button></div>'
   +'<div class="box"><p class="label">Section « Infos »</p><p id="ai-i"></p><button type="button" data-cp="ai-i">Copier</button></div>'
   +'<div class="box"><p class="label">Compétences</p><div class="chips">'+chips(comp)+'</div></div>'
   +(cons.length?'<div class="box"><p class="label">Conseils</p><ul id="ai-c" style="margin:6px 0 0;padding-left:1.2em"></ul></div>':'');
  $('ai-t').textContent=titre;$('ai-i').textContent=infos;
  if(cons.length)$('ai-c').innerHTML=cons.map(c=>'<li>'+esc(c)+'</li>').join('');
  out.querySelectorAll('[data-cp]').forEach(b=>b.addEventListener('click',()=>copyText($(b.dataset.cp).textContent,b)));
 }catch(e){
  if(e&&e.code==='not_granted'){$('aibox').hidden=true;}
  else out.innerHTML='<p class="err">'+esc(e&&e.code==='rate_limited'?'Limite atteinte : réessaie dans quelques minutes.':'La rédaction a échoué ('+((e&&e.message)||e)+').')+'</p>';
 }
 aiBusy=false;btn.disabled=false;btn.textContent='Rédiger à nouveau';
}
async function copyText(t,b){const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copié';}catch(e){b.textContent='Copie refusée';}setTimeout(()=>b.textContent=o,1600);}

function status(t){$('status').textContent=t;}
async function openFile(file){
 if(!file)return;
 const isDocx=/\.docx$/i.test(file.name)||/wordprocessingml/.test(file.type);
 if(!isDocx&&!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){status('Formats lus : PDF et Word (.docx). Pour un autre format, colle le texte.');return;}
 if(isDocx){status('Lecture du fichier Word…');
  try{const m=await loadMammoth();const r=await m.extractRawText({arrayBuffer:await file.arrayBuffer()});if(liDemo)clearLi();doc=fromText(r.value.replace(/\n{3,}/g,'\n\n'));doc.name=file.name;canvasDone=false;render();$('cap').textContent=file.name+' · fichier Word : seul le texte est analysé, pas la mise en page.';status('Analyse terminée : '+file.name);document.getElementById('analyse').scrollIntoView();}
  catch(e){status('Impossible de lire ce fichier Word ('+(e.message||e)+').');}
  return;}
 status('Lecture du PDF…');
 try{doc=await fromPdf(file);if(liDemo)clearLi();canvasDone=false;render();status('Analyse terminée : '+file.name);document.getElementById('analyse').scrollIntoView();}
 catch(e){status(e.message==='lib'?'Le lecteur PDF ne s\'est pas chargé. Colle le texte du CV à la place.':/password/i.test(e.name+e.message)?'Ce PDF est protégé par un mot de passe.':'Impossible de lire ce PDF ('+e.message+').');}
}
function loadText(t,label,keepLi){if(!keepLi&&liDemo)clearLi();doc=fromText(t);canvasDone=false;render();status(label||'');}

$('file').addEventListener('change',e=>openFile(e.target.files[0]));
$('demo').addEventListener('click',()=>{li=fromText(LI_SAMPLE);liDemo=true;loadText(SAMPLE,'Exemple fictif chargé.',true);document.getElementById('analyse').scrollIntoView();});
$('dropzone').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click();}});
$('go').addEventListener('click',()=>{const t=$('paste').value.trim();if(t){loadText(t,'Texte collé analysé.');document.getElementById('analyse').scrollIntoView();}});
let tm;$('kw').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(render,250);});
$('preset').addEventListener('change',e=>{if(PRESETS[e.target.value]){$('kw').value=PRESETS[e.target.value];render();}});
const setView=v=>{view=v;$('v-line').setAttribute('aria-pressed',v==='line');$('v-stream').setAttribute('aria-pressed',v==='stream');drawRaw();};
$('v-line').addEventListener('click',()=>setView('line'));
$('v-stream').addEventListener('click',()=>setView('stream'));
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText([...$('raw').children].map(d=>d.textContent).join('\n'));$('copy').textContent='Copié';}catch(e){$('copy').textContent='Copie refusée';}setTimeout(()=>$('copy').textContent='Copier le texte',1600);});
let dc=0;
addEventListener('dragenter',e=>{e.preventDefault();dc++;document.body.classList.add('drag');});
addEventListener('dragleave',()=>{if(--dc<=0){dc=0;document.body.classList.remove('drag');}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dc=0;document.body.classList.remove('drag');openFile(e.dataTransfer.files[0]);});
let rt;const ro=new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(()=>{if(doc&&doc.mode==='pdf'){canvasDone=false;drawPaper().catch(()=>{});}},300);});ro.observe($('paper'));

$('lifile').addEventListener('change',e=>openLi(e.target.files[0]));
$('lidrop').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('lifile').click();}});
$('ligo').addEventListener('click',()=>{const t=$('lipaste').value.trim();if(t){li=fromText(t);liDemo=false;renderLi();$('listatus').textContent='Texte du profil analysé.';}});
$('lidrop').addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();dc=0;document.body.classList.remove('drag');openLi(e.dataTransfer.files[0]);});
$('cphl').addEventListener('click',e=>copyText($('headline').textContent,e.currentTarget));
$('cpsk').addEventListener('click',e=>copyText([...$('toadd').querySelectorAll('.chip')].map(c=>c.textContent).join(', '),e.currentTarget));
$('aibtn').addEventListener('click',runAi);
try{window.claude?.use?.('sample').then(fn=>{if(fn){sampleFn=fn;$('aibox').hidden=false;}}).catch(()=>{});}catch(e){}
$('kw').value=PRESETS.dev;
li=fromText(LI_SAMPLE);liDemo=true;
loadText(SAMPLE,'',true);$('cap').textContent='Exemple fictif affiché en attendant ton CV.';

})();
