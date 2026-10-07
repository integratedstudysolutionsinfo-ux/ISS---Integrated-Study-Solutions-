import React, { useState, useRef } from 'react';
import { 
  FileText, Image as ImageIcon, Download, Printer, Eye, X, 
  Upload, Paperclip, ExternalLink, CheckCircle2, AlertCircle,
  File, ZoomIn, ZoomOut, RotateCcw, Link2, Check
} from 'lucide-react';
import { DocketAttachment } from '../../types/communication';

export function normalizeAttachment(att: string | DocketAttachment, index: number = 0): DocketAttachment {
  if (typeof att === 'string') {
    const isBase64 = att.startsWith('data:');
    let name = `Document_${index + 1}`;
    let type = 'application/octet-stream';

    if (isBase64) {
      const mimeMatch = att.match(/^data:([^;]+);/);
      if (mimeMatch) {
        type = mimeMatch[1];
        if (type.includes('pdf')) name = `Document_${index + 1}.pdf`;
        else if (type.includes('png')) name = `Image_${index + 1}.png`;
        else if (type.includes('jpeg') || type.includes('jpg')) name = `Image_${index + 1}.jpg`;
      }
    } else {
      try {
        const urlObj = new URL(att);
        const pathParts = urlObj.pathname.split('/');
        const last = pathParts[pathParts.length - 1];
        if (last && last.length < 50) name = decodeURIComponent(last);
      } catch {
        name = `External_Doc_${index + 1}`;
      }
    }

    return {
      name,
      url: att,
      type,
      size: 'Document'
    };
  }

  return {
    ...att,
    name: att.name || `Document_${index + 1}`,
    type: att.type || 'application/octet-stream',
    size: att.size || 'Attached'
  };
}

export function downloadAttachment(attachment: DocketAttachment | string, fallbackName?: string) {
  const normalized = normalizeAttachment(attachment);
  const name = normalized.name || fallbackName || 'docket_attachment';

  try {
    const link = document.createElement('a');
    link.href = normalized.url;
    link.download = name;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error('Download error:', err);
  }
}

