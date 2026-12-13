 "use client";

import { useMemo, useState } from "react";
import { ArrowRight, ShieldCheck, Star, Clock3, MapPin, Search, Menu, Sparkles, Wrench, Wind, Sofa, Droplets, ChevronDown, CheckCircle2 } from "lucide-react";

const markets = [
  { country: "United Kingdom", cities: ["Bedford", "London"], currency: "GBP", symbol: "£" },
  { country: "United Arab Emirates", cities: ["Dubai"], currency: "AED", symbol: "AED " },
  { country: "Bahrain", cities: ["Manama"], currency: "BHD", symbol: "BHD " }
];
const services = [
  { name: "Home cleaning", detail: "Regular, deep and end-of-tenancy cleaning", icon: Sparkles, price: "From £45", color: "mint" },
  { name: "Plumbing", detail: "Repairs, installations and emergency call-outs", icon: Droplets, price: "From £55", color: "blue" },
  { name: "Electrical", detail: "Safe electrical repairs and installations", icon: Wrench, price: "From £60", color: "sand" },
  { name: "AC servicing", detail: "Air-conditioning cleaning and maintenance", icon: Wind, price: "From £49", color: "lilac" },
  { name: "Sofa & carpet care", detail: "Professional upholstery and carpet cleaning", icon: Sofa, price: "From £39", color: "rose" },
  { name: "Handyman", detail: "Mounting, assembly and home repairs", icon: Wrench, price: "From £40", color: "blue" }
];

