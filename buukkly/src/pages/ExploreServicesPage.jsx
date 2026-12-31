import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import client from "../api/client";

const money = (amount, currency = "RWF") =>
  new Intl.NumberFormat("en-RW", { style: "currency", currency, maximumFractionDigits: 0 }).format((Number(amount) || 0) / 100);

export default function ExploreServicesPage() {
  const [query, setQuery] = useState("");
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadServices = async (search = query) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await client.get("/public/services", { params: { q: search, limit: 50, sort: "recent" } });
      setServices(data.services || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load services. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadServices(""); }, []);

  const submit = (event) => {
    event.preventDefault();
    loadServices(query);
  };

  return (
    <AppLayout>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 rounded-3xl bg-slate-950 px-6 py-10 text-white sm:px-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-300">Buukkly marketplace</p>
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Find services across Rwanda</h1>
          <p className="mt-3 max-w-2xl text-slate-300">Discover local professionals and book a time that works for you.</p>
          <form onSubmit={submit} className="mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search hair, photography, repairs..." className="min-w-0 flex-1 rounded-xl px-4 py-3 text-slate-900 outline-none" />
            <button className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-400">Search services</button>
          </form>
        </div>
        {error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-4 text-rose-700">{error}</p>}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Available services</h2>
          <span className="text-sm text-slate-500">{services.length} results</span>
        </div>
        {loading ? <p className="py-12 text-center text-slate-500">Loading services…</p> :
          services.length === 0 ? <div className="rounded-2xl border border-dashed p-10 text-center text-slate-500">No active services found. Try another search.</div> :
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <article key={service._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {service.media?.[0]?.url ? <img src={service.media[0].thumbnailUrl || service.media[0].url} alt={service.name} className="h-44 w-full object-cover" /> : <div className="flex h-44 items-center justify-center bg-emerald-50 text-4xl font-bold text-emerald-700">{service.name?.slice(0,1)}</div>}
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{service.category?.name || "Service"}</p>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{service.name}</h3>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-600">{service.description || "Contact this provider to learn more."}</p>
                  <p className="mt-4 text-lg font-bold text-slate-900">{money(service.pricing?.amount, service.pricing?.currency)}{service.pricing?.isFrom ? <span className="ml-1 text-xs font-normal text-slate-500">from</span> : null}</p>
                  <p className="mt-1 text-sm text-slate-500">By {service.provider?.businessName || service.provider?.name || "Buukkly provider"}</p>
                  <Link to={`/services/view/${service._id}`} className="mt-5 inline-flex w-full justify-center rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700">View and book</Link>
                </div>
              </article>
            ))}
          </div>}
      </main>
    </AppLayout>
  );
}
