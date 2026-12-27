import { increment, limit, orderBy } from 'firebase/firestore';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from './firestoreTracked';
import {
  activeFirebaseConfig,
  db,
  encodeCompactFirebaseConfig,
  isCustomFirebaseConfig,
} from './firebase';
import { isExamReady, isQuestionAnswered, isQuestionCorrect, shuffle } from './exam';
import {
  decodeQuizQuestionFromFirestore,
  encodeQuestionFieldsForFirestore,
} from './quizTable';
import type {
  ExamQuestion,
  MyQuiz,
  PublicSharedQuizDoc,
  PublicSharedSubmissionDoc,
  QuizQuestion,
} from './types';

const PUBLIC_SHARES_COLLECTION = 'publicSharedQuizzes';
const SUBMISSIONS_SUBCOLLECTION = 'submissions';
const MAX_PUBLIC_SHARE_BYTES = 900_000;
const SHARE_VIEW_SESSION_PREFIX = 'duoboard_share_viewed_';

export const SHARE_ID_REGEX = /^[a-zA-Z0-9_\-]{4,128}$/;

function randomAlphaNum(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const out: string[] = [];
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(length);
    crypto.getRandomValues(buf);
    for (let i = 0; i < length; i++) {
      out.push(chars[buf[i] % chars.length]);
    }
    return out.join('');
  }
  for (let i = 0; i < length; i++) {
    out.push(chars[Math.floor(Math.random() * chars.length)]);
  }
  return out.join('');
}

export function generateShareId(): string {
  return `sh_${randomAlphaNum(14)}`;
}

export function generateSubmissionId(): string {
  return `sub_${Date.now().toString(36)}_${randomAlphaNum(8)}`;
}

export function isValidShareId(value: string | null | undefined): value is string {
  return typeof value === 'string' && SHARE_ID_REGEX.test(value.trim());
}

export function buildPublicShareUrl(shareId: string): string {
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '/';
  const params = new URLSearchParams();
  params.set('share', shareId);
  if (isCustomFirebaseConfig) {
    try {
      const encoded = encodeCompactFirebaseConfig(activeFirebaseConfig);
      if (encoded) params.set('fb', encoded);
    } catch {
      // Ignore compact config encoding errors
    }
  }
  return `${base}?${params.toString()}`;
}

export function buildShareMessageText(
  title: string,
  questionCount: number,
  shareUrl: string
): string {
  return [
    `اختبر نفسك الآن في: «${title}»`,
    `عدد الأسئلة المتاحة: ${questionCount} سؤال (يمكنك اختيار العدد الذي يناسبك قبل البدء)`,
    `الدخول مباشر بدون أي تسجيل دخول، وبعد الانتهاء ستظهر لك نتيجتك وتصحيح جميع الإجابات مع الشرح:`,
    shareUrl,
  ].join('\n');
}

function estimateJsonBytes(val: unknown): number {
  try {
    const json = JSON.stringify(val);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(json).length;
    }
    return json.length * 2;
  } catch {
    return 0;
  }
}

