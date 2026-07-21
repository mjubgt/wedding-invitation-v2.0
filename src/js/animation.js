const PARTICLES=[
  {x:12,delay:-1.2,duration:8.4,size:10,drift:22},
  {x:31,delay:-4.8,duration:10.2,size:7,drift:-18},
  {x:57,delay:-2.6,duration:9.1,size:9,drift:16},
  {x:78,delay:-6.1,duration:11.4,size:6,drift:-20},
  {x:91,delay:-3.7,duration:9.8,size:8,drift:14}
];

function createParticles(layer) {
  const fragment=document.createDocumentFragment();
  PARTICLES.forEach(settings=>{
    const particle=document.createElement("span");
    particle.className="flower-particle";particle.setAttribute("aria-hidden","true");
    particle.style.setProperty("--particle-x",`${settings.x}%`);
    particle.style.setProperty("--particle-delay",`${settings.delay}s`);
    particle.style.setProperty("--particle-duration",`${settings.duration}s`);
    particle.style.setProperty("--particle-size",`${settings.size}px`);
    particle.style.setProperty("--particle-drift",`${settings.drift}px`);
    fragment.append(particle);
  });
  layer.append(fragment);
}

export function initializeAnimations({pages,metadata}) {
  const config=metadata?.["animation-registry"];
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const enabled=config?.enabled!==false;
  const flowerEnabled=enabled&&config?.animations?.floatingFlowers?.enabled;
  if(flowerEnabled) pages.forEach(page=>createParticles(page.querySelector(".page__animation")));

  function renderPreference() {
    document.documentElement.classList.toggle("reduce-motion",reduced.matches);
  }
  renderPreference();reduced.addEventListener?.("change",renderPreference);

  function onPageChange(index,{previous=index,direction=0}={}) {
    pages.forEach((page,i)=>page.classList.toggle("is-animated",i===index&&flowerEnabled&&!reduced.matches));
    const page=pages[index];
    if(!page||reduced.matches||previous===index||!config?.animations?.pageEnter?.enabled) return;
    page.classList.remove("page-enter-forward","page-enter-backward");
    void page.offsetWidth;
    const className=direction<0?"page-enter-backward":"page-enter-forward";
    page.classList.add(className);
    page.addEventListener("animationend",()=>page.classList.remove(className),{once:true});
  }
  return {onPageChange,reducedMotion:()=>reduced.matches};
}

export default {};
