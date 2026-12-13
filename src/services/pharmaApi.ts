/**
 * EX7: Asynchronous Pharma API Client (OpenFDA Drug Label API + NIH RxNav fallback)
 */

export interface DrugMonograph {
  id: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  route: string;
  activeSubstances: string[];
  indications: string;
  dosageAndAdministration: string;
  warnings: string;
  effectiveDate: string;
  source: 'OpenFDA Drug Label API' | 'NIH RxNav API';
}

interface OpenFdaLabelRecord {
  id?: string;
  effective_time?: string;
  openfda?: {
    brand_name?: string[];
    generic_name?: string[];
    manufacturer_name?: string[];
    route?: string[];
    substance_name?: string[];
  };
  indications_and_usage?: string[];
  dosage_and_administration?: string[];
  warnings?: string[];
  warnings_and_cautions?: string[];
  boxed_warning?: string[];
}

function summarizeClinicalText(blocks?: string[], maxLength = 340): string {
  if (!blocks || blocks.length === 0) {
    return 'Refer to official clinical prescribing monograph.';
  }
  const cleaned = blocks[0].replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxLength - 3).trim()}...`;
}

function formatEffectiveDate(raw?: string): string {
  if (!raw || raw.length !== 8) return 'Current Label';
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

export async function fetchDrugInfoAsync(
  query: string,
  signal?: AbortSignal
): Promise<DrugMonograph[]> {
  const sanitized = query.trim().replace(/[^a-zA-Z0-9\s-]/g, '');
  if (!sanitized) {
    return [];
  }

  const encoded = encodeURIComponent(sanitized);
  const fdaUrl = `https://api.fda.gov/drug/label.json?search=(openfda.brand_name:${encoded}+OR+openfda.generic_name:${encoded})&limit=6`;

  const response = await fetch(fdaUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (response.status === 404) {
    // Fallback to NIH RxNav approximate term lookup if OpenFDA label has no exact match
    const rxUrl = `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encoded}&maxEntries=5`;
    const rxRes = await fetch(rxUrl, { signal });
    if (!rxRes.ok) {
      return [];
    }
    const rxJson = await rxRes.json();
    const candidates: Array<{ rxcui?: string; name?: string; score?: string }> =
      rxJson?.approximateGroup?.candidate ?? [];

    const uniqueNames = new Map<string, DrugMonograph>();
    for (const candidate of candidates) {
      const label = candidate.name?.trim();
      if (!label || uniqueNames.has(label.toLowerCase())) continue;
      uniqueNames.set(label.toLowerCase(), {
        id: `RXNAV-${candidate.rxcui ?? label}`,
        brandName: label,
        genericName: label,
        manufacturer: 'NIH National Library of Medicine',
        route: 'Oral / Standard Clinical Route',
        activeSubstances: [label],
        indications: `Indexed in NIH RxNorm terminology (RxCUI ${candidate.rxcui ?? 'N/A'}). Search specific generic name for full FDA label.`,
        dosageAndAdministration: 'Verify patient renal/hepatic profile and clinical dosing guidelines.',
        warnings: 'Check patient allergy record before prescribing.',
        effectiveDate: 'RxNorm Live',
        source: 'NIH RxNav API',
      });
    }
    return Array.from(uniqueNames.values());
  }

  if (!response.ok) {
    throw new Error(`Pharma API returned HTTP ${response.status}`);
  }

  const payload: { results?: OpenFdaLabelRecord[] } = await response.json();
  const records = payload.results ?? [];

  return records.map((item, idx) => {
    const fda = item.openfda ?? {};
    const brand = fda.brand_name?.[0] ?? fda.generic_name?.[0] ?? sanitized;
    const generic = fda.generic_name?.[0] ?? brand;

    return {
      id: item.id ?? `FDA-${idx}-${brand}`,
      brandName: brand,
      genericName: generic,
      manufacturer: fda.manufacturer_name?.[0] ?? 'Registered Manufacturer',
      route: fda.route?.join(', ') ?? 'Clinical Route Specified',
      activeSubstances: fda.substance_name ?? [generic],
      indications: summarizeClinicalText(item.indications_and_usage),
      dosageAndAdministration: summarizeClinicalText(item.dosage_and_administration),
      warnings: summarizeClinicalText(
        item.boxed_warning ?? item.warnings_and_cautions ?? item.warnings
      ),
      effectiveDate: formatEffectiveDate(item.effective_time),
      source: 'OpenFDA Drug Label API',
    };
  });
}
