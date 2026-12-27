import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Box,
  Eye,
  EyeOff,
  Maximize2,
  RotateCcw,
  Tag,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Figure3DColor, Figure3DPoint, QuizFigure, Vec3 } from '../types';
import { formatFigureLabel } from '../quizFigure';
import {
  buildSolidMesh,
  vAdd,
  vCross,
  vDot,
  vNorm,
  vScale,
  vSub,
} from '../quizFigure3d';

interface Figure3DViewProps {
  figure: QuizFigure;
  className?: string;
  compact?: boolean;
  allowZoom?: boolean;
}

const FONT_STACK = "'Cairo', 'Nunito', system-ui, sans-serif";

const FACE_BASE_RGB: Record<Figure3DColor, [number, number, number]> = {
  ink: [68, 78, 96],
  blue: [64, 178, 246],
  green: [88, 198, 66],
  gold: [248, 196, 52],
  purple: [172, 114, 236],
  red: [238, 86, 86],
  gray: [176, 184, 198],
  white: [244, 247, 251],
  orange: [242, 148, 56],
  teal: [56, 178, 168],
  brown: [148, 96, 58],
  lime: [152, 212, 62],
  pink: [238, 118, 172],
  cyan: [56, 198, 224],
  yellow: [246, 218, 76],
  coral: [224, 108, 94],
  olive: [122, 142, 74],
  beige: [228, 210, 176],
  navy: [42, 76, 138],
};

const COLOR_STROKE_HEX: Record<Figure3DColor, string> = {
  ink: '#2F3640',
  blue: '#1899D6',
  green: '#46A302',
  gold: '#D99400',
  purple: '#8938D6',
  red: '#DC2626',
  gray: '#94A3B8',
  white: '#CBD5E1',
  orange: '#D96B12',
  teal: '#0F766E',
  brown: '#7C4A26',
  lime: '#65A30D',
  pink: '#DB2777',
  cyan: '#0891B2',
  yellow: '#B48800',
  coral: '#C24D3F',
  olive: '#4D5E26',
  beige: '#A89060',
  navy: '#1E3A8A',
};

function colorStroke(c?: Figure3DColor | 'none'): string {
  if (!c || c === 'none') return COLOR_STROKE_HEX.ink;
  return COLOR_STROKE_HEX[c] ?? COLOR_STROKE_HEX.ink;
}

function colorText(c?: Figure3DColor | 'none'): string {
  if (!c || c === 'none') return COLOR_STROKE_HEX.ink;
  return COLOR_STROKE_HEX[c] ?? COLOR_STROKE_HEX.ink;
}

function colorFill(c?: Figure3DColor | 'none'): string {
  if (!c || c === 'none') return 'none';
  return shadeFaceRgb(c, 1.05);
}

function shadeFaceRgb(
  color: Figure3DColor,
  lum: number,
  spec = 0,
  coolFill = 0
): string {
  const [r, g, b] = FACE_BASE_RGB[color] ?? FACE_BASE_RGB.blue;
  const f = Math.max(0.3, Math.min(1.24, lum));
  const blendWhite = f > 1 ? Math.min(0.45, (f - 1) * 1.35) : 0;
  let rr = r * Math.min(1, f) + (255 - r) * blendWhite;
  let gg = g * Math.min(1, f) + (255 - g) * blendWhite;
  let bb = b * Math.min(1, f) + (255 - b) * blendWhite;
  // Subtle cool ambient fill in shadow crevices
  if (coolFill > 0) {
    bb = Math.min(255, bb + coolFill * 14);
    gg = Math.min(255, gg + coolFill * 6);
  }
  // Blinn-Phong specular gloss sheen
  if (spec > 0.005) {
    const s = Math.min(0.58, spec);
    rr += (255 - rr) * s;
    gg += (255 - gg) * s;
    bb += (255 - bb) * s;
  }
  return `rgb(${Math.round(Math.min(255, Math.max(0, rr)))}, ${Math.round(Math.min(255, Math.max(0, gg)))}, ${Math.round(Math.min(255, Math.max(0, bb)))})`;
}

const ALL_3D_COLORS: Figure3DColor[] = Object.keys(FACE_BASE_RGB) as Figure3DColor[];

const KEY_LIGHT: Vec3 = vNorm([0.46, -0.56, 0.78]);
const FILL_LIGHT: Vec3 = vNorm([-0.72, -0.22, 0.36]);
const RIM_LIGHT: Vec3 = vNorm([-0.3, 0.85, 0.4]);

const HaloText: React.FC<React.SVGProps<SVGTextElement>> = ({ children, style, ...rest }) => (
  <text
    fontFamily={FONT_STACK}
    fontWeight={800}
    fontSize={12.5}
    paintOrder="stroke"
    stroke="#FFFFFF"
    strokeWidth={4.5}
    strokeLinejoin="round"
    strokeLinecap="round"
    style={{ userSelect: 'none', ...style }}
    {...rest}
  >
    {children}
  </text>
);

interface Projected {
  x: number;
  y: number;
  z: number; // larger = closer to camera
}

