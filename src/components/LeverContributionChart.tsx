import React from 'react';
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
} from 'recharts';
import { formatCompactCurrency, formatCurrency } from '../lib/format';
import type { LeverContributionItem } from '../lib/lever-chart';

interface LeverContributionChartProps {
  data: LeverContributionItem[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: LeverContributionItem;
  }>;
}

const LeverTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  const item = active && payload && payload.length > 0 ? payload[0]?.payload : undefined;
  if (!item) {
    return null;
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 shadow-sm">
      <div className="font-semibold text-slate-900">{item.label}</div>
      <div className="mt-1 font-mono-tabular text-slate-800">
        {formatCurrency(item.monthlySavingUsd)} / month
      </div>
      <div className="mt-0.5 font-mono-tabular text-slate-600">
        {formatCurrency(item.annualSavingUsd)} / year · {item.sharePct.toFixed(1)}% of total
      </div>
    </div>
  );
};

export const LeverContributionChart: React.FC<LeverContributionChartProps> = ({
  data,
}) => {
  const maxSaving = Math.max(...data.map((d) => d.monthlySavingUsd), 0);
  const xAxisDomain: [number, number | 'auto'] =
    maxSaving > 0 ? [0, maxSaving * 1.24] : [0, 100];

  return (
    <div className="w-full h-[300px] min-w-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 96, left: 8, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="#e2e8f0"
          />
          <XAxis
            type="number"
            domain={xAxisDomain}
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            tick={{ fill: '#475569', fontSize: 12 }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={112}
            tick={{ fill: '#0f172a', fontSize: 13, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<LeverTooltip />}
            cursor={{ fill: '#f1f5f9' }}
          />
          <Bar
            dataKey="monthlySavingUsd"
            radius={[0, 6, 6, 0]}
            barSize={28}
            isAnimationActive={false}
          >
            {data.map((entry) => (
              <Cell
                key={entry.key}
                fill={entry.monthlySavingUsd > 0 ? '#1d4ed8' : '#cbd5e1'}
              />
            ))}
            <LabelList
              dataKey="monthlySavingUsd"
              position="right"
              formatter={(value: unknown) =>
                formatCurrency(typeof value === 'number' ? value : Number(value ?? 0))
              }
              style={{
                fill: '#0f172a',
                fontSize: 12,
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LeverContributionChart;
