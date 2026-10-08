# Implementation Plan - Client-Side Image Compression & Performance Optimization

To make the platform lightning fast and ensure application submission completes well within 10 seconds, we will implement client-side image compression and resizing before uploading files to Firebase Storage. Large base64 images/scans uploaded by candidates can be several megabytes; compressing them into optimized JPEGs (e.g., max width 1200px, 80% quality) reduces payload sizes by 80-90%, drastically accelerating storage upload speeds and network transfer.

## Proposed Changes

### 1. Image Compression Utility (`src/utils/imageCompressor.ts`)
- Create a helper utility that takes a base64 data URL or File object, draws it onto an HTML Canvas scaled down to a maximum dimension (e.g., 1200px width/height), and exports it as a compressed JPEG data URL (quality `0.8`).
- Skip compression for non-image files (like PDFs).

### 2. Update `applicantService.ts`
- Integrate `compressImageBase64` into `uploadBase64IfNeeded` so any photo or document uploaded is automatically compressed and optimized before hitting Firebase Storage.

### 3. Verification
- Test compile and lint to ensure zero TypeScript errors.
