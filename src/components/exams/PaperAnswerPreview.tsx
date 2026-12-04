import { useEffect, useRef } from 'react';

interface Props {
  type: string;
  imageUrl?: string;
  answer: unknown;
}
interface Stroke { points: Array<{ x: number; y: number }> }
interface Marker { x: number; y: number; label: string }

export default function PaperAnswerPreview({ type, imageUrl, answer }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (type !== 'DRAWING' || !canvasRef.current || !Array.isArray(answer)) return;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.lineCap = 'round'; context.lineJoin = 'round'; context.lineWidth = 4; context.strokeStyle = '#0f172a';
    (answer as Stroke[]).forEach(stroke => {
      if (!Array.isArray(stroke?.points) || !stroke.points.length) return;
      context.beginPath();
      context.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height);
      stroke.points.slice(1).forEach(point => context.lineTo(point.x * canvas.width, point.y * canvas.height));
      context.stroke();
    });
  }, [type, answer]);

  if (type === 'DRAWING' && Array.isArray(answer)) {
    return <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white"><canvas ref={canvasRef} width={900} height={390} className="block h-56 w-full sm:h-72"/></div>;
  }
  if (type === 'DIAGRAM_LABEL' && imageUrl && Array.isArray(answer)) {
    return <div className="relative mt-2 inline-block max-w-full"><img src={imageUrl} alt="Student labelled diagram" className="block max-h-[560px] max-w-full rounded-lg border border-slate-200 object-contain"/>{(answer as Marker[]).map((marker,index)=><span key={index} style={{left:`${marker.x*100}%`,top:`${marker.y*100}%`}} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 px-2 py-1 text-xs font-bold text-white shadow">{marker.label}</span>)}</div>;
  }
  return <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm text-slate-800">{answer===undefined||answer===null?'No response':typeof answer==='string'?answer:JSON.stringify(answer,null,2)}</pre>;
}
