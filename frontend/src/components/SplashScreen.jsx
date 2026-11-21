import { useEffect, useState } from "react";

export default function SplashScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [statusIdx, setStatusIdx] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const statusMessages = [
    "Initializing secure enterprise handshake...",
    "Connecting to Tier III Core Infrastructure...",
    "Synchronizing customer database nodes...",
    "Access granted — launching portal...",
  ];

  useEffect(() => {
    // Stage 1: Progress from 0 to 45%
    const t1 = setTimeout(() => {
      setProgress(45);
      setStatusIdx(1);
    }, 280);

    // Stage 2: Progress from 45% to 80%
    const t2 = setTimeout(() => {
      setProgress(80);
      setStatusIdx(2);
    }, 650);

    // Stage 3: Progress to 100%
    const t3 = setTimeout(() => {
      setProgress(100);
      setStatusIdx(3);
    }, 1050);

    // Stage 4: Trigger smooth cinematic dissolve
    const t4 = setTimeout(() => {
      setIsFadingOut(true);
    }, 1380);

    // Stage 5: Notify parent to remove from DOM
    const t5 = setTimeout(() => {
      if (onComplete) onComplete();
    }, 1950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, [onComplete]);

  return (
    <div className={`splash-overlay ${isFadingOut ? "fade-out" : ""}`}>
      {/* Dynamic Ambient Background Lights */}
      <div className="splash-ambient-glow blue"></div>
      <div className="splash-ambient-glow green"></div>

      <div className="splash-card">
        {/* Emblem & Rotating Brand Ring */}
        <div className="splash-logo-container">
          <div className="splash-ring-spinner"></div>
          <div className="splash-logo-box">
            <img src="/logo.png" alt="SLTMobitel" className="splash-logo-img" />
          </div>
        </div>

        {/* Brand Titles */}
        <div className="splash-text-group">
          <div className="splash-brand-badge">
            <span className="splash-badge-dot"></span>
            <span>Tier III Certified Facility</span>
          </div>
          <h1 className="splash-title">
            <span className="text-slt">SLT</span>
            <span className="text-mobitel">MOBITEL</span>
          </h1>
          <div className="splash-subtitle">
            Enterprise Customer & Data Center Portal
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div className="splash-progress-wrapper">
          <div className="splash-progress-track">
            <div
              className="splash-progress-bar"
              style={{ width: `${progress}%` }}
            >
              <div className="splash-progress-shimmer"></div>
            </div>
          </div>
          <div className="splash-progress-meta">
            <span className="splash-status-text">
              <span className="status-blinker"></span>
              {statusMessages[statusIdx]}
            </span>
            <span className="splash-percent">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
