"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Globe,
  Share2,
  Users,
  KeyRound,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  Lock,
  Mail,
  ShieldCheck,
  RefreshCw,
  Phone,
  MessageSquare,
  Clock,
  ExternalLink,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  buildTelUrl,
  sanitizePhoneDigits,
  normalizeInstagramHandle,
} from "@/lib/siteSettingsHelpers";

interface AdminUserItem {
  _id: string;
  name: string;
  email: string;
  role: "super_admin" | "staff_admin";
  permissions: string[];
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
}

const SECTION_OPTIONS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "categories", label: "Categories" },
  { key: "products", label: "Products" },
  { key: "orders", label: "Orders" },
  { key: "cart-activity", label: "Cart Activity" },
  { key: "users", label: "Users" },
  { key: "inquiries", label: "Inquiries" },
  { key: "notifications", label: "Notifications" },
  { key: "insights", label: "Insights" },
  { key: "banners", label: "Banners" },
  { key: "settings", label: "Settings" },
];

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<"seo" | "socials" | "team" | "account">("seo");
  const [currentUser, setCurrentUser] = useState<AdminUserItem | null>(null);

  // Notification Banner
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  // Tab 1: SEO Form State
  const [seoState, setSeoState] = useState({
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    seoUpdatedAt: "",
  });
  const [savingSeo, setSavingSeo] = useState(false);

  // Tab 2: Socials & Footer State
  const [socialsState, setSocialsState] = useState({
    instagramHandle: "",
    instagramUrl: "",
    facebookUrl: "",
    whatsappUrl: "",
    phoneCallUrl: "",
    footerPhone: "",
    footerWhatsapp: "",
    bespokeSourcingWhatsapp: "",
    footerEmail: "",
    boutiqueAddress: "",
    boutiqueLat: "18.9313818",
    boutiqueLng: "72.832082",
    boutiqueMapUrl: "",
    socialsUpdatedAt: "",
    footerUpdatedAt: "",
  });
  const [phoneCallOverridden, setPhoneCallOverridden] = useState(false);
  const [savingSocials, setSavingSocials] = useState(false);

  // Tab 3: Team State
  const [teamList, setTeamList] = useState<AdminUserItem[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({
    name: "",
    email: "",
    password: "",
    permissions: ["dashboard", "orders", "inquiries"],
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUserItem | null>(null);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [editPassword, setEditPassword] = useState("");
  const [savingEditAdmin, setSavingEditAdmin] = useState(false);

  // Tab 4: My Account State
  const [accountForm, setAccountForm] = useState({
    name: "",
  });
  const [savingAccount, setSavingAccount] = useState(false);

  // 1. Fetch Current User Identity
  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setCurrentUser(data.user);
          setAccountForm({
            name: data.user.name || "",
          });
        }
      })
      .catch((err) => console.error("Error fetching current admin:", err));
  }, []);

  // 2. Fetch Settings Data
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.success && data.settings) {
        const s = data.settings;
        setSeoState({
          metaTitle: s.metaTitle || "",
          metaDescription: s.metaDescription || "",
          metaKeywords: s.metaKeywords || "",
          seoUpdatedAt: s.seoUpdatedAt || "",
        });
        const loadedPhone = s.footerPhone || "+91 99675 89330";
        const loadedWhatsapp = s.footerWhatsapp || "+91 99675 89330";
        const autoTel = buildTelUrl(loadedPhone);
        const loadedPhoneUrl = s.phoneCallUrl || autoTel;
        setPhoneCallOverridden(Boolean(s.phoneCallUrl && s.phoneCallUrl.trim() !== autoTel));
        setSocialsState({
          instagramHandle: normalizeInstagramHandle(s.instagramHandle, s.instagramUrl),
          instagramUrl: s.instagramUrl || "https://instagram.com/horologeroyal",
          facebookUrl: s.facebookUrl || "",
          whatsappUrl: buildWhatsAppUrl(loadedWhatsapp, s.whatsappUrl),
          phoneCallUrl: loadedPhoneUrl,
          footerPhone: loadedPhone,
          footerWhatsapp: loadedWhatsapp,
          bespokeSourcingWhatsapp: s.bespokeSourcingWhatsapp || "",
          footerEmail: s.footerEmail || "info@horologe.com",
          boutiqueAddress:
            s.boutiqueAddress ||
            "Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001",
          boutiqueLat: s.boutiqueLat || "18.9313818",
          boutiqueLng: s.boutiqueLng || "72.832082",
          boutiqueMapUrl:
            s.boutiqueMapUrl ||
            "https://www.google.com/maps/search/?api=1&query=Horologe%20Royale%20by%20Watch%20Care%2C%20Shop%20No%207A%2C%20Old%20Oriental%20Building%2C%20Mahatma%20Gandhi%20Road%2C%20Fort%2C%20Mumbai%20400001",
          socialsUpdatedAt: s.socialsUpdatedAt || "",
          footerUpdatedAt: s.footerUpdatedAt || "",
        });
      }
    } catch (err) {
      console.error("Failed to fetch settings:", err);
    }
  }, []);

  // 3. Fetch Team Members
  const fetchTeam = useCallback(async () => {
    setLoadingTeam(true);
    try {
      const res = await fetch("/api/admin/team");
      const data = await res.json();
      if (data.success && Array.isArray(data.team)) {
        setTeamList(data.team);
      }
    } catch (err) {
      console.error("Failed to load team:", err);
    } finally {
      setLoadingTeam(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    if (activeTab === "team" && currentUser?.role === "super_admin") {
      fetchTeam();
    }
  }, [activeTab, currentUser, fetchTeam]);

  // Tab 1 Handler: Save SEO
  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "seo",
          metaTitle: seoState.metaTitle,
          metaDescription: seoState.metaDescription,
          metaKeywords: seoState.metaKeywords,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save SEO metadata.");
      }
      setSeoState((prev) => ({
        ...prev,
        seoUpdatedAt: data.settings?.seoUpdatedAt || new Date().toISOString(),
      }));
      showNotification("success", "Homepage SEO & Meta tags published live.");
    } catch (err: any) {
      showNotification("error", err.message || "Failed to update SEO.");
    } finally {
      setSavingSeo(false);
    }
  };

  // Tab 2 Handler: Save Socials & Footer Info
  const handleSaveSocials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSocials(true);
    try {
      const syncedWhatsappUrl =
        sanitizePhoneDigits(socialsState.footerWhatsapp).length >= 6
          ? buildWhatsAppUrl(socialsState.footerWhatsapp)
          : socialsState.whatsappUrl;

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "socials_footer",
          ...socialsState,
          whatsappUrl: syncedWhatsappUrl,
          phoneCallUrlOverridden: phoneCallOverridden,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save socials & footer contact.");
      }
      setSocialsState((prev) => ({
        ...prev,
        whatsappUrl: data.settings?.whatsappUrl || syncedWhatsappUrl,
        phoneCallUrl: data.settings?.phoneCallUrl || prev.phoneCallUrl,
        instagramHandle: data.settings?.instagramHandle || prev.instagramHandle,
        boutiqueAddress: data.settings?.boutiqueAddress || prev.boutiqueAddress,
        socialsUpdatedAt: data.settings?.socialsUpdatedAt || new Date().toISOString(),
        footerUpdatedAt: data.settings?.footerUpdatedAt || new Date().toISOString(),
      }));
      showNotification("success", "Social channels, footer bar, and Contact page details published live.");
    } catch (err: any) {
      showNotification("error", err.message || "Failed to save settings.");
    } finally {
      setSavingSocials(false);
    }
  };

  // Tab 3 Handler: Create Staff Admin
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAdminForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create administrator.");
      }
      showNotification("success", `Staff Administrator "${newAdminForm.name}" registered.`);
      setNewAdminForm({
        name: "",
        email: "",
        password: "",
        permissions: ["dashboard", "orders", "inquiries"],
      });
      fetchTeam();
    } catch (err: any) {
      showNotification("error", err.message || "Failed to create administrator.");
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Tab 3 Handler: Toggle Active / Suspended
  const handleToggleAdminStatus = async (admin: AdminUserItem) => {
    if (admin.role === "super_admin") return;
    try {
      const res = await fetch(`/api/admin/team/${admin._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !admin.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setTeamList((prev) =>
        prev.map((item) => (item._id === admin._id ? { ...item, isActive: !item.isActive } : item))
      );
      showNotification(
        "success",
        `Administrator "${admin.name}" is now ${!admin.isActive ? "ACTIVE" : "SUSPENDED"}.`
      );
    } catch (err: any) {
      showNotification("error", err.message || "Failed to toggle status.");
    }
  };

  // Tab 3 Handler: Delete Admin
  const handleDeleteAdmin = async (admin: AdminUserItem) => {
    if (admin.role === "super_admin") return;
    if (!confirm(`Permanently remove staff administrator "${admin.name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/team/${admin._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setTeamList((prev) => prev.filter((item) => item._id !== admin._id));
      showNotification("success", `Staff administrator "${admin.name}" removed.`);
    } catch (err: any) {
      showNotification("error", err.message || "Failed to delete administrator.");
    }
  };

  // Tab 3 Handler: Save Edited Permissions / Password
  const handleSaveEditAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingEditAdmin(true);

    try {
      const payload: any = {
        permissions: editPermissions,
      };
      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      const res = await fetch(`/api/admin/team/${editingAdmin._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      showNotification("success", `Updated access permissions for "${editingAdmin.name}".`);
      setEditingAdmin(null);
      setEditPassword("");
      fetchTeam();
    } catch (err: any) {
      showNotification("error", err.message || "Failed to update permissions.");
    } finally {
      setSavingEditAdmin(false);
    }
  };

  // Tab 4 Handler: Save Display Name
  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.name.trim()) {
      showNotification("error", "Display name cannot be empty.");
      return;
    }

    setSavingAccount(true);
    try {
      const res = await fetch("/api/admin/auth/update-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: accountForm.name.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update display name.");
      }

      showNotification("success", "Display name successfully updated.");
      if (data.user) {
        setCurrentUser((prev) => (prev ? { ...prev, name: data.user.name } : data.user));
      }
    } catch (err: any) {
      showNotification("error", err.message || "Failed to update display name.");
    } finally {
      setSavingAccount(false);
    }
  };

  const formatDateStamp = (isoString?: string) => {
    if (!isoString) return "Never";
    try {
      return new Date(isoString).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 font-sans">
      {/* ===================================================================== */}
      {/* HEADER STRIP                                                          */}
      {/* ===================================================================== */}
      <div className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#5C4529] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Maison Settings &amp; Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#2C241E] font-semibold mt-1 tracking-tight uppercase">
            Executive Settings Desk
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6C5E] mt-1.5 max-w-2xl leading-relaxed">
            Manage global SEO metadata, storefront social channels &amp; footer contact strip, role-based staff access permissions, and your personal administrative credentials.
          </p>
        </div>

        {currentUser && (
          <div className="border border-[#DFCFC0] bg-[#EFE8DD] p-3 rounded-none text-left shrink-0">
            <span className="text-[10px] uppercase tracking-wider text-[#7A6C5E] font-mono block">
              Logged in as:
            </span>
            <span className="text-xs font-semibold text-[#2C241E] block">
              {currentUser.name} ({currentUser.email})
            </span>
            <span className="text-[10px] uppercase tracking-widest font-bold text-[#5C4529] mt-0.5 inline-block">
              {currentUser.role === "super_admin" ? "SUPER ADMINISTRATOR" : "STAFF ADMINISTRATOR"}
            </span>
          </div>
        )}
      </div>

      {/* Global Notification Banner */}
      {notification && (
        <div
          className={`p-4 rounded-none border text-xs flex items-center justify-between gap-3 ${
            notification.type === "success"
              ? "bg-[#EFE8DD] border-[#5C4529] text-[#2C241E]"
              : "bg-[#2C241E] border-[#2C241E] text-[#FAF6F0]"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 size={16} className="text-[#5C4529] shrink-0" />
            ) : (
              <AlertCircle size={16} className="text-[#EFE8DD] shrink-0" />
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-[11px] uppercase tracking-wider underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4 HORIZONTAL TABS STRIP                                               */}
      {/* ===================================================================== */}
      <div className="border border-[#DFCFC0] bg-[#EFE8DD] rounded-none p-1.5 flex flex-wrap gap-1 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab("seo")}
          className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-all rounded-none cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === "seo"
              ? "bg-[#FAF6F0] text-[#2C241E] border border-[#DFCFC0] shadow-xs"
              : "text-[#7A6C5E] hover:text-[#2C241E]"
          }`}
        >
          <Globe size={14} className={activeTab === "seo" ? "text-[#5C4529]" : ""} />
          <span>SEO &amp; Metadata</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("socials")}
          className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-all rounded-none cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === "socials"
              ? "bg-[#FAF6F0] text-[#2C241E] border border-[#DFCFC0] shadow-xs"
              : "text-[#7A6C5E] hover:text-[#2C241E]"
          }`}
        >
          <Share2 size={14} className={activeTab === "socials" ? "text-[#5C4529]" : ""} />
          <span>Socials &amp; Footer Info</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("team")}
          className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-all rounded-none cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === "team"
              ? "bg-[#FAF6F0] text-[#2C241E] border border-[#DFCFC0] shadow-xs"
              : "text-[#7A6C5E] hover:text-[#2C241E]"
          }`}
        >
          <Users size={14} className={activeTab === "team" ? "text-[#5C4529]" : ""} />
          <span>Team &amp; Access Control</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("account")}
          className={`flex-1 min-w-[140px] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] transition-all rounded-none cursor-pointer flex items-center justify-center gap-2 ${
            activeTab === "account"
              ? "bg-[#FAF6F0] text-[#2C241E] border border-[#DFCFC0] shadow-xs"
              : "text-[#7A6C5E] hover:text-[#2C241E]"
          }`}
        >
          <KeyRound size={14} className={activeTab === "account" ? "text-[#5C4529]" : ""} />
          <span>My Account &amp; Credentials</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: SEO & METADATA                                                 */}
      {/* ===================================================================== */}
      {activeTab === "seo" && (
        <form onSubmit={handleSaveSeo} className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DFCFC0] pb-4">
            <div>
              <h2 className="text-base font-serif font-semibold text-[#2C241E] uppercase tracking-wide">
                Homepage Search Engine Optimization
              </h2>
              <p className="text-xs text-[#7A6C5E] mt-0.5">
                Controls the browser document title, meta descriptions, and Google snippet indexation.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#7A6C5E] font-medium shrink-0">
              <Clock size={13} className="text-[#5C4529]" />
              <span>Last Published: </span>
              <span className="font-times text-xs font-semibold text-[#2C241E]">
                {formatDateStamp(seoState.seoUpdatedAt)}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1.5">
                Homepage Meta Title
              </label>
              <input
                type="text"
                required
                value={seoState.metaTitle}
                onChange={(e) => setSeoState({ ...seoState, metaTitle: e.target.value })}
                placeholder="HOROLOGE ROYALE | Haute Horlogerie & Pre-Owned Luxury Timepieces"
                className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] rounded-none font-sans"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1.5">
                Homepage Meta Description
              </label>
              <textarea
                rows={3}
                required
                value={seoState.metaDescription}
                onChange={(e) => setSeoState({ ...seoState, metaDescription: e.target.value })}
                placeholder="Curators of fine mechanical horology. Sourcing, authenticating, and preserving the world's most storied luxury timepieces."
                className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] rounded-none font-sans"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1.5">
                Meta Keywords (Comma Separated)
              </label>
              <input
                type="text"
                value={seoState.metaKeywords}
                onChange={(e) => setSeoState({ ...seoState, metaKeywords: e.target.value })}
                placeholder="luxury watches, haute horlogerie, swiss watches, rolex, patek philippe, mumbai luxury"
                className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] rounded-none font-sans"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingSeo}
              className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save size={14} />
              <span>{savingSeo ? "Publishing..." : "Save SEO Metadata"}</span>
            </button>
          </div>
        </form>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: SOCIALS & FOOTER INFO                                          */}
      {/* ===================================================================== */}
      {activeTab === "socials" && (
        <form onSubmit={handleSaveSocials} className="space-y-6">
          {/* Social Channels Card */}
          <div className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DFCFC0] pb-4">
              <div>
                <h2 className="text-base font-serif font-semibold text-[#2C241E] uppercase tracking-wide">
                  Maison Social Channels
                </h2>
                <p className="text-xs text-[#7A6C5E] mt-0.5">
                  Wired directly to the storefront footer social media icons and concierge contact triggers.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#7A6C5E] font-medium shrink-0">
                <Clock size={13} className="text-[#5C4529]" />
                <span>Last Updated: </span>
                <span className="font-times text-xs font-semibold text-[#2C241E]">
                  {formatDateStamp(socialsState.socialsUpdatedAt)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Instagram Handle
                </label>
                <input
                  type="text"
                  value={socialsState.instagramHandle}
                  onChange={(e) => setSocialsState({ ...socialsState, instagramHandle: e.target.value })}
                  placeholder="@horologeroyal"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Instagram Profile URL
                </label>
                <input
                  type="text"
                  value={socialsState.instagramUrl}
                  onChange={(e) => setSocialsState({ ...socialsState, instagramUrl: e.target.value })}
                  placeholder="https://instagram.com/horologeroyal"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Facebook Page URL
                </label>
                <input
                  type="text"
                  value={socialsState.facebookUrl}
                  onChange={(e) => setSocialsState({ ...socialsState, facebookUrl: e.target.value })}
                  placeholder="https://facebook.com/horologeroyale"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  WhatsApp Direct URL (Auto-Synced from WhatsApp Number)
                </label>
                <input
                  type="text"
                  value={socialsState.whatsappUrl}
                  readOnly
                  placeholder="https://wa.me/971506199218"
                  className="w-full px-3 py-2 text-xs bg-[#E7DDD2]/70 border border-[#DFCFC0] text-[#5A4D41] font-mono rounded-none focus:outline-none cursor-not-allowed"
                />
                <span className="text-[10px] text-[#7A6C5E] mt-1 block">
                  Automatically generated from the WhatsApp number below (`https://wa.me/&lt;digits&gt;`).
                </span>
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold">
                    Direct Phone Call Link (`tel:`)
                  </label>
                  {phoneCallOverridden && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneCallOverridden(false);
                        setSocialsState((prev) => ({
                          ...prev,
                          phoneCallUrl: buildTelUrl(prev.footerPhone),
                        }));
                      }}
                      className="text-[10px] uppercase tracking-wider text-[#5C4529] font-semibold hover:underline cursor-pointer"
                    >
                      Auto-Sync from Phone Number
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={socialsState.phoneCallUrl}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setPhoneCallOverridden(nextVal.trim() !== buildTelUrl(socialsState.footerPhone));
                    setSocialsState({ ...socialsState, phoneCallUrl: nextVal });
                  }}
                  placeholder="tel:+919967589330"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] font-mono rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>
            </div>
          </div>

          {/* Footer Contact Strip & /contact Page Directory Card */}
          <div className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DFCFC0] pb-4">
              <div>
                <h2 className="text-base font-serif font-semibold text-[#2C241E] uppercase tracking-wide">
                  Contact Directory, Footer Strip &amp; Boutique Address
                </h2>
                <p className="text-xs text-[#7A6C5E] mt-0.5">
                  Controls the live phone, WhatsApp number, email, and Visit Us boutique address across the Footer and /contact page.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#7A6C5E] font-medium shrink-0">
                <Clock size={13} className="text-[#5C4529]" />
                <span>Last Updated: </span>
                <span className="font-times text-xs font-semibold text-[#2C241E]">
                  {formatDateStamp(socialsState.footerUpdatedAt)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={socialsState.footerPhone}
                  onChange={(e) => {
                    const nextPhone = e.target.value;
                    setSocialsState((prev) => ({
                      ...prev,
                      footerPhone: nextPhone,
                      phoneCallUrl: phoneCallOverridden
                        ? prev.phoneCallUrl
                        : buildTelUrl(nextPhone, prev.phoneCallUrl),
                    }));
                  }}
                  placeholder="+971 50 619 9218"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={socialsState.footerWhatsapp}
                  onChange={(e) => {
                    const nextWa = e.target.value;
                    setSocialsState((prev) => ({
                      ...prev,
                      footerWhatsapp: nextWa,
                      whatsappUrl:
                        sanitizePhoneDigits(nextWa).length >= 6
                          ? buildWhatsAppUrl(nextWa)
                          : prev.whatsappUrl,
                    }));
                  }}
                  placeholder="+971 506199218"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
                {sanitizePhoneDigits(socialsState.footerWhatsapp).length >= 6 && (
                  <span className="text-[10px] text-[#5C4529] font-mono mt-1 block">
                    Link: https://wa.me/{sanitizePhoneDigits(socialsState.footerWhatsapp)}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  value={socialsState.footerEmail}
                  onChange={(e) => setSocialsState({ ...socialsState, footerEmail: e.target.value })}
                  placeholder="info@horologe.com"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Bespoke Sourcing WhatsApp Number
                </label>
                <input
                  type="text"
                  value={socialsState.bespokeSourcingWhatsapp}
                  onChange={(e) =>
                    setSocialsState((prev) => ({
                      ...prev,
                      bespokeSourcingWhatsapp: e.target.value,
                    }))
                  }
                  placeholder="+971 506199218 (Optional)"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                />
                <p className="text-[11px] text-[#7A6C5E] mt-1">
                  Dedicated WhatsApp number for private watch sourcing dossiers. Falls back to the primary WhatsApp number if left blank.
                </p>
                {sanitizePhoneDigits(socialsState.bespokeSourcingWhatsapp).length >= 6 && (
                  <span className="text-[10px] text-[#5C4529] font-mono mt-1 block">
                    Link: https://wa.me/{sanitizePhoneDigits(socialsState.bespokeSourcingWhatsapp)}
                  </span>
                )}
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Boutique / Visit Us Address (/contact &amp; /concierge)
                </label>
                <textarea
                  rows={3}
                  value={socialsState.boutiqueAddress}
                  onChange={(e) => setSocialsState({ ...socialsState, boutiqueAddress: e.target.value })}
                  placeholder="Shop No 7A, Oriental Building, Old, Mahatma Gandhi Road, opposite HSBC Bank, Kala Ghoda, Fort, Mumbai, Maharashtra 400001"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529] leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Map Pin Latitude
                </label>
                <input
                  type="text"
                  value={socialsState.boutiqueLat}
                  onChange={(e) => setSocialsState({ ...socialsState, boutiqueLat: e.target.value })}
                  placeholder="18.9313818"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] font-mono rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Map Pin Longitude
                </label>
                <input
                  type="text"
                  value={socialsState.boutiqueLng}
                  onChange={(e) => setSocialsState({ ...socialsState, boutiqueLng: e.target.value })}
                  placeholder="72.832082"
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] font-mono rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                  Google Maps Direct URL
                </label>
                <input
                  type="text"
                  value={socialsState.boutiqueMapUrl}
                  onChange={(e) => setSocialsState({ ...socialsState, boutiqueMapUrl: e.target.value })}
                  placeholder="https://www.google.com/maps/search/?api=1&query=Horologe%20Royale%20by%20Watch%20Care..."
                  className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] font-mono rounded-none focus:outline-none focus:border-[#5C4529]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingSocials}
                className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <Save size={14} />
                <span>{savingSocials ? "Publishing..." : "Save Channels & Footer"}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: TEAM & ACCESS CONTROL                                          */}
      {/* ===================================================================== */}
      {activeTab === "team" && (
        <div className="space-y-6">
          {currentUser?.role !== "super_admin" ? (
            <div className="p-8 border border-[#DFCFC0] bg-[#FAF6F0] text-center text-[#7A6C5E]">
              <Lock className="w-8 h-8 text-[#5C4529] mx-auto mb-2 opacity-80" />
              <h3 className="font-serif text-[#2C241E] text-base uppercase tracking-wide">
                Super Administrator Clearance Required
              </h3>
              <p className="text-xs text-[#7A6C5E] mt-1 max-w-md mx-auto">
                Only the Primary Super Administrator ({currentUser?.email}) holds clearance to provision staff accounts and configure section permission matrices.
              </p>
            </div>
          ) : (
            <>
              {/* Add New Staff Admin Compact Form */}
              <form
                onSubmit={handleCreateAdmin}
                className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-7 rounded-none shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-3">
                  <div className="flex items-center gap-2">
                    <Plus size={16} className="text-[#5C4529]" />
                    <h3 className="text-sm font-serif font-semibold text-[#2C241E] uppercase tracking-wide">
                      Provision New Staff Administrator
                    </h3>
                  </div>
                  <span className="text-[10px] text-[#7A6C5E] font-mono">
                    Role-Based Granular Clearance
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newAdminForm.name}
                      onChange={(e) => setNewAdminForm({ ...newAdminForm, name: e.target.value })}
                      placeholder="e.g. Tariq Merchant"
                      className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={newAdminForm.email}
                      onChange={(e) => setNewAdminForm({ ...newAdminForm, email: e.target.value })}
                      placeholder="tariq@horologe.com"
                      className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                      Password (Min 6 Chars)
                    </label>
                    <input
                      type="password"
                      required
                      value={newAdminForm.password}
                      onChange={(e) => setNewAdminForm({ ...newAdminForm, password: e.target.value })}
                      placeholder="••••••••••••"
                      className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                    />
                  </div>
                </div>

                {/* Section Access Checkbox Grid */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold">
                      Permitted Section Clearance ({newAdminForm.permissions.length}/{SECTION_OPTIONS.length}):
                    </span>
                    <div className="flex items-center gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() =>
                          setNewAdminForm({
                            ...newAdminForm,
                            permissions: SECTION_OPTIONS.map((s) => s.key),
                          })
                        }
                        className="text-[#5C4529] hover:underline font-semibold"
                      >
                        Select All
                      </button>
                      <span className="text-[#DFCFC0]">|</span>
                      <button
                        type="button"
                        onClick={() => setNewAdminForm({ ...newAdminForm, permissions: ["dashboard"] })}
                        className="text-[#7A6C5E] hover:underline"
                      >
                        Clear (Dashboard Only)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 bg-[#EFE8DD] p-3 border border-[#DFCFC0]">
                    {SECTION_OPTIONS.map((sec) => {
                      const checked = newAdminForm.permissions.includes(sec.key);
                      return (
                        <label
                          key={sec.key}
                          className="flex items-center gap-2 text-xs text-[#2C241E] cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setNewAdminForm({
                                  ...newAdminForm,
                                  permissions: [...newAdminForm.permissions, sec.key],
                                });
                              } else {
                                setNewAdminForm({
                                  ...newAdminForm,
                                  permissions: newAdminForm.permissions.filter((p) => p !== sec.key),
                                });
                              }
                            }}
                            className="rounded-none text-[#5C4529] focus:ring-0"
                          />
                          <span className={checked ? "font-semibold text-[#5C4529]" : "text-[#5A4D41]"}>
                            {sec.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={creatingAdmin}
                    className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-50"
                  >
                    <Plus size={13} />
                    <span>{creatingAdmin ? "Provisioning..." : "Provision Staff Account"}</span>
                  </button>
                </div>
              </form>

              {/* Active Admins Roster Table */}
              <div className="border border-[#DFCFC0] bg-[#FAF6F0] rounded-none shadow-xs overflow-hidden">
                <div className="bg-[#EFE8DD] px-6 py-3.5 border-b border-[#DFCFC0] flex items-center justify-between">
                  <span className="text-xs font-serif uppercase tracking-wider font-semibold text-[#2C241E]">
                    Administrative Personnel Roster ({teamList.length})
                  </span>
                  <button
                    type="button"
                    onClick={fetchTeam}
                    disabled={loadingTeam}
                    className="text-xs text-[#5C4529] hover:text-[#2C241E] flex items-center gap-1 font-medium"
                  >
                    <RefreshCw size={12} className={loadingTeam ? "animate-spin" : ""} />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#DFCFC0] bg-[#FAF6F0] text-[10px] uppercase tracking-wider text-[#7A6C5E]">
                        <th className="px-5 py-3">Administrator</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Permitted Sections</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Last Active</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFCFC0]">
                      {teamList.map((admin) => (
                        <tr key={admin._id} className="hover:bg-[#EFE8DD]/50 transition-colors">
                          <td className="px-5 py-3.5">
                            <span className="font-semibold text-[#2C241E] block">{admin.name}</span>
                            <span className="text-[11px] text-[#7A6C5E] font-mono">{admin.email}</span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-none border ${
                                admin.role === "super_admin"
                                  ? "bg-[#5C4529] text-[#FAF6F0] border-[#5C4529]"
                                  : "bg-[#EFE8DD] text-[#5C4529] border-[#DFCFC0]"
                              }`}
                            >
                              {admin.role === "super_admin" ? "SUPER ADMIN" : "STAFF ADMIN"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            {admin.role === "super_admin" ? (
                              <span className="text-[11px] text-[#5C4529] font-medium font-mono">
                                Full Clearance (All 11 Sections)
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1 max-w-sm">
                                {admin.permissions?.map((p) => {
                                  const label = SECTION_OPTIONS.find((s) => s.key === p)?.label || p;
                                  return (
                                    <span
                                      key={p}
                                      className="text-[9.5px] uppercase font-sans font-medium px-1.5 py-0.5 bg-[#EFE8DD] text-[#5A4D41] border border-[#DFCFC0]"
                                    >
                                      {label}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              disabled={admin.role === "super_admin"}
                              onClick={() => handleToggleAdminStatus(admin)}
                              className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-none border transition-colors ${
                                admin.isActive
                                  ? "bg-[#FAF6F0] text-[#5C4529] border-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0]"
                                  : "bg-[#2C241E] text-[#FAF6F0] border-[#2C241E] hover:opacity-80"
                              } ${admin.role === "super_admin" ? "cursor-default" : "cursor-pointer"}`}
                            >
                              {admin.isActive ? "Active" : "Suspended"}
                            </button>
                          </td>
                          <td className="px-5 py-3.5 font-times text-xs text-[#7A6C5E]">
                            {formatDateStamp(admin.lastLoginAt)}
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-2">
                            {admin.role !== "super_admin" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAdmin(admin);
                                    setEditPermissions(admin.permissions || []);
                                    setEditPassword("");
                                  }}
                                  className="text-xs text-[#5C4529] hover:underline font-semibold"
                                >
                                  Edit Access
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAdmin(admin)}
                                  className="text-xs text-[#7A6C5E] hover:text-[#2C241E] font-medium"
                                  title="Permanently remove account"
                                >
                                  <Trash2 size={13} className="inline" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Edit Admin Modal / Drawer */}
              {editingAdmin && (
                <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
                  <form
                    onSubmit={handleSaveEditAdmin}
                    className="w-full max-w-lg bg-[#FAF6F0] border border-[#5C4529] p-6 sm:p-7 rounded-none shadow-2xl space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-[#DFCFC0] pb-3">
                      <div>
                        <h3 className="font-serif text-base text-[#2C241E] uppercase font-semibold">
                          Edit Clearance: {editingAdmin.name}
                        </h3>
                        <span className="text-xs text-[#7A6C5E] font-mono">{editingAdmin.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingAdmin(null)}
                        className="text-xs text-[#7A6C5E] hover:text-[#2C241E]"
                      >
                        ✕ Close
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                        Reset Password (Optional — leave empty to keep unchanged)
                      </label>
                      <input
                        type="password"
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="New password (min 6 characters)"
                        className="w-full px-3 py-2 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
                      />
                    </div>

                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-[#2C241E] font-semibold mb-2">
                        Granted Sections:
                      </span>
                      <div className="grid grid-cols-2 gap-2 bg-[#EFE8DD] p-3 border border-[#DFCFC0]">
                        {SECTION_OPTIONS.map((sec) => {
                          const checked = editPermissions.includes(sec.key);
                          return (
                            <label
                              key={sec.key}
                              className="flex items-center gap-2 text-xs text-[#2C241E] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditPermissions([...editPermissions, sec.key]);
                                  } else {
                                    setEditPermissions(editPermissions.filter((p) => p !== sec.key));
                                  }
                                }}
                                className="rounded-none text-[#5C4529] focus:ring-0"
                              />
                              <span className={checked ? "font-semibold text-[#5C4529]" : "text-[#5A4D41]"}>
                                {sec.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingAdmin(null)}
                        className="px-4 py-2 text-xs uppercase tracking-wider font-semibold border border-[#DFCFC0] bg-[#EFE8DD] text-[#7A6C5E] rounded-none"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEditAdmin}
                        className="px-6 py-2 text-xs uppercase tracking-wider font-semibold bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] rounded-none disabled:opacity-50"
                      >
                        {savingEditAdmin ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MY ACCOUNT & CREDENTIALS                                       */}
      {/* ===================================================================== */}
      {activeTab === "account" && (
        <form
          onSubmit={handleUpdateAccount}
          className="border border-[#DFCFC0] bg-[#FAF6F0] p-6 sm:p-8 rounded-none shadow-xs space-y-6 max-w-2xl"
        >
          <div className="border-b border-[#DFCFC0] pb-4">
            <h2 className="text-base font-serif font-semibold text-[#2C241E] uppercase tracking-wide">
              Administrator Profile &amp; Display Name
            </h2>
            <p className="text-xs text-[#7A6C5E] mt-0.5">
              Update your administrative display name across the portal and session header.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#2C241E] font-semibold mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                value={accountForm.name}
                onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                placeholder="e.g. Nafis Ansari"
                className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD] border border-[#DFCFC0] text-[#2C241E] rounded-none focus:outline-none focus:border-[#5C4529]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#7A6C5E] font-semibold mb-1">
                  Email Address (Read-only)
                </label>
                <div className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD]/50 border border-[#DFCFC0] text-[#7A6C5E] rounded-none select-none font-mono">
                  {currentUser?.email || "—"}
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#7A6C5E] font-semibold mb-1">
                  Clearance Role (Read-only)
                </label>
                <div className="w-full px-3.5 py-2.5 text-xs bg-[#EFE8DD]/50 border border-[#DFCFC0] text-[#7A6C5E] rounded-none select-none font-sans font-semibold uppercase tracking-wider">
                  {currentUser?.role === "super_admin" ? "SUPER ADMINISTRATOR" : "STAFF ADMINISTRATOR"}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingAccount}
              className="inline-flex items-center gap-2 bg-[#5C4529] hover:bg-[#47341D] text-[#FAF6F0] px-7 py-3 text-xs font-semibold uppercase tracking-[0.2em] transition-colors rounded-none cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Save size={14} />
              <span>{savingAccount ? "SAVING..." : "SAVE NAME"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

