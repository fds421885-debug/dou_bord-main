import type {
  Figure3DDimensionLabels,
  Figure3DElement,
  Figure3DPoint,
  Figure3DSolid,
  Figure3DSolidType,
  Figure3DView,
  FigureColor,
  QuizFigure,
  Vec3,
} from './types';
import { toNumber } from './quizChart';

export const FIGURE3D_LIMITS = {
  maxSolids: 40,
  maxPoints: 500,
  maxElements: 500,
  maxPolyVertices: 400,
  maxPolyFaces: 400,
  label: 60,
  id: 32,
  coordAbs: 1000,
} as const;

const VALID_COLORS = new Set<FigureColor>([
  'ink',
  'blue',
  'green',
  'gold',
  'purple',
  'red',
  'gray',
  'white',
]);

const COLOR_ALIASES: Record<string, FigureColor> = {
  black: 'ink',
  dark: 'ink',
  slate: 'ink',
  sky: 'blue',
  cyan: 'blue',
  emerald: 'green',
  yellow: 'gold',
  amber: 'gold',
  orange: 'gold',
  violet: 'purple',
  pink: 'red',
  rose: 'red',
  grey: 'gray',
  transparent: 'white',
};

const SOLID_TYPE_ALIASES: Record<string, Figure3DSolidType> = {
  cube: 'cube',
  مكعب: 'cube',
  box: 'box',
  cuboid: 'box',
  rectangular_prism: 'box',
  rectangularprism: 'box',
  rect_prism: 'box',
  'متوازي مستطيلات': 'box',
  cylinder: 'cylinder',
  أسطوانة: 'cylinder',
  اسطوانة: 'cylinder',
  cone: 'cone',
  مخروط: 'cone',
  frustum: 'frustum',
  truncated_cone: 'frustum',
  'مخروط ناقص': 'frustum',
  sphere: 'sphere',
  ball: 'sphere',
  كرة: 'sphere',
  hemisphere: 'hemisphere',
  half_sphere: 'hemisphere',
  'نصف كرة': 'hemisphere',
  pyramid: 'pyramid',
  square_pyramid: 'pyramid',
  triangular_pyramid: 'pyramid',
  هرم: 'pyramid',
  prism: 'prism',
  triangular_prism: 'prism',
  hexagonal_prism: 'prism',
  pentagonal_prism: 'prism',
  منشور: 'prism',
  tetrahedron: 'tetrahedron',
  'رباعي وجوه': 'tetrahedron',
  octahedron: 'octahedron',
  'ثماني وجوه': 'octahedron',
  torus: 'torus',
  donut: 'torus',
  طوق: 'torus',
  plane: 'plane',
  floor: 'plane',
  cross_section: 'plane',
  مستوى: 'plane',
  polyhedron: 'polyhedron',
  custom: 'polyhedron',
  mesh: 'polyhedron',
  مجسم: 'polyhedron',
};

function cleanStr(v: unknown, max: number): string {
  if (typeof v === 'string') return v.trim().slice(0, max);
  if (typeof v === 'number' && Number.isFinite(v)) return String(v).slice(0, max);
  return '';
}

function clampCoord(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(-FIGURE3D_LIMITS.coordAbs, Math.min(FIGURE3D_LIMITS.coordAbs, +n.toFixed(4)));
}

function clampPos(n: number | null, fallback: number, min = 0.05, max = 500): number {
  if (n === null || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, +n.toFixed(4)));
}

function normColor(raw: unknown, fallback: FigureColor = 'blue'): FigureColor {
  if (typeof raw !== 'string') return fallback;
  const k = raw.trim().toLowerCase();
  if (VALID_COLORS.has(k as FigureColor)) return k as FigureColor;
  return COLOR_ALIASES[k] ?? fallback;
}

function normFill(raw: unknown): FigureColor | 'none' | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase();
  if (k === 'none' || k === 'transparent' || k === 'بلا') return 'none';
  if (VALID_COLORS.has(k as FigureColor)) return k as FigureColor;
  return COLOR_ALIASES[k];
}

function unwrapArr(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    if (Array.isArray(o.cells)) return o.cells;
    if (Array.isArray(o.items)) return o.items;
    if (Array.isArray(o.row)) return o.row;
  }
  return [];
}

function parseVec3(raw: unknown, fallback: Vec3 = [0, 0, 0]): Vec3 {
  const arr = unwrapArr(raw);
  if (arr.length >= 3) {
    const x = toNumber(arr[0]);
    const y = toNumber(arr[1]);
    const z = toNumber(arr[2]);
    if (x !== null && y !== null && z !== null) {
      return [clampCoord(x), clampCoord(y), clampCoord(z)];
    }
  }
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>;
    const x = toNumber(o.x);
    const y = toNumber(o.y);
    const z = toNumber(o.z);
    if (x !== null || y !== null || z !== null) {
      return [clampCoord(x ?? 0), clampCoord(y ?? 0), clampCoord(z ?? 0)];
    }
  }
  return [...fallback] as Vec3;
}

function parseDimLabels(raw: unknown): Figure3DDimensionLabels | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const out: Figure3DDimensionLabels = {};
  const keys: (keyof Figure3DDimensionLabels)[] = [
    'side',
    'width',
    'depth',
    'height',
    'radius',
    'topRadius',
    'bottomRadius',
    'slant',
    'base',
    'diagonal',
    'tubeRadius',
  ];
  for (const k of keys) {
    const s = cleanStr(o[k], FIGURE3D_LIMITS.label);
    if (s) out[k] = s;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function isFigure3D(fig: QuizFigure | null | undefined): boolean {
  if (!fig || typeof fig !== 'object') return false;
  if (fig.mode === '3d') return true;
  if (Array.isArray(fig.solids3d) && fig.solids3d.length > 0) return true;
  if (Array.isArray(fig.points3d) && fig.points3d.length > 0) return true;
  if (Array.isArray(fig.elements3d) && fig.elements3d.length > 0) return true;
  return false;
}

export function parseFigure3DView(raw: unknown): Figure3DView | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const yaw = toNumber(o.yawDeg ?? o.yaw);
  const pitch = toNumber(o.pitchDeg ?? o.pitch);
  const zoom = toNumber(o.zoom);
  const fov = toNumber(o.fov);
  const opacity = toNumber(o.opacity);
  const projection =
    o.projection === 'orthographic' || o.projection === 'ortho'
      ? 'orthographic'
      : o.projection === 'perspective'
      ? 'perspective'
      : undefined;

  const out: Figure3DView = {
    ...(yaw !== null ? { yawDeg: Math.max(-360, Math.min(360, +yaw.toFixed(2))) } : {}),
    ...(pitch !== null ? { pitchDeg: Math.max(-85, Math.min(85, +pitch.toFixed(2))) } : {}),
    ...(zoom !== null ? { zoom: Math.max(0.4, Math.min(3, +zoom.toFixed(3))) } : {}),
    ...(projection ? { projection } : {}),
    ...(fov !== null ? { fov: Math.max(20, Math.min(100, +fov.toFixed(1))) } : {}),
    ...(typeof o.showAxes === 'boolean' ? { showAxes: o.showAxes } : {}),
    ...(typeof o.showFloorGrid === 'boolean' ? { showFloorGrid: o.showFloorGrid } : {}),
    ...(typeof o.wireframe === 'boolean' ? { wireframe: o.wireframe } : {}),
    ...(typeof o.showHiddenEdges === 'boolean' ? { showHiddenEdges: o.showHiddenEdges } : {}),
    ...(typeof o.showShadow === 'boolean' ? { showShadow: o.showShadow } : {}),
    ...(opacity !== null ? { opacity: Math.max(0.05, Math.min(1, +opacity.toFixed(2))) } : {}),
  };
  return Object.keys(out).length > 0 ? out : undefined;
}

