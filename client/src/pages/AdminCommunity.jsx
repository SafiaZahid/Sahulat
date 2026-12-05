import { useEffect, useState } from 'react';
import api from '../api';
import { Spinner } from '../components/ui';
import { useApp } from '../context/AppContext';
export default function AdminCommunity(){
 const {toast,toastErr}=useApp(); const [items,setItems]=useState(null);
 const load=()=>api.get('/community').then(r=>setItems(r.data.requests)).catch(toastErr);
 useEffect(()=>{load()},[]);
 const update=async(id,status)=>{try{await api.patch(`/community/${id}/status`,{status});toast('Request updated');load()}catch(e){toastErr(e)}};
 if(!items)return <Spinner/>;
 return <div><h1 className="mb-1 text-xl font-extrabold">CommunityCare requests</h1><p className="mb-4 text-sm text-muted">Review support requests and update their progress. A match is not a guarantee of funded or free service.</p><div className="space-y-3">{items.length?items.map(x=><article className="card" key={x._id}><div className="flex flex-wrap items-center justify-between gap-2"><b>{x.kind}</b><span className="pill bg-brand/15 text-brand">{x.status}</span></div><p className="mt-2 text-sm">{x.details}</p><p className="mt-2 text-xs text-muted">{x.customer?.name} · {x.area}</p><select className="input mt-3" value={x.status} onChange={e=>update(x._id,e.target.value)}>{['Submitted','Under review','Matched','Resolved','Unable to assist'].map(s=><option key={s}>{s}</option>)}</select></article>):<div className="card text-sm text-muted">No community requests yet.</div>}</div></div>
}
