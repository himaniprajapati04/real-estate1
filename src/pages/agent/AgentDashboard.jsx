import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import RealTimeChat from "../../components/RealTimeChat"

// ─── BASE URLS ───────────────────────────────────────────────
const BASE = "http://localhost:5000";
const API  = `${BASE}/api`;
// ⚠️  KEY: properties endpoint is at BASE/properties (no /api)
//          tasks & visits are at API/agent/...

// ═══════════════════════════════════════════════════════════════
// CONSTANTS & HELPERS
// ═══════════════════════════════════════════════════════════════
const STAGES       = ["client_request","admin_assigns","agent_contacts","client_confirms","property_visit","registration","complaint_closed","feedback"];
const STAGE_LABELS = ["Client Request","Admin Assigns","Agent Contacts","Client Confirms","Property Visit","Registration","Complaint Closed","Feedback"];
const STAGE_ICONS  = ["📋","👤","📞","✅","🏡","📝","🔒","⭐"];
const STAGE_DESC   = [
  "Client has submitted a property request",
  "Admin is reviewing and will assign an agent",
  "Agent needs to contact the client",
  "Waiting for client to confirm agent assignment",
  "Property site visit to be conducted",
  "Property registration paperwork in progress",
  "All complaints resolved, deal closing",
  "Deal complete — collect client feedback",
];
const AGENT_STAGES = new Set([2, 4, 5, 6]);