export function parseFigure3DParts(o: Record<string, unknown>): {
  mode?: '2d' | '3d';
  view3d?: Figure3DView;
  solids3d: Figure3DSolid[];
  points3d: Figure3DPoint[];
  elements3d: Figure3DElement[];
  warnings: string[];
} {
  const warnings: string[] = [];
  const rawMode = typeof o.mode === 'string' ? o.mode.trim().toLowerCase() : '';
  const rawSolids = Array.isArray(o.solids3d)
    ? o.solids3d
    : Array.isArray(o.solids)
    ? o.solids
    : Array.isArray(o.objects3d)
    ? o.objects3d
    : [];
  const rawPoints = Array.isArray(o.points3d) ? o.points3d : [];
  const rawElements = Array.isArray(o.elements3d) ? o.elements3d : [];

  const solids3d: Figure3DSolid[] = [];
  for (let i = 0; i < rawSolids.length && solids3d.length < FIGURE3D_LIMITS.maxSolids; i++) {
    const item = rawSolids[i];
    if (!item || typeof item !== 'object') continue;
    const so = item as Record<string, unknown>;
    const rawType = String(so.type ?? so.kind ?? '').trim().toLowerCase();
    const mappedType = SOLID_TYPE_ALIASES[rawType];
    if (!mappedType) {
      warnings.push(`نوع مجسم ثلاثي الأبعاد غير معروف: "${rawType}".`);
      continue;
    }

    let sides = toNumber(so.sides ?? so.baseSides);
    if (rawType === 'triangular_prism' || rawType === 'triangular_pyramid') sides = 3;
    else if (rawType === 'square_pyramid') sides = 4;
    else if (rawType === 'pentagonal_prism') sides = 5;
    else if (rawType === 'hexagonal_prism') sides = 6;
    const cleanSides =
      sides !== null ? Math.max(3, Math.min(32, Math.round(sides))) : mappedType === 'prism' ? 3 : 4;

    const origin = so.origin !== undefined || so.center !== undefined
      ? parseVec3(so.origin ?? so.center)
      : undefined;
    const rotation = so.rotation !== undefined ? parseVec3(so.rotation) : undefined;
    const color = so.color ? normColor(so.color, 'blue') : undefined;
    const stroke = so.stroke ? normColor(so.stroke, 'ink') : undefined;
    const opacity = toNumber(so.opacity);
    const label = cleanStr(so.label, FIGURE3D_LIMITS.label);
    const id = cleanStr(so.id, FIGURE3D_LIMITS.id);
    const dimensionLabels = parseDimLabels(so.dimensionLabels ?? so.dims);

    const solid: Figure3DSolid = {
      ...(id ? { id } : {}),
      type: mappedType,
      ...(origin ? { origin } : {}),
      ...(rotation ? { rotation } : {}),
      ...(color ? { color } : {}),
      ...(stroke ? { stroke } : {}),
      ...(opacity !== null ? { opacity: Math.max(0.05, Math.min(1, +opacity.toFixed(2))) } : {}),
      ...(label ? { label } : {}),
      ...(dimensionLabels ? { dimensionLabels } : {}),
      ...(typeof so.showHidden === 'boolean' ? { showHidden: so.showHidden } : {}),
      ...(typeof so.showAxis === 'boolean' ? { showAxis: so.showAxis } : {}),
      ...(typeof so.showRadius === 'boolean' ? { showRadius: so.showRadius } : {}),
      ...(typeof so.showSlant === 'boolean' ? { showSlant: so.showSlant } : {}),
      ...(typeof so.showDiagonals === 'boolean' ? { showDiagonals: so.showDiagonals } : {}),
      ...(typeof so.showEquator === 'boolean' ? { showEquator: so.showEquator } : {}),
      ...(typeof so.showMeridian === 'boolean' ? { showMeridian: so.showMeridian } : {}),
      ...(typeof so.showCenter === 'boolean' ? { showCenter: so.showCenter } : {}),
      ...(typeof so.inverted === 'boolean' ? { inverted: so.inverted } : {}),
      ...(typeof so.openTop === 'boolean' ? { openTop: so.openTop } : {}),
    };

    if (mappedType === 'cube') {
      solid.side = clampPos(toNumber(so.side ?? so.size ?? so.width), 4);
    } else if (mappedType === 'box') {
      solid.width = clampPos(toNumber(so.width ?? so.dx ?? so.length ?? so.side), 5);
      solid.depth = clampPos(toNumber(so.depth ?? so.dy ?? so.width), 3.5);
      solid.height = clampPos(toNumber(so.height ?? so.dz), 3);
    } else if (mappedType === 'cylinder') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), 2);
      solid.height = clampPos(toNumber(so.height ?? so.h), 4.5);
    } else if (mappedType === 'cone') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), 2.2);
      solid.height = clampPos(toNumber(so.height ?? so.h), 4.5);
    } else if (mappedType === 'frustum') {
      solid.bottomRadius = clampPos(toNumber(so.bottomRadius ?? so.r1 ?? so.radius), 2.6);
      solid.topRadius = clampPos(toNumber(so.topRadius ?? so.r2), 1.3);
      solid.height = clampPos(toNumber(so.height ?? so.h), 3.8);
    } else if (mappedType === 'sphere' || mappedType === 'hemisphere') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), 2.5);
    } else if (mappedType === 'pyramid' || mappedType === 'prism') {
      solid.sides = cleanSides;
      const sideArg = toNumber(so.side ?? so.baseWidth ?? so.width);
      const radArg = toNumber(so.radius ?? so.r);
      if (radArg !== null) {
        solid.radius = clampPos(radArg, 2.4);
      } else if (sideArg !== null) {
        const s = clampPos(sideArg, 4);
        solid.width = s;
        solid.radius = +((s / (2 * Math.sin(Math.PI / cleanSides))).toFixed(4));
      } else {
        solid.radius = 2.4;
      }
      solid.height = clampPos(toNumber(so.height ?? so.h), 4.2);
    } else if (mappedType === 'tetrahedron' || mappedType === 'octahedron') {
      const sideArg = toNumber(so.side ?? so.size);
      const radArg = toNumber(so.radius ?? so.r);
      if (radArg !== null) solid.radius = clampPos(radArg, 2.6);
      else if (sideArg !== null) {
        solid.side = clampPos(sideArg, 4);
        solid.radius =
          mappedType === 'tetrahedron'
            ? +(solid.side * Math.sqrt(6) / 4).toFixed(4)
            : +(solid.side / Math.SQRT2).toFixed(4);
      } else {
        solid.radius = 2.6;
      }
    } else if (mappedType === 'torus') {
      solid.radius = clampPos(toNumber(so.radius ?? so.majorRadius ?? so.R), 2.6);
      solid.tubeRadius = clampPos(toNumber(so.tubeRadius ?? so.minorRadius ?? so.r), 0.75, 0.05, solid.radius * 0.9);
    } else if (mappedType === 'plane') {
      solid.width = clampPos(toNumber(so.width ?? so.dx), 6);
      solid.depth = clampPos(toNumber(so.depth ?? so.dy ?? so.height), 6);
    } else if (mappedType === 'polyhedron') {
      const rawVerts = Array.isArray(so.vertices) ? so.vertices : [];
      const vertices: Vec3[] = [];
      for (let v = 0; v < rawVerts.length && v < FIGURE3D_LIMITS.maxPolyVertices; v++) {
        vertices.push(parseVec3(rawVerts[v]));
      }
      const rawFaces = Array.isArray(so.faces) ? so.faces : [];
      const faces: number[][] = [];
      for (let f = 0; f < rawFaces.length && f < FIGURE3D_LIMITS.maxPolyFaces; f++) {
        const rf = unwrapArr(rawFaces[f]);
        if (rf.length === 0) continue;
        const cleanIdx = rf
          .map((idx) => Math.round(toNumber(idx) ?? -1))
          .filter((idx) => idx >= 0 && idx < vertices.length);
        if (cleanIdx.length >= 3) faces.push(cleanIdx);
      }
      const rawEdges = Array.isArray(so.edges) ? so.edges : [];
      const edges: [number, number][] = [];
      for (const re of rawEdges) {
        const pair = unwrapArr(re);
        if (pair.length < 2) continue;
        const a = Math.round(toNumber(pair[0]) ?? -1);
        const b = Math.round(toNumber(pair[1]) ?? -1);
        if (a >= 0 && a < vertices.length && b >= 0 && b < vertices.length && a !== b) {
          edges.push([a, b]);
        }
      }
      if (vertices.length < 3 || (faces.length === 0 && edges.length === 0)) {
        warnings.push('مجسم مخصص (polyhedron) غير مكتمل وتم تجاهله.');
        continue;
      }
      solid.vertices = vertices;
      solid.faces = faces;
      if (edges.length > 0) solid.edges = edges;
    }

    solids3d.push(solid);
  }

  const points3d: Figure3DPoint[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < rawPoints.length && points3d.length < FIGURE3D_LIMITS.maxPoints; i++) {
    const item = rawPoints[i];
    if (!item || typeof item !== 'object') continue;
    const po = item as Record<string, unknown>;
    const x = toNumber(po.x);
    const y = toNumber(po.y);
    const z = toNumber(po.z);
    if (x === null || y === null || z === null) continue;
    let id = cleanStr(po.id ?? po.name, FIGURE3D_LIMITS.id);
    if (!id) id = `P${i + 1}`;
    if (usedIds.has(id)) {
      let k = 2;
      while (usedIds.has(`${id}_${k}`)) k++;
      id = `${id}_${k}`;
    }
    usedIds.add(id);
    const label = cleanStr(po.label, FIGURE3D_LIMITS.label);
    const color = po.color ? normColor(po.color, 'ink') : undefined;
    points3d.push({
      id,
      x: clampCoord(x),
      y: clampCoord(y),
      z: clampCoord(z),
      ...(label ? { label } : {}),
      ...(po.dot === true ? { dot: true } : {}),
      ...(color ? { color } : {}),
    });
  }

  const elements3d: Figure3DElement[] = [];
  for (let i = 0; i < rawElements.length && elements3d.length < FIGURE3D_LIMITS.maxElements; i++) {
    const elRaw = rawElements[i];
    if (!elRaw || typeof elRaw !== 'object') continue;
    const eo = elRaw as Record<string, unknown>;
    const t = String(eo.type ?? eo.kind ?? '').trim().toLowerCase();

    if (t === 'segment3d' || t === 'segment' || t === 'line3d' || t === 'vector3d') {
      const from = cleanStr(eo.from, FIGURE3D_LIMITS.id);
      const to = cleanStr(eo.to, FIGURE3D_LIMITS.id);
      if (!from || !to || !usedIds.has(from) || !usedIds.has(to) || from === to) continue;
      const stroke = eo.stroke ? normColor(eo.stroke, 'red') : undefined;
      const label = cleanStr(eo.label, FIGURE3D_LIMITS.label);
      const width = toNumber(eo.width);
      elements3d.push({
        type: 'segment3d',
        from,
        to,
        ...(stroke ? { stroke } : {}),
        ...(eo.dashed === true ? { dashed: true } : {}),
        ...(eo.arrow === true || t === 'vector3d' ? { arrow: true } : {}),
        ...(width !== null ? { width: Math.max(1, Math.min(8, width)) } : {}),
        ...(label ? { label } : {}),
      });
    } else if (t === 'polygon3d' || t === 'polygon' || t === 'face') {
      const rawPts = Array.isArray(eo.points) ? eo.points : [];
      const ids = rawPts.map((p) => cleanStr(p, FIGURE3D_LIMITS.id)).filter((id) => usedIds.has(id));
      if (ids.length < 3) continue;
      const fill = normFill(eo.fill);
      const fillOpacity = toNumber(eo.fillOpacity);
      const stroke = eo.stroke ? normColor(eo.stroke, 'ink') : undefined;
      const label = cleanStr(eo.label, FIGURE3D_LIMITS.label);
      elements3d.push({
        type: 'polygon3d',
        points: ids,
        ...(fill ? { fill } : {}),
        ...(fillOpacity !== null ? { fillOpacity: Math.max(0, Math.min(1, fillOpacity)) } : {}),
        ...(stroke ? { stroke } : {}),
        ...(eo.dashed === true ? { dashed: true } : {}),
        ...(label ? { label } : {}),
      });
    } else if (t === 'circle3d' || t === 'circle' || t === 'disk3d') {
      const center = cleanStr(eo.center, FIGURE3D_LIMITS.id);
      const r = toNumber(eo.r ?? eo.radius);
      if (!center || !usedIds.has(center) || r === null || r <= 0) continue;
      const normal = eo.normal !== undefined ? parseVec3(eo.normal, [0, 0, 1]) : [0, 0, 1] as Vec3;
      const fill = normFill(eo.fill);
      const fillOpacity = toNumber(eo.fillOpacity);
      const stroke = eo.stroke ? normColor(eo.stroke, 'blue') : undefined;
      const label = cleanStr(eo.label, FIGURE3D_LIMITS.label);
      elements3d.push({
        type: 'circle3d',
        center,
        normal,
        r: clampPos(r, 1),
        ...(fill ? { fill } : {}),
        ...(fillOpacity !== null ? { fillOpacity: Math.max(0, Math.min(1, fillOpacity)) } : {}),
        ...(stroke ? { stroke } : {}),
        ...(eo.dashed === true ? { dashed: true } : {}),
        ...(label ? { label } : {}),
      });
    } else if (t === 'angle3d' || t === 'angle') {
      const a = cleanStr(eo.a, FIGURE3D_LIMITS.id);
      const vertex = cleanStr(eo.vertex, FIGURE3D_LIMITS.id);
      const b = cleanStr(eo.b, FIGURE3D_LIMITS.id);
      if (!a || !vertex || !b || !usedIds.has(a) || !usedIds.has(vertex) || !usedIds.has(b)) continue;
      const label = cleanStr(eo.label, FIGURE3D_LIMITS.label);
      const color = eo.color ? normColor(eo.color, 'red') : undefined;
      const r = toNumber(eo.r);
      elements3d.push({
        type: 'angle3d',
        a,
        vertex,
        b,
        ...(label ? { label } : {}),
        ...(eo.right === true ? { right: true } : {}),
        ...(color ? { color } : {}),
        ...(r !== null && r > 0 ? { r: Math.min(20, r) } : {}),
      });
    } else if (t === 'label3d' || t === 'label') {
      const x = toNumber(eo.x);
      const y = toNumber(eo.y);
      const z = toNumber(eo.z);
      const text = cleanStr(eo.text ?? eo.label, FIGURE3D_LIMITS.label);
      if (x === null || y === null || z === null || !text) continue;
      const color = eo.color ? normColor(eo.color, 'ink') : undefined;
      elements3d.push({
        type: 'label3d',
        x: clampCoord(x),
        y: clampCoord(y),
        z: clampCoord(z),
        text,
        ...(color ? { color } : {}),
      });
    }
  }

  const has3D = solids3d.length > 0 || points3d.length > 0 || elements3d.length > 0;
  const view3d = parseFigure3DView(o.view3d ?? o.camera3d);
  const mode: '2d' | '3d' | undefined =
    rawMode === '3d' || has3D ? '3d' : rawMode === '2d' ? '2d' : undefined;

  return { mode, view3d, solids3d, points3d, elements3d, warnings };
}

