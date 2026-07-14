"use client";

import React, { useState, FormEvent } from "react";
import { Mail, Lock, Eye, EyeOff, Sparkles, Loader2, Search, Shield, Send, Check, Radar, Megaphone, Wand2, Workflow } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { AiCommandCenterBackground } from "@/components/shared/AiCommandCenterBackground";

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email || !password) {
      setFormError("Please fill in all fields.");
      return;
    }

    try {
      await login({ email, password });
    } catch (err: any) {
      setFormError(err?.message || "Invalid email or password.");
    }
  };

  const handleQuickFill = () => {
    setEmail("admin@cateringoutreach.com");
    setPassword("adminpassword123");
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col lg:flex-row bg-[#071329] text-white overflow-x-hidden font-sans select-none pb-12 lg:pb-0">
      {/* AI Command Center Background component (AI grid, particles, glows) */}
      <AiCommandCenterBackground />

      {/* ─── Left Panel: Branding & Capabilities (60% Desktop) ────────────── */}
      <div className="w-full lg:w-[60%] order-2 lg:order-1 flex flex-col justify-between p-8 md:p-12 lg:p-20 relative z-10 border-t lg:border-t-0 lg:border-r border-white/5 bg-gradient-to-b lg:bg-gradient-to-br from-[#071329]/50 via-[#0B1739]/20 to-[#071329]/80">
        
        {/* Brand Header */}
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#F97316]/10 border border-[#F97316]/30 text-[#F97316]">
            <Sparkles className="w-4 h-4 text-[#F97316]" />
          </div>
          <span className="text-xs font-black tracking-widest text-white uppercase">
            AI OUTREACH <span className="text-[#F97316]">PLATFORM</span>
          </span>
        </div>

        {/* Hero Operational Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start my-auto py-10 lg:py-0 w-full">
          
          {/* Headline, Subtitle, and Agents status panel */}
          <div className="md:col-span-6 space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
                AI Outreach <br />
                <span className="text-[#F97316]">Command Center</span>
              </h1>
              <p className="text-xs md:text-sm text-slate-400 font-semibold leading-relaxed max-w-sm">
                Manage lead discovery, qualification, campaigns and outreach operations from a unified workspace.
              </p>
            </div>

            {/* Agent Status Panel */}
            <div className="space-y-3 pt-2 max-w-sm">
              {[
                { name: "Lead Discovery Agent", status: "Active", color: "bg-emerald-500", icon: Search },
                { name: "Qualification Agent", status: "Active", color: "bg-emerald-500", icon: Shield },
                { name: "Outreach Agent", status: "Ready", color: "bg-[#F97316]", icon: Send }
              ].map((agent, i) => {
                const AgentIcon = agent.icon;
                return (
                  <div 
                    key={i} 
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.015] border border-white/5 hover:border-white/10 transition-colors backdrop-blur-md"
                  >
                    <div className="flex items-center gap-2.5">
                      <AgentIcon className="w-4 h-4 text-slate-400" />
                      <span className="text-xs font-bold text-white/80">{agent.name}</span>
                    </div>
                    <span className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                      <span className={`h-1.5 w-1.5 rounded-full ${agent.color} animate-pulse`} />
                      {agent.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Capability Cards Showcase */}
          <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            
            {/* Card 1: Lead Discovery */}
            <div className="p-4 rounded-xl bg-[#0B1528]/35 border border-white/5 hover:border-white/15 transition-all duration-300 backdrop-blur-md flex flex-col gap-3">
              <div className="p-2 rounded-lg bg-[#F97316]/10 border border-[#F97316]/20 text-[#F97316] w-fit">
                <Radar className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Lead Discovery</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal font-medium">
                  Automatically discover local catering prospects from multiple data sources.
                </p>
              </div>
            </div>

            {/* Card 2: Lead Qualification */}
            <div className="p-4 rounded-xl bg-[#0B1528]/35 border border-white/5 hover:border-white/15 transition-all duration-300 backdrop-blur-md flex flex-col gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 w-fit">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Lead Qualification</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal font-medium">
                  Score, validate and prioritize high-value opportunities.
                </p>
              </div>
            </div>

            {/* Card 3: Campaign Automation */}
            <div className="p-4 rounded-xl bg-[#0B1528]/35 border border-white/5 hover:border-white/15 transition-all duration-300 backdrop-blur-md flex flex-col gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400 w-fit">
                <Workflow className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Campaign Automation</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal font-medium">
                  Organize leads into targeted outreach campaigns.
                </p>
              </div>
            </div>

            {/* Card 4: AI Outreach */}
            <div className="p-4 rounded-xl bg-[#0B1528]/35 border border-white/5 hover:border-white/15 transition-all duration-300 backdrop-blur-md flex flex-col gap-3">
              <div className="p-2 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-450 w-fit">
                <Wand2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">AI Outreach</h4>
                <p className="text-[10px] text-slate-400 mt-1 leading-normal font-medium">
                  Generate personalized outreach messages for qualified prospects.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Global Branding Copyright Footer */}
        <div className="text-[9px] font-bold tracking-widest text-white/20 uppercase text-left pointer-events-none mt-8 lg:mt-0">
          © 2026 AI Outreach Platform. All rights reserved.
        </div>
      </div>

      {/* ─── Right Panel: Secure Login Form (40% Desktop) ──────────────────── */}
      <div className="w-full lg:w-[40%] order-1 lg:order-2 flex items-center justify-center p-6 md:p-12 lg:p-16 relative z-10 bg-[#071329]/15">
        
        {/* Command Center Login Card */}
        <div 
          style={{
            background: "rgba(11, 23, 57, 0.78)",
            backdropFilter: "blur(24px)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
          }}
          className="w-full max-w-[520px] p-8 md:p-10 rounded-2xl shadow-2xl flex flex-col relative"
        >
          
          {/* Top Sparkling Logo */}
          <div className="flex justify-center mb-6">
            <div className="p-3.5 rounded-2xl bg-[#F97316]/10 border border-[#F97316]/20 text-[#F97316] w-fit shadow-inner">
              <Sparkles className="w-6 h-6 text-[#F97316]" />
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-white text-center tracking-tight">Welcome Back</h2>
          <p className="text-xs text-slate-300 text-center mt-1.5 font-semibold">Sign in to access your command center</p>

          {formError && (
            <div className="mt-6 p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-400 text-xs font-semibold leading-relaxed animate-in fade-in duration-200">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 mt-8">
            
            {/* Email Field */}
            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-10 pr-4 py-3 bg-[#090D16]/50 border border-white/10 rounded-xl outline-none text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:ring-1 focus:ring-[#F97316] transition-all font-medium"
                  disabled={loading}
                  autoFocus
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-2.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-3 bg-[#090D16]/50 border border-white/10 rounded-xl outline-none text-sm text-white placeholder:text-slate-500 focus:border-[#F97316] focus:ring-1 focus:ring-[#F97316] transition-all font-medium"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Action Row */}
            <div className="flex items-center justify-between text-[11px] mt-2">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none font-semibold">
                <input 
                  type="checkbox" 
                  className="accent-[#F97316] rounded border-white/10 bg-[#090D16]/50 focus:ring-0 focus:ring-offset-0 focus:outline-none"
                />
                <span>Remember me</span>
              </label>
              <a href="#" className="text-[#F97316] hover:text-[#F97316]/85 font-bold transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Access Command Center Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#F97316] hover:bg-[#F97316]/90 text-white font-extrabold text-xs tracking-widest uppercase active:scale-[0.98] transition-all duration-200 shadow-lg shadow-[#F97316]/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2 font-bold"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Accessing...
                </>
              ) : (
                "Access Command Center"
              )}
            </button>
          </form>

          {/* System Trust Matrix Section */}
          <div className="mt-8 space-y-4 pt-6 border-t border-white/5">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
              Secure Portal Verification
            </span>
            <div className="grid grid-cols-2 gap-3">
              {[
                "Enterprise-grade Security",
                "JWT Protected Sessions",
                "Role-Based Access Control",
                "Audit Logging"
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-[10px] text-white/70 font-semibold">
                  <div className="p-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Dev Sandbox Tool (Hidden in Production Environment) */}
          {process.env.NODE_ENV !== "production" && (
            <div className="animate-in fade-in duration-300">
              <div className="relative flex items-center justify-center my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/5" />
                </div>
                <span className="relative bg-[#0B1739] px-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  Sandbox Toolbox
                </span>
              </div>

              <button
                type="button"
                onClick={handleQuickFill}
                className="w-full py-2.5 rounded-xl border border-white/10 hover:border-[#F97316]/30 hover:bg-[#F97316]/5 text-slate-400 hover:text-[#F97316] font-semibold text-[10px] tracking-wider uppercase transition-all duration-200 cursor-pointer"
              >
                Quick-Fill Credentials
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