export function sanitizeQuestionsForPublicShare(questions: QuizQuestion[]): {
  encoded: Record<string, unknown>[];
  count: number;
} {
  const ready = (Array.isArray(questions) ? questions : []).filter(isExamReady);
  if (ready.length === 0) {
    throw new Error('لا توجد أسئلة جاهزة للاختبار (محددة الإجابة الصحيحة) لمشاركتها.');
  }
  const encoded = ready.map((rawQ, idx) => {
    const cleanId =
      typeof rawQ.id === 'string' && rawQ.id.trim().length > 0
        ? rawQ.id.trim().slice(0, 128)
        : `q_${idx + 1}`;
    const qObj: Record<string, unknown> = {
      id: cleanId,
      ...(rawQ.questionType ? { questionType: rawQ.questionType } : {}),
      text: String(rawQ.text ?? '').trim(),
      choices: Array.isArray(rawQ.choices) ? rawQ.choices.map((c) => String(c ?? '')) : [],
      correctIndex: Number.isInteger(rawQ.correctIndex) ? rawQ.correctIndex : -1,
      answer: String(rawQ.answer ?? ''),
      explanation: String(rawQ.explanation ?? ''),
      ...(Array.isArray(rawQ.laws) && rawQ.laws.length > 0 ? { laws: rawQ.laws } : {}),
      ...(rawQ.table ? { table: rawQ.table } : {}),
      ...(rawQ.dataTable ? { dataTable: rawQ.dataTable } : {}),
      ...(rawQ.chart ? { chart: rawQ.chart } : {}),
      ...(rawQ.figure ? { figure: rawQ.figure } : {}),
      ...(rawQ.explanationChart ? { explanationChart: rawQ.explanationChart } : {}),
      ...(rawQ.explanationFigure ? { explanationFigure: rawQ.explanationFigure } : {}),
      ...(rawQ.explanationTable ? { explanationTable: rawQ.explanationTable } : {}),
      ...(rawQ.explanationComparison ? { explanationComparison: rawQ.explanationComparison } : {}),
    };
    return encodeQuestionFieldsForFirestore(qObj);
  });

  if (estimateJsonBytes(encoded) > MAX_PUBLIC_SHARE_BYTES) {
    throw new Error(
      'حجم الاختبار كبير جداً للمشاركة برابط واحد. جرّب تقسيمه إلى اختبارات أصغر ثم مشاركتها.'
    );
  }

  return { encoded, count: encoded.length };
}

function normalizeCounter(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}

export function decodePublicSharedQuiz(
  raw: Record<string, unknown>,
  docId: string
): PublicSharedQuizDoc {
  const rawQuestions = Array.isArray(raw.questions) ? raw.questions : [];
  const decodedQuestions = rawQuestions
    .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
    .map((q, idx) => {
      const dec = decodeQuizQuestionFromFirestore(q) as unknown as QuizQuestion;
      if (!dec.id || typeof dec.id !== 'string') {
        return { ...dec, id: `q_${idx + 1}` };
      }
      return dec;
    });

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : docId,
    ownerId: String(raw.ownerId ?? ''),
    ownerName: String(raw.ownerName ?? 'مشارك').trim() || 'مشارك',
    sourceQuizId: String(raw.sourceQuizId ?? ''),
    title: String(raw.title ?? 'اختبار مشترك').trim() || 'اختبار مشترك',
    questions: decodedQuestions,
    questionCount:
      typeof raw.questionCount === 'number' && Number.isFinite(raw.questionCount)
        ? raw.questionCount
        : decodedQuestions.length,
    isActive: raw.isActive !== false,
    viewsCount: normalizeCounter(raw.viewsCount),
    startedCount: normalizeCounter(raw.startedCount),
    submissionsCount: normalizeCounter(raw.submissionsCount),
    totalScoreSum: normalizeCounter(raw.totalScoreSum),
    totalQuestionsAnsweredSum: normalizeCounter(raw.totalQuestionsAnsweredSum),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function decodePublicSharedSubmission(
  raw: Record<string, unknown>,
  docId: string
): PublicSharedSubmissionDoc {
  const total = Math.max(1, normalizeCounter(raw.total || raw.chosenCount || 1));
  const score = Math.min(total, normalizeCounter(raw.score));
  const correctCount = Math.min(total, normalizeCounter(raw.correctCount ?? score));
  const wrongCount = normalizeCounter(raw.wrongCount);
  const skippedCount = normalizeCounter(raw.skippedCount);
  const tableAnswers =
    raw.tableAnswers && typeof raw.tableAnswers === 'object'
      ? (raw.tableAnswers as Record<string, Record<string, string>>)
      : undefined;

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : docId,
    shareId: String(raw.shareId ?? ''),
    participantName: String(raw.participantName ?? 'مشارك بدون اسم').trim() || 'مشارك بدون اسم',
    chosenCount: Math.max(1, normalizeCounter(raw.chosenCount || total)),
    total,
    score,
    percentage: Math.min(100, normalizeCounter(raw.percentage ?? Math.round((score / total) * 100))),
    correctCount,
    wrongCount,
    skippedCount,
    durationSec: normalizeCounter(raw.durationSec),
    questionIds: Array.isArray(raw.questionIds)
      ? raw.questionIds.map((x) => String(x ?? ''))
      : [],
    answers: Array.isArray(raw.answers)
      ? raw.answers.map((x) => (Number.isInteger(x) ? Number(x) : -1))
      : [],
    ...(tableAnswers && Object.keys(tableAnswers).length > 0 ? { tableAnswers } : {}),
    finishedAt: normalizeCounter(raw.finishedAt),
    createdAt: raw.createdAt,
  };
}

