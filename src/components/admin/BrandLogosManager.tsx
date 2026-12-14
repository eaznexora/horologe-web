"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  AlertCircle,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import type { BrandLogoItem } from "@/lib/brandLogos";

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: "#FAF6F0",
  backgroundImage:
    "linear-gradient(45deg, #EFE8DD 25%, transparent 25%), linear-gradient(-45deg, #EFE8DD 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #EFE8DD 75%), linear-gradient(-45deg, transparent 75%, #EFE8DD 75%)",
  backgroundSize: "14px 14px",
  backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0",
};

function deriveBrandNameFromFilename(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, "");
  return base
    .replace(/\b(slider|logo|wordmark|horologe)\b/gi, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function BrandLogosManager() {
  const [logos, setLogos] = useState<BrandLogoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingNew, setUploadingNew] = useState(false);
  const [savingNew, setSavingNew] = useState(false);
  const [dirtyNames, setDirtyNames] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const newFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const flashStatus = (type: "success" | "error", message: string) => {
    setStatusMsg({ type, message });
    setTimeout(() => {
      setStatusMsg((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  const loadLogos = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/brand-logos?t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load brand logos.");
      }
      setLogos(Array.isArray(data.brandLogos) ? data.brandLogos : []);
    } catch (err: any) {
      console.error("Failed to fetch brand logos:", err);
      flashStatus("error", err.message || "Could not load brand logos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogos();
  }, []);

  const uploadTransparentLogo = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "banners");
    formData.append("preserveTransparency", "true");

    const res = await fetch("/api/admin/upload-media", {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.url) {
      throw new Error(data.error || "Logo upload failed.");
    }
    return data.url;
  };

  const handleNewFileSelected = async (file: File) => {
    setUploadingNew(true);
    try {
      const uploadedUrl = await uploadTransparentLogo(file);
      setNewImageUrl(uploadedUrl);
      if (!newName.trim()) {
        const guessed = deriveBrandNameFromFilename(file.name);
        if (guessed) setNewName(guessed);
      }
      flashStatus("success", `Uploaded transparent logo asset: ${file.name}`);
    } catch (err: any) {
      flashStatus("error", err.message || "Failed to upload brand logo.");
    } finally {
      setUploadingNew(false);
      if (newFileInputRef.current) newFileInputRef.current.value = "";
    }
  };

  const handleAddLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newImageUrl.trim()) {
      flashStatus("error", "Please enter a brand name and upload a PNG/WebP logo.");
      return;
    }

    setSavingNew(true);
    try {
      const res = await fetch("/api/admin/brand-logos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          imageUrl: newImageUrl.trim(),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to add brand logo.");
      }
      setLogos(data.brandLogos || []);
      setNewName("");
      setNewImageUrl("");
      setShowAddForm(false);
      flashStatus("success", data.message || "Brand logo added to marquee.");
    } catch (err: any) {
      flashStatus("error", err.message || "Could not add brand logo.");
    } finally {
      setSavingNew(false);
    }
  };

  const handleToggleActive = async (logo: BrandLogoItem) => {
    if (!logo._id) return;
    setBusyId(logo._id);
    try {
      const res = await fetch("/api/admin/brand-logos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: logo._id,
          isActive: !logo.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update visibility.");
      }
      setLogos(data.brandLogos || []);
      flashStatus(
        "success",
        `"${logo.name}" is now ${!logo.isActive ? "VISIBLE" : "HIDDEN"} in the marquee.`
      );
    } catch (err: any) {
      flashStatus("error", err.message || "Failed to update visibility.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveName = async (logo: BrandLogoItem) => {
    if (!logo._id) return;
    const editedName = (dirtyNames[logo._id] ?? logo.name).trim();
    if (!editedName || editedName === logo.name) {
      setDirtyNames((prev) => {
        const next = { ...prev };
        delete next[logo._id!];
        return next;
      });
      return;
    }

    setBusyId(logo._id);
    try {
      const res = await fetch("/api/admin/brand-logos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: logo._id,
          name: editedName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to rename brand.");
      }
      setLogos(data.brandLogos || []);
      setDirtyNames((prev) => {
        const next = { ...prev };
        delete next[logo._id!];
        return next;
      });
      flashStatus("success", `Updated brand name to "${editedName}".`);
    } catch (err: any) {
      flashStatus("error", err.message || "Could not update brand name.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReplaceLogoImage = async (logo: BrandLogoItem, file: File) => {
    if (!logo._id) return;
    setBusyId(logo._id);
    try {
      const uploadedUrl = await uploadTransparentLogo(file);
      const res = await fetch("/api/admin/brand-logos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: logo._id,
          imageUrl: uploadedUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to replace brand image.");
      }
      setLogos(data.brandLogos || []);
      flashStatus("success", `Replaced logo artwork for "${logo.name}".`);
    } catch (err: any) {
      flashStatus("error", err.message || "Failed to replace logo artwork.");
    } finally {
      setBusyId(null);
      if (replaceFileInputs.current[logo._id]) {
        replaceFileInputs.current[logo._id]!.value = "";
      }
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= logos.length) return;

    const reordered = [...logos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const normalized = reordered.map((item, idx) => ({ ...item, order: idx }));

    setLogos(normalized);
    setBusyId(moved._id || "reorder");

    try {
      const res = await fetch("/api/admin/brand-logos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandLogos: normalized }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save logo order.");
      }
      setLogos(data.brandLogos || normalized);
      flashStatus("success", `Moved "${moved.name}" to position #${targetIndex + 1}.`);
    } catch (err: any) {
      flashStatus("error", err.message || "Failed to save new order.");
      loadLogos();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (logo: BrandLogoItem) => {
    if (!logo._id) return;
    if (!confirm(`Remove "${logo.name}" from the Homepage Brand Marquee?`)) return;

    setBusyId(logo._id);
    try {
      const res = await fetch(
        `/api/admin/brand-logos?id=${encodeURIComponent(logo._id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to remove brand logo.");
      }
      setLogos(data.brandLogos || []);
      flashStatus("success", `Removed "${logo.name}" from marquee.`);
    } catch (err: any) {
      flashStatus("error", err.message || "Failed to delete brand logo.");
    } finally {
      setBusyId(null);
    }
  };

  const handleResetDefaults = async () => {
    if (
      !confirm(
        "Restore the 5 default Maison brand logos (Rolex, Hublot, Omega, Patek Philippe, Audemars Piguet)?"
      )
    ) {
      return;
    }

    setBusyId("reset");
    try {
      const res = await fetch("/api/admin/brand-logos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to reset brand logos.");
      }
      setLogos(data.brandLogos || []);
      flashStatus("success", "Restored the 5 default Maison brand logos.");
    } catch (err: any) {
      flashStatus("error", err.message || "Could not reset default logos.");
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = logos.filter((l) => l.isActive).length;

  return (
    <div className="border border-[#DFCFC0] bg-[#FAF6F0] rounded-none shadow-xs overflow-hidden">
      {/* Section Header Strip */}
      <div className="bg-[#EFE8DD] px-5 py-4 border-b border-[#DFCFC0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-2 h-2 bg-[#5C4529] inline-block mt-1.5 shrink-0" />
          <div>
            <span className="text-[11px] uppercase tracking-widest text-[#7A6C5E] font-medium block">
              1B. Brand Marquee Slider (Desktop & Mobile)
            </span>
            <h3 className="text-base md:text-lg font-serif text-[#2C241E] font-semibold tracking-wide">
              Homepage Brand Marquee Logos
            </h3>
            <p className="text-xs text-[#7A6C5E] mt-0.5">
              Upload transparent PNG or WebP watchmaker wordmarks. Active logos loop seamlessly on both desktop and mobile viewports.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="px-3 py-1 bg-[#FAF6F0] border border-[#DFCFC0] text-[11px] font-semibold uppercase tracking-wider text-[#5C4529] rounded-none">
            {activeCount} / {logos.length} Active
          </span>

          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={busyId === "reset"}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#DFCFC0] bg-[#FAF6F0] text-[#7A6C5E] hover:text-[#2C241E] hover:bg-[#E7DDD2]/60 text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${busyId === "reset" ? "animate-spin" : ""}`} />
            <span>Reset 5 Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#4A3720] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add Brand Logo (PNG / WebP)</span>
          </button>
        </div>
      </div>

      {/* Inline Status Notification */}
      {statusMsg && (
        <div
          className={`px-5 py-3 border-b border-[#DFCFC0] text-xs uppercase tracking-wider font-medium flex items-center justify-between ${
            statusMsg.type === "success"
              ? "bg-[#EFE8DD]/60 text-[#5C4529]"
              : "bg-[#2C241E] text-[#FAF6F0]"
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMsg.type === "success" ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="underline text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible Add Brand Logo Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddLogo}
          className="p-5 border-b border-[#DFCFC0] bg-white/80 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs uppercase tracking-widest font-semibold text-[#2C241E] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#5C4529]" />
              <span>Add New Watchmaker Wordmark (Transparency Preserved)</span>
            </h4>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs uppercase tracking-wider text-[#7A6C5E] hover:text-[#2C241E] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            {/* Checkerboard Live Preview */}
            <div className="md:col-span-3">
              <div
                style={CHECKERBOARD_STYLE}
                className="h-20 border border-[#DFCFC0] flex items-center justify-center p-3 overflow-hidden"
              >
                {newImageUrl ? (
                  <img
                    src={newImageUrl}
                    alt={newName || "New brand logo preview"}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] uppercase tracking-wider text-[#7A6C5E] text-center">
                    PNG / WebP Preview
                  </span>
                )}
              </div>
            </div>

            {/* Brand Name */}
            <div className="md:col-span-4 space-y-1.5">
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#2C241E]">
                Brand Name (Alt Text)
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Vacheron Constantin"
                className="w-full px-3 py-2 text-xs border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] rounded-none"
              />
            </div>

            {/* Upload + URL */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#2C241E]">
                Transparent PNG / WebP Logo
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="/uploads/banners/..."
                  className="flex-1 px-3 py-2 text-xs border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] font-mono rounded-none"
                />
                <input
                  ref={newFileInputRef}
                  type="file"
                  accept="image/png,image/webp,image/jpeg,image/avif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleNewFileSelected(file);
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingNew}
                  onClick={() => newFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#5C4529] bg-[#EFE8DD] text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Upload className={`w-3.5 h-3.5 ${uploadingNew ? "animate-spin" : ""}`} />
                  <span>{uploadingNew ? "Uploading..." : "Upload Logo"}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingNew || uploadingNew || !newName.trim() || !newImageUrl.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#4A3720] text-xs font-semibold uppercase tracking-widest transition-colors rounded-none cursor-pointer disabled:opacity-45"
            >
              <Save className={`w-3.5 h-3.5 ${savingNew ? "animate-spin" : ""}`} />
              <span>{savingNew ? "Saving..." : "Save Brand Logo"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Logo Items Grid */}
      <div className="p-5 md:p-6">
        {loading ? (
          <div className="py-10 text-center text-xs uppercase tracking-widest text-[#7A6C5E]">
            Loading Homepage Brand Logos...
          </div>
        ) : logos.length === 0 ? (
          <div className="py-10 text-center space-y-3 border border-dashed border-[#DFCFC0] bg-white/50">
            <p className="text-xs uppercase tracking-widest text-[#7A6C5E]">
              No brand logos configured. The storefront will fall back to the 5 default brands.
            </p>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#5C4529] text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-xs font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore 5 Default Logos</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {logos.map((logo, idx) => {
              const id = logo._id || `${logo.name}-${idx}`;
              const isBusy = busyId === id;
              const currentNameValue =
                logo._id && dirtyNames[logo._id] !== undefined ? dirtyNames[logo._id] : logo.name;
              const isNameDirty =
                Boolean(logo._id) &&
                dirtyNames[logo._id!] !== undefined &&
                dirtyNames[logo._id!].trim() !== logo.name;

              return (
                <div
                  key={id}
                  className={`border bg-white/80 flex flex-col justify-between transition-colors ${
                    logo.isActive ? "border-[#DFCFC0]" : "border-[#DFCFC0] opacity-75"
                  }`}
                >
                  {/* Top Bar: Order + Visibility + Move + Delete */}
                  <div className="px-3.5 py-2.5 bg-[#EFE8DD]/70 border-b border-[#DFCFC0] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-[#2C241E] text-[#FAF6F0] text-[10px] font-mono uppercase tracking-wider">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>

                      <button
                        type="button"
                        disabled={isBusy || !logo._id}
                        onClick={() => handleToggleActive(logo)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                          logo.isActive
                            ? "bg-[#FAF6F0] text-[#5C4529] border-[#5C4529]"
                            : "bg-[#2C241E] text-[#C6B29A] border-[#2C241E]"
                        }`}
                        title={logo.isActive ? "Click to hide from marquee" : "Click to show in marquee"}
                      >
                        {logo.isActive ? (
                          <Eye className="w-3 h-3" />
                        ) : (
                          <EyeOff className="w-3 h-3" />
                        )}
                        <span>{logo.isActive ? "Active" : "Hidden"}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || isBusy}
                        onClick={() => handleMove(idx, -1)}
                        className="p-1.5 border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] hover:bg-[#EFE8DD] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        title="Move Earlier"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === logos.length - 1 || isBusy}
                        onClick={() => handleMove(idx, 1)}
                        className="p-1.5 border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] hover:bg-[#EFE8DD] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        title="Move Later"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || !logo._id}
                        onClick={() => handleDelete(logo)}
                        className="p-1.5 border border-[#DFCFC0] bg-[#FAF6F0] text-[#7A6C5E] hover:text-red-700 hover:border-red-300 hover:bg-red-50 disabled:opacity-35 cursor-pointer"
                        title="Delete Brand Logo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Checkerboard Preview */}
                  <div className="p-4 space-y-3">
                    <div
                      style={CHECKERBOARD_STYLE}
                      className="relative h-24 border border-[#DFCFC0] flex items-center justify-center p-4 overflow-hidden"
                    >
                      <img
                        src={logo.imageUrl}
                        alt={logo.name}
                        className="max-h-full max-w-full object-contain"
                      />
                      {!logo.isActive && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                          <span className="px-2.5 py-1 bg-[#2C241E] text-[#FAF6F0] border border-[#DFCFC0] text-[10px] font-semibold uppercase tracking-widest">
                            Hidden
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Brand Name Input + Save */}
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7A6C5E]">
                        Brand Name / Alt Text
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={currentNameValue}
                          onChange={(e) => {
                            if (!logo._id) return;
                            const val = e.target.value;
                            setDirtyNames((prev) => ({ ...prev, [logo._id!]: val }));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveName(logo);
                            }
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs border border-[#DFCFC0] bg-[#FAF6F0] text-[#2C241E] focus:outline-none focus:border-[#5C4529] rounded-none"
                        />
                        {isNameDirty && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSaveName(logo)}
                            className="px-2.5 py-1.5 bg-[#5C4529] text-[#FAF6F0] hover:bg-[#4A3720] text-[10px] font-semibold uppercase tracking-wider cursor-pointer"
                          >
                            Save
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Replace Logo Artwork */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className="text-[10px] font-mono text-[#7A6C5E] truncate"
                        title={logo.imageUrl}
                      >
                        {logo.imageUrl}
                      </span>
                      <input
                        ref={(el) => {
                          if (logo._id) replaceFileInputs.current[logo._id] = el;
                        }}
                        type="file"
                        accept="image/png,image/webp,image/jpeg,image/avif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleReplaceLogoImage(logo, file);
                        }}
                      />
                      <button
                        type="button"
                        disabled={isBusy || !logo._id}
                        onClick={() => logo._id && replaceFileInputs.current[logo._id]?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#5C4529]/60 bg-[#EFE8DD] text-[#5C4529] hover:bg-[#5C4529] hover:text-[#FAF6F0] text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer shrink-0 disabled:opacity-45"
                      >
                        <Upload className={`w-3 h-3 ${isBusy ? "animate-spin" : ""}`} />
                        <span>Replace</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
