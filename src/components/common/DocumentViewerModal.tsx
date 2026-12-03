import React, { useEffect, useState } from 'react';
import { auth } from '../../firebase';
import { parseCloudinaryAsset } from '../../services/cloudinaryUploadService';
import { 
  X, ZoomIn, ZoomOut, RotateCw, Download, Printer, 
  Maximize2, Minimize2, FileText, ExternalLink, Image as ImageIcon 
} from 'lucide-react';

export interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentTitle: string;
  documentUrl?: string; // base64, URL, or private Cloudinary metadata
  applicationId?: string;
  workspaceApplicationId?: string;
  scholarshipRegistrationId?: string;
  scholarshipApplicationId?: string;
  documentField?: string;
  applicantName?: string;
  applicantCnic?: string;
  documentDate?: string;
}

export default function DocumentViewerModal({
  isOpen,
  onClose,
  documentTitle,
  documentUrl,
  applicationId,
  workspaceApplicationId,
  scholarshipRegistrationId,
  scholarshipApplicationId,
  documentField,
  applicantName,
  applicantCnic,
  documentDate
}: DocumentViewerModalProps) {
  const [zoom, setZoom] = useState<number>(100);
  const [rotation, setRotation] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [resolvedDocumentUrl, setResolvedDocumentUrl] = useState<string>('');
  const [accessError, setAccessError] = useState<string>('');
  const [isResolving, setIsResolving] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setAccessError('');
    setResolvedDocumentUrl('');
    if (!isOpen || !documentUrl) return () => { active = false; };
    const asset = parseCloudinaryAsset(documentUrl);
    if (!asset) {
      setResolvedDocumentUrl(documentUrl);
      return () => { active = false; };
    }
    const resolve = async () => {
      const user = auth.currentUser;
      if (!user || (!applicationId && !workspaceApplicationId && !scholarshipRegistrationId && !scholarshipApplicationId && user.uid !== asset.ownerUid)) {
        if (active) setAccessError('Sign in with the account that uploaded this document to view it.');
        return;
      }
      setIsResolving(true);
      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/cloudinary/access', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(documentField && (applicationId || workspaceApplicationId || scholarshipRegistrationId) ? (workspaceApplicationId ? { workspaceApplicationId, field: documentField } : applicationId ? { applicationId, field: documentField } : { scholarshipRegistrationId, field: documentField }) : { asset }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to open this private document.');
        if (active) setResolvedDocumentUrl(String(result.url || ''));
      } catch (error) {
        if (active) setAccessError(error instanceof Error ? error.message : 'Unable to open this document.');
      } finally {
        if (active) setIsResolving(false);
      }
    };
    void resolve();
    return () => { active = false; };
  }, [isOpen, documentUrl, applicationId, workspaceApplicationId, scholarshipRegistrationId, scholarshipApplicationId, documentField]);

  if (!isOpen || !documentUrl) return null;

  const storedAsset = parseCloudinaryAsset(documentUrl);
  const isPdf = storedAsset?.format.toLowerCase() === 'pdf' || resolvedDocumentUrl.startsWith('data:application/pdf') || resolvedDocumentUrl.toLowerCase().includes('.pdf');

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 250));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));
  const handleResetZoom = () => {
    setZoom(100);
    setRotation(0);
  };
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);

  // Trigger file download
  const handleDownload = () => {
    try {
      const sanitizedName = (applicantName || 'Applicant').replace(/[^a-zA-Z0-9_-]/g, '_');
      const sanitizedTitle = documentTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
      const ext = isPdf ? 'pdf' : (resolvedDocumentUrl.startsWith('data:image/png') || resolvedDocumentUrl.toLowerCase().includes('.png') ? 'png' : 'jpg');
      const fileName = `${sanitizedName}_${sanitizedTitle}.${ext}`;

      const link = document.createElement('a');
      link.href = resolvedDocumentUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to trigger download:', err);
      window.open(resolvedDocumentUrl, '_blank');
    }
  };

  // Trigger print document in isolated printable iframe or window
  const handlePrint = () => {
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        window.print();
        return;
      }

      if (isPdf) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>${documentTitle} - ${applicantName || 'Applicant'}</title>
          </head>
          <body style="margin:0;padding:0;">
            <iframe src="${resolvedDocumentUrl}" width="100%" height="100%" style="border:none;min-height:100vh;"></iframe>
            <script>
              window.onload = function() {
                setTimeout(function() { window.print(); }, 500);
              };
            </script>
          </body>
          </html>
        `);
      } else {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>${documentTitle} - ${applicantName || 'Applicant'}</title>
            <style>
              @page { size: auto; margin: 10mm; }
              body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; color: #0f172a; }
              .header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; text-align: left; }
              .title { font-size: 18px; font-weight: 800; text-transform: uppercase; }
              .meta { font-size: 11px; color: #475569; }
              .doc-container { display: flex; justify-content: center; align-items: center; margin-top: 15px; }
              img { max-width: 95%; max-height: 85vh; object-fit: contain; border: 1px solid #cbd5e1; border-radius: 4px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
              .footer { margin-top: 25px; font-size: 10px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 8px; }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <div class="title">${documentTitle}</div>
                <div class="meta">Candidate: <strong>${applicantName || 'Verified Scholar'}</strong> ${applicantCnic ? `· CNIC: ${applicantCnic}` : ''}</div>
              </div>
              <div class="meta" style="text-align: right;">
                <div>Integrated Study Solutions</div>
                <div>Printed: ${new Date().toLocaleDateString()}</div>
              </div>
            </div>
            <div class="doc-container">
              <img src="${resolvedDocumentUrl}" alt="${documentTitle}" />
            </div>
            <div class="footer">
              Official Admissions &amp; Verification Repository • Charsadda Campus
            </div>
            <script>
              window.onload = function() {
                setTimeout(function() { window.print(); }, 400);
              };
            </script>
          </body>
          </html>
        `);
      }
      printWindow.document.close();
    } catch (err) {
      console.error('Print preview error:', err);
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 font-['Poppins',sans-serif] animate-in fade-in duration-200">
      <div className={`bg-slate-900 border border-slate-800 rounded-3xl flex flex-col shadow-2xl transition-all duration-200 overflow-hidden ${
        isFullscreen ? 'w-full h-full rounded-none' : 'max-w-5xl w-full max-h-[92vh] h-[85vh]'
      }`}>
        
        {isResolving || accessError || !resolvedDocumentUrl ? (
          <div className="flex-1 flex items-center justify-center p-8 text-center text-white">
            <div className="max-w-md space-y-3">
              {isResolving ? <div className="text-sm text-slate-300">Securely opening private document…</div> : <div className="text-sm text-amber-200">{accessError || 'Preparing secure document preview…'}</div>}
              <button onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-700 text-white text-sm">Close</button>
            </div>
          </div>
        ) : <>
        {/* Top Header Bar */}
        <div className="p-4 sm:px-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-900/60 border border-blue-700/50 flex items-center justify-center text-blue-300 shrink-0">
              {isPdf ? <FileText className="w-5 h-5" /> : <ImageIcon className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {documentTitle}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0 uppercase">
                  {isPdf ? 'PDF Document' : 'Original Image Scan'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Candidate: <strong className="text-slate-200">{applicantName || 'Applicant'}</strong>
                {applicantCnic && <> · CNIC: <span className="font-mono text-slate-300">{applicantCnic}</span></>}
                {documentDate && <> · Uploaded: {documentDate}</>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Download */}
            <button
              onClick={handleDownload}
              className="p-2 sm:px-3 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-slate-700 shadow-xs"
              title="Download original file"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Download</span>
            </button>

            {/* Print */}
            <button
              onClick={handlePrint}
              className="p-2 sm:px-3 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-slate-700 shadow-xs"
              title="Print document preview"
            >
              <Printer className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Print</span>
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={() => setIsFullscreen(prev => !prev)}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer ml-1"
              title="Close Viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Toolbar for image controls (zoom, rotate) */}
        {!isPdf && (
          <div className="bg-slate-950/70 border-b border-slate-800/80 px-4 py-2 flex items-center justify-between text-xs text-slate-400 shrink-0">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="p-1.5 hover:bg-slate-800 disabled:opacity-40 text-slate-300 rounded-lg transition cursor-pointer flex items-center gap-1"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] text-slate-300 px-2 py-0.5 bg-slate-800 rounded min-w-[50px] text-center">
                {zoom}%
              </span>
              <button
                onClick={handleZoomIn}
                disabled={zoom >= 250}
                className="p-1.5 hover:bg-slate-800 disabled:opacity-40 text-slate-300 rounded-lg transition cursor-pointer flex items-center gap-1"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleResetZoom}
                className="px-2 py-1 hover:bg-slate-800 text-slate-300 rounded-lg transition cursor-pointer text-[11px] font-semibold"
                title="Reset Zoom to 100%"
              >
                Reset
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRotate}
                className="p-1.5 hover:bg-slate-800 text-slate-300 rounded-lg transition cursor-pointer flex items-center gap-1.5 text-[11px] font-semibold"
                title="Rotate 90 degrees clockwise"
              >
                <RotateCw className="w-3.5 h-3.5 text-slate-400" />
                <span>Rotate ({rotation}°)</span>
              </button>
            </div>
          </div>
        )}

        {/* Document Display Canvas */}
        <div className="flex-1 overflow-auto bg-slate-950/90 flex items-center justify-center p-4 relative select-none">
          {isPdf ? (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <iframe
                src={resolvedDocumentUrl}
                title={documentTitle}
                className="w-full h-full rounded-xl bg-white border border-slate-800"
              />
              <div className="mt-2 text-center text-xs text-slate-400">
                <span>If the PDF preview doesn't load automatically, </span>
                <button
                  onClick={handleDownload}
                  className="text-amber-400 underline font-semibold cursor-pointer"
                >
                  click here to download or open directly
                </button>.
              </div>
            </div>
          ) : (
            <div 
              className="transition-transform duration-150 ease-out flex items-center justify-center"
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: 'center center'
              }}
            >
              <img
                src={resolvedDocumentUrl}
                alt={documentTitle}
                className="max-h-[70vh] max-w-[85vw] object-contain rounded-xl border border-slate-700 shadow-2xl bg-slate-900"
              />
            </div>
          )}
        </div>

        {/* Footer info strip */}
        <div className="bg-slate-950 border-t border-slate-800 px-6 py-2.5 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <div>
            Admissions Board Verification Desk • ISS Charsadda
          </div>
          <div className="flex items-center gap-3">
            <span>Scroll to navigate document</span>
            <button
              onClick={handleDownload}
              className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer flex items-center gap-1"
            >
              <span>Download File</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>

        </>}
      </div>
    </div>
  );
}
