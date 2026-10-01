import React, { useRef, useState, useEffect } from 'react';
import imageCompression from 'browser-image-compression';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  Heading2, 
  Heading3, 
  List, 
  ListOrdered, 
  Quote, 
  Link as LinkIcon, 
  Image as ImageIcon, 
  Code, 
  Code2, 
  Eye, 
  Loader2, 
  Undo, 
  Redo 
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your article content here..."
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showHtml, setShowHtml] = useState(false);
  const [htmlContent, setHtmlContent] = useState(value || '');
  const [compressing, setCompressing] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');

  // Sync state with incoming value
  useEffect(() => {
    if (editorRef.current && !showHtml && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
    setHtmlContent(value || '');
  }, [value, showHtml]);

  const handleInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      setHtmlContent(html);
      onChange(html);
    }
  };

  const executeCmd = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
      handleInput();
    }
  };

  const handleHeading = (tag: 'h2' | 'h3' | 'p') => {
    executeCmd('formatBlock', tag);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl.trim()) return;
    
    if (linkText.trim()) {
      const aHtml = `<a href="${linkUrl.trim()}" target="_blank" rel="noopener noreferrer">${linkText.trim()}</a>`;
      executeCmd('insertHTML', aHtml);
    } else {
      executeCmd('createLink', linkUrl.trim());
    }
    setLinkModalOpen(false);
    setLinkUrl('');
    setLinkText('');
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressing(true);
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 900,
        useWebWorker: true,
        fileType: 'image/jpeg'
      };
      const compressedBlob = await imageCompression(file, options);
      const reader = new FileReader();
      reader.readAsDataURL(compressedBlob);
      reader.onloadend = () => {
        const base64 = reader.result as string;
        const imgHtml = `<p><img src="${base64}" alt="Article Illustration" style="max-width:100%; border-radius:1rem; margin:1rem 0;" /></p>`;
        executeCmd('insertHTML', imgHtml);
        setCompressing(false);
      };
    } catch (err) {
      console.error("Inline image compression failed:", err);
      setCompressing(false);
    }
  };

  const handleRawHtmlChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newHtml = e.target.value;
    setHtmlContent(newHtml);
    onChange(newHtml);
  };

  return (
    <div className="border border-slate-300 rounded-2xl overflow-hidden bg-white shadow-2xs">
      
      {/* Editor Toolbar */}
      <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1 text-slate-700 text-xs">
        
        {/* Undo / Redo */}
        <button 
          type="button" 
          onClick={() => executeCmd('undo')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Undo"
        >
          <Undo className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => executeCmd('redo')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Redo"
        >
          <Redo className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1" />

        {/* Headings */}
        <button 
          type="button" 
          onClick={() => handleHeading('h2')} 
          className="px-2 py-1 hover:bg-slate-200 font-bold rounded-lg transition-colors cursor-pointer"
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => handleHeading('h3')} 
          className="px-2 py-1 hover:bg-slate-200 font-bold rounded-lg transition-colors cursor-pointer"
          title="Heading 3"
        >
          <Heading3 className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => handleHeading('p')} 
          className="px-2 py-1 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer text-xs font-semibold"
          title="Paragraph"
        >
          P
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1" />

        {/* Formatting */}
        <button 
          type="button" 
          onClick={() => executeCmd('bold')} 
          className="p-1.5 hover:bg-slate-200 font-bold rounded-lg transition-colors cursor-pointer"
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => executeCmd('italic')} 
          className="p-1.5 hover:bg-slate-200 italic rounded-lg transition-colors cursor-pointer"
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => executeCmd('underline')} 
          className="p-1.5 hover:bg-slate-200 underline rounded-lg transition-colors cursor-pointer"
          title="Underline (Ctrl+U)"
        >
          <UnderlineIcon className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1" />

        {/* Lists & Quote */}
        <button 
          type="button" 
          onClick={() => executeCmd('insertUnorderedList')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => executeCmd('insertOrderedList')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          onClick={() => executeCmd('formatBlock', 'blockquote')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Blockquote"
        >
          <Quote className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-5 bg-slate-300 mx-1" />

        {/* Insert Link */}
        <button 
          type="button" 
          onClick={() => setLinkModalOpen(true)} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          title="Insert Hyperlink"
        >
          <LinkIcon className="w-4 h-4" />
        </button>

        {/* Insert Inline Compressed Image */}
        <label 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer inline-flex items-center"
          title="Insert Inline Image (<300KB auto-compressed)"
        >
          {compressing ? <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> : <ImageIcon className="w-4 h-4" />}
          <input type="file" accept="image/*" onChange={handleInlineImageUpload} className="hidden" />
        </label>

        {/* Code Block */}
        <button 
          type="button" 
          onClick={() => executeCmd('formatBlock', 'pre')} 
          className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer font-mono"
          title="Code Block"
        >
          <Code className="w-4 h-4" />
        </button>

        <span className="flex-1" />

        {/* Toggle HTML view vs WYSIWYG */}
        <button
          type="button"
          onClick={() => setShowHtml(!showHtml)}
          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            showHtml ? 'bg-sky-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
          }`}
          title="Toggle Raw HTML Editor"
        >
          {showHtml ? <Eye className="w-3.5 h-3.5" /> : <Code2 className="w-3.5 h-3.5" />}
          <span>{showHtml ? 'Visual Editor' : 'HTML Source'}</span>
        </button>

      </div>

      {/* Main Content Area */}
      {showHtml ? (
        <textarea
          rows={16}
          value={htmlContent}
          onChange={handleRawHtmlChange}
          placeholder="Raw HTML content..."
          className="w-full p-4 font-mono text-xs text-slate-800 bg-slate-900 text-slate-100 focus:outline-hidden resize-y leading-relaxed"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          className="w-full min-h-[380px] p-6 focus:outline-hidden prose prose-slate max-w-none text-slate-800 text-sm leading-relaxed"
          style={{ minHeight: '380px' }}
          dangerouslySetInnerHTML={{ __html: value || '' }}
        />
      )}

      {/* Insert Link Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleInsertLink} className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h4 className="text-sm font-bold text-slate-900">Insert Hyperlink</h4>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Link URL *</label>
              <input 
                type="url" 
                required 
                value={linkUrl} 
                onChange={e => setLinkUrl(e.target.value)} 
                placeholder="https://example.com" 
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Display Text (Optional)</label>
              <input 
                type="text" 
                value={linkText} 
                onChange={e => setLinkText(e.target.value)} 
                placeholder="Click here" 
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setLinkModalOpen(false)} 
                className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-1.5 bg-sky-600 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Insert Link
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
