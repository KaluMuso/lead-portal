"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ChartTooltipContent } from "./ChartTooltip";
import { colorForIndex } from "@/lib/chart-colors";
import { cn, humanize } from "@/lib/utils";

interface Series {
  key: string;
  label: string;
  color?: string;
}

interface StackedBarChartCardProps {
  title: string;
  description?: string;
  data: Array<Record<string, unknown>>;
  categoryKey: string;
  series: Series[];
  height?: number;
  loading?: boolean;
  className?: string;
  formatCategory?: (c: string) => string;
  formatValue?: (v: number) => string;
}

export function StackedBarChartCard({
  title,
  description,
  data,
  categoryKey,
  series,
  height = 260,
  loading,
  className,
  formatCategory,
  formatValue,
}: StackedBarChartCardProps) {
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
            <BarChart data={data} margin={{ top: 8, right: 16, left: -10, bottom: 4 }}>
              <CartesianGrid stroke="rgb(var(--chart-grid))" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey={categoryKey}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                stroke="rgb(var(--chart-axis))"
                tickFormatter={formatCategory}
                minTickGap={20}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                stroke="rgb(var(--chart-axis))"
                width={36}
              />
              <Tooltip
                content={(props) => (
                  <ChartTooltipContent
                    {...props}
                    formatValue={formatValue ? (v) => formatValue(v) : undefined}
                  />
                )}
                cursor={{ fill: "rgba(205,92,52,0.06)" }}
              />
              <Legend
                wrapperStyle={{ fontSize: 11 }}
                formatter={(v) => (
                  <span style={{ color: "rgb(var(--fg-muted))" }}>{humanize(String(v))}</span>
                )}
              />
              {series.map((s, idx) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  stackId="a"
                  fill={s.color || colorForIndex(idx)}
                  isAnimationActive
                  animationDuration={900}
                  radius={idx === series.length - 1 ? [6, 6, 0, 0] : 0}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
