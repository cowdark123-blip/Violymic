import type { TntvAnswer, TntvCategory, TntvDifficulty, TntvPayload, TntvQuestion, TntvTopic } from './types';
import { TNTV_CATEGORY_ORDER } from './types';
import { normalizeText, serializeAnswer } from './vietnamesePhonology';

/** Kho câu hỏi legacy (hiện rỗng). Thêm bản ghi thô vào đây; adaptLegacyQuestions sẽ chuẩn hóa. */
export const LEGACY_RAW_BANK: unknown[] = [];

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function legacyFingerprint(prompt: string, targetUnits: string[], answer: unknown): string {
  return normalizeText(prompt + targetUnits.join(',') + serializeAnswer(answer));
}

/** Khóa so khớp lỏng (bỏ ký tự phân cách) dùng để khử trùng với bản biên tập. */
function looseKey(q: TntvQuestion): string {
  return normalizeText(q.prompt + q.targetUnits.join(',') + serializeAnswer(q.answer)).replace(/[|,\s]/g, '');
}

export function adaptLegacyQuestions(rawItems: unknown[]): TntvQuestion[] {
  const out: TntvQuestion[] = [];
  rawItems.forEach((raw, i) => {
    if (!isObj(raw)) return;
    const category = raw.category as TntvCategory;
    if (!TNTV_CATEGORY_ORDER.includes(category)) return;
    if (typeof raw.prompt !== 'string' || !raw.prompt.trim()) return;
    if (!isObj(raw.payload) || !isObj(raw.answer)) return;
    const payload = raw.payload as unknown as TntvPayload;
    const answer = raw.answer as unknown as TntvAnswer;
    if (payload.kind !== answer.kind) return;
    const targetUnits = Array.isArray(raw.targetUnits) ? raw.targetUnits.map(String) : [];
    const prompt = raw.prompt.trim();
    out.push({
      id: typeof raw.id === 'string' && raw.id ? raw.id : `legacy_${i}`,
      origin: 'legacy',
      category,
      subType: typeof raw.subType === 'string' ? raw.subType : 'legacy',
      topic: (typeof raw.topic === 'string' ? raw.topic : 'tong_hop') as TntvTopic,
      difficulty: ([1, 2, 3].includes(raw.difficulty as number) ? raw.difficulty : 1) as TntvDifficulty,
      templateKey: typeof raw.templateKey === 'string' ? raw.templateKey : `legacy_${category}`,
      targetUnits,
      prompt,
      ttsPrompt: typeof raw.ttsPrompt === 'string' ? raw.ttsPrompt : undefined,
      disableAutoTts: raw.disableAutoTts === true ? true : undefined,
      payload,
      answer,
      explanation: typeof raw.explanation === 'string' ? raw.explanation : '',
      fingerprint: legacyFingerprint(prompt, targetUnits, answer),
    });
  });
  return out;
}

/** Khử trùng theo fingerprint; legacy luôn được giữ 100%, bản biên tập trùng sẽ bị loại. */
export function deduplicateQuestions(legacy: TntvQuestion[], curated: TntvQuestion[]): TntvQuestion[] {
  const fps = new Set<string>();
  const loose = new Set<string>();
  const ids = new Set<string>();
  for (const q of legacy) {
    fps.add(q.fingerprint);
    loose.add(looseKey(q));
    ids.add(q.id);
  }
  const kept: TntvQuestion[] = [];
  for (const q of curated) {
    if (fps.has(q.fingerprint) || loose.has(looseKey(q)) || ids.has(q.id)) continue;
    fps.add(q.fingerprint);
    loose.add(looseKey(q));
    ids.add(q.id);
    kept.push(q);
  }
  return [...legacy, ...kept];
}
