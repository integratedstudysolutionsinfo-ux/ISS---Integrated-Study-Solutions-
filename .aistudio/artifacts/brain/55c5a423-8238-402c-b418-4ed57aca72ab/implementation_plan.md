# Implementation Plan - Unified Normalization & Exact Targeted Verification

We will redesign and implement the verification engine inside `UniversalTrustVerifier.tsx` to replace loose client-side array filtering with a strict **Data Normalization Layer** and **Targeted Firestore Queries**. This ensures 100% accurate results matching, avoids document cross-contamination, and resolves CNIC/Roll Number lookup failures.

---

### 📋 Phase 1: Strict Targeted Querying
Instead of fetching full Firestore collections into memory with `getDocs` and using loose `.find()` match functions (which cause CNIC/Roll number mismatches and slow performance), we will run targeted index queries.

1. **Input Normalization**:
   * Normalize search query inputs:
     * **CNICs**: Stripped of dashes and whitespaces (e.g., `1730112345671`) for index matching.
     * **Identifiers**: Standardized to uppercase, trimmed.
2. **Category Isolation & Strict `where` Queries**:
   * Use targeted Firestore queries (`query(collection, where(field, '==', value))`) on specific fields corresponding to the active category tab.
   * If searching a CNIC, query *only* the `cnic` or `studentCnic` fields.
   * If searching a Roll Number, query *only* the `rollNo` or `studentRollNo` fields.
   * If searching an Invoice/Pass Number, query *only* the respective unique sequence keys.

---

### 🔄 Phase 2: Unified Data Normalization Layer
We will define a single, pure normalization function `normalizeDocument(category, data, docId)` that maps the raw fields of any verified collection document to the standard `DynamicVerifiedRecord` interface:

```typescript
export interface DynamicVerifiedRecord {
  category: CredentialCategory;
  type: string;
  title: string;
  subtitle: string;
  recipientName: string;
  fatherName?: string;
  cnic?: string;
  identifier: string;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'BLOCKED_PENDING' | 'VERIFIED' | 'PAID' | 'PARTIALLY_PAID' | 'UNPAID';
  issuedAt?: string;
  details: Record<string, any>;
}
```

This maps fields exactly and uniformly, preventing empty or missing database values from rendering random fallback values.

---

### 🧪 Phase 3: Verification & Safeguards
1. **No-Collision Matching**: Ensure query matches are clean and isolated.
2. **Simulation Data Verification**: Verify all mock data matching routes conform to the exact same schema.
3. **Pristine Build**: Compile and lint after implementing.
