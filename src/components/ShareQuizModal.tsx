import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  Loader2,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  Share2,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { formatDuration, isExamReady } from '../exam';
import { MathText } from '../mathText';
import {
  buildPublicShareUrl,
  buildShareMessageText,
  deletePublicSharedQuiz,
  deletePublicShareSubmission,
  formatPublicShareError,
  publishPublicSharedQuiz,
  reconstructExamQuestionsFromSubmission,
  setPublicSharedQuizActive,
  subscribePublicShareSubmissions,
  syncPublicSharedQuizContent,
} from '../sharedPublicQuizzes';
import type {
  MyQuiz,
  PublicSharedQuizDoc,
  PublicSharedSubmissionDoc,
  UserProfile,
} from '../types';
import { ExamReview } from './ExamReview';

interface Props {
  profile: UserProfile;
  sourceQuiz: MyQuiz | null;
  existingShare: PublicSharedQuizDoc | null;
  initialTab?: 'link' | 'results';
  onClose: () => void;
  onShareCreated?: (share: PublicSharedQuizDoc) => void;
  onShareDeleted?: (shareId: string) => void;
}

function formatArabicDateTime(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '—';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

export const ShareQuizModal: React.FC<Props> = ({
  profile,
  sourceQuiz,
  existingShare,
  initialTab = 'link',
  onClose,
  onShareCreated,
  onShareDeleted,
}) => {
  const [localShare, setLocalShare] = useState<PublicSharedQuizDoc | null>(existingShare);
  const [tab, setTab] = useState<'link' | 'results'>(existingShare ? initialTab : 'link');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKind, setCopiedKind] = useState<'link' | 'msg' | null>(null);
  const [confirmDeleteLink, setConfirmDeleteLink] = useState(false);

  const [submissions, setSubmissions] = useState<PublicSharedSubmissionDoc[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subsError, setSubsError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'score' | 'fastest'>('newest');
  const [reviewSubmission, setReviewSubmission] = useState<PublicSharedSubmissionDoc | null>(null);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  useEffect(() => {
    setLocalShare(existingShare);
  }, [existingShare]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (reviewSubmission) setReviewSubmission(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, reviewSubmission]);

  useEffect(() => {
    if (!localShare?.id) {
      setSubmissions([]);
      setSubsLoading(false);
      return;
    }
    setSubsLoading(true);
    setSubsError(null);
    return subscribePublicShareSubmissions(
      localShare.id,
      (items) => {
        setSubmissions(items);
        setSubsLoading(false);
        setSubsError(null);
      },
      (err) => {
        setSubsLoading(false);
        setSubsError(formatPublicShareError(err));
      }
    );
  }, [localShare?.id]);

  const readyCountInSource = useMemo(() => {
    if (!sourceQuiz) return 0;
    return sourceQuiz.questions.filter(isExamReady).length;
  }, [sourceQuiz]);

  const shareUrl = localShare ? buildPublicShareUrl(localShare.id) : '';
  const shareMessage = localShare
    ? buildShareMessageText(localShare.title, localShare.questionCount, shareUrl)
    : '';

  const showTempNotice = (text: string) => {
    setNotice(text);
    window.setTimeout(() => {
      setNotice((curr) => (curr === text ? null : curr));
    }, 3000);
  };

  const copyText = async (text: string, kind: 'link' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 2000);
    } catch {
      setError('تعذر النسخ التلقائي، يمكنك تحديد النص ونسخه يدوياً.');
    }
  };

  const handlePublish = async () => {
    if (!sourceQuiz) return;
    setBusy('publish');
    setError(null);
    try {
      const created = await publishPublicSharedQuiz({
        ownerId: profile.uid,
        ownerName: profile.fullNameQuad || 'مشارك',
        quiz: sourceQuiz,
      });
      setLocalShare(created);
      onShareCreated?.(created);
      showTempNotice('تم إنشاء رابط المشاركة العام بنجاح!');
    } catch (err) {
      setError(formatPublicShareError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleSync = async () => {
    if (!localShare || !sourceQuiz) return;
    setBusy('sync');
    setError(null);
    try {
      const res = await syncPublicSharedQuizContent(
        localShare.id,
        sourceQuiz,
        profile.fullNameQuad || localShare.ownerName
      );
      setLocalShare((prev) =>
        prev ? { ...prev, title: res.title, questionCount: res.questionCount, questions: sourceQuiz.questions.filter(isExamReady) } : prev
      );
      showTempNotice(`تم تحديث الرابط بأحدث نسخه (${res.questionCount} سؤال).`);
    } catch (err) {
      setError(formatPublicShareError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleToggleActive = async () => {
    if (!localShare) return;
    const nextActive = !localShare.isActive;
    setBusy('toggle');
    setError(null);
    try {
      await setPublicSharedQuizActive(localShare.id, nextActive);
      setLocalShare((prev) => (prev ? { ...prev, isActive: nextActive } : prev));
      showTempNotice(
        nextActive
          ? 'تم إعادة تفعيل الرابط وأصبح متاحاً للمشاركين.'
          : 'تم إيقاف الرابط مؤقتاً ولن يستقبل محاولات جديدة.'
      );
    } catch (err) {
      setError(formatPublicShareError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteShare = async () => {
    if (!localShare) return;
    const targetId = localShare.id;
    setBusy('delete');
    setError(null);
    try {
      await deletePublicSharedQuiz(targetId);
      onShareDeleted?.(targetId);
      onClose();
    } catch (err) {
      setError(formatPublicShareError(err));
      setBusy(null);
    }
  };

  const handleDeleteSubmission = async (sub: PublicSharedSubmissionDoc) => {
    if (!localShare) return;
    setBusy(`del_sub_${sub.id}`);
    setError(null);
    try {
      await deletePublicShareSubmission(localShare.id, sub);
      setConfirmDeleteSubId(null);
      if (reviewSubmission?.id === sub.id) setReviewSubmission(null);
      showTempNotice('تم حذف النتيجة.');
    } catch (err) {
      setError(formatPublicShareError(err));
    } finally {
      setBusy(null);
    }
  };

  const stats = useMemo(() => {
    const completed = submissions.length;
    const totalScore = submissions.reduce((sum, s) => sum + s.score, 0);
    const totalQuestions = submissions.reduce((sum, s) => sum + s.total, 0);
    const avgPct =
      completed > 0
        ? Math.round(submissions.reduce((sum, s) => sum + s.percentage, 0) / completed)
        : 0;
    const weightedPct =
      totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;
    const bestPct =
      completed > 0 ? Math.max(...submissions.map((s) => s.percentage)) : 0;
    const avgDuration =
      completed > 0
        ? Math.round(submissions.reduce((sum, s) => sum + s.durationSec, 0) / completed)
        : 0;
    return {
      views: Math.max(localShare?.viewsCount ?? 0, localShare?.startedCount ?? 0, completed),
      started: Math.max(localShare?.startedCount ?? 0, completed),
      completed,
      totalScore,
      totalQuestions,
      avgPct,
      weightedPct,
      bestPct,
      avgDuration,
    };
  }, [submissions, localShare]);

  const filteredSubmissions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = q
      ? submissions.filter((s) => s.participantName.toLowerCase().includes(q))
      : [...submissions];
    if (sortBy === 'score') {
      list.sort((a, b) => b.percentage - a.percentage || b.score - a.score || a.durationSec - b.durationSec);
    } else if (sortBy === 'fastest') {
      list.sort((a, b) => a.durationSec - b.durationSec || b.percentage - a.percentage);
    } else {
      list.sort((a, b) => b.finishedAt - a.finishedAt);
    }
    return list;
  }, [submissions, searchText, sortBy]);

  const reconstructedReview = useMemo(() => {
    if (!reviewSubmission || !localShare) return null;
    return reconstructExamQuestionsFromSubmission(localShare, reviewSubmission);
  }, [reviewSubmission, localShare]);

  const displayTitle = localShare?.title || sourceQuiz?.title || 'مشاركة الاختبار';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-[#F7F7F7] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* الرأس */}
        <div className="bg-white border-b-2 border-[#E5E5E5] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#E8F8FF] border-2 border-[#1CB0F6] flex items-center justify-center text-[#0A84C1]">
              <Share2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-[#3C3C3C] truncate">
                مشاركة الاختبار برابط عام
              </h2>
              <MathText
                text={displayTitle}
                className="text-xs font-extrabold text-[#777777] truncate block"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 shrink-0 rounded-xl bg-white border-2 border-[#E5E5E5] text-[#777777] hover:text-[#3C3C3C] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* التبويبات عند وجود رابط */}
        {localShare && !reviewSubmission && (
          <div className="bg-white border-b-2 border-[#E5E5E5] px-4 py-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('link')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-black cursor-pointer transition-colors ${
                tab === 'link'
                  ? 'bg-[#E8F8FF] border-[#1CB0F6] text-[#0A84C1]'
                  : 'bg-white border-[#E5E5E5] text-[#777777] hover:border-[#CECECE]'
              }`}
            >
              <Link2 className="w-4 h-4" /> الرابط والإعدادات
            </button>
            <button
              type="button"
              onClick={() => setTab('results')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-black cursor-pointer transition-colors ${
                tab === 'results'
                  ? 'bg-[#F5ECFF] border-[#A560E8] text-[#8938D6]'
                  : 'bg-white border-[#E5E5E5] text-[#777777] hover:border-[#CECECE]'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> النتائج والمشاركون
              <span className="px-2 py-0.5 rounded-full bg-[#A560E8] text-white text-[11px] font-latin">
                {submissions.length}
              </span>
            </button>
          </div>
        )}

        {/* المحتوى */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {error && (
            <div className="rounded-2xl border-2 border-[#FF4B4B] bg-[#FFDFE0] px-4 py-2.5 text-xs font-black text-[#EA2B2B]">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-2xl border-2 border-[#58CC02] bg-[#D7FFB8] px-4 py-2.5 text-xs font-black text-[#46A302] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* استعراض إجابات مشارك */}
          {reviewSubmission && reconstructedReview ? (
            <div className="flex flex-col gap-3">
              <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReviewSubmission(null)}
                    className="px-3 py-2 rounded-xl bg-white border-2 border-[#E5E5E5] text-xs font-black text-[#3C3C3C] flex items-center gap-1 cursor-pointer hover:bg-[#F7F7F7]"
                  >
                    <ArrowRight className="w-4 h-4" /> رجوع للنتائج
                  </button>
                  <div>
                    <div className="text-sm font-black text-[#3C3C3C]">
                      إجابات: {reviewSubmission.participantName}
                    </div>
                    <div className="text-[11px] font-bold text-[#777777]">
                      {formatArabicDateTime(reviewSubmission.finishedAt)} · اختار{' '}
                      <span className="font-latin">{reviewSubmission.chosenCount}</span> سؤال
                    </div>
                  </div>
                </div>
              </div>

              {reconstructedReview.missingCount > 0 && (
                <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFF4CC] px-4 py-2.5 text-xs font-bold text-[#8A6500]">
                  ملاحظة: تم تعديل أو حذف بعض الأسئلة من هذا الاختبار بعد تسليم هذه المحاولة، وقد تظهر الأسئلة المحدثة بدلاً من القديمة.
                </div>
              )}

              <ExamReview
                questions={reconstructedReview.questions}
                answers={reviewSubmission.answers}
                tableAnswers={reviewSubmission.tableAnswers}
                score={reviewSubmission.score}
                total={reviewSubmission.total}
                durationSec={reviewSubmission.durationSec}
              />
            </div>
          ) : !localShare ? (
            /* حالة عدم المشاركة بعد */
            <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-5 sm:p-6 flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-3xl bg-[#E8F8FF] border-2 border-[#1CB0F6] flex items-center justify-center text-[#0A84C1]">
                <Share2 className="w-8 h-8" />
              </div>
              <div className="flex flex-col gap-1.5 max-w-md">
                <h3 className="text-lg font-black text-[#3C3C3C]">
                  شارك هذا الاختبار مع أي شخص فوراً
                </h3>
                <p className="text-xs sm:text-sm font-bold text-[#777777] leading-relaxed">
                  سيحصل كل من يفتح الرابط على زر «ابدأ» مباشرة بدون أي تسجيل دخول، ويمكنه اختيار عدد الأسئلة التي يريد اختبار نفسه فيها ومراجعة جميع إجاباته مع الشرح بعد الانتهاء.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full text-right">
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] p-3">
                  <div className="text-xs font-black text-[#46A302]">بدون تسجيل دخول</div>
                  <div className="text-[11px] font-bold text-[#777777] mt-0.5">
                    يفتح الرابط ويبدأ فوراً بضغطة زر
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] p-3">
                  <div className="text-xs font-black text-[#0A84C1]">تحديد عدد الأسئلة</div>
                  <div className="text-[11px] font-bold text-[#777777] mt-0.5">
                    متاح {readyCountInSource} سؤال جاهز للاختيار
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] p-3">
                  <div className="text-xs font-black text-[#8938D6]">تتبع النتائج كامل</div>
                  <div className="text-[11px] font-bold text-[#777777] mt-0.5">
                    عدد الزيارات، الدرجات، المتوسط، وإجابات الكل
                  </div>
                </div>
              </div>

              {readyCountInSource === 0 ? (
                <div className="w-full rounded-2xl border-2 border-[#FFC800] bg-[#FFF4CC] p-3 text-xs font-black text-[#8A6500]">
                  لا توجد أسئلة جاهزة ومحددة الإجابة الصحيحة في هذا الاختبار حالياً. عدّل الاختبار وأضف الإجابات الصحيحة أولاً.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handlePublish()}
                  disabled={busy === 'publish'}
                  className="duo-btn w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#58CC02] hover:bg-[#61DF03] border-2 border-b-4 border-[#46A302] text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {busy === 'publish' ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> جاري إنشاء الرابط...
                    </>
                  ) : (
                    <>
                      <Link2 className="w-5 h-5" /> إنشاء رابط مشاركة عام
                    </>
                  )}
                </button>
              )}
            </div>
          ) : tab === 'link' ? (
            /* تبويب الرابط والإعدادات */
            <div className="flex flex-col gap-3">
              {/* بطاقة الرابط */}
              <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-black border-2 ${
                        localShare.isActive
                          ? 'bg-[#D7FFB8] border-[#58CC02] text-[#46A302]'
                          : 'bg-[#FFF4CC] border-[#FFC800] text-[#8A6500]'
                      }`}
                    >
                      {localShare.isActive ? 'الرابط نشط ويستقبل مشاركين' : 'الرابط متوقف مؤقتاً'}
                    </span>
                    <span className="text-xs font-extrabold text-[#777777]">
                      <span className="font-latin">{localShare.questionCount}</span> سؤال متاح
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#777777]">
                    <span>دخلوا: <span className="font-latin text-[#3C3C3C]">{stats.views}</span></span>
                    <span>·</span>
                    <span>أكملوا: <span className="font-latin text-[#3C3C3C]">{stats.completed}</span></span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 px-3 py-2.5 rounded-2xl border-2 border-[#E5E5E5] bg-[#FAFAFA] text-xs font-bold font-latin text-[#3C3C3C] outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(shareUrl, 'link')}
                      className="duo-btn flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-[#1CB0F6] border-2 border-b-4 border-[#0A84C1] text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedKind === 'link' ? (
                        <>
                          <Check className="w-4 h-4" /> تم النسخ
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" /> نسخ الرابط
                        </>
                      )}
                    </button>
                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="duo-btn px-3.5 py-2.5 rounded-2xl bg-white border-2 border-b-4 border-[#E5E5E5] text-[#3C3C3C] text-xs font-black flex items-center gap-1.5 hover:bg-[#F7F7F7]"
                    >
                      <ExternalLink className="w-4 h-4" /> فتح
                    </a>
                  </div>
                </div>
              </div>

              {/* رسالة جاهزة للإرسال */}
              <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#3C3C3C] flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-[#58CC02]" /> رسالة جاهزة للإرسال (واتساب / تيليجرام)
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText(shareMessage, 'msg')}
                    className="px-3 py-1.5 rounded-xl bg-[#D7FFB8] border-2 border-[#58CC02] text-[#46A302] text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKind === 'msg' ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> تم نسخ الرسالة
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> نسخ الرسالة
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs font-bold text-[#555555] bg-[#FAFAFA] border-2 border-[#EFEFEF] rounded-2xl p-3 leading-relaxed">
                  {shareMessage}
                </pre>
              </div>

              {/* أدوات التحكم بالرابط */}
              <div className="rounded-3xl border-2 border-[#E5E5E5] border-b-4 bg-white p-4 flex flex-col gap-2.5">
                <h4 className="text-xs font-black text-[#3C3C3C]">إدارة الرابط</h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleActive()}
                    disabled={busy === 'toggle'}
                    className={`duo-btn px-4 py-2 rounded-2xl border-2 border-b-4 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                      localShare.isActive
                        ? 'bg-[#FFF4CC] border-[#FFC800] text-[#8A6500]'
                        : 'bg-[#D7FFB8] border-[#58CC02] text-[#46A302]'
                    }`}
                  >
                    {busy === 'toggle' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : localShare.isActive ? (
                      <PauseCircle className="w-4 h-4" />
                    ) : (
                      <PlayCircle className="w-4 h-4" />
                    )}
                    {localShare.isActive ? 'إيقاف الرابط مؤقتاً' : 'إعادة تفعيل الرابط'}
                  </button>

                  {sourceQuiz && (
                    <button
                      type="button"
                      onClick={() => void handleSync()}
                      disabled={busy === 'sync' || readyCountInSource === 0}
                      className="duo-btn px-4 py-2 rounded-2xl bg-white border-2 border-b-4 border-[#1CB0F6] text-[#0A84C1] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {busy === 'sync' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      مزامنة آخر تعديلات الاختبار ({readyCountInSource})
                    </button>
                  )}

                  {confirmDeleteLink ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteShare()}
                        disabled={busy === 'delete'}
                        className="px-4 py-2 rounded-2xl bg-[#FF4B4B] border-2 border-b-4 border-[#EA2B2B] text-white text-xs font-black cursor-pointer disabled:opacity-60"
                      >
                        {busy === 'delete' ? 'جاري الحذف...' : 'تأكيد حذف الرابط وكل نتائجه'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLink(false)}
                        className="px-3 py-2 rounded-2xl bg-white border-2 border-[#E5E5E5] text-xs font-black text-[#777777] cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLink(true)}
                      className="px-4 py-2 rounded-2xl bg-white border-2 border-[#E5E5E5] text-[#EA2B2B] text-xs font-black flex items-center gap-1.5 cursor-pointer hover:bg-[#FFDFE0]"
                    >
                      <Trash2 className="w-4 h-4" /> حذف الرابط
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* تبويب النتائج والمشاركون */
            <div className="flex flex-col gap-3">
              {/* بطاقات الملخص */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
                    <Eye className="w-3.5 h-3.5 text-[#1CB0F6]" /> دخلوا الرابط
                  </div>
                  <div className="text-2xl font-black font-latin text-[#3C3C3C] mt-0.5">
                    {stats.views}
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
                    <PlayCircle className="w-3.5 h-3.5 text-[#FFC800]" /> بدأوا الاختبار
                  </div>
                  <div className="text-2xl font-black font-latin text-[#3C3C3C] mt-0.5">
                    {stats.started}
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
                    <Users className="w-3.5 h-3.5 text-[#58CC02]" /> أكملوا الاختبار
                  </div>
                  <div className="text-2xl font-black font-latin text-[#46A302] mt-0.5">
                    {stats.completed}
                  </div>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#777777]">
                    <Trophy className="w-3.5 h-3.5 text-[#A560E8]" /> المتوسط العام
                  </div>
                  <div className="text-2xl font-black font-latin text-[#8938D6] mt-0.5">
                    {stats.avgPct}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#777777]">مجموع الدرجات</span>
                  <span dir="ltr" className="text-sm font-black font-latin text-[#3C3C3C]">
                    {stats.totalScore} / {stats.totalQuestions}
                  </span>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#777777]">أعلى نتيجة</span>
                  <span className="text-sm font-black font-latin text-[#46A302]">
                    {stats.bestPct}%
                  </span>
                </div>
                <div className="rounded-2xl border-2 border-[#E5E5E5] bg-white px-3 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#777777]">متوسط الوقت</span>
                  <span className="text-sm font-black font-latin text-[#0A84C1]">
                    {formatDuration(stats.avgDuration)}
                  </span>
                </div>
              </div>

              {/* بحث وترتيب */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#999999] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="ابحث باسم المشارك..."
                    className="w-full pr-9 pl-3 py-2 rounded-2xl border-2 border-[#E5E5E5] bg-white text-xs font-bold text-[#3C3C3C] outline-none focus:border-[#1CB0F6]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'newest', label: 'الأحدث' },
                      { id: 'score', label: 'الأعلى درجة' },
                      { id: 'fastest', label: 'الأسرع' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`px-3 py-2 rounded-xl border-2 text-xs font-black cursor-pointer ${
                        sortBy === opt.id
                          ? 'bg-[#A560E8] border-[#8938D6] text-white'
                          : 'bg-white border-[#E5E5E5] text-[#777777]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {subsError && (
                <div className="rounded-2xl border-2 border-[#FF4B4B] bg-[#FFDFE0] p-3 text-xs font-black text-[#EA2B2B]">
                  {subsError}
                </div>
              )}

              {subsLoading ? (
                <div className="rounded-3xl border-2 border-[#E5E5E5] bg-white p-8 flex items-center justify-center gap-2 text-sm font-black text-[#777777]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#A560E8]" />
                  <span>جاري تحميل نتائج المشاركين...</span>
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="rounded-3xl border-2 border-dashed border-[#D8D8D8] bg-white p-8 text-center flex flex-col items-center gap-2">
                  <Award className="w-9 h-9 text-[#CCCCCC]" />
                  <p className="text-sm font-black text-[#3C3C3C]">
                    {submissions.length === 0
                      ? 'لا توجد محاولات مكتملة حتى الآن'
                      : 'لا توجد نتائج تطابق البحث'}
                  </p>
                  {submissions.length === 0 && (
                    <p className="text-xs font-bold text-[#777777]">
                      انسخ الرابط وأرسله للمشاركين وستظهر نتائج كل شخص هنا لحظياً بمجرد إنهاء الاختبار.
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {filteredSubmissions.map((sub, idx) => {
                    const tone =
                      sub.percentage >= 85
                        ? 'bg-[#D7FFB8] border-[#58CC02] text-[#46A302]'
                        : sub.percentage >= 50
                        ? 'bg-[#FFF4CC] border-[#FFC800] text-[#8A6500]'
                        : 'bg-[#FFDFE0] border-[#FF4B4B] text-[#EA2B2B]';
                    const rankTone =
                      sortBy === 'score' && idx === 0
                        ? 'bg-[#FFC800] border-[#E5A400] text-white'
                        : sortBy === 'score' && idx === 1
                        ? 'bg-[#C0C7D1] border-[#9AA3AF] text-white'
                        : sortBy === 'score' && idx === 2
                        ? 'bg-[#CD7F32] border-[#A86424] text-white'
                        : 'bg-[#F2F2F2] border-[#E0E0E0] text-[#666666]';

                    return (
                      <div
                        key={sub.id}
                        className="rounded-2xl border-2 border-[#E5E5E5] border-b-4 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-8 h-8 shrink-0 rounded-xl border-2 font-black font-latin text-xs flex items-center justify-center ${rankTone}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-black text-[#3C3C3C] truncate">
                              {sub.participantName}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#777777]">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span className="font-latin">{formatDuration(sub.durationSec)}</span>
                              </span>
                              <span>·</span>
                              <span>
                                اختار <span className="font-latin">{sub.chosenCount}</span> سؤال
                              </span>
                              <span>·</span>
                              <span>{formatArabicDateTime(sub.finishedAt)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2.5 py-1 rounded-xl border-2 text-xs font-black font-latin ${tone}`}>
                            <span dir="ltr">{sub.score}/{sub.total}</span> · {sub.percentage}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setReviewSubmission(sub)}
                            className="px-3 py-1.5 rounded-xl bg-[#E8F8FF] border-2 border-[#1CB0F6] text-[#0A84C1] text-xs font-black cursor-pointer hover:bg-[#D5F2FF]"
                          >
                            عرض الإجابات
                          </button>
                          {confirmDeleteSubId === sub.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteSubmission(sub)}
                                disabled={busy === `del_sub_${sub.id}`}
                                className="px-2.5 py-1.5 rounded-xl bg-[#FF4B4B] text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
                              >
                                {busy === `del_sub_${sub.id}` ? '...' : 'تأكيد'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSubId(null)}
                                className="px-2 py-1.5 rounded-xl bg-white border border-[#E5E5E5] text-[11px] font-black text-[#777777] cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteSubId(sub.id)}
                              title="حذف هذه النتيجة"
                              className="p-1.5 rounded-xl bg-white border-2 border-[#E5E5E5] text-[#999999] hover:text-[#EA2B2B] hover:border-[#FF4B4B] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
