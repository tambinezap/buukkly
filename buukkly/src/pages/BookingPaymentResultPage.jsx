import { useEffect,useState } from "react";
import { Link,useSearchParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { getPublicBookingStatus,cancelPublicBookingPayment } from "../api/public";

export default function BookingPaymentResultPage({cancelled=false}){
 const [params]=useSearchParams();
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  const run=async()=>{
   try{
    if(cancelled){
     const bookingId=params.get("booking_id");
     if(bookingId)await cancelPublicBookingPayment(bookingId);
     if(alive)setMessage("Checkout was not completed. Your booking has not been confirmed.");
    }else{
     const sessionId=params.get("session_id");
     if(!sessionId)throw new Error("Payment reference is missing.");
     const {data}=await getPublicBookingStatus(sessionId);
     if(alive)setMessage(data.booking?.status==="confirmed"?"Payment received and your booking is confirmed.":"We received your checkout response. Your booking status is being verified.");
    }
   }catch(e){if(alive)setError(e.response?.data?.message||e.message||"Could not verify booking status.");}
   finally{if(alive)setLoading(false);}
  };
  run();return()=>{alive=false;};
 },[cancelled,params]);
 return <AppLayout><main className="mx-auto max-w-2xl px-4 py-16"><div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><div className="text-4xl">{cancelled?"↩":"✓"}</div><h1 className="mt-4 text-2xl font-bold text-slate-950">{cancelled?"Checkout cancelled":"Booking payment result"}</h1>{loading?<p className="mt-3 text-slate-500">Checking your booking…</p>:error?<p role="alert" className="mt-3 text-rose-700">{error}</p>:<p role="status" className="mt-3 text-slate-600">{message}</p>}<div className="mt-6 flex flex-wrap justify-center gap-3"><Link to="/explore" className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Explore services</Link>{localStorage.getItem("token")&&<Link to="/my-bookings" className="rounded-xl border px-5 py-3 text-sm font-semibold">My bookings</Link>}</div></div></main></AppLayout>;
}
