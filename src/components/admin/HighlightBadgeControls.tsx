"use client";

import React from "react";
import { Check, Palette, Tag } from "lucide-react";
import {
  HIGHLIGHT_BADGE_PRESETS,
  HIGHLIGHT_BADGE_SWATCHES,
  getContrastTextColor,
} from "@/lib/highlightBadge";

interface HighlightBadgeControlsProps {
  enabled: boolean;
  text: string;
  bgColor: string;
  textColor: string;
  onEnabledChange: (val: boolean) => void;
  onTextChange: (val: string) => void;
  onBgColorChange: (bgHex: string, autoContrastTextHex: string) => void;
  onTextColorChange: (textHex: string) => void;
}

export default function HighlightBadgeControls({
  enabled,
  text,
  bgColor,
  textColor,
  onEnabledChange,
  onTextChange,
  onBgColorChange,
  onTextColorChange,
}: HighlightBadgeControlsProps) {
  const previewText = text.trim() || "STEAL DEAL";

  const handleSelectColor = (hex: string) => {
    const normalized = hex.toUpperCase();
    onBgColorChange(normalized, getContrastTextColor(normalized));
  };

  return (
    <div className="pt-5 mt-5 border-t border-[#D4C6B3]/50">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-[#5C4529]" />
            <h2 className="font-serif text-[17px] text-[#2C241E] font-medium">
              Custom Highlight Badge (e.g. Steal Deal / Best Deal)
            </h2>
          </div>
          <p className="text-xs text-[#7A6C5E] max-w-2xl leading-relaxed">
            Displays a sharp rectangular uppercase corner badge on timepiece cards and detail galleries. Defaults to OFF.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onEnabledChange(!enabled)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
            enabled ? "bg-[#5C4529]" : "bg-[#D8CCC0]"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
              enabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {enabled && (
        <div className="mt-4 p-4 sm:p-5 bg-white/60 border border-[#D4C6B3]/70 rounded-xl space-y-4 animate-in fade-in duration-200">
          {/* Row 1: Label Input + Presets + Live Mini Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#2C241E]">
                  Badge Label Text
                </label>
                <span className="text-[10px] font-mono text-[#8C7A6B]">
                  {text.length} / 28
                </span>
              </div>

              <input
                type="text"
                maxLength={28}
                placeholder="STEAL DEAL"
                value={text}
                onChange={(e) => onTextChange(e.target.value)}
                className="w-full bg-white/80 border border-[#D4C6B3]/80 rounded-xl px-3.5 py-2 text-xs uppercase tracking-[0.16em] font-medium text-[#2C241E] placeholder-[#9E8D7E] outline-none focus:border-[#5C4529] shadow-2xs"
              />

              {/* Quick-fill preset chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] uppercase tracking-wider text-[#8C7A6B] mr-1 font-medium">
                  Presets:
                </span>
                {HIGHLIGHT_BADGE_PRESETS.map((preset) => {
                  const isActive = text.trim().toUpperCase() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onTextChange(preset)}
                      className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] font-medium border transition-colors cursor-pointer rounded-none ${
                        isActive
                          ? "bg-[#5C4529] text-[#FAF6F0] border-[#5C4529]"
                          : "bg-[#FAF6F0] text-[#5C4529] border-[#D4C6B3] hover:border-[#5C4529]"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Mini Preview */}
            <div className="lg:col-span-5 space-y-2">
              <span className="text-xs font-semibold text-[#2C241E] block">
                Live Badge Preview
              </span>
              <div className="relative h-[88px] bg-[#D8CCC0]/65 border border-[#D4C6B3] p-3 flex items-start justify-start overflow-hidden">
                <span
                  style={{
                    backgroundColor: bgColor,
                    color: textColor,
                  }}
                  className="text-[11px] font-medium uppercase tracking-[0.2em] px-3.5 py-1.5 shadow-xs rounded-none border border-black/10 select-none"
                >
                  {previewText}
                </span>
                <span className="absolute bottom-2 right-2.5 text-[10px] font-mono text-[#7A6C5E]">
                  Top-left card frame
                </span>
              </div>
            </div>
          </div>

          {/* Row 2: Luxury Swatches + Custom Color Picker + Text Contrast */}
          <div className="pt-3 border-t border-[#D4C6B3]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#2C241E] flex items-center gap-1.5">
                <Palette size={13} className="text-[#5C4529]" />
                <span>Badge Color</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {HIGHLIGHT_BADGE_SWATCHES.map((swatch) => {
                  const isSelected = bgColor.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={`${swatch.name} (${swatch.hex})`}
                      onClick={() => handleSelectColor(swatch.hex)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`w-7 h-7 rounded-full flex items-center justify-center border transition-transform cursor-pointer ${
                        isSelected
                          ? "ring-2 ring-offset-2 ring-[#5C4529] scale-110 border-white"
                          : "border-black/20 hover:scale-105"
                      }`}
                    >
                      {isSelected && <Check size={12} className="text-white drop-shadow" />}
                    </button>
                  );
                })}

                {/* Custom Hex Color Picker */}
                <label
                  title="Choose custom hex color"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6F0] border border-[#D4C6B3] hover:border-[#5C4529] cursor-pointer text-[11px] font-mono text-[#2C241E] rounded-lg transition-colors ml-1"
                >
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => handleSelectColor(e.target.value)}
                    className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                  />
                  <span>{bgColor.toUpperCase()}</span>
                </label>
              </div>
            </div>

            {/* Text Contrast Ink Selector */}
            <div className="space-y-2 shrink-0">
              <span className="text-xs font-semibold text-[#2C241E] block">
                Text Ink
              </span>
              <div className="inline-flex border border-[#D4C6B3] bg-[#FAF6F0] p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => onTextColorChange("#FFFFFF")}
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-md transition-colors cursor-pointer ${
                    textColor.toUpperCase() === "#FFFFFF"
                      ? "bg-[#5C4529] text-white"
                      : "text-[#7A6C5E] hover:text-[#2C241E]"
                  }`}
                >
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onTextColorChange("#1C1A17")}
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-semibold rounded-md transition-colors cursor-pointer ${
                    textColor.toUpperCase() === "#1C1A17"
                      ? "bg-[#5C4529] text-white"
                      : "text-[#7A6C5E] hover:text-[#2C241E]"
                  }`}
                >
                  Dark
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