export default function Home() {
  const [market, setMarket] = useState("United Kingdom");
  const [city, setCity] = useState("Bedford");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [showCities, setShowCities] = useState(false);
  const current = markets.find(m => m.country === market)!;
  const visible = useMemo(() => services.filter(s => (s.name + " " + s.detail).toLowerCase().includes(query.toLowerCase())), [query]);

  function changeMarket(value: string) {
    const next = markets.find(m => m.country === value)!;
    setMarket(value); setCity(next.cities[0]); setShowCities(false);
  }

  return (
    <main>
      <div className="topline">Trusted home services, thoughtfully delivered <span>•</span> Currently exploring {city}</div>
      <header className="nav wrap">
        <a className="brand" href="#"><span className="brandmark">h</span><span>havenly<span className="brandlight">.</span><small>SERVICES</small></span></a>
        <nav><a href="#services">Services</a><a href="#how">How it works</a><a href="#trust">Why Havenly</a></nav>
        <div className="navright">
          <div className="location">
            <MapPin size={15}/>
            <select aria-label="Choose country" value={market} onChange={e => changeMarket(e.target.value)}>
              {markets.map(m => <option key={m.country}>{m.country}</option>)}
            </select>
            <span className="slash">/</span>
            <select aria-label="Choose city" value={city} onChange={e => setCity(e.target.value)}>
              {current.cities.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button className="login" onClick={() => alert("Customer sign-in will be enabled when authentication is connected.")}>Log in</button>
          <button className="primary small" onClick={() => document.getElementById("services")?.scrollIntoView({behavior:"smooth"})}>Book a service</button>
          <button className="mobilemenu" aria-label="Menu"><Menu/></button>
        </div>
      </header>

      <section className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyedot"/> A BETTER WAY TO CARE FOR YOUR HOME</div>
          <h1>Make room for<br/><em>what matters.</em></h1>
          <p className="hero-sub">Quality home services, delivered by trusted professionals. From the little fixes to the big refreshes, we make home care feel effortless.</p>
          <div className="searchbox">
            <Search size={19}/>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="What does your home need today?" aria-label="Search services"/>
            <button className="primary" onClick={()=>document.getElementById("services")?.scrollIntoView({behavior:"smooth"})}>Explore services <ArrowRight size={16}/></button>
          </div>
          <div className="hero-proof"><span><ShieldCheck size={17}/> Vetted professionals</span><span><Star size={16} fill="currentColor"/> Quality-led service</span><span><Clock3 size={17}/> Convenient booking</span></div>
        </div>
        <div className="hero-art">
          <div className="image-panel">
            <div className="sun"></div>
            <div className="room-window"><div/><div/></div>
            <div className="plant"><i/><i/><i/><b/></div>
            <div className="sofa"><div className="sofa-back"/><div className="sofa-seat"/><div className="sofa-arm left"/><div className="sofa-arm right"/><div className="cushion"/></div>
            <div className="table"><div className="vase"/></div>
            <div className="rug"/>
            <div className="image-caption"><span className="caption-check"><CheckCircle2 size={17}/></span><span><b>Home, taken care of.</b><small>Good people. Beautifully done.</small></span></div>
          </div>
          <div className="floating-note"><span className="note-star">✦</span><span><b>Care you can count on</b><small>Every visit, every detail.</small></span></div>
        </div>
      </section>

      <section className="trustbar" id="trust"><div className="wrap trustgrid"><div><b>People-first service</b><span>Respectful, reliable professionals</span></div><div><b>Quality at every step</b><span>Clear standards and care</span></div><div><b>Simple from start to finish</b><span>Book, manage and relax</span></div><div><b>Local by design</b><span>Services that fit your city</span></div></div></section>

      <section className="services wrap" id="services">
        <div className="sectionhead"><div><div className="eyebrow">THE HAVENLY EDIT</div><h2>How can we help <em>today?</em></h2><p>Thoughtful help for the place you call home.</p></div><a className="textlink" href="#services">Explore all services <ArrowRight size={16}/></a></div>
        <div className="servicegrid">
          {visible.map((s,i)=>{const Icon=s.icon; return <button className={`servicecard ${selected===s.name?"chosen":""}`} key={s.name} onClick={()=>setSelected(s.name)}>
            <span className={`serviceicon ${s.color}`}><Icon size={25}/></span><span className="servicecontent"><b>{s.name}</b><small>{s.detail}</small><strong>{s.price}</strong></span><ArrowRight className="cardarrow" size={18}/>
          </button>})}
        </div>
        {visible.length===0 && <p className="empty">No matching services yet. Try another search.</p>}
        {selected && <div className="selection"><span><CheckCircle2 size={18}/> <b>{selected}</b> selected</span><span>Next: choose a package, date and time.</span><button onClick={()=>alert("Booking checkout is part of the next implementation phase.")}>Continue <ArrowRight size={15}/></button></div>}
      </section>

      <section className="how" id="how"><div className="wrap howinner"><div><div className="eyebrow">A LITTLE MORE EASE</div><h2>Home care, without<br/><em>the homework.</em></h2><p>From finding the right help to the final finishing touch, every step is designed around your time and peace of mind.</p><a href="#services" className="textlink">Find your service <ArrowRight size={16}/></a></div><div className="steps"><div><span>01</span><section><b>Choose what you need</b><p>Explore services and find the right fit for your home.</p></section></div><div><span>02</span><section><b>Pick a time that works</b><p>See availability and arrange a visit around your day.</p></section></div><div><span>03</span><section><b>Leave the rest to us</b><p>Your professional arrives ready to take care of it.</p></section></div></div></div></section>

      <section className="bottomcta wrap"><div><div className="eyebrow">YOUR HOME, YOUR WAY</div><h2>Ready for a little <em>more ease?</em></h2><p>Find the right help for your home, right when you need it.</p></div><button className="primary" onClick={()=>document.getElementById("services")?.scrollIntoView({behavior:"smooth"})}>Browse services <ArrowRight size={17}/></button></section>

      <footer><div className="wrap foot"><a className="brand inverse" href="#"><span className="brandmark">h</span><span>havenly<span className="brandlight">.</span><small>SERVICES</small></span></a><span>Quality home services. Trusted professionals. On demand.</span><span>© 2026 Havenly Services</span></div><div className="wrap footnote">Demo experience · Prices shown are illustrative and not live quotes. Availability and services depend on your selected city.</div></footer>
    </main>
  );
}