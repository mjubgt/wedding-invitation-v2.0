import {createNavigation} from "./navigation.js";
import {initializeImageLoading} from "./image-loader.js";
import {loadMetadata} from "./metadata.js";
import {initializeInteractions} from "./interactions.js";
import {initializeAnimations} from "./animation.js";

const pages=[...document.querySelectorAll(".page")];
const app=document.querySelector("#app");
const loader=document.querySelector("#initialLoader");
const loaderText=document.querySelector("#loaderText");

try{
  window.WeddingMetadata=await loadMetadata();
  initializeInteractions(window.WeddingMetadata);
  app.dataset.metadataReady="true";
}catch(error){
  console.error(error);
  app.dataset.metadataReady="false";
}

const result=await initializeImageLoading(window.WeddingMetadata);
const animations=initializeAnimations({pages,metadata:window.WeddingMetadata});
createNavigation({pages,routes:window.WeddingMetadata?.routes?.pages,onChange:(index,context)=>{
  document.title=`${index+1}/${pages.length}｜晨嘉 × 姿伶`;
  result.onPageChange(index);
  animations.onPageChange(index,context);
}});
app.classList.remove("is-loading");
app.classList.add("is-ready");
app.setAttribute("aria-busy","false");
loaderText.textContent=result.criticalReady?"喜帖已準備完成":"部分圖片未能載入";
window.setTimeout(()=>loader.classList.add("is-complete"),result.criticalReady?180:800);