/* ================================================================== */
/*  عمليات الرياضيات ثلاثية الأبعاد وبناء الشبكات (Meshes)             */
/* ================================================================== */

export function vAdd(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
export function vSub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
export function vScale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}
export function vDot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
export function vCross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
export function vLen(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}
export function vNorm(a: Vec3): Vec3 {
  const l = vLen(a);
  if (l < 1e-9) return [0, 0, 1];
  return [a[0] / l, a[1] / l, a[2] / l];
}
export function vMid(a: Vec3, b: Vec3): Vec3 {
  return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
}

export function rotateVec3Euler(p: Vec3, rotDeg?: Vec3): Vec3 {
  if (!rotDeg || (rotDeg[0] === 0 && rotDeg[1] === 0 && rotDeg[2] === 0)) return p;
  let [x, y, z] = p;
  const rx = (rotDeg[0] * Math.PI) / 180;
  const ry = (rotDeg[1] * Math.PI) / 180;
  const rz = (rotDeg[2] * Math.PI) / 180;

  if (rx !== 0) {
    const c = Math.cos(rx);
    const s = Math.sin(rx);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny;
    z = nz;
  }
  if (ry !== 0) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx;
    z = nz;
  }
  if (rz !== 0) {
    const c = Math.cos(rz);
    const s = Math.sin(rz);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx;
    y = ny;
  }
  return [x, y, z];
}

