/* FWFS Story Lab v2: one canonical reading surface, separate director-planning surface.
   Manuscripts are fetched unmodified; all part/scene grouping is presentation only. */
(()=>{"use strict";
const PACK="./fwfs-written-reading-pack-01-08-12.json";
const ids=Array.from({length:15},(_,i)=>"EP"+String(i+1).padStart(2,"0"));
const state={ep:"EP01",part:0,scene:0,pack:null,plans:null,planEp:"EP01",showIds:false,font:17,ticket:0};
const $=id=>document.getElementById(id);
const node=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n};
const two=n=>String(n).padStart(2,"0");
function chunks(arr,size=3){const out=[];for(let i=0;i<arr.length;i+=size)out.push(arr.slice(i,i+size));return out}
function getParts(ep){return chunks(state.pack?.episodes?.[ep]?.sections||[],3)}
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
}
function episodeRail(){
 const host=$("fwfs-reader");if(!host)return;
 const box=host.querySelector(".fwfs-r-episodes");box.replaceChildren();
 ids.forEach(id=>{
   const written=Boolean(state.pack.episodes[id]?.sections?.length);
   const b=elButton(id+" · "+(written?"Read":"Plot"),"data-fwfs2-ep",id);
   b.setAttribute("aria-selected",String(id===state.ep));b.title=written?"Saved written scenes":"Planning only — no completed prose";
   box.append(b);
 });
}
function sceneRows(section){
 if(section.blocks)return section.blocks.map(b=>({id:b.id,text:b.text}));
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
 host.querySelector(".fwfs-r-status").textContent=written?"WRITTEN SOURCE · Saved wording preserved · Part/scene splits are editorial only":"PLOT ONLY · No finished manuscript available for this episode";
 const parts=host.querySelector(".fwfs-r-parts");parts.replaceChildren();
 getParts(state.ep).forEach((group,i)=>{
   let start=i*3+1,end=i*3+group.length;
   const b=elButton("Part "+two(i+1)+" · Scenes "+two(start)+"–"+two(end),"data-fwfs2-part",String(i));
   b.setAttribute("aria-selected",String(state.part===i));parts.append(b);
 });
 const sceneNav=host.querySelector(".fwfs2-scenes");sceneNav.replaceChildren();
 if(written) getParts(state.ep)[state.part]?.forEach((scene,i)=>{
   const b=elButton("Scene "+two(state.part*3+i+1)+" · "+scene.label,"data-fwfs2-scene",String(i));
   b.setAttribute("aria-selected",String(state.scene===i));sceneNav.append(b);
 });
 host.querySelector(".fwfs-r-label").textContent=written?"Part "+two(state.part+1)+" · Scene "+two(currentSceneNumber()):"Unwritten episode";
}
function renderReader(){
 if(!state.pack)return;
 const host=$("fwfs-reader");if(!host)return;
 episodeRail();setReaderMeta();setSidebar();
 const body=host.querySelector(".fwfs-r-body");body.replaceChildren();
 const section=sceneAt(),counter=host.querySelector(".fwfs-r-counter");
 if(!section){
  const msg=node("div","fwfs2-empty");
  msg.append(node("h2","", "Episode "+state.ep.slice(2)+" · Plot only"));
  msg.append(node("p","", "Is episode ki planning saved hai, lekin complete prose available nahi hai. Planning ko actual story nahi maana jayega."));
  const b=elButton("View director plot","data-go","fwfs-director-planning");msg.append(b);body.append(msg);
  counter.textContent="No written scenes · Director planning separate";return;
 }
 const ref="FWFS "+state.ep+" · Part "+two(state.part+1)+" · Scene "+two(currentSceneNumber());
 body.append(node("div","fwfs2-scene-label",ref));
 body.append(node("h2","fwfs2-scene-title",section.label));
 const rows=sceneRows(section);
 for(const line of rows){
   const p=node("p","fwfs2-prose",line.text);
   if(state.showIds&&line.id){p.prepend(node("small","fwfs2-source-id",line.id+" · "));}
   body.append(p);
 }
 const src=section.source||section.originalPart;
 if(src)body.append(node("p","fwfs2-original-source","Source: "+src));
 counter.textContent=rows.length+" original reading blocks · Scene "+currentSceneNumber()+" / "+state.pack.episodes[state.ep].sections.length;
 host.querySelector(".fwfs2-font-label").textContent=state.font+"px";
 body.style.setProperty("--fwfs2-font",state.font+"px");
 const toggle=host.querySelector("[data-fwfs2-ids]");toggle.textContent=state.showIds?"Hide source IDs":"Show source IDs";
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
 all.push({id:"EP09",title:d.title,date:d.day,range:d.range,scenes:d.scenes,status:"PLOT · Director discussion pending"});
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
 const read=elButton("Read written scenes","data-go","story-fwfs-unified");read.dataset.fwfs2ReadEp=state.planEp;top.append(read);
 root.append(top);
 const pane=node("section","fwfs2-plan-pane");
 pane.append(node("div","fwfs2-muted",episode.date||episode.day||""));
 pane.append(node("h2","",episode.id+" · "+episode.title));
 pane.append(node("p","fwfs2-muted",episode.status||"DIRECTOR PLOT"));
 pane.append(node("p","fwfs2-muted",episode.scenes.length+" planning scene records"));
 for(const s of episode.scenes){
  const d=node("details","fwfs2-plan-scene");
  const sum=node("summary","","Scene "+s.id+" · "+(s.time||"")+" · "+(s.people||""));
  d.append(sum);
  const box=node("div","fwfs2-plan-content");
  for(const [title,value] of [["Plot",s.action],["Visual",s.visual],["Knowledge",s.knowledge],["Consequence",s.escalation],["Status",s.status]]){
   if(value) {box.append(node("strong","",title));box.append(node("p","",String(value)));}
  }
  d.append(box);pane.append(d);
 }
 root.append(pane);
}
function initPlanning(){
 $("fwfs-planning").append(node("p","fwfs2-muted","Loading saved plot records…"));
 Promise.all([
  fetchJSON("./fwfs-episode-01-six-part-review-v1.json"),
  fetchJSON("./fwfs-ep07-scenes-director-lock-v2.json"),
  fetchJSON("../data/stories/fwfs_e02_integrated_reader_data_20261026.json"),
  fetchJSON("./fwfs-ep09-director-locked-v1.json"),
  fetchJSON("./fwfs-ep10-director-locked-v1.json"),
  fetchJSON("./fwfs-director-plot-ep11-15.json")
 ]).then(d=>{state.plans=assemblePlans(d);renderPlans()}).catch(err=>{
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
  if(b.hasAttribute("data-fwfs2-ids")){state.showIds=!state.showIds;renderReader();return}
  if(b.hasAttribute("data-fwfs2-font")){state.font=Math.min(23,Math.max(14,state.font+(b.dataset.fwfs2Font==="plus"?1:-1)));renderReader();return}
  if(b.hasAttribute("data-fwfs2-copy")){
   const ref="FWFS "+state.ep+" / Part "+two(state.part+1)+" / Scene "+two(currentSceneNumber())+" · "+location.origin+location.pathname+location.hash;
   try{await navigator.clipboard.writeText(ref);b.textContent="Reference copied";}catch{b.textContent=ref;}return;
  }
  if(b.hasAttribute("data-fwfs2-read-ep")){
   chooseReader(b.dataset.fwfs2ReadEp,0,0,false);return;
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
 fetchJSON(PACK).then(d=>{
  if(d.sourceBlockTotal!==946||!d.episodes?.EP01?.sections?.length||!d.episodes?.EP12?.sections?.length)throw Error("Expected the verified 946-block source reading pack");
  state.pack=d;initializeReader();
 }).catch(err=>{
  const body=$("fwfs-reader")?.querySelector(".fwfs-r-body");if(body)body.textContent="Reader could not load original sources: "+err.message;
 });
 initPlanning();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();