export function printAttachment(attachment: DocketAttachment | string, docketNumber?: string) {
  const normalized = normalizeAttachment(attachment);
  const isImage = normalized.type?.includes('image') || normalized.url.startsWith('data:image/');
  const isPdf = normalized.type?.includes('pdf') || normalized.url.startsWith('data:application/pdf');

  // Create an invisible iframe for clean print without blocked popups
  const existingFrame = document.getElementById('docket-print-iframe');
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'docket-print-iframe';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  const docTitle = `${normalized.name} — ${docketNumber || 'ISS Official Docket'}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${docTitle}</title>
      <style>
        @page { size: auto; margin: 15mm; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
          margin: 0;
          color: #0f172a;
          background: #ffffff;
        }
        .header {
          border-bottom: 2px solid #0f172a;
          padding-bottom: 12px;
          margin-bottom: 24px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .institution {
          font-size: 16px;
          font-weight: 800;
          letter-spacing: 0.05em;
          color: #0f172a;
          text-transform: uppercase;
        }
        .subtitle {
          font-size: 12px;
          color: #475569;
          margin-top: 3px;
        }
        .docket-box {
          text-align: right;
        }
        .docket-no {
          font-family: monospace;
          font-size: 13px;
          font-weight: 700;
          color: #1e3a8a;
          background: #eff6ff;
          padding: 4px 8px;
          border-radius: 4px;
          border: 1px solid #bfdbfe;
        }
        .date {
          font-size: 10px;
          color: #64748b;
          margin-top: 4px;
        }
        .content {
          text-align: center;
          margin: 20px 0;
        }
        img {
          max-width: 100%;
          height: auto;
          max-height: 84vh;
          object-fit: contain;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
        }
        iframe {
          width: 100%;
          height: 84vh;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
        }
        .doc-link-card {
          padding: 24px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          text-align: left;
          background: #f8fafc;
        }
        .footer {
          margin-top: 32px;
          padding-top: 10px;
          border-top: 1px dashed #cbd5e1;
          font-size: 10px;
          color: #64748b;
          display: flex;
          justify-content: space-between;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="institution">INTEGRATED STUDY SOLUTIONS (ISS)</div>
          <div class="subtitle">Official Document Docket Attachment: <strong>${normalized.name}</strong></div>
        </div>
        <div class="docket-box">
          <div class="docket-no">${docketNumber || 'OFFICIAL ATTACHMENT'}</div>
          <div class="date">Printed: ${new Date().toLocaleString()}</div>
        </div>
      </div>
      <div class="content">
        ${isImage 
          ? `<img src="${normalized.url}" alt="${normalized.name}" />`
          : isPdf 
          ? `<iframe src="${normalized.url}"></iframe>`
          : `<div class="doc-link-card">
               <h3 style="margin-top:0; color:#0f172a;">${normalized.name}</h3>
               <p style="color:#475569; font-size:12px;">Resource Link: <a href="${normalized.url}">${normalized.url}</a></p>
               <p style="color:#64748b; font-size:11px;">Attached to institutional docket record for verified review.</p>
             </div>`
        }
      </div>
      <div class="footer">
        <span>Integrated Study Solutions — Verified Administrative Record</span>
        <span>Confidential &amp; Official Institutional Docket Document</span>
      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (e) {
      console.warn('Iframe print error, calling window.print()', e);
      window.print();
    }
  }, 450);
}

/**
 * Image compressor to ensure attachments fit comfortably in Firestore
 */
async function compressImageFile(file: File): Promise<{ name: string; url: string; type: string; size: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            name: file.name,
            url: e.target?.result as string,
            type: file.type || 'image/jpeg',
            size: `${(file.size / 1024).toFixed(0)} KB`
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.82);
        const approxSizeKb = Math.round((compressedBase64.length * 3) / 4 / 1024);

        resolve({
          name: file.name,
          url: compressedBase64,
          type: 'image/jpeg',
          size: `${approxSizeKb} KB`
        });
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function readFileAsBase64(file: File): Promise<{ name: string; url: string; type: string; size: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      resolve({
        name: file.name,
        url: e.target?.result as string,
        type: file.type || 'application/octet-stream',
        size: `${(file.size / 1024).toFixed(0)} KB`
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 1. DocketAttachmentUploader Component
 * Allows uploading multiple documents (PDF, images, Word, text) or external links
 */
export function DocketAttachmentUploader({
  attachments,
  onChange,
  maxFiles = 6,
  label = 'Attach Supporting Documents'
}: {
  attachments: DocketAttachment[];
  onChange: (attachments: DocketAttachment[]) => void;
  maxFiles?: number;
  label?: string;
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [externalUrlInput, setExternalUrlInput] = useState('');
  const [externalNameInput, setExternalNameInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setErrorMessage(null);

    if (attachments.length + files.length > maxFiles) {
      setErrorMessage(`Maximum limit reached: You can attach up to ${maxFiles} documents per docket.`);
      return;
    }

    setIsProcessing(true);
    const newAttachments: DocketAttachment[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        if (file.type.startsWith('image/')) {
          const compressed = await compressImageFile(file);
          newAttachments.push(compressed);
        } else if (file.type.includes('pdf')) {
          if (file.size > 900 * 1024) {
            setErrorMessage(`PDF "${file.name}" exceeds 900KB. For larger files, please attach via Google Drive / Cloud link below.`);
            continue;
          }
          const pdfData = await readFileAsBase64(file);
          newAttachments.push(pdfData);
        } else {
          // Documents / text files
          if (file.size > 600 * 1024) {
            setErrorMessage(`File "${file.name}" is over 600KB. Please compress or link via Cloud URL.`);
            continue;
          }
          const docData = await readFileAsBase64(file);
          newAttachments.push(docData);
        }
      }

      if (newAttachments.length > 0) {
        onChange([...attachments, ...newAttachments]);
      }
    } catch (err: any) {
      console.error('File read error:', err);
      setErrorMessage('Failed to read one or more files. Please try again.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddExternalUrl = () => {
    if (!externalUrlInput.trim()) return;
    try {
      new URL(externalUrlInput.trim());
      const customName = externalNameInput.trim() || `Supporting Document ${attachments.length + 1}`;
      const newAtt: DocketAttachment = {
        name: customName,
        url: externalUrlInput.trim(),
        type: 'text/url',
        size: 'Cloud Link'
      };
      onChange([...attachments, newAtt]);
      setExternalUrlInput('');
      setExternalNameInput('');
      setShowUrlInput(false);
      setErrorMessage(null);
    } catch {
      setErrorMessage('Please enter a valid URL (including https://).');
    }
  };

  const handleRemove = (index: number) => {
    onChange(attachments.filter((_, i) => i !== index));
    setErrorMessage(null);
  };

  return (
    <div className="space-y-3 font-['Poppins',sans-serif]">
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          {label} ({attachments.length}/{maxFiles})
        </label>
        <button
          type="button"
          onClick={() => {
            setShowUrlInput(!showUrlInput);
            setErrorMessage(null);
          }}
          className="text-[11px] font-semibold text-blue-900 hover:text-blue-950 flex items-center gap-1 cursor-pointer transition"
        >
          <Link2 className="w-3.5 h-3.5 text-blue-700" />
          <span>{showUrlInput ? 'Hide Cloud Link Input' : '+ Add Cloud / Drive Link'}</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setErrorMessage(null)} 
            className="text-rose-500 hover:text-rose-700 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Drag & Drop / File Picker Area */}
      <div 
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-300 hover:border-blue-900 bg-slate-50 hover:bg-blue-50/40 rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all group"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.doc,.docx,.txt"
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />
        <div className="w-10 h-10 rounded-xl bg-blue-100 group-hover:bg-blue-900 group-hover:text-white text-blue-900 flex items-center justify-center mx-auto transition-colors">
          <Upload className="w-5 h-5" />
        </div>
        <p className="text-xs font-bold text-slate-800 mt-2">
          Click to upload multiple documents or drag &amp; drop
        </p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Attach PDFs, fee vouchers, photos, certificates, or formal petitions. (Multiple files supported)
        </p>
      </div>

      {/* Optional URL Input */}
      {showUrlInput && (
        <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 space-y-2 animate-in fade-in duration-150">
          <div className="text-[11px] font-bold text-slate-700">Add External / Cloud Storage Link:</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Document Name (e.g. Medical Certificate, Fee Slip)"
              value={externalNameInput}
              onChange={(e) => setExternalNameInput(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-blue-900"
            />
            <input
              type="url"
              placeholder="https://drive.google.com/... or cloud document URL"
              value={externalUrlInput}
              onChange={(e) => setExternalUrlInput(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-blue-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddExternalUrl}
              className="px-4 py-1.5 bg-blue-900 text-white rounded-lg text-xs font-bold hover:bg-blue-800 transition cursor-pointer"
            >
              Attach Link
            </button>
          </div>
        </div>
      )}

      {/* Staged Attachments Badges */}
      {attachments.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          {attachments.map((att, idx) => (
            <div 
              key={idx}
              className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs text-xs"
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  att.type?.includes('image') ? 'bg-emerald-50 text-emerald-700' :
                  att.type?.includes('pdf') ? 'bg-rose-50 text-rose-700' :
                  'bg-blue-50 text-blue-900'
                }`}>
                  {att.type?.includes('image') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate text-xs" title={att.name}>
                    {att.name}
                  </p>
                  <p className="text-[10px] text-slate-500">{att.size || 'Document'}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer shrink-0"
                title="Remove attachment"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {isProcessing && (
        <div className="flex items-center gap-2 text-xs text-blue-900 font-semibold pt-1">
          <div className="w-3.5 h-3.5 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" />
          <span>Processing and optimizing documents...</span>
        </div>
      )}
    </div>
  );
}

