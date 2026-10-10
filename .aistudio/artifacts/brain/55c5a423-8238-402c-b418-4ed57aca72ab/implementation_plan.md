# Implementation Plan: Science & Bioinformatics Research Workbench

Integrate a comprehensive **Science & Bioinformatics Research Workbench** (powered by DeepMind Science Skills) into the Integrated Study Solutions (ISS) web application as a dedicated portal tab and research hub.

## User Preferences & Requirements
- **Integration Location**: Dedicated research workbench tab in the candidate/student portal as well as a public research exploration page.
- **Scientific Domains**: All domains featured (Proteins & Structures, Chemistry & Drugs, Genomics & Variants, Pathways & Networks, Literature & Trials, Molecular 3D Viewer).

---

## 1. Overview & Architecture

- **What We Are Building**: An interactive scientific workbench component (`src/components/science/ScienceResearchWorkbench.tsx`) and portal tab (`/portal/science` or embedded within `ApplicantDashboard.tsx` and `StudentDashboard.tsx`).
- **Core Modules**:
  1. **Quick-Try Example Pill Bar**: Pre-loaded queries (`TP53`, `BRCA1`, `EGFR`, `Imatinib`, `P04637`) for instant exploration.
  2. **Proteins & AlphaFold DB Explorer**: Fetch protein structure predictions, pLDDT confidence metrics, and UniProt functional annotations.
  3. **Chemistry & PubChem Scout**: Query chemical structures, SMILES, and physicochemical properties.
  4. **Genomics & ClinVar Explorer**: Search genetic variants and clinical significance.
  5. **Pathways & Reactome / STRING Analyzer**: Explore biological pathways and protein interaction networks.
  6. **Literature & PubMed Search**: Search peer-reviewed citations and abstracts.

---

## 2. Proposed Changes

### New Components & Services
1. **`src/services/scienceService.ts`**:
   - Unified API wrapper for AlphaFold DB API (`https://alphafold.ebi.ac.uk/api/prediction/`), UniProt REST API, PubChem PUG REST API (`https://pubchem.ncbi.nlm.nih.gov/rest/pug/`), Reactome, and PubMed E-utilities with `fetchWithRetry` error handling.
2. **`src/components/science/ScienceResearchWorkbench.tsx`**:
   - Multi-tab scientific workbench UI following the publication-grade light palette (`#F8FAFC`, `#1A73E8`, `#0D9488`, monospace accessions).
3. **Portal & Navigation Integration**:
   - Add a "Science & Research" tab to `ApplicantDashboard.tsx`, `StudentDashboard.tsx`, and main navigation routes.

---

## 3. Verification Plan

- **Automated Compilation**: Run `compile_applet` and `lint_applet` to ensure zero TypeScript errors.
- **Manual Verification**:
  - Test pre-loaded example chips (`TP53`, `Imatinib`, etc.).
  - Verify live API queries to AlphaFold DB, PubChem, and UniProt.
  - Verify tab switching and responsive layout.
