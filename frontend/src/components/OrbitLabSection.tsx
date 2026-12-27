import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlaskConical, Pause, Play, RotateCcw, Shuffle, StepForward } from 'lucide-react';
import type { ColorScheme } from '../types/portfolio';

interface OrbitLabSectionProps {
  colorScheme: ColorScheme;
}

type LabMode = 'kmeans' | 'gd';
type LossLandscape = 'convex' | 'bumpy';

interface Point2D {
  x: number;
  y: number;
  cluster: number;
}

interface Centroid2D {
  x: number;
  y: number;
}

const CLUSTER_COLORS = ['#ef4444', '#06b6d4', '#f59e0b', '#10b981', '#a855f7'];

function generateSeedPoints(count = 42): Point2D[] {
  const centers = [
    { x: 0.24, y: 0.3 },
    { x: 0.72, y: 0.28 },
    { x: 0.5, y: 0.74 },
  ];
  const pts: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const c = centers[i % centers.length];
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 0.14;
    pts.push({
      x: Math.min(0.94, Math.max(0.06, c.x + Math.cos(angle) * radius)),
      y: Math.min(0.92, Math.max(0.08, c.y + Math.sin(angle) * radius)),
      cluster: 0,
    });
  }
  return pts;
}

function generateCentroids(k: number): Centroid2D[] {
  const res: Centroid2D[] = [];
  for (let i = 0; i < k; i++) {
    res.push({
      x: 0.18 + ((i + 0.5) / k) * 0.64,
      y: 0.22 + ((i % 2) * 0.52),
    });
  }
  return res;
}

