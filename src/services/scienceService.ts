/**
 * Science & Bioinformatics API Service
 * Powered by DeepMind Science Skills (AlphaFold DB, UniProt, PubChem, Reactome, PubMed)
 */

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  maxRetries = 3,
  baseDelayMs = 600
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        return response;
      }
      if (
        (response.status === 429 || response.status >= 500) &&
        attempt < maxRetries
      ) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        const delay =
          !Number.isNaN(retryAfter) && retryAfter > 0
            ? retryAfter * 1000
            : baseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      const errorBody = await response.text().catch(() => '');
      throw new Error(
        `HTTP ${response.status} (${response.statusText}) from ${url}: ${errorBody.slice(0, 300)}`
      );
    } catch (err: any) {
      if (attempt === maxRetries) throw err;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * Math.pow(2, attempt)));
    }
  }
  throw new Error(`Exhausted retries for ${url}`);
}

/**
 * Resolve protein name or gene (e.g. 'Insulin', 'TP53') into official UniProt accession via UniProt search API
 */
export async function resolveUniProtAccession(query: string): Promise<string> {
  const trimmed = query.trim();
  if (!trimmed) return query;

  // If it already looks like a standard accession (e.g., P01308, P04637, alphanumeric 6 chars), or to be fast, we can try direct search
  try {
    const searchUrl = `https://rest.uniprot.org/uniprotkb/search?query=${encodeURIComponent(trimmed)}&size=1&format=json`;
    const res = await fetchWithRetry(searchUrl);
    const data = await res.json();
    const primaryAcc = data?.results?.[0]?.primaryAccession;
    if (primaryAcc) {
      return primaryAcc;
    }
  } catch (err) {
    console.warn(`UniProt search resolution failed for "${trimmed}":`, err);
  }

  return trimmed;
}

/**
 * 1. AlphaFold DB Structure Prediction Fetch (Supports two-step name-to-accession resolution)
 */
export async function fetchAlphaFoldPrediction(query: string): Promise<any> {
  const accession = await resolveUniProtAccession(query);
  const cleanAcc = accession.trim().toUpperCase();
  const url = `https://alphafold.ebi.ac.uk/api/prediction/${cleanAcc}`;
  try {
    const res = await fetchWithRetry(url);
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      return data[0];
    }
    return data;
  } catch (err) {
    console.warn(`AlphaFold prediction not found for "${query}" (resolved as "${cleanAcc}"):`, err);
    return null;
  }
}

/**
 * 2. UniProtKB Protein Information Fetch (Supports two-step name-to-accession resolution)
 */
export async function fetchUniProtProtein(query: string): Promise<any> {
  const accession = await resolveUniProtAccession(query);
  const cleanAcc = accession.trim().toUpperCase();
  const url = `https://rest.uniprot.org/uniprotkb/${cleanAcc}.json`;
  try {
    const res = await fetchWithRetry(url);
    return await res.json();
  } catch (err) {
    console.warn(`UniProt entry not found for "${query}" (resolved as "${cleanAcc}"):`, err);
    return null;
  }
}

/**
 * 3. PubChem Compound Search & Properties
 */
export async function searchPubChemCompound(queryName: string): Promise<any> {
  const cleanQ = encodeURIComponent(queryName.trim());
  // Search CIDs by name
  const listUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${cleanQ}/cids/JSON`;
  const listRes = await fetchWithRetry(listUrl);
  const listData = await listRes.json();
  const cid = listData?.IdentifierList?.CID?.[0];
  if (!cid) {
    throw new Error(`No PubChem compound found for "${queryName}".`);
  }

  // Fetch properties
  const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/property/IUPACName,MolecularFormula,MolecularWeight,CanonicalSMILES,InChIKey/JSON`;
  const propRes = await fetchWithRetry(propUrl);
  const propData = await propRes.json();
  const props = propData?.PropertyTable?.Properties?.[0] || {};

  return {
    cid,
    name: queryName,
    iupacName: props.IUPACName || queryName,
    formula: props.MolecularFormula || '',
    weight: props.MolecularWeight || '',
    smiles: props.CanonicalSMILES || '',
    inchikey: props.InChIKey || '',
    imageUrl: `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/PNG?image_size=300x300`
  };
}

/**
 * 4. PubMed Literature Search
 */
export async function searchPubMedArticles(searchTerm: string, maxResults = 5): Promise<any[]> {
  const cleanQ = encodeURIComponent(searchTerm.trim());
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${cleanQ}&retmax=${maxResults}&retmode=json`;
  const sRes = await fetchWithRetry(searchUrl);
  const sData = await sRes.json();
  const idList = sData?.esearchresult?.idlist || [];

  if (idList.length === 0) return [];

  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${idList.join(',')}&retmode=json`;
  const sumRes = await fetchWithRetry(summaryUrl);
  const sumData = await sumRes.json();
  const result = sumData?.result || {};

  return idList.map((id: string) => {
    const item = result[id] || {};
    return {
      pmid: id,
      title: item.title || 'Untitled Publication',
      source: item.source || 'PubMed',
      pubDate: item.pubdate || item.epubdate || '2025',
      authors: item.authors ? item.authors.map((a: any) => a.name).join(', ') : 'Authors unavailable'
    };
  });
}
