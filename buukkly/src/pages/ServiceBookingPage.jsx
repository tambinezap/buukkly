import { useEffect,useState } from "react";
import { Link,useParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import client from "../api/client";
import { requestPublicBookingOtp,verifyPublicBookingOtp,createPublicBooking } from "../api/public";

export default function ServiceBookingPage(){
 const {id}=useParams();
 const [service,setService]=useState(null),[date,setDate]=useState(""),[slots,setSlots]=useState([]),[slotsDate,setSlotsDate]=useState(""),[startTime,setStartTime]=useState("");
 const [profile,setProfile]=useState({name:"",email:"",customerPhone:"",notes:""});
 const [emailOtp,setEmailOtp]=useState(""),[otpSent,setOtpSent]=useState(false);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[sendingOtp,setSendingOtp]=useState(false);
 const [message,setMessage]=useState(""),[error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  client.get(`/public/services/${encodeURIComponent(id)}`).then(({data})=>{if(alive)setService(data.service);}).catch(e=>setError(e.response?.data?.message||"Service not found.")).finally(()=>{if(alive)setLoading(false);});
  if(localStorage.getItem("token"))client.get("/auth/me").then(({data})=>{if(alive)setProfile(p=>({...p,name:data.user?.name||"",email:data.user?.email||""}));}).catch(()=>{});
  return()=>{alive=false;};
 },[id]);
 useEffect(()=>{if(!date||!service?._id)return;let alive=true;client.get(`/services/${service._id}/slots`,{params:{date}}).then(({data})=>{if(alive){setSlots(data.slots||[]);setSlotsDate(date);setStartTime("");setError("");}}).catch(e=>{if(alive){setSlots([]);setSlotsDate(date);setStartTime("");setError(e.response?.data?.message||"Could not load available times.");}});return()=>{alive=false;};},[date,service?._id]);
 const slotsLoading=Boolean(date&&service?._id&&slotsDate!==date);
 const sendOtp=async()=>{setError("");setMessage("");if(!profile.email)return setError("Enter your email first.");setSendingOtp(true);try{await requestPublicBookingOtp(profile.email);setOtpSent(true);setMessage("A verification code has been sent to your email.");}catch(e){setError(e.response?.data?.message||"Could not send verification code.");}finally{setSendingOtp(false);}};
 const submit=async(e)=>{e.preventDefault();setError("");setMessage("");if(!startTime)return setError("Choose an available time.");if(!otpSent||!emailOtp.trim())return setError("Request and enter your email verification code.");setSaving(true);try{await verifyPublicBookingOtp({customerEmail:profile.email,emailOtp});const {data}=await createPublicBooking(service.provider.slug,{serviceId:service._id,customerName:profile.name,customerEmail:profile.email,customerPhone:profile.customerPhone,notes:profile.notes,date,startTime,emailOtp});if(data.checkoutUrl){window.location.assign(data.checkoutUrl);return;}setMessage(`Booking confirmed. Reference: ${String(data.booking?._id||"").slice(-8).toUpperCase()}.`);setSlots(prev=>prev.filter(slot=>slot.startTime!==startTime));setStartTime("");setOtpSent(false);setEmailOtp("");}catch(e){setError(e.response?.data?.message||"Booking could not be completed.");}finally{setSaving(false);}};
 if(loading)return <AppLayout><p className="p-10 text-center">Loading service…</p></AppLayout>;
 if(!service)return <AppLayout><main className="mx-auto max-w-3xl p-8"><p className="text-rose-700">{error||"Service not found."}</p><Link to="/explore" className="mt-4 inline-block text-emerald-700">Back to marketplace</Link></main></AppLayout>;
 const price=new Intl.NumberFormat("en-RW",{style:"currency",currency:service.pricing?.currency||"RWF",maximumFractionDigits:0}).format(Number(service.pricing?.amount)||0);
 return <AppLayout><main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
  <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white">{service.media?.[0]?.url?<img src={service.media[0].url} alt={service.name} className="h-64 w-full object-cover"/>:<div className="flex h-64 items-center justify-center bg-emerald-50 text-5xl font-bold text-emerald-700">{service.name.slice(0,1)}</div>}<div className="p-6"><p className="text-sm font-semibold text-emerald-700">{service.category?.name||"Service"}</p><h1 className="mt-2 text-3xl font-bold text-slate-950">{service.name}</h1><p className="mt-3 text-slate-600">{service.description}</p><p className="mt-5 text-2xl font-bold">{price}</p><p className="mt-1 text-sm text-slate-500">Provided by {service.provider?.businessName||service.provider?.name}</p><p className="mt-1 text-sm text-slate-500">{service.timing?.durationMinutes} minutes</p></div></section>
  <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-2xl font-bold text-slate-950">Book this service</h2><p className="mt-2 text-sm text-slate-600">Choose a date, available time and verify your email.</p>
   {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message} {localStorage.getItem("token")&&<>View it in <Link to="/my-bookings" className="font-semibold underline">My bookings</Link>.</>}</p>}
   <form onSubmit={submit} className="mt-6 space-y-4">
    <label className="block text-sm font-medium">Appointment date<input required type="date" min={new Intl.DateTimeFormat("en-CA",{timeZone:service.provider?.timezone||"Africa/Kigali"}).format(new Date())} value={date} onChange={e=>setDate(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
    {date&&<div><p className="mb-2 text-sm font-medium">Available times</p>{slotsLoading?<p className="text-sm text-slate-500">Checking availability…</p>:slots.length?<div className="grid grid-cols-3 gap-2">{slots.map(slot=><button type="button" key={slot.startTime} onClick={()=>setStartTime(slot.startTime)} className={`rounded-lg border px-3 py-2 text-sm ${startTime===slot.startTime?"border-emerald-600 bg-emerald-50 text-emerald-800":"border-slate-200"}`}>{slot.startTime}</button>)}</div>:<p className="text-sm text-slate-500">No available times for this date.</p>}</div>}
    <label className="block text-sm font-medium">Your name<input required value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
    <label className="block text-sm font-medium">Email<input required type="email" value={profile.email} onChange={e=>{setProfile({...profile,email:e.target.value});setOtpSent(false);setEmailOtp("");}} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
    <button type="button" disabled={sendingOtp||!profile.email} onClick={sendOtp} className="w-full rounded-xl border border-emerald-600 px-4 py-2.5 font-semibold text-emerald-700 disabled:opacity-50">{sendingOtp?"Sending…":otpSent?"Resend verification code":"Send email verification code"}</button>
    {otpSent&&<label className="block text-sm font-medium">Email verification code<input required inputMode="numeric" value={emailOtp} onChange={e=>setEmailOtp(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>}
    <label className="block text-sm font-medium">Phone (optional)<input value={profile.customerPhone} onChange={e=>setProfile({...profile,customerPhone:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
    <label className="block text-sm font-medium">Notes (optional)<textarea rows="3" value={profile.notes} onChange={e=>setProfile({...profile,notes:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"/></label>
    <button disabled={saving||slotsLoading||!date||!startTime||!otpSent} className="w-full rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white disabled:opacity-50">{saving?"Confirming booking…":"Confirm booking"}</button>
   </form><p className="mt-4 text-xs text-slate-500">You can book with or without an account. Sign in with the same email to see bookings in your account. Paid services continue to secure checkout.</p>
  </section>
 </main></AppLayout>;
}
