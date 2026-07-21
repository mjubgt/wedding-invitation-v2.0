export function createFeedback() {
  const region=document.createElement("div");
  region.className="interaction-feedback";
  region.setAttribute("role","status");
  region.setAttribute("aria-live","polite");
  region.setAttribute("aria-atomic","true");
  document.body.append(region);
  let timer;
  return message=>{
    window.clearTimeout(timer);
    region.textContent=message;
    region.classList.add("is-visible");
    timer=window.setTimeout(()=>region.classList.remove("is-visible"),2600);
  };
}