function assignClusters(points: Point2D[], centroids: Centroid2D[]): { next: Point2D[]; inertia: number } {
  let inertia = 0;
  const next = points.map((pt) => {
    let bestIdx = 0;
    let bestDist = Infinity;
    centroids.forEach((c, idx) => {
      const dx = pt.x - c.x;
      const dy = pt.y - c.y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    inertia += bestDist;
    return { ...pt, cluster: bestIdx };
  });
  return { next, inertia };
}

function recomputeCentroids(points: Point2D[], centroids: Centroid2D[]): Centroid2D[] {
  return centroids.map((c, idx) => {
    const members = points.filter((p) => p.cluster === idx);
    if (members.length === 0) return c;
    const sumX = members.reduce((a, b) => a + b.x, 0);
    const sumY = members.reduce((a, b) => a + b.y, 0);
    return { x: sumX / members.length, y: sumY / members.length };
  });
}

function lossAt(w: number, landscape: LossLandscape): number {
  if (landscape === 'convex') {
    return 0.35 * w * w;
  }
  return 0.16 * w * w + 0.9 * Math.sin(2.1 * w) + 0.9;
}

function gradAt(w: number, landscape: LossLandscape): number {
  if (landscape === 'convex') {
    return 0.7 * w;
  }
  return 0.32 * w + 1.89 * Math.cos(2.1 * w);
}

export const OrbitLabSection: React.FC<OrbitLabSectionProps> = ({ colorScheme }) => {
  const [labMode, setLabMode] = useState<LabMode>('kmeans');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // K-Means state
  const [k, setK] = useState(3);
  const [points, setPoints] = useState<Point2D[]>(() => generateSeedPoints());
  const [centroids, setCentroids] = useState<Centroid2D[]>(() => generateCentroids(3));
  const [kRunning, setKRunning] = useState(false);
  const [kIter, setKIter] = useState(0);
  const [inertia, setInertia] = useState(0);

  // Gradient Descent state
  const [landscape, setLandscape] = useState<LossLandscape>('convex');
  const [lr, setLr] = useState(0.28);
  const [wPos, setWPos] = useState(-3.2);
  const [gdTrail, setGdTrail] = useState<number[]>([-3.2]);
  const [gdRunning, setGdRunning] = useState(false);

  const stepKMeans = useCallback(() => {
    setPoints((prevPts) => {
      const assigned = assignClusters(prevPts, centroids);
      setInertia(Number(assigned.inertia.toFixed(3)));
      const updatedCentroids = recomputeCentroids(assigned.next, centroids);
      setCentroids(updatedCentroids);
      return assigned.next;
    });
    setKIter((i) => i + 1);
  }, [centroids]);

  const resetKMeans = useCallback((newK = k) => {
    setKRunning(false);
    const freshPts = generateSeedPoints();
    const freshCentroids = generateCentroids(newK);
    const assigned = assignClusters(freshPts, freshCentroids);
    setPoints(assigned.next);
    setCentroids(freshCentroids);
    setInertia(Number(assigned.inertia.toFixed(3)));
    setKIter(0);
  }, [k]);

  useEffect(() => {
    const freshCentroids = generateCentroids(k);
    const assigned = assignClusters(points, freshCentroids);
    setCentroids(freshCentroids);
    setPoints(assigned.next);
    setInertia(Number(assigned.inertia.toFixed(3)));
    setKIter(0);
    setKRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);

  useEffect(() => {
    if (!kRunning || labMode !== 'kmeans') return;
    const id = window.setInterval(stepKMeans, 420);
    return () => window.clearInterval(id);
  }, [kRunning, labMode, stepKMeans]);

  const stepGD = useCallback(() => {
    setWPos((prevW) => {
      const g = gradAt(prevW, landscape);
      const nextW = Math.max(-4.3, Math.min(4.3, prevW - lr * g));
      setGdTrail((trail) => [...trail.slice(-24), nextW]);
      return nextW;
    });
  }, [landscape, lr]);

  const resetGD = useCallback((startW = -3.2) => {
    setGdRunning(false);
    setWPos(startW);
    setGdTrail([startW]);
  }, []);

  useEffect(() => {
    if (!gdRunning || labMode !== 'gd') return;
    const id = window.setInterval(stepGD, 240);
    return () => window.clearInterval(id);
  }, [gdRunning, labMode, stepGD]);

  // Draw active canvas mode
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isLight = colorScheme === 'light';
    ctx.fillStyle = isLight ? '#f8fafc' : '#060606';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let gx = 40; gx < width; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = 40; gy < height; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }

    if (labMode === 'kmeans') {
      // Soft Voronoi region tinting
      const step = 12;
      for (let px = 0; px < width; px += step) {
        for (let py = 0; py < height; py += step) {
          const nx = px / width;
          const ny = py / height;
          let bestIdx = 0;
          let bestDist = Infinity;
          centroids.forEach((c, idx) => {
            const d = (nx - c.x) ** 2 + (ny - c.y) ** 2;
            if (d < bestDist) {
              bestDist = d;
              bestIdx = idx;
            }
          });
          ctx.fillStyle = `${CLUSTER_COLORS[bestIdx % CLUSTER_COLORS.length]}14`;
          ctx.fillRect(px, py, step, step);
        }
      }

      // Data points
      points.forEach((pt) => {
        const cx = pt.x * width;
        const cy = pt.y * height;
        const color = CLUSTER_COLORS[pt.cluster % CLUSTER_COLORS.length];
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = isLight ? '#ffffff' : '#050505';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Centroids
      centroids.forEach((c, idx) => {
        const cx = c.x * width;
        const cy = c.y * height;
        const color = CLUSTER_COLORS[idx % CLUSTER_COLORS.length];
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fillStyle = isLight ? '#0f141c' : '#ffffff';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = color;
        ctx.stroke();
      });
    } else {
      // Gradient Descent curve
      const toX = (w: number) => ((w + 4.4) / 8.8) * width;
      const toY = (l: number) => height - 28 - Math.min(height - 50, (l / 6.8) * (height - 52));

      // Loss curve
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const w = -4.4 + (i / 180) * 8.8;
        const x = toX(w);
        const y = toY(lossAt(w, landscape));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Trail points
      gdTrail.forEach((tw, idx) => {
        const alpha = 0.25 + (idx / gdTrail.length) * 0.75;
        ctx.beginPath();
        ctx.arc(toX(tw), toY(lossAt(tw, landscape)), 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 158, 11, ${alpha})`;
        ctx.fill();
      });

      // Current parameter w
      const curX = toX(wPos);
      const curY = toY(lossAt(wPos, landscape));
      ctx.beginPath();
      ctx.arc(curX, curY, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = '#cc0000';
      ctx.fill();
      ctx.strokeStyle = isLight ? '#0f141c' : '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }, [labMode, points, centroids, wPos, gdTrail, landscape, colorScheme]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    if (labMode === 'kmeans') {
      setPoints((prev) => {
        const nextPts = [...prev, { x: nx, y: ny, cluster: 0 }];
        const assigned = assignClusters(nextPts, centroids);
        setInertia(Number(assigned.inertia.toFixed(3)));
        return assigned.next;
      });
    } else {
      const clickedW = Number((-4.4 + nx * 8.8).toFixed(2));
      resetGD(clickedW);
    }
  };

  return (
    <section id="orbit-lab" className="py-24">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl font-black tracking-widest flex items-center gap-3">
              <span className="text-[var(--accent)]">/</span> ORBIT_LAB
              <span className="text-[11px] code-font px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40">
                Interactive ML Sandbox
              </span>
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              100% client-side HTML5 Canvas simulation — experiment with clustering and optimization live.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setGdRunning(false);
                setLabMode('kmeans');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                labMode === 'kmeans'
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                  : 'bg-[#0a0a0a] border-[#262626] text-gray-400 hover:text-white'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              2D K-Means Clustering
            </button>
            <button
              type="button"
              onClick={() => {
                setKRunning(false);
                setLabMode('gd');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                labMode === 'gd'
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                  : 'bg-[#0a0a0a] border-[#262626] text-gray-400 hover:text-white'
              }`}
            >
              Gradient Descent
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start bg-[#0a0a0a] border border-[#222] rounded-2xl p-5 sm:p-6">
          {/* Canvas */}
          <div className="space-y-3">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="w-full h-[330px] sm:h-[380px] rounded-xl border border-[#242424] cursor-crosshair block"
            />
            <p className="text-xs text-gray-400">
              {labMode === 'kmeans'
                ? 'Click anywhere on the canvas to drop new points. K-Means minimizes within-cluster sum of squared distances (inertia) via iterative assignment and mean updates.'
                : 'Click horizontally on the canvas to reposition starting weight w. Gradient descent steps opposite the local slope; large learning rates overshoot minima.'}
            </p>
          </div>

          {/* Controls Panel */}
          <div className="bg-[#070707] border border-[#222] rounded-xl p-5 space-y-5">
            {labMode === 'kmeans' ? (
              <>
                <div>
                  <div className="flex justify-between text-xs code-font mb-2">
                    <span className="text-gray-400">CLUSTERS (k)</span>
                    <span className="text-[var(--accent)] font-bold">{k}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={5}
                    value={k}
                    onChange={(e) => setK(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-[#111] border border-[#252525]">
                    <p className="text-[10px] code-font text-gray-500">ITERATION</p>
                    <p className="text-lg font-bold text-white">{kIter}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#111] border border-[#252525]">
                    <p className="text-[10px] code-font text-gray-500">INERTIA (SSE)</p>
                    <p className="text-lg font-bold text-white">{inertia}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setKRunning((r) => !r)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[var(--accent)] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {kRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {kRunning ? 'Pause' : 'Run'}
                  </button>
                  <button
                    type="button"
                    onClick={stepKMeans}
                    className="py-2.5 px-3 rounded-xl border border-[#2c2c2c] bg-[#111] text-gray-200 hover:border-[var(--accent)] text-xs font-semibold flex items-center gap-1"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    Step
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resetKMeans(k)}
                    className="flex-1 py-2 rounded-lg border border-[#2a2a2a] text-xs text-gray-300 hover:border-[var(--accent)] flex items-center justify-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Reseed
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setKRunning(false);
                      setPoints([]);
                      setInertia(0);
                      setKIter(0);
                    }}
                    className="py-2 px-3 rounded-lg border border-[#2a2a2a] text-xs text-gray-300 hover:border-[var(--accent)] flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] code-font text-gray-400 mb-2">
                    LOSS LANDSCAPE
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['convex', 'bumpy'] as LossLandscape[]).map((ls) => (
                      <button
                        key={ls}
                        type="button"
                        onClick={() => {
                          setLandscape(ls);
                          resetGD(-3.2);
                        }}
                        className={`py-2 rounded-lg text-xs font-semibold border capitalize transition ${
                          landscape === ls
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[#111] border-[#262626] text-gray-400'
                        }`}
                      >
                        {ls}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs code-font mb-2">
                    <span className="text-gray-400">LEARNING RATE (α)</span>
                    <span className="text-[var(--accent)] font-bold">{lr.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.04}
                    max={1.15}
                    step={0.02}
                    value={lr}
                    onChange={(e) => setLr(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-[#111] border border-[#252525]">
                    <p className="text-[10px] code-font text-gray-500">WEIGHT w</p>
                    <p className="text-lg font-bold text-white">{wPos.toFixed(2)}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#111] border border-[#252525]">
                    <p className="text-[10px] code-font text-gray-500">LOSS L(w)</p>
                    <p className="text-lg font-bold text-white">
                      {lossAt(wPos, landscape).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setGdRunning((r) => !r)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[var(--accent)] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    {gdRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {gdRunning ? 'Pause' : 'Run'}
                  </button>
                  <button
                    type="button"
                    onClick={stepGD}
                    className="py-2.5 px-3 rounded-xl border border-[#2c2c2c] bg-[#111] text-gray-200 hover:border-[var(--accent)] text-xs font-semibold flex items-center gap-1"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    Step
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGD(-3.2)}
                    className="py-2.5 px-3 rounded-xl border border-[#2c2c2c] bg-[#111] text-gray-200 hover:border-[var(--accent)] text-xs"
                    aria-label="Reset Gradient Descent"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
