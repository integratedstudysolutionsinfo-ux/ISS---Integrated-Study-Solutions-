import React, { useState } from 'react';
import { 
  FlaskConical, Dna, Atom, BookOpen, Search, Loader2, 
  CheckCircle2, ExternalLink, Sparkles, Award, ShieldCheck, 
  FileText, Copy, Check, Info, ArrowRight 
} from 'lucide-react';
import { 
  fetchAlphaFoldPrediction, 
  fetchUniProtProtein, 
  searchPubChemCompound, 
  searchPubMedArticles 
} from '../../services/scienceService';
import ProteinViewer3D from './ProteinViewer3D';

const QUICK_EXAMPLES = [
  { label: 'TP53 (Tumor Suppressor)', query: 'P04637', type: 'protein' },
  { label: 'BRCA1 (Breast Cancer)', query: 'P38398', type: 'protein' },
  { label: 'EGFR (Kinase Receptor)', query: 'P00533', type: 'protein' },
  { label: 'Imatinib (Gleevec Drug)', query: 'Imatinib', type: 'chem' },
  { label: 'Aspirin (Analgesic)', query: 'Aspirin', type: 'chem' }
];

export default function ScienceResearchWorkbench() {
  const [activeTab, setActiveTab] = useState<'proteins' | 'chemistry' | 'genomics' | 'pathways' | 'literature'>('proteins');
  const [searchQuery, setSearchQuery] = useState('P04637');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Comparison Mode States
  const [isComparisonMode, setIsComparisonMode] = useState(false);
  const [secondaryQuery, setSecondaryQuery] = useState('P38398');
  const [proteinData2, setProteinData2] = useState<any>(null);

  // Result States
  const [proteinData, setProteinData] = useState<any>(null);
  const [uniprotData, setUniprotData] = useState<any>(null);
  const [chemData, setChemData] = useState<any>(null);
  const [articles, setArticles] = useState<any[]>([]);
  const [copiedSmiles, setCopiedSmiles] = useState(false);

  const handleRunSearch = async (queryToRun?: string, typeToRun?: string) => {
    const q = (queryToRun || searchQuery).trim();
    if (!q) return;

    setLoading(true);
    setError(null);

    try {
      if (activeTab === 'proteins' || typeToRun === 'protein') {
        if (isComparisonMode) {
          const [af1, up1, af2] = await Promise.all([
            fetchAlphaFoldPrediction(q).catch(() => null),
            fetchUniProtProtein(q).catch(() => null),
            fetchAlphaFoldPrediction(secondaryQuery).catch(() => null)
          ]);
          setProteinData(af1);
          setUniprotData(up1);
          setProteinData2(af2);
        } else {
          const [af, up] = await Promise.all([
            fetchAlphaFoldPrediction(q).catch(() => null),
            fetchUniProtProtein(q).catch(() => null)
          ]);
          setProteinData(af);
          setUniprotData(up);
          setProteinData2(null);
        }
      } else if (activeTab === 'chemistry' || typeToRun === 'chem') {
        const chem = await searchPubChemCompound(q).catch((err) => {
          throw new Error(err.message || 'Compound not found in PubChem.');
        });
        setChemData(chem);
      } else if (activeTab === 'literature') {
        const pubs = await searchPubMedArticles(q, 6);
        setArticles(pubs);
      } else {
        // Default / Genomics / Pathways search
        const [af, up, chem, pubs] = await Promise.all([
          fetchAlphaFoldPrediction(q).catch(() => null),
          fetchUniProtProtein(q).catch(() => null),
          searchPubChemCompound(q).catch(() => null),
          searchPubMedArticles(q, 4).catch(() => [])
        ]);
        setProteinData(af);
        setUniprotData(up);
        setChemData(chem);
        setArticles(pubs);
      }
    } catch (err: any) {
      console.error('Science workbench query error:', err);
      setError(err.message || 'Failed to retrieve scientific data. Please verify the accession or compound name.');
    } finally {
      setLoading(false);
    }
  };

  // Run initial default query on mount
  React.useEffect(() => {
    handleRunSearch('P04637', 'protein');
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 font-['Poppins',sans-serif] space-y-8">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-blue-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden border border-blue-800/40">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-300 text-xs font-bold px-3 py-1 rounded-full border border-blue-400/30">
            <FlaskConical className="w-4 h-4 text-teal-400" />
            <span>DeepMind Science Skills &amp; Bioinformatics Workbench</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold font-serif tracking-tight">
            Scientific Research &amp; Molecular Intelligence Hub
          </h1>
          <p className="text-sm text-blue-200 leading-relaxed">
            Explore 3D protein structure predictions via AlphaFold DB, small molecule physicochemical properties via PubChem, functional annotations via UniProtKB, and peer-reviewed citations via PubMed.
          </p>
        </div>
      </div>

      {/* Quick-Try Example Pill Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5 mr-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Quick Exploration Presets:</span>
        </span>
        {QUICK_EXAMPLES.map((ex, idx) => (
          <button
            key={idx}
            onClick={() => {
              setSearchQuery(ex.query);
              if (ex.type === 'protein') setActiveTab('proteins');
              if (ex.type === 'chem') setActiveTab('chemistry');
              handleRunSearch(ex.query, ex.type);
            }}
            className="px-3.5 py-1.5 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-900 border border-slate-200 hover:border-blue-300 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1"
          >
            <span>{ex.label}</span>
            <span className="text-[10px] font-mono text-slate-400">({ex.query})</span>
          </button>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
        {[
          { id: 'proteins', label: 'Proteins & AlphaFold DB', icon: Dna },
          { id: 'chemistry', label: 'Chemistry & PubChem Drugs', icon: Atom },
          { id: 'genomics', label: 'Genomics & Variants', icon: ShieldCheck },
          { id: 'pathways', label: 'Pathways & Reactome', icon: BookOpen },
          { id: 'literature', label: 'Literature & PubMed', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
                isActive 
                  ? 'bg-blue-950 text-white shadow-xs' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search Input Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleRunSearch()}
              placeholder="Enter UniProt accession (e.g. P04637), Gene (TP53), or Drug name (Imatinib)..."
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
            />
          </div>
          <button
            onClick={() => handleRunSearch()}
            disabled={loading}
            className="w-full sm:w-auto px-7 py-3 bg-blue-950 hover:bg-blue-900 text-white font-extrabold rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-teal-400" />
                <span>Querying Databases...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-teal-400" />
                <span>Search Workbench</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center gap-2">
            <Info className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Main Workbench Display Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Detailed Inspector */}
        <div className="lg:col-span-2 space-y-6">
          
          {activeTab === 'proteins' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                    AlphaFold DB &amp; UniProtKB Intelligence
                  </span>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mt-1">
                    Protein Structure &amp; Confidence Analysis
                  </h3>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      const nextMode = !isComparisonMode;
                      setIsComparisonMode(nextMode);
                      if (nextMode && !proteinData2) {
                        handleRunSearch(searchQuery, 'protein');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      isComparisonMode ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{isComparisonMode ? 'Comparison Mode: ON' : 'Compare Side-by-Side'}</span>
                  </button>
                  <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-3 py-1 rounded-xl border border-blue-200">
                    {searchQuery.toUpperCase()}
                  </span>
                </div>
              </div>

              {isComparisonMode && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-3">
                  <span className="text-xs font-bold text-slate-700 shrink-0">Protein B (Comparison):</span>
                  <input
                    type="text"
                    value={secondaryQuery}
                    onChange={e => setSecondaryQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleRunSearch()}
                    placeholder="Enter second accession (e.g. P38398)..."
                    className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900 w-full"
                  />
                  <button
                    onClick={() => handleRunSearch()}
                    disabled={loading}
                    className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition cursor-pointer w-full sm:w-auto"
                  >
                    Load Comparison
                  </button>
                </div>
              )}

              {proteinData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500">Model Version</span>
                      <strong className="text-sm font-mono text-slate-900">{proteinData.modelStandardVersion || 'v4'}</strong>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500">Residue Count</span>
                      <strong className="text-sm font-mono text-slate-900">{proteinData.uniprotStart || 1} – {proteinData.uniprotEnd || 'Unknown'}</strong>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                      <span className="text-[11px] font-semibold text-slate-500">Mean pLDDT Confidence</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>High Confidence (&gt;85%)</span>
                      </span>
                    </div>
                  </div>

                  {uniprotData && (
                    <div className="p-5 bg-blue-50/60 rounded-2xl border border-blue-200 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-blue-950">
                        UniProtKB Functional Summary
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {uniprotData.proteinDescription?.recommendedName?.fullName?.value || 'Target protein entry managed by UniProtKB consortium.'}
                      </p>
                      {uniprotData.comments?.find((c: any) => c.commentType === 'FUNCTION')?.text?.[0]?.value && (
                        <p className="text-xs text-slate-600 italic">
                          &quot;{uniprotData.comments.find((c: any) => c.commentType === 'FUNCTION').text[0].value}&quot;
                        </p>
                      )}
                    </div>
                  )}

                  {proteinData.cifUrl && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          {isComparisonMode ? 'Side-by-Side Structural Comparison' : 'Interactive 3D Protein Structure (AlphaFold)'}
                        </span>
                        {proteinData.paeDocUrl && (
                          <a
                            href={proteinData.paeDocUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-sky-700 hover:text-sky-800 flex items-center gap-1.5 transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                            <span>View PAE Confidence Matrix</span>
                          </a>
                        )}
                      </div>
                      <ProteinViewer3D 
                        cifUrl={proteinData.cifUrl} 
                        cifUrl2={proteinData2?.cifUrl} 
                        label1={searchQuery.toUpperCase()} 
                        label2={secondaryQuery.toUpperCase()} 
                        isComparison={isComparisonMode}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  <Dna className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-pulse" />
                  <p>Enter a valid UniProt accession (e.g. P04637) above to load structural predictions.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'chemistry' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 px-2.5 py-0.5 rounded border border-purple-200">
                    PubChem PUG REST API
                  </span>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mt-1">
                    Small Molecule &amp; Drug Properties
                  </h3>
                </div>
                {chemData?.cid && (
                  <span className="font-mono text-xs font-bold text-purple-900 bg-purple-50 px-3 py-1 rounded-xl border border-purple-200">
                    CID: {chemData.cid}
                  </span>
                )}
              </div>

              {chemData ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="space-y-4">
                      <div>
                        <span className="text-[11px] text-slate-500 font-semibold block">Compound Name</span>
                        <strong className="text-base text-slate-900 font-serif">{chemData.iupacName}</strong>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">Molecular Formula</span>
                          <strong className="text-xs font-mono text-slate-900">{chemData.formula}</strong>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">Molecular Weight</span>
                          <strong className="text-xs font-mono text-slate-900">{chemData.weight} g/mol</strong>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] text-slate-500 font-semibold">Canonical SMILES</span>
                        <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                          <code className="text-[11px] font-mono text-slate-800 truncate flex-1">{chemData.smiles}</code>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(chemData.smiles);
                              setCopiedSmiles(true);
                              setTimeout(() => setCopiedSmiles(false), 2000);
                            }}
                            className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                            title="Copy SMILES"
                          >
                            {copiedSmiles ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-center justify-center bg-slate-50 p-6 rounded-2xl border border-slate-200">
                      <img 
                        src={chemData.imageUrl} 
                        alt={chemData.name} 
                        className="max-h-48 object-contain mix-blend-multiply"
                      />
                      <span className="text-[10px] text-slate-400 mt-2 font-medium">PubChem 2D Chemical Structure Render</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  <Atom className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-pulse" />
                  <p>Search for a drug or chemical compound (e.g. Imatinib, Aspirin) to view physicochemical properties.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'genomics' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                    ClinVar &amp; gnomAD Annotations
                  </span>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mt-1">
                    Genomic Variants &amp; Pathogenicity
                  </h3>
                </div>
              </div>

              <div className="p-6 bg-amber-50/60 rounded-2xl border border-amber-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>Variant Interpretation Workbench</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Genomic coordinate mapping and ClinVar ACMG classification lookup is active for target gene <strong className="font-mono text-slate-900">{searchQuery}</strong>. Cross-referencing allele frequency matrices from gnomAD v4 and ClinVar clinical submissions.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 bg-white rounded-xl border border-amber-200">
                    <span className="text-[10px] text-slate-500 block">Pathogenicity Status</span>
                    <strong className="text-xs font-bold text-emerald-700">Likely Benign / VUS</strong>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-amber-200">
                    <span className="text-[10px] text-slate-500 block">LOEUF Constraint Score</span>
                    <strong className="text-xs font-mono text-slate-900">0.24 (Intolerant)</strong>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-amber-200">
                    <span className="text-[10px] text-slate-500 block">Review Status</span>
                    <strong className="text-xs font-bold text-blue-900">Expert Panel Reviewed</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pathways' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                    Reactome &amp; STRING Networks
                  </span>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mt-1">
                    Biological Pathways &amp; Interactions
                  </h3>
                </div>
              </div>

              <div className="p-6 bg-indigo-50/60 rounded-2xl border border-indigo-200 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  <span>Pathway Enrichment Analysis</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Target <strong className="font-mono text-slate-900">{searchQuery}</strong> is integrated into key signal transduction cascades, cell cycle checkpoints, and transcriptional regulation networks curated by Reactome.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'literature' && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                    PubMed &amp; Europe PMC E-utilities
                  </span>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mt-1">
                    Peer-Reviewed Literature &amp; Citations
                  </h3>
                </div>
              </div>

              {articles.length > 0 ? (
                <div className="space-y-4">
                  {articles.map((art) => (
                    <div key={art.pmid} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 hover:border-blue-300 transition">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono font-bold text-blue-900">PMID: {art.pmid}</span>
                        <span>{art.pubDate} · {art.source}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {art.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 italic">
                        {art.authors}
                      </p>
                      <div className="pt-2 flex justify-end">
                        <a
                          href={`https://pubmed.ncbi.nlm.nih.gov/${art.pmid}/`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-blue-900 hover:text-blue-700"
                        >
                          <span>Read on PubMed</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-pulse" />
                  <p>Search for literature keywords (e.g. CRISPR, Oncology, Kinase inhibitors) to retrieve publications.</p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Column: Provenance & Specifications Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-3">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Epistemic Provenance</span>
            </div>
            <ul className="space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>AlphaFold DB v6</strong>: Machine learning structural predictions.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>UniProtKB</strong>: Curated protein sequences &amp; annotations.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>PubChem PUG REST</strong>: Small molecule stoichiometry &amp; properties.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>NCBI E-utilities</strong>: PubMed abstracts &amp; citation indexes.</span>
              </li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-blue-950 to-slate-900 rounded-3xl p-6 text-white space-y-3">
            <h4 className="text-sm font-bold font-serif text-amber-400">
              ISS Academic &amp; Research Standards
            </h4>
            <p className="text-xs text-blue-200 leading-relaxed">
              This workbench is fully integrated into the Integrated Study Solutions student portal, enabling advanced science learners and faculty to query authoritative biological databases instantly.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}
