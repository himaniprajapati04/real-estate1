const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400;500&display=swap');

  :root {
    --gold: #C9A84C; --gold-light: #E8CB7D;
    --dark: #0D0D0D; --dark2: #161616;
    --text: #F5F0E8; --muted: #A09880; --dim: #5A5448;
    --border: rgba(201, 168, 76, 0.18);
  }

  .ft-wrap { background: var(--dark); font-family: 'DM Sans', sans-serif; }

  /* CTA band */
  .ft-cta { background: var(--gold); padding: 48px; display: flex; align-items: center; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
  .ft-cta-text h2 { font-family: 'Cormorant Garamond', serif; font-size: 32px; font-weight: 400; color: var(--dark); letter-spacing: 0.02em; margin-bottom: 6px; }
  .ft-cta-text p  { font-size: 13px; font-weight: 300; color: rgba(13,13,13,0.65); letter-spacing: 0.04em; }
  .ft-cta-btn { font-size: 12px; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase; background: var(--dark); color: var(--gold); padding: 14px 32px; border: none; cursor: pointer; transition: background 0.3s; white-space: nowrap; text-decoration: none; display: inline-block; }
  .ft-cta-btn:hover { background: #1a1a1a; }

  /* Main grid */
  .ft-main { padding: 60px 48px 40px; display: grid; grid-template-columns: 1.8fr 1fr 1fr 1fr; gap: 48px; }

  .ft-logo-area { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
  .ft-logo-icon  { width: 34px; height: 34px; border: 1.5px solid var(--gold); display: flex; align-items: center; justify-content: center; transform: rotate(45deg); flex-shrink: 0; }
  .ft-logo-inner { width: 12px; height: 12px; background: var(--gold); }
  .ft-logo-text  { font-family: 'Cormorant Garamond', serif; color: var(--text); }
  .ft-logo-name  { font-size: 18px; font-weight: 500; letter-spacing: 0.08em; line-height: 1.1; }
  .ft-logo-sub   { font-size: 9px; font-weight: 300; letter-spacing: 0.28em; color: var(--muted); text-transform: uppercase; }
  .ft-brand-desc { font-size: 13px; font-weight: 300; color: var(--muted); line-height: 1.8; margin-bottom: 28px; max-width: 240px; }

  .ft-social { display: flex; gap: 12px; }
  .ft-social-btn { width: 36px; height: 36px; border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: border-color 0.3s, color 0.3s; text-decoration: none; font-size: 13px; color: var(--muted); }
  .ft-social-btn:hover { border-color: var(--gold); color: var(--gold); }

  .ft-col-title { font-size: 10px; font-weight: 500; letter-spacing: 0.22em; text-transform: uppercase; color: var(--gold); margin-bottom: 20px; }
  .ft-col ul { list-style: none; }
  .ft-col ul li { margin-bottom: 12px; }
  .ft-col ul li a { font-size: 13px; font-weight: 300; color: var(--muted); text-decoration: none; letter-spacing: 0.03em; transition: color 0.3s; display: flex; align-items: center; gap: 6px; }
  .ft-col ul li a::before { content: '—'; font-size: 10px; color: var(--dim); transition: color 0.3s; }
  .ft-col ul li a:hover { color: var(--text); }
  .ft-col ul li a:hover::before { color: var(--gold); }

  .ft-contact-item { margin-bottom: 16px; }
  .ft-contact-label { font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--dim); margin-bottom: 3px; }
  .ft-contact-val { font-size: 13px; font-weight: 300; color: var(--muted); }
  .ft-contact-val a { color: var(--muted); text-decoration: none; transition: color 0.3s; }
  .ft-contact-val a:hover { color: var(--gold); }
  .ft-rera { font-size: 10px; font-weight: 400; letter-spacing: 0.1em; color: var(--dark); background: var(--gold); padding: 4px 10px; display: inline-block; }

  .ft-divider { border: none; border-top: 1px solid var(--border); margin: 0 48px; }

  .ft-bottom { padding: 24px 48px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
  .ft-copy { font-size: 11px; font-weight: 300; color: var(--dim); letter-spacing: 0.06em; }
  .ft-copy span { color: var(--muted); }
  .ft-legal { display: flex; gap: 28px; }
  .ft-legal a { font-size: 11px; font-weight: 300; color: var(--dim); text-decoration: none; letter-spacing: 0.06em; transition: color 0.3s; }
  .ft-legal a:hover { color: var(--muted); }

  @media (max-width: 768px) {
    .ft-cta { padding: 32px 24px; }
    .ft-main { grid-template-columns: 1fr 1fr; padding: 40px 24px 28px; gap: 32px; }
    .ft-brand { grid-column: 1 / -1; }
    .ft-divider { margin: 0 24px; }
    .ft-bottom { padding: 20px 24px; flex-direction: column; align-items: flex-start; gap: 12px; }
  }
  @media (max-width: 480px) {
    .ft-main { grid-template-columns: 1fr; }
  }
`;

const exploreLinks = ["Buy a Property", "Rent a Property", "New Launches", "Luxury Homes", "Commercial Spaces", "Plot & Land"];
const companyLinks = ["About Us", "Our Team", "Careers", "Press & Media", "Blog", "Contact"];
const socialLinks = [
  { label: "in", href: "https://linkedin.com" },
  { label: "tw", href: "https://twitter.com" },
  { label: "fb", href: "https://facebook.com" },
  { label: "yt", href: "https://youtube.com" },
];

export default function Footer() {
  return (
    <>
      <style>{styles}</style>
      <footer className="ft-wrap">
        {/* CTA Band */}
        <div className="ft-cta">
          <div className="ft-cta-text">
            <h2>Ready to find your dream home?</h2>
            <p>Speak with our property experts — no commitment required.</p>
          </div>
          <a href="/contact" className="ft-cta-btn">Book a Free Consultation</a>
        </div>

        {/* Main grid */}
        <div className="ft-main">
          {/* Brand */}
          <div className="ft-brand">
            <div className="ft-logo-area">
              <div className="ft-logo-icon"><div className="ft-logo-inner" /></div>
              <div className="ft-logo-text">
                <div className="ft-logo-name">Persist</div>
                <div className="ft-logo-sub">Real Estate</div>
              </div>
            </div>
            <p className="ft-brand-desc">
              India's trusted destination for premium residential and commercial properties.
              Helping families and investors find their perfect space since 2010.
            </p>
            <div className="ft-social">
              {socialLinks.map((s) => (
                <a key={s.label} href={s.href} className="ft-social-btn" target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div className="ft-col">
            <div className="ft-col-title">Explore</div>
            <ul>
              {exploreLinks.map((label) => (
                <li key={label}><a href="#">{label}</a></li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div className="ft-col">
            <div className="ft-col-title">Company</div>
            <ul>
              {companyLinks.map((label) => (
                <li key={label}><a href="#">{label}</a></li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="ft-col">
            <div className="ft-col-title">Contact</div>
            <div className="ft-contact-item">
              <div className="ft-contact-label">Headquarters</div>
              <div className="ft-contact-val">12th Floor, One BKC,<br />Mumbai — 400 051</div>
            </div>
            <div className="ft-contact-item">
              <div className="ft-contact-label">Phone</div>
              <div className="ft-contact-val"><a href="tel:+912212345678">+91 22 1234 5678</a></div>
            </div>
            <div className="ft-contact-item">
              <div className="ft-contact-label">Email</div>
              <div className="ft-contact-val"><a href="mailto:hello@persistrealty.in">hello@persistrealty.in</a></div>
            </div>
            <div style={{ marginTop: "20px" }}>
              <div className="ft-rera">RERA Reg: P51800012345</div>
            </div>
          </div>
        </div>

        <hr className="ft-divider" />

        {/* Bottom bar */}
        <div className="ft-bottom">
          <div className="ft-copy">© 2026 <span>Persist Real Estate Pvt. Ltd.</span> · All rights reserved.</div>
          <div className="ft-legal">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Use</a>
            <a href="#">Disclaimer</a>
            <a href="#">Sitemap</a>
          </div>
        </div>
      </footer>
    </>
  );
}