export interface MeshFace {
  pts: Vec3[];
  color: FigureColor;
  stroke?: FigureColor;
  opacity: number;
  drawBorder?: boolean;
  /** للحفاظ على عدم إظهار حدود داخلية على الأسطوانة/المخروط/الكرة */
  smooth?: boolean;
}

export interface MeshEdge {
  a: Vec3;
  b: Vec3;
  color: FigureColor;
  dashed?: boolean;
  width?: number;
  /** حافة خلفية/مساعدة تُرسم متقطعة تلقائياً في وضع showHidden */
  auxiliary?: boolean;
  /** لرسم خط نصف قطر أو ارتفاع فوق الوجوه */
  alwaysFront?: boolean;
}

export interface MeshLabel {
  pos: Vec3;
  text: string;
  color: FigureColor;
}

export interface BuiltSolidMesh {
  faces: MeshFace[];
  edges: MeshEdge[];
  labels: MeshLabel[];
  points: Vec3[];
}

export function buildSolidMesh(solid: Figure3DSolid, defaultOpacity = 0.86): BuiltSolidMesh {
  const origin: Vec3 = solid.origin ?? [0, 0, 0];
  const rot = solid.rotation;
  const color: FigureColor = solid.color ?? 'blue';
  const stroke: FigureColor = solid.stroke ?? 'ink';
  const opacity = solid.opacity ?? defaultOpacity;
  const dims = solid.dimensionLabels;

  const tx = (p: Vec3): Vec3 => vAdd(origin, rotateVec3Euler(p, rot));

  const faces: MeshFace[] = [];
  const edges: MeshEdge[] = [];
  const labels: MeshLabel[] = [];
  const points: Vec3[] = [];

  const pushFace = (localPts: Vec3[], opts?: Partial<MeshFace>) => {
    const worldPts = localPts.map(tx);
    faces.push({
      pts: worldPts,
      color: opts?.color ?? color,
      stroke: opts?.stroke ?? stroke,
      opacity: opts?.opacity ?? opacity,
      drawBorder: opts?.drawBorder ?? true,
      smooth: opts?.smooth ?? false,
    });
    points.push(...worldPts);
  };

  const pushEdge = (a: Vec3, b: Vec3, opts?: Partial<MeshEdge>) => {
    edges.push({
      a: tx(a),
      b: tx(b),
      color: opts?.color ?? stroke,
      dashed: opts?.dashed,
      width: opts?.width,
      auxiliary: opts?.auxiliary,
      alwaysFront: opts?.alwaysFront,
    });
  };

  const pushLabel = (p: Vec3, text: string | undefined, lblColor: FigureColor = 'ink') => {
    if (!text) return;
    labels.push({ pos: tx(p), text, color: lblColor });
  };

  switch (solid.type) {
    case 'cube':
    case 'box': {
      const w = solid.type === 'cube' ? solid.side ?? 4 : solid.width ?? 5;
      const d = solid.type === 'cube' ? solid.side ?? 4 : solid.depth ?? 3.5;
      const h = solid.type === 'cube' ? solid.side ?? 4 : solid.height ?? 3;
      const hx = w / 2;
      const hy = d / 2;
      const v: Vec3[] = [
        [-hx, -hy, 0], // 0: front-left-bottom
        [hx, -hy, 0],  // 1: front-right-bottom
        [hx, hy, 0],   // 2: back-right-bottom
        [-hx, hy, 0],  // 3: back-left-bottom
        [-hx, -hy, h], // 4: front-left-top
        [hx, -hy, h],  // 5: front-right-top
        [hx, hy, h],   // 6: back-right-top
        [-hx, hy, h],  // 7: back-left-top
      ];
      const fIdx = [
        [0, 3, 2, 1], // bottom
        [4, 5, 6, 7], // top
        [0, 1, 5, 4], // front
        [2, 3, 7, 6], // back
        [1, 2, 6, 5], // right
        [3, 0, 4, 7], // left
      ];
      fIdx.forEach((fi) => pushFace(fi.map((k) => v[k])));

      const ePairs: [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ePairs.forEach(([a, b]) => pushEdge(v[a], v[b], { width: 1.8 }));

      if (solid.showDiagonals) {
        pushEdge(v[0], v[6], { color: 'red', dashed: true, width: 2.2, alwaysFront: true });
        pushEdge(v[0], v[2], { color: 'gold', dashed: true, width: 1.6, alwaysFront: true });
        if (dims?.diagonal) {
          pushLabel(vMid(v[0], v[6]), dims.diagonal, 'red');
        }
      }

      if (solid.type === 'cube') {
        const sLbl = dims?.side ?? dims?.width;
        if (sLbl) pushLabel([0, -hy - 0.35, -0.15], sLbl, 'ink');
        if (dims?.height) pushLabel([hx + 0.4, -hy, h / 2], dims.height, 'ink');
      } else {
        if (dims?.width) pushLabel([0, -hy - 0.38, -0.15], dims.width, 'ink');
        if (dims?.depth) pushLabel([hx + 0.42, 0, -0.1], dims.depth, 'ink');
        if (dims?.height) pushLabel([hx + 0.42, -hy - 0.05, h / 2], dims.height, 'ink');
      }
      if (solid.label) pushLabel([0, 0, h + 0.55], solid.label, color);
      break;
    }

    case 'cylinder': {
      const r = solid.radius ?? 2;
      const h = solid.height ?? 4.5;
      const segs = 28;
      const bot: Vec3[] = [];
      const top: Vec3[] = [];
      for (let i = 0; i < segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const cx = r * Math.cos(ang);
        const cy = r * Math.sin(ang);
        bot.push([cx, cy, 0]);
        top.push([cx, cy, h]);
      }
      pushFace([...bot].reverse(), { smooth: false, drawBorder: false });
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushFace([bot[i], bot[j], top[j], top[i]], { smooth: true, drawBorder: false });
      }
      if (!solid.openTop) {
        pushFace(top, { smooth: false, drawBorder: false });
      }
      // Crisp rim rings
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushEdge(top[i], top[j], { width: 1.6 });
        pushEdge(bot[i], bot[j], { width: 1.6, auxiliary: true });
      }
      if (solid.showAxis !== false && (dims?.height || solid.showAxis)) {
        pushEdge([0, 0, 0], [0, 0, h], { color: 'red', dashed: true, width: 1.8, alwaysFront: true });
        if (dims?.height) pushLabel([0.35, 0, h / 2], dims.height, 'red');
      } else if (dims?.height) {
        pushLabel([r + 0.45, 0, h / 2], dims.height, 'ink');
      }
      if (solid.showRadius !== false && (dims?.radius || solid.showRadius)) {
        pushEdge([0, 0, h], [r, 0, h], { color: 'blue', dashed: true, width: 1.9, alwaysFront: true });
        if (dims?.radius) pushLabel([r * 0.52, -0.25, h + 0.2], dims.radius, 'blue');
      }
      if (solid.label) pushLabel([0, 0, h + 0.7], solid.label, color);
      break;
    }

    case 'cone': {
      const r = solid.radius ?? 2.2;
      const h = solid.height ?? 4.5;
      const segs = 28;
      const apex: Vec3 = [0, 0, h];
      const bot: Vec3[] = [];
      for (let i = 0; i < segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        bot.push([r * Math.cos(ang), r * Math.sin(ang), 0]);
      }
      pushFace([...bot].reverse(), { drawBorder: false });
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushFace([bot[i], bot[j], apex], { smooth: true, drawBorder: false });
      }
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushEdge(bot[i], bot[j], { width: 1.6, auxiliary: true });
      }
      points.push(tx(apex));
      if (solid.showAxis !== false && (dims?.height || solid.showAxis)) {
        pushEdge([0, 0, 0], apex, { color: 'red', dashed: true, width: 1.8, alwaysFront: true });
        if (dims?.height) pushLabel([-0.4, 0, h * 0.48], dims.height, 'red');
      }
      if (solid.showRadius !== false && (dims?.radius || solid.showRadius)) {
        pushEdge([0, 0, 0], [r, 0, 0], { color: 'blue', dashed: true, width: 1.9, alwaysFront: true });
        if (dims?.radius) pushLabel([r * 0.5, -0.35, -0.1], dims.radius, 'blue');
      }
      if (solid.showSlant || dims?.slant) {
        pushEdge([r, 0, 0], apex, { color: 'purple', width: 2, alwaysFront: true });
        if (dims?.slant) pushLabel([r * 0.65, -0.25, h * 0.54], dims.slant, 'purple');
      }
      if (solid.label) pushLabel([0, 0, h + 0.55], solid.label, color);
      break;
    }

    case 'frustum': {
      const rBot = solid.bottomRadius ?? 2.6;
      const rTop = solid.topRadius ?? 1.3;
      const h = solid.height ?? 3.8;
      const segs = 28;
      const bot: Vec3[] = [];
      const top: Vec3[] = [];
      for (let i = 0; i < segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        bot.push([rBot * Math.cos(ang), rBot * Math.sin(ang), 0]);
        top.push([rTop * Math.cos(ang), rTop * Math.sin(ang), h]);
      }
      pushFace([...bot].reverse(), { drawBorder: false });
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushFace([bot[i], bot[j], top[j], top[i]], { smooth: true, drawBorder: false });
      }
      if (!solid.openTop) pushFace(top, { drawBorder: false });
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        pushEdge(top[i], top[j], { width: 1.6 });
        pushEdge(bot[i], bot[j], { width: 1.6, auxiliary: true });
      }
      if (dims?.height || solid.showAxis) {
        pushEdge([0, 0, 0], [0, 0, h], { color: 'red', dashed: true, width: 1.8, alwaysFront: true });
        if (dims?.height) pushLabel([0.35, 0, h * 0.5], dims.height, 'red');
      }
      if (dims?.bottomRadius) {
        pushEdge([0, 0, 0], [rBot, 0, 0], { color: 'blue', dashed: true, width: 1.8, alwaysFront: true });
        pushLabel([rBot * 0.55, -0.35, 0], dims.bottomRadius, 'blue');
      }
      if (dims?.topRadius) {
        pushEdge([0, 0, h], [rTop, 0, h], { color: 'purple', dashed: true, width: 1.8, alwaysFront: true });
        pushLabel([rTop * 0.55, -0.25, h + 0.15], dims.topRadius, 'purple');
      }
      if (solid.label) pushLabel([0, 0, h + 0.6], solid.label, color);
      break;
    }

    case 'sphere':
    case 'hemisphere': {
      const r = solid.radius ?? 2.5;
      const isHemi = solid.type === 'hemisphere';
      const inv = Boolean(solid.inverted);
      const latSteps = isHemi ? 8 : 12;
      const lonSteps = 22;
      const zCenter = isHemi ? (inv ? r : 0) : r;

      const ptAt = (theta: number, phi: number): Vec3 => [
        r * Math.cos(theta) * Math.cos(phi),
        r * Math.cos(theta) * Math.sin(phi),
        zCenter + (inv ? -1 : 1) * r * Math.sin(theta),
      ];

      const startLat = isHemi ? 0 : -latSteps / 2;
      const endLat = isHemi ? latSteps : latSteps / 2;

      for (let la = startLat; la < endLat; la++) {
        const t0 = (la / (isHemi ? latSteps : latSteps / 2)) * (Math.PI / 2);
        const t1 = ((la + 1) / (isHemi ? latSteps : latSteps / 2)) * (Math.PI / 2);
        for (let lo = 0; lo < lonSteps; lo++) {
          const p0 = (lo / lonSteps) * Math.PI * 2;
          const p1 = ((lo + 1) / lonSteps) * Math.PI * 2;
          pushFace([ptAt(t0, p0), ptAt(t0, p1), ptAt(t1, p1), ptAt(t1, p0)], {
            smooth: true,
            drawBorder: false,
          });
        }
      }

      if (isHemi) {
        const rim: Vec3[] = [];
        for (let lo = 0; lo < lonSteps; lo++) {
          const p = (lo / lonSteps) * Math.PI * 2;
          rim.push([r * Math.cos(p), r * Math.sin(p), zCenter]);
        }
        pushFace(inv ? rim : [...rim].reverse(), { drawBorder: false });
        for (let lo = 0; lo < lonSteps; lo++) {
          pushEdge(rim[lo], rim[(lo + 1) % lonSteps], { width: 1.7 });
        }
      } else if (solid.showEquator !== false) {
        for (let lo = 0; lo < lonSteps; lo++) {
          const p0 = (lo / lonSteps) * Math.PI * 2;
          const p1 = ((lo + 1) / lonSteps) * Math.PI * 2;
          pushEdge(ptAt(0, p0), ptAt(0, p1), {
            color: stroke,
            dashed: true,
            width: 1.3,
            alwaysFront: false,
          });
        }
      }

      if (solid.showMeridian) {
        for (let i = 0; i < 24; i++) {
          const a0 = (i / 24) * Math.PI * 2;
          const a1 = ((i + 1) / 24) * Math.PI * 2;
          pushEdge(
            [r * Math.cos(a0), 0, zCenter + r * Math.sin(a0)],
            [r * Math.cos(a1), 0, zCenter + r * Math.sin(a1)],
            { color: stroke, dashed: true, width: 1.1 }
          );
        }
      }

      if (solid.showRadius || dims?.radius) {
        pushEdge([0, 0, zCenter], [r, 0, zCenter], {
          color: 'red',
          width: 2.1,
          alwaysFront: true,
        });
        if (dims?.radius) pushLabel([r * 0.55, 0, zCenter + 0.35], dims.radius, 'red');
      }
      if (solid.label) pushLabel([0, 0, zCenter + (inv ? 0.5 : r + 0.55)], solid.label, color);
      break;
    }

    case 'pyramid': {
      const sides = Math.max(3, Math.min(32, solid.sides ?? 4));
      const r = solid.radius ?? 2.6;
      const h = solid.height ?? 4.4;
      const startAng = sides === 4 ? -Math.PI / 4 : -Math.PI / 2;
      const apex: Vec3 = [0, 0, h];
      const base: Vec3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = startAng + (i / sides) * Math.PI * 2;
        base.push([r * Math.cos(a), r * Math.sin(a), 0]);
      }
      pushFace([...base].reverse());
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        pushFace([base[i], base[j], apex]);
        pushEdge(base[i], base[j], { width: 1.8 });
        pushEdge(base[i], apex, { width: 1.8 });
      }
      if (solid.showAxis !== false && (dims?.height || solid.showAxis)) {
        pushEdge([0, 0, 0], apex, { color: 'red', dashed: true, width: 1.9, alwaysFront: true });
        if (dims?.height) pushLabel([0.35, 0, h * 0.45], dims.height, 'red');
      }
      if (solid.showSlant || dims?.slant) {
        const midBase = vMid(base[0], base[1]);
        pushEdge(midBase, apex, { color: 'purple', width: 2, alwaysFront: true });
        if (dims?.slant) pushLabel(vMid(midBase, apex), dims.slant, 'purple');
      }
      if (dims?.base || dims?.side) {
        pushLabel(vAdd(vMid(base[0], base[1]), [0, -0.35, -0.15]), dims.base ?? dims.side, 'ink');
      }
      if (solid.label) pushLabel([0, 0, h + 0.55], solid.label, color);
      break;
    }

    case 'prism': {
      const sides = Math.max(3, Math.min(32, solid.sides ?? 3));
      const r = solid.radius ?? 2.3;
      const h = solid.height ?? 4.2;
      const startAng = sides === 4 ? -Math.PI / 4 : -Math.PI / 2;
      const bot: Vec3[] = [];
      const top: Vec3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = startAng + (i / sides) * Math.PI * 2;
        bot.push([r * Math.cos(a), r * Math.sin(a), 0]);
        top.push([r * Math.cos(a), r * Math.sin(a), h]);
      }
      pushFace([...bot].reverse());
      pushFace(top);
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        pushFace([bot[i], bot[j], top[j], top[i]]);
        pushEdge(bot[i], bot[j], { width: 1.7 });
        pushEdge(top[i], top[j], { width: 1.7 });
        pushEdge(bot[i], top[i], { width: 1.7 });
      }
      if (dims?.height) pushLabel(vAdd(vMid(bot[0], top[0]), [0.45, 0, 0]), dims.height, 'ink');
      if (dims?.base || dims?.side) {
        pushLabel(vAdd(vMid(bot[0], bot[1]), [0, -0.35, -0.15]), dims.base ?? dims.side, 'ink');
      }
      if (solid.label) pushLabel([0, 0, h + 0.55], solid.label, color);
      break;
    }

    case 'tetrahedron': {
      const r = solid.radius ?? 2.6;
      const hBase = r / 3;
      const rBase = Math.sqrt(r * r - hBase * hBase);
      const zOff = hBase;
      const v: Vec3[] = [
        [0, 0, zOff + r],
        [rBase * Math.cos(-Math.PI / 2), rBase * Math.sin(-Math.PI / 2), 0],
        [rBase * Math.cos((Math.PI * 1) / 6), rBase * Math.sin((Math.PI * 1) / 6), 0],
        [rBase * Math.cos((Math.PI * 5) / 6), rBase * Math.sin((Math.PI * 5) / 6), 0],
      ];
      const fIdx = [
        [1, 3, 2],
        [0, 1, 2],
        [0, 2, 3],
        [0, 3, 1],
      ];
      fIdx.forEach((fi) => pushFace(fi.map((k) => v[k])));
      [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]].forEach(([a, b]) =>
        pushEdge(v[a], v[b], { width: 1.8 })
      );
      if (dims?.side) pushLabel(vMid(v[1], v[2]), dims.side, 'ink');
      if (solid.label) pushLabel([0, 0, zOff + r + 0.55], solid.label, color);
      break;
    }

    case 'octahedron': {
      const r = solid.radius ?? 2.6;
      const zc = r;
      const v: Vec3[] = [
        [r, 0, zc],
        [0, r, zc],
        [-r, 0, zc],
        [0, -r, zc],
        [0, 0, zc + r],
        [0, 0, zc - r],
      ];
      const fIdx = [
        [4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0],
        [5, 1, 0], [5, 2, 1], [5, 3, 2], [5, 0, 3],
      ];
      fIdx.forEach((fi) => pushFace(fi.map((k) => v[k])));
      const seen = new Set<string>();
      fIdx.forEach((fi) => {
        for (let i = 0; i < 3; i++) {
          const a = fi[i];
          const b = fi[(i + 1) % 3];
          const key = a < b ? `${a}_${b}` : `${b}_${a}`;
          if (!seen.has(key)) {
            seen.add(key);
            pushEdge(v[a], v[b], { width: 1.6 });
          }
        }
      });
      if (solid.label) pushLabel([0, 0, zc + r + 0.55], solid.label, color);
      break;
    }

    case 'torus': {
      const R = solid.radius ?? 2.6;
      const r = solid.tubeRadius ?? 0.75;
      const uSegs = 24;
      const vSegs = 12;
      const zc = r;
      const ptAt = (u: number, v: number): Vec3 => [
        (R + r * Math.cos(v)) * Math.cos(u),
        (R + r * Math.cos(v)) * Math.sin(u),
        zc + r * Math.sin(v),
      ];
      for (let i = 0; i < uSegs; i++) {
        const u0 = (i / uSegs) * Math.PI * 2;
        const u1 = ((i + 1) / uSegs) * Math.PI * 2;
        for (let j = 0; j < vSegs; j++) {
          const v0 = (j / vSegs) * Math.PI * 2;
          const v1 = ((j + 1) / vSegs) * Math.PI * 2;
          pushFace([ptAt(u0, v0), ptAt(u1, v0), ptAt(u1, v1), ptAt(u0, v1)], {
            smooth: true,
            drawBorder: false,
          });
        }
      }
      if (dims?.radius) {
        pushEdge([0, 0, zc], [R, 0, zc], { color: 'blue', dashed: true, width: 1.8, alwaysFront: true });
        pushLabel([R * 0.5, 0, zc + 0.3], dims.radius, 'blue');
      }
      if (solid.label) pushLabel([0, 0, zc + r + 0.7], solid.label, color);
      break;
    }

    case 'plane': {
      const hx = (solid.width ?? 6) / 2;
      const hy = (solid.depth ?? 6) / 2;
      const p: Vec3[] = [[-hx, -hy, 0], [hx, -hy, 0], [hx, hy, 0], [-hx, hy, 0]];
      pushFace(p, { opacity: solid.opacity ?? 0.25, drawBorder: true });
      pushEdge(p[0], p[1], { width: 1.5 });
      pushEdge(p[1], p[2], { width: 1.5 });
      pushEdge(p[2], p[3], { width: 1.5 });
      pushEdge(p[3], p[0], { width: 1.5 });
      if (solid.label) pushLabel([0, 0, 0.25], solid.label, color);
      break;
    }

    case 'polyhedron': {
      const verts = solid.vertices ?? [];
      const polyFaces = solid.faces ?? [];
      polyFaces.forEach((fi) => {
        const pts = fi.map((idx) => verts[idx]).filter((p): p is Vec3 => Boolean(p));
        if (pts.length >= 3) pushFace(pts);
      });
      if (solid.edges && solid.edges.length > 0) {
        solid.edges.forEach(([a, b]) => {
          if (verts[a] && verts[b]) pushEdge(verts[a], verts[b], { width: 1.7 });
        });
      } else {
        const seen = new Set<string>();
        polyFaces.forEach((fi) => {
          for (let i = 0; i < fi.length; i++) {
            const a = fi[i];
            const b = fi[(i + 1) % fi.length];
            const key = a < b ? `${a}_${b}` : `${b}_${a}`;
            if (!seen.has(key) && verts[a] && verts[b]) {
              seen.add(key);
              pushEdge(verts[a], verts[b], { width: 1.7 });
            }
          }
        });
      }
      if (solid.label && verts.length > 0) {
        const maxZ = Math.max(...verts.map((v) => v[2]));
        pushLabel([0, 0, maxZ + 0.55], solid.label, color);
      }
      break;
    }
  }

  return { faces, edges, labels, points };
}

