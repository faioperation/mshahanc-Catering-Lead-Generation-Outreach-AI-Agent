"use client";

import React, { useState } from "react";
import {
  MapPin,
  Ruler,
  Briefcase,
  Rocket,
  Loader2,
  Settings2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { DiscoverLeadsRequest } from "@/types";

interface DiscoveryFormProps {
  onSubmit: (data: DiscoverLeadsRequest, autoQualify: boolean) => void;
  isRunning: boolean;
  pipelinePhase: string;
}

const DEFAULT_CATEGORIES = [
  "Law offices",
  "Schools",
  "Production studios",
  "Insurance offices",
  "Corporate offices",
  "Businesses with multiple employees",
];

export function DiscoveryForm({ onSubmit, isRunning, pipelinePhase }: DiscoveryFormProps) {
  const [location, setLocation] = useState("");
  const [radiusMiles, setRadiusMiles] = useState<string>("10");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [autoQualify, setAutoQualify] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const request: DiscoverLeadsRequest = {};
    if (location.trim()) request.location = location.trim();
    if (radiusMiles && Number(radiusMiles) > 0) request.radius_miles = Number(radiusMiles);
    if (selectedCategory) request.category = selectedCategory;

    onSubmit(request, autoQualify);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Primary Field: Location */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
          <MapPin className="w-3.5 h-3.5 text-accent" />
          Search Location
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Banani, Dhaka, Bangladesh (leave empty for default)"
          disabled={isRunning}
          className="w-full px-4 py-3 rounded-xl bg-background border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/50 transition-all duration-200 disabled:opacity-50"
        />
        <p className="text-[10px] text-muted-foreground">
          Leave blank to use the configured default location from Platform Settings.
        </p>
      </div>

      {/* Category Selector */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
          <Briefcase className="w-3.5 h-3.5 text-accent" />
          Business Category
        </label>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          disabled={isRunning}
          className="w-full px-4 py-3 rounded-xl bg-background border border-border/60 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/50 transition-all duration-200 disabled:opacity-50"
        >
          <option value="">All configured categories</option>
          {DEFAULT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <p className="text-[10px] text-muted-foreground">
          Select a specific category or leave blank to scan all target categories.
        </p>
      </div>

      {/* Advanced Options Toggle */}
      <button
        type="button"
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <Settings2 className="w-3.5 h-3.5" />
        Advanced Options
        {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>

      {showAdvanced && (
        <div className="space-y-2 pl-5 border-l-2 border-accent/20">
          <label className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
            <Ruler className="w-3.5 h-3.5 text-accent" />
            Search Radius (miles)
          </label>
          <input
            type="number"
            min="1"
            max="100"
            step="0.5"
            value={radiusMiles}
            onChange={(e) => setRadiusMiles(e.target.value)}
            disabled={isRunning}
            className="w-full px-4 py-3 rounded-xl bg-background border border-border/60 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent/50 transition-all duration-200 disabled:opacity-50"
          />
        </div>
      )}

      {/* Auto-Qualify Toggle */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/20">
        <div className="flex items-center gap-3">
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={autoQualify}
              onChange={() => setAutoQualify(!autoQualify)}
              disabled={isRunning}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-border rounded-full peer peer-checked:bg-accent transition-colors duration-200 after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
          </label>
          <div>
            <p className="text-sm font-semibold text-foreground">Auto-Qualify After Discovery</p>
            <p className="text-[10px] text-muted-foreground">
              {autoQualify
                ? "Discovered leads will be automatically scored and categorized."
                : "Only discovery will run. Qualify leads separately."}
            </p>
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isRunning}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-accent text-white font-semibold text-sm shadow-md hover:bg-accent/90 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
      >
        {isRunning ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            {pipelinePhase}
          </>
        ) : (
          <>
            <Rocket className="w-4 h-4" />
            {autoQualify ? "Discover & Qualify Leads" : "Discover Leads"}
          </>
        )}
      </button>
    </form>
  );
}