/**
 * 2. DocketAttachmentList Component (Receiver View, Download, Print)
 */
export function DocketAttachmentList({
  attachments,
  docketNumber
}: {
  attachments?: (string | DocketAttachment)[];
  docketNumber?: string;
}) {
  const [previewItem, setPreviewItem] = useState<DocketAttachment | null>(null);

  if (!attachments || attachments.length === 0) {
    return (
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 italic flex items-center gap-2">
        <Paperclip className="w-3.5 h-3.5 text-slate-400" />
        <span>No documents attached to this docket memo.</span>
      </div>
    );
  }

  const normalizedList = attachments.map((att, i) => normalizeAttachment(att, i));

  return (
    <div className="space-y-3 font-['Poppins',sans-serif]">
      <div className="flex items-center justify-between">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
          <Paperclip className="w-3.5 h-3.5 text-blue-900" />
          <span>Attached Documents ({normalizedList.length})</span>
        </h5>
        <span className="text-[10px] text-slate-400 font-medium">
          View, Download &amp; Print Enabled
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {normalizedList.map((item, idx) => {
          const isImage = item.type?.includes('image') || item.url.startsWith('data:image/');
          const isPdf = item.type?.includes('pdf') || item.url.startsWith('data:application/pdf');

          return (
            <div
              key={idx}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 hover:border-blue-300 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isImage ? 'bg-emerald-50 text-emerald-700' :
                  isPdf ? 'bg-rose-50 text-rose-700' :
                  'bg-blue-50 text-blue-900'
                }`}>
                  {isImage ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                </div>

                <div className="min-w-0 flex-1">
                  <h6 className="font-bold text-xs text-slate-900 truncate" title={item.name}>
                    {item.name}
                  </h6>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {item.size ? `${item.size} · ` : ''}{isImage ? 'Image' : isPdf ? 'PDF Document' : 'Attachment'}
                  </p>
                </div>
              </div>

              {/* Action Buttons: View, Download, Print */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1.5 text-xs">
                {/* View / Preview */}
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="flex-1 py-1.5 px-2 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-900 font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer text-[11px]"
                  title="View Document"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View</span>
                </button>

                {/* Download */}
                <button
                  type="button"
                  onClick={() => downloadAttachment(item)}
                  className="py-1.5 px-2.5 bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer text-[11px]"
                  title="Download Document"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Save</span>
                </button>

                {/* Print */}
                <button
                  type="button"
                  onClick={() => printAttachment(item, docketNumber)}
                  className="py-1.5 px-2.5 bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-800 font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer text-[11px]"
                  title="Print Document"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full p-6 sm:p-7 space-y-4 my-auto max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div className="min-w-0 pr-4">
                <h4 className="text-base font-bold text-slate-900 truncate" title={previewItem.name}>
                  {previewItem.name}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Docket: <strong>{docketNumber || 'ISS Official Docket'}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => printAttachment(previewItem, docketNumber)}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadAttachment(previewItem)}
                  className="px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content Preview */}
            <div className="flex-1 overflow-auto p-2 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center min-h-[50vh]">
              {previewItem.type?.includes('image') || previewItem.url.startsWith('data:image/') ? (
                <img 
                  src={previewItem.url} 
                  alt={previewItem.name}
                  className="max-h-[68vh] max-w-full object-contain rounded-lg shadow-xs"
                />
              ) : previewItem.type?.includes('pdf') || previewItem.url.startsWith('data:application/pdf') ? (
                <iframe 
                  src={previewItem.url} 
                  title={previewItem.name}
                  className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <div className="text-center p-8 space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center mx-auto">
                    <ExternalLink className="w-6 h-6" />
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-800">{previewItem.name}</h5>
                    <p className="text-xs text-slate-500 mt-1">This document is linked via external resource.</p>
                  </div>
                  <div className="flex justify-center gap-3">
                    <a
                      href={previewItem.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-900 text-white rounded-xl text-xs font-bold hover:bg-blue-800 transition"
                    >
                      <span>Open External Document</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
