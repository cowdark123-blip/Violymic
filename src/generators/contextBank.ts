import { ShuffleDeck } from './diversity';
import type { Rng } from './rng';

export const VIETNAMESE_NAMES: readonly string[] = [
  'An',
  'Bảo',
  'Chi',
  'Đức',
  'Dũng',
  'Hà',
  'Hải',
  'Hoa',
  'Huy',
  'Khang',
  'Khoa',
  'Lan',
  'Linh',
  'Long',
  'Mai',
  'Minh',
  'My',
  'Nam',
  'Ngân',
  'Ngọc',
  'Nhi',
  'Phúc',
  'Phương',
  'Quân',
  'Thảo',
  'Trang',
  'Trung',
  'Tú',
  'Tùng',
  'Uyên',
  'Vy',
  'Yến',
];

export const FAMILY_ROLES: readonly string[] = [
  'bà',
  'ông',
  'mẹ',
  'bố',
  'anh trai',
  'chị gái',
  'cô giáo',
  'thầy giáo',
  'chú bán hàng',
  'bác nông dân',
];

export type ContextObjectCategory =
  | 'fruit'
  | 'food'
  | 'school'
  | 'flower'
  | 'animal'
  | 'toy';

export interface ContextObject {
  classifier: string;
  noun: string;
  category: ContextObjectCategory;
}

export const CONTEXT_OBJECTS: readonly ContextObject[] = [
  // quả (6)
  { classifier: 'quả', noun: 'táo', category: 'fruit' },
  { classifier: 'quả', noun: 'cam', category: 'fruit' },
  { classifier: 'quả', noun: 'lê', category: 'fruit' },
  { classifier: 'quả', noun: 'ổi', category: 'fruit' },
  { classifier: 'quả', noun: 'xoài', category: 'fruit' },
  { classifier: 'quả', noun: 'bóng', category: 'toy' },
  // cái (7)
  { classifier: 'cái', noun: 'kẹo', category: 'food' },
  { classifier: 'cái', noun: 'bánh', category: 'food' },
  { classifier: 'cái', noun: 'bút chì', category: 'school' },
  { classifier: 'cái', noun: 'thước', category: 'school' },
  { classifier: 'cái', noun: 'tẩy', category: 'school' },
  { classifier: 'cái', noun: 'cặp sách', category: 'school' },
  { classifier: 'cái', noun: 'mũ', category: 'toy' },
  // bông (4)
  { classifier: 'bông', noun: 'hoa hồng', category: 'flower' },
  { classifier: 'bông', noun: 'hoa cúc', category: 'flower' },
  { classifier: 'bông', noun: 'hoa sen', category: 'flower' },
  { classifier: 'bông', noun: 'hoa hướng dương', category: 'flower' },
  // con (7)
  { classifier: 'con', noun: 'cá', category: 'animal' },
  { classifier: 'con', noun: 'mèo', category: 'animal' },
  { classifier: 'con', noun: 'thỏ', category: 'animal' },
  { classifier: 'con', noun: 'vịt', category: 'animal' },
  { classifier: 'con', noun: 'gà', category: 'animal' },
  { classifier: 'con', noun: 'bướm', category: 'animal' },
  { classifier: 'con', noun: 'chim', category: 'animal' },
  // quyển (3)
  { classifier: 'quyển', noun: 'sách', category: 'school' },
  { classifier: 'quyển', noun: 'vở', category: 'school' },
  { classifier: 'quyển', noun: 'truyện', category: 'school' },
  // viên (2)
  { classifier: 'viên', noun: 'bi', category: 'toy' },
  { classifier: 'viên', noun: 'phấn', category: 'school' },
  // chiếc (4)
  { classifier: 'chiếc', noun: 'xe đạp', category: 'toy' },
  { classifier: 'chiếc', noun: 'máy bay giấy', category: 'toy' },
  { classifier: 'chiếc', noun: 'thuyền giấy', category: 'toy' },
  { classifier: 'chiếc', noun: 'lá cờ', category: 'toy' },
];

export function singularLabel(obj: ContextObject): string {
  return `${obj.classifier} ${obj.noun}`;
}

export function pluralLabel(obj: ContextObject, count?: number): string {
  if (count !== undefined) {
    return `${count} ${obj.classifier} ${obj.noun}`;
  }
  return `${obj.classifier} ${obj.noun}`;
}

