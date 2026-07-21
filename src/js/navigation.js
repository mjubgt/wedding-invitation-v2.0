function isEditing(target) {
  return target instanceof Element && Boolean(target.closest("input,textarea,select,button,[contenteditable='true'],[role='dialog']"));
}

export function createNavigation({pages,routes=[],onChange}) {
  let current=0;
  let touchStart=null;
  const prev=document.querySelector("#previousPage");
  const next=document.querySelector("#nextPage");
  const indicators=document.querySelector("#pageIndicators");
  const app=document.querySelector("#app");
  const status=document.createElement("p");
  status.className="sr-only";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  app.append(status);

  const routeFor=index=>routes[index]?.slug||pages[index]?.dataset.route||String(index+1);
  const indexForHash=()=>{
    const slug=decodeURIComponent(location.hash.replace(/^#/,""));
    const index=pages.findIndex((page,i)=>(routes[i]?.slug||page.dataset.route)===slug);
    return index<0?0:index;
  };
  const dots=pages.map((page,index)=>{
    const dot=document.createElement("button");
    dot.type="button";dot.className="page-indicator";
    dot.setAttribute("aria-label",`前往第 ${index+1} 頁：${page.getAttribute("aria-label")}`);
    dot.addEventListener("click",()=>render(index,{historyMode:"push"}));
    indicators.append(dot);return dot;
  });

  function render(index,{historyMode="push",announce=true}={}) {
    const target=Math.max(0,Math.min(index,pages.length-1));
    const previous=current;
    const changed=target!==current;
    current=target;
    pages.forEach((page,i)=>{
      const active=i===current;
      page.hidden=!active;page.classList.toggle("is-active",active);page.setAttribute("aria-hidden",String(!active));
    });
    dots.forEach((dot,i)=>{
      const active=i===current;
      dot.classList.toggle("is-active",active);
      if(active) dot.setAttribute("aria-current","page"); else dot.removeAttribute("aria-current");
    });
    prev.disabled=current===0;next.disabled=current===pages.length-1;
    const hash=`#${routeFor(current)}`;
    if(historyMode!=="none"&&location.hash!==hash) history[historyMode==="replace"?"replaceState":"pushState"](null,"",hash);
    if(announce&&changed) status.textContent=`第 ${current+1} 頁，共 ${pages.length} 頁：${pages[current].getAttribute("aria-label")}`;
    onChange?.(current,{previous,direction:Math.sign(current-previous),changed});
  }

  prev.addEventListener("click",()=>render(current-1,{historyMode:"push"}));
  next.addEventListener("click",()=>render(current+1,{historyMode:"push"}));
  window.addEventListener("keydown",event=>{
    if(isEditing(event.target)||event.altKey||event.ctrlKey||event.metaKey) return;
    if(event.key==="ArrowLeft"){event.preventDefault();render(current-1,{historyMode:"push"});}
    if(event.key==="ArrowRight"){event.preventDefault();render(current+1,{historyMode:"push"});}
  });
  app.addEventListener("touchstart",event=>{
    touchStart=isEditing(event.target)?null:{x:event.changedTouches[0].clientX,y:event.changedTouches[0].clientY};
  },{passive:true});
  app.addEventListener("touchend",event=>{
    if(!touchStart) return;
    const dx=event.changedTouches[0].clientX-touchStart.x;
    const dy=event.changedTouches[0].clientY-touchStart.y;
    touchStart=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.25) render(current+(dx<0?1:-1),{historyMode:"push"});
  },{passive:true});
  app.addEventListener("touchcancel",()=>{touchStart=null},{passive:true});
  window.addEventListener("popstate",()=>render(indexForHash(),{historyMode:"none"}));

  render(indexForHash(),{historyMode:"replace",announce:false});
  return {goTo:index=>render(index,{historyMode:"push"}),getCurrent:()=>current};
}
