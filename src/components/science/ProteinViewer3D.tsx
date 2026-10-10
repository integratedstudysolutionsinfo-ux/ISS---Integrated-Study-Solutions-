import React, { useEffect, useRef, useState } from 'react';
import { Loader2, RotateCcw, Dna } from 'lucide-react';
import * as NGL from 'ngl';

interface ProteinViewer3DProps {
  cifUrl?: string;
  cifUrl2?: string;
  label1?: string;
  label2?: string;
  isComparison?: boolean;
}

function SingleViewerPanel({ cifUrl, label, isLoading }: { cifUrl?: string; label?: string; isLoading?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || !cifUrl) {
      setLoading(false);
      return;
    }

    let stage: any = null;
    try {
      stage = new NGL.Stage(containerRef.current, {
        backgroundColor: '#0f172a', // Slate 900
      });
      stageRef.current = stage;

      const handleResize = () => {
        if (stage) stage.handleResize();
      };
      window.addEventListener('resize', handleResize);

      setLoading(true);
      setError(null);

      stage.loadFile(cifUrl, { ext: 'cif' }).then((comp: any) => {
        comp.addRepresentation('cartoon', {
          colorScheme: 'chainname',
        });
        comp.autoView();
        setLoading(false);
      }).catch((err: any) => {
        console.error('NGL load error:', err);
        setError('Failed to render 3D protein structure.');
        setLoading(false);
      });

      return () => {
        window.removeEventListener('resize', handleResize);
        if (stage) stage.dispose();
      };
    } catch (err: any) {
      console.error('NGL Stage init error:', err);
      setError('Could not initialize 3D viewer.');
      setLoading(false);
    }
  }, [cifUrl]);

  const handleResetView = () => {
    if (stageRef.current) {
      stageRef.current.eachComponent((comp: any) => {
        comp.autoView();
      });
    }
  };

  return (
    <div className="relative w-full h-[400px] bg-slate-950 rounded-2xl overflow-hidden border border-blue-900/40 shadow-inner flex flex-col">
      {label && (
        <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-700/60 text-xs font-bold text-teal-300 z-20">
          {label}
        </div>
      )}
      <div ref={containerRef} className="w-full h-full relative" />

      {/* Loading or Empty State */}
      {(!cifUrl || loading || isLoading) && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white z-10 p-4 text-center">
          {isLoading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-teal-400" />
              <span className="text-xs font-semibold">Loading Structure...</span>
            </>
          ) : !cifUrl ? (
            <>
              <Dna className="w-8 h-8 text-slate-500 animate-pulse" />
              <span className="text-xs text-slate-400">Enter a valid accession for Protein B to compare.</span>
            </>
          ) : (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-teal-400" />
              <span className="text-xs font-semibold">Rendering 3D Structure...</span>
            </>
          )}
        </div>
      )}

      {error && cifUrl && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2 text-rose-400 p-4 text-center z-10">
          <span className="text-xs font-bold">{error}</span>
        </div>
      )}

      {cifUrl && !loading && !error && !isLoading && (
        <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/60 shadow-lg z-20">
          <button
            onClick={handleResetView}
            className="flex items-center gap-1 text-[11px] font-bold text-slate-200 hover:text-white transition px-2 py-1 rounded hover:bg-slate-800 cursor-pointer"
            title="Reset View"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-400" />
            <span>Reset View</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProteinViewer3D({ cifUrl, cifUrl2, label1, label2, isComparison }: ProteinViewer3DProps) {
  if (isComparison || cifUrl2 !== undefined) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SingleViewerPanel cifUrl={cifUrl} label={label1 || 'Protein A'} />
        <SingleViewerPanel cifUrl={cifUrl2} label={label2 || 'Protein B'} />
      </div>
    );
  }

  return <SingleViewerPanel cifUrl={cifUrl} label={label1} />;
}