/* ================================================================== */
/*  قوالب ثلاثية الأبعاد جاهزة للمحرر والإنشاء السريع                  */
/* ================================================================== */

export type Figure3DPresetId =
  | 'cube_diagonal'
  | 'box_dims'
  | 'cylinder_full'
  | 'cone_full'
  | 'frustum_cup'
  | 'sphere_radius'
  | 'hemisphere_dome'
  | 'square_pyramid'
  | 'triangular_prism'
  | 'hexagonal_prism'
  | 'tetrahedron_reg'
  | 'octahedron_reg'
  | 'sphere_in_cylinder'
  | 'cylinder_plus_cone'
  | 'cube_section'
  | 'torus_ring'
  | 'axes_vector_3d';

export interface Figure3DPresetMeta {
  id: Figure3DPresetId;
  label: string;
  desc: string;
  badge: string;
}

export const FIGURE3D_PRESETS: Figure3DPresetMeta[] = [
  { id: 'cube_diagonal', label: 'مكعب مع القطر الفضائي', desc: 'حساب الحجم والمساحة وقطر المكعب', badge: 'مكعب' },
  { id: 'box_dims', label: 'متوازي مستطيلات بأبعاده', desc: 'الطول والعرض والارتفاع مع أقطار', badge: 'متوازي' },
  { id: 'cylinder_full', label: 'أسطوانة دائرية قائمة', desc: 'مع نصف القطر والارتفاع', badge: 'أسطوانة' },
  { id: 'cone_full', label: 'مخروط قائم مع الراسم', desc: 'نصف القطر + الارتفاع + الراسم ل', badge: 'مخروط' },
  { id: 'frustum_cup', label: 'مخروط ناقص (جذع)', desc: 'نصفا القطر والارتفاع', badge: 'جذع' },
  { id: 'sphere_radius', label: 'كرة مع خط الاستواء', desc: 'ونصف القطر من المركز', badge: 'كرة' },
  { id: 'hemisphere_dome', label: 'نصف كرة (قبة)', desc: 'لحساب المساحة والحجم', badge: 'نصف كرة' },
  { id: 'square_pyramid', label: 'هرم رباعي منتظم', desc: 'مع الارتفاع والارتفاع الجانبي', badge: 'هرم' },
  { id: 'triangular_prism', label: 'منشور ثلاثي قائم', desc: 'قاعدة مثلثة مع الأبعاد', badge: 'منشور' },
  { id: 'hexagonal_prism', label: 'منشور سداسي منتظم', desc: 'قاعدة سداسية منتظمة', badge: 'سداسي' },
  { id: 'tetrahedron_reg', label: 'رباعي وجوه منتظم', desc: 'أربعة أوجه مثلثة متطابقة', badge: 'منتظم' },
  { id: 'octahedron_reg', label: 'ثماني وجوه منتظم', desc: 'ثمانية أوجه مثلثة', badge: 'منتظم' },
  { id: 'sphere_in_cylinder', label: 'كرة داخل أسطوانة', desc: 'مجسمان متداخلان للمقارنة', badge: 'مركّب' },
  { id: 'cylinder_plus_cone', label: 'أسطوانة يعلوها مخروط', desc: 'مجسم مركّب لحساب الحجم الكلي', badge: 'مركّب' },
  { id: 'cube_section', label: 'مقطع عرضي داخل مكعب', desc: 'مثلث قائم عبر أقطار المكعب', badge: 'مقطع' },
  { id: 'torus_ring', label: 'طوق (حلقة 3D)', desc: 'نصف القطر الرئيسي والأنبوبي', badge: 'طوق' },
  { id: 'axes_vector_3d', label: 'متجه في الفراغ (س، ص، ع)', desc: 'إحداثيات ثلاثية الأبعاد مع محاور', badge: 'محاور' },
];

