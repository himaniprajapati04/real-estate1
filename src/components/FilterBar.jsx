import { useState } from "react";
import { useNavigate } from "react-router-dom";

/* ─────────────────────────── STYLES ─────────────────────────── */
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

  :root {
    --gold: #C9A84C;
    --gold-light: #E8CB7D;
    --dark: #0D0D0D;
    --dark2: #161616;
    --dark3: #1E1E1E;
    --text: #F5F0E8;
    --muted: #A09880;
    --dim: #5A5448;
    --border: rgba(201, 168, 76, 0.18);
  }

  /* ── SECTION ── */
  .fb-section {
    background: var(--dark);
    padding-bottom: 40px;
    font-family: 'DM Sans', sans-serif;
  }

  /* ── SECTION HEADER ── */
  .fb-header {
    padding: 32px 48px 24px;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    border-bottom: 1px solid var(--border);
  }
  .fb-eyebrow {
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 6px;
  }
  .fb-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 28px;
    font-weight: 400;
    color: var(--text);
    letter-spacing: 0.02em;
  }
  .fb-header-right { display: flex; gap: 10px; }

  .fb-action-btn {
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    padding: 9px 20px;
    border: none;
    cursor: pointer;
    transition: all 0.25s;
  }
  .fb-action-btn.primary { background: var(--gold); color: var(--dark); }
  .fb-action-btn.primary:hover { background: var(--gold-light); }
  .fb-action-btn.ghost {
    background: transparent;
    color: var(--muted);
    border: 1px solid var(--border);
  }
  .fb-action-btn.ghost:hover { color: var(--text); border-color: rgba(201,168,76,0.4); }

  /* ── PROGRESS TRACK ── */
  .fb-progress-wrap { padding: 28px 48px; }
  .fb-progress-label {
    font-size: 9px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--dim);
    margin-bottom: 16px;
  }
  .fb-steps-row {
    display: flex;
    align-items: stretch;
    overflow-x: auto;
    padding-bottom: 8px;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
  }
  .fb-steps-row::-webkit-scrollbar { height: 2px; }
  .fb-steps-row::-webkit-scrollbar-thumb { background: var(--border); }

  /* connector */
  .fb-connector {
    width: 24px;
    height: 1px;
    flex-shrink: 0;
    align-self: center;
    margin-top: -4px;
  }
  .fb-connector.approved { background: var(--gold); }
  .fb-connector.pending  { background: rgba(201,168,76,0.4); }
  .fb-connector.open     { background: rgba(255,255,255,0.08); }

  /* step card */
  .fb-step {
    width: 148px;
    flex-shrink: 0;
    background: var(--dark2);
    border: 1px solid var(--border);
    padding: 14px 16px 12px;
    cursor: pointer;
    transition: border-color 0.3s, transform 0.2s;
    position: relative;
    overflow: hidden;
  }
  .fb-step:hover { border-color: rgba(201,168,76,0.5); transform: translateY(-2px); }

  /* top accent bar */
  .fb-step::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 2px;
  }
  .fb-step.approved::before { background: var(--gold); }
  .fb-step.pending::before  { background: rgba(201,168,76,0.45); }
  .fb-step.open::before     { background: rgba(255,255,255,0.08); }

  .fb-step-num {
    font-size: 9px;
    color: var(--dim);
    letter-spacing: 0.12em;
    margin-bottom: 8px;
  }
  .fb-step-label {
    font-size: 12px;
    font-weight: 400;
    color: var(--text);
    line-height: 1.35;
    margin-bottom: 10px;
    min-height: 32px;
  }
  .fb-step-status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    padding: 3px 8px;
  }
  .fb-step-status::before {
    content: '';
    width: 5px;
    height: 5px;
    flex-shrink: 0;
  }
  .fb-step.approved .fb-step-status { color: var(--gold); background: rgba(201,168,76,0.1); }
  .fb-step.approved .fb-step-status::before { background: var(--gold); }
  .fb-step.pending .fb-step-status  { color: #E8B84B; background: rgba(232,184,75,0.08); }
  .fb-step.pending .fb-step-status::before { background: #E8B84B; }
  .fb-step.open .fb-step-status     { color: var(--dim); background: rgba(255,255,255,0.04); }
  .fb-step.open .fb-step-status::before { background: var(--dim); }

  /* ── FILTER ── */
  .fb-filter-wrap { padding: 0 48px; }

  .fb-filter-toggle {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    background: var(--dark2);
    border: 1px solid var(--border);
    cursor: pointer;
    transition: border-color 0.3s;
    text-align: left;
  }
  .fb-filter-toggle:hover { border-color: rgba(201,168,76,0.4); }

  .fb-filter-toggle-left { display: flex; align-items: center; gap: 12px; }
  .fb-filter-icon { font-size: 13px; color: var(--gold); }
  .fb-filter-toggle-text {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--text);
  }
  .fb-filter-count {
    font-size: 9px;
    letter-spacing: 0.1em;
    color: var(--dark);
    background: var(--gold);
    padding: 2px 8px;
  }
  .fb-filter-caret {
    font-size: 11px;
    color: var(--muted);
    transition: transform 0.3s;
    display: inline-block;
  }
  .fb-filter-caret.open { transform: rotate(180deg); }

  .fb-filter-panel {
    background: var(--dark2);
    border: 1px solid var(--border);
    border-top: none;
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.4s ease, padding 0.4s ease;
    padding: 0 24px;
  }
  .fb-filter-panel.open { max-height: 600px; padding: 24px; }

  .fb-filter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px 28px;
  }
  .fb-filter-group-label {
    font-size: 9px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 10px;
  }
  .fb-filter-opts { display: flex; flex-wrap: wrap; gap: 6px; }
  .fb-filter-opt {
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0.1em;
    color: var(--muted);
    border: 1px solid var(--border);
    padding: 5px 12px;
    cursor: pointer;
    background: transparent;
    transition: color 0.25s, border-color 0.25s, background 0.25s;
  }
  .fb-filter-opt:hover { color: var(--text); border-color: rgba(201,168,76,0.4); }
  .fb-filter-opt.selected {
    color: var(--dark);
    background: var(--gold);
    border-color: var(--gold);
  }

  .fb-filter-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    padding-top: 20px;
    border-top: 1px solid var(--border);
    margin-top: 20px;
  }

  /* ── MODAL ── */
  .fb-modal-bg {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    z-index: 9000;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: fbFadeIn 0.25s ease;
    backdrop-filter: blur(3px);
  }
  @keyframes fbFadeIn { from { opacity: 0; } to { opacity: 1; } }

  .fb-modal {
    background: var(--dark2);
    border: 1px solid var(--border);
    width: 440px;
    max-width: 92vw;
    position: relative;
    animation: fbSlideUp 0.3s ease;
    overflow: hidden;
  }
  @keyframes fbSlideUp {
    from { opacity: 0; transform: translateY(20px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .fb-modal::before {
    content: '';
    display: block;
    height: 2px;
    background: var(--gold);
    width: 100%;
  }

  .fb-modal-head {
    padding: 24px 28px 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
  }
  .fb-modal-step-num {
    font-size: 9px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--dim);
    margin-bottom: 4px;
  }
  .fb-modal-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 24px;
    font-weight: 400;
    color: var(--text);
  }
  .fb-modal-close {
    background: none;
    border: 1px solid var(--border);
    color: var(--muted);
    width: 30px;
    height: 30px;
    cursor: pointer;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: color 0.2s, border-color 0.2s;
    flex-shrink: 0;
    margin-left: 16px;
  }
  .fb-modal-close:hover { color: var(--gold); border-color: var(--gold); }

  .fb-modal-body { padding: 20px 28px 28px; }

  .fb-modal-status-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: rgba(255,255,255,0.03);
    border: 1px solid var(--border);
    margin-bottom: 20px;
  }
  .fb-modal-status-label {
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--dim);
  }
  .fb-modal-status-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    padding: 4px 10px;
  }
  .fb-modal-status-badge::before { content: ''; width: 5px; height: 5px; flex-shrink: 0; }
  .fb-modal-status-badge.approved { color: var(--gold); background: rgba(201,168,76,0.1); }
  .fb-modal-status-badge.approved::before { background: var(--gold); }
  .fb-modal-status-badge.pending  { color: #E8B84B; background: rgba(232,184,75,0.08); }
  .fb-modal-status-badge.pending::before { background: #E8B84B; }
  .fb-modal-status-badge.open     { color: var(--dim); background: rgba(255,255,255,0.04); }
  .fb-modal-status-badge.open::before { background: var(--dim); }

  .fb-modal-info {
    font-size: 12px;
    font-weight: 300;
    color: var(--muted);
    line-height: 1.75;
    margin-bottom: 24px;
  }

  .fb-modal-actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .fb-modal-btn {
    font-family: 'DM Sans', sans-serif;
    font-size: 10px;
    font-weight: 500;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    padding: 10px 22px;
    border: none;
    cursor: pointer;
    transition: all 0.25s;
    flex: 1;
    min-width: 90px;
  }
  .fb-modal-btn.edit   { background: var(--gold); color: var(--dark); }
  .fb-modal-btn.edit:hover { background: var(--gold-light); }
  .fb-modal-btn.del    { background: transparent; color: #E87070; border: 1px solid rgba(232,112,112,0.3); }
  .fb-modal-btn.del:hover  { background: rgba(232,112,112,0.08); border-color: rgba(232,112,112,0.6); }
  .fb-modal-btn.close  { background: transparent; color: var(--muted); border: 1px solid var(--border); }
  .fb-modal-btn.close:hover { color: var(--text); border-color: rgba(201,168,76,0.4); }

  .fb-viewer-notice {
    font-size: 11px;
    color: var(--dim);
    font-style: italic;
    padding: 10px 0;
    letter-spacing: 0.04em;
    flex: 1;
  }

  /* ── RESPONSIVE ── */
  @media (max-width: 900px) {
    .fb-header { padding: 24px; flex-direction: column; align-items: flex-start; gap: 16px; }
    .fb-progress-wrap { padding: 24px; }
    .fb-filter-wrap { padding: 0 24px; }
  }
  @media (max-width: 600px) {
    .fb-modal-actions { flex-direction: column; }
  }
`;

/* ─────────────────────────── DATA ─────────────────────────── */
const initialSteps = [
  { id: 1, label: "Client Request",       status: "Approved", info: "The client has submitted a formal property request. All details have been reviewed and approved by the system." },
  { id: 2, label: "Admin Assigns Agent",  status: "Approved", info: "An agent has been successfully assigned to handle this request based on availability and expertise." },
  { id: 3, label: "Agent Contacts Client",status: "Pending",  info: "The assigned agent is yet to make initial contact with the client. Follow-up required within 24 hours." },
  { id: 4, label: "Client Confirms Agent",status: "Open",     info: "Awaiting client confirmation of the assigned agent before proceeding to site visits." },
  { id: 5, label: "Property Visit",       status: "Open",     info: "Site visit has not been scheduled yet. Will be initiated after client confirms agent." },
  { id: 6, label: "Registration Process", status: "Open",     info: "Legal documentation and registration formalities pending completion." },
  { id: 7, label: "Complaint Closed",     status: "Open",     info: "The request will be closed upon successful registration and handover." },
  { id: 8, label: "Feedback",             status: "Open",     info: "Client feedback collection will be initiated after complaint closure." },
];

const filterData = [
  { label: "Buy or Rent",   options: ["Buy", "Rent"] },
  { label: "Property Type", options: ["Flat", "Villa", "Shop", "Office", "Plot"] },
  { label: "Location",      options: ["Ahmedabad", "Gandhinagar", "Surat", "Vadodara", "Rajkot"] },
  { label: "Budget",        options: ["Under ₹25L", "₹25L – ₹50L", "₹50L – ₹1Cr", "Above ₹1Cr"] },
  { label: "Size",          options: ["1 BHK", "2 BHK", "3 BHK", "4+ BHK"] },
  { label: "Sort By",       options: ["Newest", "Price: Low → High", "Price: High → Low"] },
];

function pad(n) { return n < 10 ? `0${n}` : `${n}`; }

/* ─────────────────────────── STEP CARD ─────────────────────────── */
function StepCard({ step, index, total, onClick }) {
  const statusClass = step.status.toLowerCase();
  return (
    <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
      {index > 0 && <div className={`fb-connector ${statusClass}`} />}
      <div
        className={`fb-step ${statusClass}`}
        onClick={() => onClick(step)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && onClick(step)}
        aria-label={`${step.label} — ${step.status}`}
      >
        <div className="fb-step-num">STEP {pad(step.id)}</div>
        <div className="fb-step-label">{step.label}</div>
        <div className="fb-step-status">{step.status}</div>
      </div>
    </div>
  );
}

/* ─────────────────────────── MODAL ─────────────────────────── */
function StepModal({ step, index, total, userRole, onClose }) {
  if (!step) return null;
  const statusClass = step.status.toLowerCase();
  return (
    <div className="fb-modal-bg" onClick={onClose}>
      <div className="fb-modal" onClick={(e) => e.stopPropagation()}>
        <div className="fb-modal-head">
          <div>
            <div className="fb-modal-step-num">Step {pad(step.id)} of {pad(total)}</div>
            <div className="fb-modal-title">{step.label}</div>
          </div>
          <button className="fb-modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="fb-modal-body">
          <div className="fb-modal-status-row">
            <div className="fb-modal-status-label">Current Status</div>
            <div className={`fb-modal-status-badge ${statusClass}`}>{step.status}</div>
          </div>
          {step.info && (
            <div className="fb-modal-info">{step.info}</div>
          )}
          <div className="fb-modal-actions">
            {userRole === "admin" ? (
              <>
                <button className="fb-modal-btn edit">Edit Details</button>
                <button className="fb-modal-btn del">Delete Request</button>
                <button className="fb-modal-btn close" onClick={onClose}>Close</button>
              </>
            ) : (
              <>
                <div className="fb-viewer-notice">Read-only access — client view.</div>
                <button className="fb-modal-btn close" onClick={onClose}>Close</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── MAIN COMPONENT ─────────────────────────── */
export default function FilterBar({ wishlist, cart }) {
  const [steps]                   = useState(initialSteps);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters]     = useState({});
  const [selectedStep, setSelectedStep] = useState(null);

  // 🔹 SET ROLE: 'admin' sees edit/delete, 'client' is read-only
  const [userRole] = useState("admin");

  const navigate = useNavigate();

  const handleSelect = (label, value) => {
    setFilters((prev) => {
      if (prev[label] === value) {
        const next = { ...prev };
        delete next[label];
        return next;
      }
      return { ...prev, [label]: value };
    });
  };

  const clearFilters = () => setFilters({});
  const applyFilters = () => setFilterOpen(false);
  const activeCount  = Object.keys(filters).length;

  return (
    <>
      <style>{styles}</style>

      <section className="fb-section">

        {/* ── Section header ── */}
        <div className="fb-header">
          <div>
            <div className="fb-eyebrow">Transaction Pipeline</div>
            <div className="fb-title">Property Request Tracker</div>
          </div>
          <div className="fb-header-right">
            <button className="fb-action-btn ghost" onClick={() => navigate("/new-request")}>
              + New Request
            </button>
            <button className="fb-action-btn primary">
              Export Report
            </button>
          </div>
        </div>

        {/* ── Progress steps ── */}
        <div className="fb-progress-wrap">
          <div className="fb-progress-label">Current Stage</div>
          <div className="fb-steps-row">
            {steps.map((step, i) => (
              <StepCard
                key={step.id}
                step={step}
                index={i}
                total={steps.length}
                onClick={setSelectedStep}
              />
            ))}
          </div>
        </div>

        {/* ── Filter ── */}
        <div className="fb-filter-wrap">
          <button
            className="fb-filter-toggle"
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
            aria-controls="fbFilterPanel"
          >
            <div className="fb-filter-toggle-left">
              <span className="fb-filter-icon">⊞</span>
              <span className="fb-filter-toggle-text">Filter Properties</span>
              {activeCount > 0 && (
                <span className="fb-filter-count">{activeCount}</span>
              )}
            </div>
            <span className={`fb-filter-caret${filterOpen ? " open" : ""}`}>▾</span>
          </button>

          <div
            id="fbFilterPanel"
            className={`fb-filter-panel${filterOpen ? " open" : ""}`}
          >
            <div className="fb-filter-grid">
              {filterData.map(({ label, options }) => (
                <div key={label}>
                  <div className="fb-filter-group-label">{label}</div>
                  <div className="fb-filter-opts">
                    {options.map((option) => (
                      <button
                        key={option}
                        className={`fb-filter-opt${filters[label] === option ? " selected" : ""}`}
                        onClick={() => handleSelect(label, option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="fb-filter-footer">
              <button className="fb-action-btn ghost" onClick={clearFilters}>
                Clear All
              </button>
              <button className="fb-action-btn primary" onClick={applyFilters}>
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Step modal ── */}
      <StepModal
        step={selectedStep}
        index={selectedStep ? steps.findIndex((s) => s.id === selectedStep.id) : -1}
        total={steps.length}
        userRole={userRole}
        onClose={() => setSelectedStep(null)}
      />
    </>
  );
}