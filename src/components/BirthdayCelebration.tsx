"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function BirthdayCelebration({ name, onClose }: { name: string, onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 8000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 999999, pointerEvents: "none", overflow: "hidden" }}>
      {/* Dim overlay */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)", pointerEvents: "auto" }}
        onClick={onClose}
      />

      {/* Confetti Particles */}
      {[...Array(50)].map((_, i) => (
        <motion.div
          key={`confetti-${i}`}
          initial={{ 
            x: Math.random() * window.innerWidth, 
            y: -20, 
            rotate: 0,
            scale: Math.random() * 1 + 0.5
          }}
          animate={{ 
            y: window.innerHeight + 20,
            rotate: 360 * Math.random() * 2,
            x: `calc(${Math.random() * 100}px + ${Math.random() * window.innerWidth}px)`
          }}
          transition={{ 
            duration: Math.random() * 3 + 2,
            repeat: i < 20 ? Infinity : 0,
            ease: "linear"
          }}
          style={{
            position: "absolute",
            width: 8,
            height: 8,
            backgroundColor: ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff"][i % 6],
            borderRadius: i % 2 === 0 ? "50%" : "2px",
            zIndex: 10
          }}
        />
      ))}

      {/* Balloons floating up */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={`balloon-${i}`}
          initial={{ y: window.innerHeight + 100, x: (window.innerWidth / 13) * (i + 1) }}
          animate={{ y: -200 }}
          transition={{ 
            duration: Math.random() * 5 + 5,
            delay: Math.random() * 2,
            ease: "easeOut"
          }}
          style={{
            position: "absolute",
            width: 40,
            height: 50,
            backgroundColor: ["#FF6B6B", "#4ECDC4", "#45B7D1", "#FDCB6E", "#6C5CE7"][i % 5],
            borderRadius: "50% 50% 50% 50% / 40% 40% 60% 60%",
            boxShadow: "inset -5px -5px 10px rgba(0,0,0,0.1)",
            zIndex: 20
          }}
        >
          <div style={{ position: "absolute", bottom: -20, left: 19, width: 2, height: 25, backgroundColor: "rgba(255,255,255,0.5)" }} />
        </motion.div>
      ))}

      {/* Main Message */}
      <div style={{ position: "absolute", top: "40%", left: "50%", transform: "translate(-50%, -50%)", textAlign: "center", zIndex: 100, pointerEvents: "auto" }}>
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", damping: 12 }}
          style={{ 
            background: "white", 
            padding: "40px 60px", 
            borderRadius: 30, 
            boxShadow: "0 30px 60px rgba(0,0,0,0.3)",
            border: "4px solid #FDCB6E"
          }}
        >
          <span style={{ fontSize: 60, display: "block", marginBottom: 10 }}>🎉</span>
          <h2 style={{ fontSize: 32, fontWeight: 900, background: "linear-gradient(45deg, #FF6B6B, #6C5CE7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Happy Birthday, {name}!
          </h2>
          <p style={{ fontSize: 18, color: "#64748b", marginTop: 15, fontWeight: 600 }}>
            Wish you a great year ahead with PROJEX! 🎂
          </p>
          <button 
            onClick={onClose}
            style={{ 
              marginTop: 30, 
              padding: "12px 30px", 
              background: "#1e293b", 
              color: "white", 
              border: "none", 
              borderRadius: 15, 
              fontWeight: 800,
              cursor: "pointer"
            }}
          >
            Thank You!
          </button>
        </motion.div>
      </div>
    </div>
  );
}
