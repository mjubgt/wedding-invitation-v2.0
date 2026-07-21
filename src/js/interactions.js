import {initializeRsvp} from "./rsvp.js";
import {initializeAudio} from "./audio.js";
import {initializeShare} from "./share.js";
import {createFeedback} from "./feedback.js";

function createHotspot(layer, definition) {
  const button=document.createElement("button");
  button.id=definition.id;
  button.type="button";
  button.className=`hotspot hotspot--${definition.appearance}`;
  button.setAttribute("aria-label",definition.label);
  button.style.setProperty("--hotspot-x",`${definition.x}%`);
  button.style.setProperty("--hotspot-y",`${definition.y}%`);
  button.style.setProperty("--hotspot-width",`${definition.width}%`);
  button.style.setProperty("--hotspot-height",`${definition.height}%`);
  if(definition.appearance==="control") button.innerHTML=`<span aria-hidden="true"></span><span>${definition.label}</span>`;
  layer.append(button);
  return button;
}

export function initializeInteractions(metadata) {
  const wedding=metadata?.wedding;
  const hotspotPages=metadata?.hotspots?.pages;
  if(!wedding || !hotspotPages) return;
  const notify=createFeedback();
  const controls=new Map();
  Object.entries(hotspotPages).forEach(([route,definitions])=>{
    const layer=document.querySelector(`[data-route="${route}"] .page__interactive`);
    definitions.forEach(definition=>controls.set(definition.id,{button:createHotspot(layer,definition),definition}));
  });

  const map=controls.get("venue-map")?.button;
  const query=encodeURIComponent(`${wedding.venue.name} ${wedding.venue.address}`);
  map?.addEventListener("click",()=>window.open(`https://www.google.com/maps/search/?api=1&query=${query}`,"_blank","noopener,noreferrer"));

  const rsvp=initializeRsvp({deadline:wedding.rsvpDeadline,endpoint:metadata?.settings?.integrations?.googleAppsScriptRsvpUrl,notify});
  ["rsvp-attending","rsvp-declined"].forEach(id=>{
    const item=controls.get(id);
    item?.button.addEventListener("click",()=>rsvp.open(item.definition.value));
  });

  controls.get("open-invitation")?.button.addEventListener("click",()=>document.querySelector("#nextPage")?.click());

  const music=controls.get("music-control")?.button;
  const share=controls.get("share-invitation")?.button;
  const musicAsset=metadata?.["assets-manifest"]?.music?.[0];
  if(music){music.querySelector("span:first-child").textContent="♫";initializeAudio({button:music,source:musicAsset?.path,notify});}
  const open=controls.get("open-invitation")?.button;
  if(open) open.querySelector("span:first-child").textContent="♡";
  if(share){share.querySelector("span:first-child").textContent="↗";initializeShare({button:share,title:`${wedding.couple.groom} × ${wedding.couple.bride} 婚禮喜帖`,notify});}
}
