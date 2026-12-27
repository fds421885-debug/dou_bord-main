import React from 'react';
import {
  Box,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import type {
  Figure3DColor,
  Figure3DCutawayMode,
  Figure3DSolid,
  Figure3DSolidType,
  QuizFigure,
} from '../types';
import { FIGURE_LIMITS } from '../quizFigure';
import {
  createFigure3DFromPreset,
  FIGURE3D_PRESETS,
} from '../quizFigure3d';
import { toNumber } from '../quizChart';
import { Figure3DView } from './Figure3DView';

const COLOR_SWATCHES: Array<{ value: Figure3DColor; hex: string; label: string }> = [
  { value: 'blue', hex: '#1899D6', label: 'أزرق' },
  { value: 'cyan', hex: '#0891B2', label: 'سماوي' },
  { value: 'teal', hex: '#0F766E', label: 'تركواز' },
  { value: 'green', hex: '#46A302', label: 'أخضر' },
  { value: 'lime', hex: '#65A30D', label: 'ليموني' },
  { value: 'olive', hex: '#4D5E26', label: 'زيتوني' },
  { value: 'yellow', hex: '#EAB308', label: 'أصفر' },
  { value: 'gold', hex: '#D99400', label: 'ذهبي' },
  { value: 'orange', hex: '#D96B12', label: 'برتقالي' },
  { value: 'coral', hex: '#C24D3F', label: 'مرجاني' },
  { value: 'red', hex: '#DC2626', label: 'أحمر' },
  { value: 'pink', hex: '#DB2777', label: 'وردي' },
  { value: 'purple', hex: '#8938D6', label: 'بنفسجي' },
  { value: 'brown', hex: '#7C4A26', label: 'بني' },
  { value: 'beige', hex: '#D4BE92', label: 'بيج' },
  { value: 'navy', hex: '#1E3A8A', label: 'كحلي' },
  { value: 'ink', hex: '#2F3640', label: 'داكن' },
  { value: 'gray', hex: '#94A3B8', label: 'رمادي' },
  { value: 'white', hex: '#F1F5F9', label: 'أبيض' },
];

const SOLID_TYPES: { value: Figure3DSolidType; label: string }[] = [
  { value: 'cube', label: 'مكعب' },
  { value: 'box', label: 'متوازي مستطيلات' },
  { value: 'cylinder', label: 'أسطوانة' },
  { value: 'cone', label: 'مخروط' },
  { value: 'frustum', label: 'مخروط ناقص (جذع)' },
  { value: 'sphere', label: 'كرة' },
  { value: 'hemisphere', label: 'نصف كرة' },
  { value: 'pyramid', label: 'هرم منتظم' },
  { value: 'prism', label: 'منشور منتظم' },
  { value: 'tetrahedron', label: 'رباعي وجوه منتظم' },
  { value: 'octahedron', label: 'ثماني وجوه منتظم' },
  { value: 'torus', label: 'طوق / بلازميد' },
  { value: 'plane', label: 'مستوى / مقطع' },
  { value: 'capsule', label: 'كبسولة / خلية بكتيرية (أحياء)' },
  { value: 'cutaway_sphere', label: 'كرة مقطوعة / فيروس بأشواك (أحياء)' },
  { value: 'helix', label: 'حلزون DNA / RNA (أحياء)' },
  { value: 'capsid_helix', label: 'محفظة حلزونية TMV (أحياء)' },
  { value: 'tube3d', label: 'أنبوب / كروموسوم / عصب (أحياء)' },
  { value: 'cluster', label: 'تجمع حبيبات / رايبوسومات (أحياء)' },
  { value: 'ribbon3d', label: 'جسم عضوي مفلطح (أحياء)' },
];

const inp =
  'w-full rounded-xl border-2 border-[#E5E5E5] focus:border-[#1CB0F6] outline-none px-2.5 py-1.5 text-xs font-bold text-[#3C3C3C] bg-white';

interface Props {
  figure: QuizFigure;
  onChange: (f: QuizFigure) => void;
}

export const QuizFigure3DEditor: React.FC<Props> = ({ figure, onChange }) => {
  const solids = figure.solids3d ?? [];
  const view = figure.view3d ?? {};

  const update = (patch: Partial<QuizFigure>) => {
    onChange({ ...figure, mode: '3d', ...patch });
  };

  const updateView = (patch: Partial<NonNullable<QuizFigure['view3d']>>) => {
    update({ view3d: { ...view, ...patch } });
  };

  const updateSolid = (idx: number, patch: Partial<Figure3DSolid>) => {
    const next = solids.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    update({ solids3d: next });
  };

  const addSolid = (type: Figure3DSolidType) => {
    const base: Figure3DSolid = {
      type,
      origin: [0, 0, 0],
      color: 'blue',
      opacity: 0.72,
    };
    if (type === 'cube') base.side = 4;
    else if (type === 'box') {
      base.width = 5;
      base.depth = 3.5;
      base.height = 3;
    } else if (type === 'cylinder' || type === 'cone') {
      base.radius = 2.2;
      base.height = 4.5;
      base.showAxis = true;
      base.showRadius = true;
    } else if (type === 'frustum') {
      base.bottomRadius = 2.6;
      base.topRadius = 1.3;
      base.height = 3.8;
    } else if (type === 'sphere' || type === 'hemisphere') {
      base.radius = 2.5;
      base.showEquator = true;
      base.showRadius = true;
    } else if (type === 'pyramid') {
      base.sides = 4;
      base.radius = 2.6;
      base.height = 4.5;
      base.showAxis = true;
    } else if (type === 'prism') {
      base.sides = 3;
      base.radius = 2.4;
      base.height = 4.2;
    } else if (type === 'tetrahedron' || type === 'octahedron') {
      base.radius = 2.6;
    } else if (type === 'torus') {
      base.radius = 2.6;
      base.tubeRadius = 0.75;
    } else if (type === 'plane') {
      base.width = 6;
      base.depth = 6;
      base.opacity = 0.28;
    } else if (type === 'capsule') {
      base.radius = 1.45;
      base.length = 4.4;
      base.color = 'yellow';
      base.cutaway = 'front';
      base.innerColor = 'beige';
      base.pili = { count: 32, length: 0.55, color: 'brown' };
      base.flagella = { count: 2, length: 2.8, amplitude: 0.4, turns: 2, color: 'olive', end: 'right' };
    } else if (type === 'cutaway_sphere') {
      base.radius = 2.3;
      base.color = 'coral';
      base.cutaway = 'front';
      base.innerColor = 'teal';
      base.spikes = { count: 28, length: 0.65, color: 'olive', headColor: 'yellow', headRadius: 0.15 };
    } else if (type === 'helix') {
      base.radius = 1.1;
      base.height = 4.8;
      base.tubeRadius = 0.13;
      base.turns = 2.8;
      base.doubleHelix = true;
      base.secondaryColor = 'coral';
    } else if (type === 'capsid_helix') {
      base.radius = 1.45;
      base.height = 4.5;
      base.rows = 9;
      base.subunitsPerTurn = 12;
      base.color = 'green';
      base.secondaryColor = 'blue';
      base.showAxis = true;
    } else if (type === 'tube3d') {
      base.tubeRadius = 0.14;
      base.color = 'blue';
      base.path = [[-2, 0, 1], [-0.8, -0.8, 1.5], [0.5, 0.7, 1.2], [2, -0.2, 1.6]];
    } else if (type === 'cluster') {
      base.count = 22;
      base.itemRadius = 0.12;
      base.spread = [2.0, 1.0, 0.8];
      base.color = 'purple';
    } else if (type === 'ribbon3d') {
      base.color = 'orange';
      base.innerColor = 'beige';
      base.thickness = 0.45;
      base.cutaway = 'front';
      base.path = [[-3, 0.2, 0.4], [-1.2, -0.1, 0.4], [1.0, -0.1, 0.4], [3, 0.2, 0.4]];
      base.widths = [0.4, 1.6, 1.5, 0.7];
    }
    update({ solids3d: [...solids, base] });
  };

  const removeSolid = (idx: number) => {
    update({ solids3d: solids.filter((_, i) => i !== idx) });
  };

  const parseNum = (raw: string, fallback: number): number => {
    const n = toNumber(raw);
    return n !== null && Number.isFinite(n) ? n : fallback;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* معرض قوالب 3D */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-black text-[#0A84C1] flex items-center gap-1">
          <Box className="w-3.5 h-3.5" /> قوالب مجسمات 3D جاهزة (أحياء ورياضيات):
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
          {FIGURE3D_PRESETS.map((p) => {
            const isBio = p.category === 'bio';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onChange(createFigure3DFromPreset(p.id))}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border-2 border-b-3 border-[#E5E5E5] text-right cursor-pointer transition-all ${
                  isBio ? 'hover:bg-[#ECFDF5] hover:border-[#58CC02]' : 'hover:bg-[#E8F8FF] hover:border-[#1CB0F6]'
                }`}
                title={p.desc}
              >
                <span
                  className={`px-1.5 py-0.5 rounded-lg text-[10px] font-black shrink-0 ${
                    isBio ? 'bg-[#ECFDF5] text-[#15803D]' : 'bg-[#E8F8FF] text-[#0A84C1]'
                  }`}
                >
                  {p.badge}
                </span>
                <span className="text-[11px] font-black text-[#3C3C3C] leading-tight truncate">
                  {p.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* معاينة حية تفاعلية + محرر الخصائص */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        <div className="flex flex-col gap-2.5">
          {/* العنوان والوصف */}
          <div className="rounded-xl bg-white border-2 border-[#E5E5E5] p-2.5 flex flex-col gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inp}
                placeholder="عنوان المجسم (اختياري)"
                maxLength={FIGURE_LIMITS.title}
                value={figure.title || ''}
                onChange={(e) => update({ title: e.target.value || undefined })}
              />
              <input
                className={inp}
                placeholder="ملاحظة أسفل الشكل (اختياري)"
                maxLength={FIGURE_LIMITS.caption}
                value={figure.caption || ''}
                onChange={(e) => update({ caption: e.target.value || undefined })}
              />
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] font-black text-[#3C3C3C]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={view.showFloorGrid !== false}
                  onChange={(e) => updateView({ showFloorGrid: e.target.checked })}
                  className="accent-[#1CB0F6]"
                />
                شبكة الأرضية
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(view.showAxes)}
                  onChange={(e) => updateView({ showAxes: e.target.checked })}
                  className="accent-[#1CB0F6]"
                />
                محاور (س، ص، ع)
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(view.wireframe)}
                  onChange={(e) => updateView({ wireframe: e.target.checked })}
                  className="accent-[#A560E8]"
                />
                شفاف افتراضياً
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={view.showShadow !== false}
                  onChange={(e) => updateView({ showShadow: e.target.checked })}
                  className="accent-[#58CC02]"
                />
                ظل أرضي
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={view.showCallouts !== false}
                  onChange={(e) => updateView({ showCallouts: e.target.checked })}
                  className="accent-[#1CB0F6]"
                />
                إظهار التسميات
              </label>
            </div>
          </div>

          {/* إضافة مجسم جديد */}
          <div className="rounded-xl bg-white border-2 border-[#E5E5E5] p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#3C3C3C]">
                المجسمات ({solids.length})
              </span>
              <div className="flex items-center gap-1.5">
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    addSolid(e.target.value as Figure3DSolidType);
                    e.target.value = '';
                  }}
                  className="rounded-lg border-2 border-[#1CB0F6] bg-[#E8F8FF] text-[#0A84C1] text-[11px] font-black px-2 py-1 cursor-pointer outline-none"
                >
                  <option value="">+ إضافة مجسم...</option>
                  {SOLID_TYPES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {solids.length === 0 ? (
              <div className="text-center py-3 text-[11px] font-bold text-[#777777]">
                <PlusCircle className="w-4 h-4 mx-auto mb-1 text-[#1CB0F6]" />
                اختر قالباً من الأعلى أو أضف مجسماً جديداً (ويمكنك أيضاً تعديل الـ JSON لإضافة مقاطع ومتجهات مخصصة).
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-0.5">
                {solids.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border-2 border-[#EAEAEA] bg-[#FAFAFA] p-2.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={s.type}
                        onChange={(e) =>
                          updateSolid(idx, { type: e.target.value as Figure3DSolidType })
                        }
                        className="rounded-lg border border-[#DCDCDC] bg-white px-2 py-1 text-[11px] font-black text-[#3C3C3C]"
                      >
                        {SOLID_TYPES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSolid(idx)}
                        className="text-[#EA2B2B] hover:bg-[#FFDFE0] p-1 rounded-lg cursor-pointer"
                        title="حذف المجسم"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* الألوان */}
                    <div className="flex flex-wrap items-center gap-1">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => updateSolid(idx, { color: c.value })}
                          className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                            (s.color ?? 'blue') === c.value
                              ? 'border-[#3C3C3C] scale-115'
                              : 'border-white shadow-xs'
                          }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.label}
                        />
                      ))}
                      <input
                        className="mr-auto w-28 rounded-lg border border-[#DCDCDC] bg-white px-2 py-0.5 text-[11px] font-bold text-[#3C3C3C]"
                        placeholder="تسمية المجسم"
                        value={s.label || ''}
                        onChange={(e) => updateSolid(idx, { label: e.target.value || undefined })}
                      />
                    </div>

                    {/* خيارات المقطع العرضي للأشكال العضوية */}
                    {(s.type === 'capsule' || s.type === 'cutaway_sphere' || s.type === 'ribbon3d') && (
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-black text-[#555555]">
                        <label className="flex items-center gap-1">
                          المقطع:
                          <select
                            value={s.cutaway ?? 'none'}
                            onChange={(e) =>
                              updateSolid(idx, { cutaway: e.target.value as Figure3DCutawayMode })
                            }
                            className="rounded-lg border border-[#DCDCDC] bg-white px-1.5 py-0.5 text-[10px] font-bold"
                          >
                            <option value="none">مغلق كامل</option>
                            <option value="front">مفتوح أمامي</option>
                            <option value="quarter">مقطع ربع</option>
                            <option value="half">مقطع نصف</option>
                            <option value="top">مقطع علوي</option>
                          </select>
                        </label>
                      </div>
                    )}

                    {/* الأبعاد حسب النوع */}
                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-black text-[#666666]">
                      {s.type === 'cube' && (
                        <label>
                          الحرف
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.side ?? 4}
                            onChange={(e) => updateSolid(idx, { side: parseNum(e.target.value, 4) })}
                          />
                        </label>
                      )}
                      {s.type === 'box' && (
                        <>
                          <label>
                            العرض
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.width ?? 5}
                              onChange={(e) => updateSolid(idx, { width: parseNum(e.target.value, 5) })}
                            />
                          </label>
                          <label>
                            العمق
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.depth ?? 3.5}
                              onChange={(e) => updateSolid(idx, { depth: parseNum(e.target.value, 3.5) })}
                            />
                          </label>
                          <label>
                            الارتفاع
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.height ?? 3}
                              onChange={(e) => updateSolid(idx, { height: parseNum(e.target.value, 3) })}
                            />
                          </label>
                        </>
                      )}
                      {(s.type === 'cylinder' || s.type === 'cone' || s.type === 'pyramid' || s.type === 'prism') && (
                        <>
                          <label>
                            نصف القطر
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.radius ?? 2.2}
                              onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 2.2) })}
                            />
                          </label>
                          <label>
                            الارتفاع
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.height ?? 4.5}
                              onChange={(e) => updateSolid(idx, { height: parseNum(e.target.value, 4.5) })}
                            />
                          </label>
                        </>
                      )}
                      {(s.type === 'pyramid' || s.type === 'prism') && (
                        <label>
                          الأضلاع
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.sides ?? (s.type === 'prism' ? 3 : 4)}
                            onChange={(e) =>
                              updateSolid(idx, {
                                sides: Math.max(3, Math.min(24, Math.round(parseNum(e.target.value, 4)))),
                              })
                            }
                          />
                        </label>
                      )}
                      {s.type === 'frustum' && (
                        <>
                          <label>
                            نق سفلي
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.bottomRadius ?? 2.6}
                              onChange={(e) =>
                                updateSolid(idx, { bottomRadius: parseNum(e.target.value, 2.6) })
                              }
                            />
                          </label>
                          <label>
                            نق علوي
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.topRadius ?? 1.3}
                              onChange={(e) =>
                                updateSolid(idx, { topRadius: parseNum(e.target.value, 1.3) })
                              }
                            />
                          </label>
                          <label>
                            الارتفاع
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.height ?? 3.8}
                              onChange={(e) =>
                                updateSolid(idx, { height: parseNum(e.target.value, 3.8) })
                              }
                            />
                          </label>
                        </>
                      )}
                      {(s.type === 'sphere' ||
                        s.type === 'hemisphere' ||
                        s.type === 'tetrahedron' ||
                        s.type === 'octahedron' ||
                        s.type === 'torus') && (
                        <label>
                          نصف القطر
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.radius ?? 2.5}
                            onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 2.5) })}
                          />
                        </label>
                      )}
                      {s.type === 'torus' && (
                        <label>
                          سمك الحلقة
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.tubeRadius ?? 0.75}
                            onChange={(e) =>
                              updateSolid(idx, { tubeRadius: parseNum(e.target.value, 0.75) })
                            }
                          />
                        </label>
                      )}
                      {s.type === 'plane' && (
                        <>
                          <label>
                            العرض
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.width ?? 6}
                              onChange={(e) => updateSolid(idx, { width: parseNum(e.target.value, 6) })}
                            />
                          </label>
                          <label>
                            العمق
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.depth ?? 6}
                              onChange={(e) => updateSolid(idx, { depth: parseNum(e.target.value, 6) })}
                            />
                          </label>
                        </>
                      )}
                      {s.type === 'capsule' && (
                        <>
                          <label>
                            نصف القطر
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.radius ?? 1.45}
                              onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 1.45) })}
                            />
                          </label>
                          <label>
                            الطول
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.length ?? 4.5}
                              onChange={(e) => updateSolid(idx, { length: parseNum(e.target.value, 4.5) })}
                            />
                          </label>
                        </>
                      )}
                      {s.type === 'cutaway_sphere' && (
                        <label>
                          نصف القطر
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.radius ?? 2.35}
                            onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 2.35) })}
                          />
                        </label>
                      )}
                      {s.type === 'helix' && (
                        <>
                          <label>
                            نصف القطر
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.radius ?? 1.0}
                              onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 1.0) })}
                            />
                          </label>
                          <label>
                            الارتفاع
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.height ?? 4.5}
                              onChange={(e) => updateSolid(idx, { height: parseNum(e.target.value, 4.5) })}
                            />
                          </label>
                          <label>
                            اللفات
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.turns ?? 3}
                              onChange={(e) => updateSolid(idx, { turns: parseNum(e.target.value, 3) })}
                            />
                          </label>
                        </>
                      )}
                      {s.type === 'capsid_helix' && (
                        <>
                          <label>
                            نصف القطر
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.radius ?? 1.5}
                              onChange={(e) => updateSolid(idx, { radius: parseNum(e.target.value, 1.5) })}
                            />
                          </label>
                          <label>
                            الارتفاع
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.height ?? 4.5}
                              onChange={(e) => updateSolid(idx, { height: parseNum(e.target.value, 4.5) })}
                            />
                          </label>
                          <label>
                            الصفوف
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.rows ?? 10}
                              onChange={(e) =>
                                updateSolid(idx, { rows: Math.max(4, Math.min(18, Math.round(parseNum(e.target.value, 10)))) })
                              }
                            />
                          </label>
                        </>
                      )}
                      {s.type === 'tube3d' && (
                        <label>
                          سمك الأنبوب
                          <input
                            dir="ltr"
                            className={`${inp} font-latin mt-0.5`}
                            value={s.tubeRadius ?? 0.12}
                            onChange={(e) => updateSolid(idx, { tubeRadius: parseNum(e.target.value, 0.12) })}
                          />
                        </label>
                      )}
                      {s.type === 'cluster' && (
                        <>
                          <label>
                            العدد
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.count ?? 20}
                              onChange={(e) =>
                                updateSolid(idx, { count: Math.max(1, Math.min(120, Math.round(parseNum(e.target.value, 20)))) })
                              }
                            />
                          </label>
                          <label>
                            حجم الحبيبة
                            <input
                              dir="ltr"
                              className={`${inp} font-latin mt-0.5`}
                              value={s.itemRadius ?? 0.12}
                              onChange={(e) => updateSolid(idx, { itemRadius: parseNum(e.target.value, 0.12) })}
                            />
                          </label>
                        </>
                      )}
                      <label>
                        الشفافية
                        <input
                          dir="ltr"
                          type="number"
                          step="0.05"
                          min="0.1"
                          max="1"
                          className={`${inp} font-latin mt-0.5`}
                          value={s.opacity ?? view.opacity ?? 0.78}
                          onChange={(e) =>
                            updateSolid(idx, {
                              opacity: Math.max(0.1, Math.min(1, parseNum(e.target.value, 0.78))),
                            })
                          }
                        />
                      </label>
                    </div>

                    {/* خيارات الخطوط المساعدة */}
                    <div className="flex flex-wrap gap-2 text-[10px] font-black text-[#555555]">
                      {(s.type === 'cube' || s.type === 'box') && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(s.showDiagonals)}
                            onChange={(e) => updateSolid(idx, { showDiagonals: e.target.checked })}
                            className="accent-[#FF4B4B]"
                          />
                          إظهار القطر الفضائي
                        </label>
                      )}
                      {(s.type === 'cylinder' || s.type === 'cone' || s.type === 'pyramid' || s.type === 'frustum') && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(s.showAxis)}
                            onChange={(e) => updateSolid(idx, { showAxis: e.target.checked })}
                            className="accent-[#FF4B4B]"
                          />
                          محور الارتفاع
                        </label>
                      )}
                      {(s.type === 'cone' || s.type === 'pyramid') && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(s.showSlant)}
                            onChange={(e) => updateSolid(idx, { showSlant: e.target.checked })}
                            className="accent-[#A560E8]"
                          />
                          الراسم / الارتفاع الجانبي
                        </label>
                      )}
                      {(s.type === 'cylinder' || s.type === 'cone' || s.type === 'sphere' || s.type === 'hemisphere') && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(s.showRadius)}
                            onChange={(e) => updateSolid(idx, { showRadius: e.target.checked })}
                            className="accent-[#1CB0F6]"
                          />
                          نصف القطر
                        </label>
                      )}
                      {s.type === 'sphere' && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={s.showEquator !== false}
                            onChange={(e) => updateSolid(idx, { showEquator: e.target.checked })}
                            className="accent-[#1CB0F6]"
                          />
                          خط الاستواء
                        </label>
                      )}
                      {s.type === 'hemisphere' && (
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(s.inverted)}
                            onChange={(e) => updateSolid(idx, { inverted: e.target.checked })}
                            className="accent-[#1CB0F6]"
                          />
                          مقلوب (وعاء)
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* المعاينة التفاعلية */}
        <div className="flex flex-col gap-2">
          <Figure3DView figure={figure} compact allowZoom />
          <p className="text-[11px] font-bold text-[#0A84C1] text-center bg-white/90 rounded-xl border border-[#1CB0F6]/25 px-2.5 py-1.5">
            يمكنك تدوير المجسم بحرية 360° بالسحب، أو التبديل إلى الوضع الشفاف، أو تحرير القيم والمقاطع الدقيقة عبر تبويب «JSON متقدم».
          </p>
        </div>
      </div>
    </div>
  );
};
