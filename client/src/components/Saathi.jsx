import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Send, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export default function Saathi() {
  const { lang, toast } = useApp();
  const [open,setOpen]=useState(false), [text,setText]=useState(''), [answer,setAnswer]=useState(''), [listening,setListening]=useState(false);
  const rec=useRef(null);
  const start=()=>{
    if(!SpeechRecognition){toast('Voice input is not supported in this browser. You can type instead.','error');return;}
    const r=new SpeechRecognition(); rec.current=r; r.lang=lang==='ur'?'ur-PK':'en-PK'; r.interimResults=false; r.onstart=()=>setListening(true); r.onend=()=>setListening(false); r.onerror=()=>setListening(false); r.onresult=(e)=>setText(e.results[0][0].transcript); r.start();
  };
  useEffect(()=>()=>{try{rec.current?.stop()}catch{}},[]);
  const submit=()=>{
    const q=text.trim(); if(!q)return;
    const lower=q.toLowerCase();
    let result='I can help you find home services, healthcare appointments, tutors or community support. Tell me your service and area, then explore the matching providers.';
    if(/plumb|electric|پلمبر|الیکٹر|plumber/.test(lower)) result='For home repairs, open Home Services and choose a verified provider. Add your area and preferred time to compare available options.';
    else if(/doctor|clinic|health|ڈاکٹر|طبی/.test(lower)) result='For healthcare access, explore HealthAccess in CommunityCare and browse available healthcare appointments.';
    else if(/tutor|teacher|تعلیم|استاد/.test(lower)) result='For tutoring, choose LearnTogether in CommunityCare to discover learning support.';
    else if(/elder|old|بزرگ/.test(lower)) result='For an older family member, choose ElderCare in CommunityCare and submit a support request.';
    else if(/karachi|کراچی/.test(lower)) result='I heard Karachi. Select your service category and set Karachi or your local area in the search filters.';
    setAnswer(result);
  };
  const speak=()=>{if(!answer||!window.speechSynthesis)return; const u=new SpeechSynthesisUtterance(answer);u.lang=lang==='ur'?'ur-PK':'en-PK';window.speechSynthesis.cancel();window.speechSynthesis.speak(u)};
  return <div className="fixed bottom-24 end-4 z-40">
    {open&&<div className="mb-3 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-card p-4 shadow-2xl"><div className="flex items-center justify-between"><div className="flex items-center gap-2 font-bold"><span className="rounded-xl bg-brand/15 p-2 text-brand"><Sparkles className="h-4 w-4"/></span>Sahulat Saathi</div><button onClick={()=>setOpen(false)} aria-label="Close"><X className="h-4 w-4"/></button></div><p className="mt-2 text-xs leading-5 text-muted">Speak or type in Urdu, English or Roman Urdu. Voice support depends on your browser.</p><div className="mt-3 flex gap-2"><input className="input min-w-0" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()} placeholder="What help do you need?"/><button className="btn-primary !px-3" onClick={submit}><Send className="h-4 w-4"/></button></div><div className="mt-2 flex gap-2"><button className={`btn-ghost flex-1 ${listening?'border-rose-500 text-rose-500':''}`} onClick={start}>{listening?<MicOff className="h-4 w-4"/>:<Mic className="h-4 w-4"/>}{listening?'Listening…':'Speak'}</button><button className="btn-ghost flex-1" onClick={speak}><Volume2 className="h-4 w-4"/>Read aloud</button></div>{answer&&<div className="mt-3 rounded-xl bg-card2 p-3 text-sm leading-6">{answer}</div>}</div>}
    <button onClick={()=>setOpen(v=>!v)} className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-xl shadow-brand/40 ring-4 ring-bg" aria-label="Open Sahulat Saathi"><Mic className="h-6 w-6"/></button>
  </div>;
}
