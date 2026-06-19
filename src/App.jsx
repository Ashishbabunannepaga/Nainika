"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, Globe, Code, Share2, Video, BarChart2,
  ArrowRight, CheckCircle, Phone, Mail, Menu, X,
  Shield, Award, Zap, Sun, Moon, Target, Layers, TrendingUp
} from "lucide-react";

/* -----------------------------------------
   Static Chart Data (Outside component to prevent rendering loops)
   ----------------------------------------- */
const CHART_DATA = [22, 38, 31, 55, 48, 72, 65, 88, 76, 95, 82, 110];
const CHART_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* -----------------------------------------
   Custom Animation & Interaction Hooks
   ----------------------------------------- */

// 1. Intersection Observer for Scroll-In Animations
const useInView = (threshold = 0.1) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
        }
      },
      { threshold }
    );
    const currentRef = ref.current;
    if (currentRef) observer.observe(currentRef);
    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [threshold]);
  return [ref, inView];
};

// 2. Spotlight Tracking for Bento Grid Border Lights
const useSpotlight = () => {
  const ref = useRef(null);
  const handleMouseMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ref.current.style.setProperty("--mouse-x", `${x}px`);
    ref.current.style.setProperty("--mouse-y", `${y}px`);
  }, []);
  return { ref, onMouseMove: handleMouseMove };
};

