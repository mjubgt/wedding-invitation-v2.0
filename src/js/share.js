async function copyUrl(url) {
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);return;}
  const field=document.createElement("textarea");
  field.value=url;field.setAttribute("readonly","");field.className="sr-only";document.body.append(field);
  field.select();
  const copied=document.execCommand("copy");
  field.remove();
  if(!copied) throw new Error("Copy command failed");
}

export function initializeShare({button,title,notify=()=>{}}) {
  button.addEventListener("click",async()=>{
    const shareUrl=new URL("./",location.href).href;
    const data={title,text:title,url:shareUrl};
    try{
      if(navigator.share){await navigator.share(data);notify("分享面板已開啟");}
      else {await copyUrl(shareUrl);notify("喜帖連結已複製");}
    }catch(error){
      if(error.name!=="AbortError"){notify("無法分享，請手動複製網址");console.warn("Unable to share invitation",error)}
    }
  });
}

export default {};
