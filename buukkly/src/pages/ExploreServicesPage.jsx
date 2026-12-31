import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import client from "../api/client";

const money = (amount, currency = "RWF") =>
  new Intl.NumberFormat("en-RW", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount) || 0);

export default function ExploreServicesPage() {
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [sort,setSort]=useState("recent");
  const [services,setServices]=useState([]);
  const [categories,setCategories]=useState([]);
  const [pagination,setPagination]=useState({page:1,pages:1,total:0});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const requestRef=useRef(0);

  const loadServices=async({search=query,categorySlug=category,sortBy=sort,page=1}={})=>{
    const requestId=++requestRef.current;
    setLoading(true);setError("");
    try{
      const {data}=await client.get("/public/services",{params:{q:search.trim()||undefined,category:categorySlug||undefined,sort:sortBy,limit:24,page}});
      if(requestId!==requestRef.current)return;
      setServices(data.services||[]);
      setPagination(data.pagination||{page,pages:1,total:(data.services||[]).length});
    }catch(err){
      if(requestId===requestRef.current)setError(err.response?.data?.message||"Could not load services. Please try again.");
    }finally{if(requestId===requestRef.current)setLoading(false);}
  };

  useEffect(()=>{
    let alive=true;
    const requestId=++requestRef.current;
    client.get("/public/categories").then(({data})=>{if(alive)setCategories(data.categories||[]);}).catch(()=>{});
    client.get("/public/services",{params:{limit:24,page:1,sort:"recent"}})
      .then(({data})=>{if(alive&&requestId===requestRef.current){setServices(data.services||[]);setPagination(data.pagination||{page:1,pages:1,total:(data.services||[]).length});}})
      .catch(err=>{if(alive)setError(err.response?.data?.message||"Could not load services. Please try again.");})
      .finally(()=>{if(alive)setLoading(false);});
    return()=>{alive=false;requestRef.current+=1;};
  },[]);

  const submit=event=>{event.preventDefault();loadServices({page:1});};
  const changeCategory=value=>{setCategory(value);loadServices({categorySlug:value,page:1});};
  const changeSort=value=>{setSort(value);loadServices({sortBy:value,page:1});};

  return <AppLayout><main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <div className="mb-8 rounded-3xl bg-slate-950 px-6 py-10 text-white sm:px-10">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">Buukkly marketplace · Rwanda</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Find services across Rwanda</h1>
      <p className="mt-3 max-w-2xl text-slate-300">Search active services, compare providers and choose an available appointment.</p>
      <form onSubmit={submit} className="mt-6 flex max-w-3xl flex-col gap-2 sm:flex-row">
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search hair, photography, repairs..." className="min-w-0 flex-1 rounded-xl px-4 py-3 text-slate-900 outline-none"/>
        <button className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400">Search services</button>
      </form>
      <div className="mt-3 flex max-w-3xl flex-col gap-2 sm:flex-row">
        <label className="flex-1 text-sm text-slate-300">Category<select value={category} onChange={e=>changeCategory(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3 py-3 text-slate-900"><option value="">All categories</option>{categories.map(item=><option key={item._id} value={item.slug}>{item.name}</option>)}</select></label>
        <label className="flex-1 text-sm text-slate-300">Sort by<select value={sort} onChange={e=>changeSort(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3 py-3 text-slate-900"><option value="recent">Recently added</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="name">Name</option></select></label>
      </div>
    </div>
    {error&&<div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 text-rose-700"><span>{error}</span><button onClick={()=>loadServices({page:pagination.page||1})} className="font-semibold underline">Try again</button></div>}
    <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-bold text-slate-900">Available services</h2><span className="text-sm text-slate-500">{pagination.total||0} results</span></div>
    {loading?<p className="py-12 text-center text-slate-500">Loading services…</p>:services.length===0?<div className="rounded-2xl border border-dashed p-10 text-center text-slate-500">No active services found. Try another search or category.</div>:<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map(service=><article key={service._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {service.media?.[0]?.url?<img src={service.media[0].thumbnailUrl||service.media[0].url} alt={service.name} className="h-44 w-full object-cover"/>:<div className="flex h-44 items-center justify-center bg-emerald-50 text-4xl font-bold text-emerald-700">{service.name?.slice(0,1)}</div>}
      <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{service.category?.name||"Service"}</p><h3 className="mt-2 text-lg font-bold text-slate-900">{service.name}</h3><p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-600">{service.description||"Contact this provider to learn more."}</p><p className="mt-4 text-lg font-bold text-slate-900">{money(service.pricing?.amount,service.pricing?.currency)}{service.pricing?.isFrom?<span className="ml-1 text-xs font-normal text-slate-500">from</span>:null}</p><p className="mt-1 text-sm text-slate-500">By {service.provider?.businessName||service.provider?.name||"Buukkly provider"}</p><Link to={`/services/view/${service._id}`} className="mt-5 inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700">View and book</Link></div>
    </article>)}</div>}
    {!loading&&pagination.pages>1&&<nav aria-label="Marketplace pages" className="mt-8 flex items-center justify-center gap-4"><button disabled={pagination.page<=1} onClick={()=>loadServices({page:pagination.page-1})} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button><span className="text-sm text-slate-600">Page {pagination.page} of {pagination.pages}</span><button disabled={pagination.page>=pagination.pages} onClick={()=>loadServices({page:pagination.page+1})} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40">Next</button></nav>}
  </main></AppLayout>;
}
