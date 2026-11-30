const SUPABASE_URL="https://sbxjjyuuiozsgqafkmqa.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_GXf_QePhXOVGEXrrxk7kIQ_oC8k58DO";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const $=id=>document.getElementById(id);
const months=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
$("year").textContent=new Date().getFullYear();
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const selectedDates=new Set();
let quickMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
let publishedDates=new Set();
let bookedDates=new Set();
function isPast(date){return date<dateKey(new Date());}
function renderQuickCalendar(){
 const year=quickMonth.getFullYear(),month=quickMonth.getMonth();
 $("quickMonthLabel").textContent=`${months[month][0].toUpperCase()+months[month].slice(1)} ${year}`;
 const grid=$("quickCalendarGrid");grid.innerHTML="";
 const first=new Date(year,month,1);const offset=(first.getDay()+6)%7;const days=new Date(year,month+1,0).getDate();
 for(let i=0;i<offset;i++){const blank=document.createElement("span");blank.className="quick-day blank";blank.setAttribute("aria-hidden","true");grid.append(blank);}
 for(let day=1;day<=days;day++){
  const date=new Date(year,month,day),key=dateKey(date),button=document.createElement("button");
  button.type="button";button.className="quick-day";button.textContent=day;
  const isBooked=bookedDates.has(key),isPublished=publishedDates.has(key),past=isPast(key),selected=selectedDates.has(key);
  if(isBooked){button.classList.add("booked-day");button.disabled=true;button.title="Fecha reservada";}
  else if(past){button.classList.add("past-day");button.disabled=true;button.title="Fecha pasada";}
  else if(isPublished){button.classList.add("published-day");button.title="Ya publicada; podés seleccionarla para volver a habilitarla";}
  if(selected)button.classList.add("chosen-day");
  button.setAttribute("aria-pressed",String(selected));
  button.setAttribute("aria-label",`${day} de ${months[month]}${isBooked?", reservada":isPublished?", ya publicada":""}${selected?", seleccionada":""}`);
  button.addEventListener("click",()=>{if(selectedDates.has(key))selectedDates.delete(key);else selectedDates.add(key);renderQuickCalendar();renderSelectionSummary();$("adminMessage").hidden=true;});
  grid.append(button);
 }
}
function renderSelectionSummary(){
 const dates=[...selectedDates].sort();
 $("selectedDatesCount").textContent=dates.length;
 $("selectedDatesSummary").textContent=dates.length?dates.map(d=>{const [y,m,day]=d.split("-").map(Number);return `${day} ${months[m-1].slice(0,3)}`;}).join(" · "):"Tocá los números del calendario";
 $("enableDatesButton").disabled=!dates.length;
}
function pretty(s){const [y,m,d]=s.split("-").map(Number),x=new Date(y,m-1,d),w=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"][x.getDay()];return `${w[0].toUpperCase()+w.slice(1)} ${d} de ${months[m-1]} de ${y}`;}
function msg(el,t,type="info"){el.textContent=t;el.className=`status-message ${type}`;el.hidden=false;}
function showLogin(){$("loginPanel").hidden=false;$("dashboard").hidden=true;}
function showDash(){$("loginPanel").hidden=true;$("dashboard").hidden=false;}
async function load(){
 const {data:b,error:be}=await db.from("bookings").select("id,session_date,model_name,instagram,reservation_type,time_slot,notes").order("session_date");
 if(be){console.error(be);$("bookingsList").textContent="No se pudieron cargar las reservas. Revisá los permisos de administrador.";}
 else if(!b.length)$("bookingsList").innerHTML='<div class="empty-state">Todavía no hay reservas.</div>';
 else{$("bookingsList").innerHTML="";b.forEach(v=>{const card=document.createElement("article");card.className="booking-item";const info=document.createElement("div");info.className="booking-info";const date=document.createElement("p");date.className="booking-date";date.textContent=pretty(v.session_date);const name=document.createElement("h3");name.textContent=v.model_name;const ig=document.createElement("p");ig.className="booking-instagram";ig.textContent=v.instagram||"Sin Instagram informado";const type=document.createElement("p");type.className="booking-detail";type.textContent=`Tipo: ${v.reservation_type||"No especificado"}`;const slot=document.createElement("p");slot.className="booking-detail";slot.textContent=`Turno: ${v.time_slot||"No especificado"}`;const notes=document.createElement("p");notes.className="booking-notes";notes.textContent=v.notes?`Idea / anotaciones: ${v.notes}`:"Sin anotaciones";info.append(date,name,ig,type,slot,notes);const btn=document.createElement("button");btn.className="secondary-button danger-button";btn.textContent="Cancelar reserva";btn.onclick=()=>cancel(v);card.append(info,btn);$("bookingsList").append(card);});}
 const {data:a,error:ae}=await db.from("availability").select("id,session_date,is_available").order("session_date");
 if(ae){console.error(ae);$("availabilityList").textContent="No se pudieron cargar las fechas.";}
 else if(!a.length)$("availabilityList").innerHTML='<div class="empty-state">Todavía no publicaste fechas.</div>';
 else{$("availabilityList").innerHTML="";a.forEach(v=>{const row=document.createElement("div");row.className="availability-item";const d=document.createElement("span");d.textContent=pretty(v.session_date);const st=document.createElement("span");st.className=`availability-status ${v.is_available?"open":"closed"}`;st.textContent=v.is_available?"Disponible":"No disponible";const btn=document.createElement("button");btn.className="text-button";btn.textContent=v.is_available?"Bloquear":"Habilitar";btn.onclick=()=>toggle(v);row.append(d,st,btn);$("availabilityList").append(row);});}
 publishedDates=new Set((a||[]).filter(v=>v.is_available).map(v=>v.session_date));
 bookedDates=new Set((b||[]).map(v=>v.session_date));
 renderQuickCalendar();renderSelectionSummary();
}
async function cancel(v){if(!confirm(`¿Cancelar la reserva de ${v.model_name} del ${pretty(v.session_date)}? La fecha volverá a estar disponible.`))return;const {error}=await db.from("bookings").delete().eq("id",v.id);if(error){console.error(error);msg($("adminMessage"),"No se pudo cancelar la reserva.","error");return;}const {error:e2}=await db.from("availability").update({is_available:true}).eq("session_date",v.session_date);if(e2){console.error(e2);msg($("adminMessage"),"Reserva eliminada, pero no se pudo reabrir la fecha.","error");}else msg($("adminMessage"),"Reserva cancelada y fecha habilitada.","success");await load();}
async function toggle(v){const {error}=await db.from("availability").update({is_available:!v.is_available}).eq("id",v.id);if(error){console.error(error);msg($("adminMessage"),"No se pudo actualizar la fecha.","error");}else msg($("adminMessage"),v.is_available?"Fecha bloqueada.":"Fecha habilitada.","success");await load();}
$("quickPrevMonth").addEventListener("click",()=>{quickMonth=new Date(quickMonth.getFullYear(),quickMonth.getMonth()-1,1);renderQuickCalendar();});
$("quickNextMonth").addEventListener("click",()=>{quickMonth=new Date(quickMonth.getFullYear(),quickMonth.getMonth()+1,1);renderQuickCalendar();});
$("clearDatesButton").addEventListener("click",()=>{selectedDates.clear();renderQuickCalendar();renderSelectionSummary();});
$("enableDatesButton").addEventListener("click",async()=>{
 const dates=[...selectedDates].sort();if(!dates.length)return;
 const invalid=dates.find(isPast);if(invalid){msg($("adminMessage"),"La selección contiene una fecha pasada. Quitala para continuar.","error");return;}
 const button=$("enableDatesButton");button.disabled=true;button.textContent="Habilitando…";
 try{
  const occupied=new Set([...bookedDates]);
  const safeDates=dates.filter(date=>!occupied.has(date));
  if(!safeDates.length){msg($("adminMessage"),"Todas las fechas seleccionadas ya tienen reservas. No se modificó ninguna.","error");return;}
  const rows=safeDates.map(session_date=>({session_date,is_available:true}));
  const {error}=await db.from("availability").upsert(rows,{onConflict:"session_date"});if(error)throw error;
  safeDates.forEach(date=>selectedDates.delete(date));renderSelectionSummary();
  const skipped=dates.length-safeDates.length;
  msg($("adminMessage"),skipped?`${safeDates.length} fecha(s) habilitada(s). ${skipped} ya tienen reserva y no se modificaron.`:`¡Listo! ${safeDates.length} fecha(s) habilitada(s).`,skipped?"info":"success");
  await load();
 }catch(error){console.error(error);msg($("adminMessage"),"No se pudieron habilitar las fechas. Revisá los permisos y volvé a intentar.","error");}
 finally{button.innerHTML='Habilitar seleccionadas <span>＋</span>';renderSelectionSummary();}
});
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("loginForm").querySelector("button");btn.disabled=true;const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});btn.disabled=false;if(error){msg($("loginMessage"),"No se pudo iniciar sesión. Revisá correo y contraseña.","error");return;}const {data:ok,error:re}=await db.rpc("is_saile_admin");if(re||ok!==true){await db.auth.signOut();msg($("loginMessage"),"Este usuario no tiene permisos de administrador.","error");return;}$("loginMessage").hidden=true;showDash();await load();});
$("logoutButton").onclick=async()=>{await db.auth.signOut();showLogin();};
$("refreshButton").onclick=load;
(async()=>{const {data:{session}}=await db.auth.getSession();if(session){const {data:ok,error}=await db.rpc("is_saile_admin");if(!error&&ok===true){showDash();await load();return;}await db.auth.signOut();}showLogin();})();
