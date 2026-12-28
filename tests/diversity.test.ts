import { describe, expect, it } from 'vitest';
import {
  CONTEXT_OBJECTS,
  VIETNAMESE_NAMES,
  attachDiversityMetadata,
  computeExactFingerprint,
  generateAdventureSet,
  generatePracticeSet,
  generateSortingGrid,
  generateTopicQuestion,
  mergeIntoRecentHistory,
  validateQuestion,
  validateQuestion4,
  validateSortingSet,
  validateSortingSet4,
} from '../src/generators';
import { getTopicTemplateIds } from '../src/generators/gameGenerators';
import { getTopicTemplateIds4 } from '../src/generators/grade4/gameGenerators4';
import type { Grade, Level, Question, RecentQuestionHistory, Semester, TopicId } from '../src/types';

const SEMESTERS: Semester[] = ['hk1', 'hk2', 'all'];
const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];
const TOPICS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countNameOccurrencesInSet(questions: readonly Question[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const name of VIETNAMESE_NAMES) {
    const regex = new RegExp(`(?<![\\p{L}\\d])${escapeRegExp(name)}(?![\\p{L}\\d])`, 'u');
    let hits = 0;
    for (const q of questions) {
      if (regex.test(q.promptText)) {
        hits++;
      }
    }
    if (hits > 0) counts.set(name, hits);
  }
  return counts;
}

function countObjectOccurrencesInSet(questions: readonly Question[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const obj of CONTEXT_OBJECTS) {
    const label = `${obj.classifier} ${obj.noun}`;
    const regex = new RegExp(`(?<![\\p{L}\\d])${escapeRegExp(label)}(?![\\p{L}\\d])`, 'iu');
    let hits = 0;
    for (const q of questions) {
      if (regex.test(q.promptText)) {
        hits++;
      }
    }
    if (hits > 0) counts.set(label, hits);
  }
  return counts;
}

