import { useEffect, useRef } from 'react';

export interface DrawingStroke {
  points: Array<{ x: number; y: number }>;
}
interface Props {
  value: DrawingStroke[];
  onChange: (value: DrawingStroke[]) => void;
}
const WIDTH = 900;
const HEIGHT = 390;

export default function PaperDrawingCanvas({ value, onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(false);
  const strokesRef = useRef<DrawingStroke[]>(value || []);
  useEffect(() => { strokesRef.current = value || []; draw(); }, [value]);
  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.lineCap = 'round'; context.lineJoin = 'round'; context.lineWidth = 4; context.strokeStyle = '#0f172a';
    strokesRef.current.forEach(stroke => {
      if (!stroke.points.length) return;
      context.beginPath();
      context.moveTo(stroke.points[0].x * WIDTH, stroke.points[0].y * HEIGHT);
      stroke.points.slice(1).forEach(point => context.lineTo(point.x * WIDTH, point.y * HEIGHT));
      context.stroke();
    });
  }
  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width)), y: Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height)) };
  }
  function begin(event: React.PointerEvent<HTMLCanvasElement>) {
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); activeRef.current = true;
    const next = [...strokesRef.current, { points: [point(event)] }];
    strokesRef.current = next; onChange(next); draw();
  }
  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!activeRef.current) return;
    event.preventDefault();
    const totalPoints = strokesRef.current.reduce((sum, stroke) => sum + stroke.points.length, 0);
    if (totalPoints >= 250) return;
    const next = strokesRef.current.map((stroke,index)=>index===strokesRef.current.length-1?{...stroke,points:[...stroke.points,point(event)]}:stroke);
    strokesRef.current = next; onChange(next); draw();
  }
  function end() { activeRef.current = false; }
  function clear() { strokesRef.current=[]; onChange([]); draw(); }
  return <div className="mt-4">
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerLeave={end} className="block h-56 w-full cursor-crosshair touch-none sm:h-72"/>
    </div>
    <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-slate-500">Draw with your finger, stylus or mouse.</span><button type="button" onClick={clear} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">Clear drawing</button></div>
  </div>;
}
