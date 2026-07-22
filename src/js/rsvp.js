const STORAGE_KEY="wedding-rsvp";
function readSavedResponse(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY)||"null")}catch(error){console.warn("Unable to read RSVP",error);return null}}
function writeResponse(response){localStorage.setItem(STORAGE_KEY,JSON.stringify(response))}
async function syncResponse(response,endpoint){
  const request={id:response.id,name:response.name,attendance:response.attendance,guests:response.guests,note:response.note||"",consent:true};
  if(!endpoint)throw new Error("RSVP endpoint is not configured");
  await fetch(endpoint,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(request)});
  return {receivedAt:new Date().toISOString()};
}

export function initializeRsvp({deadline,endpoint,notify=()=>{}}){
  const dialog=document.createElement("dialog");dialog.className="rsvp-dialog";dialog.setAttribute("aria-labelledby","rsvpTitle");
  dialog.innerHTML=`<form class="rsvp-form" method="dialog"><button class="dialog-close" value="cancel" aria-label="關閉出席回覆">×</button><h2 id="rsvpTitle">出席回覆</h2><p>請於 ${deadline} 前回覆。送出後會安全同步，離線時暫存在此裝置。</p><label>姓名<input name="name" autocomplete="name" required maxlength="40"></label><fieldset><legend>是否出席</legend><label><input type="radio" name="attendance" value="yes" required> 欣然出席</label><label><input type="radio" name="attendance" value="no"> 不克前往</label></fieldset><label data-guest-field>出席人數<input name="guests" type="number" min="1" max="10" value="1"></label><label>飲食備註<textarea name="note" rows="3" maxlength="200"></textarea></label><label class="privacy-consent"><input name="consent" type="checkbox" required><span>我已閱讀<a href="privacy.html" target="_blank" rel="noopener">隱私說明</a>，並同意為婚宴統計提交此回覆。</span></label><button class="form-submit" value="submit">送出回覆</button><p class="form-status" role="status" aria-live="polite"></p></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector("form");const guestField=form.querySelector("[data-guest-field]");const guestInput=form.elements.namedItem("guests");const status=form.querySelector(".form-status");const submit=form.querySelector(".form-submit");
  function syncAttendance(){const declining=form.elements.namedItem("attendance").value==="no";guestInput.disabled=declining;guestField.hidden=declining}
  function restore(){const saved=readSavedResponse();if(!saved)return;for(const [name,value] of Object.entries(saved)){const control=form.elements.namedItem(name);if(control&&!['savedAt','syncedAt','syncStatus','id'].includes(name))control.value=value}syncAttendance();status.textContent=saved.syncStatus==="pending"?"已載入尚待同步的回覆。":"已載入先前送出的回覆。";if(saved.syncStatus==="pending")void retry(saved)}
  async function retry(response){try{const result=await syncResponse(response,endpoint);const synced={...response,syncStatus:"synced",syncedAt:result.receivedAt};writeResponse(synced);status.textContent="回覆已成功同步。"}catch(error){console.info("RSVP remains pending",error)}}
  form.addEventListener("change",event=>{if(event.target.name==="attendance")syncAttendance()});dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close("cancel")});
  form.addEventListener("submit",async event=>{
    if(event.submitter?.value!=="submit")return;event.preventDefault();if(!form.reportValidity())return;
    const previous=readSavedResponse();const response=Object.fromEntries(new FormData(form));response.consent=true;response.id=previous?.id||crypto.randomUUID();response.savedAt=new Date().toISOString();response.syncStatus="pending";
    try{writeResponse(response)}catch(error){status.textContent="無法在此裝置儲存，請稍後再試。";console.warn("Unable to persist RSVP",error);return}
    submit.disabled=true;status.textContent="正在送出回覆…";
    try{const result=await syncResponse(response,endpoint);writeResponse({...response,syncStatus:"synced",syncedAt:result.receivedAt});status.textContent="回覆已成功送出，謝謝您。";notify("出席回覆已送出")}
    catch(error){status.textContent="目前無法連線，回覆已保存在此裝置，稍後會再同步。";notify("回覆已暫存，等待同步");console.warn("Unable to sync RSVP",error)}
    finally{submit.disabled=false;window.setTimeout(()=>dialog.close("submit"),1100)}
  });
  restore();return{open(attendance){const choice=form.elements.namedItem("attendance");if(attendance)choice.value=attendance;syncAttendance();dialog.showModal()}};
}
export default {};
