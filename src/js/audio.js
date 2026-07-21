export function initializeAudio({button,source,notify=()=>{}}) {
  const label=button.querySelector("span:last-child");
  button.setAttribute("aria-pressed","false");
  if(!source){
    button.disabled=true;button.dataset.state="unavailable";label.textContent="尚未提供音樂";
    return;
  }
  const audio=new Audio(source);
  audio.loop=true;audio.preload="none";
  const render=playing=>{
    button.setAttribute("aria-pressed",String(playing));button.dataset.state=playing?"playing":"paused";
    label.textContent=playing?"暫停音樂":"播放音樂";
  };
  audio.addEventListener("play",()=>render(true));
  audio.addEventListener("pause",()=>render(false));
  audio.addEventListener("error",()=>{button.disabled=true;button.dataset.state="error";label.textContent="音樂無法播放";notify("音樂目前無法播放")});
  button.addEventListener("click",async()=>{
    if(!audio.paused){audio.pause();return;}
    try{await audio.play();}catch(error){notify("瀏覽器未允許播放音樂");console.info("Audio playback was not allowed",error)}
  });
}

export default {};