// 3. Apple 3D Tilt Hook for Metrics Cards
const useTilt = () => {
  const ref = useRef(null);
  const handleMouseMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) scale(1.03)`;
  }, []);
  const handleMouseLeave = useCallback(() => {
    if (ref.current) {
      ref.current.style.transform = "perspective(800px) rotateY(0deg) rotateX(0deg) scale(1)";
    }
  }, []);
  return { ref, onMouseMove: handleMouseMove, onMouseLeave: handleMouseLeave };
};

// 4. Scroll Tracker for Sticky Animations (Apple Style)
const useScrollProgress = (containerRef) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const totalHeight = rect.height - window.innerHeight;
      const scrolled = -rect.top;
      const pct = Math.max(0, Math.min(1, scrolled / totalHeight));
      setProgress(pct);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [containerRef]);

  return progress;
};

/* -----------------------------------------
   Interactive Components
   ----------------------------------------- */

// High-performance canvas chart (Using safe Javascript color inputs)
const DashboardChart = ({ dark }) => {
  const canvasRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);
  const [cursorX, setCursorX] = useState(null);

  const drawChart = useCallback((highlightX = null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const pad = { t: 16, b: 24, l: 20, r: 16 };
    const cW = W - pad.l - pad.r, cH = H - pad.t - pad.b;
    ctx.clearRect(0, 0, W, H);
    
    // Explicit color mapping to avoid Canvas var() crash
    const colorPrimary = dark ? "#06b6d4" : "#0891b2";
    const colorPrimaryGlow = dark ? "rgba(6, 182, 212, 0.15)" : "rgba(8, 145, 178, 0.08)";
    const colorPrimaryHoverGlow = dark ? "rgba(6, 182, 212, 0.45)" : "rgba(8, 145, 178, 0.3)";
    const colorFillStart = dark ? "rgba(6, 182, 212, 0.15)" : "rgba(8, 145, 178, 0.1)";
    const colorFillEnd = "rgba(0, 0, 0, 0)"; 
    const colorTextMuted = dark ? "rgba(148, 163, 184, 0.6)" : "rgba(71, 85, 105, 0.7)";
    const colorBg = dark ? "#030712" : "#ffffff";

    const max = Math.max(...CHART_DATA) * 1.15;
    const pts = CHART_DATA.map((v, i) => ({
      x: pad.l + (i / (CHART_DATA.length - 1)) * cW,
      y: pad.t + cH - (v / max) * cH
    }));

    // Draw Curve
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1].x + pts[i].x) / 2;
      ctx.bezierCurveTo(cx, pts[i - 1].y, cx, pts[i].y, pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = colorPrimary;
    ctx.lineWidth = 3.5;
    ctx.shadowColor = colorPrimaryGlow;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Fill under curve
    const grad = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
    grad.addColorStop(0, colorFillStart);
    grad.addColorStop(1, colorFillEnd);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1].x + pts[i].x) / 2;
      ctx.bezierCurveTo(cx, pts[i - 1].y, cx, pts[i].y, pts[i].x, pts[i].y);
    }
    ctx.lineTo(pts[pts.length - 1].x, H - pad.b);
    ctx.lineTo(pts[0].x, H - pad.b);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Render Labels
    CHART_LABELS.forEach((l, i) => {
      if (i % 3 === 0) {
        ctx.fillStyle = colorTextMuted;
        ctx.font = "600 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(l, pts[i].x, H - 4);
      }
    });

    // Handle Active Hover State
    if (highlightX !== null) {
      const rel = (highlightX - pad.l) / cW;
      const idx = Math.round(rel * (CHART_DATA.length - 1));
      const clampedIdx = Math.max(0, Math.min(CHART_DATA.length - 1, idx));
      const px = pts[clampedIdx].x;

      ctx.beginPath();
      ctx.moveTo(px, pad.t);
      ctx.lineTo(px, H - pad.b);
      ctx.strokeStyle = colorPrimaryHoverGlow;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(pts[clampedIdx].x, pts[clampedIdx].y, 6, 0, Math.PI * 2);
      ctx.fillStyle = colorPrimary;
      ctx.strokeStyle = colorBg;
      ctx.lineWidth = 2.5;
      ctx.fill();
      ctx.stroke();

      setTooltip({
        x: pts[clampedIdx].x,
        y: pts[clampedIdx].y,
        val: CHART_DATA[clampedIdx],
        label: CHART_LABELS[clampedIdx]
      });
    } else {
      setTooltip(null);
    }
  }, [dark]);

  useEffect(() => {
    drawChart(cursorX);
  }, [cursorX, dark, drawChart]);

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    setCursorX((e.clientX - rect.left) * scaleX);
  };

  return (
    <div style={{ position: "relative" }}>
      <canvas
        ref={canvasRef}
        width={320}
        height={130}
        style={{ width: "100%", height: "130px", cursor: "crosshair" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { setCursorX(null); setTooltip(null); }}
      />
      {tooltip && (
        <div style={{
          position: "absolute",
          left: `${(tooltip.x / 320) * 100}%`,
          top: `${(tooltip.y / 130) * 100 - 32}%`,
          transform: "translateX(-50%)",
          background: "var(--primary)",
          color: "#fff",
          fontSize: "11px",
          padding: "4px 8px",
          borderRadius: "6px",
          pointerEvents: "none",
          whiteSpace: "nowrap",
          fontWeight: 700,
          boxShadow: "0 4px 12px var(--primary-glow)"
        }}>
          {tooltip.label}: +{tooltip.val}%
        </div>
      )}
    </div>
  );
};

// Spotlight Card for Bento layouts
const SpotlightCard = ({ children, className = "", style = {} }) => {
  const { ref, onMouseMove } = useSpotlight();
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      className={`spotlight-card ${className}`}
      style={style}
    >
      <div className="spotlight-card-content">
        {children}
      </div>
    </div>
  );
};

// 3D Hover Card
const MetricCard = ({ label, value, sub, color }) => {
  const { ref, onMouseMove, onMouseLeave } = useTilt();
  return (
    <div
      ref={ref}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="metric-card"
    >
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color }}>{value}</div>
      <div className="metric-sub">{sub}</div>
    </div>
  );
};

// Global Layout Fade wrapper
const FadeInSection = ({ children, delay = 0 }) => {
  const [ref, inView] = useInView();
  return (
    <div
      ref={ref}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0px)" : "translateY(30px)",
        transition: `opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s`
      }}
    >
      {children}
    </div>
  );
};

/* -----------------------------------------
   Main Component (Defaulted to Light Mode)
   ----------------------------------------- */

export default function NainikaLanding() {
  const [dark, setDark] = useState(false); // Default to light mode
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", service: "" });
  const [submitted, setSubmitted] = useState(false);

  const appleSectionRef = useRef(null);
  const scrollProgress = useScrollProgress(appleSectionRef);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Sync state variables with DOM properties
  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.style.setProperty("--bg", "#030712");
      root.style.setProperty("--text", "#f9fafb");
      root.style.setProperty("--text-muted", "#9ca3af");
      root.style.setProperty("--text-ultra-muted", "#4b5563");
      root.style.setProperty("--border", "rgba(255, 255, 255, 0.08)");
      root.style.setProperty("--card-bg", "rgba(255, 255, 255, 0.02)");
      root.style.setProperty("--card-hover-border", "rgba(255, 255, 255, 0.15)");
      root.style.setProperty("--primary", "#06b6d4");
      root.style.setProperty("--primary-glow", "rgba(6, 182, 212, 0.15)");
      root.style.setProperty("--primary-hover-glow", "rgba(6, 182, 212, 0.45)");
      root.style.setProperty("--secondary", "#6366f1");
      root.style.setProperty("--chart-fill-start", "rgba(6,182,212,0.15)");
      root.style.setProperty("--chart-fill-end", "rgba(6,182,212,0)");
    } else {
      root.style.setProperty("--bg", "#ffffff");
      root.style.setProperty("--text", "#0f172a");
      root.style.setProperty("--text-muted", "#475569");
      root.style.setProperty("--text-ultra-muted", "#94a3b8");
      root.style.setProperty("--border", "rgba(15, 23, 42, 0.08)");
      root.style.setProperty("--card-bg", "rgba(15, 23, 42, 0.015)");
      root.style.setProperty("--card-hover-border", "rgba(15, 23, 42, 0.15)");
      root.style.setProperty("--primary", "#0891b2");
      root.style.setProperty("--primary-glow", "rgba(8, 145, 178, 0.08)");
      root.style.setProperty("--primary-hover-glow", "rgba(8, 145, 178, 0.3)");
      root.style.setProperty("--secondary", "#4f46e5");
      root.style.setProperty("--chart-fill-start", "rgba(8,145,178,0.1)");
      root.style.setProperty("--chart-fill-end", "rgba(8,145,178,0)");
    }
  }, [dark]);

  const services = [
    { icon: <Target className="animate-pulse-slow" size={28} />, title: "Paid Traffic Campaigns", sub: "Google & Meta Ads", desc: "Precision targeting, continuous creative testing grids, and structured conversion funnels engineered to maximize return on ad spend.", color: "var(--primary)" },
    { icon: <Search className="animate-bounce-subtle" size={22} />, title: "Organic SEO Dominance", sub: "Search Optimization", desc: "Technical web auditing, high-intent keyword alignment schemes, and Maps indexing strategies to scale search engine real estate.", color: "var(--secondary)" },
    { icon: <Code className="animate-pulse-slow" size={22} />, title: "Performance Web Engineering", sub: "Fast Landing Pages", desc: "High-speed landing pages and modular business websites programmed to load instantly and convert visitors into active leads.", color: "#8b5cf6" },
    { icon: <Share2 className="animate-spin-slow" size={22} />, title: "Social Channel Architecture", sub: "Content & Brand Design", desc: "Platform-native graphic guidelines, continuous Reels/TikTok strategies, and content templates designed to acquire real audiences.", color: "#10b981" },
    { icon: <Video className="animate-bounce-subtle" size={22} />, title: "Video Production & Assets", sub: "Short-Form Attention", desc: "Slick, scroll-stopping promotional videos and motion ad creatives engineered specifically to capture busy customer attention spans.", color: "#ec4899" },
  ];

  const cases = [
    { client: "Hyderabad Real Estate Client", type: "Lead Gen & CRM Strategy", challenge: "Experiencing high cost-per-lead and poor system organization through old marketing paths.", strategy: "Configured direct WhatsApp-integrated CRM capture funnels combined with optimized Meta Lead Ads.", stat: "+140% Lead Velocity", color: "var(--primary)" },
    { client: "D2C Apparel Brand", type: "Paid Media Scale Operation", challenge: "Encountering ad creative fatigue and audience decay while attempting to scale monthly spend.", strategy: "Deployed visual creative testing arrays alongside targeted customer interest layering.", stat: "3.5× Campaign ROAS", color: "var(--secondary)" },
    { client: "Multilocation Dental Clinic", type: "Local Maps Rank Optimization", challenge: "Struggling to show up organically on Google Map Packs against dense regional competitors.", strategy: "Optimized Google Business Profiles, accelerated direct client review collection, and implemented local schema tags.", stat: "Top 3 Local Ranks", color: "#10b981" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="main-wrapper">

      {/* HEADER & NAVIGATION */}
      <nav className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}>
        <div className="navbar-container">
          <div className="brand-logo">
            Nainika Digital Ads
          </div>
          <div className="nav-links">
            {["Home", "Services", "Case Studies", "About", "Contact"].map((item) => (
              <a key={item} href={`#${item.toLowerCase().replace(" ", "-")}`}>{item}</a>
            ))}
          </div>
          <div className="nav-actions">
            <button className="theme-toggle" onClick={() => setDark(!dark)}>
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <a href="#contact" className="cta-button-nav">Book a Call</a>
            <button className="mobile-toggle" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="mobile-nav-menu">
            {["Home", "Services", "Case Studies", "About", "Contact"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(" ", "-")}`}
                onClick={() => setMenuOpen(false)}
              >
                {item}
              </a>
            ))}
          </div>
        )}
      </nav>

      {/* HERO SECTION */}
      <section id="home" className="hero-section">
        <div className="hero-radial-glow-1" />
        <div className="hero-radial-glow-2" />
        <div className="hero-container">
          
          <div className="hero-text-block">
            <div className="badge-promo">
              🚀 Hyderabad’s Premier Growth Agency
            </div>
            <h1 className="hero-title">
              We Don't Run Ads.<br />
              <span className="hero-title-accent">We Drive Results.</span>
            </h1>
            <p className="hero-description">
              Full-funnel digital growth for ambitious businesses — translating media spend into measurable leads, sales expansion, and high-converting creative designs.
            </p>
            <div className="hero-cta-group">
              <a href="#contact" className="hero-cta-primary">
                Get a Free Strategy Call <ArrowRight size={16} />
              </a>
              <a href="#case-studies" className="hero-cta-secondary">
                View Case Studies
              </a>
            </div>
            <div className="hero-trust-badges">
              {[
                { icon: <Award size={13} />, label: "Meta Partner" },
                { icon: <Globe size={13} />, label: "Google Partner" },
                { icon: <Shield size={13} />, label: "Secure Data Tracking" }
              ].map((badge) => (
                <div key={badge.label} className="trust-badge-item">
                  <span className="trust-badge-icon">{badge.icon}</span> {badge.label}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Dashboard Asset */}
          <div className="hero-visual-block">
            <div className="dashboard-container">
              <div className="dashboard-header">
                <div>
                  <div className="dashboard-meta">Live Growth Dashboard</div>
                  <div className="dashboard-title">Campaign Performance</div>
                </div>
                <div className="dashboard-live-indicator">● LIVE</div>
              </div>
              <div className="dashboard-metrics-grid">
                <MetricCard label="Lead Velocity" value="+140%" sub="vs last quarter" color="var(--primary)" />
                <MetricCard label="Average ROAS" value="3.5×" sub="avg return" color="var(--secondary)" />
              </div>
              <div style={{ marginBottom: "16px" }}>
                <div className="chart-meta">
                  <span>Lead Acquisition Curve (YTD)</span>
                  <span style={{ color: "var(--primary)", fontWeight: 700 }}>+110%</span>
                </div>
                <DashboardChart dark={dark} />
              </div>
              {[
                { label: "Meta Advertising CTR", pct: 82, color: "var(--primary)", val: "4.2%" },
                { label: "Google Conversions", pct: 68, color: "var(--secondary)", val: "6.1%" },
                { label: "SEO Organic Traffic", pct: 91, color: "#10b981", val: "+91%" },
              ].map((bar) => (
                <div key={bar.label} style={{ marginBottom: "12px" }}>
                  <div className="progress-meta">
                    <span>{bar.label}</span>
                    <span style={{ color: bar.color, fontWeight: 700 }}>{bar.val}</span>
                  </div>
                  <div className="progress-bar-container">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${bar.pct}%`,
                        background: `linear-gradient(90deg, ${bar.color}, ${bar.color}cc)`
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* APPLE STORYTELLING SCROLL REVEAL (Re-engineered to prevent overlapping) */}
      <section ref={appleSectionRef} className="apple-scroll-container">
        <div className="apple-sticky-element">
          <div className="apple-grid">
            
            {/* Left Column: Pinned Sticky Visual display */}
            <div className="apple-visual">
              <div className="visual-outer-shell">
                <div className="visual-inner-screen">
                  
                  {/* Visual 1: Interactive Ad Mockup */}
                  <div 
                    className="morphing-layer"
                    style={{
                      opacity: scrollProgress < 0.35 ? 1 : 0,
                      transform: `scale(${1 + scrollProgress * 0.1}) translate3d(0, ${-scrollProgress * 20}px, 0)`
                    }}
                  >
                    <div className="mockup-header">
                      <div className="mockup-profile-pic" />
                      <div>
                        <div className="mockup-profile-name">Nainika Brand Campaign</div>
                        <div className="mockup-profile-meta">Sponsored ● Active</div>
                      </div>
                    </div>
                    <div className="mockup-ad-copy">Need more qualified business leads in Hyderabad? We drive actual sales volume...</div>
                    <div className="mockup-ad-creative">
                      <div className="creative-chart-mini">
                        <TrendingUp size={24} style={{ color: "#06b6d4", animation: "bounceSubtle 2s infinite" }} />
                        <span>ROI: 3.5x</span>
                      </div>
                    </div>
                    <div className="mockup-ad-footer">
                      <div style={{ fontSize: "11px", fontWeight: "600" }}>Nainika Digital Ads</div>
                      <div className="mockup-cta-btn">Learn More</div>
                    </div>
                  </div>

                  {/* Visual 2: Dynamic ROI Expansion Ring */}
                  <div 
                    className="morphing-layer"
                    style={{
                      opacity: scrollProgress >= 0.35 && scrollProgress < 0.7 ? 1 : 0,
                      transform: `scale(${0.95 + scrollProgress * 0.05})`
                    }}
                  >
                    <div className="morph-metric" style={{ color: "var(--secondary)" }}>3.5x</div>
                    <div className="morph-label">ROAS Expansion</div>
                    <div className="circular-rings">
                      <div className="ring ring-1" />
                      <div className="ring ring-2" />
                    </div>
                  </div>

                  {/* Visual 3: Google SERP Rank Mockup */}
                  <div 
                    className="morphing-layer"
                    style={{
                      opacity: scrollProgress >= 0.7 ? 1 : 0,
                      transform: `scale(${0.85 + scrollProgress * 0.15})`
                    }}
                  >
                    <div className="serp-container">
                      <div className="serp-title">Google Search Results</div>
                      <div className="serp-item active">
                        <span className="serp-rank">#1</span>
                        <div className="serp-result-meta">
                          <div className="serp-link">https://nainikadigital.in</div>
                          <div className="serp-heading">Top Growth Agency in Hyderabad</div>
                        </div>
                      </div>
                      <div className="serp-item">
                        <span className="serp-rank">#2</span>
                        <div className="serp-result-meta">
                          <div className="serp-link">https://competitor.com</div>
                          <div className="serp-heading">Standard Paid Marketing...</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Flowing Scroll Text Block (No absolute overlapping) */}
            <div className="apple-text-scroller">
              <div className="scroll-paragraph" style={{ opacity: scrollProgress < 0.35 ? 1 : 0.25 }}>
                <span className="step-num" style={{ color: "var(--primary)" }}>01</span>
                <h3>Scale Your Lead Generation Flow</h3>
                <p>We replace ineffective, unoptimized ad campaigns with streamlined client acquisition funnels. Generate hyper-focused, qualified inquiries that match your sales team's targets.</p>
              </div>
              <div className="scroll-paragraph" style={{ opacity: scrollProgress >= 0.35 && scrollProgress < 0.7 ? 1 : 0.25 }}>
                <span className="step-num" style={{ color: "var(--secondary)" }}>02</span>
                <h3>Optimize and Multiply ROAS</h3>
                <p>We do not guess with visual media budgets. We build extensive testing arrays and customer targeting overlays, allowing brands to scale spend without losing conversion efficiency.</p>
              </div>
              <div className="scroll-paragraph" style={{ opacity: scrollProgress >= 0.7 ? 1 : 0.25 }}>
                <span className="step-num" style={{ color: "#10b981" }}>03</span>
                <h3>Hyperlocal Authority Expansion</h3>
                <p>Own your local geographic market. Our targeted Maps optimization schemas place your brand at the very top of regional maps searches, driving local traffic directly to your business.</p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SERVICES GRID (BENTO SYSTEM) */}
      <section id="services" className="services-section">
        <div className="services-radial-glow" />
        <div className="container">
          <FadeInSection>
            <div className="section-header">
              <div className="section-subtitle">Our Capabilities</div>
              <h2 className="section-title">Engineered to Drive Growth</h2>
              <p className="section-desc">From creative asset generation to backend lead conversions — we deliver comprehensive digital solutions.</p>
            </div>
          </FadeInSection>
          
          <div className="bento-grid">
            {services.map((service, idx) => (
              <FadeInSection key={service.title} delay={idx * 0.08}>
                <SpotlightCard className={`bento-card ${idx === 0 ? "bento-card-large" : ""}`}>
                  <div className="bento-inner-layout">
                    <div className="bento-icon-wrapper" style={{ color: service.color, background: `${service.color}15`, borderColor: `${service.color}30` }}>
                      {service.icon}
                    </div>
                    <div>
                      <div className="bento-card-meta" style={{ color: service.color }}>{service.sub}</div>
                      <h3 className="bento-card-title">{service.title}</h3>
                      <p className="bento-card-description">{service.desc}</p>
                      
                      {idx === 0 && (
                        <div className="bento-tags-row">
                          {["Search Optimization", "Performance Max", "Retargeting Systems", "Meta Ad Funnels"].map((tag) => (
                            <span key={tag} className="bento-tag">{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </SpotlightCard>
              </FadeInSection>
            ))}
          </div>
        </div>
      </section>

      {/* CASE STUDIES SECTION */}
      <section id="case-studies" className="cases-section">
        <div className="container">
          <FadeInSection>
            <div className="section-header">
              <div className="section-subtitle">Case Studies</div>
              <h2 className="section-title">Measurable Outcomes</h2>
              <p className="section-desc">Authentic performance matrices from our active client campaigns.</p>
            </div>
          </FadeInSection>

          <div className="cases-grid">
            {cases.map((item, idx) => (
              <FadeInSection key={item.client} delay={idx * 0.1}>
                <div className="case-card">
                  <div>
                    <div className="case-card-header">
                      <div>
                        <h3 className="case-client-name">{item.client}</h3>
                        <div className="case-campaign-type">{item.type}</div>
                      </div>
                      <BarChart2 size={20} style={{ color: item.color }} />
                    </div>
                    <div className="case-narrative">
                      <div className="case-meta-label">Challenge</div>
                      <p className="case-text">{item.challenge}</p>
                    </div>
                    <div className="case-narrative">
                      <div className="case-meta-label">Our Strategy</div>
                      <p className="case-text">{item.strategy}</p>
                    </div>
                  </div>
                  <div className="case-outcome-block" style={{ background: `${item.color}10`, borderColor: `${item.color}25` }}>
                    <div className="case-metric-big" style={{ color: item.color }}>{item.stat}</div>
                    <div className="case-outcome-label">Verified Campaign Outcome</div>
                  </div>
                </div>
              </FadeInSection>
            ))}
          </div>

          {/* Quick Metrics Banner */}
          <FadeInSection delay={0.15}>
            <div className="quick-metrics-banner">
              {[
                { val: "50+", label: "Clients Scaled", color: "var(--primary)" },
                { val: "₹2.4Cr+", label: "Managed Ad Spend", color: "var(--secondary)" },
                { val: "4.8×", label: "Client Retainers ROAS", color: "#8b5cf6" },
                { val: "98%", label: "Client Loyalty Score", color: "#10b981" },
              ].map((m, idx) => (
                <div key={m.label} className="quick-metric-column" style={{ borderRight: idx < 3 ? "1px solid var(--border)" : "none" }}>
                  <div className="metric-header-value" style={{ color: m.color }}>{m.val}</div>
                  <div className="metric-header-label">{m.label}</div>
                </div>
              ))}
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* PHILOSOPHY & ABOUT */}
      <section id="about" className="about-section">
        <div className="about-radial-glow" />
        <div className="container-narrow">
          <FadeInSection>
            <div className="section-subtitle-center">Our Philosophy</div>
            <h2 className="about-headline">
              Your Business Growth is <span className="gradient-about-text">Our Success Pillar.</span>
            </h2>
            
            {/* Added Premium Unsplash Marketing Team Image */}
            <div className="about-image-wrapper">
              <img 
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop" 
                alt="Nainika Marketing Team Collaboration" 
                className="about-image"
              />
            </div>

            <p className="about-narrative-paragraph">
              We operate strictly as an aligned performance growth partner — not as a detached vendor. Every creative piece, advertising campaign, and backend conversion funnel configured is held accountable to a singular standard: did it grow your business?
            </p>
            <p className="about-narrative-paragraph">
              Founded by <strong style={{ color: "var(--text)" }}>Usha Kiran</strong>, Nainika Digital Ads leverages a disciplined combination of design aesthetics and hard performance metrics. We analyze, optimize, and scale campaigns systematically.
            </p>
            <div className="about-pillars-grid">
              {[
                { icon: <Zap size={16} />, text: "Data-driven campaign scaling" },
                { icon: <Target size={16} />, text: "Conversion-focused metrics" },
                { icon: <Layers size={16} />, text: "Full-funnel campaign control" },
                { icon: <CheckCircle size={16} />, text: "Transparent tracking & reporting" },
              ].map((pill) => (
                <div key={pill.text} className="about-pillar-card">
                  <span className="pillar-icon">{pill.icon}</span> {pill.text}
                </div>
              ))}
            </div>
          </FadeInSection>
        </div>
      </section>

      {/* CONTACT FORM */}
      <section id="contact" className="contact-section">
        <div className="container-narrow">
          <FadeInSection>
            <div className="section-header">
              <div className="section-subtitle">Get In Touch</div>
              <h2 className="section-title">Ready to Scale?</h2>
              <p className="section-desc">Reserve a complimentary 30-minute growth consultation and audit your current traffic channels.</p>
            </div>

            {submitted ? (
              <div className="submit-success-card">
                <CheckCircle size={40} style={{ color: "var(--primary)", marginBottom: "16px" }} />
                <h3 className="success-headline">Consultation Request Confirmed</h3>
                <p className="success-sub">We will reach out to schedule your strategy review session within 24 hours.</p>
              </div>
            ) : (
              <div className="form-card">
                <form onSubmit={handleSubmit} className="form-layout">
                  {[
                    { key: "name", label: "Full Name", type: "text", placeholder: "Your name" },
                    { key: "email", label: "Business Email", type: "email", placeholder: "you@company.com" },
                    { key: "phone", label: "Phone Number", type: "tel", placeholder: "+91 98765 43210" },
                  ].map((field) => (
                    <div key={field.key} className="form-group">
                      <label className="form-label">{field.label}</label>
                      <input
                        type={field.type}
                        placeholder={field.placeholder}
                        value={formData[field.key]}
                        onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                        className="form-input"
                        required
                      />
                    </div>
                  ))}
                  <div className="form-group">
                    <label className="form-label">Primary Objective</label>
                    <select
                      value={formData.service}
                      onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                      className="form-select"
                      required
                    >
                      <option value="" disabled>Select your goal…</option>
                      {["Paid Search & Social Scale", "Local Maps Ranking Dominance", "Performance Website Rebuild", "Complete Multi-Channel Retainer"].map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="form-submit-button">
                    Book My Free Consultation <ArrowRight size={16} />
                  </button>
                </form>
              </div>
            )}
          </FadeInSection>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-container">
          <div className="footer-brand">
            Nainika Digital Ads
          </div>
          <div className="footer-links">
            {["Privacy Policy", "Terms of Service", "Sitemap"].map((item) => (
              <a key={item} href="#about" className="footer-link">{item}</a>
            ))}
          </div>
          <div className="footer-contact-info">
            <a href="tel:7981533543" className="footer-contact-item">
              <Phone size={14} /> 7981533543
            </a>
            <a href="mailto:hello@nainika.in" className="footer-contact-item">
              <Mail size={14} /> hello@nainika.in
            </a>
          </div>
          <div className="footer-credits">
            © 2026 Nainika Digital Ads. All rights reserved. | Hyderabad, India
          </div>
        </div>
      </footer>

      {/* GLOBAL STYLESHEET */}
      <style>{`
        /* --- CSS Variable & Transition System --- */
        :root {
          --transition: 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          margin: 0;
          padding: 0;
          overflow-x: hidden;
        }

        .main-wrapper {
          background: var(--bg);
          color: var(--text);
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          transition: background-color var(--transition), color var(--transition), border-color var(--transition);
          overflow-x: hidden;
        }

        /* --- Global Structural Rules --- */
        .container {
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
        }
        .container-narrow {
          max-width: 720px;
          margin: 0 auto;
          width: 100%;
        }

        /* --- Dynamic Custom Icon Animations (Slidesgo-style) --- */
        .animate-bounce-subtle {
          animation: bounceSubtle 3s infinite ease-in-out;
        }
        .animate-pulse-slow {
          animation: pulseSlow 3s infinite ease-in-out;
        }
        .animate-spin-slow {
          animation: spinSlow 8s infinite linear;
        }

        @keyframes bounceSubtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes pulseSlow {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.05); }
        }
        @keyframes spinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* --- Navigation styles --- */
        .navbar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 200;
          background: transparent;
          border-bottom: 1px solid transparent;
          transition: background-color var(--transition), border-color var(--transition);
        }
        .navbar-scrolled {
          background: var(--bg);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-bottom: 1px solid var(--border);
        }
        .navbar-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 24px;
          display: flex;
          align-items: center;
          height: 72px;
          justify-content: space-between;
        }
        .brand-logo {
          font-weight: 800;
          font-size: 18px;
          letter-spacing: -0.02em;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .nav-links {
          display: flex;
          gap: 32px;
        }
        .nav-links a {
          font-size: 13.5px;
          color: var(--text-muted);
          text-decoration: none;
          font-weight: 500;
          transition: color 0.3s;
        }
        .nav-links a:hover {
          color: var(--text);
        }
        .nav-actions {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .theme-toggle {
          background: none;
          border: 1px solid var(--border);
          border-radius: 50%;
          width: 36px;
          height: 36px;
          cursor: pointer;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s;
        }
        .theme-toggle:hover {
          color: var(--text);
          border-color: var(--card-hover-border);
        }
        .cta-button-nav {
          background: var(--text);
          color: var(--bg);
          text-decoration: none;
          padding: 8px 18px;
          border-radius: 20px;
          font-size: 13px;
          font-weight: 600;
          transition: opacity 0.3s;
        }
        .cta-button-nav:hover {
          opacity: 0.9;
        }
        .mobile-toggle {
          display: none;
          background: none;
          border: none;
          color: var(--text);
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }
        .mobile-nav-menu {
          background: var(--bg);
          border-bottom: 1px solid var(--border);
          padding: 16px 24px;
        }
        .mobile-nav-menu a {
          display: block;
          padding: 12px 0;
          color: var(--text-muted);
          text-decoration: none;
          font-size: 15px;
          border-bottom: 1px solid var(--border);
        }

        /* --- Hero styles --- */
        .hero-section {
          min-height: 100vh;
          display: flex;
          align-items: center;
          padding: 120px 24px 60px;
          position: relative;
          overflow: hidden;
        }
        .hero-radial-glow-1 {
          position: absolute;
          top: 15%;
          left: 10%;
          width: 600px;
          height: 600px;
          border-radius: 50%;
          background: var(--primary-glow);
          filter: blur(120px);
          pointer-events: none;
        }
        .hero-radial-glow-2 {
          position: absolute;
          bottom: 10%;
          right: 10%;
          width: 500px;
          height: 500px;
          border-radius: 50%;
          background: rgba(129, 140, 248, 0.05);
          filter: blur(120px);
          pointer-events: none;
        }
        .hero-container {
          max-width: 1200px;
          margin: 0 auto;
          width: 100%;
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 64px;
          align-items: center;
        }
        .badge-promo {
          display: inline-block;
          background: var(--primary-glow);
          border: 1px solid rgba(6, 182, 212, 0.2);
          border-radius: 20px;
          padding: 4px 16px;
          font-size: 12.5px;
          color: var(--primary);
          margin-bottom: 24px;
          font-weight: 500;
        }
        .hero-title {
          font-size: clamp(2.4rem, 5.5vw, 4rem);
          font-weight: 900; /* Solves visual fading weight issues */
          line-height: 1.1;
          letter-spacing: -0.03em;
          margin-bottom: 24px;
          color: var(--text) !important; /* Explicitly forces correct high contrast variable colors */
        }
        .hero-title-accent {
          background: linear-gradient(135deg, var(--primary), var(--secondary), #c084fc);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hero-description {
          font-size: 17px;
          color: var(--text-muted);
          line-height: 1.65;
          margin-bottom: 36px;
          max-width: 480px;
        }
        .hero-cta-group {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          margin-bottom: 40px;
        }
        .hero-cta-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          color: #fff;
          text-decoration: none;
          padding: 14px 28px;
          border-radius: 24px;
          font-size: 14.5px;
          font-weight: 700;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .hero-cta-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 30px var(--primary-hover-glow);
        }
        .hero-cta-secondary {
          display: inline-flex;
          align-items: center;
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text);
          text-decoration: none;
          padding: 14px 28px;
          border-radius: 24px;
          font-size: 14.5px;
          font-weight: 600;
          transition: border-color 0.3s, background-color 0.3s;
        }
        .hero-cta-secondary:hover {
          border-color: var(--card-hover-border);
          background-color: var(--card-bg);
        }
        .hero-trust-badges {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }
        .trust-badge-item {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 6px 14px;
          font-size: 11.5px;
          color: var(--text-muted);
        }
        .trust-badge-icon {
          color: var(--primary);
        }

        /* --- Dashboard Panel styling --- */
        .dashboard-container {
          background: var(--card-bg);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid var(--border);
          border-radius: 24px;
          padding: 24px;
          box-shadow: 0 32px 80px rgba(0, 0, 0, 0.05);
          animation: floatAnimation 6s ease-in-out infinite;
        }
        @keyframes floatAnimation {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .dashboard-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        .dashboard-meta {
          font-size: 10px;
          color: var(--text-ultra-muted);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          font-weight: 600;
        }
        .dashboard-title {
          font-size: 15px;
          font-weight: 700;
          margin-top: 2px;
        }
        .dashboard-live-indicator {
          background: var(--primary-glow);
          border: 1px solid rgba(6, 182, 212, 0.2);
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 10px;
          color: var(--primary);
          font-weight: 600;
        }
        .dashboard-metrics-grid {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
        }
        .metric-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 14px;
          flex: 1;
          transition: transform 0.15s ease;
        }
        .metric-label {
          font-size: 10px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .metric-value {
          font-size: 24px;
          font-weight: 800;
          line-height: 1.1;
          margin: 4px 0;
        }
        .metric-sub {
          font-size: 10px;
          color: var(--text-ultra-muted);
        }
        .chart-meta {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 11px;
          color: var(--text-muted);
        }
        .progress-meta {
          display: flex;
          justify-content: space-between;
          margin-bottom: 5px;
          font-size: 11px;
          color: var(--text-muted);
        }
        .progress-bar-container {
          height: 5px;
          background: var(--border);
          border-radius: 10px;
          overflow: hidden;
        }
        .progress-bar-fill {
          height: 100%;
          border-radius: 10px;
          transition: width 1s ease;
        }

        /* --- Apple Scroll Reveal Section (Fixed scrolling layout style) --- */
        .apple-scroll-container {
          position: relative;
          max-width: 1200px;
          margin: 0 auto;
          padding: 120px 24px;
        }
        .apple-sticky-element {
          position: sticky;
          top: 100px; /* Pin the elements smoothly beneath navbar */
          height: fit-content;
          width: 100%;
          z-index: 10;
        }
        .apple-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 64px;
          align-items: start;
        }
        .apple-visual {
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .visual-outer-shell {
          width: 100%;
          max-width: 380px;
          aspect-ratio: 1;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 36px;
          padding: 24px;
          box-shadow: inset 0 0 40px rgba(255,255,255,0.01), 0 24px 64px rgba(0,0,0,0.02);
        }
        .visual-inner-screen {
          width: 100%;
          height: 100%;
          position: relative;
          overflow: hidden;
          background: var(--card-bg);
          border-radius: 20px;
          border: 1px solid var(--border);
        }
        .morphing-layer {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          transition: opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1), transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          padding: 20px;
        }
        
        /* Interactive Ad Mockup Graphics */
        .mockup-header {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          margin-bottom: 12px;
        }
        .mockup-profile-pic {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
        }
        .mockup-profile-name {
          font-size: 11px;
          font-weight: 700;
        }
        .mockup-profile-meta {
          font-size: 9px;
          color: var(--text-ultra-muted);
        }
        .mockup-ad-copy {
          font-size: 11px;
          color: var(--text-muted);
          line-height: 1.4;
          margin-bottom: 12px;
          width: 100%;
        }
        .mockup-ad-creative {
          width: 100%;
          flex: 1;
          background: var(--border);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--border);
        }
        .creative-chart-mini {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          font-weight: 700;
          color: var(--primary);
        }
        .mockup-ad-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          margin-top: 12px;
        }
        .mockup-cta-btn {
          font-size: 10px;
          font-weight: 700;
          background: var(--text);
          color: var(--bg);
          padding: 6px 12px;
          border-radius: 6px;
        }

        .morph-metric {
          font-size: 64px;
          font-weight: 900;
          color: var(--primary);
          letter-spacing: -0.04em;
          line-height: 1;
        }
        .morph-label {
          font-size: 13px;
          color: var(--text-muted);
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-top: 4px;
        }
        .circular-rings {
          position: relative;
          width: 60px;
          height: 60px;
          margin-top: 24px;
        }
        .ring {
          position: absolute;
          inset: 0;
          border: 2px solid var(--secondary);
          border-radius: 50%;
          opacity: 0.6;
        }
        .ring-1 {
          animation: ringPulse 2s infinite ease-out;
        }
        .ring-2 {
          animation: ringPulse 2s infinite ease-out 1s;
        }
        @keyframes ringPulse {
          0% { transform: scale(0.5); opacity: 1; }
          100% { transform: scale(1.3); opacity: 0; }
        }

        /* SERP Mockup Graphics */
        .serp-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .serp-title {
          font-size: 11px;
          font-weight: 700;
          color: var(--text-ultra-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .serp-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 8px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: rgba(255, 255, 255, 0.01);
        }
        .serp-item.active {
          border-color: var(--primary);
          background: var(--primary-glow);
        }
        .serp-rank {
          font-size: 12px;
          font-weight: 800;
          color: var(--primary);
        }
        .serp-link {
          font-size: 9px;
          color: var(--text-ultra-muted);
        }
        .serp-heading {
          font-size: 11px;
          font-weight: 700;
          margin-top: 2px;
        }

        /* Natural flowing column structure (Eliminated overlapping absolutely positioned wrappers) */
        .apple-text-scroller {
          display: flex;
          flex-direction: column;
          gap: 140px; /* Space paragraphs out cleanly */
          padding: 80px 0;
        }
        .scroll-paragraph {
          transition: opacity 0.4s ease;
          max-width: 480px;
        }
        .step-num {
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0.1em;
          display: block;
          margin-bottom: 8px;
        }
        .scroll-paragraph h3 {
          font-size: 24px;
          font-weight: 800;
          margin-bottom: 12px;
          letter-spacing: -0.02em;
        }
        .scroll-paragraph p {
          font-size: 14.5px;
          color: var(--text-muted);
          line-height: 1.6;
        }

        /* --- Services/Bento Section --- */
        .services-section {
          padding: 120px 24px;
          position: relative;
        }
        .services-radial-glow {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 50% 50%, var(--primary-glow) 0%, transparent 70%);
          pointer-events: none;
        }
        .section-header {
          text-align: center;
          margin-bottom: 64px;
        }
        .section-subtitle {
          font-size: 13px;
          color: var(--primary);
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 12px;
        }
        .section-title {
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          margin-bottom: 16px;
        }
        .section-desc {
          font-size: 16px;
          color: var(--text-muted);
          max-width: 480px;
          margin: 0 auto;
        }
        
        /* Bento Grid */
        .bento-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        .spotlight-card {
          position: relative;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 20px;
          overflow: hidden;
          transition: border-color 0.3s;
        }
        .spotlight-card::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(
            220px circle at var(--mouse-x, 0px) var(--mouse-y, 0px),
            var(--primary-glow),
            transparent 80%
          );
          opacity: 0;
          transition: opacity 0.5s;
          pointer-events: none;
          z-index: 1;
        }
        .spotlight-card:hover::before {
          opacity: 1;
        }
        .spotlight-card:hover {
          border-color: var(--card-hover-border);
        }
        .spotlight-card-content {
          padding: 28px;
          height: 100%;
          position: relative;
          z-index: 2;
        }
        .bento-card-large {
          grid-column: span 2;
        }
        .bento-inner-layout {
          display: flex;
          flex-direction: column;
          height: 100%;
          justify-content: space-between;
        }
        .bento-icon-wrapper {
          border: 1px solid transparent;
          border-radius: 14px;
          padding: 12px;
          width: fit-content;
          display: flex;
          margin-bottom: 24px;
        }
        .bento-card-meta {
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 6px;
        }
        .bento-card-title {
          font-size: 17px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .bento-card-description {
          font-size: 13.5px;
          color: var(--text-muted);
          line-height: 1.6;
        }
        .bento-tags-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 16px;
        }
        .bento-tag {
          background: var(--primary-glow);
          border: 1px solid rgba(6, 182, 212, 0.15);
          color: var(--primary);
          font-size: 11px;
          font-weight: 500;
          padding: 4px 10px;
          border-radius: 20px;
        }

        /* --- Case Studies styling --- */
        .cases-section {
          padding: 120px 24px;
          position: relative;
        }
        .cases-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
          gap: 20px;
          margin-bottom: 48px;
        }
        .case-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 24px;
          padding: 32px;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: transform 0.3s, border-color 0.3s;
        }
        .case-card:hover {
          transform: translateY(-4px);
          border-color: var(--card-hover-border);
        }
        .case-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }
        .case-client-name {
          font-size: 16px;
          font-weight: 700;
        }
        .case-campaign-type {
          font-size: 11px;
          color: var(--text-ultra-muted);
          margin-top: 2px;
        }
        .case-narrative {
          margin-bottom: 16px;
        }
        .case-meta-label {
          font-size: 10px;
          color: var(--text-ultra-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 4px;
          font-weight: 600;
        }
        .case-text {
          font-size: 13px;
          color: var(--text-muted);
          line-height: 1.5;
        }
        .case-outcome-block {
          border: 1px solid transparent;
          border-radius: 16px;
          padding: 16px;
          text-align: center;
          margin-top: 20px;
        }
        .case-metric-big {
          font-size: 28px;
          font-weight: 800;
          letter-spacing: -0.02em;
        }
        .case-outcome-label {
          font-size: 10px;
          color: var(--text-ultra-muted);
          margin-top: 4px;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }

        .quick-metrics-banner {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 24px;
          overflow: hidden;
          margin-top: 64px;
        }
        .quick-metric-column {
          padding: 32px 24px;
          text-align: center;
        }
        .metric-header-value {
          font-size: 32px;
          font-weight: 800;
          letter-spacing: -0.03em;
        }
        .metric-header-label {
          font-size: 12.5px;
          color: var(--text-muted);
          margin-top: 4px;
        }

        /* --- About Section styling --- */
        .about-section {
          padding: 120px 24px;
          position: relative;
        }
        .about-radial-glow {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 50% 50%, rgba(192, 132, 252, 0.03) 0%, transparent 60%);
          pointer-events: none;
        }
        .section-subtitle-center {
          text-align: center;
          font-size: 13px;
          color: #8b5cf6;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 12px;
        }
        .about-headline {
          text-align: center;
          font-size: clamp(1.8rem, 4.5vw, 2.6rem);
          font-weight: 800;
          line-height: 1.25;
          letter-spacing: -0.03em;
          margin-bottom: 24px;
        }
        .gradient-about-text {
          background: linear-gradient(135deg, #8b5cf6, var(--secondary));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        
        /* About Image styling */
        .about-image-wrapper {
          width: 100%;
          max-width: 680px;
          margin: 0 auto 36px;
          border-radius: 24px;
          overflow: hidden;
          border: 1px solid var(--border);
          box-shadow: 0 16px 48px rgba(0,0,0,0.03);
        }
        .about-image {
          width: 100%;
          height: auto;
          display: block;
          transition: transform 0.5s ease;
        }
        .about-image-wrapper:hover .about-image {
          transform: scale(1.03);
        }

        .about-narrative-paragraph {
          text-align: center;
          font-size: 16.5px;
          color: var(--text-muted);
          line-height: 1.7;
          margin-bottom: 24px;
        }
        .about-pillars-grid {
          display: flex;
          gap: 12px;
          justify-content: center;
          flex-wrap: wrap;
          margin-top: 48px;
        }
        .about-pillar-card {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 10px 18px;
          font-size: 13px;
          color: var(--text-muted);
        }
        .pillar-icon {
          color: var(--secondary);
        }

        /* --- Contact Section styling --- */
        .contact-section {
          padding: 120px 24px;
        }
        .submit-success-card {
          text-align: center;
          background: rgba(6, 182, 212, 0.04);
          border: 1px solid rgba(6, 182, 212, 0.15);
          border-radius: 24px;
          padding: 48px;
        }
        .success-headline {
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 8px;
        }
        .success-sub {
          color: var(--text-muted);
          font-size: 14px;
        }
        .form-card {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 24px;
          padding: 40px;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.02);
        }
        .form-layout {
          display: grid;
          gap: 20px;
        }
        .form-group {
          display: flex;
          flex-direction: column;
        }
        .form-label {
          font-size: 11px;
          font-weight: 600;
          color: var(--text-ultra-muted);
          margin-bottom: 8px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .form-input {
          width: 100%;
          padding: 12px 16px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: rgba(255, 255, 255, 0.01);
          color: var(--text);
          font-size: 14px;
          outline: none;
          transition: border-color 0.3s, box-shadow 0.3s;
        }
        .form-input:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 4px var(--primary-glow);
        }
        .form-select {
          width: 100%;
          padding: 12px 16px;
          border-radius: 12px;
          border: 1px solid var(--border);
          background: var(--bg);
          color: var(--text);
          font-size: 14px;
          outline: none;
          cursor: pointer;
          transition: border-color 0.3s;
        }
        .form-select:focus {
          border-color: var(--primary);
        }
        .form-submit-button {
          width: 100%;
          padding: 14px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          color: #fff;
          font-size: 14.5px;
          font-weight: 700;
          cursor: pointer;
          transition: opacity 0.3s, transform 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .form-submit-button:hover {
          opacity: 0.95;
          transform: translateY(-1px);
        }

        /* --- Footer styling --- */
        .footer {
          border-top: 1px solid var(--border);
          padding: 48px 24px;
        }
        .footer-container {
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 24px;
        }
        .footer-brand {
          font-weight: 800;
          font-size: 16px;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .footer-links {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }
        .footer-link {
          font-size: 12px;
          color: var(--text-ultra-muted);
          text-decoration: none;
          transition: color 0.3s;
        }
        .footer-link:hover {
          color: var(--text);
        }
        .footer-contact-info {
          display: flex;
          align-items: center;
          gap: 20px;
        }
        .footer-contact-item {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          color: var(--text-muted);
          text-decoration: none;
          transition: color 0.3s;
        }
        .footer-contact-item:hover {
          color: var(--text);
        }
        .footer-credits {
          font-size: 11px;
          color: var(--text-ultra-muted);
          width: 100%;
          text-align: center;
          padding-top: 24px;
          border-top: 1px solid var(--border);
        }

        /* --- Responsive rules --- */
        @media(max-width: 900px) {
          .hero-container {
            grid-template-columns: 1fr;
            gap: 48px;
          }
          .hero-visual-block {
            max-width: 500px;
            margin: 0 auto;
            width: 100%;
          }
          .bento-grid {
            grid-template-columns: 1fr;
          }
          .bento-card-large {
            grid-column: span 1;
          }
          .apple-scroll-container {
            padding: 60px 24px;
          }
          .apple-sticky-element {
            position: relative;
            top: 0;
            height: fit-content;
          }
          .apple-grid {
            grid-template-columns: 1fr;
            gap: 40px;
          }
          .apple-text-scroller {
            gap: 60px;
            padding: 20px 0;
          }
          .quick-metrics-banner {
            grid-template-columns: 1fr 1fr;
          }
          .quick-metric-column {
            border-right: none !important;
            border-bottom: 1px solid var(--border);
          }
          .nav-links {
            display: none;
          }
          .mobile-toggle {
            display: flex;
          }
        }
        @media(max-width: 600px) {
          .quick-metrics-banner {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}