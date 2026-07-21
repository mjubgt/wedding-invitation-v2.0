const CRITICAL_ASSET_ID="page1-cover";

function settleImage(image) {
  if(image.dataset.settled==="true") return Promise.resolve(!image.closest(".page")?.classList.contains("has-image-error"));
  const page=image.closest(".page");
  const error=page?.querySelector(".page__error");
  const finish=loaded=>{
    image.dataset.settled="true";
    page?.classList.toggle("is-image-loaded",loaded);
    page?.classList.toggle("has-image-error",!loaded);
    if(error) error.hidden=loaded;
    return loaded;
  };
  if(image.complete) return Promise.resolve(finish(image.naturalWidth>0));
  return new Promise(resolve=>{
    image.addEventListener("load",()=>resolve(finish(true)),{once:true});
    image.addEventListener("error",()=>resolve(finish(false)),{once:true});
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

  function hint(index) {
    const image=images[index];
    const asset=assets.get(image?.dataset.assetId);
    if(!image||!asset||!allowsSpeculativePreload()) return false;
    const href=new URL(asset.path,document.baseURI).href;
    if(hinted.has(href)) return false;
    const link=document.createElement("link");
    link.rel="preload";link.as="image";link.href=asset.path;link.dataset.preloadAsset=asset.id;
    document.head.append(link);hinted.add(href);
    return true;
  }

  function activate(index) {
    const image=images[index];
    if(!image) return Promise.resolve(false);
    image.loading="eager";
    if(!image.src&&image.dataset.src){
      image.src=image.dataset.src;
      image.dataset.hydrated="true";
    }
    return settleImage(image);
  }

  function onPageChange(index) {
    void activate(index);
    hint(index+1);
  }

  const critical=images.find(image=>image.dataset.assetId===CRITICAL_ASSET_ID);
  const criticalReady=critical ? await settleImage(critical) : false;
  scheduleIdle(()=>hint(1));
  return {criticalReady,total:images.length,onPageChange,hint,activate};
}
