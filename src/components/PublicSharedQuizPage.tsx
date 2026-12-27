import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  Play,
  RotateCcw,
  Shuffle,
  UserCheck,
} from 'lucide-react';
import { isExamReady, scoreExam } from '../exam';
import { MathText } from '../mathText';
import {
  buildPublicExamQuestions,
  fetchPublicSharedQuizById,
  formatPublicShareError,
  incrementPublicShareStart,
  incrementPublicShareView,
  submitPublicSharedQuizAttempt,
} from '../sharedPublicQuizzes';
import type { ExamQuestion, ExamSettings, PublicSharedQuizDoc } from '../types';
import { DuoOwlEmblem } from './DuoIcons';
import { ExamReview } from './ExamReview';
import { ExamRunner } from './ExamRunner';

interface Props {
  shareId: string;
  onExitToApp?: () => void;
}

type Phase = 'loading' | 'error' | 'paused' | 'setup' | 'run' | 'result';

const NAME_STORAGE_KEY = 'duoboard_guest_participant_name';
const PRESET_COUNTS = [5, 10, 15, 20, 30, 50];
const TIMER_PRESETS_MIN = [0, 10, 20, 30, 45, 60];

export const PublicSharedQuizPage: React.FC<Props> = ({ shareId, onExitToApp }) => {
  const [phase, setPhase] = useState<Phase>('loading');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<PublicSharedQuizDoc | null>(null);

  const [participantName, setParticipantName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [showLaws, setShowLaws] = useState<boolean>(false);
  const [totalMinutes, setTotalMinutes] = useState<number>(0);

  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [examSettings, setExamSettings] = useState<ExamSettings | null>(null);
  const [finalAnswers, setFinalAnswers] = useState<number[]>([]);
  const [finalTableAnswers, setFinalTableAnswers] = useState<
    Record<string, Record<string, string>> | undefined
  >(undefined);
  const [finalDurationSec, setFinalDurationSec] = useState<number>(0);
  const [submitState, setSubmitState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const viewedRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    setPhase('loading');
    setErrorText(null);
    fetchPublicSharedQuizById(shareId)
      .then((docData) => {
        if (!alive) return;
        if (!docData) {
          setErrorText('هذا الرابط غير موجود أو تم حذفه من قِبل صاحب الاختبار.');
          setPhase('error');
          return;
        }
        const readyQuestions = docData.questions.filter(isExamReady);
        if (readyQuestions.length === 0) {
          setErrorText('لا توجد أسئلة جاهزة في هذا الاختبار حالياً.');
          setPhase('error');
          return;
        }
        setQuiz(docData);
        setQuestionCount(readyQuestions.length);
        if (!docData.isActive) {
          setPhase('paused');
          return;
        }
        setPhase('setup');
        if (viewedRef.current !== shareId) {
          viewedRef.current = shareId;
          void incrementPublicShareView(shareId);
        }
      })
      .catch((err) => {
        if (!alive) return;
        setErrorText(formatPublicShareError(err));
        setPhase('error');
      });

    return () => {
      alive = false;
    };
  }, [shareId]);

  const readyPool = useMemo(() => {
    if (!quiz) return [];
    return quiz.questions.filter(isExamReady);
  }, [quiz]);

  const maxCount = readyPool.length;
  const hasAnyLaws = useMemo(
    () => readyPool.some((q) => Array.isArray(q.laws) && q.laws.length > 0),
    [readyPool]
  );

  const countPresets = useMemo(() => {
    const filtered = PRESET_COUNTS.filter((c) => c < maxCount);
    return [...filtered, maxCount].filter((v, idx, arr) => v > 0 && arr.indexOf(v) === idx);
  }, [maxCount]);

  const handleStart = () => {
    if (!quiz || maxCount === 0) return;
    const safeCount = Math.max(1, Math.min(maxCount, Math.floor(questionCount || maxCount)));
    const trimmedName = participantName.trim();
    try {
      if (trimmedName) window.localStorage.setItem(NAME_STORAGE_KEY, trimmedName);
    } catch {
      // Ignore storage failures
    }

    const built = buildPublicExamQuestions(quiz, safeCount, shuffleQuestions);
    const settings: ExamSettings = {
      sourceMode: 'single',
      mixMode: 'total',
      quizIds: [quiz.sourceQuizId || quiz.id],
      quizTitles: [quiz.title],
      questionCount: built.length,
      shuffleQuestions,
      shuffleChoices: false,
      showLaws: hasAnyLaws ? showLaws : false,
      timing: totalMinutes > 0 ? 'total' : 'none',
      seconds: totalMinutes > 0 ? totalMinutes * 60 : 0,
    };

    setExamQuestions(built);
    setExamSettings(settings);
    setFinalAnswers([]);
    setFinalTableAnswers(undefined);
    setFinalDurationSec(0);
    setSubmitState('idle');
    setSubmitError(null);
    setPhase('run');

    void incrementPublicShareStart(quiz.id);
  };

  const handleFinish = (
    answers: number[],
    durationSec: number,
    tableAnswers?: Record<string, Record<string, string>>
  ) => {
    setFinalAnswers(answers);
    setFinalTableAnswers(tableAnswers);
    setFinalDurationSec(durationSec);
    setPhase('result');

    if (!quiz) return;
    setSubmitState('saving');
    setSubmitError(null);
    submitPublicSharedQuizAttempt({
      shareId: quiz.id,
      participantName: participantName.trim() || 'مشارك بدون اسم',
      selectedQuestions: examQuestions,
      answers,
      tableAnswers,
      durationSec,
    })
      .then(() => {
        setSubmitState('saved');
      })
      .catch((err) => {
        setSubmitState('error');
        setSubmitError(formatPublicShareError(err));
      });
  };

  const finalScore = useMemo(
    () => scoreExam(examQuestions, finalAnswers, finalTableAnswers),
    [examQuestions, finalAnswers, finalTableAnswers]
  );

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col" dir="rtl">
      {/* شريط علوي مبسّط */}
      <header className="sticky top-0 z-20 bg-white border-b-2 border-[#E5E5E5]">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <DuoOwlEmblem className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black text-[#3C3C3C] truncate">
                اختبار مشترك
              </div>
              {quiz && (
                <div className="text-[11px] font-bold text-[#777777] truncate">
                  بمشاركة: {quiz.ownerName}
                </div>
              )}
            </div>
          </div>

          {onExitToApp && (
            <button
              type="button"
              onClick={onExitToApp}
              className="duo-btn px-3.5 py-2 rounded-2xl bg-white border-2 border-b-4 border-[#E5E5E5] text-xs font-black text-[#3C3C3C] flex items-center gap-1.5 cursor-pointer hover:bg-[#F7F7F7]"
            >
              <ArrowRight className="w-4 h-4" /> العودة للتطبيق
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col gap-4">
        {phase === 'loading' && (
          <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-10 text-center flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#58CC02]" />
            <div className="text-base font-black text-[#3C3C3C]">جاري فتح الاختبار...</div>
            <p className="text-xs font-bold text-[#777777]">لا يلزم تسجيل دخول للبدء</p>
          </div>
        )}

        {phase === 'error' && (
          <div className="rounded-3xl border-2 border-[#FF4B4B] border-b-4 bg-white p-8 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#FFDFE0] border-2 border-[#FF4B4B] flex items-center justify-center text-[#EA2B2B]">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-black text-[#3C3C3C]">تعذر فتح الاختبار</h1>
            <p className="text-sm font-bold text-[#777777] max-w-md leading-relaxed">
              {errorText || 'تحقق من صحة الرابط وحاول مجدداً.'}
            </p>
            {onExitToApp && (
              <button
                type="button"
                onClick={onExitToApp}
                className="duo-btn mt-1 px-6 py-2.5 rounded-2xl bg-[#58CC02] border-2 border-b-4 border-[#46A302] text-white text-sm font-black cursor-pointer"
              >
                العودة للرئيسية
              </button>
            )}
          </div>
        )}

        {phase === 'paused' && quiz && (
          <div className="rounded-3xl border-2 border-[#FFC800] border-b-4 bg-white p-8 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF4CC] border-2 border-[#FFC800] flex items-center justify-center text-[#8A6500]">
              <PauseCircle className="w-7 h-7" />
            </div>
            <MathText text={quiz.title} className="text-lg font-black text-[#3C3C3C]" />
            <p className="text-sm font-bold text-[#777777] max-w-md">
              تم إيقاف استقبال محاولات جديدة لهذا الاختبار مؤقتاً من قِبل صاحب الرابط.
            </p>
          </div>
        )}

        {phase === 'setup' && quiz && (
          <div className="flex flex-col gap-4">
            {/* بطاقة الترحيب والاختبار */}
            <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-col gap-2 text-center items-center">
                <span className="px-3 py-1 rounded-full bg-[#D7FFB8] border-2 border-[#58CC02] text-[#46A302] text-xs font-black">
                  دخول مباشر بدون تسجيل دخول
                </span>
                <MathText
                  text={quiz.title}
                  className="text-xl sm:text-2xl font-black text-[#3C3C3C] leading-snug"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold text-[#777777]">
                  <span>بمشاركة: <span className="text-[#3C3C3C]">{quiz.ownerName}</span></span>
                  <span>·</span>
                  <span>
                    إجمالي الأسئلة المتاحة: <span className="font-latin text-[#0A84C1]">{maxCount}</span>
                  </span>
                </div>
              </div>

              {/* الاسم الاختياري */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[#F0F0F0]">
                <label
                  htmlFor="guest-participant-name"
                  className="text-xs font-black text-[#3C3C3C] flex items-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4 text-[#1CB0F6]" />
                  اسمك (اختياري)
                </label>
                <input
                  id="guest-participant-name"
                  type="text"
                  maxLength={80}
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  placeholder="اكتب اسمك ليظهر لصاحب الاختبار مع نتيجتك..."
                  className="w-full px-4 py-3 rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] text-sm font-bold text-[#3C3C3C] outline-none focus:border-[#1CB0F6] focus:bg-white"
                />
              </div>

              {/* تحديد عدد الأسئلة */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#F0F0F0]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-black text-[#3C3C3C]">
                    كم سؤال تريد أن تختبر فيه؟
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={maxCount}
                      value={questionCount}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw)) return;
                        setQuestionCount(Math.max(1, Math.min(maxCount, Math.floor(raw))));
                      }}
                      className="w-20 px-2.5 py-1.5 rounded-xl border-2 border-[#1CB0F6] bg-[#E8F8FF] text-center text-sm font-black font-latin text-[#0A84C1] outline-none"
                    />
                    <span className="text-xs font-extrabold text-[#777777]">
                      من <span className="font-latin">{maxCount}</span>
                    </span>
                  </div>
                </div>

                <input
                  type="range"
                  min={1}
                  max={maxCount}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full accent-[#58CC02] cursor-pointer"
                />

                <div className="flex flex-wrap gap-2">
                  {countPresets.map((c) => {
                    const isAll = c === maxCount;
                    const active = questionCount === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setQuestionCount(c)}
                        className={`px-3.5 py-1.5 rounded-xl border-2 text-xs font-black cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#58CC02] border-[#46A302] text-white'
                            : 'bg-white border-[#E5E5E5] text-[#3C3C3C] hover:border-[#58CC02]'
                        }`}
                      >
                        {isAll ? `الكل (${c})` : `${c} سؤال`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* خيارات إضافية خفيفة */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#F0F0F0]">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShuffleQuestions((v) => !v)}
                    className={`px-3.5 py-2 rounded-2xl border-2 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      shuffleQuestions
                        ? 'bg-[#F5ECFF] border-[#A560E8] text-[#8938D6]'
                        : 'bg-white border-[#E5E5E5] text-[#777777]'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" /> خلط ترتيب الأسئلة
                  </button>

                  {hasAnyLaws && (
                    <button
                      type="button"
                      onClick={() => setShowLaws((v) => !v)}
                      className={`px-3.5 py-2 rounded-2xl border-2 text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                        showLaws
                          ? 'bg-[#FFF4CC] border-[#FFC800] text-[#8A6500]'
                          : 'bg-white border-[#E5E5E5] text-[#777777]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" /> إظهار القوانين المساعدة
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-[#777777] flex items-center gap-1 ml-1">
                    <Clock className="w-3.5 h-3.5" /> الوقت:
                  </span>
                  {TIMER_PRESETS_MIN.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTotalMinutes(m)}
                      className={`px-2.5 py-1 rounded-xl border-2 text-[11px] font-black cursor-pointer ${
                        totalMinutes === m
                          ? 'bg-[#E8F8FF] border-[#1CB0F6] text-[#0A84C1]'
                          : 'bg-white border-[#E5E5E5] text-[#777777]'
                      }`}
                    >
                      {m === 0 ? 'بدون وقت' : `${m} د`}
                    </button>
                  ))}
                </div>
              </div>

              {/* زر ابدأ */}
              <button
                type="button"
                onClick={handleStart}
                className="duo-btn mt-1 w-full py-4 rounded-2xl bg-[#58CC02] hover:bg-[#61DF03] border-2 border-b-4 border-[#46A302] text-white text-lg font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-white" />
                ابدأ الاختبار الآن ({questionCount} سؤال)
              </button>
            </div>
          </div>
        )}

        {phase === 'run' && examSettings && examQuestions.length > 0 && (
          <ExamRunner
            ownerId=""
            settings={examSettings}
            questions={examQuestions}
            onFinish={handleFinish}
            onExit={() => setPhase('setup')}
            guestMode
          />
        )}

        {phase === 'result' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-[#3C3C3C]">
                  أحسنت{participantName.trim() ? ` يا ${participantName.trim()}` : ''}! هذه نتيجتك ومراجعة إجاباتك
                </h2>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-bold">
                  {submitState === 'saving' && (
                    <span className="text-[#0A84C1] flex items-center gap-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> جاري إرسال نتيجتك لصاحب الاختبار...
                    </span>
                  )}
                  {submitState === 'saved' && (
                    <span className="text-[#46A302] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> تم حفظ نتيجتك وإرسالها لصاحب الاختبار بنجاح.
                    </span>
                  )}
                  {submitState === 'error' && (
                    <span className="text-[#EA2B2B]">
                      تعذر إرسال النتيجة ({submitError || 'خطأ بالاتصال'})، لكن يمكنك مراجعة إجاباتك بالكامل بالأسفل.
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="duo-btn px-4 py-2 rounded-2xl bg-[#1CB0F6] border-2 border-b-4 border-[#0A84C1] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> إعادة الاختبار
                </button>
              </div>
            </div>

            <ExamReview
              questions={examQuestions}
              answers={finalAnswers}
              tableAnswers={finalTableAnswers}
              score={finalScore}
              total={examQuestions.length}
              durationSec={finalDurationSec}
            />
          </div>
        )}
      </main>
    </div>
  );
};
