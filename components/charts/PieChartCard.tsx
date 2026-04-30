"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChartTooltipContent } from "./ChartTooltip";
import { colorForIndex } from "@/lib/chart-colors";
import { cn, humanize } from "@/lib/utils";

export interface PieDatum {
  name: string;
  value: number;
  color?: string;
}

interface PieChartCardProps {
  title: string;
  data: PieDatum[];
  description?: string;
  height?: number;
  loading?: boolean;
  className?: string;
  donut?: boolean;
  centerLabel?: string;
  centerValue?: string;
}

export function PieChartCard({
  title,
  data,
  description,
  height = 260,
  loading,
  className,
  donut = true,
  centerLabel,
  centerValue,
}: PieChartCardProps) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <Card padding="md" className={cn("flex flex-col", className)}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <p className="mt-1 text-xs text-muted">{description}</p>}
        </div>
      </CardHeader>

      {loading ? (
        <div style={{ height }}>
          <Skeleton className="h-full w-full" />
        </div>
      ) : (
        <div style={{ height }} className="relative" role="img" aria-label={`${title} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                content={(props) => (
                  <ChartTooltipContent
                    {...props}
                    formatValue={(v) => `${v} (${total ? Math.round((v / total) * 100) : 0}%)`}
                  />
                )}
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={donut ? "55%" : 0}
                outerRadius="80%"
                paddingAngle={donut ? 2 : 0}
                stroke="rgb(var(--bg-surface))"
                strokeWidth={2}
                isAnimationActive
                animationDuration={1000}
              >
                {data.map((d, idx) => (
                  <Cell key={idx} fill={d.color || colorForIndex(idx)} />
                ))}
              </Pie>
              <Legend
                verticalAlign="bottom"
                height={28}
                wrapperStyle={{ fontSize: 11 }}
                formatter={(v) => (
                  <span style={{ color: "rgb(var(--fg-muted))" }}>{humanize(String(v))}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
          {donut && (centerValue || centerLabel) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none -mt-3">
              {centerValue && (
                <div className="text-3xl font-semibold tabular-nums tracking-tight">
                  {centerValue}
                </div>
              )}
              {centerLabel && (
                <div className="text-[10px] uppercase tracking-wider text-muted mt-0.5">
                  {centerLabel}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
