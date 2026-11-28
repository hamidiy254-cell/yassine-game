import { useEffect, useRef, useState } from 'react';
export default function Canvas({ socket, roomId, canDraw, clearLabel = 'Effacer' }) {
  const canvasRef = useRef(null), ctxRef = useRef(null), prevPos = useRef(null);
  const [color, setColor] = useState('#000000'), [size, setSize] = useState(5);
  const PRESET = ['#000000','#ef4444','#f97316','#eab308','#22c55e','#3b82f6','#8b5cf6','#ec4899','#ffffff','#78716c'];

  useEffect(() => {
    const c = canvasRef.current; c.width = 800; c.height = 600;
    const ctx = c.getContext('2d'); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctxRef.current = ctx;
    const onDraw = ({ prevX, prevY, x, y, color, size }) => {
      const k = ctxRef.current; k.strokeStyle = color; k.lineWidth = size;
      k.beginPath(); k.moveTo(prevX, prevY); k.lineTo(x, y); k.stroke();
    };
    const onClear = () => ctxRef.current.clearRect(0, 0, c.width, c.height);
    socket.on('drawData', onDraw); socket.on('clearCanvas', onClear);
    return () => { socket.off('drawData', onDraw); socket.off('clearCanvas', onClear); };
  }, [socket]);

  const getPos = e => { const c = canvasRef.current, r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) }; };
  const getTouchPos = t => { const c = canvasRef.current, r = c.getBoundingClientRect(); return { x: (t.clientX - r.left) * (c.width / r.width), y: (t.clientY - r.top) * (c.height / r.height) }; };
  const paint = (from, to) => {
    const k = ctxRef.current; k.strokeStyle = color; k.lineWidth = size;
    k.beginPath(); k.moveTo(from.x, from.y); k.lineTo(to.x, to.y); k.stroke();
    socket.emit('draw', { roomId, prevX: from.x, prevY: from.y, x: to.x, y: to.y, color, size });
  };
  const down = e => { if (!canDraw) return; prevPos.current = getPos(e); };
  const move = e => { if (!canDraw || !prevPos.current) return; const p = getPos(e); paint(prevPos.current, p); prevPos.current = p; };
  const up = () => { prevPos.current = null; };
  const tStart = e => { if (!canDraw) return; e.preventDefault(); prevPos.current = getTouchPos(e.touches[0]); };
  const tMove = e => { if (!canDraw || !prevPos.current) return; e.preventDefault(); const p = getTouchPos(e.touches[0]); paint(prevPos.current, p); prevPos.current = p; };
  const tEnd = e => { e.preventDefault(); prevPos.current = null; };
  const clear = () => { if (!canDraw) return; ctxRef.current.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height); socket.emit('clearCanvas', { roomId }); };

  return (
    <div className="canvas-wrap">
      {canDraw && (
        <div className="tools">
          <div className="color-presets">
            {PRESET.map(c => (
              <button key={c} className={`color-btn ${color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} title={c} />
            ))}
          </div>
          <input type="color" value={color} onChange={e => setColor(e.target.value)} className="color-picker" title="Color" />
          <div className="size-control">
            <span className="size-preview" style={{ width: size, height: size, background: color }}></span>
            <input type="range" min="1" max="30" value={size} onChange={e => setSize(Number(e.target.value))} />
            <span className="size-val">{size}</span>
          </div>
          <button className="clear-btn" onClick={clear}>🗑️ {clearLabel}</button>
        </div>)}
      <canvas ref={canvasRef}
        onMouseDown={down} onMouseMove={move} onMouseUp={up} onMouseLeave={up}
        onTouchStart={tStart} onTouchMove={tMove} onTouchEnd={tEnd}
        style={{ cursor: canDraw ? 'crosshair' : 'default', touchAction: 'none' }} />
    </div>);
}