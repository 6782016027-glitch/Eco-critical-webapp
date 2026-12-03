/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const STARTED_LESSONS_KEY = 'eco_started_lessons';

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';

export function getStartedLessons(): string[] {
  try {
    const raw = localStorage.getItem(STARTED_LESSONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markLessonStarted(lessonId: string): string[] {
  const current = getStartedLessons();
  if (current.includes(lessonId)) return current;
  const updated = [...current, lessonId];
  try {
    localStorage.setItem(STARTED_LESSONS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function getLessonStatus(
  lessonId: string,
  quizResults: Record<string, { score: number; total: number }>,
  startedLessons: string[]
): LessonStatus {
  if (quizResults[lessonId]) {
    return 'completed';
  }
  if (startedLessons.includes(lessonId)) {
    return 'in_progress';
  }
  return 'not_started';
}
