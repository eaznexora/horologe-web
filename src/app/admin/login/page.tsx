"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed.");
      }

      // Success: redirect to intended admin route
      router.push(redirectPath);
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || "Invalid administrative credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-[#E7DDD2] relative overflow-hidden font-sans">
      {/* Background Editorial Texture */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <Image
          src="/assets/admin-canvas-bg.jpg"
          alt="Warm sand linen background texture"
          fill
          priority
          className="object-cover object-bottom opacity-30"
        />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-[#FFF7EE]/60 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] rounded-full bg-[#D4C6B3]/50 blur-3xl pointer-events-none" />
      </div>

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-[440px] bg-[#EFE8DD] border border-[#5C4529]/25 shadow-2xl rounded-none p-7 sm:p-10 flex flex-col">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative w-44 h-16 flex items-center justify-center mb-3">
            <img
              src="/logo.png"
              alt="Horologe Royale"
              className="w-full h-full object-contain filter drop-shadow-sm"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>

          <h1 className="font-serif text-2xl text-[#2C241E] uppercase tracking-wide mt-1 font-semibold">
            Administrative Access
          </h1>

          <p className="text-xs text-[#7A6C5E] mt-1 font-sans">
            Strictly restricted to authorized Maison personnel &amp; curators.
          </p>
        </div>

        {/* Hairline Divider */}
        <div className="w-full h-[1px] bg-[#5C4529]/20 my-6" />

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-[#FAF6F0] border border-[#5C4529] rounded-none text-xs text-[#2C241E] flex items-start gap-2.5">
            <span className="w-2 h-2 bg-[#5C4529] mt-1 shrink-0" />
            <span className="leading-relaxed font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email Field */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold mb-1.5">
              Executive Email Address
            </label>
            <div className="relative flex items-center">
              <Mail
                size={15}
                className="absolute left-3.5 text-[#5C4529] pointer-events-none"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="horologe.eaz@gmail.com"
                className="w-full pl-10 pr-3.5 py-3 text-xs bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder-[#9E8D7E] rounded-none focus:outline-none focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529]/25 font-sans"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] uppercase tracking-wider text-[#7A6C5E] font-semibold">
                Password
              </label>
              <span className="text-[10px] text-[#7A6C5E] uppercase tracking-widest font-mono">
                No OTP Required
              </span>
            </div>
            <div className="relative flex items-center">
              <Lock
                size={15}
                className="absolute left-3.5 text-[#5C4529] pointer-events-none"
              />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-3 text-xs bg-[#FAF6F0] border border-[#DFCFC0] text-[#2C241E] placeholder-[#9E8D7E] rounded-none focus:outline-none focus:border-[#5C4529] focus:ring-1 focus:ring-[#5C4529]/25 font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 text-[#7A6C5E] hover:text-[#2C241E] p-1 cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-[#FAF6F0] border-t-transparent rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Authenticate &amp; Enter Portal</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#E7DDD2]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}

