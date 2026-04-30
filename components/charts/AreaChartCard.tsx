"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChartTooltipContent } from "./ChartTooltip";
import { cn } from "@/lib/utils";

interface AreaChartCardProps {
  title: string;
  data: Array<Record<string, unknown>>;
  xKey: string;
  yKey: string;
  yLabel?: string;
  color?: string;
  height?: number;
  loading?: boolean;
  className?: string;
  description?: string;
  formatValue?: (v: number) => string;
  formatLabel?: (l: string | number | undefined) => string;
}

export function AreaChartCard({
  title,
  data,
  xKey,
  yKey,
  yLabel,
  color = "#cd5c34",
  height = 240,
  loading,
  className,
  description,
  formatValue,
  formatLabel,
}: AreaChartCardProps) {
  const gradId = `grad-${title.replace(/\s+/g, "")}`;
  return (
    <Card padding="md" className={cn("flex flex-col", className)}>
      <CardHeader>
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <p className="mt-1 text-xs text-muted">{description}</p>}
        </div>
      </CardHeader>

      {loading ? (
        <div className="flex-1" style={{ height }}>
          <Skeleton className="h-full w-full" />
        </div>
      ) : (
        <div style={{ height }} role="img" aria-label={`${title} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 8, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgb(var(--chart-grid))" vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey={xKey}
                tickLine={false}
                axisLine={false}
                stroke="rgb(var(--chart-axis))"
                tick={{ fontSize: 11 }}
                minTickGap={20}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                stroke="rgb(var(--chart-axis))"
                tick={{ fontSize: 11 }}
                width={36}
                label={
                  yLabel
                    ? {
                        value: yLabel,
                        angle: -90,
                        position: "insideLeft",
                        offset: 14,
                        style: { fill: "rgb(var(--chart-axis))", fontSize: 10 },
                      }
                    : undefined
                }
              />
              <Tooltip
                content={(props) => (
                  <ChartTooltipContent
                    {...props}
                    formatValue={formatValue ? (v) => formatValue(v) : undefined}
                    formatLabel={formatLabel}
                  />
                )}
                cursor={{ stroke: color, strokeOpacity: 0.3, strokeDasharray: "3 3" }}
              />
              <Area
                type="monotone"
                dataKey={yKey}
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradId})`}
                isAnimationActive
                animationDuration={1000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