export async function publishPublicSharedQuiz(params: {
  ownerId: string;
  ownerName: string;
  quiz: MyQuiz;
}): Promise<PublicSharedQuizDoc> {
  const { ownerId, ownerName, quiz } = params;
  const shareId = generateShareId();
  const safeTitle = (quiz.title || 'اختبار مشترك').trim().slice(0, 120) || 'اختبار مشترك';
  const safeOwnerName = (ownerName || 'مشارك').trim().slice(0, 120) || 'مشارك';
  const { encoded, count } = sanitizeQuestionsForPublicShare(quiz.questions);

  const ref = doc(db, PUBLIC_SHARES_COLLECTION, shareId);
  await setDoc(ref, {
    id: shareId,
    ownerId,
    ownerName: safeOwnerName,
    sourceQuizId: quiz.id,
    title: safeTitle,
    questions: encoded,
    questionCount: count,
    isActive: true,
    viewsCount: 0,
    startedCount: 0,
    submissionsCount: 0,
    totalScoreSum: 0,
    totalQuestionsAnsweredSum: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const readyDecoded = quiz.questions.filter(isExamReady);
  return {
    id: shareId,
    ownerId,
    ownerName: safeOwnerName,
    sourceQuizId: quiz.id,
    title: safeTitle,
    questions: readyDecoded,
    questionCount: count,
    isActive: true,
    viewsCount: 0,
    startedCount: 0,
    submissionsCount: 0,
    totalScoreSum: 0,
    totalQuestionsAnsweredSum: 0,
  };
}

export async function syncPublicSharedQuizContent(
  shareId: string,
  quiz: MyQuiz,
  ownerName: string
): Promise<{ title: string; questionCount: number }> {
  const safeTitle = (quiz.title || 'اختبار مشترك').trim().slice(0, 120) || 'اختبار مشترك';
  const safeOwnerName = (ownerName || 'مشارك').trim().slice(0, 120) || 'مشارك';
  const { encoded, count } = sanitizeQuestionsForPublicShare(quiz.questions);

  await updateDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId), {
    ownerName: safeOwnerName,
    title: safeTitle,
    questions: encoded,
    questionCount: count,
    updatedAt: serverTimestamp(),
  });

  return { title: safeTitle, questionCount: count };
}

export async function setPublicSharedQuizActive(
  shareId: string,
  isActive: boolean
): Promise<void> {
  await updateDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId), {
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function deletePublicSharedQuiz(shareId: string): Promise<void> {
  // Best-effort cleanup of submissions subcollection before deleting the parent share doc
  try {
    const subsCol = collection(db, PUBLIC_SHARES_COLLECTION, shareId, SUBMISSIONS_SUBCOLLECTION);
    const snap = await getDocs(subsCol);
    if (!snap.empty) {
      let batch = writeBatch(db);
      let ops = 0;
      for (const d of snap.docs) {
        batch.delete(d.ref);
        ops++;
        if (ops >= 400) {
          await batch.commit();
          batch = writeBatch(db);
          ops = 0;
        }
      }
      if (ops > 0) await batch.commit();
    }
  } catch {
    // Proceed to delete the parent link even if subcollection cleanup was interrupted
  }
  await deleteDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId));
}