export const Figure3DView: React.FC<Figure3DViewProps> = ({
  figure,
  className = '',
  compact = false,
  allowZoom = true,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const viewCfg = figure.view3d;
  const defaultYaw = viewCfg?.yawDeg ?? -36;
  const defaultPitch = viewCfg?.pitchDeg ?? 24;
  const defaultZoom = viewCfg?.zoom ?? 1;

  const [yaw, setYaw] = useState(defaultYaw);
  const [pitch, setPitch] = useState(defaultPitch);
  const [zoomFactor, setZoomFactor] = useState(defaultZoom);
  const [xray, setXray] = useState(Boolean(viewCfg?.wireframe));
  const [showCallouts, setShowCallouts] = useState(viewCfg?.showCallouts !== false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setYaw(defaultYaw);
    setPitch(defaultPitch);
    setZoomFactor(defaultZoom);
    setXray(Boolean(viewCfg?.wireframe));
    setShowCallouts(viewCfg?.showCallouts !== false);
  }, [defaultYaw, defaultPitch, defaultZoom, viewCfg?.wireframe, viewCfg?.showCallouts]);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
  } | null>(null);

  const scene = useMemo(() => {
    const baseOpacity = viewCfg?.opacity ?? 0.78;
    const solids = Array.isArray(figure.solids3d) ? figure.solids3d : [];
    const pts3d = Array.isArray(figure.points3d) ? figure.points3d : [];
    const els3d = Array.isArray(figure.elements3d) ? figure.elements3d : [];

    const ptsMap = new Map<string, Figure3DPoint>();
    pts3d.forEach((p) => ptsMap.set(p.id, p));

    const meshes = solids.map((s) => buildSolidMesh(s, baseOpacity));
    const allPts: Vec3[] = [];
    meshes.forEach((m) => allPts.push(...m.points));
    pts3d.forEach((p) => allPts.push([p.x, p.y, p.z]));
    els3d.forEach((el) => {
      if (el.type === 'label3d') allPts.push([el.x, el.y, el.z]);
      else if (el.type === 'callout3d') {
        const tgt: Vec3 | null =
          typeof el.target === 'string'
            ? (() => {
                const pt = ptsMap.get(el.target);
                return pt ? [pt.x, pt.y, pt.z] : null;
              })()
            : el.target;
        if (tgt) {
          allPts.push(tgt);
          const lblPos = el.at ?? vAdd(tgt, el.offset ?? [1.5, 0, 1.2]);
          allPts.push(lblPos);
        }
      } else if (el.type === 'circle3d') {
        const c = ptsMap.get(el.center);
        if (c) {
          allPts.push([c.x - el.r, c.y - el.r, c.z]);
          allPts.push([c.x + el.r, c.y + el.r, c.z]);
        }
      }
    });

    if (viewCfg?.showAxes) {
      allPts.push([0, 0, 0]);
    }

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;

    allPts.forEach(([x, y, z]) => {
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    });

    if (!Number.isFinite(minX)) {
      minX = -3; maxX = 3; minY = -3; maxY = 3; minZ = 0; maxZ = 4;
    }

    const spanX = Math.max(2, maxX - minX);
    const spanY = Math.max(2, maxY - minY);
    const spanZ = Math.max(2, maxZ - minZ);
    const center: Vec3 = [
      (minX + maxX) * 0.5,
      (minY + maxY) * 0.5,
      (minZ + maxZ) * 0.5,
    ];
    const radius = Math.max(2.5, Math.hypot(spanX, spanY, spanZ) * 0.52);

    return {
      meshes,
      pts3d,
      ptsMap,
      els3d,
      center,
      radius,
      minZ,
      floorZ: Math.min(0, minZ),
      maxExtentXY: Math.max(3, Math.ceil(Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY))) + 1),
      axisLen: Math.max(3.5, Math.ceil(Math.max(maxX, maxY, maxZ, radius)) + 0.8),
    };
  }, [figure.solids3d, figure.points3d, figure.elements3d, viewCfg?.opacity, viewCfg?.showAxes]);

  const handleReset = () => {
    setYaw(defaultYaw);
    setPitch(defaultPitch);
    setZoomFactor(defaultZoom);
    setXray(Boolean(viewCfg?.wireframe));
    setShowCallouts(viewCfg?.showCallouts !== false);
  };

  const hasCallouts = scene.els3d.some((el) => el.type === 'callout3d');

  const applyPresetView = (preset: 'iso' | 'front' | 'side' | 'top') => {
    if (preset === 'iso') {
      setYaw(-36);
      setPitch(24);
    } else if (preset === 'front') {
      setYaw(0);
      setPitch(6);
    } else if (preset === 'side') {
      setYaw(-90);
      setPitch(6);
    } else if (preset === 'top') {
      setYaw(0);
      setPitch(80);
    }
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yaw,
      startPitch: pitch,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setYaw(d.startYaw - dx * 0.6);
    setPitch(Math.max(-82, Math.min(82, d.startPitch + dy * 0.45)));
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const renderSvg = (large: boolean) => {
    const W = 540;
    const H = large ? 420 : compact ? 290 : 340;
    const cx0 = W * 0.5;
    const cy0 = H * 0.52;

    const yawRad = (yaw * Math.PI) / 180;
    const pitchRad = (pitch * Math.PI) / 180;

    // Direction pointing FROM scene center TO viewer
    const viewDir: Vec3 = vNorm([
      Math.cos(pitchRad) * Math.sin(yawRad),
      -Math.cos(pitchRad) * Math.cos(yawRad),
      Math.sin(pitchRad),
    ]);
    const forward = vScale(viewDir, -1);
    const worldUp: Vec3 = Math.abs(viewDir[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1];
    const right = vNorm(vCross(forward, worldUp));
    const up = vNorm(vCross(right, forward));

    const projectionMode = viewCfg?.projection ?? 'perspective';
    const fovRad = ((viewCfg?.fov ?? 46) * Math.PI) / 180;
    const camDist = Math.max(scene.radius * 2.8, scene.radius / Math.tan(fovRad * 0.5));
    const baseScale = (Math.min(W, H) * 0.36) / scene.radius;
    const scale = baseScale * zoomFactor;

    const project = (p: Vec3): Projected => {
      const d = vSub(p, scene.center);
      const px = vDot(d, right);
      const py = vDot(d, up);
      const pz = vDot(d, viewDir);
      const persp =
        projectionMode === 'orthographic'
          ? 1
          : camDist / Math.max(scene.radius * 0.4, camDist - pz);
      return {
        x: cx0 + px * scale * persp,
        y: cy0 - py * scale * persp,
        z: pz,
      };
    };

    const showFloorGrid = viewCfg?.showFloorGrid !== false;
    const showShadow = viewCfg?.showShadow !== false && scene.meshes.length > 0;
    const showAxes = Boolean(viewCfg?.showAxes);
    const showHiddenEdges = viewCfg?.showHiddenEdges !== false;

    const gridElements: React.ReactNode[] = [];
    if (showFloorGrid) {
      const ext = Math.min(8, Math.max(3, Math.round(scene.radius * 1.15)));
      const zG = scene.floorZ;
      for (let i = -ext; i <= ext; i++) {
        const a1 = project([scene.center[0] + i, scene.center[1] - ext, zG]);
        const b1 = project([scene.center[0] + i, scene.center[1] + ext, zG]);
        const a2 = project([scene.center[0] - ext, scene.center[1] + i, zG]);
        const b2 = project([scene.center[0] + ext, scene.center[1] + i, zG]);
        const isMain = i === 0;
        gridElements.push(
          <line
            key={`gx_${i}`}
            x1={a1.x} y1={a1.y} x2={b1.x} y2={b1.y}
            stroke={isMain ? '#D5DCE5' : '#EAEEF3'}
            strokeWidth={isMain ? 1.3 : 0.9}
          />,
          <line
            key={`gy_${i}`}
            x1={a2.x} y1={a2.y} x2={b2.x} y2={b2.y}
            stroke={isMain ? '#D5DCE5' : '#EAEEF3'}
            strokeWidth={isMain ? 1.3 : 0.9}
          />
        );
      }
    }

    const shadowNode = (() => {
      if (!showShadow) return null;
      const pFloor = project([scene.center[0], scene.center[1], scene.floorZ]);
      const rx = Math.min(W * 0.43, scene.radius * scale * 0.96);
      const ry = Math.max(11, rx * Math.max(0.18, Math.abs(Math.sin(pitchRad)) * 0.48));
      return (
        <ellipse
          cx={pFloor.x}
          cy={pFloor.y + 3}
          rx={rx}
          ry={ry}
          fill={`url(#${uid}_shadow)`}
          opacity={xray ? 0.35 : 0.88}
        />
      );
    })();

    const halfVec = vNorm(vAdd(KEY_LIGHT, viewDir));
    const lookingFromAbove = viewDir[2] >= -0.05;
    const drawList: Array<{ z: number; node: React.ReactNode; key: string }> = [];

    // 1) Collect all mesh faces with Blinn-Phong lighting, AO, seam-free smooth fill & smart backface culling
    scene.meshes.forEach((mesh, mIdx) => {
      mesh.faces.forEach((f, fIdx) => {
        if (f.pts.length < 3) return;
        const e1 = vSub(f.pts[1], f.pts[0]);
        const e2 = vSub(f.pts[2], f.pts[0]);
        let normal = vNorm(vCross(e1, e2));
        const frontDot = vDot(normal, viewDir);
        // Backface cull opaque curved shells/tubes for 2× faster drag & zero inside-out artifacts
        if (!xray && f.cullBack && f.opacity >= 0.85 && frontDot < -0.08) {
          return;
        }
        if (frontDot < 0) {
          normal = vScale(normal, -1);
        }
        const projPts = f.pts.map(project);
        const avgZ = projPts.reduce((s, p) => s + p.z, 0) / projPts.length;
        const keyD = Math.max(0, vDot(normal, KEY_LIGHT));
        const fillD = Math.max(0, vDot(normal, FILL_LIGHT));
        const rimD = Math.max(0, vDot(normal, RIM_LIGHT));
        const viewFresnel = 1 - Math.max(0, vDot(normal, viewDir));
        const ndh = Math.max(0, vDot(normal, halfVec));
        const glossAmt = f.gloss ?? (f.smooth ? 0.38 : 0.08);
        const spec = glossAmt > 0 && !xray ? Math.pow(ndh, 16) * glossAmt * 0.65 : 0;

        let lum = 0.44 + 0.48 * keyD + 0.18 * fillD + 0.08 * rimD + viewFresnel * 0.08;
        if (f.isInner) {
          // Concave interior ambient occlusion makes outer rims & internal organs pop
          lum = Math.max(0.42, lum * 0.84);
        } else if (f.cutPlane) {
          // Crisp cross-section cut faces catch clean studio light
          lum = Math.min(1.18, lum * 1.06 + 0.07);
        }
        const fillHex = shadeFaceRgb(f.color, lum, spec, (1 - keyD) * 0.35);
        const ptsAttr = projPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const op = xray ? Math.min(0.16, f.opacity * 0.24) : f.opacity;
        const rawBias = f.depthBias ?? 0;
        const effBias = lookingFromAbove || rawBias >= 0 ? rawBias : -rawBias * 0.4;
        drawList.push({
          key: `face_${mIdx}_${fIdx}`,
          z: avgZ + effBias,
          node: (
            <polygon
              points={ptsAttr}
              fill={fillHex}
              fillOpacity={op}
              stroke={f.smooth ? fillHex : 'none'}
              strokeWidth={f.smooth && !xray ? 0.95 : 0}
              strokeOpacity={f.smooth && !xray ? op : 0}
              strokeLinejoin="round"
            />
          ),
        });
      });

      // 1b) True glossy radial-gradient 3D spheres & oval capsomeres (TMV, ribosomes, eyespots, ganglia, basal collars)
      mesh.spheres.forEach((sp, sIdx) => {
        const p = project(sp.center);
        const perspScale =
          projectionMode === 'orthographic'
            ? scale
            : scale * (camDist / Math.max(scene.radius * 0.4, camDist - p.z));
        const rPx = Math.max(1.8, sp.radius * perspScale);
        const op = xray ? 0.28 : sp.opacity ?? 0.98;
        const effBias = lookingFromAbove ? sp.depthBias ?? 0 : 0;

        if (sp.rx && sp.ry) {
          const rxPx = Math.max(2.2, sp.rx * perspScale);
          const ryPx = Math.max(2.2, sp.ry * perspScale);
          let rotDeg = 0;
          if (sp.dir) {
            const pDir = project(vAdd(sp.center, sp.dir));
            rotDeg = (Math.atan2(pDir.y - p.y, pDir.x - p.x) * 180) / Math.PI;
          }
          drawList.push({
            key: `sph_${mIdx}_${sIdx}`,
            z: p.z + effBias,
            node: (
              <ellipse
                cx={p.x.toFixed(1)}
                cy={p.y.toFixed(1)}
                rx={rxPx.toFixed(1)}
                ry={ryPx.toFixed(1)}
                transform={`rotate(${rotDeg.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                fill={`url(#${uid}_sp_${sp.color})`}
                fillOpacity={op}
                stroke={sp.rimDark ? colorStroke(sp.color) : 'none'}
                strokeWidth={sp.rimDark ? 0.75 : 0}
                strokeOpacity={sp.rimDark ? 0.58 * op : 0}
              />
            ),
          });
        } else {
          drawList.push({
            key: `sph_${mIdx}_${sIdx}`,
            z: p.z + effBias,
            node: (
              <circle
                cx={p.x.toFixed(1)}
                cy={p.y.toFixed(1)}
                r={rPx.toFixed(1)}
                fill={`url(#${uid}_sp_${sp.color})`}
                fillOpacity={op}
                stroke={sp.rimDark ? colorStroke(sp.color) : 'none'}
                strokeWidth={sp.rimDark ? 0.85 : 0}
                strokeOpacity={sp.rimDark ? 0.55 * op : 0}
              />
            ),
          });
        }
      });

      // 1c) Organic tapered 3D curves (viral spikes with flared mushroom/crown heads, curved bacteria pili)
      mesh.curves.forEach((cv, cIdx) => {
        if (cv.pts.length < 2) return;
        const pPts = cv.pts.map(project);
        const avgZ = pPts.reduce((s, p) => s + p.z, 0) / pPts.length;
        const midZ = pPts[pPts.length - 1].z;
        const perspScale =
          projectionMode === 'orthographic'
            ? scale
            : scale * (camDist / Math.max(scene.radius * 0.4, camDist - avgZ));
        const w0 = Math.max(0.8, cv.widthStart * perspScale);
        const w1 = Math.max(0.5, cv.widthEnd * perspScale);
        const op = xray ? 0.28 : cv.opacity ?? 0.96;
        const stalkCol = shadeFaceRgb(cv.color, 0.98, 0.14);
        const outlineCol = colorStroke(cv.color);

        const nodes: React.ReactNode[] = [];
        if (pPts.length === 2) {
          // Build tapered quad stalk for crisp 3D cylinder feel
          const [a, b] = pPts;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dLen = Math.hypot(dx, dy) || 1;
          const nx = -dy / dLen;
          const ny = dx / dLen;
          const h0 = w0 * 0.5;
          const h1 = w1 * 0.5;
          const quad = `${(a.x + nx * h0).toFixed(1)},${(a.y + ny * h0).toFixed(1)} ${(b.x + nx * h1).toFixed(1)},${(b.y + ny * h1).toFixed(1)} ${(b.x - nx * h1).toFixed(1)},${(b.y - ny * h1).toFixed(1)} ${(a.x - nx * h0).toFixed(1)},${(a.y - ny * h0).toFixed(1)}`;
          nodes.push(
            <polygon
              key="stalk"
              points={quad}
              fill={stalkCol}
              fillOpacity={op}
              stroke={outlineCol}
              strokeWidth={0.65}
              strokeOpacity={0.55 * op}
              strokeLinejoin="round"
            />
          );
          if (cv.headColor && cv.headRadius) {
            const hr = Math.max(2.6, cv.headRadius * perspScale);
            const angDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
            if (cv.headStyle === 'crown') {
              // Authentic flared bilobed/mushroom influenza glycoprotein head!
              nodes.push(
                <g key="head" transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${angDeg.toFixed(1)})`}>
                  <ellipse
                    cx={(hr * 0.1).toFixed(1)}
                    cy="0"
                    rx={(hr * 0.62).toFixed(1)}
                    ry={(hr * 1.18).toFixed(1)}
                    fill={`url(#${uid}_sp_${cv.headColor})`}
                    fillOpacity={op}
                    stroke={colorStroke(cv.headColor)}
                    strokeWidth={0.85}
                    strokeOpacity={0.72 * op}
                  />
                  <circle
                    cx={(hr * 0.18).toFixed(1)}
                    cy={(-hr * 0.45).toFixed(1)}
                    r={(hr * 0.42).toFixed(1)}
                    fill={`url(#${uid}_sp_${cv.headColor})`}
                    fillOpacity={op}
                  />
                  <circle
                    cx={(hr * 0.18).toFixed(1)}
                    cy={(hr * 0.45).toFixed(1)}
                    r={(hr * 0.42).toFixed(1)}
                    fill={`url(#${uid}_sp_${cv.headColor})`}
                    fillOpacity={op}
                  />
                </g>
              );
            } else {
              nodes.push(
                <circle
                  key="head"
                  cx={b.x.toFixed(1)}
                  cy={b.y.toFixed(1)}
                  r={hr.toFixed(1)}
                  fill={`url(#${uid}_sp_${cv.headColor})`}
                  fillOpacity={op}
                  stroke={colorStroke(cv.headColor)}
                  strokeWidth={0.75}
                />
              );
            }
          }
        } else {
          // Curved organic quadratic hair strand (pili)
          const dStr = pPts.length === 3
            ? `M ${pPts[0].x.toFixed(1)} ${pPts[0].y.toFixed(1)} Q ${pPts[1].x.toFixed(1)} ${pPts[1].y.toFixed(1)} ${pPts[2].x.toFixed(1)} ${pPts[2].y.toFixed(1)}`
            : `M ${pPts.map((pt) => `${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' L ')}`;
          nodes.push(
            <path
              key="hair"
              d={dStr}
              fill="none"
              stroke={outlineCol}
              strokeWidth={(w0 + w1) * 0.52}
              strokeLinecap="round"
              strokeOpacity={op * 0.85}
            />
          );
        }

        drawList.push({
          key: `cv_${mIdx}_${cIdx}`,
          z: (cv.headColor ? (avgZ * 0.5 + midZ * 0.5) : avgZ) + (cv.depthBias ?? 0),
          node: <g>{nodes}</g>,
        });
      });

      // 2) Mesh edges
      mesh.edges.forEach((edge, eIdx) => {
        const pa = project(edge.a);
        const pb = project(edge.b);
        const midZ = (pa.z + pb.z) * 0.5;
        const isBehind = midZ < -scene.radius * 0.18;
        const drawDashed =
          edge.dashed || (showHiddenEdges && !xray && edge.auxiliary && isBehind);
        const bias = edge.alwaysFront ? scene.radius * 5 : isBehind ? -0.05 : 0.12;
        drawList.push({
          key: `edge_${mIdx}_${eIdx}`,
          z: midZ + bias,
          node: (
            <line
              x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y}
              stroke={colorStroke(edge.color)}
              strokeWidth={edge.width ?? 1.6}
              strokeLinecap="round"
              strokeDasharray={drawDashed ? '5 4' : undefined}
              strokeOpacity={edge.alwaysFront ? 0.96 : xray ? 0.85 : isBehind ? 0.52 : 0.88}
            />
          ),
        });
      });
    });

    // 3) Custom 3D elements (polygons, circles, segments, angles)
    scene.els3d.forEach((el, idx) => {
      if (el.type === 'polygon3d') {
        const pts = el.points
          .map((id) => scene.ptsMap.get(id))
          .filter((p): p is Figure3DPoint => Boolean(p));
        if (pts.length < 3) return;
        const projPts = pts.map((p) => project([p.x, p.y, p.z]));
        const avgZ = projPts.reduce((s, p) => s + p.z, 0) / projPts.length;
        const attr = projPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const fillCol = el.fill === 'none' ? 'none' : colorFill(el.fill ?? 'blue');
        drawList.push({
          key: `el_poly_${idx}`,
          z: avgZ + 0.08,
          node: (
            <polygon
              points={attr}
              fill={fillCol}
              fillOpacity={el.fill === 'none' ? 0 : el.fillOpacity ?? 0.38}
              stroke={colorStroke(el.stroke)}
              strokeWidth={2}
              strokeDasharray={el.dashed ? '5 4' : undefined}
              strokeLinejoin="round"
            />
          ),
        });
      } else if (el.type === 'circle3d') {
        const c = scene.ptsMap.get(el.center);
        if (!c) return;
        const n = vNorm(el.normal ?? [0, 0, 1]);
        const ref: Vec3 = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
        const u = vNorm(vCross(n, ref));
        const v = vNorm(vCross(n, u));
        const segs = 32;
        const projPts: Projected[] = [];
        for (let i = 0; i < segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const pt = vAdd([c.x, c.y, c.z], vAdd(vScale(u, el.r * Math.cos(ang)), vScale(v, el.r * Math.sin(ang))));
          projPts.push(project(pt));
        }
        const avgZ = projPts.reduce((s, p) => s + p.z, 0) / projPts.length;
        const attr = projPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const fillCol = el.fill === 'none' ? 'none' : colorFill(el.fill ?? 'blue');
        drawList.push({
          key: `el_circle_${idx}`,
          z: avgZ + 0.1,
          node: (
            <polygon
              points={attr}
              fill={fillCol}
              fillOpacity={el.fill === 'none' ? 0 : el.fillOpacity ?? 0.25}
              stroke={colorStroke(el.stroke ?? 'blue')}
              strokeWidth={2}
              strokeDasharray={el.dashed ? '5 4' : undefined}
            />
          ),
        });
      } else if (el.type === 'segment3d') {
        const pa = scene.ptsMap.get(el.from);
        const pb = scene.ptsMap.get(el.to);
        if (!pa || !pb) return;
        const p1 = project([pa.x, pa.y, pa.z]);
        const p2 = project([pb.x, pb.y, pb.z]);
        const col = colorStroke(el.stroke ?? 'red');
        const dirLen = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const dx = (p2.x - p1.x) / dirLen;
        const dy = (p2.y - p1.y) / dirLen;
        const px = -dy;
        const py = dx;
        const arrowSize = 9;
        drawList.push({
          key: `el_seg_${idx}`,
          z: (p1.z + p2.z) * 0.5 + scene.radius * 4,
          node: (
            <g>
              <line
                x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
                stroke={col}
                strokeWidth={el.width ?? 2.3}
                strokeLinecap="round"
                strokeDasharray={el.dashed ? '6 4' : undefined}
              />
              {el.arrow && (
                <polygon
                  points={`${p2.x},${p2.y} ${p2.x - dx * arrowSize + px * 4.5},${p2.y - dy * arrowSize + py * 4.5} ${p2.x - dx * arrowSize - px * 4.5},${p2.y - dy * arrowSize - py * 4.5}`}
                  fill={col}
                />
              )}
              {el.label && (
                <HaloText
                  x={(p1.x + p2.x) * 0.5}
                  y={(p1.y + p2.y) * 0.5 - 6}
                  textAnchor="middle"
                  fill={colorText(el.stroke ?? 'red')}
                >
                  {formatFigureLabel(el.label)}
                </HaloText>
              )}
            </g>
          ),
        });
      } else if (el.type === 'angle3d') {
        const va = scene.ptsMap.get(el.a);
        const vv = scene.ptsMap.get(el.vertex);
        const vb = scene.ptsMap.get(el.b);
        if (!va || !vv || !vb) return;
        const pV: Vec3 = [vv.x, vv.y, vv.z];
        const uA = vNorm(vSub([va.x, va.y, va.z], pV));
        const uB = vNorm(vSub([vb.x, vb.y, vb.z], pV));
        const rr = el.r ?? Math.min(0.65, scene.radius * 0.16);
        const col = colorStroke(el.color ?? 'red');

        if (el.right) {
          const p1 = project(vAdd(pV, vScale(uA, rr)));
          const p2 = project(vAdd(pV, vAdd(vScale(uA, rr), vScale(uB, rr))));
          const p3 = project(vAdd(pV, vScale(uB, rr)));
          drawList.push({
            key: `el_ang_${idx}`,
            z: p2.z + scene.radius * 4.5,
            node: (
              <polyline
                points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
                fill="none"
                stroke={col}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            ),
          });
        } else {
          const arcPts: Projected[] = [];
          const steps = 12;
          const dot = Math.max(-1, Math.min(1, vDot(uA, uB)));
          const angle = Math.acos(dot);
          const axis = vNorm(vCross(uA, uB));
          const perp = vNorm(vCross(axis, uA));
          for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * angle;
            const dir = vAdd(vScale(uA, Math.cos(t)), vScale(perp, Math.sin(t)));
            arcPts.push(project(vAdd(pV, vScale(dir, rr))));
          }
          const attr = arcPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
          const midP = arcPts[Math.floor(arcPts.length / 2)];
          drawList.push({
            key: `el_ang_${idx}`,
            z: midP.z + scene.radius * 4.5,
            node: (
              <g>
                <polyline points={attr} fill="none" stroke={col} strokeWidth={2} />
                {el.label && (
                  <HaloText
                    x={midP.x}
                    y={midP.y - 6}
                    textAnchor="middle"
                    fill={colorText(el.color ?? 'red')}
                    fontSize={11.5}
                  >
                    {formatFigureLabel(el.label)}
                  </HaloText>
                )}
              </g>
            ),
          });
        }
      }
    });

    drawList.sort((a, b) => a.z - b.z);

    // 4) 3D Coordinate Axes
    const axesNodes = (() => {
      if (!showAxes) return null;
      const len = scene.axisLen;
      const axesDefs: Array<{ end: Vec3; label: string; color: string }> = [
        { end: [len, 0, 0], label: 'س', color: '#EA2B2B' },
        { end: [0, len, 0], label: 'ص', color: '#46A302' },
        { end: [0, 0, len], label: 'ع', color: '#1899D6' },
      ];
      const o = project([0, 0, 0]);
      return (
        <g>
          {axesDefs.map((ax) => {
            const p = project(ax.end);
            const pLbl = project(vScale(ax.end, 1.1));
            const dLen = Math.hypot(p.x - o.x, p.y - o.y) || 1;
            const dx = (p.x - o.x) / dLen;
            const dy = (p.y - o.y) / dLen;
            const px = -dy;
            const py = dx;
            return (
              <g key={ax.label}>
                <line
                  x1={o.x} y1={o.y} x2={p.x} y2={p.y}
                  stroke={ax.color}
                  strokeWidth={2.1}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${p.x},${p.y} ${p.x - dx * 8 + px * 4},${p.y - dy * 8 + py * 4} ${p.x - dx * 8 - px * 4},${p.y - dy * 8 - py * 4}`}
                  fill={ax.color}
                />
                <HaloText x={pLbl.x} y={pLbl.y + 4} textAnchor="middle" fill={ax.color} fontSize={13.5}>
                  {ax.label}
                </HaloText>
              </g>
            );
          })}
        </g>
      );
    })();

    // 5) Foreground labels and points
    const overlayLabels: React.ReactNode[] = [];
    scene.meshes.forEach((mesh, mIdx) => {
      mesh.labels.forEach((lbl, lIdx) => {
        const p = project(lbl.pos);
        overlayLabels.push(
          <HaloText
            key={`ml_${mIdx}_${lIdx}`}
            x={p.x}
            y={p.y + 4}
            textAnchor="middle"
            fill={colorText(lbl.color)}
          >
            {formatFigureLabel(lbl.text)}
          </HaloText>
        );
      });
    });

    scene.els3d.forEach((el, idx) => {
      if (el.type === 'label3d') {
        const p = project([el.x, el.y, el.z]);
        overlayLabels.push(
          <HaloText
            key={`el_lbl_${idx}`}
            x={p.x}
            y={p.y + 4}
            textAnchor="middle"
            fill={colorText(el.color)}
          >
            {formatFigureLabel(el.text)}
          </HaloText>
        );
      } else if (el.type === 'polygon3d' && el.label) {
        const pts = el.points
          .map((id) => scene.ptsMap.get(id))
          .filter((p): p is Figure3DPoint => Boolean(p));
        if (pts.length >= 3) {
          const avg: Vec3 = [
            pts.reduce((s, p) => s + p.x, 0) / pts.length,
            pts.reduce((s, p) => s + p.y, 0) / pts.length,
            pts.reduce((s, p) => s + p.z, 0) / pts.length,
          ];
          const pm = project(avg);
          overlayLabels.push(
            <HaloText key={`plbl_${idx}`} x={pm.x} y={pm.y + 4} textAnchor="middle" fill={colorText(el.stroke)}>
              {formatFigureLabel(el.label)}
            </HaloText>
          );
        }
      }
    });

    const pointNodes = scene.pts3d.map((pt) => {
      const p = project([pt.x, pt.y, pt.z]);
      const col = colorStroke(pt.color ?? 'ink');
      if (!pt.dot && !pt.label) return null;
      return (
        <g key={`pt_${pt.id}`}>
          {pt.dot && (
            <circle cx={p.x} cy={p.y} r={4.2} fill={col} stroke="#FFFFFF" strokeWidth={1.8} />
          )}
          {pt.label && (
            <HaloText
              x={p.x}
              y={p.y - (pt.dot ? 10 : -4)}
              textAnchor="middle"
              fill={colorText(pt.color ?? 'ink')}
            >
              {formatFigureLabel(pt.label)}
            </HaloText>
          )}
        </g>
      );
    });

    const calloutNodes: React.ReactNode[] = [];
    if (showCallouts) {
      interface CalloutLayout {
        idx: number;
        p1: Projected;
        bx: number;
        by: number;
        boxW: number;
        boxH: number;
        isPin: boolean;
        col: string;
        txtCol: string;
        formatted: string;
      }
      const layouts: CalloutLayout[] = [];
      scene.els3d.forEach((el, idx) => {
        if (el.type !== 'callout3d') return;
        const tgt: Vec3 | null =
          typeof el.target === 'string'
            ? (() => {
                const pt = scene.ptsMap.get(el.target);
                return pt ? [pt.x, pt.y, pt.z] : null;
              })()
            : el.target;
        if (!tgt) return;
        const lblPos: Vec3 = el.at ?? vAdd(tgt, el.offset ?? [1.5, 0, 1.2]);
        const p1 = project(tgt);
        const p2 = project(lblPos);
        const formatted = formatFigureLabel(el.text);
        const isPin = formatted.length <= 2;
        const boxW = isPin ? 26 : Math.max(54, Math.min(185, formatted.length * 7.8 + 24));
        const boxH = isPin ? 26 : 24;
        const bx = Math.max(boxW * 0.5 + 8, Math.min(W - boxW * 0.5 - 8, p2.x));
        const by = Math.max(boxH * 0.5 + 8, Math.min(H - boxH * 0.5 - 8, p2.y));
        layouts.push({
          idx,
          p1,
          bx,
          by,
          boxW,
          boxH,
          isPin,
          col: colorStroke(el.color ?? 'blue'),
          txtCol: colorText(el.color ?? 'ink'),
          formatted,
        });
      });

      // Gentle vertical collision push-apart on left & right sides so badges never overlap
      const resolveSide = (side: CalloutLayout[]) => {
        side.sort((a, b) => a.by - b.by);
        for (let i = 1; i < side.length; i++) {
          const prev = side[i - 1];
          const cur = side[i];
          const minGap = (prev.boxH + cur.boxH) * 0.5 + 6;
          if (cur.by - prev.by < minGap) {
            cur.by = Math.min(H - cur.boxH * 0.5 - 8, prev.by + minGap);
          }
        }
      };
      resolveSide(layouts.filter((l) => l.bx >= W * 0.5));
      resolveSide(layouts.filter((l) => l.bx < W * 0.5));

      layouts.forEach((l) => {
        const { idx, p1, bx, by, boxW, boxH, isPin, col, txtCol, formatted } = l;
        const edgeX = bx >= p1.x ? bx - boxW * 0.5 + (isPin ? 3 : 2) : bx + boxW * 0.5 - (isPin ? 3 : 2);
        const elbowX = bx >= p1.x ? Math.max(p1.x, edgeX - 12) : Math.min(p1.x, edgeX + 12);

        calloutNodes.push(
          <g key={`co_${idx}`}>
            <polyline
              points={`${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${elbowX.toFixed(1)},${by.toFixed(1)} ${edgeX.toFixed(1)},${by.toFixed(1)}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={4.2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeOpacity={0.95}
            />
            <polyline
              points={`${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${elbowX.toFixed(1)},${by.toFixed(1)} ${edgeX.toFixed(1)},${by.toFixed(1)}`}
              fill="none"
              stroke={col}
              strokeWidth={1.85}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx={p1.x} cy={p1.y} r={5.4} fill="#FFFFFF" fillOpacity={0.85} />
            <circle cx={p1.x} cy={p1.y} r={3.6} fill={col} stroke="#FFFFFF" strokeWidth={1.2} />
            {isPin ? (
              <g filter={`url(#${uid}_dropshadow)`}>
                <circle
                  cx={bx}
                  cy={by}
                  r={12.5}
                  fill="#FFFFFF"
                  stroke={col}
                  strokeWidth={2.2}
                />
                <text
                  x={bx}
                  y={by + 4.5}
                  textAnchor="middle"
                  fontFamily={FONT_STACK}
                  fontWeight={900}
                  fontSize={12.5}
                  fill={txtCol}
                  style={{ userSelect: 'none' }}
                >
                  {formatted}
                </text>
              </g>
            ) : (
              <g filter={`url(#${uid}_dropshadow)`}>
                <rect
                  x={bx - boxW * 0.5}
                  y={by - boxH * 0.5}
                  width={boxW}
                  height={boxH}
                  rx={9}
                  fill="#FFFFFF"
                  fillOpacity={0.97}
                  stroke={col}
                  strokeWidth={1.7}
                />
                <text
                  x={bx}
                  y={by + 4}
                  textAnchor="middle"
                  fontFamily={FONT_STACK}
                  fontWeight={800}
                  fontSize={11.5}
                  fill={txtCol}
                  style={{ userSelect: 'none' }}
                >
                  {formatted}
                </text>
              </g>
            )}
          </g>
        );
      });
    }

    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full h-auto block touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <defs>
          <radialGradient id={`${uid}_bg`} cx="50%" cy="42%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F1F5F9" />
          </radialGradient>
          <radialGradient id={`${uid}_shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0F172A" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#0F172A" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </radialGradient>
          <filter id={`${uid}_dropshadow`} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="1.4" stdDeviation="1.8" floodColor="#0F172A" floodOpacity="0.14" />
          </filter>
          {ALL_3D_COLORS.map((c) => (
            <radialGradient key={c} id={`${uid}_sp_${c}`} cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor={shadeFaceRgb(c, 1.18, 0.42)} />
              <stop offset="48%" stopColor={shadeFaceRgb(c, 1.0, 0.06)} />
              <stop offset="100%" stopColor={shadeFaceRgb(c, 0.56, 0, 0.25)} />
            </radialGradient>
          ))}
        </defs>
        <rect width={W} height={H} fill={`url(#${uid}_bg)`} />
        {gridElements}
        {shadowNode}
        {axesNodes}
        {drawList.map((d) => (
          <React.Fragment key={d.key}>{d.node}</React.Fragment>
        ))}
        {pointNodes}
        {overlayLabels}
        {calloutNodes}
      </svg>
    );
  };

  return (
    <>
      <div
        className={`rounded-2xl border-2 border-[#E5E5E5] bg-white p-2.5 sm:p-3 flex flex-col gap-2 ${className}`}
        dir="rtl"
      >
        {/* العنوان وشريط التكبير */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="px-2 py-0.5 rounded-lg bg-[#E8F8FF] border border-[#1CB0F6] text-[#0A84C1] text-[10px] font-black flex items-center gap-1 shrink-0">
              <Box className="w-3 h-3" /> 3D
            </span>
            {figure.title && (
              <h4 className="text-xs sm:text-sm font-black text-[#3C3C3C] truncate">
                {figure.title}
              </h4>
            )}
          </div>
          {allowZoom && (
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="w-7 h-7 rounded-xl border-2 border-[#E5E5E5] hover:border-[#1CB0F6] text-[#777777] hover:text-[#1899D6] flex items-center justify-center bg-white shrink-0 cursor-pointer transition-colors"
              title="تكبير المجسم ثلاثي الأبعاد"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* لوحة الرسم التفاعلية */}
        <div dir="ltr" className="rounded-xl bg-[#FAFAFA] border border-[#ECECEC] overflow-hidden relative">
          {renderSvg(false)}
          <div className="pointer-events-none absolute bottom-1.5 right-2 px-2 py-0.5 rounded-lg bg-white/85 border border-[#E5E5E5] text-[10px] font-bold text-[#777777]">
            اسحب للتدوير 360°
          </div>
        </div>

        {/* شريط تحكم خفيف موحّد أسفل المجسم */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'iso', label: 'متساوي' },
                { id: 'front', label: 'أمامي' },
                { id: 'side', label: 'جانبي' },
                { id: 'top', label: 'علوي' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => applyPresetView(v.id)}
                className="px-2 py-1 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F3F8FC] hover:border-[#1CB0F6] text-[10px] font-black text-[#555555] cursor-pointer"
              >
                {v.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {hasCallouts && (
              <button
                type="button"
                onClick={() => setShowCallouts((v) => !v)}
                className={`px-2 py-1 rounded-lg border text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                  showCallouts
                    ? 'bg-[#E8F8FF] border-[#1CB0F6] text-[#0A84C1]'
                    : 'bg-white border-[#E5E5E5] text-[#555555]'
                }`}
                title="إظهار أو إخفاء التسميات التشريحية للاختبار الذاتي"
              >
                <Tag className="w-3 h-3" />
                تسميات
              </button>
            )}
            <button
              type="button"
              onClick={() => setXray((v) => !v)}
              className={`px-2 py-1 rounded-lg border text-[10px] font-black flex items-center gap-1 cursor-pointer ${
                xray
                  ? 'bg-[#F5ECFF] border-[#A560E8] text-[#8938D6]'
                  : 'bg-white border-[#E5E5E5] text-[#555555]'
              }`}
              title="تبديل وضع الشفافية لرؤية الحواف والأقطار الداخلية"
            >
              {xray ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {xray ? 'مجسّم' : 'شفاف'}
            </button>
            <button
              type="button"
              onClick={() => setZoomFactor((z) => Math.max(0.55, +(z - 0.15).toFixed(2)))}
              className="w-6 h-6 rounded-lg border border-[#E5E5E5] bg-white text-[#555555] hover:border-[#1CB0F6] flex items-center justify-center cursor-pointer"
              title="تصغير"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setZoomFactor((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
              className="w-6 h-6 rounded-lg border border-[#E5E5E5] bg-white text-[#555555] hover:border-[#1CB0F6] flex items-center justify-center cursor-pointer"
              title="تكبير"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-6 h-6 rounded-lg border border-[#E5E5E5] bg-white text-[#555555] hover:border-[#A560E8] flex items-center justify-center cursor-pointer"
              title="إعادة ضبط الزاوية"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {figure.caption && (
          <p className="text-xs font-extrabold text-[#777777] text-center">
            {figure.caption}
          </p>
        )}
      </div>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFullscreen(false)}
          dir="rtl"
        >
          <div
            className="duo-card bg-white w-full max-w-3xl p-4 sm:p-5 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-base font-black text-[#3C3C3C] flex items-center gap-2">
                <Box className="w-5 h-5 text-[#1CB0F6]" />
                {figure.title || 'عرض المجسم ثلاثي الأبعاد'}
              </h4>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="duo-btn duo-btn-ghost w-9 h-9 p-0"
                title="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div dir="ltr" className="rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] overflow-hidden">
              {renderSvg(true)}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'iso', label: 'متساوي' },
                    { id: 'front', label: 'أمامي' },
                    { id: 'side', label: 'جانبي' },
                    { id: 'top', label: 'علوي' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => applyPresetView(v.id)}
                    className="px-3 py-1.5 rounded-xl border-2 border-[#E5E5E5] bg-white hover:border-[#1CB0F6] text-xs font-black text-[#3C3C3C] cursor-pointer"
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {hasCallouts && (
                  <button
                    type="button"
                    onClick={() => setShowCallouts((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl border-2 text-xs font-black flex items-center gap-1 cursor-pointer ${
                      showCallouts
                        ? 'bg-[#E8F8FF] border-[#1CB0F6] text-[#0A84C1]'
                        : 'bg-white border-[#E5E5E5] text-[#3C3C3C]'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" /> {showCallouts ? 'إخفاء التسميات' : 'إظهار التسميات'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setXray((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border-2 text-xs font-black flex items-center gap-1 cursor-pointer ${
                    xray
                      ? 'bg-[#F5ECFF] border-[#A560E8] text-[#8938D6]'
                      : 'bg-white border-[#E5E5E5] text-[#3C3C3C]'
                  }`}
                >
                  {xray ? 'عرض مجسّم' : 'عرض شفاف (X-Ray)'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-xl border-2 border-[#E5E5E5] bg-white text-xs font-black text-[#3C3C3C] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> إعادة الضبط
                </button>
              </div>
            </div>
            {figure.caption && (
              <p className="text-sm font-extrabold text-[#777777] text-center">
                {figure.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
