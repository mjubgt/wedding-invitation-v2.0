const CRITICAL_ASSET_ID="page1-cover";

function renderImageState(image,loaded) {
  const page=image.closest(".page");
  const error=page?.querySelector(".page__error");
  image.dataset.settled="true";
  page?.classList.toggle("is-image-loaded",loaded);
  page?.classList.toggle("has-image-error",!loaded);
  if(error) error.hidden=loaded;
  return loaded;
}

function settleExistingImage(image) {
  if(image.complete) return Promise.resolve(renderImageState(image,image.naturalWidth>0));
  return new Promise(resolve=>{
    image.addEventListener("load",()=>resolve(renderImageState(image,true)),{once:true});
    image.addEventListener("error",()=>resolve(renderImageState(image,false)),{once:true});
  });
}

function loadImageSource(image,source) {
  image.dataset.settled="false";
  const page=image.closest(".page");
  page?.classList.remove("is-image-loaded","has-image-error");
  const error=page?.querySelector(".page__error");
  if(error) error.hidden=true;
  return new Promise(resolve=>{
    let finished=false;
    const complete=loaded=>{
      if(finished) return;
      finished=true;
      image.removeEventListener("load",onLoad);
      image.removeEventListener("error",onError);
      resolve(renderImageState(image,loaded));
    };
    const onLoad=()=>complete(true);
    const onError=()=>complete(false);
    image.addEventListener("load",onLoad);
    image.addEventListener("error",onError);
    image.src=source;
    if(image.complete) queueMicrotask(()=>complete(image.naturalWidth>0));
  });
}

function allowsSpeculativePreload() {
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  return !connection?.saveData && !["slow-2g","2g"].includes(connection?.effectiveType);
}

function scheduleIdle(callback) {
  if("requestIdleCallback" in window) return window.requestIdleCallback(callback,{timeout:1200});
  return window.setTimeout(callback,200);
}

export async function initializeImageLoading(metadata) {
  const images=[...document.querySelectorAll(".page__image")];
  const assets=new Map((metadata?.["assets-manifest"]?.images||[]).map(asset=>[asset.id,asset]));
  const hinted=new Set([...document.querySelectorAll('link[rel="preload"][as="image"]')].map(link=>new URL(link.href,location.href).href));
  const assetSource=(asset,retry=false)=>{
    const url=new URL(asset.path,document.baseURI);
    url.searchParams.set("v",(asset.sha256||metadata?.manifest?.version||"current").slice(0,12));
    if(retry) url.searchParams.set("retry",String(Date.now()));
    return url.href;
  };

  function hint(index) {
    const image=images[index];
    const asset=assets.get(image?.dataset.assetId);
    if(!image||!asset||!allowsSpeculativePreload()) return false;
    const href=assetSource(asset);
    if(hinted.has(href)) return false;
    const link=document.createElement("link");
    link.rel="preload";link.as="image";link.href=href;link.dataset.preloadAsset=asset.id;
    document.head.append(link);hinted.add(href);
    return true;
  }

  async function activate(index) {
    const image=images[index];
    const asset=assets.get(image?.dataset.assetId);
    if(!image||!asset) return false;
    if(image.naturalWidth>0&&image.dataset.assetVersion===asset.sha256) return renderImageState(image,true);
    image.loading="eager";
    image.dataset.hydrated="true";
    for(let attempt=0;attempt<2;attempt+=1){
      const loaded=await loadImageSource(image,assetSource(asset,attempt>0));
      if(loaded){
        image.dataset.assetVersion=asset.sha256||"current";
        return true;
      }
    }
    return false;
  }

  function onPageChange(index) {
    void activate(index);
    hint(index+1);
  }

  const critical=images.find(image=>image.dataset.assetId===CRITICAL_ASSET_ID);
  const criticalReady=critical ? await settleExistingImage(critical) : false;
  scheduleIdle(()=>hint(1));
  if(allowsSpeculativePreload()) window.setTimeout(async()=>{
    for(let index=1;index<images.length;index+=1) await activate(index);
  },3500);
  return {criticalReady,total:images.length,onPageChange,hint,activate};
}