export function subscribeMyPublicSharedQuizzes(
  ownerId: string,
  onNext: (items: PublicSharedQuizDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, PUBLIC_SHARES_COLLECTION),
    where('ownerId', '==', ownerId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const out: PublicSharedQuizDoc[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        if (data && typeof data === 'object') {
          out.push(decodePublicSharedQuiz(data, d.id));
        }
      });
      out.sort((a, b) => {
        const ta = (a.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const tb = (b.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onNext(out);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export function subscribePublicShareSubmissions(
  shareId: string,
  onNext: (items: PublicSharedSubmissionDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, PUBLIC_SHARES_COLLECTION, shareId, SUBMISSIONS_SUBCOLLECTION),
    orderBy('finishedAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const out: PublicSharedSubmissionDoc[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        if (data && typeof data === 'object') {
          out.push(decodePublicSharedSubmission(data, d.id));
        }
      });
      onNext(out);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function deletePublicShareSubmission(
  shareId: string,
  submission: PublicSharedSubmissionDoc
): Promise<void> {
  await deleteDoc(
    doc(db, PUBLIC_SHARES_COLLECTION, shareId, SUBMISSIONS_SUBCOLLECTION, submission.id)
  );
  try {
    const shareRef = doc(db, PUBLIC_SHARES_COLLECTION, shareId);
    const snap = await getDoc(shareRef);
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      const nextCount = Math.max(0, normalizeCounter(data.submissionsCount) - 1);
      const nextScoreSum = Math.max(0, normalizeCounter(data.totalScoreSum) - submission.score);
      const nextQuestionsSum = Math.max(
        0,
        normalizeCounter(data.totalQuestionsAnsweredSum) - submission.total
      );
      await updateDoc(shareRef, {
        submissionsCount: nextCount,
        totalScoreSum: nextScoreSum,
        totalQuestionsAnsweredSum: nextQuestionsSum,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Parent counter sync is best-effort; creator dashboard derives live totals from submissions
  }
}

export async function fetchPublicSharedQuizById(
  shareId: string
): Promise<PublicSharedQuizDoc | null> {
  if (!isValidShareId(shareId)) return null;
  const snap = await getDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId));
  if (!snap.exists()) return null;
  return decodePublicSharedQuiz(snap.data() as Record<string, unknown>, snap.id);
}

export async function incrementPublicShareView(shareId: string): Promise<void> {
  if (!isValidShareId(shareId)) return;
  const key = `${SHARE_VIEW_SESSION_PREFIX}${shareId}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(key) === '1') {
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(key, '1');
    }
  } catch {
    // Continue if sessionStorage is unavailable
  }
  try {
    await updateDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId), {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Never block the visitor from taking the quiz if the view counter update fails
  }
}

export async function incrementPublicShareStart(shareId: string): Promise<void> {
  if (!isValidShareId(shareId)) return;
  try {
    await updateDoc(doc(db, PUBLIC_SHARES_COLLECTION, shareId), {
      startedCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Never block starting the quiz if counter update fails
  }
}

export function buildPublicExamQuestions(
  quiz: PublicSharedQuizDoc,
  questionCount: number,
  shuffleQuestions: boolean
): ExamQuestion[] {
  const ready = quiz.questions.filter(isExamReady);
  const clampedCount = Math.max(1, Math.min(ready.length, Math.floor(questionCount)));
  const pool = shuffleQuestions ? shuffle(ready) : ready;
  const chosen = pool.slice(0, clampedCount);

  // Keep choice order canonical so compact submission answer indices always match review accurately
  return chosen.map((q, idx) => ({
    id: (q.id && String(q.id).trim()) || `q_${idx + 1}`,
    sourceQuizId: quiz.sourceQuizId || quiz.id,
    sourceTitle: quiz.title,
    ...(q.questionType ? { questionType: q.questionType } : {}),
    text: q.text,
    choices: Array.isArray(q.choices) ? [...q.choices] : [],
    correctIndex: q.correctIndex,
    explanation: q.explanation ?? '',
    ...(Array.isArray(q.laws) && q.laws.length > 0 ? { laws: q.laws } : {}),
    ...(q.table ? { table: q.table } : {}),
    ...(q.dataTable ? { dataTable: q.dataTable } : {}),
    ...(q.chart ? { chart: q.chart } : {}),
    ...(q.figure ? { figure: q.figure } : {}),
    ...(q.explanationChart ? { explanationChart: q.explanationChart } : {}),
    ...(q.explanationFigure ? { explanationFigure: q.explanationFigure } : {}),
    ...(q.explanationTable ? { explanationTable: q.explanationTable } : {}),
    ...(q.explanationComparison ? { explanationComparison: q.explanationComparison } : {}),
  }));
}

function cleanTableAnswersForSubmission(
  tableAnswers?: Record<string, Record<string, string>>
): Record<string, Record<string, string>> | undefined {
  if (!tableAnswers || typeof tableAnswers !== 'object') return undefined;
  const out: Record<string, Record<string, string>> = {};
  for (const [qIdx, cellMap] of Object.entries(tableAnswers)) {
    if (!cellMap || typeof cellMap !== 'object') continue;
    const cleanedCells: Record<string, string> = {};
    for (const [cellKey, val] of Object.entries(cellMap)) {
      const str = String(val ?? '');
      if (str.trim().length > 0) {
        cleanedCells[cellKey] = str.slice(0, 240);
      }
    }
    if (Object.keys(cleanedCells).length > 0) {
      out[qIdx] = cleanedCells;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export async function submitPublicSharedQuizAttempt(params: {
  shareId: string;
  participantName: string;
  selectedQuestions: ExamQuestion[];
  answers: number[];
  tableAnswers?: Record<string, Record<string, string>>;
  durationSec: number;
}): Promise<PublicSharedSubmissionDoc> {
  const { shareId, selectedQuestions, answers, tableAnswers, durationSec } = params;
  const safeName = params.participantName.trim().slice(0, 80) || 'مشارك بدون اسم';
  const total = selectedQuestions.length;
  const cleanedTableAnswers = cleanTableAnswersForSubmission(tableAnswers);

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  const encodedAnswers: number[] = [];
  const questionIds: string[] = [];

  for (let i = 0; i < total; i++) {
    const q = selectedQuestions[i];
    const isTable = q.questionType === 'table' || Boolean(q.table);
    const answered = isQuestionAnswered(q, i, answers, cleanedTableAnswers);
    const correct = isQuestionCorrect(q, i, answers, cleanedTableAnswers);

    if (!answered) {
      skippedCount++;
    } else if (correct) {
      correctCount++;
    } else {
      wrongCount++;
    }

    if (isTable) {
      encodedAnswers.push(!answered ? -1 : correct ? 1 : 0);
    } else {
      const chosen = answers[i];
      encodedAnswers.push(Number.isInteger(chosen) && chosen >= 0 ? chosen : -1);
    }

    questionIds.push((q.id && String(q.id).trim().slice(0, 128)) || `q_${i + 1}`);
  }

  const score = correctCount;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const safeDurationSec = Math.max(0, Math.min(172800, Math.round(durationSec || 0)));
  const submissionId = generateSubmissionId();
  const finishedAt = Date.now();

  const payload: Record<string, unknown> = {
    id: submissionId,
    shareId,
    participantName: safeName,
    chosenCount: total,
    total,
    score,
    percentage,
    correctCount,
    wrongCount,
    skippedCount,
    durationSec: safeDurationSec,
    questionIds,
    answers: encodedAnswers,
    ...(cleanedTableAnswers ? { tableAnswers: cleanedTableAnswers } : {}),
    finishedAt,
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  const subRef = doc(db, PUBLIC_SHARES_COLLECTION, shareId, SUBMISSIONS_SUBCOLLECTION, submissionId);
  const shareRef = doc(db, PUBLIC_SHARES_COLLECTION, shareId);
  batch.set(subRef, payload);
  batch.update(shareRef, {
    submissionsCount: increment(1),
    totalScoreSum: increment(score),
    totalQuestionsAnsweredSum: increment(total),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();

  return {
    id: submissionId,
    shareId,
    participantName: safeName,
    chosenCount: total,
    total,
    score,
    percentage,
    correctCount,
    wrongCount,
    skippedCount,
    durationSec: safeDurationSec,
    questionIds,
    answers: encodedAnswers,
    ...(cleanedTableAnswers ? { tableAnswers: cleanedTableAnswers } : {}),
    finishedAt,
  };
}

export function reconstructExamQuestionsFromSubmission(
  shareQuiz: PublicSharedQuizDoc,
  submission: PublicSharedSubmissionDoc
): { questions: ExamQuestion[]; missingCount: number } {
  const byId = new Map<string, QuizQuestion>();
  shareQuiz.questions.forEach((q, idx) => {
    const key = (q.id && String(q.id).trim()) || `q_${idx + 1}`;
    byId.set(key, q);
  });

  const reconstructed: ExamQuestion[] = [];
  let missingCount = 0;

  submission.questionIds.forEach((qid, idx) => {
    const matched = byId.get(qid) ?? shareQuiz.questions[idx];
    if (!matched) {
      missingCount++;
      reconstructed.push({
        id: qid || `missing_${idx + 1}`,
        sourceQuizId: shareQuiz.sourceQuizId || shareQuiz.id,
        sourceTitle: shareQuiz.title,
        text: 'تم تعديل أو حذف هذا السؤال من الاختبار بعد تسليم هذه المحاولة.',
        choices: ['—'],
        correctIndex: -1,
        explanation: '',
      });
      return;
    }
    if (!byId.has(qid)) {
      missingCount++;
    }
    reconstructed.push({
      id: (matched.id && String(matched.id).trim()) || qid || `q_${idx + 1}`,
      sourceQuizId: shareQuiz.sourceQuizId || shareQuiz.id,
      sourceTitle: shareQuiz.title,
      ...(matched.questionType ? { questionType: matched.questionType } : {}),
      text: matched.text,
      choices: Array.isArray(matched.choices) ? [...matched.choices] : [],
      correctIndex: matched.correctIndex,
      explanation: matched.explanation ?? '',
      ...(Array.isArray(matched.laws) && matched.laws.length > 0 ? { laws: matched.laws } : {}),
      ...(matched.table ? { table: matched.table } : {}),
      ...(matched.dataTable ? { dataTable: matched.dataTable } : {}),
      ...(matched.chart ? { chart: matched.chart } : {}),
      ...(matched.figure ? { figure: matched.figure } : {}),
      ...(matched.explanationChart ? { explanationChart: matched.explanationChart } : {}),
      ...(matched.explanationFigure ? { explanationFigure: matched.explanationFigure } : {}),
      ...(matched.explanationTable ? { explanationTable: matched.explanationTable } : {}),
      ...(matched.explanationComparison
        ? { explanationComparison: matched.explanationComparison }
        : {}),
    });
  });

  return { questions: reconstructed, missingCount };
}

export function formatPublicShareError(err: unknown): string {
  const e = err as { code?: string; message?: string };
  if (e?.code === 'permission-denied') {
    return 'لا توجد صلاحية حالياً. إذا كنت مالك المشروع يرجى نشر قواعد firestore.rules المحدّثة.';
  }
  if (e?.code === 'unavailable' || e?.code === 'network-request-failed') {
    return 'تعذر الاتصال بقاعدة البيانات. تحقق من الإنترنت ثم أعد المحاولة.';
  }
  if (e?.message && /[\u0600-\u06FF]/.test(e.message)) {
    return e.message;
  }
  return 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.';
}
