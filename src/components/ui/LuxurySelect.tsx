"use client";

import React, { useRef, useEffect, useState, useId } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface LuxurySelectOption {
  value: string;
  label?: string;
}

export interface LuxurySelectProps {
  label: string;
  value: string;
  options: (string | LuxurySelectOption)[];
  onChange: (value: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  className?: string;
  disabled?: boolean;
}

export default function LuxurySelect({
  label,
  value,
  options,
  onChange,
  isOpen,
  onToggle,
  onClose,
  className = "",
  disabled = false,
}: LuxurySelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  // Normalize options array into { value, label } format
  const normalizedOptions: LuxurySelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const selectedIndex = normalizedOptions.findIndex((opt) => opt.value === value);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(
    selectedIndex >= 0 ? selectedIndex : 0
  );

  // Sync highlighted index when dropdown opens or value changes
  useEffect(() => {
    if (isOpen) {
      const idx = normalizedOptions.findIndex((opt) => opt.value === value);
      setHighlightedIndex(idx >= 0 ? idx : 0);
    }
  }, [isOpen, value, normalizedOptions]);

  // Handle outside click & global Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [isOpen, onClose]);

  // Keyboard navigation within the control
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onToggle();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < normalizedOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : normalizedOptions.length - 1
        );
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (normalizedOptions[highlightedIndex]) {
          onChange(normalizedOptions[highlightedIndex].value);
          onClose();
          triggerRef.current?.focus();
        }
        break;
      case "Tab":
        onClose();
        break;
      default:
        break;
    }
  };

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);
  const displayLabel = selectedOption?.label || selectedOption?.value || value || "Select...";

  return (
    <div
      ref={containerRef}
      className={`relative select-none ${isOpen ? "z-40" : "z-10"} ${className}`}
    >
      {/* Label */}
      <label className="block text-[10.5px] uppercase tracking-wider font-medium text-[#7A6B5D] mb-1 font-sans">
        {label}
      </label>

      {/* Closed Trigger Box */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        className={`w-full bg-[#F6F1EA] border text-xs text-[#2C241E] px-3 py-2.5 rounded-none flex items-center justify-between transition-colors duration-200 cursor-pointer outline-none ${
          isOpen
            ? "border-[#5C4529] ring-1 ring-[#5C4529]/20"
            : "border-[#5C4529]/30 hover:border-[#5C4529] focus:border-[#5C4529]"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className="font-sans font-medium text-[12px] truncate pr-2 text-[#2C241E]">
          {displayLabel}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[#5C4529] transition-transform duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1.0)] ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>

      {/* Open Floating Menu Panel */}
      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          tabIndex={-1}
          className="absolute left-0 right-0 top-full mt-1 bg-[#EFE8DD] border border-[#5C4529]/35 shadow-lg z-50 rounded-none overflow-hidden py-1 max-h-56 overflow-y-auto no-scrollbar animate-in fade-in zoom-in-95 duration-150"
        >
          {normalizedOptions.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;

            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  onClose();
                  triggerRef.current?.focus();
                }}
                onMouseEnter={() => setHighlightedIndex(idx)}
                className={`px-3 py-2 text-xs font-sans flex items-center justify-between transition-colors cursor-pointer select-none ${
                  isSelected
                    ? isHighlighted
                      ? "bg-[#4E3A22] text-[#EFE8DD]"
                      : "bg-[#5C4529] text-[#EFE8DD] font-medium"
                    : isHighlighted
                    ? "bg-[#E7DDD2] text-[#2C241E]"
                    : "text-[#2C241E] bg-transparent hover:bg-[#E7DDD2]"
                }`}
              >
                <span className="truncate pr-2">{opt.label || opt.value}</span>
                {isSelected && (
                  <Check size={13} className="shrink-0 text-[#EFE8DD]" strokeWidth={2.5} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
