import React, { useEffect, useRef, useState } from 'react';
import { Search, Loader2, AlertCircle, Pill, ArrowRight, RefreshCw } from 'lucide-react';
import { DrugMonograph, fetchDrugInfoAsync } from '../services/pharmaApi';

interface PharmaLookupPanelProps {
  activePatientLabel: string;
  onPrescribeDrug: (drug: { brandName: string; genericName: string }) => void;
}

const QUICK_DRUGS = ['Lisinopril', 'Metformin', 'Atorvastatin', 'Amoxicillin', 'Albuterol'];

export const PharmaLookupPanel: React.FC<PharmaLookupPanelProps> = ({
  activePatientLabel,
  onPrescribeDrug,
}) => {
  const [query, setQuery] = useState('Lisinopril');
  const [results, setResults] = useState<DrugMonograph[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runLookup = async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const monographs = await fetchDrugInfoAsync(trimmed, controller.signal);
      setResults(monographs);
      if (monographs.length === 0) {
        setError(`No drug monographs found for "${trimmed}". Try a standard generic name.`);
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setError(
        `Unable to reach the Pharma API (${(err as Error).message}). Verify network access and retry.`
      );
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runLookup('Lisinopril');
    return () => abortRef.current?.abort();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(query);
  };

  return (
    <section className="space-y-6" aria-labelledby="pharma-heading">
      <div className="patient-record-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 mb-6 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-teal-700 mb-1">
              Asynchronous Fetch · OpenFDA Drug Label API & NIH RxNav
            </p>
            <h2 id="pharma-heading" className="text-2xl font-bold text-slate-900">
              Clinical Pharmacology Reference Lookup
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Query official FDA drug monographs asynchronously and transfer verified generic or brand
              medications directly into {activePatientLabel}&apos;s prescription form.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter generic or brand drug name (e.g., Metformin, Atorvastatin)..."
              aria-label="Search pharmaceutical drug monograph"
              className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-100"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Fetch Monograph
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Common formularies:</span>
          {QUICK_DRUGS.map((drug) => (
            <button
              key={drug}
              type="button"
              onClick={() => {
                setQuery(drug);
                void runLookup(drug);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                query.toLowerCase() === drug.toLowerCase()
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {drug}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton State */}
      {loading && (
        <div className="clinical-dashboard-grid">
          {[1, 2].map((n) => (
            <div key={n} className="grid-col-6 patient-record-card p-6 animate-pulse">
              <div className="h-4 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-6 w-2/3 bg-slate-200 rounded mb-4" />
              <div className="h-3 w-full bg-slate-100 rounded mb-2" />
              <div className="h-3 w-5/6 bg-slate-100 rounded mb-2" />
              <div className="h-3 w-4/6 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="patient-record-card p-6 border border-red-200 bg-red-50/50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm text-red-800">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void runLookup(query)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-900 bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Lookup
          </button>
        </div>
      )}

      {/* Results CSS Grid */}
      {!loading && results.length > 0 && (
        <div className="clinical-dashboard-grid">
          {results.map((drug) => (
            <article key={drug.id} className="grid-col-6 patient-record-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-teal-700">
                      {drug.source} · Effective {drug.effectiveDate}
                    </p>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">
                      {drug.brandName}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Generic: {drug.genericName} · Route: {drug.route} · {drug.manufacturer}
                    </p>
                  </div>
                  <Pill className="w-5 h-5 text-teal-700 shrink-0" />
                </div>

                <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
                  <div>
                    <p className="font-semibold text-slate-900">Active Ingredients</p>
                    <p>{drug.activeSubstances.join(', ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Indications & Usage</p>
                    <p>{drug.indications}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Dosage & Administration</p>
                    <p>{drug.dosageAndAdministration}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-800">Clinical Warnings</p>
                    <p className="text-slate-600">{drug.warnings}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onPrescribeDrug({
                      brandName: drug.brandName,
                      genericName: drug.genericName,
                    })
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Prescribe to Active Patient
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
