import type {
  Figure3DColor,
  Figure3DCutawayMode,
  Figure3DDimensionLabels,
  Figure3DElement,
  Figure3DFlagellaConfig,
  Figure3DLayer,
  Figure3DPiliConfig,
  Figure3DPoint,
  Figure3DSolid,
  Figure3DSolidType,
  Figure3DSpikesConfig,
  Figure3DView,
  QuizFigure,
  Vec3,
} from './types';
import { toNumber } from './quizChart';

export const FIGURE3D_LIMITS = {
  maxSolids: 60,
  maxPoints: 500,
  maxElements: 500,
  maxPolyVertices: 500,
  maxPolyFaces: 500,
  label: 80,
  id: 40,
  coordAbs: 1000,
} as const;

const VALID_COLORS = new Set<Figure3DColor>([
  'ink',
  'blue',
  'green',
  'gold',
  'purple',
  'red',
  'gray',
  'white',
  'orange',
  'teal',
  'brown',
  'lime',
  'pink',
  'cyan',
  'yellow',
  'coral',
  'olive',
  'beige',
  'navy',
]);

const COLOR_ALIASES: Record<string, Figure3DColor> = {
  black: 'ink',
  dark: 'ink',
  slate: 'ink',
  أسود: 'ink',
  sky: 'blue',
  أزرق: 'blue',
  cyan: 'cyan',
  سماوي: 'cyan',
  turquoise: 'teal',
  teal: 'teal',
  تركواز: 'teal',
  emerald: 'green',
  أخضر: 'green',
  lime: 'lime',
  ليموني: 'lime',
  yellow: 'yellow',
  أصفر: 'yellow',
  amber: 'gold',
  ذهبي: 'gold',
  orange: 'orange',
  برتقالي: 'orange',
  brown: 'brown',
  بني: 'brown',
  olive: 'olive',
  زيتوني: 'olive',
  beige: 'beige',
  tan: 'beige',
  cream: 'beige',
  بيج: 'beige',
  coral: 'coral',
  salmon: 'coral',
  مرجاني: 'coral',
  violet: 'purple',
  بنفسجي: 'purple',
  pink: 'pink',
  rose: 'pink',
  وردي: 'pink',
  أحمر: 'red',
  grey: 'gray',
  رمادي: 'gray',
  navy: 'navy',
  كحلي: 'navy',
  أبيض: 'white',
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
  plasmid: 'torus',
  طوق: 'torus',
  بلازميد: 'torus',
  plane: 'plane',
  floor: 'plane',
  cross_section: 'plane',
  مستوى: 'plane',
  polyhedron: 'polyhedron',
  custom: 'polyhedron',
  mesh: 'polyhedron',
  مجسم: 'polyhedron',
  // Organic / Biology 3D types
  capsule: 'capsule',
  bacterium: 'capsule',
  bacteria: 'capsule',
  rod: 'capsule',
  prokaryote: 'capsule',
  كبسولة: 'capsule',
  بكتيريا: 'capsule',
  'خلية بكتيرية': 'capsule',
  cutaway_sphere: 'cutaway_sphere',
  cut_sphere: 'cutaway_sphere',
  virus: 'cutaway_sphere',
  virus_sphere: 'cutaway_sphere',
  cell: 'cutaway_sphere',
  فيروس: 'cutaway_sphere',
  خلية: 'cutaway_sphere',
  'كرة مقطوعة': 'cutaway_sphere',
  helix: 'helix',
  dna: 'helix',
  rna: 'helix',
  spiral: 'helix',
  coil: 'helix',
  حلزون: 'helix',
  'مادة وراثية': 'helix',
  capsid_helix: 'capsid_helix',
  tmv: 'capsid_helix',
  helical_virus: 'capsid_helix',
  capsid: 'capsid_helix',
  'محفظة حلزونية': 'capsid_helix',
  tube3d: 'tube3d',
  tube: 'tube3d',
  chromosome: 'tube3d',
  flagellum: 'tube3d',
  nerve: 'tube3d',
  vessel: 'tube3d',
  أنبوب: 'tube3d',
  انبوب: 'tube3d',
  كروموسوم: 'tube3d',
  سوط: 'tube3d',
  cluster: 'cluster',
  ribosomes: 'cluster',
  particles: 'cluster',
  granules: 'cluster',
  dots3d: 'cluster',
  رايبوسومات: 'cluster',
  حبيبات: 'cluster',
  تجمع: 'cluster',
  ribbon3d: 'ribbon3d',
  ribbon: 'ribbon3d',
  flatworm: 'ribbon3d',
  planaria: 'ribbon3d',
  worm: 'ribbon3d',
  organic_body: 'ribbon3d',
  شريط: 'ribbon3d',
  دودة: 'ribbon3d',
  بلاناريا: 'ribbon3d',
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

function normColor(raw: unknown, fallback: Figure3DColor = 'blue'): Figure3DColor {
  if (typeof raw !== 'string') return fallback;
  const k = raw.trim().toLowerCase();
  if (VALID_COLORS.has(k as Figure3DColor)) return k as Figure3DColor;
  return COLOR_ALIASES[k] ?? fallback;
}

function normFill(raw: unknown): Figure3DColor | 'none' | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase();
  if (k === 'none' || k === 'transparent' || k === 'بلا') return 'none';
  if (VALID_COLORS.has(k as Figure3DColor)) return k as Figure3DColor;
  return COLOR_ALIASES[k];
}