export function createFigure3DFromPreset(id: Figure3DPresetId): QuizFigure {
  switch (id) {
    case 'cube_diagonal':
      return {
        title: 'مكعب طول حرفه 4 سم مع القطر الفضائي',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -36, pitchDeg: 24, showFloorGrid: true, opacity: 0.72 },
        solids3d: [
          {
            type: 'cube',
            side: 4,
            color: 'blue',
            opacity: 0.42,
            showDiagonals: true,
            dimensionLabels: { side: '4 سم', height: '4 سم', diagonal: '4√3' },
          },
        ],
      };
    case 'box_dims':
      return {
        title: 'متوازي مستطيلات (6 × 4 × 3)',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -40, pitchDeg: 24, showFloorGrid: true, opacity: 0.78 },
        solids3d: [
          {
            type: 'box',
            width: 6,
            depth: 4,
            height: 3,
            color: 'green',
            dimensionLabels: { width: '6 سم', depth: '4 سم', height: '3 سم' },
          },
        ],
      };
    case 'cylinder_full':
      return {
        title: 'أسطوانة دائرية قائمة',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -32, pitchDeg: 22, showFloorGrid: true, opacity: 0.65 },
        solids3d: [
          {
            type: 'cylinder',
            radius: 2.2,
            height: 4.8,
            color: 'blue',
            showAxis: true,
            showRadius: true,
            dimensionLabels: { radius: 'نق = 5', height: 'ع = 10' },
          },
        ],
      };
    case 'cone_full':
      return {
        title: 'مخروط دائري قائم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -35, pitchDeg: 22, showFloorGrid: true, opacity: 0.58 },
        solids3d: [
          {
            type: 'cone',
            radius: 2.4,
            height: 4.8,
            color: 'gold',
            showAxis: true,
            showRadius: true,
            showSlant: true,
            dimensionLabels: { radius: 'نق = 3', height: 'ع = 4', slant: 'ل = 5' },
          },
        ],
      };
    case 'frustum_cup':
      return {
        title: 'مخروط ناقص (جذع مخروط)',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -34, pitchDeg: 22, showFloorGrid: true, opacity: 0.65 },
        solids3d: [
          {
            type: 'frustum',
            bottomRadius: 2.8,
            topRadius: 1.4,
            height: 3.8,
            color: 'purple',
            showAxis: true,
            dimensionLabels: { bottomRadius: 'نق₁ = 6', topRadius: 'نق₂ = 3', height: 'ع = 4' },
          },
        ],
      };
    case 'sphere_radius':
      return {
        title: 'كرة نصف قطرها نق',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -30, pitchDeg: 18, showFloorGrid: true, opacity: 0.55 },
        solids3d: [
          {
            type: 'sphere',
            radius: 2.6,
            color: 'blue',
            showEquator: true,
            showMeridian: true,
            showRadius: true,
            dimensionLabels: { radius: 'نق = 6 سم' },
          },
        ],
      };
    case 'hemisphere_dome':
      return {
        title: 'نصف كرة (قبة)',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -35, pitchDeg: 22, showFloorGrid: true, opacity: 0.72 },
        solids3d: [
          {
            type: 'hemisphere',
            radius: 2.8,
            color: 'green',
            showRadius: true,
            dimensionLabels: { radius: 'نق = 4' },
          },
        ],
      };
    case 'square_pyramid':
      return {
        title: 'هرم رباعي منتظم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -38, pitchDeg: 24, showFloorGrid: true, opacity: 0.55 },
        solids3d: [
          {
            type: 'pyramid',
            sides: 4,
            radius: 2.8,
            height: 4.6,
            color: 'gold',
            showAxis: true,
            showSlant: true,
            dimensionLabels: { base: 'القاعدة = 6', height: 'ع = 4', slant: 'ل = 5' },
          },
        ],
      };
    case 'triangular_prism':
      return {
        title: 'منشور ثلاثي قائم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -36, pitchDeg: 24, showFloorGrid: true, opacity: 0.74 },
        solids3d: [
          {
            type: 'prism',
            sides: 3,
            radius: 2.4,
            height: 4.4,
            color: 'purple',
            dimensionLabels: { base: 'أ = 4', height: 'ع = 8' },
          },
        ],
      };
    case 'hexagonal_prism':
      return {
        title: 'منشور سداسي منتظم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -34, pitchDeg: 26, showFloorGrid: true, opacity: 0.76 },
        solids3d: [
          {
            type: 'prism',
            sides: 6,
            radius: 2.5,
            height: 4.0,
            color: 'blue',
            dimensionLabels: { base: 'ل', height: 'ع' },
          },
        ],
      };
    case 'tetrahedron_reg':
      return {
        title: 'رباعي وجوه منتظم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -34, pitchDeg: 22, showFloorGrid: true, opacity: 0.7 },
        solids3d: [
          { type: 'tetrahedron', radius: 2.8, color: 'red', dimensionLabels: { side: 'ل' } },
        ],
      };
    case 'octahedron_reg':
      return {
        title: 'ثماني وجوه منتظم',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -36, pitchDeg: 20, showFloorGrid: true, opacity: 0.72 },
        solids3d: [{ type: 'octahedron', radius: 2.7, color: 'purple' }],
      };
    case 'sphere_in_cylinder':
      return {
        title: 'كرة تمس جدران أسطوانة من الداخل',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -32, pitchDeg: 20, showFloorGrid: true, opacity: 0.45 },
        solids3d: [
          { type: 'cylinder', radius: 2.4, height: 4.8, color: 'blue', opacity: 0.25, openTop: true },
          {
            type: 'sphere',
            radius: 2.38,
            color: 'gold',
            opacity: 0.65,
            showEquator: true,
            showRadius: true,
            dimensionLabels: { radius: 'نق' },
          },
        ],
      };
    case 'cylinder_plus_cone':
      return {
        title: 'مجسم مركّب (أسطوانة + مخروط)',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -34, pitchDeg: 20, showFloorGrid: true, opacity: 0.72 },
        solids3d: [
          {
            type: 'cylinder',
            origin: [0, 0, 0],
            radius: 2.1,
            height: 3.4,
            color: 'blue',
            dimensionLabels: { radius: 'نق = 3', height: 'ع₁ = 5' },
          },
          {
            type: 'cone',
            origin: [0, 0, 3.4],
            radius: 2.1,
            height: 3.0,
            color: 'red',
            showAxis: true,
            dimensionLabels: { height: 'ع₂ = 4' },
          },
        ],
      };
    case 'cube_section':
      return {
        title: 'مقطع مثلثي داخل مكعب',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -36, pitchDeg: 24, showFloorGrid: true, opacity: 0.3 },
        solids3d: [{ type: 'cube', side: 4, color: 'gray', opacity: 0.22 }],
        points3d: [
          { id: 'A', x: -2, y: -2, z: 0, label: 'أ', dot: true, color: 'ink' },
          { id: 'B', x: 2, y: -2, z: 0, label: 'ب', dot: true, color: 'ink' },
          { id: 'C', x: 2, y: 2, z: 4, label: 'ج', dot: true, color: 'red' },
        ],
        elements3d: [
          { type: 'polygon3d', points: ['A', 'B', 'C'], fill: 'red', fillOpacity: 0.42, stroke: 'red' },
          { type: 'segment3d', from: 'A', to: 'C', stroke: 'red', width: 2.4, label: 'القطر الفضائي' },
          { type: 'angle3d', a: 'A', vertex: 'B', b: 'C', right: true, color: 'red' },
        ],
      };
    case 'torus_ring':
      return {
        title: 'مجسم الطوق (حلقة ثلاثية الأبعاد)',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -32, pitchDeg: 26, showFloorGrid: true, opacity: 0.78 },
        solids3d: [
          { type: 'torus', radius: 2.6, tubeRadius: 0.8, color: 'purple', dimensionLabels: { radius: 'R' } },
        ],
      };
    case 'axes_vector_3d':
      return {
        title: 'متجه في الفراغ ثلاثي الأبعاد',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -42, pitchDeg: 24, showAxes: true, showFloorGrid: true, showShadow: false },
        solids3d: [],
        points3d: [
          { id: 'O', x: 0, y: 0, z: 0, label: 'م', dot: true, color: 'ink' },
          { id: 'P', x: 3, y: 2, z: 4, label: 'ن(3, 2, 4)', dot: true, color: 'red' },
          { id: 'Px', x: 3, y: 0, z: 0, dot: false },
          { id: 'Pxy', x: 3, y: 2, z: 0, dot: true, color: 'gray' },
          { id: 'Py', x: 0, y: 2, z: 0, dot: false },
        ],
        elements3d: [
          { type: 'segment3d', from: 'O', to: 'P', stroke: 'red', width: 2.8, arrow: true, label: 'م ن' },
          { type: 'segment3d', from: 'P', to: 'Pxy', stroke: 'blue', dashed: true, label: 'ع = 4' },
          { type: 'segment3d', from: 'Px', to: 'Pxy', stroke: 'gray', dashed: true },
          { type: 'segment3d', from: 'Py', to: 'Pxy', stroke: 'gray', dashed: true },
          { type: 'segment3d', from: 'O', to: 'Pxy', stroke: 'green', dashed: true },
        ],
      };
  }
}
