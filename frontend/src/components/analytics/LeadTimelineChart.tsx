"use client";

import React, { useState, useMemo, useRef } from "react";
import { Lead } from "@/types";
import { Calendar, TrendingUp } from "lucide-react";

interface LeadTimelineChartProps {
  leads: Lead[];
}

type Mode = "daily" | "cumulative";
type Range = 7 | 30 | 90;

export function LeadTimelineChart({ leads }: LeadTimelineChartProps) {
  const [mode, setMode] = useState<Mode>("cumulative");
  const [range, setRange] = useState<Range>(30);
  const [hoveredPoint, setHoveredPoint] = useState<{
    date: string;
    count: number;
    cumulative: number;
    x: number;
    yModeVal: number;
    index: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Group leads by date (YYYY-MM-DD)
  const timelineData = useMemo(() => {
    if (leads.length === 0) return [];

    // Map each lead to YYYY-MM-DD
    const dateCounts: Record<string, number> = {};
    leads.forEach((lead) => {
      if (!lead.created_at) return;
      const dateStr = lead.created_at.split("T")[0];
      dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1;
    });

    // Find the min and max dates
    const dates = Object.keys(dateCounts).map((d) => new Date(d).getTime());
    if (dates.length === 0) return [];

    const minDate = Math.min(...dates);
    const maxDate = new Date().getTime(); // up to today

    // Generate list of dates in range
    const rangeMs = range * 24 * 60 * 60 * 1000;
    const startDateMs = maxDate - rangeMs;

    const data: { date: string; count: number; cumulative: number }[] = [];
    let cumulative = 0;

    // First calculate cumulative count up to the start date of our range
    const sortedAllDates = Object.keys(dateCounts).sort();
    sortedAllDates.forEach((dateStr) => {
      const ms = new Date(dateStr).getTime();
      if (ms < startDateMs) {
        cumulative += dateCounts[dateStr];
      }
    });

    // Generate daily points in our range
    for (let i = range; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const count = dateCounts[dateStr] || 0;
      cumulative += count;

      data.push({
        date: dateStr,
        count,
        cumulative,
      });
    }

    return data;
  }, [leads, range]);

  // Chart Dimensions
  const width = 500;
  const height = 220;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Min & Max values for scaling
  const maxVal = useMemo(() => {
    if (timelineData.length === 0) return 10;
    const vals = timelineData.map((d) => (mode === "daily" ? d.count : d.cumulative));
    const max = Math.max(...vals);
    return max > 0 ? max : 10;
  }, [timelineData, mode]);

  // Points mapping
  const points = useMemo(() => {
    if (timelineData.length === 0) return [];

    return timelineData.map((d, index) => {
      const val = mode === "daily" ? d.count : d.cumulative;
      const x = paddingLeft + (index / (timelineData.length - 1)) * chartWidth;
      const y = paddingTop + chartHeight - (val / maxVal) * chartHeight;
      return {
        ...d,
        x,
        y,
        val,
        index,
      };
    });
  }, [timelineData, mode, maxVal, chartWidth, chartHeight, paddingTop, paddingLeft]);

  // SVG Line Path String
  const linePath = useMemo(() => {
    if (points.length === 0) return "";
    return points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  }, [points]);

  // SVG Closed Area Path String
  const areaPath = useMemo(() => {
    if (points.length === 0) return "";
    const startX = points[0].x;
    const endX = points[points.length - 1].x;
    const baseY = paddingTop + chartHeight;
    return `${linePath} L ${endX} ${baseY} L ${startX} ${baseY} Z`;
  }, [points, linePath, chartHeight, paddingTop]);

  // Find nearest point on hover
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (points.length === 0) return;

    const svgRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - svgRect.left;
    // Map mouseX to coordinates in the SVG viewBox width
    const svgWidth = svgRect.width;
    const scaleFactor = width / svgWidth;
    const viewMouseX = mouseX * scaleFactor;

    // Find closest point by x coordinate
    let closest = points[0];
    let minDiff = Math.abs(points[0].x - viewMouseX);

    for (let i = 1; i < points.length; i++) {
      const diff = Math.abs(points[i].x - viewMouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = points[i];
      }
    }

    setHoveredPoint({
      date: closest.date,
      count: closest.count,
      cumulative: closest.cumulative,
      x: closest.x,
      yModeVal: closest.y,
      index: closest.index,
    });
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  // Helper to format date label
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="rounded-xl border border-border/40 bg-card p-5 shadow-sm" ref={containerRef}>
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-accent" />
            Lead Growth & Discovery
          </h3>
          <p className="text-xs text-muted-foreground">
            Monitor outreach velocity and newly generated pipelines
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Toggles */}
          <div className="flex p-0.5 rounded-lg bg-muted border border-border/40 text-[10px] font-semibold">
            <button
              onClick={() => setMode("cumulative")}
              className={`px-2 py-1 rounded-md transition-all ${
                mode === "cumulative"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Cumulative
            </button>
            <button
              onClick={() => setMode("daily")}
              className={`px-2 py-1 rounded-md transition-all ${
                mode === "daily"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Daily
            </button>
          </div>

          {/* Range Toggles */}
          <div className="flex p-0.5 rounded-lg bg-muted border border-border/40 text-[10px] font-semibold">
            {([7, 30, 90] as Range[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2 py-1 rounded-md transition-all ${
                  range === r
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {leads.length === 0 ? (
        <div className="h-[220px] flex flex-col items-center justify-center text-muted-foreground gap-2">
          <Calendar className="w-8 h-8 opacity-40 text-accent" />
          <p className="text-xs font-semibold">No timeline data available</p>
        </div>
      ) : (
        <div className="relative">
          <svg
            width="100%"
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible select-none"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <defs>
              {/* Line Fill Gradient */}
              <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((p, i) => {
              const y = paddingTop + p * chartHeight;
              const val = Math.round(maxVal - p * maxVal);
              return (
                <g key={i} className="opacity-40">
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={width - paddingRight}
                    y2={y}
                    stroke="var(--border)"
                    strokeWidth={0.5}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="text-[9px] fill-muted-foreground font-mono font-medium"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area Path */}
            <path d={areaPath} fill="url(#chart-gradient)" />

            {/* Line Path */}
            <path
              d={linePath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hover Vertical Guide Line */}
            {hoveredPoint && (
              <line
                x1={hoveredPoint.x}
                y1={paddingTop}
                x2={hoveredPoint.x}
                y2={paddingTop + chartHeight}
                stroke="var(--accent)"
                strokeWidth={1}
                strokeDasharray="2 2"
                className="opacity-60"
              />
            )}

            {/* X-Axis Dates (show first, middle, last) */}
            {points.length > 1 && (
              <g className="text-[9px] fill-muted-foreground font-mono font-medium">
                {/* First Point */}
                <text x={points[0].x} y={height - 10} textAnchor="start">
                  {formatDate(points[0].date)}
                </text>
                {/* Middle Point */}
                {points.length > 5 && (
                  <text
                    x={points[Math.floor(points.length / 2)].x}
                    y={height - 10}
                    textAnchor="middle"
                  >
                    {formatDate(points[Math.floor(points.length / 2)].date)}
                  </text>
                )}
                {/* Last Point */}
                <text x={points[points.length - 1].x} y={height - 10} textAnchor="end">
                  {formatDate(points[points.length - 1].date)}
                </text>
              </g>
            )}

            {/* Glowing Dot on Hover */}
            {hoveredPoint && (
              <g>
                <circle
                  cx={hoveredPoint.x}
                  cy={hoveredPoint.yModeVal}
                  r={6}
                  fill="var(--accent)"
                  className="animate-ping opacity-30"
                />
                <circle
                  cx={hoveredPoint.x}
                  cy={hoveredPoint.yModeVal}
                  r={4}
                  fill="var(--accent)"
                  stroke="var(--card)"
                  strokeWidth={1.5}
                />
              </g>
            )}
          </svg>

          {/* HTML Overlay Tooltip */}
          {hoveredPoint && (
            <div
              className="absolute z-10 p-2.5 rounded-lg border border-border bg-card/90 backdrop-blur-sm shadow-md text-[10px] pointer-events-none transition-all duration-100 ease-out"
              style={{
                left: `${(hoveredPoint.x / width) * 100}%`,
                transform: `translateX(${hoveredPoint.index > points.length / 2 ? "-110%" : "10%"})`,
                top: `${(hoveredPoint.yModeVal / height) * 100 - 15}%`,
              }}
            >
              <div className="font-bold text-foreground mb-1">
                {new Date(hoveredPoint.date).toLocaleDateString([], {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </div>
              <div className="flex flex-col gap-0.5 text-muted-foreground font-semibold">
                <div className="flex justify-between gap-3">
                  <span>Discovered:</span>
                  <span className="text-foreground">{hoveredPoint.count} lead(s)</span>
                </div>
                <div className="flex justify-between gap-3 border-t border-border/30 pt-0.5 mt-0.5">
                  <span>Cumulative:</span>
                  <span className="text-foreground">{hoveredPoint.cumulative} lead(s)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
