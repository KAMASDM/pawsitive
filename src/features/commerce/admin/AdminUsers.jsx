import { PageHeader } from '../../../components/UI/AppUI';
import React, { useEffect, useMemo, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { ChevronDown, RefreshCw, Search, Users } from "lucide-react";
import { functions } from "../../../firebase";
import { ensureCommerceAdminClaim } from "../auth/useCommerceUser";

const cardClass = "rounded-2xl bg-white p-4 shadow-sm border border-slate-100";
const dateText = (value) => value ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value)) : "—";
const timeText = (value) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));
const agoText = (value, now) => {
  if (!value) return "No activity yet";
  const days = Math.floor((now - value) / 86400000);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 30 ? `${days} days ago` : dateText(value);
};

const Stat = ({ label, value, note }) => (
  <div className={cardClass}>
    <p className="text-xs font-black uppercase text-slate-400">{label}</p>
    <p className="mt-1 text-3xl font-black text-slate-950">{value}</p>
    {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
  </div>
);

// Ranked by how many people did it, which is what "most users prefer" means here.
const Ranking = ({ title, hint, items, empty, unit = "actions" }) => {
  const max = items[0]?.users || 0;
  return (
    <section className={cardClass}>
      <h2 className="font-black text-slate-950">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
      {!items.length ? <p className="mt-4 text-sm text-slate-500">{empty}</p> : (
        <ol className="mt-4 space-y-3">
          {items.map((item, index) => (
            <li key={item.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 font-bold text-slate-800"><span className="mr-2 text-slate-400">{index + 1}</span>{item.label}{item.species && <span className="ml-2 text-xs font-semibold capitalize text-slate-400">{item.species}</span>}</span>
                <span className="shrink-0 text-xs text-slate-500"><strong className="text-slate-900">{item.users}</strong> {item.users === 1 ? "user" : "users"} · {item.actions} {item.actions === 1 ? unit.replace(/s$/, "") : unit}</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${index === 0 ? "bg-violet-600" : "bg-violet-300"}`} style={{ width: `${max ? Math.max(4, (item.users / max) * 100) : 0}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

const Timeline = ({ uid }) => {
  const [state, setState] = useState({ loading: true, items: [], error: "" });
  useEffect(() => {
    let active = true;
    httpsCallable(functions, "getAdminUserInsights")({ uid })
      .then(({ data }) => { if (active) setState({ loading: false, items: data.timeline || [], error: "" }); })
      .catch(() => { if (active) setState({ loading: false, items: [], error: "This person’s activity could not be loaded." }); });
    return () => { active = false; };
  }, [uid]);
  if (state.loading) return <p className="text-sm text-slate-500">Loading activity…</p>;
  if (state.error) return <p role="alert" className="text-sm font-semibold text-rose-700">{state.error}</p>;
  if (!state.items.length) return <p className="text-sm text-slate-500">No measured activity in the last 90 days.</p>;
  return (
    <ol className="grid gap-x-8 gap-y-2 md:grid-cols-2">
      {state.items.map((item, index) => (
        <li key={`${item.at}-${index}`} className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 text-sm">
          <span className="min-w-0 text-slate-800">{item.label}{item.type && <span className="ml-2 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-700">{item.type}</span>}</span>
          <time className="shrink-0 text-xs tabular-nums text-slate-500" dateTime={new Date(item.at).toISOString()}>{timeText(item.at)}</time>
        </li>
      ))}
    </ol>
  );
};

const AdminUsers = () => {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState("");
  const [shown, setShown] = useState(50);

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    ensureCommerceAdminClaim()
      .then(() => httpsCallable(functions, "getAdminUserInsights")({ days }))
      .then(({ data }) => { if (active) setReport(data); })
      .catch((err) => { if (active) setError(err?.code === "functions/permission-denied" ? "Admin access is required to view users." : "The user report could not be loaded. Check your connection and that the latest cloud functions are deployed."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days, attempt]);
  useEffect(() => { setShown(50); }, [query, filter, days]);

  const users = report?.users || [];
  const since = report ? report.generatedAt - report.windowDays * 86400000 : 0;
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return users.filter((user) => {
      const matches = filter === "all" || (filter === "active" && (user.actions > 0 || user.sessions > 0 || (user.lastActiveAt || 0) >= since)) || (filter === "quiet" && !(user.actions > 0 || user.sessions > 0 || (user.lastActiveAt || 0) >= since)) || (filter === "new" && (user.joinedAt || 0) >= since) || (filter === "no-pets" && !user.pets);
      return matches && (!term || `${user.name} ${user.email}`.toLowerCase().includes(term));
    });
  }, [users, query, filter, since]);
  const totals = report?.totals;
  const favourite = report?.activityTypes?.[0];

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <PageHeader eyebrow="Pawppy Admin" icon={Users} title="Users and activity" description="Who is using Pawppy, what they do, and what most of them prefer." />
      </div>
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1 rounded-xl bg-white p-1 shadow-sm" role="group" aria-label="Reporting period">
            {[7, 30, 90].map((value) => (
              <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)} className={`rounded-lg px-3 py-2 text-sm font-bold ${days === value ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Last {value} days</button>
            ))}
          </div>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-bold text-slate-700 shadow-sm disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />{loading ? "Loading…" : "Refresh"}</button>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-800">{error}</p>}
        {!report && loading && <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm" role="status">Building the report…</p>}

        {report && <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Users" value={totals.users} note={`${totals.withPets} have added a pet`} />
            <Stat label={`Active · ${report.windowDays} days`} value={totals.activeUsers} note={totals.users ? `${Math.round((totals.activeUsers / totals.users) * 100)}% of all users · ${totals.sessions} sessions` : ""} />
            <Stat label={`New · ${report.windowDays} days`} value={totals.newUsers} />
            <Stat label="Most preferred" value={favourite ? favourite.label : "—"} note={favourite ? `${favourite.users} ${favourite.users === 1 ? "user" : "users"} in this period` : "No measured actions yet"} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Ranking title="What users prefer" hint="Activity types, ranked by the number of users who did them." items={report.activityTypes} empty="No measured actions in this period." />
            <Ranking title="Most visited sections" hint="Parts of the app people opened." items={report.sections} empty="No section visits in this period." unit="visits" />
            <Ranking title="Favourite pet activities" hint="Activity ideas people completed with their pets." items={report.petActivities} empty="No pet activities completed in this period." unit="times" />
          </div>

          <section className={cardClass}>
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <label className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or email" aria-label="Search users" className="w-full bg-transparent text-sm font-semibold outline-none" />
              </label>
              <select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter users" className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold">
                <option value="all">All users</option>
                <option value="active">Active in period</option>
                <option value="quiet">Not active in period</option>
                <option value="new">Joined in period</option>
                <option value="no-pets">No pet added</option>
              </select>
            </div>
            <p className="mt-3 text-xs text-slate-500">{filtered.length} of {users.length} users · sorted by most recently active · select a row to see that person’s activity</p>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs font-black uppercase text-slate-400">
                  <tr><th className="py-2 pr-3">User</th><th className="px-3 py-2">Joined</th><th className="px-3 py-2">Last active</th><th className="px-3 py-2 text-right">Pets</th><th className="px-3 py-2 text-right">Sessions</th><th className="px-3 py-2 text-right">Actions</th><th className="px-3 py-2">Does most</th><th className="py-2 pl-3"><span className="sr-only">Details</span></th></tr>
                </thead>
                <tbody>
                  {filtered.slice(0, shown).map((user) => (
                    <React.Fragment key={user.uid}>
                      <tr className="border-t border-slate-100">
                        <td className="py-3 pr-3"><p className="font-bold text-slate-900">{user.name}</p><p className="break-all text-xs text-slate-500">{user.email || "No email"}</p></td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{dateText(user.joinedAt)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{agoText(user.lastActiveAt, report.generatedAt)}{user.installed && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Installed</span>}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{user.pets}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{user.measurementOff ? "—" : user.sessions}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{user.measurementOff ? "—" : user.actions}</td>
                        <td className="px-3 py-3 text-slate-700">{user.measurementOff ? <span className="text-xs text-slate-500">Measurement turned off</span> : user.topActivity || <span className="text-slate-400">—</span>}</td>
                        <td className="py-3 pl-3 text-right"><button type="button" aria-expanded={open === user.uid} aria-label={`${open === user.uid ? "Hide" : "Show"} activity for ${user.name}`} onClick={() => setOpen(open === user.uid ? "" : user.uid)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"><ChevronDown className={`h-4 w-4 transition ${open === user.uid ? "rotate-180" : ""}`} /></button></td>
                      </tr>
                      {open === user.uid && <tr><td colSpan={8} className="rounded-xl bg-slate-50 p-4"><div className="sticky left-4 max-w-[calc(100vw-98px)] md:max-w-none"><Timeline uid={user.uid} /></div></td></tr>}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
              {!filtered.length && <p className="py-8 text-center text-sm text-slate-500">No users match this search.</p>}
            </div>
            {filtered.length > shown && <button type="button" onClick={() => setShown(shown + 50)} className="mt-3 w-full rounded-xl border border-slate-200 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">Show 50 more</button>}
          </section>

          <p className="text-xs leading-relaxed text-slate-500">Activity comes from Pawppy’s own product measurement, kept for 90 days. {totals.measurementOff > 0 ? `${totals.measurementOff} ${totals.measurementOff === 1 ? "person has" : "people have"} turned measurement off, so their actions are not counted. ` : ""}“Actions” counts things people did, such as completing a routine or saving a record, not page views.</p>
        </>}
      </main>
    </div>
  );
};

export default AdminUsers;
