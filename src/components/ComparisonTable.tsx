import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ModelComparisonRow } from '../lib/cost-engine';
import { formatPer1MRate, formatUsd } from '../lib/format';
import { CatalogTier, TIER_LABELS } from '../lib/pricing';

interface ComparisonTableProps {
  rows: ModelComparisonRow[];
  onSelectBaseline: (modelId: string) => void;
}

type TierFilter = 'all' | CatalogTier;

const TIER_TABS: { id: TierFilter; label: string }[] = [
  { id: 'all', label: 'All Models' },
  { id: 'flagship', label: 'Flagship' },
  { id: 'mid', label: 'Mid' },
  { id: 'smallest', label: 'Smallest' },
];

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  rows,
  onSelectBaseline,
}) => {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (tierFilter !== 'all' && row.model.tier !== tierFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        row.model.name.toLowerCase().includes(query) ||
        row.model.id.toLowerCase().includes(query) ||
        row.model.provider.toLowerCase().includes(query)
      );
    });
  }, [rows, tierFilter, searchQuery]);

  return (
    <section
      aria-labelledby="comparison-table-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2
            id="comparison-table-heading"
            className="text-base font-semibold text-slate-900"
          >
            Cross-Model Cost Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sorted lowest to highest monthly list spend · Click any row to set as baseline
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter models..."
              aria-label="Filter models by name or provider"
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 w-40 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Filter by model tier"
          >
            {TIER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tierFilter === tab.id}
                onClick={() => setTierFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                  tierFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            No models match your current filter
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Adjust your search query or reset the tier selector to see all {rows.length} models.
          </p>
          <button
            type="button"
            onClick={() => {
              setTierFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th scope="col" className="py-2.5 pl-6 pr-3">
                  Model
                </th>
                <th scope="col" className="py-2.5 px-3 text-right whitespace-nowrap">
                  Rate / 1M (In / Out)
                </th>
                <th scope="col" className="py-2.5 px-3 text-right whitespace-nowrap">
                  Monthly Spend
                </th>
                <th scope="col" className="py-2.5 px-3 text-right whitespace-nowrap">
                  Annual Run-Rate
                </th>
                <th scope="col" className="py-2.5 pl-3 pr-6 text-right whitespace-nowrap">
                  vs Baseline
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRows.map((row) => {
                const isSaving = row.monthlyDeltaUsd < -0.01;
                const isHigher = row.monthlyDeltaUsd > 0.01;

                return (
                  <tr
                    key={row.model.id}
                    onClick={() => onSelectBaseline(row.model.id)}
                    className={`cursor-pointer transition-colors ${
                      row.isCurrentModel
                        ? 'bg-blue-50/60 hover:bg-blue-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pl-6 pr-3 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">
                          {row.model.name}
                        </span>
                        {row.isCurrentModel && (
                          <span className="text-xs font-medium text-blue-700">
                            · Current baseline
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <span>{row.model.provider}</span>
                        <span aria-hidden="true">·</span>
                        <span>{TIER_LABELS[row.model.tier]}</span>
                        {row.effectiveRates.usesLongContextTier && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 font-medium">
                              &gt;100k token rate
                            </span>
                          </>
                        )}
                        {row.model.unverifiedNotes && row.model.unverifiedNotes.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700">
                              Has unverified note
                            </span>
                          </>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right align-top font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                      <div>
                        {formatPer1MRate(row.effectiveRates.input)} / {formatPer1MRate(row.effectiveRates.output)}
                      </div>
                      <div className="text-slate-400 mt-0.5">
                        Cache read {formatPer1MRate(row.effectiveRates.cacheRead)}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right align-top font-mono-tabular whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {formatUsd(row.monthlyTotalCostUsd)}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        In {formatUsd(row.monthlyInputCostUsd)} · Out {formatUsd(row.monthlyOutputCostUsd)}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right align-top font-mono-tabular text-slate-700 whitespace-nowrap">
                      {formatUsd(row.annualCostUsd)}
                    </td>

                    <td className="py-3 pl-3 pr-6 text-right align-top font-mono-tabular whitespace-nowrap">
                      {row.isCurrentModel ? (
                        <span className="text-xs font-medium text-slate-500">
                          Baseline (0.0%)
                        </span>
                      ) : isSaving ? (
                        <span className="text-xs font-semibold text-emerald-700">
                          {row.percentDelta.toFixed(1)}% · Saves {formatUsd(Math.abs(row.monthlyDeltaUsd))}/mo
                        </span>
                      ) : isHigher ? (
                        <span className="text-xs font-medium text-red-700">
                          +{row.percentDelta.toFixed(1)}% · +{formatUsd(row.monthlyDeltaUsd)}/mo
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Same cost</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
