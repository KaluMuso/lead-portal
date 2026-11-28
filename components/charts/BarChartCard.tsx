"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChartTooltipContent } from "./ChartTooltip";
import { colorForIndex } from "@/lib/chart-colors";
import { cn } from "@/lib/utils";

interface BarChartCardProps {
  title: string;
  data: Array<Record<string, unknown>>;
  categoryKey: string;
  valueKey: string;
  layout?: "vertical" | "horizontal";
  height?: number;
  description?: string;
  loading?: boolean;
  className?: string;
  rainbow?: boolean;
  color?: string;
  showLabels?: boolean;
  formatValue?: (v: number) => string;
  formatCategory?: (c: string) => string;
  /** When set, category ticks are thinned to avoid overlap (use for dense axes like 30 days). */
  minTickGap?: number;
}

export function BarChartCard({
  title,
  data,
  categoryKey,
  valueKey,
  layout = "vertical",
  height = 240,
  description,
  loading,
  className,
  rainbow,
  color = "#cd5c34",
  showLabels,
  formatValue,
  formatCategory,
  minTickGap,
}: BarChartCardProps) {
  const isHorizontal = layout === "horizontal";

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
        <div style={{ height }} role="img" aria-label={`${title} chart`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout={isHorizontal ? "vertical" : "horizontal"}
              margin={{ top: 8, right: 16, left: isHorizontal ? 16 : -10, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgb(var(--chart-grid))"
                strokeDasharray="3 3"
                horizontal={!isHorizontal}
                vertical={isHorizontal}
              />
              {isHorizontal ? (
                <>
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    stroke="rgb(var(--chart-axis))"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey={categoryKey}
                    tickLine={false}
                    axisLine={false}
                    stroke="rgb(var(--chart-axis))"
                    tick={{ fontSize: 11 }}
                    width={110}
                    tickFormatter={formatCategory}
                  />
                </>
              ) : (
                <>
                  <XAxis
                    dataKey={categoryKey}
                    tickLine={false}
                    axisLine={false}
                    stroke="rgb(var(--chart-axis))"
                    tick={{ fontSize: 11 }}
                    interval={minTickGap ? "preserveStartEnd" : 0}
                    minTickGap={minTickGap ?? 5}
                    tickFormatter={formatCategory}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    stroke="rgb(var(--chart-axis))"
                    tick={{ fontSize: 11 }}
                    width={36}
                  />
                </>
              )}
              <Tooltip
                content={(props) => (
                  <ChartTooltipContent
                    {...props}
                    formatValue={formatValue ? (v) => formatValue(v) : undefined}
                    formatLabel={formatCategory ? (l) => formatCategory(String(l)) : undefined}
                  />
                )}
                cursor={{ fill: "rgba(205,92,52,0.06)" }}
              />
              <Bar
                dataKey={valueKey}
                radius={[6, 6, 0, 0]}
                isAnimationActive
                animationDuration={900}
                fill={color}
              >
                {rainbow &&
                  data.map((_, idx) => <Cell key={idx} fill={colorForIndex(idx)} />)}
                {showLabels && (
                  <LabelList
                    dataKey={valueKey}
                    position={isHorizontal ? "right" : "top"}
                    style={{ fill: "rgb(var(--chart-axis))", fontSize: 11 }}
                    formatter={(v) => (formatValue ? formatValue(v as number) : String(v))}
                  />
                )}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