const fmt = (n) => {
  if (!n && n !== 0) return "—";
  n = Number(n);
  if (n >= 10000000) return `₹${(n/10000000).toFixed(2)}Cr`;
  if (n >= 100000)   return `₹${(n/100000).toFixed(2)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};
const fmtDate = (d) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
};
const ago = (ts) => {
  if (!ts) return "";
  const s = Math.floor((Date.now() - new Date(ts)) / 1000);
  if (s < 60)    return `${s}s ago`;
  if (s < 3600)  return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
};
const daysUntil = (d) => {
  if (!d) return null;
  return Math.ceil((new Date(d) - Date.now()) / 86400000);
};

// ═══════════════════════════════════════════════════════════════
// MOCK FALLBACK DATA  (used only when real API is unreachable)
// ═══════════════════════════════════════════════════════════════
const MOCK_AGENT = { id:6, name:"Agent", email:"agent@gmail.com", phone:"", role:"agent", created_at:new Date().toISOString() };
const MOCK_DEALS = [
  { id:3,  user_id:6, property_id:3,  agent_id:6, status:"client_confirms", visit_date:"2026-04-05", phone:"1234567890", message:"Interested in beach house", created_at:"2026-03-14T09:30:53", updated_at:"2026-03-14T10:23:31", full_name:"Riti Patel",  client_email:"patelriti96@gmail.com", title:"Beach House",  price:750000, location:"Miami",       type:"Villas", purpose:"rent" },
  { id:11, user_id:5, property_id:15, agent_id:6, status:"agent_contacts",  visit_date:"2026-04-12", phone:"9876543210", message:"Looking to buy urgently",   created_at:"2026-03-14T15:53:29", updated_at:"2026-03-14T17:04:08", full_name:"Admin User", client_email:"admin@gmail.com",       title:"Luxury Flat",  price:62720,  location:"Gandhinager", type:"Flats",  purpose:"buy"  },
  { id:8,  user_id:5, property_id:15, agent_id:6, status:"property_visit",  visit_date:"2026-04-18", phone:"9876543210", message:"Want to see amenities",     created_at:"2026-03-14T11:04:41", updated_at:"2026-03-14T15:52:05", full_name:"Admin User", client_email:"admin@gmail.com",       title:"Luxury Flat",  price:62720,  location:"Gandhinager", type:"Flats",  purpose:"buy"  },
];
const MOCK_VISITS = [
  { id:1, user_id:6, name:"Riti Patel",  phone:"123456789",  visit_date:"2026-04-05", message:"Available after 10am",      property_ids:"14,15", created_at:"2026-03-14T08:33:30" },
  { id:2, user_id:5, name:"Admin User",  phone:"1234567890", visit_date:"2026-04-18", message:"Morning visits on weekends", property_ids:"3,15",  created_at:"2026-03-14T09:30:53" },
];
const MOCK_PROPERTIES = [
  { id:3,  title:"Beach House", price:750000, location:"Miami",       type:"Villas", purpose:"rent", featured:1, bedrooms:5, bathrooms:4, area:"4200 sq ft", amenities:["Pool","Garden","Parking"] },
  { id:15, title:"Luxury Flat", price:62720,  location:"Gandhinager", type:"Flats",  purpose:"buy",  featured:0, bedrooms:3, bathrooms:2, area:"1650 sq ft", amenities:["Gym","Parking"]           },
  { id:17, title:"Villa",       price:80200,  location:"Gandhinager", type:"Villas", purpose:"rent", featured:0, bedrooms:4, bathrooms:3, area:"3000 sq ft", amenities:["Pool","Garden","Parking"]  },
];

// ═══════════════════════════════════════════════════════════════
// REUSABLE COMPONENTS
// ═══════════════════════════════════════════════════════════════
function Toast({ toasts, remove }) {
  return (
    <div className="ag-toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`ag-toast ag-toast-${t.type}`}>
          <span className="ag-toast-icon">{t.type==="success"?"✓":t.type==="error"?"✕":"ℹ"}</span>
          <span className="ag-toast-msg">{t.msg}</span>
          <button className="ag-toast-close" onClick={() => remove(t.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

function Badge({ type, size="sm" }) {
  const map = { buy:"green", rent:"blue", Villas:"gold", Flats:"purple", "Farm Houses":"amber", Commercial:"amber", Houses:"cyan" };
  return <span className={`ag-badge ag-badge-${map[type]||"gray"} ag-badge-${size}`}>{type}</span>;
}

function Avatar({ name, size=32 }) {
  const initials = name ? name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase() : "?";
  const colors   = ["#E8A645","#3B82F6","#22C55E","#A855F7","#06B6D4","#EF4444"];
  const color    = colors[(name?.charCodeAt(0)||0) % colors.length];
  return (
    <div className="ag-avatar" style={{ width:size, height:size, background:`${color}22`, border:`1px solid ${color}44`, fontSize:size*0.35 }}>
      {initials}
    </div>
  );
}

function StatCard({ icon, label, value, sub, color, onClick }) {
  return (
    <div className={`ag-stat ag-stat-${color} ${onClick?"ag-stat-click":""}`} onClick={onClick}>
      <div className="ag-stat-top"><div className="ag-stat-icon-wrap">{icon}</div></div>
      <div className="ag-stat-val">{value}</div>
      <div className="ag-stat-label">{label}</div>
      {sub && <div className="ag-stat-sub">{sub}</div>}
    </div>
  );
}

function ProgressPipeline({ status }) {
  const idx = STAGES.indexOf(status);
  return (
    <div className="ag-pipeline">
      {STAGES.map((s, i) => {
        const done   = i < idx;
        const active = i === idx;
        return (
          <React.Fragment key={s}>
            <div className={`ag-pip-step ${done?"done":active?"active":""}`} title={STAGE_LABELS[i]}>
              <div className="ag-pip-dot">{done ? "✓" : active ? STAGE_ICONS[i] : <span>{i+1}</span>}</div>
              <div className="ag-pip-lbl">{STAGE_LABELS[i]}</div>
            </div>
            {i < STAGES.length-1 && <div className={`ag-pip-line ${done?"done":""}`} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MODALS
// ═══════════════════════════════════════════════════════════════
function DealDetailModal({ deal, onClose, onAdvance }) {
  if (!deal) return null;
  const idx      = STAGES.indexOf(deal.status);
  const canAct   = AGENT_STAGES.has(idx) && idx < STAGES.length - 1;
  const daysLeft = daysUntil(deal.visit_date);
  return (
    <div className="ag-overlay" onClick={onClose}>
      <div className="ag-modal ag-modal-lg" onClick={e=>e.stopPropagation()}>
        <div className="ag-modal-head">
          <div className="ag-modal-head-left">
            <div className="ag-modal-tag">Deal #{deal.id}</div>
            <h2 className="ag-modal-title">{deal.title}</h2>
            <div className="ag-modal-sub">📍 {deal.location} &nbsp;·&nbsp; {fmt(deal.price)} &nbsp;·&nbsp; <Badge type={deal.purpose}/> <Badge type={deal.type}/></div>
          </div>
          <button className="ag-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="ag-modal-body">
          <div className="ag-modal-section">
            <div className="ag-section-label">Deal Progress</div>
            <ProgressPipeline status={deal.status}/>
            <div className="ag-stage-desc">
              <span className="ag-stage-icon-lg">{STAGE_ICONS[idx]}</span>
              <div>
                <div className="ag-stage-current">{STAGE_LABELS[idx]}</div>
                <div className="ag-stage-hint">{STAGE_DESC[idx]}</div>
              </div>
            </div>
          </div>
          <div className="ag-modal-2col">
            <div className="ag-modal-section">
              <div className="ag-section-label">Client Information</div>
              <div className="ag-info-card">
                <Avatar name={deal.full_name} size={40}/>
                <div className="ag-info-card-body">
                  <div className="ag-info-name">{deal.full_name||"—"}</div>
                  <div className="ag-info-row">✉ {deal.client_email||"—"}</div>
                  <div className="ag-info-row">📞 {deal.phone||"—"}</div>
                  <div className="ag-info-row">📅 Requested: {fmtDate(deal.created_at)}</div>
                  <div className="ag-info-row">🔄 Updated: {ago(deal.updated_at)}</div>
                </div>
              </div>
            </div>
            <div className="ag-modal-section">
              <div className="ag-section-label">Property Details</div>
              <div className="ag-prop-detail-grid">
                {deal.bedrooms>0  && <div className="ag-prop-spec"><span>🛏</span><strong>{deal.bedrooms}</strong><span>Beds</span></div>}
                {deal.bathrooms>0 && <div className="ag-prop-spec"><span>🚿</span><strong>{deal.bathrooms}</strong><span>Baths</span></div>}
                {deal.area        && <div className="ag-prop-spec"><span>📐</span><strong>{deal.area}</strong><span>Area</span></div>}
              </div>
              {deal.amenities?.length>0 && <div className="ag-amenities-wrap">{deal.amenities.map(a=><span key={a} className="ag-amenity-chip">{a}</span>)}</div>}
              {deal.overview && <div className="ag-overview-text">"{deal.overview}"</div>}
            </div>
          </div>
          {deal.visit_date && (
            <div className="ag-modal-section">
              <div className="ag-section-label">Scheduled Visit</div>
              <div className={`ag-visit-banner ${daysLeft!==null&&daysLeft<0?"past":daysLeft!==null&&daysLeft<=3?"urgent":""}`}>
                <span className="ag-visit-banner-icon">📅</span>
                <div>
                  <div className="ag-visit-banner-date">{fmtDate(deal.visit_date)}</div>
                  <div className="ag-visit-banner-note">
                    {daysLeft===null?"":daysLeft<0?`Visit was ${Math.abs(daysLeft)} days ago`:daysLeft===0?"Visit is today!":daysLeft===1?"Visit is tomorrow!":`${daysLeft} days remaining`}
                  </div>
                </div>
                {deal.phone && <a href={`tel:${deal.phone}`} className="ag-call-btn">📞 Call Client</a>}
              </div>
            </div>
          )}
          {deal.message && (
            <div className="ag-modal-section">
              <div className="ag-section-label">Client Message</div>
              <div className="ag-msg-block">"{deal.message}"</div>
            </div>
          )}
        </div>
        <div className="ag-modal-foot">
          {deal.phone        && <a href={`tel:${deal.phone}`}           className="ag-btn ag-btn-secondary">📞 Call Client</a>}
          {deal.client_email && <a href={`mailto:${deal.client_email}`} className="ag-btn ag-btn-secondary">✉ Email Client</a>}
          <div style={{flex:1}}/>
          <button className="ag-btn ag-btn-ghost" onClick={onClose}>Close</button>
          {canAct && <button className="ag-btn ag-btn-primary" onClick={()=>{onAdvance(deal);onClose();}}>Advance → {STAGE_LABELS[idx+1]}</button>}
          {!canAct && idx<STAGES.length-1 && <div className="ag-waiting-tag">⏳ Waiting for {idx===1||idx===3?"client":"admin"}</div>}
        </div>
      </div>
    </div>
  );
}

function ConfirmModal({ deal, onConfirm, onCancel }) {
  if (!deal) return null;
  const idx = STAGES.indexOf(deal.status);
  return (
    <div className="ag-overlay" onClick={onCancel}>
      <div className="ag-confirm-box" onClick={e=>e.stopPropagation()}>
        <div className="ag-confirm-icon">🔄</div>
        <h3>Advance Deal</h3>
        <p>Move <strong>{deal.full_name}</strong>'s deal for <strong>{deal.title}</strong> from <em>{STAGE_LABELS[idx]}</em> to <em className="ag-accent">{STAGE_LABELS[idx+1]}</em>?</p>
        <div className="ag-confirm-actions">
          <button className="ag-btn ag-btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="ag-btn ag-btn-primary" onClick={onConfirm}>Yes, Advance</button>
        </div>
      </div>
    </div>
  );
}

function PropertyDetailModal({ property, myDeals, onClose }) {
  if (!property) return null;
  const activeDeals = myDeals.filter(d=>d.property_id===property.id && !["feedback","complaint_closed"].includes(d.status));
  return (
    <div className="ag-overlay" onClick={onClose}>
      <div className="ag-modal ag-modal-lg" onClick={e=>e.stopPropagation()}>
        <div className="ag-modal-head">
          <div className="ag-modal-head-left">
            <div className="ag-modal-tag">Property #{property.id}</div>
            <h2 className="ag-modal-title">{property.title}</h2>
            <div className="ag-modal-sub">📍 {property.location} &nbsp;·&nbsp; {fmt(property.price)} &nbsp;·&nbsp; <Badge type={property.purpose}/> <Badge type={property.type}/></div>
          </div>
          <button className="ag-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="ag-modal-body">
          <div className="ag-modal-2col">
            <div className="ag-modal-section">
              <div className="ag-section-label">Specifications</div>
              <div className="ag-prop-detail-grid">
                {property.bedrooms>0  && <div className="ag-prop-spec"><span>🛏</span><strong>{property.bedrooms}</strong><span>Beds</span></div>}
                {property.bathrooms>0 && <div className="ag-prop-spec"><span>🚿</span><strong>{property.bathrooms}</strong><span>Baths</span></div>}
                {property.area        && <div className="ag-prop-spec"><span>📐</span><strong>{property.area}</strong><span>Area</span></div>}
              </div>
            </div>
            <div className="ag-modal-section">
              <div className="ag-section-label">Amenities</div>
              <div className="ag-amenities-wrap">{(property.amenities||[]).map(a=><span key={a} className="ag-amenity-chip">{a}</span>)}</div>
            </div>
          </div>
          {property.overview && <div className="ag-modal-section"><div className="ag-section-label">Overview</div><div className="ag-overview-text">"{property.overview}"</div></div>}
          {activeDeals.length>0 && (
            <div className="ag-modal-section">
              <div className="ag-section-label">Your Active Deals on This Property</div>
              {activeDeals.map(d=>(
                <div key={d.id} className="ag-prop-deal-row">
                  <Avatar name={d.full_name} size={28}/>
                  <span className="ag-prop-deal-client">{d.full_name}</span>
                  <span className="ag-prop-deal-stage">{STAGE_ICONS[STAGES.indexOf(d.status)]} {STAGE_LABELS[STAGES.indexOf(d.status)]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileModal({ agent, stats, onClose }) {
  return (
    <div className="ag-overlay" onClick={onClose}>
      <div className="ag-modal ag-modal-sm" onClick={e=>e.stopPropagation()}>
        <div className="ag-modal-head">
          <h2 className="ag-modal-title">My Profile</h2>
          <button className="ag-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="ag-modal-body">
          <div className="ag-profile-hero">
            <Avatar name={agent.name} size={64}/>
            <div className="ag-profile-name">{agent.name}</div>
            <div className="ag-profile-role">Real Estate Agent · #{agent.id}</div>
            <div className="ag-profile-since">Member since {fmtDate(agent.created_at)}</div>
          </div>
          <div className="ag-profile-stats">
            <div className="ag-profile-stat"><div className="ag-profile-stat-val">{stats.total}</div><div className="ag-profile-stat-lbl">Total Deals</div></div>
            <div className="ag-profile-stat"><div className="ag-profile-stat-val">{stats.active}</div><div className="ag-profile-stat-lbl">Active</div></div>
            <div className="ag-profile-stat"><div className="ag-profile-stat-val">{stats.completed}</div><div className="ag-profile-stat-lbl">Closed</div></div>
          </div>
          <div className="ag-modal-section" style={{marginTop:16}}>
            <div className="ag-info-row-full"><span>✉</span> {agent.email}</div>
            <div className="ag-info-row-full"><span>📞</span> {agent.phone||"—"}</div>
            <div className="ag-info-row-full"><span>🏷</span> {agent.role}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClientModal({ client, clientDeals, onClose }) {
  if (!client) return null;
  return (
    <div className="ag-overlay" onClick={onClose}>
      <div className="ag-modal ag-modal-md" onClick={e=>e.stopPropagation()}>
        <div className="ag-modal-head">
          <div><h2 className="ag-modal-title">{client.name}</h2><div className="ag-modal-sub">{client.role} · joined {fmtDate(client.created_at)}</div></div>
          <button className="ag-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="ag-modal-body">
          <div className="ag-info-card">
            <Avatar name={client.name} size={48}/>
            <div className="ag-info-card-body">
              <div className="ag-info-name">{client.name}</div>
              <div className="ag-info-row">✉ {client.email}</div>
              <div className="ag-info-row">📞 {client.phone||"—"}</div>
              <div className="ag-info-row">🏷 {client.role}</div>
            </div>
          </div>
          <div className="ag-modal-section">
            <div className="ag-section-label">Deals with this client ({clientDeals.length})</div>
            {clientDeals.length===0 ? <div className="ag-empty-sm">No deals yet</div> : clientDeals.map(d=>(
              <div key={d.id} className="ag-prop-deal-row">
                <span style={{fontSize:16}}>{STAGE_ICONS[STAGES.indexOf(d.status)]}</span>
                <span className="ag-prop-deal-client">{d.title}</span>
                <span className="ag-prop-deal-stage">{STAGE_LABELS[STAGES.indexOf(d.status)]}</span>
                <span style={{marginLeft:"auto",fontSize:11,color:"var(--t3)"}}>{fmt(d.price)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="ag-modal-foot">
          {client.phone && <a href={`tel:${client.phone}`}        className="ag-btn ag-btn-secondary">📞 Call</a>}
          {client.email && <a href={`mailto:${client.email}`}     className="ag-btn ag-btn-secondary">✉ Email</a>}
          <div style={{flex:1}}/><button className="ag-btn ag-btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// DEAL CARD
// ═══════════════════════════════════════════════════════════════
function DealCard({ deal, onView, onAdvance }) {
  const idx      = STAGES.indexOf(deal.status);
  const canAct   = AGENT_STAGES.has(idx) && idx < STAGES.length - 1;
  const pct      = Math.round((idx / (STAGES.length-1)) * 100);
  const daysLeft = daysUntil(deal.visit_date);
  const isUrgent = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
  return (
    <div className={`ag-deal-card ${isUrgent?"ag-deal-urgent":""}`}>
      {isUrgent && <div className="ag-urgent-bar">⚡ Visit {daysLeft===0?"today":daysLeft===1?"tomorrow":`in ${daysLeft} days`}</div>}
      <div className="ag-deal-card-head">
        <div className="ag-deal-prop-info">
          <div className="ag-deal-thumb">🏠</div>
          <div className="ag-deal-prop-text">
            <div className="ag-deal-prop-name">{deal.title||"—"}</div>
            <div className="ag-deal-prop-loc">📍 {deal.location||"—"}</div>
          </div>
        </div>
        <div className="ag-deal-price">{fmt(deal.price)}</div>
      </div>
      <div className="ag-deal-badges"><Badge type={deal.purpose}/><Badge type={deal.type}/></div>
      <div className="ag-deal-client-row">
        <Avatar name={deal.full_name} size={30}/>
        <div className="ag-deal-client-info">
          <div className="ag-deal-client-name">{deal.full_name||"—"}</div>
          <div className="ag-deal-client-contact">{deal.phone||deal.client_email||"—"}</div>
        </div>
        <div className="ag-deal-age">{ago(deal.updated_at)}</div>
      </div>
      {deal.visit_date && (
        <div className={`ag-visit-row ${isUrgent?"urgent":""}`}>
          <span>📅</span>
          <span>Visit: <strong>{fmtDate(deal.visit_date)}</strong></span>
          {daysLeft!==null&&daysLeft>=0 && <span className="ag-days-left">{daysLeft===0?"Today":daysLeft===1?"Tomorrow":`${daysLeft}d`}</span>}
        </div>
      )}
      {deal.message && <div className="ag-deal-msg">"{deal.message}"</div>}
      <div className="ag-deal-stage-row">
        <span className="ag-deal-stage-label">{STAGE_ICONS[idx]} {STAGE_LABELS[idx]}</span>
        <span className="ag-deal-pct">{pct}%</span>
      </div>
      <div className="ag-deal-bar"><div className="ag-deal-bar-fill" style={{width:`${pct}%`}}/></div>
      <div className="ag-deal-actions">
        <button className="ag-btn ag-btn-ghost ag-btn-sm" onClick={()=>onView(deal)}>View Details</button>
        {canAct && <button className="ag-btn ag-btn-primary ag-btn-sm" onClick={()=>onAdvance(deal)}>→ {STAGE_LABELS[idx+1]}</button>}
        {!canAct && idx<STAGES.length-1 && <span className="ag-wait-label">⏳ Awaiting {idx===1||idx===3?"client":"admin"}</span>}
        {idx===STAGES.length-1 && <span className="ag-done-label">✅ Complete</span>}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PAGE SECTIONS
// ═══════════════════════════════════════════════════════════════
function DashboardPage({ deals, visits, onViewDeal, onAdvanceDeal, onTab }) {
  const active    = deals.filter(d=>!["feedback","complaint_closed"].includes(d.status));
  const completed = deals.filter(d=>["feedback","complaint_closed"].includes(d.status));
  const upcoming  = visits.filter(v=>daysUntil(v.visit_date)>=0).sort((a,b)=>new Date(a.visit_date)-new Date(b.visit_date));
  const urgent    = active.filter(d=>{const dl=daysUntil(d.visit_date);return dl!==null&&dl>=0&&dl<=3;});
  const myTurn    = active.filter(d=>AGENT_STAGES.has(STAGES.indexOf(d.status)));
  const totalVal  = deals.reduce((s,d)=>s+(d.price||0),0);
  const stageBreakdown = STAGES.map((s,i)=>({label:STAGE_LABELS[i],icon:STAGE_ICONS[i],count:deals.filter(d=>d.status===s).length}));

  return (
    <div className="ag-page">
      {urgent.length>0 && (
        <div className="ag-alert-banner">
          <span>⚡</span><span><strong>{urgent.length} deal{urgent.length>1?"s":""}</strong> have visits in the next 3 days</span>
          <button className="ag-alert-link" onClick={()=>onTab("active")}>Review →</button>
        </div>
      )}
      {myTurn.length>0 && (
        <div className="ag-alert-banner ag-alert-blue">
          <span>📞</span><span><strong>{myTurn.length} deal{myTurn.length>1?"s":""}</strong> require your action right now</span>
          <button className="ag-alert-link" onClick={()=>onTab("active")}>Take Action →</button>
        </div>
      )}
      <div className="ag-stats-row">
        <StatCard icon="⚡" label="Active Deals"   value={active.length}    color="blue"   sub={`${myTurn.length} need action`}  onClick={()=>onTab("active")}/>
        <StatCard icon="📅" label="Upcoming Visits" value={upcoming.length}  color="amber"  sub="Scheduled"                       onClick={()=>onTab("visits")}/>
        <StatCard icon="✅" label="Closed Deals"    value={completed.length} color="green"  sub="Total closed"/>
        <StatCard icon="💰" label="Portfolio Value" value={fmt(totalVal)}    color="gold"   sub={`${deals.length} properties`}/>
        <StatCard icon="🔔" label="Action Required" value={myTurn.length}    color="red"    sub="Your turn"                       onClick={()=>onTab("active")}/>
      </div>
      <div className="ag-dash-grid">
        <div className="ag-panel">
          <div className="ag-panel-hd">
            <h3>Action Required <span className="ag-panel-count">{myTurn.length}</span></h3>
            <button className="ag-btn ag-btn-ghost ag-btn-xs" onClick={()=>onTab("active")}>All deals →</button>
          </div>
          {myTurn.length===0 ? <div className="ag-empty-sm">No immediate action needed — great job!</div>
            : myTurn.slice(0,3).map(d=>{
                const idx=STAGES.indexOf(d.status);
                return (
                  <div key={d.id} className="ag-action-row" onClick={()=>onViewDeal(d)}>
                    <div className="ag-action-icon">{STAGE_ICONS[idx]}</div>
                    <div className="ag-action-body">
                      <div className="ag-action-title">{d.title}</div>
                      <div className="ag-action-sub">{d.full_name} · {STAGE_LABELS[idx]}</div>
                    </div>
                    <button className="ag-btn ag-btn-primary ag-btn-xs" onClick={e=>{e.stopPropagation();onAdvanceDeal(d);}}>→ {STAGE_LABELS[idx+1]}</button>
                  </div>
                );
              })
          }
        </div>
        <div className="ag-panel">
          <div className="ag-panel-hd">
            <h3>Upcoming Visits <span className="ag-panel-count">{upcoming.length}</span></h3>
            <button className="ag-btn ag-btn-ghost ag-btn-xs" onClick={()=>onTab("visits")}>All visits →</button>
          </div>
          {upcoming.length===0 ? <div className="ag-empty-sm">No upcoming visits scheduled</div>
            : upcoming.slice(0,4).map(v=>{
                const dl=daysUntil(v.visit_date);
                return (
                  <div key={v.id} className="ag-visit-row-mini">
                    <div className="ag-visit-cal">
                      <div className="ag-cal-month">{new Date(v.visit_date).toLocaleString("en-IN",{month:"short"})}</div>
                      <div className="ag-cal-day">{new Date(v.visit_date).getDate()}</div>
                    </div>
                    <div className="ag-visit-mini-body">
                      <div className="ag-visit-mini-name">{v.name||v.full_name||"—"}</div>
                      <div className="ag-visit-mini-props">📞 {v.phone||"—"}</div>
                    </div>
                    <span className={`ag-days-chip ${dl<=1?"urgent":dl<=3?"warn":""}`}>{dl===0?"Today":dl===1?"Tomorrow":`${dl}d`}</span>
                  </div>
                );
              })
          }
        </div>
      </div>
      <div className="ag-panel">
        <div className="ag-panel-hd"><h3>Active Deals</h3><button className="ag-btn ag-btn-ghost ag-btn-xs" onClick={()=>onTab("active")}>View All →</button></div>
        {active.length===0 ? <div className="ag-empty-sm">No active deals assigned yet</div>
          : <div className="ag-mini-deal-table">
              <div className="ag-mdt-head"><span>Property</span><span>Client</span><span>Stage</span><span>Visit</span><span>Value</span><span></span></div>
              {active.slice(0,6).map(d=>{
                const idx=STAGES.indexOf(d.status);const dl=daysUntil(d.visit_date);
                return (
                  <div key={d.id} className="ag-mdt-row" onClick={()=>onViewDeal(d)}>
                    <span className="ag-mdt-prop"><span>🏠</span>{d.title}</span>
                    <span className="ag-mdt-client"><Avatar name={d.full_name} size={20}/>{d.full_name}</span>
                    <span className="ag-mdt-stage">{STAGE_ICONS[idx]} <span>{STAGE_LABELS[idx]}</span></span>
                    <span className={`ag-mdt-visit ${dl!==null&&dl>=0&&dl<=3?"urgent":""}`}>{dl!==null&&dl>=0?(dl===0?"Today":dl===1?"Tomorrow":`${dl}d`):"—"}</span>
                    <span className="ag-mdt-val">{fmt(d.price)}</span>
                    <span className="ag-mdt-act">
                      {AGENT_STAGES.has(idx)&&idx<STAGES.length-1
                        ? <button className="ag-dot-btn ag-dot-green" onClick={e=>{e.stopPropagation();onAdvanceDeal(d);}}>▶</button>
                        : <span className="ag-dot-btn ag-dot-gray">⏳</span>}
                    </span>
                  </div>
                );
              })}
            </div>
        }
      </div>
      <div className="ag-panel">
        <div className="ag-panel-hd"><h3>Deal Pipeline Breakdown</h3></div>
        <div className="ag-funnel-grid">
          {stageBreakdown.map(s=>(
            <div key={s.label} className={`ag-funnel-cell ${s.count>0?"active":""}`}>
              <div className="ag-funnel-icon">{s.icon}</div>
              <div className="ag-funnel-count">{s.count}</div>
              <div className="ag-funnel-name">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ActiveDealsPage({ deals, onView, onAdvance }) {
  const [search,setSearch]=useState("");const [stage,setStage]=useState("all");const [sort,setSort]=useState("urgent");const [view,setView]=useState("grid");
  const filtered=useMemo(()=>deals.filter(d=>{
    if(stage==="active"&&["feedback","complaint_closed"].includes(d.status))return false;
    if(stage!=="all"&&stage!=="active"&&d.status!==stage)return false;
    if(search){const q=search.toLowerCase();return d.title?.toLowerCase().includes(q)||d.full_name?.toLowerCase().includes(q)||d.location?.toLowerCase().includes(q);}
    return true;
  }).sort((a,b)=>{
    if(sort==="urgent"){const da=daysUntil(a.visit_date),db=daysUntil(b.visit_date);if(da===null&&db===null)return 0;if(da===null)return 1;if(db===null)return -1;return da-db;}
    if(sort==="updated")return new Date(b.updated_at)-new Date(a.updated_at);
    if(sort==="price")return(b.price||0)-(a.price||0);
    if(sort==="stage")return STAGES.indexOf(b.status)-STAGES.indexOf(a.status);
    return 0;
  }),[deals,search,stage,sort]);
  const myTurn=filtered.filter(d=>AGENT_STAGES.has(STAGES.indexOf(d.status)));
  return (
    <div className="ag-page">
      <div className="ag-toolbar">
        <div className="ag-toolbar-search">
          <span>🔍</span>
          <input className="ag-search-input" placeholder="Search property, client, location…" value={search} onChange={e=>setSearch(e.target.value)}/>
          {search&&<button className="ag-clear-btn" onClick={()=>setSearch("")}>×</button>}
        </div>
        <select className="ag-select" value={stage} onChange={e=>setStage(e.target.value)}>
          <option value="all">All Stages</option><option value="active">Active Only</option>
          {STAGES.map((s,i)=><option key={s} value={s}>{STAGE_LABELS[i]}</option>)}
        </select>
        <select className="ag-select" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="urgent">Sort: Urgent First</option><option value="updated">Sort: Recently Updated</option>
          <option value="price">Sort: Highest Value</option><option value="stage">Sort: Stage Progress</option>
        </select>
        <div className="ag-view-toggle">
          <button className={`ag-vt-btn ${view==="grid"?"active":""}`} onClick={()=>setView("grid")}>⊞</button>
          <button className={`ag-vt-btn ${view==="list"?"active":""}`} onClick={()=>setView("list")}>≡</button>
        </div>
        <div className="ag-toolbar-count">{filtered.length} deal{filtered.length!==1?"s":""}{myTurn.length>0&&<span className="ag-action-count"> · {myTurn.length} need action</span>}</div>
      </div>
      {filtered.length===0
        ? <div className="ag-empty-full"><div style={{fontSize:40,opacity:.3}}>🔍</div><p>No deals match your filters</p></div>
        : view==="grid"
          ? <div className="ag-deals-grid">{filtered.map(d=><DealCard key={d.id} deal={d} onView={onView} onAdvance={onAdvance}/>)}</div>
          : <div className="ag-deals-list">
              <div className="ag-list-head"><span>Property</span><span>Client</span><span>Stage</span><span>Visit</span><span>Value</span><span>Updated</span><span></span></div>
              {filtered.map(d=>{
                const idx=STAGES.indexOf(d.status);const dl=daysUntil(d.visit_date);const ca=AGENT_STAGES.has(idx)&&idx<STAGES.length-1;
                return (
                  <div key={d.id} className="ag-list-row" onClick={()=>onView(d)}>
                    <span className="ag-list-prop"><span>🏠</span><div><div>{d.title}</div><div style={{fontSize:10,color:"var(--t3)"}}>📍 {d.location}</div></div></span>
                    <span className="ag-list-client"><Avatar name={d.full_name} size={24}/>{d.full_name}</span>
                    <span>{STAGE_ICONS[idx]} {STAGE_LABELS[idx]}</span>
                    <span className={dl!==null&&dl>=0&&dl<=3?"ag-urgent-txt":""}>{dl!==null&&dl>=0?(dl===0?"Today":dl===1?"Tomorrow":`${dl}d`):"—"}</span>
                    <span style={{fontWeight:600}}>{fmt(d.price)}</span>
                    <span style={{color:"var(--t3)",fontSize:11}}>{ago(d.updated_at)}</span>
                    <span>{ca?<button className="ag-btn ag-btn-primary ag-btn-xs" onClick={e=>{e.stopPropagation();onAdvance(d);}}>→ {STAGE_LABELS[idx+1]}</button>:<span style={{color:"var(--t3)",fontSize:11}}>⏳</span>}</span>
                  </div>
                );
              })}
            </div>
      }
    </div>
  );
}

function VisitsPage({ visits, properties }) {
  const now=new Date();
  const upcoming=visits.filter(v=>new Date(v.visit_date)>=now).sort((a,b)=>new Date(a.visit_date)-new Date(b.visit_date));
  const past=visits.filter(v=>new Date(v.visit_date)<now).sort((a,b)=>new Date(b.visit_date)-new Date(a.visit_date));
  const getProp=(ids)=>(ids||"").toString().split(",").map(id=>properties.find(p=>p.id===parseInt(id.trim()))).filter(Boolean);
  return (
    <div className="ag-page">
      {upcoming.length>0 && (
        <>
          <div className="ag-section-hd">Upcoming Visits <span className="ag-section-count">{upcoming.length}</span></div>
          <div className="ag-visits-grid">
            {upcoming.map(v=>{
              const dl=daysUntil(v.visit_date);const cls=dl<=0?"today":dl<=1?"tomorrow":dl<=3?"soon":"";const props=getProp(v.property_ids);
              return (
                <div key={v.id} className={`ag-visit-card ${cls}`}>
                  <div className="ag-vc-head">
                    <div className="ag-vc-cal">
                      <div className="ag-cal-month">{new Date(v.visit_date).toLocaleString("en-IN",{month:"short"})}</div>
                      <div className="ag-cal-day">{new Date(v.visit_date).getDate()}</div>
                      <div className="ag-cal-year">{new Date(v.visit_date).getFullYear()}</div>
                    </div>
                    <div className="ag-vc-info">
                      <div className="ag-vc-name">{v.name||v.full_name||"—"}</div>
                      <div className="ag-vc-meta">📞 {v.phone||"—"}</div>
                      <div className="ag-vc-meta">📅 {fmtDate(v.visit_date)}</div>
                    </div>
                    <span className={`ag-days-badge ${cls}`}>{dl===0?"TODAY":dl===1?"TMR":`${dl}d`}</span>
                  </div>
                  {v.message&&<div className="ag-vc-msg">"{v.message}"</div>}
                  <div className="ag-vc-props">
                    {props.length>0
                      ? props.map(p=><div key={p.id} className="ag-vc-prop-chip"><span>🏠</span><div><div style={{fontWeight:500}}>{p.title}</div><div style={{fontSize:10,color:"var(--t3)"}}>📍 {p.location} · {fmt(p.price)}</div></div></div>)
                      : <div style={{fontSize:11,color:"var(--t3)"}}>Property ID: {v.property_ids}</div>
                    }
                  </div>
                  <div className="ag-vc-actions">{v.phone&&<a href={`tel:${v.phone}`} className="ag-btn ag-btn-secondary ag-btn-sm">📞 Call Client</a>}</div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {past.length>0 && (
        <>
          <div className="ag-section-hd" style={{marginTop:24}}>Past Visits <span className="ag-section-count">{past.length}</span></div>
          <div className="ag-past-visits">
            {past.map(v=>(
              <div key={v.id} className="ag-past-visit-row">
                <div className="ag-pv-date">{fmtDate(v.visit_date)}</div>
                <div className="ag-pv-name">{v.name||v.full_name||"—"}</div>
                <div className="ag-pv-phone">{v.phone||"—"}</div>
                <span className="ag-badge ag-badge-gray">Past</span>
              </div>
            ))}
          </div>
        </>
      )}
      {upcoming.length===0&&past.length===0&&<div className="ag-empty-full"><div style={{fontSize:40,opacity:.3}}>📅</div><p>No visits scheduled yet</p></div>}
    </div>
  );
}

function PropertiesPage({ properties, myDeals, onViewProp }) {
  const [search,setSearch]=useState("");const [filter,setFilter]=useState("all");const [sort,setSort]=useState("id");
  const filtered=useMemo(()=>properties.filter(p=>{
    if(filter==="buy"&&p.purpose!=="buy")return false;
    if(filter==="rent"&&p.purpose!=="rent")return false;
    if(filter==="mine"&&!myDeals.some(d=>d.property_id===p.id))return false;
    if(search){const q=search.toLowerCase();return p.title?.toLowerCase().includes(q)||p.location?.toLowerCase().includes(q)||p.type?.toLowerCase().includes(q);}
    return true;
  }).sort((a,b)=>{
    if(sort==="price_hi")return(b.price||0)-(a.price||0);
    if(sort==="price_lo")return(a.price||0)-(b.price||0);
    return a.id-b.id;
  }),[properties,search,filter,sort,myDeals]);
  return (
    <div className="ag-page">
      <div className="ag-toolbar">
        <div className="ag-toolbar-search">
          <span>🔍</span>
          <input className="ag-search-input" placeholder="Search title, location, type…" value={search} onChange={e=>setSearch(e.target.value)}/>
          {search&&<button className="ag-clear-btn" onClick={()=>setSearch("")}>×</button>}
        </div>
        <select className="ag-select" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="all">All Properties</option><option value="buy">For Sale</option><option value="rent">For Rent</option><option value="mine">My Deals</option>
        </select>
        <select className="ag-select" value={sort} onChange={e=>setSort(e.target.value)}>
          <option value="id">Default Order</option><option value="price_hi">Price: High→Low</option><option value="price_lo">Price: Low→High</option>
        </select>
        <div className="ag-toolbar-count">{filtered.length} propert{filtered.length!==1?"ies":"y"}</div>
      </div>
      <div className="ag-props-grid">
        {filtered.map(p=>{
          const activeDeals=myDeals.filter(d=>d.property_id===p.id&&!["feedback","complaint_closed"].includes(d.status));
          const allDeals=myDeals.filter(d=>d.property_id===p.id);
          return (
            <div key={p.id} className="ag-prop-card" onClick={()=>onViewProp(p)}>
              <div className="ag-prop-thumb-area">
                <div className="ag-prop-emoji">🏠</div>
                <div className="ag-prop-thumb-badges"><Badge type={p.purpose}/>{p.featured===1&&<span className="ag-featured-badge">⭐ Featured</span>}</div>
                {activeDeals.length>0&&<div className="ag-prop-deal-count">{activeDeals.length} active</div>}
              </div>
              <div className="ag-prop-body">
                <div className="ag-prop-name">{p.title}</div>
                <div className="ag-prop-loc">📍 {p.location}</div>
                <div className="ag-prop-price">{fmt(p.price)}</div>
                <div className="ag-prop-specs"><Badge type={p.type}/>{p.bedrooms>0&&<span className="ag-spec-chip">🛏 {p.bedrooms}BR</span>}{p.area&&<span className="ag-spec-chip">📐 {p.area}</span>}</div>
                {(p.amenities||[]).length>0&&<div className="ag-prop-amenities">{p.amenities.slice(0,3).map(a=><span key={a} className="ag-amenity-chip-sm">{a}</span>)}{p.amenities.length>3&&<span className="ag-amenity-chip-sm">+{p.amenities.length-3}</span>}</div>}
                {allDeals.length>0&&<div className="ag-prop-my-deals">📊 {allDeals.length} deal{allDeals.length>1?"s":""} total · {activeDeals.length} active</div>}
              </div>
            </div>
          );
        })}
      </div>
      {filtered.length===0&&<div className="ag-empty-full"><div style={{fontSize:40,opacity:.3}}>🏠</div><p>No properties found</p></div>}
    </div>
  );
}

function ClientsPage({ deals, onViewClient }) {
  const [search,setSearch]=useState("");
  // Build unique client list directly from real deal data
  const allClients=useMemo(()=>{
    const map={};
    deals.forEach(d=>{
      if(!d.user_id)return;
      if(!map[d.user_id])map[d.user_id]={id:d.user_id,name:d.full_name||"—",email:d.client_email||"—",phone:d.phone||"—",role:"buyer",created_at:d.created_at};
    });
    return Object.values(map);
  },[deals]);
  const filtered=allClients.filter(c=>{if(!search)return true;const q=search.toLowerCase();return c.name?.toLowerCase().includes(q)||c.email?.toLowerCase().includes(q);});
  return (
    <div className="ag-page">
      <div className="ag-toolbar">
        <div className="ag-toolbar-search">
          <span>🔍</span>
          <input className="ag-search-input" placeholder="Search client name or email…" value={search} onChange={e=>setSearch(e.target.value)}/>
          {search&&<button className="ag-clear-btn" onClick={()=>setSearch("")}>×</button>}
        </div>
        <div className="ag-toolbar-count">{filtered.length} client{filtered.length!==1?"s":""}</div>
      </div>
      <div className="ag-clients-grid">
        {filtered.map(c=>{
          const cDeals=deals.filter(d=>d.user_id===c.id);
          const active=cDeals.filter(d=>!["feedback","complaint_closed"].includes(d.status));
          const done=cDeals.filter(d=>["feedback","complaint_closed"].includes(d.status));
          return (
            <div key={c.id} className="ag-client-card" onClick={()=>onViewClient(c)}>
              <div className="ag-cc-head">
                <Avatar name={c.name} size={44}/>
                <div className="ag-cc-info">
                  <div className="ag-cc-name">{c.name}</div>
                  <div className="ag-cc-email">{c.email}</div>
                  <div className="ag-cc-phone">{c.phone||"—"}</div>
                </div>
                <Badge type={c.role||"buyer"}/>
              </div>
              <div className="ag-cc-stats">
                <div className="ag-cc-stat"><div className="ag-cc-stat-val">{cDeals.length}</div><div className="ag-cc-stat-lbl">Total</div></div>
                <div className="ag-cc-stat"><div className="ag-cc-stat-val">{active.length}</div><div className="ag-cc-stat-lbl">Active</div></div>
                <div className="ag-cc-stat"><div className="ag-cc-stat-val">{done.length}</div><div className="ag-cc-stat-lbl">Done</div></div>
              </div>
              <div className="ag-cc-actions">
                {c.phone&&<a href={`tel:${c.phone}`}     className="ag-btn ag-btn-secondary ag-btn-sm" onClick={e=>e.stopPropagation()}>📞 Call</a>}
                {c.email&&<a href={`mailto:${c.email}`}  className="ag-btn ag-btn-secondary ag-btn-sm" onClick={e=>e.stopPropagation()}>✉ Email</a>}
              </div>
            </div>
          );
        })}
      </div>
      {filtered.length===0&&<div className="ag-empty-full"><div style={{fontSize:40,opacity:.3}}>👥</div><p>No clients found</p></div>}
    </div>
  );
}

function CompletedPage({ deals, onView }) {
  const completed=deals.filter(d=>["feedback","complaint_closed"].includes(d.status));
  const totalVal=completed.reduce((s,d)=>s+(d.price||0),0);
  return (
    <div className="ag-page">
      {completed.length>0&&(
        <div className="ag-stats-row" style={{marginBottom:20}}>
          <StatCard icon="✅" label="Total Closed"   value={completed.length} color="green"/>
          <StatCard icon="💰" label="Total Value"    value={fmt(totalVal)}    color="gold"/>
          <StatCard icon="🏠" label="Properties"     value={[...new Set(completed.map(d=>d.property_id))].length} color="blue" sub="Unique"/>
          <StatCard icon="👤" label="Clients Served" value={[...new Set(completed.map(d=>d.full_name))].length}   color="purple"/>
        </div>
      )}
      {completed.length===0
        ? <div className="ag-empty-full"><div style={{fontSize:40,opacity:.3}}>✅</div><p>No completed deals yet — keep pushing!</p></div>
        : <div className="ag-completed-wrap">
            <table className="ag-completed-table">
              <thead><tr><th>#</th><th>Property</th><th>Client</th><th>Value</th><th>Location</th><th>Type</th><th>Purpose</th><th>Status</th><th>Closed</th></tr></thead>
              <tbody>
                {completed.map(d=>(
                  <tr key={d.id} onClick={()=>onView(d)}>
                    <td className="ag-td-mono">#{d.id}</td>
                    <td className="ag-td-name"><span>🏠</span>{d.title}</td>
                    <td><span style={{display:"flex",alignItems:"center",gap:6}}><Avatar name={d.full_name} size={20}/>{d.full_name}</span></td>
                    <td className="ag-td-val">{fmt(d.price)}</td>
                    <td>📍 {d.location}</td>
                    <td><Badge type={d.type}/></td>
                    <td><Badge type={d.purpose}/></td>
                    <td><span className="ag-badge ag-badge-green">✓ Done</span></td>
                    <td className="ag-td-muted">{ago(d.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function AgentDashboard() {
  // ── Read agent from localStorage (set by your /login endpoint) ──
  const stored = (() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } })();
  const agent  = (stored?.role === "agent" || stored?.role === "Agent") ? stored : MOCK_AGENT;

  const [tab,          setTab]          = useState("dashboard");
  const [deals,        setDeals]        = useState([]);
  const [visits,       setVisits]       = useState([]);
  const [properties,   setProperties]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [sidebarOpen,  setSidebarOpen]  = useState(true);
  const [toasts,       setToasts]       = useState([]);
  const [detailDeal,   setDetailDeal]   = useState(null);
  const [confirmDeal,  setConfirmDeal]  = useState(null);
  const [detailProp,   setDetailProp]   = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [showProfile,  setShowProfile]  = useState(false);

  const toast = useCallback((msg, type="success") => {
    const id = Date.now();
    setToasts(p => [...p, {id, msg, type}]);
    setTimeout(() => setToasts(p => p.filter(t=>t.id!==id)), 3500);
  }, []);

  // ── THE FIX ──────────────────────────────────────────────────
  // 1. Use Promise.allSettled so one failure doesn't kill others
  // 2. Properties are at BASE/properties (not BASE/api/properties!)
  // 3. Tasks & visits are at BASE/api/agent/...
  const fetchAll = useCallback(async () => {
    setLoading(true);
    const [dr, vr, pr] = await Promise.allSettled([
      axios.get(`${API}/agent/my-tasks/${agent.id}`),  // ✅ /api/agent/my-tasks/:id
      axios.get(`${API}/agent/visits/${agent.id}`),    // ✅ /api/agent/visits/:id
      axios.get(`${BASE}/properties`),                 // ✅ /properties (NO /api prefix!)
    ]);
    setDeals(      dr.status==="fulfilled" && Array.isArray(dr.value.data) ? dr.value.data : MOCK_DEALS);
    setVisits(     vr.status==="fulfilled" && Array.isArray(vr.value.data) ? vr.value.data : MOCK_VISITS);
    setProperties( pr.status==="fulfilled" && Array.isArray(pr.value.data) ? pr.value.data : MOCK_PROPERTIES);
    if(dr.status==="rejected") console.error("Tasks API error:", dr.reason?.message);
    if(vr.status==="rejected") console.error("Visits API error:", vr.reason?.message);
    if(pr.status==="rejected") console.error("Properties API error:", pr.reason?.message);
    setLoading(false);
  }, [agent.id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleAdvance = async (deal) => {
    const idx        = STAGES.indexOf(deal.status);
    const nextStatus = STAGES[idx+1];
    // Optimistic update immediately
    setDeals(prev => prev.map(d => d.id===deal.id ? {...d, status:nextStatus, updated_at:new Date().toISOString()} : d));
    setConfirmDeal(null);
    try {
      await axios.put(`${API}/admin/update-step/${deal.id}`, { nextStatus });
      toast(`"${deal.title}" advanced to ${STAGE_LABELS[idx+1]}`);
    } catch(err) {
      console.error("Advance failed:", err);
      toast("Advance failed — check connection", "error");
    }
    setTimeout(fetchAll, 1000);
  };

  const active    = deals.filter(d=>!["feedback","complaint_closed"].includes(d.status));
  const upcoming  = visits.filter(v=>daysUntil(v.visit_date)>=0);
  const myTurn    = active.filter(d=>AGENT_STAGES.has(STAGES.indexOf(d.status)));
  const completed = deals.filter(d=>["feedback","complaint_closed"].includes(d.status));

  const navItems = [
    { id:"dashboard",  icon:"⊞", label:"Dashboard"       },
    { id:"active",     icon:"⚡", label:"Active Deals",    badge:active.length||null    },
    { id:"visits",     icon:"📅", label:"Site Visits",     badge:upcoming.length||null  },
    { id:"properties", icon:"🏠", label:"Properties"       },
    { id:"clients",    icon:"👥", label:"Clients"          },
    { id:"completed",  icon:"✅", label:"Completed Deals"  },
  ];
  const tabTitles = { dashboard:"Dashboard", active:"Active Deals", visits:"Site Visits", properties:"Properties", clients:"Clients", completed:"Completed Deals" };

  if (loading) return (
    <><style>{STYLES}</style>
      <div className="ag-loading"><div className="ag-spinner"/><span>Loading your workspace…</span></div>
    </>
  );

  return (
    <><style>{STYLES}</style>
      <div className={`ag-shell ${sidebarOpen?"":"ag-sidebar-collapsed"}`}>

        {/* SIDEBAR */}
        <aside className="ag-sidebar">
          <div className="ag-sb-brand">
            <div className="ag-sb-logo">🏡</div>
            <div className="ag-sb-brand-text">
              <div className="ag-sb-brand-name">EstateHub</div>
              <div className="ag-sb-brand-sub">Agent Portal</div>
            </div>
            <button className="ag-sb-toggle" onClick={()=>setSidebarOpen(p=>!p)}>{sidebarOpen?"‹":"›"}</button>
          </div>
          {myTurn.length>0 && (
            <div className="ag-sb-alert"><span>🔔</span><span className="ag-sb-alert-text">{myTurn.length} action{myTurn.length>1?"s":""} needed</span></div>
          )}
          <nav className="ag-sb-nav">
            {navItems.map(item=>(
              <button key={item.id} className={`ag-sb-item ${tab===item.id?"active":""}`} onClick={()=>setTab(item.id)}>
                <span className="ag-sb-icon">{item.icon}</span>
                <span className="ag-sb-label">{item.label}</span>
                {item.badge?<span className="ag-sb-badge">{item.badge}</span>:null}
              </button>
            ))}
          </nav>
          <div className="ag-sb-foot">
            <button className="ag-sb-item ag-sb-profile" onClick={()=>setShowProfile(true)}>
              <Avatar name={agent.name} size={26}/>
              <div className="ag-sb-user-info">
                <div className="ag-sb-user-name">{agent.name}</div>
                <div className="ag-sb-user-role">Agent · #{agent.id}</div>
              </div>
            </button>
            <button className="ag-sb-item ag-sb-logout" onClick={()=>{localStorage.removeItem("user");window.location.href="/login";}}>
              <span className="ag-sb-icon">⏻</span><span className="ag-sb-label">Logout</span>
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <main className="ag-main">
          <header className="ag-topbar">
            <div className="ag-topbar-left">
              <div className="ag-topbar-title">{tabTitles[tab]}</div>
              <div className="ag-topbar-sub">
                {tab==="dashboard"  && `Welcome back, ${agent.name} · ${myTurn.length>0?`${myTurn.length} deal${myTurn.length>1?"s":""} need your action`:"All caught up!"}`}
                {tab==="active"     && `${active.length} active deal${active.length!==1?"s":""} · ${myTurn.length} need action`}
                {tab==="visits"     && `${upcoming.length} upcoming visit${upcoming.length!==1?"s":""}`}
                {tab==="properties" && `${properties.length} properties in catalogue`}
                {tab==="clients"    && `Clients from your assigned deals`}
                {tab==="completed"  && `${completed.length} deal${completed.length!==1?"s":""} closed`}
              </div>
            </div>
            <div className="ag-topbar-right">
              <button className="ag-topbar-btn" onClick={fetchAll} title="Refresh">↻</button>
              <button className="ag-topbar-avatar" onClick={()=>setShowProfile(true)}>{(agent.name||"A")[0].toUpperCase()}</button>
            </div>
          </header>
          <div className="ag-body">
            {tab==="dashboard"  && <DashboardPage  deals={deals} visits={visits} onViewDeal={setDetailDeal} onAdvanceDeal={setConfirmDeal} onTab={setTab}/>}
            {tab==="active"     && <ActiveDealsPage deals={deals} onView={setDetailDeal} onAdvance={setConfirmDeal}/>}
            {tab==="visits"     && <VisitsPage visits={visits} properties={properties}/>}
            {tab==="properties" && <PropertiesPage properties={properties} myDeals={deals} onViewProp={setDetailProp}/>}
            {tab==="clients"    && <ClientsPage deals={deals} onViewClient={setDetailClient}/>}
            {tab==="completed"  && <CompletedPage deals={deals} onView={setDetailDeal}/>}
          </div>
        </main>
      </div>

      {detailDeal   && <DealDetailModal deal={detailDeal} onClose={()=>setDetailDeal(null)} onAdvance={d=>{setDetailDeal(null);setConfirmDeal(d);}}/>}
      {confirmDeal  && <ConfirmModal deal={confirmDeal} onConfirm={()=>handleAdvance(confirmDeal)} onCancel={()=>setConfirmDeal(null)}/>}
      {detailProp   && <PropertyDetailModal property={detailProp} myDeals={deals} onClose={()=>setDetailProp(null)}/>}
      {detailClient && <ClientModal client={detailClient} clientDeals={deals.filter(d=>d.user_id===detailClient.id)} onClose={()=>setDetailClient(null)}/>}
      {showProfile  && <ProfileModal agent={agent} stats={{total:deals.length,active:active.length,completed:completed.length}} onClose={()=>setShowProfile(false)}/>}
      <Toast toasts={toasts} remove={id=>setToasts(p=>p.filter(t=>t.id!==id))}/>
    <RealTimeChat /> 
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#090909;--surf:#101010;--elev:#181818;--card:#121212;--hover:#1d1d1d;--sub:#141414;
  --b0:#1c1c1c;--b1:#242424;--b2:#303030;--b3:#444444;
  --acc:#E8A645;--acc-d:#7A5520;--acc-b:rgba(232,166,69,.10);--acc-r:rgba(232,166,69,.18);
  --blue:#3B82F6;--blue-b:rgba(59,130,246,.09);
  --green:#22C55E;--green-b:rgba(34,197,94,.09);
  --red:#EF4444;--red-b:rgba(239,68,68,.09);
  --amber:#F59E0B;--amber-b:rgba(245,158,11,.09);
  --purple:#A855F7;--purple-b:rgba(168,85,247,.09);
  --cyan:#06B6D4;--cyan-b:rgba(6,182,212,.09);
  --t1:#F5F5F5;--t2:#909090;--t3:#555555;--t4:#303030;
  --font:'Geist',-apple-system,sans-serif;--mono:'Geist Mono',monospace;
  --sbw:230px;--sbc:56px;--hh:52px;--ease:cubic-bezier(.16,1,.3,1);
}
html{font-size:14px;}
body{font-family:var(--font);background:var(--bg);color:var(--t1);line-height:1.5;-webkit-font-smoothing:antialiased;letter-spacing:-.01em;}
a{text-decoration:none;color:inherit;}button{font-family:var(--font);}
::-webkit-scrollbar{width:4px;height:4px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:var(--b2);border-radius:99px;}
.ag-shell{display:flex;min-height:100vh;}
.ag-sidebar-collapsed .ag-sidebar{width:var(--sbc);}
.ag-sidebar-collapsed .ag-main{margin-left:var(--sbc);}
.ag-sidebar{width:var(--sbw);min-height:100vh;background:var(--surf);border-right:1px solid var(--b0);display:flex;flex-direction:column;position:fixed;top:0;left:0;z-index:100;transition:width .3s var(--ease);overflow:hidden;}
.ag-sb-brand{height:var(--hh);display:flex;align-items:center;padding:0 12px;gap:9px;border-bottom:1px solid var(--b0);flex-shrink:0;}
.ag-sb-logo{width:28px;height:28px;background:var(--acc);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;color:#000;}
.ag-sb-brand-name{font-size:13px;font-weight:600;letter-spacing:-.02em;white-space:nowrap;}
.ag-sb-brand-sub{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.07em;}
.ag-sb-toggle{margin-left:auto;width:22px;height:22px;background:transparent;border:1px solid var(--b1);border-radius:4px;color:var(--t3);cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;transition:all .12s;flex-shrink:0;}
.ag-sb-toggle:hover{background:var(--elev);color:var(--t1);}
.ag-sb-alert{display:flex;align-items:center;gap:7px;margin:8px;padding:8px 10px;border-radius:7px;background:var(--red-b);border:1px solid rgba(239,68,68,.2);font-size:11px;font-weight:500;color:var(--red);flex-shrink:0;}
.ag-sb-alert-text{overflow:hidden;white-space:nowrap;}
.ag-sidebar-collapsed .ag-sb-alert-text{display:none;}
.ag-sb-nav{flex:1;padding:8px;overflow-y:auto;overflow-x:hidden;}
.ag-sb-item{width:100%;display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:6px;border:none;background:transparent;color:var(--t2);cursor:pointer;font-size:12.5px;text-align:left;transition:all .12s;white-space:nowrap;margin-bottom:2px;letter-spacing:-.01em;}
.ag-sb-item:hover{background:var(--elev);color:var(--t1);}
.ag-sb-item.active{background:var(--elev);color:var(--t1);font-weight:500;}
.ag-sb-item.active .ag-sb-icon{color:var(--acc);}
.ag-sb-icon{font-size:14px;flex-shrink:0;width:17px;text-align:center;}
.ag-sb-label{flex:1;overflow:hidden;white-space:nowrap;}
.ag-sb-badge{background:var(--red);color:#fff;font-size:9px;font-weight:700;padding:1px 5px;border-radius:99px;min-width:16px;text-align:center;flex-shrink:0;}
.ag-sidebar-collapsed .ag-sb-label,.ag-sidebar-collapsed .ag-sb-badge,.ag-sidebar-collapsed .ag-sb-brand-text,.ag-sidebar-collapsed .ag-sb-user-info{opacity:0;width:0;overflow:hidden;}
.ag-sb-foot{padding:8px;border-top:1px solid var(--b0);display:flex;flex-direction:column;gap:2px;}
.ag-sb-user-name{font-size:11.5px;font-weight:500;color:var(--t1);}
.ag-sb-user-role{font-size:9px;color:var(--t3);}
.ag-sb-logout{color:var(--red)!important;}
.ag-sb-logout:hover{background:var(--red-b)!important;}
.ag-avatar{border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-family:var(--mono);flex-shrink:0;letter-spacing:0;}
.ag-main{margin-left:var(--sbw);flex:1;min-height:100vh;display:flex;flex-direction:column;transition:margin-left .3s var(--ease);}
.ag-topbar{height:var(--hh);display:flex;align-items:center;padding:0 20px;background:var(--surf);border-bottom:1px solid var(--b0);gap:12px;position:sticky;top:0;z-index:50;}
.ag-topbar-left{flex:1;}
.ag-topbar-title{font-size:14px;font-weight:600;letter-spacing:-.02em;}
.ag-topbar-sub{font-size:11px;color:var(--t3);}
.ag-topbar-right{display:flex;align-items:center;gap:6px;}
.ag-topbar-btn{width:28px;height:28px;background:transparent;border:1px solid var(--b1);border-radius:5px;color:var(--t2);cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;transition:all .12s;}
.ag-topbar-btn:hover{background:var(--elev);color:var(--t1);}
.ag-topbar-avatar{width:28px;height:28px;background:var(--elev);border:1px solid var(--b2);border-radius:50%;cursor:pointer;font-size:11px;font-weight:700;color:var(--t2);display:flex;align-items:center;justify-content:center;}
.ag-body{flex:1;overflow-x:hidden;}
.ag-page{padding:20px;max-width:1600px;}
.ag-alert-banner{display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:12px;background:rgba(239,68,68,.07);border:1px solid rgba(239,68,68,.2);border-radius:8px;font-size:13px;color:var(--t1);}
.ag-alert-banner.ag-alert-blue{background:var(--blue-b);border-color:rgba(59,130,246,.2);}
.ag-alert-link{margin-left:auto;background:none;border:none;cursor:pointer;font-family:var(--font);font-size:12px;font-weight:500;color:var(--acc);}
.ag-alert-link:hover{text-decoration:underline;}
.ag-stats-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-bottom:18px;}
.ag-stat{background:var(--card);border:1px solid var(--b0);border-radius:10px;padding:16px;display:flex;flex-direction:column;gap:8px;transition:all .12s;}
.ag-stat.ag-stat-click{cursor:pointer;}
.ag-stat:hover{border-color:var(--b1);background:var(--elev);}
.ag-stat-blue{border-top:2px solid var(--blue);}
.ag-stat-amber{border-top:2px solid var(--amber);}
.ag-stat-green{border-top:2px solid var(--green);}
.ag-stat-gold{border-top:2px solid var(--acc);}
.ag-stat-red{border-top:2px solid var(--red);}
.ag-stat-purple{border-top:2px solid var(--purple);}
.ag-stat-top{display:flex;justify-content:space-between;}
.ag-stat-icon-wrap{font-size:18px;}
.ag-stat-val{font-size:22px;font-weight:700;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums;}
.ag-stat-label{font-size:11px;color:var(--t2);}
.ag-stat-sub{font-size:10px;color:var(--t3);}
.ag-dash-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;}
.ag-panel{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;margin-bottom:14px;}
.ag-panel-hd{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;border-bottom:1px solid var(--b0);}
.ag-panel-hd h3{font-size:13px;font-weight:600;letter-spacing:-.01em;display:flex;align-items:center;gap:7px;}
.ag-panel-count{background:var(--elev);border:1px solid var(--b1);border-radius:99px;font-size:10px;font-weight:700;padding:1px 6px;color:var(--t2);}
.ag-action-row{display:flex;align-items:center;gap:10px;padding:11px 15px;border-bottom:1px solid var(--b0);cursor:pointer;transition:background .12s;}
.ag-action-row:last-child{border-bottom:none;}
.ag-action-row:hover{background:var(--elev);}
.ag-action-icon{font-size:18px;flex-shrink:0;}
.ag-action-body{flex:1;min-width:0;}
.ag-action-title{font-size:13px;font-weight:500;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-action-sub{font-size:11px;color:var(--t3);margin-top:1px;}
.ag-visit-row-mini{display:flex;align-items:center;gap:10px;padding:10px 15px;border-bottom:1px solid var(--b0);transition:background .12s;}
.ag-visit-row-mini:last-child{border-bottom:none;}
.ag-visit-row-mini:hover{background:var(--elev);}
.ag-visit-cal{width:36px;background:var(--elev);border:1px solid var(--b1);border-radius:6px;text-align:center;padding:4px 0;flex-shrink:0;}
.ag-cal-month{font-size:8px;font-weight:700;color:var(--acc);text-transform:uppercase;letter-spacing:.07em;}
.ag-cal-day{font-size:16px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums;}
.ag-cal-year{font-size:8px;color:var(--t3);}
.ag-visit-mini-body{flex:1;min-width:0;}
.ag-visit-mini-name{font-size:12.5px;font-weight:500;color:var(--t1);}
.ag-visit-mini-props{font-size:10px;color:var(--t3);margin-top:1px;}
.ag-days-chip{font-size:10px;font-weight:700;padding:2px 7px;border-radius:99px;background:var(--elev);border:1px solid var(--b1);color:var(--t2);flex-shrink:0;}
.ag-days-chip.urgent{background:var(--red-b);border-color:rgba(239,68,68,.25);color:var(--red);}
.ag-days-chip.warn{background:var(--amber-b);border-color:rgba(245,158,11,.25);color:var(--amber);}
.ag-mini-deal-table{width:100%;}
.ag-mdt-head,.ag-mdt-row{display:grid;grid-template-columns:1.8fr 1.5fr 1.8fr .8fr 1fr .5fr;gap:0;padding:9px 15px;align-items:center;}
.ag-mdt-head{background:var(--sub);font-size:9px;font-weight:600;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid var(--b0);}
.ag-mdt-row{border-bottom:1px solid var(--b0);cursor:pointer;transition:background .12s;font-size:12px;color:var(--t2);}
.ag-mdt-row:last-child{border-bottom:none;}
.ag-mdt-row:hover{background:var(--elev);}
.ag-mdt-prop{display:flex;align-items:center;gap:6px;color:var(--t1);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-mdt-client{display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-mdt-stage{display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-mdt-visit{font-size:11px;}
.ag-mdt-visit.urgent{color:var(--red);font-weight:600;}
.ag-mdt-val{font-weight:600;color:var(--t1);font-family:var(--mono);font-size:11.5px;font-variant-numeric:tabular-nums;}
.ag-mdt-act{display:flex;justify-content:flex-end;}
.ag-dot-btn{width:22px;height:22px;border:none;border-radius:50%;cursor:pointer;font-size:10px;display:flex;align-items:center;justify-content:center;}
.ag-dot-green{background:var(--green-b);color:var(--green);}
.ag-dot-gray{background:var(--elev);color:var(--t3);cursor:default;}
.ag-urgent-txt{color:var(--red);font-weight:600;}
.ag-funnel-grid{display:grid;grid-template-columns:repeat(8,1fr);padding:16px;gap:8px;}
.ag-funnel-cell{background:var(--elev);border:1px solid var(--b0);border-radius:8px;padding:12px 8px;text-align:center;transition:all .12s;}
.ag-funnel-cell.active{background:var(--acc-b);border-color:var(--acc-r);}
.ag-funnel-icon{font-size:18px;margin-bottom:5px;}
.ag-funnel-count{font-size:18px;font-weight:700;color:var(--t1);font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.ag-funnel-name{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;margin-top:3px;line-height:1.3;}
.ag-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:16px;}
.ag-toolbar-search{flex:1;min-width:200px;display:flex;align-items:center;gap:7px;background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:7px 10px;transition:all .12s;}
.ag-toolbar-search:focus-within{border-color:var(--b3);}
.ag-search-input{background:none;border:none;outline:none;color:var(--t1);font-family:var(--font);font-size:12.5px;width:100%;letter-spacing:-.01em;}
.ag-search-input::placeholder{color:var(--t3);}
.ag-clear-btn{background:none;border:none;color:var(--t3);cursor:pointer;font-size:16px;padding:0;line-height:1;display:flex;}
.ag-select{background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:7px 28px 7px 10px;color:var(--t1);font-family:var(--font);font-size:12px;outline:none;cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath fill='%23555' d='M5 7L1 2h8z'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 8px center;transition:all .12s;}
.ag-select:focus{border-color:var(--b3);}
.ag-select option{background:var(--card);}
.ag-view-toggle{display:flex;border:1px solid var(--b0);border-radius:7px;overflow:hidden;}
.ag-vt-btn{width:30px;height:30px;background:transparent;border:none;cursor:pointer;font-size:14px;color:var(--t3);transition:all .12s;}
.ag-vt-btn.active{background:var(--elev);color:var(--t1);}
.ag-toolbar-count{font-size:11px;color:var(--t3);white-space:nowrap;}
.ag-action-count{color:var(--red);}
.ag-deals-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px;}
.ag-deal-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;gap:11px;padding:14px;transition:all .15s var(--ease);position:relative;}
.ag-deal-card:hover{border-color:var(--b1);background:var(--elev);}
.ag-deal-card.ag-deal-urgent{border-color:rgba(239,68,68,.25);}
.ag-urgent-bar{background:var(--red-b);border-bottom:1px solid rgba(239,68,68,.15);color:var(--red);font-size:11px;font-weight:600;padding:5px 14px;margin:-14px -14px 0;letter-spacing:.01em;}
.ag-deal-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;}
.ag-deal-prop-info{display:flex;align-items:flex-start;gap:8px;flex:1;min-width:0;}
.ag-deal-thumb{width:34px;height:34px;background:var(--elev);border:1px solid var(--b0);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;}
.ag-deal-prop-name{font-size:13.5px;font-weight:600;color:var(--t1);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;}
.ag-deal-prop-loc{font-size:10.5px;color:var(--t3);margin-top:2px;}
.ag-deal-price{font-size:14px;font-weight:700;color:var(--t1);white-space:nowrap;letter-spacing:-.02em;font-variant-numeric:tabular-nums;}
.ag-deal-badges{display:flex;gap:4px;flex-wrap:wrap;align-items:center;}
.ag-spec-chip{font-size:10.5px;color:var(--t2);background:var(--elev);border:1px solid var(--b0);border-radius:4px;padding:1px 6px;}
.ag-deal-client-row{display:flex;align-items:center;gap:8px;background:var(--sub);border:1px solid var(--b0);border-radius:7px;padding:8px 10px;}
.ag-deal-client-info{flex:1;min-width:0;}
.ag-deal-client-name{font-size:12.5px;font-weight:500;color:var(--t1);}
.ag-deal-client-contact{font-size:10.5px;color:var(--t3);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-deal-age{font-size:9.5px;color:var(--t4);margin-left:auto;flex-shrink:0;}
.ag-visit-row{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--amber);background:var(--amber-b);border:1px solid rgba(245,158,11,.15);border-radius:6px;padding:5px 9px;}
.ag-visit-row.urgent{color:var(--red);background:var(--red-b);border-color:rgba(239,68,68,.2);}
.ag-days-left{margin-left:auto;font-weight:700;font-size:10px;}
.ag-deal-msg{font-size:11px;color:var(--t3);font-style:italic;border-left:2px solid var(--b1);padding-left:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.ag-deal-stage-row{display:flex;justify-content:space-between;align-items:center;}
.ag-deal-stage-label{font-size:11px;color:var(--t2);}
.ag-deal-pct{font-size:10px;color:var(--t3);font-family:var(--mono);}
.ag-deal-bar{height:3px;background:var(--elev);border-radius:99px;overflow:hidden;border:1px solid var(--b0);}
.ag-deal-bar-fill{height:100%;background:var(--acc);border-radius:99px;transition:width .6s var(--ease);}
.ag-deal-actions{display:flex;gap:6px;align-items:center;padding-top:2px;}
.ag-wait-label{font-size:10.5px;color:var(--t3);}
.ag-done-label{font-size:11px;color:var(--green);font-weight:500;}
.ag-deals-list{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;}
.ag-list-head,.ag-list-row{display:grid;grid-template-columns:1.6fr 1.3fr 1.5fr .7fr 1fr .8fr 1.5fr;gap:0;padding:10px 14px;align-items:center;}
.ag-list-head{background:var(--sub);font-size:9px;font-weight:600;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid var(--b0);}
.ag-list-row{border-bottom:1px solid var(--b0);cursor:pointer;transition:background .12s;font-size:12px;color:var(--t2);}
.ag-list-row:last-child{border-bottom:none;}
.ag-list-row:hover{background:var(--elev);}
.ag-list-prop,.ag-list-client{display:flex;align-items:center;gap:6px;color:var(--t1);font-weight:500;overflow:hidden;}
.ag-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:6px 12px;border-radius:6px;border:1px solid transparent;cursor:pointer;font-family:var(--font);font-size:12px;font-weight:500;transition:all .12s;white-space:nowrap;outline:none;letter-spacing:-.01em;}
.ag-btn:disabled{opacity:.4;cursor:not-allowed;}
.ag-btn-primary{background:var(--t1);color:#000;border-color:var(--t1);}
.ag-btn-primary:hover:not(:disabled){background:#ddd;}
.ag-btn-secondary{background:var(--elev);color:var(--t1);border-color:var(--b1);}
.ag-btn-secondary:hover:not(:disabled){background:var(--hover);border-color:var(--b2);}
.ag-btn-ghost{background:transparent;color:var(--t2);border-color:var(--b0);}
.ag-btn-ghost:hover{background:var(--elev);color:var(--t1);border-color:var(--b1);}
.ag-btn-sm{padding:5px 11px;font-size:11.5px;}
.ag-btn-xs{padding:3px 9px;font-size:11px;}
.ag-badge{display:inline-flex;align-items:center;padding:2px 7px;border-radius:4px;font-size:10.5px;font-weight:500;white-space:nowrap;border:1px solid transparent;}
.ag-badge-sm{font-size:10px;padding:1px 6px;}
.ag-badge-gold{background:var(--acc-b);color:var(--acc);border-color:rgba(232,166,69,.2);}
.ag-badge-blue{background:var(--blue-b);color:var(--blue);border-color:rgba(59,130,246,.2);}
.ag-badge-green{background:var(--green-b);color:var(--green);border-color:rgba(34,197,94,.2);}
.ag-badge-red{background:var(--red-b);color:var(--red);border-color:rgba(239,68,68,.2);}
.ag-badge-amber{background:var(--amber-b);color:var(--amber);border-color:rgba(245,158,11,.2);}
.ag-badge-purple{background:var(--purple-b);color:var(--purple);border-color:rgba(168,85,247,.2);}
.ag-badge-cyan{background:var(--cyan-b);color:var(--cyan);border-color:rgba(6,182,212,.2);}
.ag-badge-gray{background:rgba(255,255,255,.04);color:var(--t2);border-color:var(--b0);}
.ag-pipeline{display:flex;align-items:flex-start;overflow-x:auto;padding-bottom:6px;margin-bottom:4px;}
.ag-pip-step{display:flex;flex-direction:column;align-items:center;flex:1;min-width:64px;position:relative;z-index:1;}
.ag-pip-line{flex:1;height:2px;background:var(--b1);margin-top:13px;align-self:flex-start;min-width:10px;}
.ag-pip-line.done{background:var(--green);}
.ag-pip-dot{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;background:var(--elev);border:2px solid var(--b1);color:var(--t3);transition:all .2s;flex-shrink:0;}
.ag-pip-step.done .ag-pip-dot{background:var(--green);border-color:var(--green);color:#000;font-size:12px;}
.ag-pip-step.active .ag-pip-dot{background:var(--acc);border-color:var(--acc);color:#000;}
.ag-pip-lbl{font-size:8px;color:var(--t3);text-align:center;margin-top:5px;line-height:1.2;text-transform:uppercase;letter-spacing:.04em;max-width:60px;}
.ag-pip-step.done .ag-pip-lbl{color:var(--green);}
.ag-pip-step.active .ag-pip-lbl{color:var(--acc);}
.ag-stage-desc{display:flex;align-items:center;gap:10px;background:var(--sub);border:1px solid var(--b0);border-radius:7px;padding:10px 13px;margin-top:10px;}
.ag-stage-icon-lg{font-size:22px;flex-shrink:0;}
.ag-stage-current{font-size:13px;font-weight:600;color:var(--t1);letter-spacing:-.01em;}
.ag-stage-hint{font-size:11px;color:var(--t3);margin-top:2px;}
.ag-overlay{position:fixed;inset:0;background:rgba(0,0,0,.78);backdrop-filter:blur(8px);z-index:200;display:flex;align-items:center;justify-content:center;padding:20px;animation:agFadeIn .15s ease;}
@keyframes agFadeIn{from{opacity:0}to{opacity:1}}
.ag-modal{background:var(--surf);border:1px solid var(--b1);border-radius:14px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 28px 80px rgba(0,0,0,.75);animation:agSlideUp .2s var(--ease);}
.ag-modal-sm{max-width:360px;}.ag-modal-md{max-width:480px;}.ag-modal-lg{max-width:680px;}
@keyframes agSlideUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
.ag-modal-head{display:flex;align-items:flex-start;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--b0);}
.ag-modal-head-left{flex:1;min-width:0;}
.ag-modal-tag{font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.08em;font-weight:600;margin-bottom:3px;}
.ag-modal-title{font-size:16px;font-weight:600;letter-spacing:-.02em;line-height:1.2;}.ag-modal-sub{font-size:11.5px;color:var(--t3);margin-top:4px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.ag-close-btn{
  width:26px;height:26px;background:transparent;border:1px solid var(--b0);border-radius:5px;
  color:var(--t3);cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;
  transition:all .12s;flex-shrink:0;margin-left:10px;
}
.ag-close-btn:hover{background:var(--red-b);border-color:rgba(239,68,68,.25);color:var(--red);}
.ag-modal-body{padding:18px 20px;display:flex;flex-direction:column;gap:16px;}
.ag-modal-foot{display:flex;align-items:center;gap:8px;padding:13px 20px;border-top:1px solid var(--b0);flex-wrap:wrap;}

.ag-modal-2col{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
.ag-modal-section{display:flex;flex-direction:column;gap:10px;}
.ag-section-label{font-size:10px;font-weight:700;color:var(--t3);text-transform:uppercase;letter-spacing:.08em;}

/* ─ Info card ─ */
.ag-info-card{display:flex;align-items:flex-start;gap:12px;background:var(--sub);border:1px solid var(--b0);border-radius:8px;padding:12px;}
.ag-info-card-body{flex:1;min-width:0;}
.ag-info-name{font-size:14px;font-weight:600;color:var(--t1);letter-spacing:-.01em;margin-bottom:5px;}
.ag-info-row{font-size:12px;color:var(--t2);margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-info-row-full{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--t2);padding:8px 0;border-bottom:1px solid var(--b0);}
.ag-info-row-full:last-child{border-bottom:none;}
.ag-info-row-full span:first-child{font-size:16px;flex-shrink:0;}

/* ─ Property detail specs ─ */
.ag-prop-detail-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}
.ag-prop-spec{background:var(--sub);border:1px solid var(--b0);border-radius:7px;padding:10px 8px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:3px;}
.ag-prop-spec span:first-child{font-size:16px;}
.ag-prop-spec strong{font-size:13px;font-weight:700;color:var(--t1);font-variant-numeric:tabular-nums;}
.ag-prop-spec span:last-child{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.05em;}

.ag-amenities-wrap{display:flex;flex-wrap:wrap;gap:5px;}
.ag-amenity-chip{font-size:11px;background:var(--elev);border:1px solid var(--b1);border-radius:4px;padding:2px 8px;color:var(--t2);}
.ag-amenity-chip-sm{font-size:10px;background:var(--elev);border:1px solid var(--b0);border-radius:3px;padding:1px 6px;color:var(--t3);}
.ag-overview-text{font-size:12px;color:var(--t3);font-style:italic;background:var(--sub);border:1px solid var(--b0);border-radius:6px;padding:9px 11px;line-height:1.5;}

/* ─ Visit banner ─ */
.ag-visit-banner{
  display:flex;align-items:center;gap:12px;padding:12px 14px;
  background:var(--amber-b);border:1px solid rgba(245,158,11,.2);border-radius:8px;
}
.ag-visit-banner.urgent{background:var(--red-b);border-color:rgba(239,68,68,.2);}
.ag-visit-banner.past{background:var(--elev);border-color:var(--b0);opacity:.7;}
.ag-visit-banner-icon{font-size:20px;flex-shrink:0;}
.ag-visit-banner-date{font-size:14px;font-weight:600;color:var(--amber);}
.ag-visit-banner-note{font-size:11px;color:var(--t3);margin-top:2px;}
.ag-call-btn{margin-left:auto;display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:6px;border:1px solid rgba(245,158,11,.3);background:transparent;color:var(--amber);font-size:11.5px;font-weight:500;cursor:pointer;transition:all .12s;white-space:nowrap;}
.ag-call-btn:hover{background:var(--amber-b);}
.ag-msg-block{background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:10px 12px;font-size:12.5px;color:var(--t2);font-style:italic;line-height:1.5;}

/* ─ Waiting/done ─ */
.ag-waiting-tag{font-size:11px;color:var(--t3);}
.ag-accent{color:var(--acc);}

/* ─ Prop deal row ─ */
.ag-prop-deal-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--b0);}
.ag-prop-deal-row:last-child{border-bottom:none;}
.ag-prop-deal-client{font-size:12.5px;font-weight:500;color:var(--t1);flex:1;}
.ag-prop-deal-stage{font-size:11px;color:var(--t3);}

/* ─ Confirm ─ */
.ag-confirm-box{
  background:var(--surf);border:1px solid var(--b1);border-radius:14px;
  padding:28px 24px;max-width:360px;width:100%;text-align:center;
  animation:agSlideUp .2s var(--ease);box-shadow:0 28px 80px rgba(0,0,0,.75);
}
.ag-confirm-icon{font-size:32px;margin-bottom:12px;}
.ag-confirm-box h3{font-size:16px;font-weight:600;letter-spacing:-.02em;margin-bottom:8px;}
.ag-confirm-box p{font-size:13px;color:var(--t2);line-height:1.6;margin-bottom:20px;}
.ag-confirm-actions{display:flex;gap:8px;justify-content:center;}

/* ─ Profile ─ */
.ag-profile-hero{text-align:center;padding:8px 0 4px;}
.ag-profile-name{font-size:18px;font-weight:700;letter-spacing:-.02em;margin:10px 0 3px;}
.ag-profile-role{font-size:12px;color:var(--t3);}
.ag-profile-since{font-size:11px;color:var(--t4);margin-top:2px;}
.ag-profile-stats{display:flex;gap:0;border:1px solid var(--b0);border-radius:9px;overflow:hidden;margin-top:16px;}
.ag-profile-stat{flex:1;padding:12px;text-align:center;border-right:1px solid var(--b0);}
.ag-profile-stat:last-child{border-right:none;}
.ag-profile-stat-val{font-size:20px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;}
.ag-profile-stat-lbl{font-size:10px;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;margin-top:2px;}

/* ─ Visits page ─ */
.ag-section-hd{font-size:13px;font-weight:600;color:var(--t1);letter-spacing:-.01em;margin-bottom:12px;display:flex;align-items:center;gap:8px;}
.ag-section-count{background:var(--elev);border:1px solid var(--b0);border-radius:99px;font-size:10px;padding:1px 6px;color:var(--t2);font-weight:600;}
.ag-visits-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;}

.ag-visit-card{
  background:var(--card);border:1px solid var(--b0);border-radius:10px;
  overflow:hidden;transition:all .15s var(--ease);
}
.ag-visit-card:hover{border-color:var(--b1);}
.ag-visit-card.today{border-color:rgba(239,68,68,.3);}
.ag-visit-card.tomorrow{border-color:rgba(245,158,11,.3);}
.ag-visit-card.soon{border-color:rgba(59,130,246,.2);}

.ag-vc-head{display:flex;align-items:flex-start;gap:12px;padding:14px;}
.ag-vc-cal{width:44px;background:var(--elev);border:1px solid var(--b0);border-radius:8px;text-align:center;padding:6px 0;flex-shrink:0;}
.ag-vc-info{flex:1;min-width:0;}
.ag-vc-name{font-size:14px;font-weight:600;color:var(--t1);letter-spacing:-.01em;}
.ag-vc-meta{font-size:11.5px;color:var(--t3);margin-top:3px;}
.ag-days-badge{flex-shrink:0;font-size:11px;font-weight:700;padding:3px 8px;border-radius:99px;background:var(--elev);border:1px solid var(--b1);color:var(--t2);}
.ag-days-badge.today{background:var(--red-b);border-color:rgba(239,68,68,.3);color:var(--red);}
.ag-days-badge.tomorrow{background:var(--amber-b);border-color:rgba(245,158,11,.3);color:var(--amber);}
.ag-days-badge.soon{background:var(--blue-b);border-color:rgba(59,130,246,.2);color:var(--blue);}

.ag-vc-msg{font-size:11.5px;color:var(--t3);font-style:italic;padding:0 14px 10px;border-bottom:1px solid var(--b0);}
.ag-vc-props{padding:12px 14px;display:flex;flex-direction:column;gap:7px;}
.ag-vc-prop-chip{display:flex;align-items:flex-start;gap:8px;background:var(--elev);border:1px solid var(--b0);border-radius:7px;padding:8px 10px;font-size:12px;}
.ag-vc-actions{padding:12px 14px;border-top:1px solid var(--b0);}

.ag-past-visits{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;}
.ag-past-visit-row{display:flex;align-items:center;gap:14px;padding:11px 15px;border-bottom:1px solid var(--b0);font-size:12px;color:var(--t2);opacity:.65;}
.ag-past-visit-row:last-child{border-bottom:none;}
.ag-pv-date{color:var(--t3);font-family:var(--mono);font-size:11px;white-space:nowrap;}
.ag-pv-name{font-weight:500;color:var(--t1);flex:1;}
.ag-pv-props{flex:1;color:var(--t3);}
.ag-pv-phone{font-family:var(--mono);font-size:11px;color:var(--t3);}

/* ─ Properties page ─ */
.ag-props-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;}
.ag-prop-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;cursor:pointer;transition:all .15s var(--ease);}
.ag-prop-card:hover{border-color:var(--b1);transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.4);}
.ag-prop-thumb-area{height:100px;background:var(--elev);display:flex;align-items:center;justify-content:center;font-size:34px;position:relative;}
.ag-prop-thumb-badges{position:absolute;top:8px;left:8px;display:flex;gap:4px;}
.ag-featured-badge{background:rgba(232,166,69,.2);color:var(--acc);border:1px solid rgba(232,166,69,.3);font-size:9.5px;font-weight:600;padding:1px 6px;border-radius:3px;}
.ag-prop-deal-count{position:absolute;top:8px;right:8px;background:var(--blue-b);border:1px solid rgba(59,130,246,.3);color:var(--blue);font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:99px;}
.ag-prop-emoji{font-size:34px;}
.ag-prop-body{padding:12px 13px;}
.ag-prop-name{font-size:13.5px;font-weight:600;color:var(--t1);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-prop-loc{font-size:11px;color:var(--t3);margin-top:2px;}
.ag-prop-price{font-size:16px;font-weight:700;color:var(--t1);margin:8px 0 8px;letter-spacing:-.02em;font-variant-numeric:tabular-nums;}
.ag-prop-specs{display:flex;gap:4px;flex-wrap:wrap;}
.ag-prop-amenities{display:flex;flex-wrap:wrap;gap:3px;margin-top:7px;}
.ag-prop-my-deals{font-size:11px;color:var(--blue);margin-top:6px;font-weight:500;background:var(--blue-b);padding:4px 7px;border-radius:4px;border:1px solid rgba(59,130,246,.15);}

/* ─ Clients page ─ */
.ag-clients-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;}
.ag-client-card{background:var(--card);border:1px solid var(--b0);border-radius:10px;padding:16px;cursor:pointer;transition:all .15s var(--ease);display:flex;flex-direction:column;gap:12px;}
.ag-client-card:hover{border-color:var(--b1);background:var(--elev);}
.ag-cc-head{display:flex;align-items:flex-start;gap:10px;}
.ag-cc-info{flex:1;min-width:0;}
.ag-cc-name{font-size:14px;font-weight:600;color:var(--t1);letter-spacing:-.01em;}
.ag-cc-email{font-size:11px;color:var(--t3);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ag-cc-phone{font-size:11px;color:var(--t3);margin-top:1px;font-family:var(--mono);}
.ag-cc-stats{display:flex;gap:0;border:1px solid var(--b0);border-radius:8px;overflow:hidden;}
.ag-cc-stat{flex:1;padding:10px;text-align:center;border-right:1px solid var(--b0);}
.ag-cc-stat:last-child{border-right:none;}
.ag-cc-stat-val{font-size:18px;font-weight:700;color:var(--t1);font-variant-numeric:tabular-nums;}
.ag-cc-stat-lbl{font-size:9px;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;margin-top:1px;}
.ag-cc-actions{display:flex;gap:6px;}

/* ─ Completed table ─ */
.ag-completed-wrap{background:var(--card);border:1px solid var(--b0);border-radius:10px;overflow:hidden;}
.ag-completed-table{width:100%;border-collapse:collapse;}
.ag-completed-table thead tr{background:var(--sub);}
.ag-completed-table th{padding:9px 12px;text-align:left;font-size:9.5px;font-weight:700;color:var(--t3);letter-spacing:.06em;text-transform:uppercase;border-bottom:1px solid var(--b0);}
.ag-completed-table td{padding:11px 12px;border-bottom:1px solid var(--b0);font-size:12px;color:var(--t2);}
.ag-completed-table tbody tr:last-child td{border-bottom:none;}
.ag-completed-table tbody tr{cursor:pointer;transition:background .12s;}
.ag-completed-table tbody tr:hover td{background:rgba(255,255,255,.015);}
.ag-td-name{color:var(--t1);font-weight:500;display:flex;align-items:center;gap:6px;}
.ag-td-val{font-weight:600;color:var(--t1);font-family:var(--mono);font-size:11.5px;font-variant-numeric:tabular-nums;}
.ag-td-mono{font-family:var(--mono);font-size:11px;color:var(--t3);}
.ag-td-muted{color:var(--t3);font-size:11px;}

/* ─ Empty ─ */
.ag-empty-sm{padding:24px 15px;text-align:center;color:var(--t4);font-size:12px;}
.ag-empty-full{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;gap:10px;color:var(--t4);font-size:13px;}

/* ─ Toast ─ */
.ag-toast-stack{position:fixed;bottom:18px;right:18px;z-index:999;display:flex;flex-direction:column-reverse;gap:5px;}
.ag-toast{
  display:flex;align-items:center;gap:8px;padding:9px 13px;
  background:var(--elev);border:1px solid var(--b1);border-radius:7px;
  font-size:12.5px;box-shadow:0 10px 28px rgba(0,0,0,.6);
  min-width:220px;animation:agToastIn .2s var(--ease);
}
@keyframes agToastIn{from{transform:translateX(12px);opacity:0}to{transform:translateX(0);opacity:1}}
.ag-toast-success{border-left:2px solid var(--green);}
.ag-toast-error{border-left:2px solid var(--red);}
.ag-toast-info{border-left:2px solid var(--blue);}
.ag-toast-icon{font-size:14px;flex-shrink:0;}
.ag-toast-msg{flex:1;}
.ag-toast-close{margin-left:auto;background:none;border:none;color:var(--t3);cursor:pointer;font-size:16px;padding:0;}

/* ─ Loading ─ */
.ag-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:var(--bg);gap:12px;color:var(--t3);font-size:13px;}
.ag-spinner{width:26px;height:26px;border:2px solid var(--b1);border-top-color:var(--t2);border-radius:50%;animation:agSpin .7s linear infinite;}
@keyframes agSpin{to{transform:rotate(360deg)}}

/* ─ Responsive ─ */
@media(max-width:1200px){.ag-funnel-grid{grid-template-columns:repeat(4,1fr);}  }
@media(max-width:1024px){
  .ag-dash-grid{grid-template-columns:1fr;}
  .ag-modal-2col{grid-template-columns:1fr;}
  .ag-mdt-head,.ag-mdt-row{grid-template-columns:1.5fr 1.2fr 1.5fr 1fr 1fr .4fr;}
  .ag-list-head,.ag-list-row{grid-template-columns:1.5fr 1.2fr 1.5fr .7fr 1fr 1.2fr;}
}
@media(max-width:768px){
  .ag-stats-row{grid-template-columns:1fr 1fr;}
  .ag-deals-grid{grid-template-columns:1fr;}
  .ag-props-grid{grid-template-columns:1fr 1fr;}
  .ag-body .ag-page{padding:14px;}
  .ag-funnel-grid{grid-template-columns:repeat(4,1fr);}
  .ag-mdt-head,.ag-mdt-row{display:none;}
  .ag-visits-grid{grid-template-columns:1fr;}
}
@media(max-width:480px){
  .ag-stats-row{grid-template-columns:1fr;}
  .ag-props-grid{grid-template-columns:1fr;}
  .ag-clients-grid{grid-template-columns:1fr;}
  .ag-funnel-grid{grid-template-columns:repeat(2,1fr);}
}
`;