export const PARAPHRASE_POOLS = {
  addTotal: [
    'có tất cả bao nhiêu',
    'có cả thảy bao nhiêu',
    'có tổng cộng bao nhiêu',
    'có bao nhiêu tất cả',
  ],
  subRemaining: [
    'còn lại bao nhiêu',
    'còn bao nhiêu',
    'còn tất cả bao nhiêu',
    'còn lại mấy',
  ],
  findMissing: [
    'Điền số thích hợp vào chỗ chấm:',
    'Tìm số thích hợp điền vào ô trống:',
    'Số nào thích hợp điền vào dấu ?:',
    'Em hãy tìm số còn thiếu trong phép tính:',
  ],
  compareTwo: [
    'Điền dấu thích hợp (>, <, =) vào chỗ chấm:',
    'So sánh hai vế và chọn dấu đúng:',
    'Chọn dấu >, < hoặc = thích hợp cho phép so sánh:',
    'Dấu nào cần điền vào ô trống sau:',
  ],
  askHowMany: [
    'Hỏi có tất cả bao nhiêu',
    'Tính xem có bao nhiêu',
    'Em hãy đếm xem có tất cả bao nhiêu',
    'Đố em biết có tất cả bao nhiêu',
  ],
  askResult: [
    'Tính kết quả của phép tính:',
    'Kết quả của phép tính sau là bao nhiêu?',
    'Giá trị của biểu thức sau bằng bao nhiêu?',
    'Em hãy tính nhanh:',
  ],
  askFillBlank: [
    'Số thích hợp điền vào chỗ chấm là:',
    'Điền số đúng vào ô trống:',
    'Tìm số cần điền vào dấu ?:',
    'Giá trị của dấu ? trong biểu thức là:',
  ],
  askWordAdd: [
    'Hỏi cả hai có tất cả bao nhiêu',
    'Hỏi lúc này có tổng cộng bao nhiêu',
    'Hỏi tất cả có bao nhiêu',
    'Tính tổng số',
  ],
  askWordSub: [
    'Hỏi còn lại bao nhiêu',
    'Hỏi sau đó còn lại bao nhiêu',
    'Hỏi bây giờ còn mấy',
    'Tính số còn lại:',
  ],
  askWordMore: [
    'nhiều hơn',
    'có thêm',
    'nhỉnh hơn',
    'vượt hơn',
  ],
  askWordLess: [
    'ít hơn',
    'kém',
    'thiếu hơn',
    'nhỏ hơn',
  ],
} as const;

export type ParaphrasePoolKey = keyof typeof PARAPHRASE_POOLS;

export interface ContextSession {
  nextName: () => string;
  nextDistinctNames: (count: number) => string[];
  nextFamilyRole: () => string;
  nextObject: (category?: ContextObjectCategory) => ContextObject;
  nextPhrase: (poolKey: ParaphrasePoolKey) => string;
}

/**
 * Creates a session-scoped context drawer backed by Fisher-Yates ShuffleDecks
 * so that within any 10-question session, names and objects stay fresh and non-repetitive.
 */
export function createContextSession(rng: Rng): ContextSession {
  const nameDeck = new ShuffleDeck(VIETNAMESE_NAMES, rng);
  const roleDeck = new ShuffleDeck(FAMILY_ROLES, rng);
  const objectDeck = new ShuffleDeck(CONTEXT_OBJECTS, rng);

  const categoryDecks = new Map<ContextObjectCategory, ShuffleDeck<ContextObject>>();
  const phraseDecks = new Map<ParaphrasePoolKey, ShuffleDeck<string>>();

  const getCategoryDeck = (cat: ContextObjectCategory): ShuffleDeck<ContextObject> => {
    let deck = categoryDecks.get(cat);
    if (!deck) {
      const subset = CONTEXT_OBJECTS.filter((o) => o.category === cat);
      deck = new ShuffleDeck(subset.length > 0 ? subset : CONTEXT_OBJECTS, rng);
      categoryDecks.set(cat, deck);
    }
    return deck;
  };

  const getPhraseDeck = (key: ParaphrasePoolKey): ShuffleDeck<string> => {
    let deck = phraseDecks.get(key);
    if (!deck) {
      deck = new ShuffleDeck(PARAPHRASE_POOLS[key], rng);
      phraseDecks.set(key, deck);
    }
    return deck;
  };

  return {
    nextName: () => nameDeck.next(),
    nextDistinctNames: (count: number) => {
      const result: string[] = [];
      const seen = new Set<string>();
      const target = Math.min(count, VIETNAMESE_NAMES.length);
      let guard = 0;
      while (result.length < target && guard < VIETNAMESE_NAMES.length * 2) {
        guard++;
        const n = nameDeck.next();
        if (!seen.has(n)) {
          seen.add(n);
          result.push(n);
        }
      }
      return result;
    },
    nextFamilyRole: () => roleDeck.next(),
    nextObject: (category?: ContextObjectCategory) =>
      category ? getCategoryDeck(category).next() : objectDeck.next(),
    nextPhrase: (poolKey: ParaphrasePoolKey) => getPhraseDeck(poolKey).next(),
  };
}
