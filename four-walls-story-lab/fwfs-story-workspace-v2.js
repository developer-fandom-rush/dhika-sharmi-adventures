/* FWFS Story Lab v2: one canonical reading surface, separate director-planning surface.
   Manuscripts are fetched unmodified; all part/scene grouping is presentation only. */
(()=>{"use strict";
const PACK="./fwfs-written-reading-pack-01-08-12.json";
const ids=Array.from({length:15},(_,i)=>"EP"+String(i+1).padStart(2,"0"));
const focusAnkitaDraft=new URLSearchParams(location.search).get("draft")==="ep06-ankita";
const ankitaDraftUrl="?draft=ep06-ankita#fwfs-director-planning";
const focusShivaniPlot=new URLSearchParams(location.search).get("plot")==="ep06-shivani";
const shivaniPlotUrl="?plot=ep06-shivani#fwfs-director-planning";
const state={ep:"EP01",part:0,scene:0,pack:null,plans:null,ep06Addendum:null,originalShivani:null,shivaniRevision:null,shivaniVersion:"revised",planEp:"EP01",showIds:false,font:17,ticket:0};
const $=id=>document.getElementById(id);
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n};
const two=n=>String(n).padStart(2,"0");
function chunks(arr,size=3){const out=[];for(let i=0;i<arr.length;i+=size)out.push(arr.slice(i,i+size));return out}
function getParts(ep){return chunks(state.pack?.episodes?.[ep]?.sections||[],3)}
const EP07_SOURCE="../data/stories/e03_shivani_part1_tuesday_night_revised_reader.md";
async function loadEP07Slots(){
 const [plan,raw]=await Promise.all([fetchJSON("./fwfs-ep07-scenes-director-lock-v2.json"),fetchText(EP07_SOURCE)]);
 if(plan.scenes?.length!==11)throw Error("EP07 expected 11 planned scene records");
 const found=[...raw.matchAll(/^(\d{3})[ \t]+([^\r\n]*)/gm)].map(m=>({id:m[1],text:m[2]}));
 if(found.length!==22||found[0].id!=="001"||found[21].id!=="022")throw Error("EP07 existing Shivani passage source lines 001–022 cannot be verified");
 const ranges={"07.03":[1,18],"07.05":[19,22]};
 return {status:"PARTIAL_WORKING_SOURCE_2_OF_11",date:"Tue 20 Oct → Wed 21 Oct",scenesTotal:11,sourceExcerptCount:2,
 sections:plan.scenes.map(scene=>{
   const range=ranges[scene.id],written=Boolean(range);
   return {label:scene.id+" · "+scene.people+" · "+scene.time,sceneId:scene.id,
     status:written?"REVISED_WORKING_SOURCE_NOT_FULLY_CANON_APPROVED":"PLOT_ONLY",
     sourceStatus:written?"WORKING_SOURCE":"PLOT_ONLY",
     originalPart:written?"Shivani original source (previous E03 numbering) · "+range[0]+"–"+range[1]:"Director-locked plot scene only",
     source:written?EP07_SOURCE:null,
     originalRaw:written?raw.split(/\r?\n/).filter(l=>{const m=/^(\d{3})\s/.exec(l);return m&&Number(m[1])>=range[0]&&Number(m[1])<=range[1]}).join("\n"):null,
     blocks:written?found.slice(range[0]-1,range[1]).map(x=>({id:x.id,text:x.text})):null
   };
 })};
}
async function fetchText(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error(path+" HTTP "+r.status);return r.text()}
function enrichSavedScenes(pack){
 const ep8=pack.episodes.EP08;
 if(ep8?.sections?.length!==15||pack.episodes.EP12?.sections?.length!==12)throw Error("EP08/EP12 source scene coverage incomplete");
 ep8.sections.forEach((section,i)=>{
  const parsed=new DOMParser().parseFromString(section.originalHtml,"text/html");
  section.displayTitle=parsed.querySelector("h2")?.textContent?.trim()||"Scene "+two(i+1);
  section.sourceStatus=i===0?"RECONSTRUCTED_FROM_APPROVED_BEATS":"SAVED_WRITTEN_SOURCE";
  section.originalSceneId=section.label;
 });
 pack.episodes.EP12.sections.forEach(section=>section.sourceStatus="SAVED_MARKDOWN_SOURCE");
}

function applyShivaniVersion(){
 if(!state.pack||!state.originalShivani||!state.shivaniRevision)return;
 state.pack.episodes.EP06.sections[6]=state.shivaniVersion==="original"?state.originalShivani:state.shivaniRevision;
}
function sceneAt(){return getParts(state.ep)[state.part]?.[state.scene]}
function currentSceneNumber(){return state.part*3+state.scene+1}
function elButton(text,attr,val){const b=node("button","fwfs2-btn",text);b.type="button";if(attr)b.setAttribute(attr,val);return b}
function setSidebar(){
 const side=$("fwfs-part-nav");if(!side)return;side.replaceChildren();
 const current=state.pack?.episodes?.[state.ep];
 if(!current){side.append(node("p","fwfs2-sidebar-note","Plot only · open Director Planning"));return;}
 const parts=getParts(state.ep);
 parts.forEach((part,i)=>{const b=elButton("Part "+two(i+1)+" · "+part.length+" scenes","data-fwfs2-side-part",String(i));b.className="side-button"+(state.part===i?" active":"");side.append(b)});
 const l=$("fwfs-episode-picker");if(l)l.value=state.ep.slice(2);
 const quick=$("fwfs2-quick-episode");if(quick)quick.value=state.ep;
}
function episodeRail(){
 const host=$("fwfs-reader");if(!host)return;
 const box=host.querySelector(".fwfs-r-episodes");box.replaceChildren();
 ids.forEach(id=>{
   const written=Boolean(state.pack.episodes[id]?.sections?.length);
   const b=elButton(id+" · "+(id==="EP07"?"2 drafts / 11":written?"Read":"Plot"),"data-fwfs2-ep",id);
   b.setAttribute("aria-selected",String(id===state.ep));b.title=written?"Saved written scenes":"Planning only — no completed prose";
   box.append(b);
 });
 const selected=box.querySelector('button[aria-selected="true"]');
 if(selected)box.scrollLeft=Math.max(0,selected.offsetLeft-box.offsetLeft-box.clientWidth/2);
}
function sceneRows(section){
 if(section.blocks)return section.blocks.map(b=>({id:b.id,text:b.text}));
 if(section.sourceStatus==="PLOT_ONLY")return [];
 if(typeof section.rawText==="string"){
   return section.rawText.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean).map(t=>({id:"",text:t}));
 }
 if(section.originalHtml){
  const doc=new DOMParser().parseFromString(section.originalHtml,"text/html");
  const blocks=[...doc.body.querySelectorAll("h2,h3,p,blockquote,li")].filter(p=>!p.closest("p p,li li"));
  const rows=blocks.map(p=>({id:"",text:(p.textContent||"").trim()})).filter(x=>x.text);
  return rows.length?rows:[{id:"",text:(doc.body.textContent||"").trim()}];
 }
 return [];
}
function setReaderMeta(){
 const host=$("fwfs-reader");if(!host)return;
 const written=state.pack.episodes[state.ep];
 host.querySelector(".fwfs-r-title").textContent="FWFS · Episode "+state.ep.slice(2);
 host.querySelector(".fwfs-r-status").textContent=state.ep==="EP07"?"PARTIAL WORKING SOURCE · 2 of 11 scenes have saved revised passages; 9 are plot only. These excerpts were NOT fully canon-approved.":state.ep==="EP09"?"NEW DIRECTOR EP09 DRAFT · 6 written scenes · Tuesday quotations exact, Wednesday conversation newly drafted and not approved.":state.ep==="EP06"?"SAVED EP06 SOURCES · Shivani updated director draft available alongside preserved 43-block original.":written?"WRITTEN SOURCE · Saved wording preserved · Part/scene splits are editorial only":"PLOT ONLY · No finished manuscript available for this episode";
 const parts=host.querySelector(".fwfs-r-parts");parts.replaceChildren();
 getParts(state.ep).forEach((group,i)=>{
   let start=i*3+1,end=i*3+group.length;
   const b=elButton("Part "+two(i+1)+" · Scenes "+two(start)+"–"+two(end),"data-fwfs2-part",String(i));
   b.setAttribute("aria-selected",String(state.part===i));parts.append(b);
 });
 const sceneNav=host.querySelector(".fwfs2-scenes");sceneNav.replaceChildren();
 if(written) getParts(state.ep)[state.part]?.forEach((scene,i)=>{
   const b=elButton((scene.sceneId||"Scene "+two(state.part*3+i+1))+" · "+(scene.displayTitle||scene.label)+(scene.sourceStatus==="PLOT_ONLY"?" · Unwritten":""),"data-fwfs2-scene",String(i));
   b.setAttribute("aria-selected",String(state.scene===i));sceneNav.append(b);
 });
 host.querySelector(".fwfs-r-label").textContent=written?"Part "+two(state.part+1)+" · Scene "+two(currentSceneNumber()):"Unwritten episode";
}
function appendSafeInline(from,to){
 for(const child of from.childNodes){
  if(child.nodeType===3){to.appendChild(document.createTextNode(child.nodeValue));continue}
  if(child.nodeType!==1)continue;
  const tag=child.tagName.toLowerCase();
  if(tag==="br"){to.append(document.createElement("br"));continue}
  const allowed=["strong","b","em","i","u","small","code","span"];
  if(allowed.includes(tag)){const safe=document.createElement(tag);appendSafeInline(child,safe);to.append(safe)}
  else appendSafeInline(child,to);
 }
}
function renderOriginalHtml(body,section){
 const doc=new DOMParser().parseFromString(section.originalHtml,"text/html");
 const editorial=[];
 let n=0;
 for(const item of doc.body.children){
  const tag=item.tagName.toLowerCase();
  if(tag==="h2")continue;
  if(tag==="div"||tag==="span"){editorial.push(item.textContent.trim());continue}
  if(tag==="h3"){body.append(node("h3","fwfs2-subheading",item.textContent));continue}
  if(tag!=="p"&&tag!=="blockquote")continue;
  if(item.classList.contains("e02-context")){editorial.push(item.textContent.trim());continue}
  const p=node(tag==="blockquote"?"blockquote":"p",item.classList.contains("sub")?"fwfs2-source-sub":"fwfs2-prose");
  appendSafeInline(item,p);body.append(p);n++;
 }
 if(editorial.length){
  const meta=node("details","fwfs2-source-details"),summary=node("summary","","Saved source notes / provenance");
  meta.append(summary);
  editorial.filter(Boolean).forEach(note=>meta.append(node("p","fwfs2-source-sub",note)));
  body.append(meta);
 }
 return n;
}
function appendReadableMarkdown(to,value){
 const re=/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
 let last=0,match;
 while((match=re.exec(value))!==null){
  if(match.index>last)to.append(document.createTextNode(value.slice(last,match.index)));
  const bold=match[0].startsWith("**");
  const el=document.createElement(bold?"strong":"em");
  el.textContent=match[0].slice(bold?2:1,bold?-2:-1);
  to.append(el);last=match.index+match[0].length;
 }
 if(last<value.length)to.append(document.createTextNode(value.slice(last)));
}
function renderOriginalMarkdown(body,section){
 const raw=section.rawText;
 const lines=raw.split(/\r?\n/),groups=[];
 let g=[];
 function flush(){if(g.length){groups.push(g.join("\n"));g=[]}}
 for(const line of lines){
  if(/^E\d+-S\d+-L\d{3}\./.test(line)&&g.length)flush();
  if(line===""&&g.length){flush();continue}
  if(line!==""||g.length)g.push(line);
 }
 flush();
 for(const group of groups){
  const p=node("p","fwfs2-prose fwfs2-md-prose");
  const lines=group.split("\n");
  lines.forEach((line,i)=>{if(i)p.append(document.createElement("br"));appendReadableMarkdown(p,line)});
  body.append(p);
 }
 const exact=node("details","fwfs2-source-details");
 exact.append(node("summary","","Show exact saved Markdown source"));
 exact.append(node("pre","fwfs2-raw-original",raw));
 body.append(exact);
 return groups.length;
}
function renderReader(){
 if(!state.pack)return;
 const host=$("fwfs-reader");if(!host)return;
 episodeRail();setReaderMeta();setSidebar();
 const body=host.querySelector(".fwfs-r-body");body.replaceChildren();
 const section=sceneAt(),counter=host.querySelector(".fwfs-r-counter");
 host.querySelector(".fwfs2-font-label").textContent=state.font+"px";
 body.style.setProperty("--fwfs2-font",state.font+"px");
 host.querySelector("[data-fwfs2-ids]").textContent=state.showIds?"Hide source IDs":"Show source IDs";
 if(!section||section.sourceStatus==="PLOT_ONLY"){
  const msg=node("div","fwfs2-empty");
  msg.append(node("h2","",section?(section.sceneId+" · Not yet written"):"Episode "+state.ep.slice(2)+" · Plot only"));
  msg.append(node("p","","No approved full prose is available for this scene. Its original director plot is saved separately and will not be substituted into the story."));
  const b=elButton("Open this episode in Director Planning","data-go","fwfs-director-planning");
  b.dataset.fwfs2PlanEp=state.ep;msg.append(b);body.append(msg);
  counter.textContent=section?"Scene "+currentSceneNumber()+" / "+state.pack.episodes[state.ep].sections.length+" · Plot only":"No written scenes";return;
 }
 const ref="FWFS "+state.ep+" · Part "+two(state.part+1)+" · "+(section.sceneId||"Scene "+two(currentSceneNumber()));
 body.append(node("div","fwfs2-scene-label",ref));
 body.append(node("h2","fwfs2-scene-title",section.displayTitle||section.label));
 if(state.ep==="EP06"&&currentSceneNumber()===6){
  const p=node("p","fwfs2-review-note","This is the original Ankita scene · Director 06.05. The submitted revision is saved separately.");
  const link=node("a","fwfs2-review-anchor","Open updated Ankita director-review draft");
  link.href=ankitaDraftUrl;p.append(" ",link);body.append(p);
 }
 if(state.ep==="EP06"&&currentSceneNumber()===7){
  const status=state.shivaniVersion==="revised"?"Updated Shivani director draft · 51 written paragraphs · pending final canon approval. Original 43-block source preserved.":"Original Shivani source · 43 blocks · unchanged.";
  const p=node("p","fwfs2-review-note",status+" Proposed visit time: 7:00–7:55 PM. Course forms remain unfinished in revised version; subsequent 8:15 PM Aditya return is a separate scene.");
  const a=node("a","fwfs2-review-anchor","Open scene 06.06 director plot");a.href=shivaniPlotUrl;p.append(" ",a);
  body.append(p);
  if(state.shivaniRevision){
   const versions=node("div","fwfs2-shivani-versions");
   for(const [value,label] of [["revised","Updated draft · 51"],["original","Original · 43"]]){
    const b=elButton(label,"data-fwfs2-shivani-version",value);
    b.setAttribute("aria-pressed",String(value===state.shivaniVersion));versions.append(b);
   }
   body.append(versions);
   if(state.shivaniVersion==="revised"){
    const src=node("a","fwfs2-review-anchor","Open submitted Google Doc (Tab 1)");
    src.href="https://docs.google.com/document/d/18UUX8TkEFHPz34RLkxiQfPsD9rtObJKwxhCn8Jic0GY/edit";
    src.target="_blank";src.rel="noopener noreferrer";body.append(src);
   }
  }
 }
 if(section.sourceStatus==="WORKING_SOURCE")body.append(node("p","fwfs2-source-caution","Existing revised Shivani draft. Wording preserved; full canon approval still pending."));
 if(section.sourceStatus==="DIRECTOR_REVISED_PROSE")body.append(node("p","fwfs2-source-caution","51-paragraph submitted Shivani revision, with four small continuity corrections. Original source is available using the switch above; final canon approval pending."));
 if(section.sourceStatus==="NEW_EP09_DIRECTOR_DRAFT")body.append(node("p","fwfs2-source-caution","Newly written Wednesday dialogue; lines carrying original Tuesday block IDs are exact excerpts from EP06. This is an editorial draft, not previously existing prose."));
 if(section.sourceStatus==="RECONSTRUCTED_FROM_APPROVED_BEATS")body.append(node("p","fwfs2-source-caution","Scene 01 was reconstructed from approved beats. The missing original wording was not recovered."));
 let count=0;
 if(section.originalHtml)count=renderOriginalHtml(body,section);
 else if(typeof section.rawText==="string")count=renderOriginalMarkdown(body,section);
 else {
  const rows=sceneRows(section);
  rows.forEach(line=>{const p=node("p","fwfs2-prose",line.text);
   if(state.showIds&&line.id)p.prepend(node("small","fwfs2-source-id",line.id+" · "));
   body.append(p);
  });count=rows.length;
  if(section.originalRaw){
   const original=node("details","fwfs2-source-details");
   original.append(node("summary","","Show exact original numbered excerpt"));
   original.append(node("pre","fwfs2-raw-original",section.originalRaw));
   body.append(original);
  }
 }
 const src=section.source||section.originalPart;
 if(src)body.append(node("p","fwfs2-original-source","Original reference: "+src+(section.originalSceneId?" · "+section.originalSceneId:"")));
 counter.textContent=count+" original reading blocks · Scene "+currentSceneNumber()+" / "+state.pack.episodes[state.ep].sections.length;
}
function chooseReader(ep,part=0,scene=0,scroll=true,updateHash=true){
 if(!ids.includes(ep))ep="EP01";
 state.ep=ep;const pts=getParts(ep);
 state.part=Math.max(0,Math.min(Number(part)||0,Math.max(0,pts.length-1)));
 state.scene=Math.max(0,Math.min(Number(scene)||0,Math.max(0,(pts[state.part]||[]).length-1)));
 renderReader();
 if(updateHash)history.replaceState(null,"","#fwfs-e"+ep.slice(2)+"-p"+two(state.part+1)+"-s"+two(state.scene+1));
 if(scroll){$("fwfs-reader")?.scrollIntoView({block:"start",behavior:"instant"});}
}
function moveScene(delta){
 const parts=getParts(state.ep);if(!parts.length)return;
 let p=state.part,s=state.scene+delta;
 if(s<0){if(p===0)return;p--;s=parts[p].length-1;}
 else if(s>=parts[p].length){if(p===parts.length-1)return;p++;s=0;}
 chooseReader(state.ep,p,s);
}
function parseReadingHash(){
 const m=/^#fwfs-e(0[1-9]|1[0-5])-p(\d{1,2})(?:-s(\d{1,2}))?$/.exec(location.hash);
 return m?{ep:"EP"+m[1],p:Math.max(0,Number(m[2])-1),s:Math.max(0,Number(m[3]||1)-1)}:null;
}
function initializeReader(){
 const host=$("fwfs-reader");if(!host)return;
 if(!host.querySelector(".fwfs2-reader-jump")){
  const jumps=node("section","fwfs2-reader-jump");
  jumps.append(node("strong","","Choose an episode — no horizontal scrolling"));
  const select=node("select","fwfs2-quick-episode");
  select.id="fwfs2-quick-episode";select.setAttribute("aria-label","Choose FWFS episode");
  for(const id of ids){
   const opt=node("option","","Episode "+id.slice(2)+(id==="EP09"?" · New written draft":id==="EP06"?" · Shivani updated":""));
   opt.value=id;select.append(opt);
  }
  select.addEventListener("change",()=>chooseReader(select.value,0,0));
  jumps.append(select);
  const links=node("div","fwfs2-reader-fastlinks");
  const ep09=node("a","fwfs2-quick-link","Read EP09 directly — all 6 scenes");
  ep09.href="./ep09-reader.html";links.append(ep09);
  const shivani=node("a","fwfs2-quick-link","Open Shivani EP06");
  shivani.href="#fwfs-e06-p03-s01";shivani.addEventListener("click",e=>{
    e.preventDefault();chooseReader("EP06",2,0)});
  links.append(shivani);jumps.append(links);
  host.querySelector(".fwfs-r-episodes").before(jumps);
 }
 let controls=node("div","fwfs2-controls");
 controls.append(elButton("A−","data-fwfs2-font","minus"));
 controls.append(node("span","fwfs2-font-label",state.font+"px"));
 controls.append(elButton("A+","data-fwfs2-font","plus"));
 controls.append(elButton("Show source IDs","data-fwfs2-ids","yes"));
 controls.append(elButton("Copy scene reference","data-fwfs2-copy","yes"));
 let toolbar=host.querySelector(".fwfs-r-toolbar");
 toolbar.after(controls);
 let sceneNav=node("nav","fwfs2-scenes");sceneNav.setAttribute("aria-label","Select scene");
 host.querySelector(".fwfs-r-parts").after(sceneNav);
 host.querySelector(".fwfs-r-meta").textContent="Just read the story. Choose Episode → Part → Scene. Original text is never edited by this viewer.";
 host.querySelector(".fwfs-r-citation").textContent="Earlier draft versions have been removed from the active reader. Original source files remain backed up in GitHub.";
 const r=parseReadingHash();
 chooseReader(r?.ep||"EP01",r?.p||0,r?.s||0,false,false);
}
async function fetchJSON(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error(path+": HTTP "+r.status);return r.json()}
function assemblePlans(results){
 const [a,b,c,d,e,f]=results;
 if(a.parts?.length!==6||b.scenes?.length!==11||c.scenes?.length!==15||d.scenes?.length!==6||e.scenes?.length!==14||f.episodes?.length!==5)throw Error("Source scene count does not match planning manifest");
 const all=a.parts.map((p,i)=>({id:ids[i],date:p.date,range:p.range,title:p.title,scenes:i===5?p.scenes.filter(s=>!["06.07","06.08"].includes(s.id)):p.scenes,status:"DIRECTOR PLOT · Written source separately stored"}));
 all.push({id:"EP07",title:b.title,date:"Tuesday–Wednesday bridge",scenes:b.scenes,status:"PLOT ONLY"});
 all.push({id:"EP08",title:"Wednesday Family Dinner",date:"Wednesday 21 October",scenes:c.scenes.map((s,i)=>({
   id:"08."+two(i+1),time:"Existing scene "+two(i+1),people:"Written family dinner",
   action:new DOMParser().parseFromString(s.html,"text/html").querySelector("h2")?.textContent||"Saved dinner scene "+two(i+1),
   status:"EXISTING WRITTEN SCENE — view in Story Reader"
 })),status:"DIRECTOR BOARD · Original written scenes live in Reader"});
 all.push({id:"EP09",title:d.title,date:d.day,range:d.range,scenes:d.scenes,status:"NEW WRITTEN DIRECTOR DRAFT · 6 scenes / 90 reading blocks; approval pending"});
 all.push({id:"EP10",title:e.title,date:e.day,range:e.range,scenes:e.scenes,status:"PLOT · Director discussion pending"});
 for(const ep of f.episodes)all.push({...ep,status:ep.status||"SAVED DIRECTOR PLOT"});
 if(all.length!==15)throw Error("Expected exactly 15 episode plans");
 return all;
}
function renderPlans(){
 const root=$("fwfs-planning");if(!root||!state.plans)return;
 const episode=state.plans.find(x=>x.id===state.planEp)||state.plans[0];
 root.replaceChildren();
 root.append(node("div","fwfs2-scene-label","DIRECTOR ROOM · PLOTS ONLY"));
 root.append(node("h1","", "FWFS Director Planning · EP01–EP15"));
 root.append(node("p","fwfs2-muted","This workspace is for decisions, continuity, and plot beats. It does not display full story prose."));
 const audit=node("a","fwfs2-audit-link","Read source-preservation audit and open continuity questions");audit.href="https://github.com/developer-fandom-rush/dhika-sharmi-adventures/blob/main/four-walls-story-lab/FWFS_SOURCE_PRESERVATION_AUDIT_2026-11-02.md";audit.target="_blank";audit.rel="noopener noreferrer";root.append(audit);
 const top=node("div","fwfs2-plan-controls");
 const select=node("select","fwfs2-select");select.setAttribute("aria-label","Director planning episode");
 state.plans.forEach(ep=>{const o=node("option","",ep.id+" · "+ep.title);o.value=ep.id;if(ep.id===state.planEp)o.selected=true;select.append(o);});
 select.dataset.fwfs2PlanSelect="true";
 top.append(select);
 const read=elButton("Open Episode Reader","data-go","story-fwfs-unified");read.dataset.fwfs2ReadEp=state.planEp;top.append(read);
 root.append(top);
 const pane=node("section","fwfs2-plan-pane");
 if(state.planEp==="EP06"){
  const jump=node("div","fwfs2-direct-navigation");
  jump.append(node("strong","","EP06 · Quick scene access"));
  const ankita=node("a","fwfs2-review-anchor","06.05 · Ankita · Open new review draft");
  ankita.href=ankitaDraftUrl;jump.append(ankita);
  const shivani=node("a","fwfs2-review-anchor","06.06 · Shivani · Open existing manuscript");
  shivani.href="#fwfs-e06-p03-s01";jump.append(shivani);
  const shivaniPlan=node("a","fwfs2-review-anchor","06.06 · Shivani · Open exact director plot");
  shivaniPlan.href=shivaniPlotUrl;jump.append(shivaniPlan);
  pane.append(jump);
 }
 pane.append(node("div","fwfs2-muted",episode.date||episode.day||""));
 pane.append(node("h2","",episode.id+" · "+episode.title));
 pane.append(node("p","fwfs2-muted",episode.status||"DIRECTOR PLOT"));
 pane.append(node("p","fwfs2-muted",episode.scenes.length+" planning scene records"));
 if(state.planEp==="EP09"&&state.pack?.episodes?.EP09?.sections){
   const external=node("a","fwfs2-review-anchor","Open EP09 in dedicated simple reader");
   external.href="./ep09-reader.html";external.target="_blank";external.rel="noopener noreferrer";pane.append(external);
   const index=node("details","fwfs2-plan-scene fwfs2-written-index");
   index.open=true;
   index.append(node("summary","","EP09 new written draft · 6 scenes · open in Reader"));
   const btns=node("div","fwfs2-written-grid");
   state.pack.episodes.EP09.sections.forEach((se,i)=>{
    const b=elButton(se.sceneId+" · "+se.label,"data-go","story-fwfs-unified");
    b.dataset.fwfs2GotoEp="EP09";b.dataset.fwfs2GotoScene=String(i);btns.append(b);
   });
   index.append(btns);pane.append(index);
 }
 if(state.planEp==="EP12"&&state.pack?.episodes?.EP12?.sections){
   const written=state.pack.episodes.EP12.sections;
   const index=node("details","fwfs2-plan-scene fwfs2-written-index");
   index.append(node("summary","","Written manuscript index · "+written.length+" separate scenes"));
   const items=node("div","fwfs2-written-grid");
   written.forEach((section,i)=>{
     const b=elButton("Scene "+two(i+1)+" · "+section.label.replace(/^Scene \d+\s*[—-]\s*/,""),"data-go","story-fwfs-unified");
     b.dataset.fwfs2GotoEp="EP12";b.dataset.fwfs2GotoScene=String(i);items.append(b);
   });
   index.append(items);pane.append(index);
  }
 for(const s of episode.scenes){
  const d=node("details","fwfs2-plan-scene");
  const sum=node("summary","","Scene "+s.id+" · "+(s.time||"")+" · "+(s.people||""));
  d.append(sum);
  const box=node("div","fwfs2-plan-content");
  for(const [title,value] of [["Plot",s.action],["Visual",s.visual],["Knowledge",s.knowledge],["Consequence",s.escalation],["Status",s.status]]){
   if(value) {box.append(node("strong","",title));box.append(node("p","",String(value)));}
  }
  if(["EP07","EP08","EP09","EP12"].includes(state.planEp)){
   const sceneId=String(s.id||"");
   let corresponding=-1;
   if(state.planEp==="EP07"&&["07.03","07.05"].includes(sceneId))corresponding=Number(sceneId.split(".")[1])-1;
   if(state.planEp==="EP08"||state.planEp==="EP09")corresponding=Number(sceneId.split(".")[1])-1;
   if(state.planEp==="EP12")corresponding=episode.scenes.indexOf(s);
   if(corresponding>=0){
    const b=elButton("Open saved scene in Reader","data-go","story-fwfs-unified");
    b.dataset.fwfs2GotoEp=state.planEp;b.dataset.fwfs2GotoScene=String(corresponding);
    box.append(b);
   }
  }
  if(state.planEp==="EP06"&&s.id==="06.05"&&state.ep06Addendum?.reviewSubmissions?.["06.05"]){
    const draft=state.ep06Addendum.reviewSubmissions["06.05"];
    const panel=node("details","fwfs2-review-panel");
    panel.append(node("summary","","Submitted revision · Ankita · Director review pending"));
    const note=node("p","fwfs2-muted","The saved 39-block Story Reader stays unchanged until the director approves a final revision.");
    panel.append(note);
    const audit=draft.automatedCheck||{};
    panel.append(node("p","fwfs2-muted",(audit.exactlyPreserved||0)+" of "+(audit.originalBlocks||39)+" source blocks exactly retained; 3 changed, 1 formatting-only."));
    const anchor=node("a","fwfs2-review-anchor","Open uploaded draft on GitHub");
    anchor.href="https://github.com/developer-fandom-rush/dhika-sharmi-adventures/blob/main/"+draft.file;
    anchor.target="_blank";anchor.rel="noopener noreferrer";
    panel.append(anchor);
    const btn=elButton("Read the submitted draft here","data-fwfs2-review-open","yes");
    btn.dataset.fwfs2ReviewPath="./"+draft.file.replace(/^four-walls-story-lab\//,"");
    panel.append(btn);
    const preview=node("pre","fwfs2-review-preview","");
    preview.hidden=true;panel.append(preview);
    const proposed=state.ep06Addendum.scenes?.["06.05"];
    if(proposed){
      const plan=node("details","fwfs2-proposed-bridge");
      plan.append(node("summary","","Compare with separate director continuity instructions"));
      for(const [key,val] of Object.entries(proposed)){
        if(key==="flag")continue;
        plan.append(node("strong","",key));
        plan.append(node("p","",String(val)));
      }
      panel.append(plan);
    }
    if(focusAnkitaDraft){
      d.open=true;panel.open=true;
      const original=btn.textContent;
      btn.textContent="Loading submitted Ankita draft…";btn.disabled=true;
      pre.hidden=false;pre.textContent="Opening submitted director-review draft…";
      fetchText(btn.dataset.fwfs2ReviewPath).then(raw=>{
        pre.textContent=raw;btn.textContent="Hide submitted draft";btn.disabled=false;
        requestAnimationFrame(()=>d.scrollIntoView({block:"start",behavior:"auto"}));
      }).catch(err=>{pre.textContent="Draft could not load: "+err.message;btn.textContent=original;btn.disabled=false;});
    }
    box.append(panel);
  }
  d.append(box);
  if(focusShivaniPlot&&state.planEp==="EP06"&&s.id==="06.06"){
    d.open=true;
    requestAnimationFrame(()=>d.scrollIntoView({block:"start",behavior:"auto"}));
  }
  pane.append(d);
 }
 root.append(pane);
}
function initPlanning(){
 if(focusAnkitaDraft||focusShivaniPlot)state.planEp="EP06";
 $("fwfs-planning").append(node("p","fwfs2-muted","Loading saved plot records…"));
 Promise.all([
  fetchJSON("./fwfs-episode-01-six-part-review-v1.json"),
  fetchJSON("./fwfs-ep07-scenes-director-lock-v2.json"),
  fetchJSON("../data/stories/fwfs_e02_integrated_reader_data_20261026.json"),
  fetchJSON("./fwfs-ep09-director-private-v2.json"),
  fetchJSON("./fwfs-ep10-director-locked-v1.json"),
  fetchJSON("./fwfs-director-plot-ep11-15.json"),
  fetchJSON("./fwfs-ep06-carryforward-director-addendum-v1.json")
 ]).then(d=>{state.plans=assemblePlans(d);state.ep06Addendum=d[6];renderPlans()}).catch(err=>{
  $("fwfs-planning").textContent="Could not load director plans: "+err.message;
 });
}
function init(){
 const picker=$("fwfs-episode-picker");if(picker){
 picker.innerHTML="";ids.forEach(ep=>{let o=node("option","", "Episode "+ep.slice(2));o.value=ep.slice(2);picker.append(o);});
 }
 document.addEventListener("click",async e=>{
  const b=e.target.closest("button");if(!b)return;
  const ep=b.getAttribute("data-fwfs2-ep"),part=b.getAttribute("data-fwfs2-part"),scene=b.getAttribute("data-fwfs2-scene");
  if(ep){chooseReader(ep);return}
  if(part!==null){chooseReader(state.ep,Number(part),0);return}
  if(scene!==null){chooseReader(state.ep,state.part,Number(scene));return}
  if(b.hasAttribute("data-fwfs2-side-part")){chooseReader(state.ep,Number(b.dataset.fwfs2SidePart),0);return}
  if(b.hasAttribute("data-fwfs-prev")){moveScene(-1);return}
  if(b.hasAttribute("data-fwfs-next")){moveScene(1);return}
  if(b.hasAttribute("data-fwfs2-shivani-version")){
   state.shivaniVersion=b.getAttribute("data-fwfs2-shivani-version");
   applyShivaniVersion();renderReader();return;
  }
  if(b.hasAttribute("data-fwfs2-ids")){state.showIds=!state.showIds;renderReader();return}
  if(b.hasAttribute("data-fwfs2-font")){state.font=Math.min(23,Math.max(14,state.font+(b.dataset.fwfs2Font==="plus"?1:-1)));renderReader();return}
  if(b.hasAttribute("data-fwfs2-review-open")){
   const pre=b.parentNode?.querySelector(".fwfs2-review-preview");
   if(!pre)return;
   if(!pre.hidden){pre.hidden=true;b.textContent="Read the submitted draft here";return;}
   b.disabled=true;b.textContent="Loading submitted draft…";
   try{pre.textContent=await fetchText(b.dataset.fwfs2ReviewPath);pre.hidden=false;b.textContent="Hide submitted draft"}
   catch(err){pre.textContent="Could not load draft: "+err.message;pre.hidden=false;b.textContent="Retry loading draft"}
   finally{b.disabled=false}
   return;
  }
  if(b.hasAttribute("data-fwfs2-copy")){
   const ref="FWFS "+state.ep+" / Part "+two(state.part+1)+" / Scene "+two(currentSceneNumber())+" · "+location.origin+location.pathname+location.hash;
   try{await navigator.clipboard.writeText(ref);b.textContent="Reference copied";}catch{b.textContent=ref;}return;
  }
  if(b.hasAttribute("data-fwfs2-read-ep")){
   chooseReader(b.dataset.fwfs2ReadEp,0,0,false);return;
  }
  if(b.hasAttribute("data-fwfs2-plan-ep")){state.planEp=b.dataset.fwfs2PlanEp;renderPlans();return;}
  if(b.hasAttribute("data-fwfs2-goto-ep")){
   const ep=b.dataset.fwfs2GotoEp,index=Number(b.dataset.fwfs2GotoScene)||0;
   chooseReader(ep,Math.floor(index/3),index%3,false);return;
  }
 });
 $("fwfs-planning")?.addEventListener("change",e=>{
  if(e.target.matches("[data-fwfs2-plan-select]")){
    state.planEp=e.target.value;renderPlans();
  }
 });
 window.addEventListener("hashchange",()=>{
  const r=parseReadingHash();if(r)chooseReader(r.ep,r.p,r.s,false,false);
 });
 window.FWFSReader={select:(ep,p=1)=>chooseReader("EP"+String(ep).replace(/^EP/,"").padStart(2,"0"),Number(p)-1),selectEpisode:ep=>chooseReader("EP"+String(ep).replace(/^EP/,"").padStart(2,"0")),episodes:ids};
 fetchJSON(PACK).then(async d=>{
  if(d.sourceBlockTotal!==946||!d.episodes?.EP01?.sections?.length||!d.episodes?.EP12?.sections?.length)throw Error("Expected the verified 946-block source reading pack");
  enrichSavedScenes(d);
  try{d.episodes.EP07=await loadEP07Slots()}catch(err){
    console.warn("EP07 source unavailable; exposing plot only",err);
    const data=await fetchJSON("./fwfs-ep07-scenes-director-lock-v2.json");
    d.episodes.EP07={status:"PLOT_ONLY",sections:data.scenes.map(s=>({label:s.id+" · "+s.people,sceneId:s.id,sourceStatus:"PLOT_ONLY"}))};
  }
  try{
   const revision=await fetchJSON("./fwfs-ep06-shivani-director-revised-v1.json");
   if(revision.blocks?.length!==51||revision.directorSceneId!=="06.06")throw Error("Shivani revised-source count mismatch");
   state.originalShivani=d.episodes.EP06.sections[6];
   state.shivaniRevision={
    label:"Shivani — updated director draft · 51 paragraphs",
    sceneId:"06.06",
    blocks:revision.blocks,
    status:revision.status,
    sourceStatus:"DIRECTOR_REVISED_PROSE",
    originalPart:"Updated director-reviewed Google Doc · original 43 blocks backed up in saved source pack",
    source:revision.sourceDocUrl
   };
  }catch(err){console.warn("Expanded Shivani draft unavailable; original 43 blocks remain",err);}
  try{
   const ep09=await fetchJSON("./fwfs-ep09-private-written-draft-v1.json");
   if(ep09.sections?.length!==6||ep09.sections.some(section=>!section.blocks?.length))throw Error("EP09 manuscript draft incomplete");
   d.episodes.EP09={status:ep09.status,sections:ep09.sections,date:ep09.date,sourceIndex:ep09.sourceReferences};
  }catch(err){console.warn("EP09 draft unavailable; original director plot remains visible",err)}
  state.pack=d;applyShivaniVersion();initializeReader();
  if(state.plans)renderPlans();
 }).catch(err=>{
  const body=$("fwfs-reader")?.querySelector(".fwfs-r-body");if(body)body.textContent="Reader could not load original sources: "+err.message;
 });
 initPlanning();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();