describe('1. In-session uniqueness & template rotation (200 sets of 10q)', () => {
  it('maintains 0% exactFingerprint duplicates across 200 10-question sets spanning all (grade, topic, semester, level) combos', () => {
    const combos: Array<{ grade: Grade; topic: TopicId; semester: Semester; level: Level }> = [];
    for (const grade of [1, 4] as Grade[]) {
      for (const topic of TOPICS) {
        for (const semester of SEMESTERS) {
          // Grade 4 Topic 3 (Phân số) is HK2-only
          if (grade === 4 && topic === 3 && semester === 'hk1') continue;
          for (const level of LEVELS) {
            combos.push({ grade, topic, semester, level });
          }
        }
      }
    }

    // Build exactly 200 sets covering all combos (188 distinct combos + 12 extra rotating combos)
    const duplicates: string[] = [];
    const lowRotation: string[] = [];

    for (let i = 0; i < 200; i++) {
      const combo = combos[i % combos.length];
      const qs = generatePracticeSet({
        grade: combo.grade,
        topic: combo.topic,
        semester: combo.semester,
        level: combo.level,
        count: 10,
        seed: 100000 + i * 97,
      });

      expect(qs).toHaveLength(10);

      const seenExact = new Set<string>();
      const seenTemplates = new Set<string>();
      for (const raw of qs) {
        const q = attachDiversityMetadata(raw);
        const fp = q.exactFingerprint ?? computeExactFingerprint(q);
        if (seenExact.has(fp)) {
          duplicates.push(
            `set#${i} G${combo.grade} T${combo.topic} ${combo.semester}/${combo.level}: dup="${q.promptText.slice(0, 60)}"`,
          );
        }
        seenExact.add(fp);
        if (q.templateId) seenTemplates.add(q.templateId);
      }

      // Check ShuffleDeck rotation: when a topic exposes >= 4 templates, a 10q set should hit at least min(4, available) distinct templates
      const availTemplates =
        combo.grade === 4
          ? getTopicTemplateIds4(combo.topic, {
              grade: 4,
              semester: combo.semester,
              level: combo.level,
            })
          : getTopicTemplateIds(combo.topic, {
              grade: 1,
              semester: combo.semester,
              level: combo.level,
            });
      const expectedMin = Math.min(availTemplates.length, 4);
      if (availTemplates.length >= 2 && seenTemplates.size < expectedMin) {
        lowRotation.push(
          `set#${i} G${combo.grade} T${combo.topic} ${combo.semester}/${combo.level}: templates=${seenTemplates.size}/${availTemplates.length}`,
        );
      }
    }

    expect(duplicates).toEqual([]);
    expect(lowRotation).toEqual([]);
  });

  it('exercises Grade 1 Topic 5 HK1 with its 6 balance-scale templates with 0 in-session duplicates', () => {
    const tpls = getTopicTemplateIds(5, { grade: 1, semester: 'hk1', level: 'huyen' });
    expect(tpls.length).toBeGreaterThanOrEqual(6);

    for (let run = 0; run < 10; run++) {
      const qs = generatePracticeSet({
        grade: 1,
        topic: 5,
        semester: 'hk1',
        level: LEVELS[run % LEVELS.length],
        count: 10,
        seed: 20500 + run * 31,
      });
      const fps = new Set(qs.map((q) => attachDiversityMetadata(q).exactFingerprint));
      const distinctTpls = new Set(qs.map((q) => attachDiversityMetadata(q).templateId));
      expect(fps.size).toBe(10);
      expect(distinctTpls.size).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('2. Cross-session 5-session (50q) anti-repetition', () => {
  it('achieves < 5% exact duplicate rate in Grade 4 and Grade 1 HK2/all, strong reduction in G1 HK1, and >= 80% template coverage', () => {
    const runFiveSessions = (grade: Grade, topic: TopicId, semester: Semester, baseSeed: number) => {
      let history: RecentQuestionHistory | undefined;
      const allQs: Question[] = [];
      for (let s = 0; s < 5; s++) {
        const qs = generatePracticeSet({
          grade,
          topic,
          semester,
          level: LEVELS[s % LEVELS.length],
          count: 10,
          seed: baseSeed + s * 1009,
          recentHistory: history,
        });
        allQs.push(...qs);
        history = mergeIntoRecentHistory(history, qs);
      }
      const exactSet = new Set(allQs.map((q) => attachDiversityMetadata(q).exactFingerprint!));
      const dupRate = (allQs.length - exactSet.size) / allQs.length;
      const seenTpls = new Set(allQs.map((q) => attachDiversityMetadata(q).templateId!));
      return { dupRate, seenTpls, total: allQs.length };
    };

    // Grade 4 across all 8 topics (hk2/all for T3, hk1/hk2/all for others)
    let g4DupSum = 0;
    let g4Runs = 0;
    let g4TplCoverageSum = 0;
    let g4TplRuns = 0;

    for (const topic of TOPICS) {
      const sems: Semester[] = topic === 3 ? ['hk2', 'all'] : SEMESTERS;
      for (const sem of sems) {
        const res = runFiveSessions(4, topic, sem, 300000 + topic * 1000 + sems.indexOf(sem) * 97);
        g4DupSum += res.dupRate;
        g4Runs++;

        const avail = getTopicTemplateIds4(topic, { grade: 4, semester: sem, level: 'tinh' });
        if (avail.length > 0) {
          const hit = avail.filter((t) => res.seenTpls.has(t)).length;
          g4TplCoverageSum += hit / avail.length;
          g4TplRuns++;
        }
      }
    }

    const g4AvgDup = g4DupSum / g4Runs;
    const g4AvgTplCov = g4TplCoverageSum / g4TplRuns;
    expect(g4AvgDup).toBeLessThan(0.05);
    expect(g4AvgTplCov).toBeGreaterThanOrEqual(0.8);

    // Grade 1 HK2 and ALL across all 8 topics
    let g1Hk2AllDupSum = 0;
    let g1Hk2AllRuns = 0;
    let g1TplCoverageSum = 0;
    let g1TplRuns = 0;

    for (const topic of TOPICS) {
      for (const sem of ['hk2', 'all'] as Semester[]) {
        const res = runFiveSessions(1, topic, sem, 400000 + topic * 1000 + (sem === 'all' ? 500 : 0));
        g1Hk2AllDupSum += res.dupRate;
        g1Hk2AllRuns++;

        const avail = getTopicTemplateIds(topic, { grade: 1, semester: sem, level: 'tinh' });
        if (avail.length > 0) {
          const hit = avail.filter((t) => res.seenTpls.has(t)).length;
          g1TplCoverageSum += hit / avail.length;
          g1TplRuns++;
        }
      }
    }

    const g1Hk2AllAvgDup = g1Hk2AllDupSum / g1Hk2AllRuns;
    const g1AvgTplCov = g1TplCoverageSum / g1TplRuns;
    expect(g1Hk2AllAvgDup).toBeLessThan(0.05);
    expect(g1AvgTplCov).toBeGreaterThanOrEqual(0.8);

    // Grade 1 HK1 across all 8 topics (BEFORE baseline avg was ~18.0% in HK1; expect strong reduction < 6%)
    let g1Hk1DupSum = 0;
    for (const topic of TOPICS) {
      const res = runFiveSessions(1, topic, 'hk1', 450000 + topic * 1000);
      g1Hk1DupSum += res.dupRate;
    }
    const g1Hk1AvgDup = g1Hk1DupSum / TOPICS.length;
    expect(g1Hk1AvgDup).toBeLessThan(0.06);
  });
});

describe('3. Topic 6 Context Diversity (Names & Objects)', () => {
  for (const grade of [1, 4] as Grade[]) {
    it(`Grade ${grade} Topic 6: no character name or object repeats > 2 times in any 10-question set over 20 runs`, () => {
      const violations: string[] = [];

      for (let run = 0; run < 20; run++) {
        const semester = SEMESTERS[run % SEMESTERS.length];
        const level = LEVELS[run % LEVELS.length];
        const qs = generatePracticeSet({
          grade,
          topic: 6,
          semester,
          level,
          count: 10,
          seed: 500000 + grade * 10000 + run * 131,
        });

        const nameCounts = countNameOccurrencesInSet(qs);
        for (const [name, count] of nameCounts.entries()) {
          if (count > 2) {
            violations.push(`G${grade} run#${run} (${semester}/${level}) name "${name}" repeated ${count}x`);
          }
        }

        const objCounts = countObjectOccurrencesInSet(qs);
        for (const [obj, count] of objCounts.entries()) {
          if (count > 2) {
            violations.push(`G${grade} run#${run} (${semester}/${level}) object "${obj}" repeated ${count}x`);
          }
        }
      }

      expect(violations).toEqual([]);
    });
  }
});

describe('4. MCQ A/B/C/D Position Balance (1,000+ MCQ per grade)', () => {
  for (const grade of [1, 4] as Grade[]) {
    it(`Grade ${grade}: each option index 0..3 is 20%-30% and no 4 consecutive MCQs share the same index`, () => {
      const counts = [0, 0, 0, 0];
      let totalMcq = 0;
      let fourInARowViolations = 0;
      let seed = 600000 + grade * 50000;
      let setIdx = 0;

      while (totalMcq < 1000) {
        seed += 73;
        setIdx++;
        const semester = SEMESTERS[setIdx % SEMESTERS.length];
        const level = LEVELS[setIdx % LEVELS.length];
        const useAdventure = setIdx % 3 === 0;

        const qs = useAdventure
          ? generateAdventureSet({ grade, semester, level, seed })
          : generatePracticeSet({
              grade,
              topic: TOPICS[setIdx % TOPICS.length] === 3 && grade === 4 && semester === 'hk1'
                ? 1
                : TOPICS[setIdx % TOPICS.length],
              semester,
              level,
              count: 10,
              seed,
            });

        let streakIdx = -1;
        let streakLen = 0;

        for (const q of qs) {
          if (q.answerType !== 'multiple_choice' || !q.options || q.options.length < 2) continue;
          const idx = q.options.indexOf(q.correctAnswer);
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(q.options.length);

          if (idx === streakIdx) {
            streakLen++;
            if (streakLen >= 4) {
              fourInARowViolations++;
            }
          } else {
            streakIdx = idx;
            streakLen = 1;
          }

          if (q.options.length === 4) {
            counts[idx]++;
            totalMcq++;
          }
        }
      }

      expect(totalMcq).toBeGreaterThanOrEqual(1000);
      expect(fourInARowViolations).toBe(0);

      for (let i = 0; i < 4; i++) {
        const pct = counts[i] / totalMcq;
        expect(pct, `Grade ${grade} option index ${i} share ${(pct * 100).toFixed(1)}%`).toBeGreaterThanOrEqual(0.2);
        expect(pct, `Grade ${grade} option index ${i} share ${(pct * 100).toFixed(1)}%`).toBeLessThanOrEqual(0.3);
      }
    });
  }
});

describe('5. SortingGrid Direction Alternation (20 consecutive calls per grade)', () => {
  for (const grade of [1, 4] as Grade[]) {
    it(`Grade ${grade}: strictly alternates asc <-> desc (maxDirStreak === 1) when chaining recentHistory.lastSortDirection`, () => {
      let history: RecentQuestionHistory = {
        exactFingerprints: [],
        skeletonKeys: [],
        templateIds: [],
      };
      const dirs: Array<'asc' | 'desc'> = [];

      for (let i = 0; i < 20; i++) {
        const set = generateSortingGrid({
          grade,
          semester: SEMESTERS[i % SEMESTERS.length],
          level: LEVELS[i % LEVELS.length],
          seed: 700000 + grade * 10000 + i * 53,
          recentHistory: history,
        });

        const validation = grade === 4 ? validateSortingSet4(set) : validateSortingSet(set);
        expect(validation.valid).toBe(true);

        dirs.push(set.direction);
        history = mergeIntoRecentHistory(history, [], set.direction);
      }

      let maxStreak = 1;
      let currentStreak = 1;
      for (let i = 1; i < dirs.length; i++) {
        if (dirs[i] === dirs[i - 1]) {
          currentStreak++;
          if (currentStreak > maxStreak) maxStreak = currentStreak;
        } else {
          currentStreak = 1;
        }
      }

      expect(dirs).toHaveLength(20);
      expect(maxStreak).toBe(1);
    });
  }
});

describe('6. Bounded Retry Safety Stress-Test (narrowest combos with pre-filled recentHistory)', () => {
  it('completes cleanly with 0 crashes/hangs and 100% valid outputs under saturated recentHistory', () => {
    // Pre-fill saturated history for Grade 1 HK1
    let g1History: RecentQuestionHistory | undefined;
    for (let i = 0; i < 15; i++) {
      const seedQs = generatePracticeSet({
        grade: 1,
        topic: TOPICS[i % TOPICS.length],
        semester: 'hk1',
        level: 'truong',
        count: 10,
        seed: 800000 + i * 19,
        recentHistory: g1History,
      });
      g1History = mergeIntoRecentHistory(g1History, seedQs);
    }

    // 1) G1 HK1 across all topics
    for (const topic of TOPICS) {
      const qs = generatePracticeSet({
        grade: 1,
        topic,
        semester: 'hk1',
        level: 'truong',
        count: 10,
        seed: 810000 + topic * 23,
        recentHistory: g1History,
      });
      expect(qs).toHaveLength(10);
      for (const q of qs) {
        const res = validateQuestion(q, { allowCarryOver10: false });
        expect(res.valid, `G1 HK1 T${topic}: ${res.errors.join(' | ')}`).toBe(true);
      }
    }

    // 2) G1 T5 & T8 HK1 specifically with pre-filled T5/T8 history
    for (const topic of [5, 8] as TopicId[]) {
      let narrowHist = g1History;
      for (let s = 0; s < 5; s++) {
        const qs = generatePracticeSet({
          grade: 1,
          topic,
          semester: 'hk1',
          level: LEVELS[s % LEVELS.length],
          count: 10,
          seed: 820000 + topic * 100 + s * 17,
          recentHistory: narrowHist,
        });
        expect(qs).toHaveLength(10);
        for (const q of qs) {
          expect(validateQuestion(q, { allowCarryOver10: false }).valid).toBe(true);
        }
        narrowHist = mergeIntoRecentHistory(narrowHist, qs);
      }
    }

    // 3) G1 SortingGrid HK1 3x3 (truong)
    for (let i = 0; i < 10; i++) {
      const grid = generateSortingGrid({
        grade: 1,
        semester: 'hk1',
        level: 'truong',
        seed: 830000 + i * 29,
        recentHistory: g1History,
      });
      expect(grid.items.length).toBeGreaterThanOrEqual(9);
      expect(validateSortingSet(grid).valid).toBe(true);
      g1History = mergeIntoRecentHistory(g1History, [], grid.direction);
    }

    // 4) G4 HK1 + allowDivisibilityRules=false with saturated history
    let g4History: RecentQuestionHistory | undefined;
    for (let i = 0; i < 12; i++) {
      const topic = ([1, 2, 4, 5, 6, 7, 8] as TopicId[])[i % 7];
      const seedQs = generatePracticeSet({
        grade: 4,
        topic,
        semester: 'hk1',
        level: 'truong',
        count: 10,
        seed: 840000 + i * 37,
        allowDivisibilityRules: false,
        recentHistory: g4History,
      });
      g4History = mergeIntoRecentHistory(g4History, seedQs);
    }

    for (const topic of [1, 2, 4, 5, 6, 7, 8] as TopicId[]) {
      const qs = generatePracticeSet({
        grade: 4,
        topic,
        semester: 'hk1',
        level: 'truong',
        count: 10,
        seed: 850000 + topic * 41,
        allowDivisibilityRules: false,
        recentHistory: g4History,
      });
      expect(qs).toHaveLength(10);
      for (const q of qs) {
        const res = validateQuestion4(q, { allowDivisibilityRules: false });
        expect(res.valid, `G4 HK1 T${topic}: ${res.errors.join(' | ')}`).toBe(true);
      }
    }
  });
});

describe('7. Math Regression (>= 6,000 samples across all templates)', () => {
  it('Grade 1: 3,072 generated questions across all 8 topics x 3 semesters x 4 levels pass validateQuestion (0 violations)', () => {
    const failures: string[] = [];
    let total = 0;
    let seed = 910000;

    for (const topic of TOPICS) {
      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          // 8 topics * 3 semesters * 4 levels * 32 = 3,072 samples
          for (let i = 0; i < 32; i++) {
            seed++;
            const q = generateTopicQuestion(topic, {
              grade: 1,
              semester,
              level,
              seed,
              allowCarryOver10: false,
            });
            total++;
            const res = validateQuestion(q, { allowCarryOver10: false });
            if (!res.valid) {
              failures.push(
                `[G1 T${topic} ${semester}/${level} #${i}] (${q.templateId ?? q.id}) ${q.promptText} -> ${res.errors.join(' | ')}`,
              );
            }
          }
        }
      }
    }

    expect(total).toBeGreaterThanOrEqual(3000);
    expect(failures).toEqual([]);
  });

  it('Grade 4: 3,072 generated questions across all 8 topics x semesters x 4 levels pass validateQuestion4 (0 violations)', () => {
    const failures: string[] = [];
    let total = 0;
    let seed = 940000;

    for (const topic of TOPICS) {
      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          // 8 topics * 3 semesters * 4 levels * 32 = 3,072 samples
          for (let i = 0; i < 32; i++) {
            seed++;
            const q = generateTopicQuestion(topic, {
              grade: 4,
              semester,
              level,
              seed,
              allowDivisibilityRules: true,
            });
            total++;
            const res = validateQuestion4(q, { allowDivisibilityRules: true });
            if (!res.valid) {
              failures.push(
                `[G4 T${topic} ${semester}/${level} #${i}] (${q.templateId ?? q.id}) ${q.promptText} -> ${res.errors.join(' | ')}`,
              );
            }
          }
        }
      }
    }

    expect(total).toBeGreaterThanOrEqual(3000);
    expect(failures).toEqual([]);
  });
});
