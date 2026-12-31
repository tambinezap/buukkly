import { useEffect,useState } from "react";
import AppLayout from "../components/AppLayout";
import client from "../api/client";
export default function ProviderBookingsPage(){
 const [bookings,setBookings]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[busy,setBusy]=useState("");
 const load=async()=>{setLoading(true);try{const {data}=await client.get("/bookings");setBookings(data.bookings||[]);setError("");}catch(e){setError(e.response?.data?.message||"Could not load bookings.");}finally{setLoading(false);}};
 useEffect(()=>{
  let active=true;
  client.get("/bookings")
   .then(({data})=>{if(active){setBookings(data.bookings||[]);setError("");}})
   .catch(e=>{if(active)setError(e.response?.data?.message||"Could not load bookings.");})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[]);
 const update=async(id,status)=>{setBusy(id);setError("");try{await client.patch(`/bookings/${id}/status`,{status});await load();}catch(e){setError(e.response?.data?.message||"Could not update booking.");}finally{setBusy("");}};
 const actions=b=>b.status==="pending"?["confirmed","cancelled"]:b.status==="pending_payment"?[]:b.status==="confirmed"?["completed","cancelled","no_show"]:b.status==="payment_failed"?["pending_payment","cancelled"]:[];
 return <AppLayout><main className="mx-auto max-w-6xl px-4 py-8 sm:px-6"><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Provider workspace</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Customer bookings</h1><p className="mt-2 text-slate-600">Review appointments and update their status.</p>{error&&<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-rose-700">{error}</p>}{loading?<p className="py-10 text-center text-slate-500">Loading bookings…</p>:bookings.length===0?<p className="mt-8 rounded-2xl border border-dashed p-10 text-center text-slate-500">No customer bookings yet.</p>:<div className="mt-7 space-y-4">{bookings.map(b=><article key={b._id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-slate-900">{b.serviceName||b.service?.name||"Service"}</h2><p className="mt-1 text-sm text-slate-600">{b.customerName} · {b.customerEmail}</p><p className="mt-1 text-sm text-slate-500">{b.dateKey||b.date} · {b.startTime}–{b.endTime}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize">{String(b.status).replaceAll("_"," ")}</span></div>{b.notes&&<p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Note: {b.notes}</p>}<div className="mt-4 flex flex-wrap gap-2">{actions(b).map(status=><button key={status} disabled={busy===b._id} onClick={()=>update(b._id,status)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold capitalize disabled:opacity-50">{busy===b._id?"Updating…":status.replaceAll("_"," ")}</button>)}</div></article>)}</div>}</main></AppLayout>;
}