function normCutaway(raw: unknown): Figure3DCutawayMode | undefined {
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase();
  if (k === 'quarter' || k === 'ربع') return 'quarter';
  if (k === 'half' || k === 'نصف') return 'half';
  if (k === 'front' || k === 'أمامي' || k === 'open') return 'front';
  if (k === 'top' || k === 'علوي') return 'top';
  if (k === 'none' || k === 'لا') return 'none';
  return undefined;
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
    ...(typeof o.showCallouts === 'boolean' ? { showCallouts: o.showCallouts } : {}),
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
    } else if (mappedType === 'capsule' || mappedType === 'cutaway_sphere') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), mappedType === 'capsule' ? 1.5 : 2.5);
      if (mappedType === 'capsule') {
        solid.length = clampPos(toNumber(so.length ?? so.height ?? so.width), 4.6);
      }
      const cut = normCutaway(so.cutaway);
      if (cut) solid.cutaway = cut;
      if (so.innerColor) solid.innerColor = normColor(so.innerColor, 'beige');
      if (typeof so.smoothOnly === 'boolean') solid.smoothOnly = so.smoothOnly;

      if (Array.isArray(so.layers)) {
        const layers: Figure3DLayer[] = [];
        for (const rl of so.layers.slice(0, 8)) {
          if (!rl || typeof rl !== 'object') continue;
          const lo = rl as Record<string, unknown>;
          const th = clampPos(toNumber(lo.thickness ?? lo.t), 0.14, 0.02, 2);
          const col = normColor(lo.color, 'yellow');
          const op = toNumber(lo.opacity);
          const lbl = cleanStr(lo.label, FIGURE3D_LIMITS.label);
          layers.push({
            thickness: th,
            color: col,
            ...(op !== null ? { opacity: Math.max(0.05, Math.min(1, +op.toFixed(2))) } : {}),
            ...(lbl ? { label: lbl } : {}),
          });
        }
        if (layers.length > 0) solid.layers = layers;
      }

      if (so.spikes && typeof so.spikes === 'object') {
        const sk = so.spikes as Record<string, unknown>;
        const sp: Figure3DSpikesConfig = {
          count: Math.max(4, Math.min(80, Math.round(toNumber(sk.count) ?? 28))),
          length: clampPos(toNumber(sk.length), 0.65, 0.1, 4),
          color: sk.color ? normColor(sk.color, 'brown') : undefined,
          headColor: sk.headColor ? normColor(sk.headColor, 'yellow') : undefined,
          headRadius: clampPos(toNumber(sk.headRadius), 0.15, 0.04, 1),
        };
        solid.spikes = sp;
      }

      if (so.pili && typeof so.pili === 'object') {
        const pk = so.pili as Record<string, unknown>;
        const pi: Figure3DPiliConfig = {
          count: Math.max(4, Math.min(120, Math.round(toNumber(pk.count) ?? 38))),
          length: clampPos(toNumber(pk.length), 0.55, 0.1, 3),
          color: pk.color ? normColor(pk.color, 'brown') : undefined,
        };
        solid.pili = pi;
      }

      if (so.flagella && typeof so.flagella === 'object') {
        const fk = so.flagella as Record<string, unknown>;
        const endRaw = String(fk.end ?? 'right').toLowerCase();
        const fl: Figure3DFlagellaConfig = {
          count: Math.max(1, Math.min(8, Math.round(toNumber(fk.count) ?? 3))),
          length: clampPos(toNumber(fk.length), 3.2, 0.5, 10),
          amplitude: clampPos(toNumber(fk.amplitude), 0.45, 0.05, 2.5),
          turns: clampPos(toNumber(fk.turns), 2.2, 0.5, 6),
          color: fk.color ? normColor(fk.color, 'olive') : undefined,
          end: endRaw === 'left' || endRaw === 'both' ? endRaw : 'right',
        };
        solid.flagella = fl;
      }
    } else if (mappedType === 'helix') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), 1.0);
      solid.height = clampPos(toNumber(so.height ?? so.length ?? so.h), 4.5);
      solid.tubeRadius = clampPos(toNumber(so.tubeRadius ?? so.thickness), 0.12, 0.03, 0.8);
      solid.turns = clampPos(toNumber(so.turns), 3.2, 0.5, 12);
      if (so.doubleHelix === true || rawType === 'dna') solid.doubleHelix = true;
      if (so.secondaryColor) solid.secondaryColor = normColor(so.secondaryColor, 'teal');
      if (so.rungColor) solid.rungColor = normColor(so.rungColor, 'gold');
    } else if (mappedType === 'capsid_helix') {
      solid.radius = clampPos(toNumber(so.radius ?? so.r), 1.45);
      solid.height = clampPos(toNumber(so.height ?? so.length ?? so.h), 4.6);
      solid.rows = Math.max(3, Math.min(20, Math.round(toNumber(so.rows) ?? 10)));
      solid.subunitsPerTurn = Math.max(6, Math.min(24, Math.round(toNumber(so.subunitsPerTurn) ?? 12)));
      if (so.secondaryColor) solid.secondaryColor = normColor(so.secondaryColor, 'cyan');
      if (typeof so.showAxis === 'boolean') solid.showAxis = so.showAxis;
    } else if (mappedType === 'tube3d') {
      const rawPath = Array.isArray(so.path) ? so.path : [];
      const path: Vec3[] = rawPath.slice(0, 120).map((pt) => parseVec3(pt));
      if (path.length < 2) {
        warnings.push('أنبوب ثلاثي الأبعاد (tube3d) يحتاج نقطتين على الأقل في path.');
        continue;
      }
      solid.path = path;
      solid.tubeRadius = clampPos(toNumber(so.tubeRadius ?? so.radius ?? so.r), 0.12, 0.02, 2);
      if (so.closed === true) solid.closed = true;
    } else if (mappedType === 'cluster') {
      if (Array.isArray(so.centers) && so.centers.length > 0) {
        solid.centers = so.centers.slice(0, 160).map((c) => parseVec3(c));
      }
      solid.count = Math.max(1, Math.min(120, Math.round(toNumber(so.count) ?? 20)));
      solid.itemRadius = clampPos(toNumber(so.itemRadius ?? so.radius ?? so.r), 0.12, 0.03, 1.5);
      solid.spread = so.spread !== undefined ? parseVec3(so.spread, [2.2, 1.0, 0.8]) : [2.2, 1.0, 0.8];
      solid.seed = Math.round(toNumber(so.seed) ?? 7);
    } else if (mappedType === 'ribbon3d') {
      const rawPath = Array.isArray(so.path) ? so.path : [];
      const path: Vec3[] = rawPath.slice(0, 60).map((pt) => parseVec3(pt));
      if (path.length < 2) {
        warnings.push('جسم شريطي عضوي (ribbon3d) يحتاج نقطتين على الأقل في path.');
        continue;
      }
      solid.path = path;
      if (Array.isArray(so.widths)) {
        solid.widths = so.widths.slice(0, path.length).map((w) => clampPos(toNumber(w), 0.8, 0.05, 6));
      }
      solid.thickness = clampPos(toNumber(so.thickness ?? so.height), 0.45, 0.05, 4);
      if (so.innerColor) solid.innerColor = normColor(so.innerColor, 'beige');
      const cut = normCutaway(so.cutaway);
      if (cut) solid.cutaway = cut;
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
    } else if (t === 'callout3d' || t === 'callout' || t === 'leader' || t === 'annotation') {
      const text = cleanStr(eo.text ?? eo.label, FIGURE3D_LIMITS.label);
      if (!text) continue;
      let target: Vec3 | string | null = null;
      if (typeof eo.target === 'string') {
        const tid = cleanStr(eo.target, FIGURE3D_LIMITS.id);
        if (tid && usedIds.has(tid)) target = tid;
      } else if (eo.target !== undefined) {
        target = parseVec3(eo.target);
      } else if (typeof eo.point === 'string' && usedIds.has(cleanStr(eo.point, FIGURE3D_LIMITS.id))) {
        target = cleanStr(eo.point, FIGURE3D_LIMITS.id);
      }
      if (target === null) continue;
      const at = eo.at !== undefined ? parseVec3(eo.at) : undefined;
      const offset = eo.offset !== undefined ? parseVec3(eo.offset) : undefined;
      const color = eo.color ? normColor(eo.color, 'blue') : undefined;
      elements3d.push({
        type: 'callout3d',
        target,
        ...(at ? { at } : {}),
        ...(offset ? { offset } : {}),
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
  color: Figure3DColor;
  stroke?: Figure3DColor;
  opacity: number;
  drawBorder?: boolean;
  /** للحفاظ على عدم إظهار حدود داخلية على الأسطوانة/المخروط/الكرة */
  smooth?: boolean;
  /** إخفاء الأوجه الخلفية للمجسمات المعتمة لتسريع الدوران ومنع تداخل الطبقات */
  cullBack?: boolean;
  /** تجويف داخلي مقعّر: يغمّق قليلاً (AO) ويُعطى أولوية عمق خلفية للأعضاء الداخلية */
  isInner?: boolean;
  /** سطح مقطع عرضي: إضاءة أوضح لتمييز طبقات الجدار والمحفظة والغشاء */
  cutPlane?: boolean;
  /** لمعان السطح (Blinn-Phong specular) 0..1 */
  gloss?: number;
  /** إزاحة عمق لترتيب الرسم (موجب = أقرب للكاميرا) */
  depthBias?: number;
}

export interface MeshEdge {
  a: Vec3;
  b: Vec3;
  color: Figure3DColor;
  dashed?: boolean;
  width?: number;
  /** حافة خلفية/مساعدة تُرسم متقطعة تلقائياً في وضع showHidden */
  auxiliary?: boolean;
  /** لرسم خط نصف قطر أو ارتفاع فوق الوجوه */
  alwaysFront?: boolean;
}

export interface MeshSphere {
  center: Vec3;
  radius: number;
  color: Figure3DColor;
  opacity?: number;
  /** نصف قطر أفقي وعمودي عند رسم كبسولات البروتين البيضاوية (TMV) */
  rx?: number;
  ry?: number;
  /** اتجاه المحور في الفراغ لتدوير الكبسولة البيضاوية بسلاسة */
  dir?: Vec3;
  /** حافة داكنة دقيقة لفصل الكابسوميرات المتراصة */
  rimDark?: boolean;
  gloss?: number;
  depthBias?: number;
}

export interface MeshCurve {
  pts: Vec3[];
  color: Figure3DColor;
  /** سُمك الأنبوب بوحدات العالم عند البداية والنهاية */
  widthStart: number;
  widthEnd: number;
  opacity?: number;
  headColor?: Figure3DColor;
  headRadius?: number;
  headStyle?: 'round' | 'crown' | 'collar';
  depthBias?: number;
}

export interface MeshLabel {
  pos: Vec3;
  text: string;
  color: Figure3DColor;
}

export interface BuiltSolidMesh {
  faces: MeshFace[];
  edges: MeshEdge[];
  spheres: MeshSphere[];
  curves: MeshCurve[];
  labels: MeshLabel[];
  points: Vec3[];
}

function makeRng(seed: number): () => number {
  let s = (Math.abs(Math.floor(seed)) || 7) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function fibonacciSphereDirs(n: number): Vec3[] {
  const dirs: Vec3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const z = 1 - ((i + 0.5) / n) * 2;
    const rr = Math.sqrt(Math.max(0, 1 - z * z));
    const theta = golden * i;
    dirs.push([Math.cos(theta) * rr, Math.sin(theta) * rr, z]);
  }
  return dirs;
}

function sampleSmoothPath(pts: Vec3[], subdivisions = 4): Vec3[] {
  if (pts.length <= 2 || subdivisions <= 1) return pts;
  const out: Vec3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        0.5 * (2 * p1[2] + (-p0[2] + p2[2]) * t + (2 * p0[2] - 5 * p1[2] + 4 * p2[2] - p3[2]) * t2 + (-p0[2] + 3 * p1[2] - 3 * p2[2] + p3[2]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function perpFrame(tangent: Vec3): [Vec3, Vec3] {
  const t = vNorm(tangent);
  const up: Vec3 = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const n = vNorm(vCross(t, up));
  const b = vNorm(vCross(t, n));
  return [n, b];
}

export function buildSolidMesh(solid: Figure3DSolid, defaultOpacity = 0.86): BuiltSolidMesh {
  const origin: Vec3 = solid.origin ?? [0, 0, 0];
  const rot = solid.rotation;
  const color: Figure3DColor = solid.color ?? 'blue';
  const stroke: Figure3DColor = solid.stroke ?? 'ink';
  const opacity = solid.opacity ?? defaultOpacity;
  const dims = solid.dimensionLabels;

  const tx = (p: Vec3): Vec3 => vAdd(origin, rotateVec3Euler(p, rot));

  const faces: MeshFace[] = [];
  const edges: MeshEdge[] = [];
  const spheres: MeshSphere[] = [];
  const curves: MeshCurve[] = [];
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
      cullBack: opts?.cullBack,
      isInner: opts?.isInner,
      cutPlane: opts?.cutPlane,
      gloss: opts?.gloss,
      depthBias: opts?.depthBias,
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

  const pushSphere = (center: Vec3, radius: number, opts?: Partial<Omit<MeshSphere, 'center' | 'radius'>>) => {
    const wc = tx(center);
    const wDir = opts?.dir ? vNorm(rotateVec3Euler(opts.dir, rot)) : undefined;
    spheres.push({
      center: wc,
      radius,
      color: opts?.color ?? color,
      opacity: opts?.opacity ?? opacity,
      rx: opts?.rx,
      ry: opts?.ry,
      dir: wDir,
      rimDark: opts?.rimDark,
      gloss: opts?.gloss,
      depthBias: opts?.depthBias,
    });
    points.push(wc);
  };

  const pushCurve = (localPts: Vec3[], opts: Omit<MeshCurve, 'pts'>) => {
    const worldPts = localPts.map(tx);
    curves.push({
      pts: worldPts,
      color: opts.color,
      widthStart: opts.widthStart,
      widthEnd: opts.widthEnd,
      opacity: opts.opacity ?? 0.96,
      headColor: opts.headColor,
      headRadius: opts.headRadius,
      headStyle: opts.headStyle,
      depthBias: opts.depthBias,
    });
    points.push(...worldPts);
  };

  const pushLabel = (p: Vec3, text: string | undefined, lblColor: Figure3DColor = 'ink') => {
    if (!text) return;
    labels.push({ pos: tx(p), text, color: lblColor });
  };

  const pushTubeSweep = (
    rawPts: Vec3[],
    rStart: number,
    col: Figure3DColor,
    op = 0.96,
    radialSegs = 8,
    closed = false,
    rEnd?: number,
    gloss = 0.65,
    depthBias = 0
  ) => {
    if (rawPts.length < 2) return;
    const pts = closed ? [...rawPts, rawPts[0]] : rawPts;
    const endR = rEnd ?? rStart;
    const rings: Vec3[][] = [];
    for (let i = 0; i < pts.length; i++) {
      const u = i / Math.max(1, pts.length - 1);
      const r = rStart * (1 - u) + endR * u;
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const [n, b] = perpFrame(vSub(next, prev));
      const ring: Vec3[] = [];
      for (let k = 0; k < radialSegs; k++) {
        const a = (k / radialSegs) * Math.PI * 2;
        const ox = n[0] * Math.cos(a) * r + b[0] * Math.sin(a) * r;
        const oy = n[1] * Math.cos(a) * r + b[1] * Math.sin(a) * r;
        const oz = n[2] * Math.cos(a) * r + b[2] * Math.sin(a) * r;
        ring.push([pts[i][0] + ox, pts[i][1] + oy, pts[i][2] + oz]);
      }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < radialSegs; k++) {
        const k2 = (k + 1) % radialSegs;
        pushFace([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]], {
          color: col,
          opacity: op,
          smooth: true,
          drawBorder: false,
          cullBack: true,
          gloss,
          depthBias,
        });
      }
    }
    if (!closed) {
      pushFace([...rings[0]].reverse(), {
        color: col,
        opacity: op,
        smooth: true,
        drawBorder: false,
        cullBack: true,
        gloss,
        depthBias,
      });
      pushFace(rings[rings.length - 1], {
        color: col,
        opacity: op,
        smooth: true,
        drawBorder: false,
        cullBack: true,
        gloss,
        depthBias,
      });
    }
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
      const uSegs = 28;
      const vSegs = 14;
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
            cullBack: true,
            gloss: 0.78,
            depthBias: R < 1.2 ? 0.2 : 0,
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

    case 'capsule': {
      const rOuter = solid.radius ?? 1.45;
      const bodyLen = solid.length ?? 4.6;
      const halfL = bodyLen / 2;
      const zc = rOuter;
      const cut = solid.cutaway ?? 'none';

      // Build concentric radii from outside in
      const rawLayers = solid.layers && solid.layers.length > 0
        ? solid.layers
        : [{ thickness: 0.16, color, opacity }];
      const layerShells: Array<{ rOut: number; rIn: number; color: Figure3DColor; opacity: number }> = [];
      let curR = rOuter;
      for (const l of rawLayers) {
        const th = Math.min(curR * 0.45, Math.max(0.06, l.thickness));
        const rIn = Math.max(0.15, curR - th);
        layerShells.push({
          rOut: curR,
          rIn,
          color: l.color,
          opacity: l.opacity ?? (cut === 'none' ? 0.96 : 0.98),
        });
        curR = rIn;
      }
      const rInner = curR;
      const innerCol: Figure3DColor = solid.innerColor ?? 'beige';

      // Cutaway angular range around X axis (phi=0 at +Y, phi=pi/2 at +Z, phi=pi at -Y, phi=3pi/2 at -Z)
      let phiStart = 0;
      let phiEnd = Math.PI * 2;
      if (cut === 'front' || cut === 'quarter') {
        phiStart = (205 * Math.PI) / 180;
        phiEnd = (425 * Math.PI) / 180; // leaves 65..205 open facing camera (-Y,+Z)
      } else if (cut === 'half') {
        phiStart = (225 * Math.PI) / 180;
        phiEnd = (405 * Math.PI) / 180;
      } else if (cut === 'top') {
        phiStart = Math.PI;
        phiEnd = Math.PI * 2;
      }

      const phiSegs = cut === 'none' ? 24 : 18;
      const capSteps = 7;

      const buildProfile = (rad: number): Array<{ x: number; rr: number }> => {
        const prof: Array<{ x: number; rr: number }> = [];
        for (let i = 0; i <= capSteps; i++) {
          const ang = -Math.PI / 2 + (i / capSteps) * (Math.PI / 2);
          prof.push({ x: -halfL + rad * Math.sin(ang), rr: Math.max(0.012, rad * Math.cos(ang)) });
        }
        for (let i = 1; i < 4; i++) {
          const x = -halfL + (i / 4) * bodyLen;
          prof.push({ x, rr: rad });
        }
        for (let i = 0; i <= capSteps; i++) {
          const ang = (i / capSteps) * (Math.PI / 2);
          prof.push({ x: halfL + rad * Math.sin(ang), rr: Math.max(0.012, rad * Math.cos(ang)) });
        }
        return prof;
      };

      const capPt = (x: number, rr: number, phi: number): Vec3 => [
        x,
        rr * Math.cos(phi),
        zc + rr * Math.sin(phi),
      ];

      if (cut === 'none') {
        const prof = buildProfile(rOuter);
        for (let i = 0; i < prof.length - 1; i++) {
          for (let j = 0; j < phiSegs; j++) {
            const p0 = (j / phiSegs) * Math.PI * 2;
            const p1 = ((j + 1) / phiSegs) * Math.PI * 2;
            pushFace(
              [
                capPt(prof[i].x, prof[i].rr, p0),
                capPt(prof[i].x, prof[i].rr, p1),
                capPt(prof[i + 1].x, prof[i + 1].rr, p1),
                capPt(prof[i + 1].x, prof[i + 1].rr, p0),
              ],
              { color: layerShells[0].color, opacity: layerShells[0].opacity, smooth: true, drawBorder: false, cullBack: true, gloss: 0.58 }
            );
          }
        }
      } else {
        // Outer shell
        const outProf = buildProfile(layerShells[0].rOut);
        for (let i = 0; i < outProf.length - 1; i++) {
          for (let j = 0; j < phiSegs; j++) {
            const p0 = phiStart + (j / phiSegs) * (phiEnd - phiStart);
            const p1 = phiStart + ((j + 1) / phiSegs) * (phiEnd - phiStart);
            pushFace(
              [
                capPt(outProf[i].x, outProf[i].rr, p0),
                capPt(outProf[i].x, outProf[i].rr, p1),
                capPt(outProf[i + 1].x, outProf[i + 1].rr, p1),
                capPt(outProf[i + 1].x, outProf[i + 1].rr, p0),
              ],
              { color: layerShells[0].color, opacity: layerShells[0].opacity, smooth: true, drawBorder: false, cullBack: true, gloss: 0.58 }
            );
          }
        }
        // Inner cavity wall (cytoplasm) pushed slightly back in depth so internal chromosome/plasmids/ribosomes never clip!
        const inProf = buildProfile(rInner);
        for (let i = 0; i < inProf.length - 1; i++) {
          for (let j = 0; j < phiSegs; j++) {
            const p0 = phiStart + (j / phiSegs) * (phiEnd - phiStart);
            const p1 = phiStart + ((j + 1) / phiSegs) * (phiEnd - phiStart);
            pushFace(
              [
                capPt(inProf[i].x, inProf[i].rr, p1),
                capPt(inProf[i].x, inProf[i].rr, p0),
                capPt(inProf[i + 1].x, inProf[i + 1].rr, p0),
                capPt(inProf[i + 1].x, inProf[i + 1].rr, p1),
              ],
              { color: innerCol, opacity: 0.98, smooth: true, drawBorder: false, cullBack: true, isInner: true, gloss: 0.14, depthBias: -0.38 }
            );
          }
        }
        // Crisp concentric cross-section cut walls for EVERY layer!
        [phiStart, phiEnd].forEach((edgePhi, eIdx) => {
          layerShells.forEach((sh) => {
            const pOut = buildProfile(sh.rOut);
            const pIn = buildProfile(sh.rIn);
            for (let i = 0; i < pOut.length - 1; i++) {
              const q = eIdx === 0
                ? [
                    capPt(pOut[i].x, pOut[i].rr, edgePhi),
                    capPt(pOut[i + 1].x, pOut[i + 1].rr, edgePhi),
                    capPt(pIn[i + 1].x, pIn[i + 1].rr, edgePhi),
                    capPt(pIn[i].x, pIn[i].rr, edgePhi),
                  ]
                : [
                    capPt(pIn[i].x, pIn[i].rr, edgePhi),
                    capPt(pIn[i + 1].x, pIn[i + 1].rr, edgePhi),
                    capPt(pOut[i + 1].x, pOut[i + 1].rr, edgePhi),
                    capPt(pOut[i].x, pOut[i].rr, edgePhi),
                  ];
              pushFace(q, { color: sh.color, opacity: 0.99, smooth: true, drawBorder: false, cutPlane: true, gloss: 0.12, depthBias: 0.04 });
            }
            // Crisp dark boundary line along every layer seam so capsule/wall/membrane pop clearly!
            for (let i = 0; i < pOut.length - 1; i++) {
              pushEdge(
                capPt(pOut[i].x, pOut[i].rr, edgePhi),
                capPt(pOut[i + 1].x, pOut[i + 1].rr, edgePhi),
                { color: stroke, width: 1.05 }
              );
            }
          });
          // Innermost edge seam against cytoplasm
          const pLast = buildProfile(rInner);
          for (let i = 0; i < pLast.length - 1; i++) {
            pushEdge(
              capPt(pLast[i].x, pLast[i].rr, edgePhi),
              capPt(pLast[i + 1].x, pLast[i + 1].rr, edgePhi),
              { color: stroke, width: 0.95 }
            );
          }
        });
      }

      // Organic curved tapered surface pili
      if (solid.pili) {
        const pCount = solid.pili.count ?? 36;
        const pLen = solid.pili.length ?? 0.55;
        const pCol = solid.pili.color ?? 'brown';
        const rng = makeRng(131);
        for (let i = 0; i < pCount; i++) {
          const tPos = -0.88 + (i / pCount) * 1.76 + (rng() - 0.5) * 0.1;
          const x = Math.max(-halfL - rOuter * 0.85, Math.min(halfL + rOuter * 0.85, tPos * (halfL + rOuter * 0.65)));
          const localR =
            Math.abs(x) <= halfL
              ? rOuter
              : Math.sqrt(Math.max(0.04, rOuter * rOuter - Math.pow(Math.abs(x) - halfL, 2)));
          const phi = (i * 2.39996 + rng() * 0.3) % (Math.PI * 2);
          if (cut !== 'none') {
            const normP = ((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const openMin = cut === 'top' ? 0 : cut === 'half' ? (45 * Math.PI) / 180 : (65 * Math.PI) / 180;
            const openMax = cut === 'top' ? Math.PI : cut === 'half' ? (225 * Math.PI) / 180 : (205 * Math.PI) / 180;
            if (normP > openMin && normP < openMax) continue;
          }
          const nx = Math.abs(x) <= halfL ? 0 : (x > 0 ? 1 : -1) * ((Math.abs(x) - halfL) / rOuter);
          const radialScale = Math.sqrt(Math.max(0.1, 1 - nx * nx));
          const ny = radialScale * Math.cos(phi);
          const nz = radialScale * Math.sin(phi);
          const base: Vec3 = [x, localR * Math.cos(phi), zc + localR * Math.sin(phi)];
          const jitter = 0.82 + rng() * 0.36;
          const bendSign = rng() > 0.5 ? 1 : -1;
          const mid: Vec3 = [
            base[0] + nx * pLen * jitter * 0.52 + bendSign * 0.06,
            base[1] + ny * pLen * jitter * 0.52,
            base[2] + nz * pLen * jitter * 0.52 + bendSign * 0.04,
          ];
          const tip: Vec3 = [
            base[0] + nx * pLen * jitter + bendSign * 0.14,
            base[1] + ny * pLen * jitter,
            base[2] + nz * pLen * jitter + bendSign * 0.08,
          ];
          pushCurve([base, mid, tip], {
            color: pCol,
            widthStart: 0.055,
            widthEnd: 0.018,
            opacity: 0.88,
            depthBias: -0.04,
          });
        }
      }

      // Smoothly tapered wavy flagella emerging from tiny basal collar knobs
      if (solid.flagella) {
        const fCount = solid.flagella.count ?? 3;
        const fLen = solid.flagella.length ?? 3.4;
        const fAmp = solid.flagella.amplitude ?? 0.45;
        const fTurns = solid.flagella.turns ?? 2.2;
        const fCol = solid.flagella.color ?? 'olive';
        const fEnd = solid.flagella.end ?? 'right';
        const sidesToDraw: number[] = fEnd === 'both' ? [1, -1] : fEnd === 'left' ? [-1] : [1];
        sidesToDraw.forEach((dirSign) => {
          for (let f = 0; f < fCount; f++) {
            const spreadAng = fCount === 1 ? 0 : ((f / (fCount - 1)) - 0.5) * 1.15;
            const yOff = Math.sin(spreadAng) * rOuter * 0.42;
            const zOff = (f - (fCount - 1) / 2) * rOuter * 0.28;
            const root: Vec3 = [dirSign * (halfL + rOuter * 0.88), yOff, zc + zOff];
            pushSphere(root, 0.13, { color: 'brown', gloss: 0.45, rimDark: true, depthBias: 0.06 });
            const pts: Vec3[] = [];
            const steps = 22;
            for (let s = 0; s <= steps; s++) {
              const u = s / steps;
              const phase = u * fTurns * Math.PI * 2 + f * 1.7;
              pts.push([
                dirSign * (halfL + rOuter * 0.88 + u * fLen),
                yOff + Math.sin(phase) * fAmp * (0.35 + 0.72 * u) + dirSign * u * spreadAng * 0.9,
                zc + zOff + Math.cos(phase * 0.85) * fAmp * 0.65 * (0.35 + 0.72 * u),
              ]);
            }
            pushTubeSweep(pts, 0.092, fCol, 0.98, 7, false, 0.022, 0.55, 0.08);
          }
        });
      }

      if (solid.label) pushLabel([0, 0, zc + rOuter + 0.6], solid.label, color);
      break;
    }

    case 'cutaway_sphere': {
      const rOuter = solid.radius ?? 2.4;
      const zc = rOuter;
      const cut = solid.cutaway ?? 'front';

      const rawLayers = solid.layers && solid.layers.length > 0
        ? solid.layers
        : [{ thickness: 0.22, color, opacity }];
      const layerShells: Array<{ rOut: number; rIn: number; color: Figure3DColor; opacity: number }> = [];
      let curR = rOuter;
      for (const l of rawLayers) {
        const th = Math.min(curR * 0.5, Math.max(0.06, l.thickness));
        const rIn = Math.max(0.15, curR - th);
        layerShells.push({
          rOut: curR,
          rIn,
          color: l.color,
          opacity: l.opacity ?? 0.97,
        });
        curR = rIn;
      }
      const rInner = curR;
      const innerCol: Figure3DColor = solid.innerColor ?? 'teal';

      let phiStart = 0;
      let phiEnd = Math.PI * 2;
      let thetaMin = -Math.PI / 2;
      let thetaMax = Math.PI / 2;
      if (cut === 'front') {
        phiStart = (-70 * Math.PI) / 180;
        phiEnd = (178 * Math.PI) / 180;
      } else if (cut === 'half') {
        phiStart = 0;
        phiEnd = Math.PI;
      } else if (cut === 'top') {
        thetaMax = 0;
      } else if (cut === 'quarter') {
        phiStart = (-60 * Math.PI) / 180;
        phiEnd = (210 * Math.PI) / 180;
      }

      const lonSegs = cut === 'none' ? 24 : 20;
      const latSegs = 14;
      const sPt = (rr: number, t: number, p: number): Vec3 => [
        rr * Math.cos(t) * Math.cos(p),
        rr * Math.cos(t) * Math.sin(p),
        zc + rr * Math.sin(t),
      ];

      // Outer shell surface
      for (let la = 0; la < latSegs; la++) {
        const t0 = thetaMin + (la / latSegs) * (thetaMax - thetaMin);
        const t1 = thetaMin + ((la + 1) / latSegs) * (thetaMax - thetaMin);
        for (let lo = 0; lo < lonSegs; lo++) {
          const p0 = phiStart + (lo / lonSegs) * (phiEnd - phiStart);
          const p1 = phiStart + ((lo + 1) / lonSegs) * (phiEnd - phiStart);
          pushFace([sPt(rOuter, t0, p0), sPt(rOuter, t0, p1), sPt(rOuter, t1, p1), sPt(rOuter, t1, p0)], {
            color: layerShells[0].color,
            opacity: layerShells[0].opacity,
            smooth: true,
            drawBorder: false,
            cullBack: true,
            gloss: 0.45,
          });
        }
      }

      // Inner shell cavity + crisp concentric cross-section bands
      if (cut !== 'none' && cut !== 'top') {
        for (let la = 0; la < latSegs; la++) {
          const t0 = thetaMin + (la / latSegs) * (thetaMax - thetaMin);
          const t1 = thetaMin + ((la + 1) / latSegs) * (thetaMax - thetaMin);
          for (let lo = 0; lo < lonSegs; lo++) {
            const p0 = phiStart + (lo / lonSegs) * (phiEnd - phiStart);
            const p1 = phiStart + ((lo + 1) / lonSegs) * (phiEnd - phiStart);
            pushFace([sPt(rInner, t0, p1), sPt(rInner, t0, p0), sPt(rInner, t1, p0), sPt(rInner, t1, p1)], {
              color: innerCol,
              opacity: 0.98,
              smooth: true,
              drawBorder: false,
              cullBack: true,
              isInner: true,
              gloss: 0.14,
              depthBias: -0.45,
            });
          }
        }
        [phiStart, phiEnd].forEach((edgePhi, eIdx) => {
          layerShells.forEach((sh) => {
            for (let la = 0; la < latSegs; la++) {
              const t0 = thetaMin + (la / latSegs) * (thetaMax - thetaMin);
              const t1 = thetaMin + ((la + 1) / latSegs) * (thetaMax - thetaMin);
              const q = eIdx === 0
                ? [sPt(sh.rOut, t0, edgePhi), sPt(sh.rOut, t1, edgePhi), sPt(sh.rIn, t1, edgePhi), sPt(sh.rIn, t0, edgePhi)]
                : [sPt(sh.rIn, t0, edgePhi), sPt(sh.rIn, t1, edgePhi), sPt(sh.rOut, t1, edgePhi), sPt(sh.rOut, t0, edgePhi)];
              pushFace(q, { color: sh.color, opacity: 0.99, smooth: true, drawBorder: false, cutPlane: true, gloss: 0.12, depthBias: 0.04 });
            }
            for (let la = 0; la < latSegs; la++) {
              const t0 = thetaMin + (la / latSegs) * (thetaMax - thetaMin);
              const t1 = thetaMin + ((la + 1) / latSegs) * (thetaMax - thetaMin);
              pushEdge(sPt(sh.rOut, t0, edgePhi), sPt(sh.rOut, t1, edgePhi), { color: stroke, width: 1.05 });
            }
          });
          for (let la = 0; la < latSegs; la++) {
            const t0 = thetaMin + (la / latSegs) * (thetaMax - thetaMin);
            const t1 = thetaMin + ((la + 1) / latSegs) * (thetaMax - thetaMin);
            pushEdge(sPt(rInner, t0, edgePhi), sPt(rInner, t1, edgePhi), { color: stroke, width: 0.95 });
          }
        });
      } else if (cut === 'top') {
        layerShells.forEach((sh) => {
          for (let lo = 0; lo < lonSegs; lo++) {
            const p0 = (lo / lonSegs) * Math.PI * 2;
            const p1 = ((lo + 1) / lonSegs) * Math.PI * 2;
            pushFace([sPt(sh.rOut, 0, p0), sPt(sh.rOut, 0, p1), sPt(sh.rIn, 0, p1), sPt(sh.rIn, 0, p0)], {
              color: sh.color,
              opacity: 0.99,
              smooth: true,
              drawBorder: false,
              cutPlane: true,
            });
          }
        });
        const coreDisk: Vec3[] = [];
        for (let lo = 0; lo < lonSegs; lo++) coreDisk.push(sPt(rInner, 0, (lo / lonSegs) * Math.PI * 2));
        pushFace(coreDisk, { color: innerCol, opacity: 0.98, smooth: true, drawBorder: false, isInner: true });
      }

      // Realistic 3D tapered viral glycoprotein spikes with flared crown heads (like influenza textbook diagram!)
      if (solid.spikes) {
        const spCount = solid.spikes.count ?? 28;
        const spLen = solid.spikes.length ?? 0.65;
        const spCol = solid.spikes.color ?? 'olive';
        const spHeadCol = solid.spikes.headColor ?? 'yellow';
        const spHeadR = solid.spikes.headRadius ?? 0.17;
        const dirs = fibonacciSphereDirs(spCount);
        dirs.forEach((d) => {
          const phi = Math.atan2(d[1], d[0]);
          const theta = Math.asin(Math.max(-1, Math.min(1, d[2])));
          if (cut === 'front') {
            const deg = (phi * 180) / Math.PI;
            if (deg < -62 && deg > -188) return;
          } else if (cut === 'quarter') {
            const deg = (phi * 180) / Math.PI;
            if (deg < -55 && deg > -155) return;
          } else if (cut === 'half') {
            if (d[1] < -0.05) return;
          } else if (cut === 'top') {
            if (theta > 0.05) return;
          }
          const base: Vec3 = [d[0] * (rOuter - 0.05), d[1] * (rOuter - 0.05), zc + d[2] * (rOuter - 0.05)];
          const tip: Vec3 = [
            d[0] * (rOuter + spLen),
            d[1] * (rOuter + spLen),
            zc + d[2] * (rOuter + spLen),
          ];
          pushCurve([base, tip], {
            color: spCol,
            widthStart: 0.11,
            widthEnd: 0.17,
            opacity: 0.98,
            headColor: spHeadCol,
            headRadius: spHeadR * 1.18,
            headStyle: 'crown',
          });
        });
      }

      if (solid.label) pushLabel([0, 0, zc + rOuter + 0.7], solid.label, color);
      break;
    }

    case 'helix': {
      const r = solid.radius ?? 0.9;
      const h = solid.height ?? 4.5;
      const tr = solid.tubeRadius ?? 0.12;
      const turns = solid.turns ?? 3.2;
      const isDouble = Boolean(solid.doubleHelix);
      const secCol = solid.secondaryColor ?? 'teal';
      const rungCol = solid.rungColor ?? 'gold';
      const steps = Math.max(30, Math.min(96, Math.round(turns * 20)));
      const pts1: Vec3[] = [];
      const pts2: Vec3[] = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = u * turns * Math.PI * 2;
        const z = u * h;
        pts1.push([r * Math.cos(ang), r * Math.sin(ang), z]);
        if (isDouble) {
          pts2.push([r * Math.cos(ang + Math.PI), r * Math.sin(ang + Math.PI), z]);
        }
      }
      pushTubeSweep(pts1, tr, color, opacity, 8, false, tr, 0.85, 0.25);
      if (isDouble) {
        pushTubeSweep(pts2, tr, secCol, opacity, 8, false, tr, 0.85, 0.25);
        const rungCount = Math.max(6, Math.round(turns * 5));
        for (let i = 1; i < rungCount; i++) {
          const idx = Math.floor((i / rungCount) * steps);
          const mid = vMid(pts1[idx], pts2[idx]);
          pushTubeSweep([pts1[idx], mid], tr * 0.45, rungCol, 0.98, 6, false, tr * 0.45, 0.65, 0.22);
          pushTubeSweep([mid, pts2[idx]], tr * 0.45, i % 2 === 0 ? 'teal' : 'coral', 0.98, 6, false, tr * 0.45, 0.65, 0.22);
        }
      }
      if (solid.label) pushLabel([0, 0, h + 0.5], solid.label, color);
      break;
    }

    case 'capsid_helix': {
      const r = solid.radius ?? 1.45;
      const h = solid.height ?? 4.6;
      const rows = Math.max(4, Math.min(18, solid.rows ?? 10));
      const perTurn = Math.max(8, Math.min(20, solid.subunitsPerTurn ?? 12));
      const beadRx = (2 * Math.PI * r) / (perTurn * 1.92);
      const beadRy = (h / rows) * 0.58;

      // Dark hollow recessed core cylinder so gaps & top opening look authentic!
      const coreSegs = 20;
      const bot: Vec3[] = [];
      const top: Vec3[] = [];
      const innerR = r * 0.78;
      for (let i = 0; i < coreSegs; i++) {
        const a = (i / coreSegs) * Math.PI * 2;
        bot.push([innerR * Math.cos(a), innerR * Math.sin(a), 0]);
        top.push([innerR * Math.cos(a), innerR * Math.sin(a), h * 0.97]);
      }
      for (let i = 0; i < coreSegs; i++) {
        const j = (i + 1) % coreSegs;
        pushFace([bot[i], bot[j], top[j], top[i]], {
          color: 'olive',
          opacity: 0.99,
          smooth: true,
          drawBorder: false,
          cullBack: true,
          isInner: true,
          depthBias: -0.25,
        });
      }
      // Dark recessed top hollow ring so blue RNA visibly emerges from inside the hollow center!
      pushFace(top, { color: 'ink', opacity: 0.92, smooth: true, drawBorder: false, isInner: true, depthBias: -0.18 });
      pushFace([...bot].reverse(), { color: 'olive', opacity: 0.98, smooth: true, drawBorder: false, isInner: true, depthBias: -0.25 });

      // Helically stacked silky-smooth glossy oval capsomere sprites!
      const total = rows * perTurn;
      for (let i = 0; i < total; i++) {
        const u = i / total;
        const ang = (i / perTurn) * Math.PI * 2;
        const z = u * h + beadRy * 0.45;
        const radial: Vec3 = [Math.cos(ang), Math.sin(ang), 0];
        const pos: Vec3 = [r * radial[0], r * radial[1], z];
        pushSphere(pos, beadRy, {
          color,
          opacity: 0.98,
          rx: beadRx * 1.18,
          ry: beadRy * 1.06,
          dir: [-Math.sin(ang), Math.cos(ang), 0.12],
          rimDark: true,
          gloss: 0.72,
          depthBias: 0.02,
        });
      }

      // Glossy blue helical RNA strand emerging smoothly from the dark hollow top!
      if (solid.showAxis !== false) {
        const rnaCol = solid.secondaryColor ?? 'blue';
        const rnaPts: Vec3[] = [];
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const ang = u * 3.8 * Math.PI * 2;
          rnaPts.push([
            r * 0.44 * Math.cos(ang),
            r * 0.44 * Math.sin(ang),
            h * 0.9 + u * (h * 0.44),
          ]);
        }
        pushTubeSweep(rnaPts, 0.095, rnaCol, 0.99, 7, false, 0.075, 0.88, 0.25);
      }

      if (solid.label) pushLabel([0, 0, h * 1.38], solid.label, color);
      break;
    }

    case 'tube3d': {
      const rawPath = solid.path ?? [];
      if (rawPath.length >= 2) {
        const smooth = sampleSmoothPath(rawPath, rawPath.length > 25 ? 2 : rawPath.length <= 6 ? 6 : 4);
        pushTubeSweep(smooth, solid.tubeRadius ?? 0.12, color, opacity, 8, Boolean(solid.closed), solid.tubeRadius ?? 0.12, 0.68, 0.22);
      }
      if (solid.label && rawPath.length > 0) {
        const mid = rawPath[Math.floor(rawPath.length / 2)];
        pushLabel(vAdd(mid, [0, 0, 0.4]), solid.label, color);
      }
      break;
    }

    case 'cluster': {
      const itemR = solid.itemRadius ?? 0.12;
      const centers: Vec3[] = [];
      if (solid.centers && solid.centers.length > 0) {
        centers.push(...solid.centers);
      } else {
        const cnt = solid.count ?? 20;
        const spread = solid.spread ?? [2.2, 1.0, 0.8];
        const rng = makeRng(solid.seed ?? 7);
        for (let i = 0; i < cnt; i++) {
          const u = rng();
          const v = rng();
          const w = Math.cbrt(rng());
          const theta = u * Math.PI * 2;
          const phi = Math.acos(2 * v - 1);
          centers.push([
            w * Math.sin(phi) * Math.cos(theta) * spread[0],
            w * Math.sin(phi) * Math.sin(theta) * spread[1],
            w * Math.cos(phi) * spread[2],
          ]);
        }
      }
      centers.forEach((c) =>
        pushSphere(c, itemR, {
          color,
          opacity,
          rimDark: true,
          gloss: 0.78,
          depthBias: 0.28,
        })
      );
      if (solid.label) pushLabel([0, 0, (solid.spread?.[2] ?? 0.8) + 0.5], solid.label, color);
      break;
    }

    case 'ribbon3d': {
      const rawPath = solid.path ?? [];
      if (rawPath.length < 2) break;
      const widths = rawPath.map((_, i) => solid.widths?.[i] ?? 0.9);
      const thick = solid.thickness ?? 0.42;
      const cut = solid.cutaway ?? 'none';
      const innerCol = solid.innerColor ?? 'beige';
      const sub = rawPath.length > 16 ? 2 : rawPath.length <= 6 ? 6 : 4;
      const basePts = sampleSmoothPath(rawPath, sub);

      // Build rounded organic head/tail lobe extensions so Planaria never looks like cut square tape!
      const rawSampleWidth = (idx: number): number => {
        const f = (idx / Math.max(1, basePts.length - 1)) * (widths.length - 1);
        const i0 = Math.floor(f);
        const i1 = Math.min(widths.length - 1, i0 + 1);
        const t = f - i0;
        return widths[i0] * (1 - t) + widths[i1] * t;
      };

      const pts: Vec3[] = [];
      const ws: number[] = [];

      // Rounded tail/start cap
      const startTan = vNorm(vSub(basePts[1], basePts[0]));
      const startW = rawSampleWidth(0);
      const startCapLen = Math.min(0.65, Math.max(0.28, startW * 0.48));
      for (let k = 3; k >= 1; k--) {
        const t = k / 3; // 1 -> tip, 0 -> base
        pts.push(vSub(basePts[0], vScale(startTan, startCapLen * t)));
        ws.push(Math.max(0.08, startW * Math.sqrt(Math.max(0.02, 1 - t * t))));
      }
      for (let i = 0; i < basePts.length; i++) {
        pts.push(basePts[i]);
        ws.push(rawSampleWidth(i));
      }
      // Rounded head/end cap
      const endTan = vNorm(vSub(basePts[basePts.length - 1], basePts[basePts.length - 2]));
      const endW = rawSampleWidth(basePts.length - 1);
      const endCapLen = Math.min(0.75, Math.max(0.32, endW * 0.55));
      for (let k = 1; k <= 3; k++) {
        const t = k / 3;
        pts.push(vAdd(basePts[basePts.length - 1], vScale(endTan, endCapLen * t)));
        ws.push(Math.max(0.1, endW * Math.sqrt(Math.max(0.02, 1 - t * t))));
      }

      const topL: Vec3[] = [];
      const topR: Vec3[] = [];
      const inL: Vec3[] = [];
      const inR: Vec3[] = [];
      const botL: Vec3[] = [];
      const botR: Vec3[] = [];
      const topCenter: Vec3[] = [];
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const tangent = vNorm(vSub(next, prev));
        const sideDir = vNorm(vCross([0, 0, 1], tangent));
        const hw = ws[i] * 0.5;
        const inset = Math.max(0.04, hw * 0.8);
        const p = pts[i];
        topL.push(vAdd(p, vAdd(vScale(sideDir, hw), [0, 0, thick * 0.5])));
        topR.push(vAdd(p, vAdd(vScale(sideDir, -hw), [0, 0, thick * 0.5])));
        inL.push(vAdd(p, vAdd(vScale(sideDir, inset), [0, 0, thick * 0.5])));
        inR.push(vAdd(p, vAdd(vScale(sideDir, -inset), [0, 0, thick * 0.5])));
        botL.push(vAdd(p, vAdd(vScale(sideDir, hw * 0.9), [0, 0, -thick * 0.5])));
        botR.push(vAdd(p, vAdd(vScale(sideDir, -hw * 0.9), [0, 0, -thick * 0.5])));
        topCenter.push(vAdd(p, [0, 0, thick * 0.65]));
      }

      for (let i = 0; i < pts.length - 1; i++) {
        // Bottom belly
        pushFace([botL[i], botR[i], botR[i + 1], botL[i + 1]], {
          color,
          opacity: 0.98,
          smooth: true,
          drawBorder: false,
          depthBias: -0.42,
        });
        // Smooth organic flanks
        pushFace([botL[i], botL[i + 1], topL[i + 1], topL[i]], {
          color,
          opacity: 0.98,
          smooth: true,
          drawBorder: false,
          gloss: 0.35,
          depthBias: -0.34,
        });
        pushFace([botR[i + 1], botR[i], topR[i], topR[i + 1]], {
          color,
          opacity: 0.98,
          smooth: true,
          drawBorder: false,
          gloss: 0.35,
          depthBias: -0.34,
        });
        if (cut !== 'none') {
          // Sculpted raised outer body wall rim + inset beige anatomical bed!
          pushFace([topL[i], topL[i + 1], inL[i + 1], inL[i]], {
            color,
            opacity: 0.99,
            smooth: true,
            drawBorder: false,
            cutPlane: true,
            depthBias: -0.3,
          });
          pushFace([inR[i], inR[i + 1], topR[i + 1], topR[i]], {
            color,
            opacity: 0.99,
            smooth: true,
            drawBorder: false,
            cutPlane: true,
            depthBias: -0.3,
          });
          pushFace([inL[i], inL[i + 1], inR[i + 1], inR[i]], {
            color: innerCol,
            opacity: 0.99,
            smooth: true,
            drawBorder: false,
            isInner: true,
            depthBias: -0.35,
          });
        } else {
          // Rounded smooth dorsal surface (slight negative bias so nervous cords & ganglia in Q41 stay crisply visible on top!)
          pushFace([topL[i], topL[i + 1], topCenter[i + 1], topCenter[i]], {
            color,
            opacity,
            smooth: true,
            drawBorder: false,
            gloss: 0.32,
            depthBias: -0.35,
          });
          pushFace([topCenter[i], topCenter[i + 1], topR[i + 1], topR[i]], {
            color,
            opacity,
            smooth: true,
            drawBorder: false,
            gloss: 0.32,
            depthBias: -0.35,
          });
        }
        // Continuous outer contour edge
        pushEdge(topL[i], topL[i + 1], { color: stroke, width: 1.45 });
        pushEdge(topR[i], topR[i + 1], { color: stroke, width: 1.45 });
      }
      // Close rounded end seams
      pushEdge(topL[0], topR[0], { color: stroke, width: 1.45 });
      pushEdge(topL[pts.length - 1], topR[pts.length - 1], { color: stroke, width: 1.45 });

      if (solid.label) {
        const mid = pts[Math.floor(pts.length / 2)];
        pushLabel(vAdd(mid, [0, 0, thick + 0.5]), solid.label, color);
      }
      break;
    }
  }

  return { faces, edges, spheres, curves, labels, points };
}

/* ================================================================== */
/*  قوالب ثلاثية الأبعاد جاهزة للمحرر والإنشاء السريع                  */
/* ================================================================== */

export type Figure3DPresetId =
  | 'bacteria_cell'
  | 'influenza_virus'
  | 'tmv_virus'
  | 'planaria_worm'
  | 'dna_helix'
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
  category?: 'bio' | 'math';
}

export const FIGURE3D_PRESETS: Figure3DPresetMeta[] = [
  // Biology & Organic 3D presets first!
  { id: 'bacteria_cell', label: 'خلية بكتيرية (مقطوعة)', desc: 'محفظة + جدار + غشاء + كروموسوم + بلازميد + رايبوسومات + هديبات + أسواط', badge: 'أحياء', category: 'bio' },
  { id: 'influenza_virus', label: 'فيروس الأنفلونزا', desc: 'غلاف مقطوع + محفظة + مادة وراثية حلزونية + أشواك', badge: 'أحياء', category: 'bio' },
  { id: 'tmv_virus', label: 'فيروس تبرقش التبغ', desc: 'محفظة حلزونية من كابسوميرات + شريط RNA حلزوني', badge: 'أحياء', category: 'bio' },
  { id: 'planaria_worm', label: 'دودة البلاناريا المفلطحة', desc: 'جسم عضوي مقطوع + تجويف هضمي + بلعوم + أعصاب + بقع عينية', badge: 'أحياء', category: 'bio' },
  { id: 'dna_helix', label: 'حلزون DNA مزدوج', desc: 'شريطان حلزونيان مع درجات القواعد النيتروجينية', badge: 'أحياء', category: 'bio' },
  // Math & Geometry 3D presets
  { id: 'cube_diagonal', label: 'مكعب مع القطر الفضائي', desc: 'حساب الحجم والمساحة وقطر المكعب', badge: 'مكعب', category: 'math' },
  { id: 'box_dims', label: 'متوازي مستطيلات بأبعاده', desc: 'الطول والعرض والارتفاع مع أقطار', badge: 'متوازي', category: 'math' },
  { id: 'cylinder_full', label: 'أسطوانة دائرية قائمة', desc: 'مع نصف القطر والارتفاع', badge: 'أسطوانة', category: 'math' },
  { id: 'cone_full', label: 'مخروط قائم مع الراسم', desc: 'نصف القطر + الارتفاع + الراسم ل', badge: 'مخروط', category: 'math' },
  { id: 'frustum_cup', label: 'مخروط ناقص (جذع)', desc: 'نصفا القطر والارتفاع', badge: 'جذع', category: 'math' },
  { id: 'sphere_radius', label: 'كرة مع خط الاستواء', desc: 'ونصف القطر من المركز', badge: 'كرة', category: 'math' },
  { id: 'hemisphere_dome', label: 'نصف كرة (قبة)', desc: 'لحساب المساحة والحجم', badge: 'نصف كرة', category: 'math' },
  { id: 'square_pyramid', label: 'هرم رباعي منتظم', desc: 'مع الارتفاع والارتفاع الجانبي', badge: 'هرم', category: 'math' },
  { id: 'triangular_prism', label: 'منشور ثلاثي قائم', desc: 'قاعدة مثلثة مع الأبعاد', badge: 'منشور', category: 'math' },
  { id: 'hexagonal_prism', label: 'منشور سداسي منتظم', desc: 'قاعدة سداسية منتظمة', badge: 'سداسي', category: 'math' },
  { id: 'tetrahedron_reg', label: 'رباعي وجوه منتظم', desc: 'أربعة أوجه مثلثة متطابقة', badge: 'منتظم', category: 'math' },
  { id: 'octahedron_reg', label: 'ثماني وجوه منتظم', desc: 'ثمانية أوجه مثلثة', badge: 'منتظم', category: 'math' },
  { id: 'sphere_in_cylinder', label: 'كرة داخل أسطوانة', desc: 'مجسمان متداخلان للمقارنة', badge: 'مركّب', category: 'math' },
  { id: 'cylinder_plus_cone', label: 'أسطوانة يعلوها مخروط', desc: 'مجسم مركّب لحساب الحجم الكلي', badge: 'مركّب', category: 'math' },
  { id: 'cube_section', label: 'مقطع عرضي داخل مكعب', desc: 'مثلث قائم عبر أقطار المكعب', badge: 'مقطع', category: 'math' },
  { id: 'torus_ring', label: 'طوق (حلقة 3D)', desc: 'نصف القطر الرئيسي والأنبوبي', badge: 'طوق', category: 'math' },
  { id: 'axes_vector_3d', label: 'متجه في الفراغ (س، ص، ع)', desc: 'إحداثيات ثلاثية الأبعاد مع محاور', badge: 'محاور', category: 'math' },
];

export function createFigure3DFromPreset(id: Figure3DPresetId): QuizFigure {
  switch (id) {
    case 'bacteria_cell':
      return {
        title: 'تركيب الخلية البكتيرية (بدائية النوى)',
        caption: 'اسحب لتدوير الخلية 360° أو اضغط «تسميات» لإخفائها واختبر نفسك!',
        mode: '3d',
        points: [],
        elements: [],
        view3d: {
          yawDeg: -30,
          pitchDeg: 22,
          showFloorGrid: false,
          showShadow: true,
          showCallouts: true,
          zoom: 0.96,
        },
        solids3d: [
          {
            type: 'capsule',
            origin: [0, 0, 0],
            radius: 1.55,
            length: 4.5,
            cutaway: 'front',
            stroke: 'brown',
            innerColor: 'beige',
            layers: [
              { thickness: 0.22, color: 'yellow', opacity: 0.95, label: 'محفظة' },
              { thickness: 0.16, color: 'brown', opacity: 0.98, label: 'جدار خلوي' },
              { thickness: 0.11, color: 'olive', opacity: 0.98, label: 'غشاء بلازمي' },
            ],
            pili: { count: 44, length: 0.6, color: 'brown' },
            flagella: { count: 3, length: 3.1, amplitude: 0.42, turns: 2.1, color: 'olive', end: 'right' },
          },
          // Tangled circular chromosome DNA inside cytoplasm
          {
            type: 'tube3d',
            origin: [-0.55, 0, 1.55],
            tubeRadius: 0.11,
            color: 'blue',
            opacity: 0.98,
            path: [
              [-1.4, -0.25, 0.25], [-0.9, -0.55, 0.55], [-0.35, -0.2, 0.1], [0.1, -0.6, 0.45],
              [0.65, -0.25, 0.15], [0.35, 0.25, -0.25], [-0.2, 0.1, 0.45], [-0.75, 0.35, 0.05],
              [-1.25, -0.15, -0.2], [-0.5, -0.5, -0.35], [0.25, -0.15, 0.35], [0.85, 0.1, -0.1],
              [0.2, 0.35, 0.25], [-0.6, -0.1, 0.6],
            ],
          },
          // Circular Plasmid rings
          {
            type: 'torus',
            origin: [1.55, -0.35, 1.15],
            rotation: [65, 22, 0],
            radius: 0.38,
            tubeRadius: 0.07,
            color: 'orange',
            stroke: 'brown',
            opacity: 0.98,
          },
          {
            type: 'torus',
            origin: [0.85, -0.5, 0.95],
            rotation: [45, -35, 10],
            radius: 0.26,
            tubeRadius: 0.055,
            color: 'coral',
            stroke: 'red',
            opacity: 0.98,
          },
          // Scattered Ribosomes
          {
            type: 'cluster',
            origin: [0, -0.2, 1.55],
            count: 26,
            itemRadius: 0.09,
            spread: [2.3, 0.65, 0.65],
            color: 'purple',
            opacity: 0.96,
            seed: 19,
          },
        ],
        elements3d: [
          { type: 'callout3d', target: [-3.4, -0.6, 2.55], at: [-4.5, -0.6, 3.6], text: 'هديبات', color: 'brown' },
          { type: 'callout3d', target: [-0.85, -0.45, 2.0], at: [-1.7, -0.6, 4.15], text: 'رايبوسومات', color: 'purple' },
          { type: 'callout3d', target: [0.15, -0.45, 1.9], at: [0.3, -0.6, 4.2], text: 'كروموسوم', color: 'blue' },
          { type: 'callout3d', target: [1.45, -0.75, 2.65], at: [2.6, -0.7, 3.95], text: 'محفظة', color: 'orange' },
          { type: 'callout3d', target: [1.9, -0.95, 2.18], at: [3.65, -0.7, 3.15], text: 'جدار خلوي', color: 'brown' },
          { type: 'callout3d', target: [1.75, -0.82, 1.75], at: [4.0, -0.7, 2.2], text: 'غشاء بلازمي', color: 'olive' },
          { type: 'callout3d', target: [-1.5, -0.55, 1.15], at: [-3.8, -0.7, 0.2], text: 'سيتوبلازم', color: 'teal' },
          { type: 'callout3d', target: [1.55, -0.45, 1.1], at: [1.4, -0.7, -0.45], text: 'بلازميد', color: 'orange' },
          { type: 'callout3d', target: [4.75, 0.0, 1.55], at: [4.85, -0.5, -0.2], text: 'أسواط', color: 'olive' },
        ],
      };

    case 'influenza_virus':
      return {
        title: 'فيروس الأنفلونزا (مقطع عرضي)',
        caption: 'غلاف دهني خارجي عليه أشواك بروتينية ومحفظة ومادة وراثية داخلية.',
        mode: '3d',
        points: [],
        elements: [],
        view3d: {
          yawDeg: -34,
          pitchDeg: 18,
          showFloorGrid: false,
          showShadow: true,
          showCallouts: true,
          zoom: 0.96,
        },
        solids3d: [
          {
            type: 'cutaway_sphere',
            origin: [0, 0, 0],
            radius: 2.35,
            cutaway: 'front',
            stroke: 'brown',
            innerColor: 'teal',
            layers: [
              { thickness: 0.24, color: 'coral', opacity: 0.96, label: 'غلاف' },
              { thickness: 0.26, color: 'green', opacity: 0.98, label: 'محفظة' },
            ],
            spikes: { count: 32, length: 0.72, color: 'olive', headColor: 'yellow', headRadius: 0.16 },
          },
          {
            type: 'helix',
            origin: [0, -0.35, 0.85],
            rotation: [8, 0, 20],
            radius: 0.55,
            height: 2.8,
            tubeRadius: 0.13,
            turns: 4.5,
            doubleHelix: true,
            color: 'blue',
            secondaryColor: 'cyan',
            rungColor: 'navy',
            opacity: 0.98,
          },
        ],
        elements3d: [
          { type: 'callout3d', target: [-1.85, -1.65, 3.85], at: [-3.4, -1.2, 4.65], text: 'شوكة', color: 'olive' },
          { type: 'callout3d', target: [-0.2, -0.45, 3.3], at: [2.25, -0.8, 4.75], text: 'المادة الوراثية', color: 'blue' },
          { type: 'callout3d', target: [0.65, -1.9, 2.05], at: [3.35, -1.2, 2.45], text: 'محفظة الفيروس', color: 'green' },
          { type: 'callout3d', target: [1.55, -1.65, 0.95], at: [3.05, -1.2, 0.25], text: 'غلاف', color: 'coral' },
        ],
      };

    case 'tmv_virus':
      return {
        title: 'فيروس تبرقش أوراق نبات التبغ',
        caption: 'محفظة حلزونية الشكل من وحدات بروتينية متراصة تحيط بالمادة الوراثية RNA.',
        mode: '3d',
        points: [],
        elements: [],
        view3d: {
          yawDeg: -34,
          pitchDeg: 18,
          showFloorGrid: false,
          showShadow: true,
          showCallouts: true,
          zoom: 0.98,
        },
        solids3d: [
          {
            type: 'capsid_helix',
            origin: [0, 0, 0],
            radius: 1.5,
            height: 4.5,
            rows: 10,
            subunitsPerTurn: 12,
            color: 'green',
            secondaryColor: 'blue',
            showAxis: true,
          },
        ],
        elements3d: [
          { type: 'callout3d', target: [0.45, -0.25, 5.2], at: [2.75, -0.6, 5.55], text: 'المادة الوراثية', color: 'blue' },
          { type: 'callout3d', target: [1.65, -0.6, 2.2], at: [3.2, -0.6, 2.25], text: 'محفظة الفيروس', color: 'green' },
        ],
      };

    case 'planaria_worm':
      return {
        title: 'تركيب الدودة المفلطحة (البلاناريا)',
        caption: 'دودة حرة المعيشة تظهر فيها البقع العينية والتجويف الهضمي المتفرع والبلعوم والجهاز العصبي.',
        mode: '3d',
        points: [],
        elements: [],
        view3d: {
          yawDeg: -14,
          pitchDeg: 42,
          showFloorGrid: false,
          showShadow: true,
          showCallouts: true,
          zoom: 0.94,
        },
        solids3d: [
          // Curved organic flatworm body with open top cutaway
          {
            type: 'ribbon3d',
            origin: [0, 0, 0.3],
            cutaway: 'front',
            color: 'orange',
            innerColor: 'beige',
            stroke: 'brown',
            thickness: 0.48,
            path: [
              [-3.6, 0.35, 0.1],
              [-2.8, 0.25, 0.08],
              [-1.8, 0.05, 0.05],
              [-0.7, -0.15, 0.03],
              [0.5, -0.2, 0.03],
              [1.7, -0.05, 0.05],
              [2.9, 0.15, 0.08],
              [3.7, 0.1, 0.1],
            ],
            widths: [0.35, 1.05, 1.55, 1.85, 1.8, 1.55, 1.45, 0.65],
          },
          // Eyespots (head end on right)
          {
            type: 'cluster',
            origin: [0, 0, 0],
            color: 'ink',
            itemRadius: 0.16,
            centers: [
              [2.95, 0.45, 0.6],
              [2.95, -0.15, 0.6],
            ],
          },
          // Main branching digestive cavity
          {
            type: 'tube3d',
            color: 'brown',
            tubeRadius: 0.16,
            path: [[2.55, 0.12, 0.58], [1.4, -0.06, 0.58], [0.25, -0.18, 0.58]],
          },
          {
            type: 'tube3d',
            color: 'brown',
            tubeRadius: 0.13,
            path: [[0.25, -0.18, 0.58], [-0.9, 0.28, 0.58], [-2.1, 0.45, 0.58]],
          },
          {
            type: 'tube3d',
            color: 'brown',
            tubeRadius: 0.13,
            path: [[0.25, -0.18, 0.58], [-0.95, -0.45, 0.58], [-2.15, -0.25, 0.58]],
          },
          // Extending muscular pharynx
          {
            type: 'tube3d',
            color: 'coral',
            tubeRadius: 0.22,
            path: [[0.45, -0.25, 0.58], [0.55, -1.25, 0.5], [0.75, -1.85, 0.42]],
          },
          // Nervous cords (blue/teal) & ganglia
          {
            type: 'tube3d',
            color: 'teal',
            tubeRadius: 0.08,
            path: [[2.5, 0.42, 0.59], [1.0, 0.25, 0.59], [-0.6, 0.25, 0.59], [-2.2, 0.45, 0.59], [-3.1, 0.42, 0.59]],
          },
          {
            type: 'tube3d',
            color: 'teal',
            tubeRadius: 0.08,
            path: [[2.5, -0.22, 0.59], [1.0, -0.48, 0.59], [-0.6, -0.58, 0.59], [-2.2, -0.18, 0.59], [-3.1, 0.25, 0.59]],
          },
          // Excretory tubules & flame cells
          {
            type: 'cluster',
            origin: [0, 0, 0],
            color: 'green',
            itemRadius: 0.12,
            centers: [
              [-1.4, 0.55, 0.62],
              [-1.95, 0.52, 0.62],
              [-0.45, 0.45, 0.62],
              [-1.45, -0.48, 0.62],
            ],
          },
        ],
        elements3d: [
          { type: 'callout3d', target: [2.95, 0.45, 0.68], at: [3.85, 1.35, 1.65], text: 'بقعة عينية', color: 'ink' },
          { type: 'callout3d', target: [2.5, 0.15, 0.62], at: [2.25, 1.55, 1.8], text: 'عقد عصبية', color: 'teal' },
          { type: 'callout3d', target: [1.3, -0.05, 0.64], at: [0.65, 1.65, 1.7], text: 'تجويف هضمي', color: 'brown' },
          { type: 'callout3d', target: [-0.95, 0.28, 0.62], at: [-1.45, 1.65, 1.65], text: 'حبال عصبية', color: 'teal' },
          { type: 'callout3d', target: [-1.95, 0.52, 0.68], at: [-3.45, 1.25, 1.55], text: 'خلايا لهبية', color: 'green' },
          { type: 'callout3d', target: [0.68, -1.75, 0.45], at: [1.65, -2.35, 0.85], text: 'بلعوم / فم', color: 'coral' },
        ],
      };

    case 'dna_helix':
      return {
        title: 'تركيب حلزون DNA المزدوج',
        caption: 'شريطان متكاملان يرتبطان بدرجات من القواعد النيتروجينية.',
        mode: '3d',
        points: [],
        elements: [],
        view3d: { yawDeg: -28, pitchDeg: 18, showFloorGrid: false, showShadow: true, showCallouts: true },
        solids3d: [
          {
            type: 'helix',
            origin: [0, 0, 0],
            radius: 1.25,
            height: 5.4,
            tubeRadius: 0.14,
            turns: 2.6,
            doubleHelix: true,
            color: 'blue',
            secondaryColor: 'coral',
            rungColor: 'yellow',
          },
        ],
        elements3d: [
          { type: 'callout3d', target: [1.25, 0, 3.9], at: [2.8, 0, 4.35], text: 'شريط سكر وفوسفات', color: 'blue' },
          { type: 'callout3d', target: [0.0, 0.0, 2.75], at: [-2.65, 0, 2.85], text: 'قواعد نيتروجينية', color: 'orange' },
        ],
      };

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
