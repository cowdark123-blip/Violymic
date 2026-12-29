import type { TntvCategory, TntvMcqPayload, TntvMatchItem, TntvPayload, TntvQuestion, TntvTopic } from './types';
import { IDIOMS_PROVERBS, REBUS_COMPOUNDS } from './dictionary';
import { buildQuestion } from './generators/common';

let seq = 0;
const nextId = () => `tntv_cur_${String(++seq).padStart(3, '0')}`;

interface MOpts {
  topic?: TntvTopic;
  extra?: Partial<Omit<TntvMcqPayload, 'kind' | 'options'>>;
  tts?: boolean; // true => disableAutoTts
  targets?: string[];
  difficulty?: 1 | 2 | 3;
}

/** MCQ: phần tử đầu tiên của `opts` là đáp án đúng (engine sẽ xáo trộn khi dùng). */
function M(cat: TntvCategory, sub: string, prompt: string, correct: string, wrongs: string[], explanation: string, o: MOpts = {}): TntvQuestion {
  return buildQuestion(null, {
    category: cat, subType: sub, topic: o.topic ?? 'tong_hop', templateKey: `cur_${sub}`,
    targetUnits: o.targets ?? [correct], prompt, disableAutoTts: o.tts, difficulty: o.difficulty ?? 1,
    payload: { kind: 'mcq', options: [correct, ...wrongs], ...o.extra },
    answer: { kind: 'mcq', value: correct }, explanation, origin: 'tntv1_v8_bank', id: nextId(),
  });
}

function P(cat: TntvCategory, sub: string, prompt: string, payload: TntvPayload, answer: TntvQuestion['answer'], targets: string[], explanation: string, o: { tts?: boolean; difficulty?: 1 | 2 | 3 } = {}): TntvQuestion {
  return buildQuestion(null, {
    category: cat, subType: sub, topic: 'tong_hop', templateKey: `cur_${sub}`, targetUnits: targets,
    prompt, disableAutoTts: o.tts, difficulty: o.difficulty ?? 1, payload, answer, explanation, origin: 'tntv1_v8_bank', id: nextId(),
  });
}

const out: TntvQuestion[] = [];

// ===== Nhóm 10: Đuổi hình bắt chữ (14) =====
REBUS_COMPOUNDS.forEach((c, i) => {
  const n = REBUS_COMPOUNDS.length;
  const rev = c.word.split(' ').reverse().join(' ');
  out.push(M('duoi_hinh_bat_chu', 'rebus_compound', 'Đuổi hình bắt chữ: Hình A + Hình B = ?', c.word,
    [rev, REBUS_COMPOUNDS[(i + 3) % n].word, REBUS_COMPOUNDS[(i + 7) % n].word],
    `Hình A và hình B ghép lại thành "${c.word}".`,
    { difficulty: 2, extra: { rebus: { leftIcon: c.a, rightIcon: c.b, operator: '+' } } }));
});

// ===== Nhóm 8: Từ vựng tranh & đọc hiểu (18) =====
const R = 'tu_vung_tranh_va_doc_hieu' as const;
function passage(title: string | undefined, lines: string[], isPoem: boolean, q: string, ok: string, bad: string[], ex: string) {
  out.push(M(R, 'reading', q, ok, bad, ex, { difficulty: 2, targets: [ok, title ?? lines[0]], extra: { passage: { title, lines, isPoem } } }));
}
passage('Gà trống', ['Gà trống gáy ò ó o,', 'Báo trời sáng rồi đó.', 'Bé vươn vai thức dậy,', 'Chào ngày mới thật vui.'], true, 'Ai báo cho bé biết trời đã sáng?', 'Gà trống', ['Con mèo', 'Con vịt', 'Chú chim'], 'Bài thơ nói gà trống gáy báo trời sáng.');
passage('Mèo con', ['Mèo con ngủ trên ghế,', 'Đuôi cuộn tròn như vòng.', 'Bé khẽ khàng đi qua,', 'Sợ mèo con thức giấc.'], true, 'Mèo con ngủ ở đâu?', 'Trên ghế', ['Trên cây', 'Dưới ao', 'Trong cặp'], 'Câu đầu cho biết mèo con ngủ trên ghế.');
passage('Mặt trời', ['Mặt trời đỏ rực lên,', 'Chiếu sáng khắp mọi nhà.', 'Hoa lá cười tươi tắn,', 'Chim hót vang chào ngày.'], true, 'Khi mặt trời lên, chim làm gì?', 'Hót vang', ['Ngủ say', 'Đi học', 'Nấu cơm'], 'Chim hót vang chào ngày mới.');
passage(undefined, ['Nhà bạn Lan có một vườn hoa nhỏ.', 'Trong vườn có hoa hồng và hoa cúc.'], false, 'Vườn nhà Lan có những hoa gì?', 'Hoa hồng và hoa cúc', ['Hoa sen và hoa mai', 'Hoa đào và hoa lan', 'Hoa huệ và hoa nhài'], 'Đoạn văn nói vườn có hoa hồng và hoa cúc.');
passage(undefined, ['Sáng nay, mẹ đưa Nam đến trường.', 'Nam mang theo cặp sách và hộp bút.'], false, 'Ai đưa Nam đến trường?', 'Mẹ', ['Bố', 'Bà', 'Cô giáo'], 'Câu đầu cho biết mẹ đưa Nam đến trường.');
passage(undefined, ['Chú chó con tên là Mực.', 'Mực có bộ lông đen mượt.', 'Mực rất thích chơi với bé Hà.'], false, 'Chú chó có bộ lông màu gì?', 'Màu đen', ['Màu trắng', 'Màu vàng', 'Màu nâu'], 'Mực có bộ lông đen mượt.');
passage('Trống trường', ['Tùng tùng tùng,', 'Trống trường vang vang.', 'Báo giờ vào lớp,', 'Em chào cô giáo,', 'Em ngồi vào bàn.'], true, 'Trống trường báo hiệu điều gì?', 'Đến giờ vào lớp', ['Đến giờ đi ngủ', 'Đến giờ ăn cơm', 'Đến giờ đi chợ'], 'Trống trường báo giờ vào lớp.');
passage(undefined, ['Mùa hè đến, cây phượng nở hoa đỏ rực.', 'Các bạn nhỏ vui vẻ chơi dưới gốc cây.'], false, 'Hoa phượng có màu gì?', 'Màu đỏ', ['Màu vàng', 'Màu tím', 'Màu trắng'], 'Hoa phượng nở đỏ rực.');
passage('Con ong', ['Ong thợ chăm chỉ lắm,', 'Bay đi tìm hoa thơm,', 'Hút mật về làm tổ,', 'Ngọt thơm cho mọi người.'], true, 'Ong thợ hút gì từ hoa?', 'Mật', ['Nước', 'Lá', 'Sữa'], 'Ong thợ hút mật từ hoa.');
passage(undefined, ['Bà ngoại em ở quê.', 'Mỗi dịp hè, em về quê thăm bà.', 'Bà thường kể chuyện cho em nghe.'], false, 'Bà thường làm gì cho em nghe?', 'Kể chuyện', ['Hát ru', 'Dạy vẽ', 'Nấu cơm'], 'Bà thường kể chuyện cho em nghe.');
passage('Trăng', ['Trăng tròn như quả bóng,', 'Lơ lửng giữa trời đêm.', 'Sao nhỏ cười lấp lánh,', 'Gió mát thổi êm êm.', 'Em ngồi nghe bà kể,', 'Chuyện cổ tích ngọt ngào.'], true, 'Trăng tròn giống cái gì?', 'Quả bóng', ['Con diều', 'Cái ô', 'Cái bàn'], 'Bài thơ so sánh trăng tròn như quả bóng.');
passage(undefined, ['Mưa rơi lộp độp trên mái nhà.', 'Bé ngồi bên cửa sổ nhìn mưa.', 'Mẹ mang cho bé một cốc sữa ấm.'], false, 'Bé ngồi ở đâu nhìn mưa?', 'Bên cửa sổ', ['Ngoài sân', 'Trên cây', 'Dưới bếp'], 'Bé ngồi bên cửa sổ nhìn mưa.');
passage('Bé và hoa', ['Bé tưới nước cho hoa,', 'Hoa nở đỏ như lửa.', 'Bé cười tươi hớn hở,', 'Hoa cũng cười với bé.'], true, 'Bé làm gì cho hoa?', 'Tưới nước', ['Hái hoa', 'Bẻ cành', 'Cho ăn'], 'Bé tưới nước cho hoa.');
([['non_la', 'nón lá', ['áo dài', 'cái mũ', 'cái ô']], ['banh_chung', 'bánh chưng', ['bánh mì', 'bánh kem', 'quả trứng']], ['cay_tre', 'cây tre', ['cây thông', 'cây xanh', 'hoa sen']],
  ['den_ong_sao', 'đèn ông sao', ['ngôi sao', 'mặt trời', 'bóng bay']], ['chiec_luoc', 'chiếc lược', ['cái kéo', 'thước kẻ', 'bút chì']]] as Array<[string, string, string[]]>).forEach(([k, w, bad]) => {
  out.push(M(R, 'pic_word', 'Hình này là gì?', w, bad, `Đây là "${w}".`, { extra: { iconKey: k } }));
});

// ===== Nhóm 9: Nhận diện chữ cái (17) =====
const N = 'nhan_dien_chu_cai' as const;
([['b', ['D', 'P', 'H']], ['g', ['Q', 'C', 'Y']], ['ă', ['Â', 'A', 'Ô']], ['đ', ['D', 'B', 'O']], ['m', ['N', 'H', 'K']]] as Array<[string, string[]]>).forEach(([l, bad]) => {
  const U = l.toLocaleUpperCase('vi');
  out.push(M(N, 'egg_upper', `Quả trứng nở ra chữ "${l}". Chữ in hoa của chữ "${l}" là chữ nào?`, U, bad, `Chữ in hoa của "${l}" là "${U}".`,
    { tts: true, targets: [l], extra: { letterShowcase: { variant: 'egg', letter: l, hintLabel: 'Trứng nở ra chữ' } } }));
});
([['o', 'Tròn như quả bóng', 'qua_bong', 'quả bóng', ['l', 'x', 'i']], ['c', 'Cong như vầng trăng khuyết', 'mat_trang', 'vầng trăng khuyết', ['o', 'l', 't']],
  ['u', 'Giống cái cốc', 'cai_coc', 'cái cốc', ['n', 'i', 'o']], ['l', 'Thẳng và dài như cây bút chì', 'but_chi', 'cây bút chì', ['o', 'c', 'u']],
  ['m', 'Giống hai ngọn núi liền nhau', 'ngon_nui', 'hai ngọn núi liền nhau', ['u', 'l', 'o']], ['x', 'Hai nét chéo nhau như hai chiếc thước', 'thuoc_ke', 'hai chiếc thước bắt chéo', ['o', 'l', 'u']]] as Array<[string, string, string, string, string[]]>).forEach(([l, hint, ic, what, bad]) => {
  out.push(M(N, 'shape_hint', `Chữ cái nào có hình dáng giống ${what}?`, l, bad, `Chữ "${l}" có dáng giống ${what}.`,
    { tts: true, targets: [l], extra: { letterShowcase: { variant: 'shape_hint', letter: l, hintLabel: hint, iconKey: ic } } }));
});
([['A', 'a', ['o', 'e', 'u']], ['Ơ', 'ơ', ['o', 'ô', 'u']]] as Array<[string, string, string[]]>).forEach(([U, l, bad]) => {
  out.push(M(N, 'upper_to_lower', `Chữ in thường của chữ "${U}" là chữ nào?`, l, bad, `Chữ in thường của "${U}" là "${l}".`,
    { tts: true, targets: [l], extra: { letterShowcase: { variant: 'font_match', letter: U, hintLabel: 'Chữ in hoa' } } }));
});
function matchLetters(ls: string[], rightOrder: number[], style: 'uppercase' | 'cursive', title: string) {
  const left: TntvMatchItem[] = ls.map((l, i) => ({ id: `L${i + 1}`, label: l, textStyle: 'normal' }));
  const right: TntvMatchItem[] = rightOrder.map((idx, k) => ({
    id: `R${k + 1}`, label: style === 'uppercase' ? ls[idx].toLocaleUpperCase('vi') : ls[idx], textStyle: style,
  }));
  const pairs: Record<string, string> = {};
  rightOrder.forEach((idx, k) => {
    pairs[`L${idx + 1}`] = `R${k + 1}`;
  });
  out.push(P(N, style === 'uppercase' ? 'match_upper' : 'match_cursive', title,
    { kind: 'match_pairs', leftTitle: 'Chữ in thường', rightTitle: style === 'uppercase' ? 'Chữ in hoa' : 'Chữ viết thường', leftItems: left, rightItems: right },
    { kind: 'match_pairs', pairs }, ls, `Các cặp chữ: ${ls.join(', ')}.`, { tts: true }));
}
matchLetters(['a', 'ă', 'â', 'b'], [2, 0, 3, 1], 'uppercase', 'Nối chữ in thường với chữ in hoa tương ứng.');
matchLetters(['d', 'đ', 'e', 'ê'], [1, 3, 0, 2], 'uppercase', 'Nối chữ in thường với chữ in hoa tương ứng.');
matchLetters(['n', 'o', 'ô', 'ơ'], [3, 1, 0, 2], 'cursive', 'Nối chữ in thường với chữ viết thường tương ứng.');
matchLetters(['p', 'q', 'r', 's'], [2, 3, 1, 0], 'cursive', 'Nối chữ in thường với chữ viết thường tương ứng.');

// ===== Nhóm 2: Điền khuyết & chính tả (14) =====
const D = 'dien_khuyet_chinh_ta' as const;
([['Con gà gáy ò ó o.', ['Con kà gáy ò ó o.', 'Con gà gháy ò ó o.', 'Con qà gáy ò ó o.']],
  ['Bé nghe cô giáo kể chuyện.', ['Bé nge cô giáo kể chuyện.', 'Bé nghe cô giáo cể chuyện.', 'Bé nghe cô giáo qể chuyện.']],
  ['Ghế gỗ để ở góc nhà.', ['Gế gỗ để ở góc nhà.', 'Ghế ghỗ để ở góc nhà.', 'Ghế gỗ để ở kóc nhà.']],
  ['Kiến bò trên cành cây.', ['Ciến bò trên cành cây.', 'Kiến bò trên kành cây.', 'Kiến bò trên cành kây.']]] as Array<[string, string[]]>).forEach(([ok, bad]) => {
  out.push(M(D, 'sentence_correct', 'Câu nào viết đúng chính tả?', ok, bad, `Câu đúng là: "${ok}".`, { tts: true, difficulty: 2 }));
});
out.push(M(D, 'find_wrong', 'Từ nào viết sai chính tả?', 'nghà', ['ngôi', 'nghe', 'ngủ'], 'Trước "a" phải viết "ng", đúng là "ngà".', { tts: true, difficulty: 2, targets: ['nghà', 'ngà'] }));
out.push(M(D, 'find_wrong', 'Từ nào viết sai chính tả?', 'gê', ['gõ', 'ghế', 'gỗ'], 'Trước "ê" phải viết "gh", đúng là "ghê".', { tts: true, difficulty: 2, targets: ['gê', 'ghê'] }));
out.push(M(D, 'find_wrong', 'Từ nào viết sai chính tả?', 'kon', ['kêu', 'cá', 'gà'], 'Trước "o" phải viết "c", đúng là "con".', { tts: true, difficulty: 2, targets: ['kon', 'con'] }));
out.push(M(D, 'fix_word', 'Từ "kon" viết sai. Viết lại cho đúng:', 'con', ['qon', 'ghon', 'kôn'], 'Trước "o" ta viết "c": con.', { tts: true, difficulty: 2, targets: ['kon', 'con'] }));
IDIOMS_PROVERBS.slice(0, 5).forEach((it) => {
  out.push(M(D, 'fill_idiom', `Điền từ còn thiếu vào thành ngữ, tục ngữ: ${it.text.replace(it.blank, '___')}`, it.blank, it.wrongs, `${it.text}. ${it.meaning}`, { tts: true, difficulty: 2, targets: [it.text] }));
});
out.push(M(D, 'fill_rhyme', 'Điền vần thích hợp để thành tên của hình: con ch_', 'im', ['oang', 'uyp', 'êch'], 'Từ đúng là "con chim".', { tts: true, difficulty: 2, targets: ['im', 'con chim'], extra: { iconKey: 'con_chim' } }));

// ===== Nhóm 4: Nối ghép cặp (9) =====
const C4 = 'noi_ghep_cap' as const;
function matchText(sub: string, prompt: string, lt: string, rt: string, pairsText: Array<[string, string]>, order: number[], tts = false) {
  const left: TntvMatchItem[] = pairsText.map(([l], i) => ({ id: `L${i + 1}`, label: l }));
  const right: TntvMatchItem[] = order.map((idx, k) => ({ id: `R${k + 1}`, label: pairsText[idx][1] }));
  const pairs: Record<string, string> = {};
  order.forEach((idx, k) => {
    pairs[`L${idx + 1}`] = `R${k + 1}`;
  });
  out.push(P(C4, sub, prompt, { kind: 'match_pairs', leftTitle: lt, rightTitle: rt, leftItems: left, rightItems: right }, { kind: 'match_pairs', pairs },
    pairsText.map((p) => p.join(' ')), pairsText.map((p) => p.join(' ')).join('; ') + '.', { tts, difficulty: 2 }));
}
matchText('match_idiom', 'Nối hai vế để thành thành ngữ, tục ngữ đúng.', 'Vế đầu', 'Vế sau', [['Đẹp người', 'đẹp nết'], ['Kính thầy', 'yêu bạn'], ['Uống nước', 'nhớ nguồn'], ['Chị ngã', 'em nâng']], [2, 0, 3, 1]);
matchText('match_idiom', 'Nối hai vế để thành thành ngữ, tục ngữ đúng.', 'Vế đầu', 'Vế sau', [['Anh em như thể', 'tay chân'], ['Lá lành', 'đùm lá rách'], ['Học một', 'biết mười'], ['Chậm như', 'rùa']], [1, 3, 0, 2]);
matchText('match_sentence_halves', 'Nối hai vế để thành câu đúng nghĩa.', 'Vế đầu', 'Vế sau', [['Con mèo', 'bắt chuột.'], ['Con gà trống', 'gáy ò ó o.'], ['Con ong', 'hút mật hoa.'], ['Con bò', 'gặm cỏ.']], [3, 0, 2, 1]);
matchText('match_sentence_halves', 'Nối hai vế để thành câu đúng nghĩa.', 'Vế đầu', 'Vế sau', [['Bác sĩ', 'khám bệnh.'], ['Cô giáo', 'dạy học.'], ['Nông dân', 'cấy lúa.'], ['Đầu bếp', 'nấu ăn.']], [1, 3, 0, 2]);
matchText('match_syllables', 'Nối tiếng bên trái với tiếng bên phải để thành từ láy.', 'Tiếng thứ nhất', 'Tiếng thứ hai', [['xinh', 'xắn'], ['lung', 'linh'], ['long', 'lanh'], ['líu', 'lo']], [2, 0, 3, 1], true);
matchText('match_syllables', 'Nối tiếng bên trái với tiếng bên phải để thành từ láy.', 'Tiếng thứ nhất', 'Tiếng thứ hai', [['rì', 'rào'], ['lấp', 'lánh'], ['ríu', 'rít'], ['mênh', 'mông']], [3, 1, 0, 2], true);
function matchPic(sub: string, prompt: string, rt: string, items: Array<[string, string]>, order: number[], tts = false) {
  const left: TntvMatchItem[] = items.map(([ic], i) => ({ id: `L${i + 1}`, label: `Hình ${i + 1}`, iconKey: ic }));
  const right: TntvMatchItem[] = order.map((idx, k) => ({ id: `R${k + 1}`, label: items[idx][1] }));
  const pairs: Record<string, string> = {};
  order.forEach((idx, k) => {
    pairs[`L${idx + 1}`] = `R${k + 1}`;
  });
  out.push(P(C4, sub, prompt, { kind: 'match_pairs', leftTitle: 'Hình', rightTitle: rt, leftItems: left, rightItems: right }, { kind: 'match_pairs', pairs },
    items.map((i) => i[1]), items.map(([, w], i) => `Hình ${i + 1}: ${w}`).join('; ') + '.', { tts }));
}
matchPic('match_pic_word', 'Nối mỗi hình với từ đúng của hình.', 'Từ', [['non_la', 'nón lá'], ['banh_chung', 'bánh chưng'], ['cay_tre', 'cây tre'], ['den_ong_sao', 'đèn ông sao']], [2, 3, 0, 1]);
matchPic('match_pic_word', 'Nối mỗi hình với từ đúng của hình.', 'Từ', [['ao_dai', 'áo dài'], ['trong_truong', 'trống trường'], ['canh_dieu', 'cánh diều'], ['con_trau', 'con trâu']], [1, 0, 3, 2]);
matchPic('match_pic_rhyme', 'Nối mỗi hình với vần của tiếng cuối trong tên hình.', 'Vần', [['cam', 'am'], ['con_meo', 'eo'], ['cai_bat', 'at'], ['con_voi', 'oi']], [3, 2, 0, 1], true);

// ===== Nhóm 1: Âm, vần, cấu tạo tiếng (10) =====
const A = 'am_van_cau_tao' as const;
out.push(M(A, 'has_rhyme', 'Từ nào có tiếng chứa vần "anh"?', 'quả chanh', ['con mèo', 'cái bát', 'bắp ngô'], 'Tiếng "chanh" có vần "anh".', { tts: true, targets: ['anh'] }));
out.push(M(A, 'has_rhyme', 'Từ nào có tiếng chứa vần "ươn"?', 'con lươn', ['con ong', 'con voi', 'cái bát'], 'Tiếng "lươn" có vần "ươn".', { tts: true, targets: ['ươn'], difficulty: 2 }));
out.push(M(A, 'has_onset', 'Từ nào có tiếng bắt đầu bằng âm "kh"?', 'con khỉ', ['con cá', 'con gấu', 'con voi'], 'Tiếng "khỉ" bắt đầu bằng âm "kh".', { tts: true, targets: ['kh'] }));
out.push(M(A, 'not_has_rhyme', 'Từ nào KHÔNG có tiếng chứa vần "ai"?', 'con voi', ['cái đài', 'hoa mai', 'hoa nhài'], 'Ba từ kia đều có vần "ai", "con voi" có vần "oi".', { tts: true, targets: ['ai'], difficulty: 2 }));
out.push(M(A, 'both_same_rhyme', 'Từ nào có cả hai tiếng cùng vần với nhau?', 'máy bay', ['con mèo', 'bàn tay', 'quả cam'], 'Hai tiếng "máy" và "bay" cùng vần "ay".', { tts: true, targets: ['ay'], difficulty: 2 }));
out.push(buildQuestion(null, {
  category: A, subType: 'multi_rhyme', topic: 'tong_hop', templateKey: 'cur_multi_rhyme', targetUnits: ['an'], disableAutoTts: true, difficulty: 3,
  prompt: 'Chọn TẤT CẢ các từ có tiếng chứa vần "an".',
  payload: { kind: 'multi_select', options: [{ id: 'A', label: 'bàn ghế' }, { id: 'B', label: 'con mèo' }, { id: 'C', label: 'hoa lan' }, { id: 'D', label: 'quả cam' }, { id: 'E', label: 'đàn gà' }], targetHint: 'vần an' },
  answer: { kind: 'multi_select', values: ['A', 'C', 'E'] }, explanation: 'Các từ có vần "an": bàn ghế, hoa lan, đàn gà.', origin: 'tntv1_v8_bank', id: nextId(),
}));
out.push(M(A, 'maze_count', 'Đi theo các tiếng có vần "ôi" để ra khỏi mê cung. Có bao nhiêu tiếng nằm trên đường đi?', '3', ['2', '4', '5'], 'Các tiếng tối, đôi, rồi có vần "ôi".',
  { tts: true, targets: ['ôi'], difficulty: 2, extra: { maze: { startLabel: 'Xuất phát', targetRhyme: 'ôi', pathLabels: ['tối', 'đôi', 'rồi'], decoyLabels: ['mèo', 'cá', 'bàn'] } } }));
out.push(M(A, 'onset_of', 'Tiếng "trường" có âm đầu là gì?', 'tr', ['t', 'ch', 'th'], 'Tiếng "trường" có âm đầu "tr".', { tts: true, targets: ['trường'] }));
out.push(M(A, 'onset_of', 'Tiếng "quả" có âm đầu là gì?', 'qu', ['q', 'c', 'kh'], 'Tiếng "quả" có âm đầu "qu".', { tts: true, targets: ['quả'] }));
out.push(M(A, 'onset_of', 'Tiếng "giữ" có âm đầu là gì?', 'gi', ['g', 'd', 'r'], 'Tiếng "giữ" có âm đầu "gi".', { tts: true, targets: ['giữ'], difficulty: 2 }));

// ===== Nhóm 3: Sắp xếp chữ cái (4) =====
function ana(word: string, scrambled: string[], icon: string, topic: TntvTopic) {
  out.push(buildQuestion(null, {
    category: 'sap_xep_chu_cai_thanh_tu', subType: 'anagram_cur', topic, templateKey: 'cur_anagram', targetUnits: [word], difficulty: 2,
    prompt: 'Sắp xếp các chữ cái thành tên của hình.', ttsPrompt: 'Sắp xếp các chữ cái thành tên của hình.',
    payload: { kind: 'anagram', letters: scrambled, wordLengths: word.split(' ').map((w) => [...w].length), iconKey: icon },
    answer: { kind: 'anagram', value: word }, explanation: `Tên của hình là "${word}".`, origin: 'tntv1_v8_bank', id: nextId(),
  }));
}
ana('hoa sen', ['s', 'o', 'e', 'h', 'n', 'a'], 'hoa_sen', 'hoa');
ana('nón lá', ['l', 'n', 'ó', 'á', 'n'], 'non_la', 'gia_dinh');
ana('con trâu', ['t', 'â', 'o', 'u', 'c', 'r', 'n'], 'con_trau', 'dong_vat');
ana('bánh chưng', ['ư', 'b', 'h', 'n', 'g', 'á', 'c', 'n', 'h'], 'banh_chung', 'mon_an');

// ===== Nhóm 5: Phân loại & sắp xếp (6) =====
const C5 = 'phan_loai_sap_xep_nhom' as const;
function classify(sub: string, prompt: string, baskets: Array<[string, string]>, items: Array<[string, string, string?]>, scene?: string[], tts = false) {
  const mapping: Record<string, string> = {};
  const its = items.map(([label, b, ic], i) => {
    mapping[`i${i}`] = b;
    return { id: `i${i}`, label, iconKey: ic };
  });
  out.push(P(C5, sub, prompt, { kind: 'classify_baskets', baskets: baskets.map(([id, label]) => ({ id, label })), items: its, sceneIcons: scene },
    { kind: 'classify_baskets', mapping }, items.map((i) => i[0]), items.map(([l, b]) => `${l}: ${baskets.find((x) => x[0] === b)?.[1]}`).join('; ') + '.', { tts, difficulty: 2 }));
}
classify('classify_rhyme', 'Xếp các tiếng vào giỏ có vần đúng: ap / ăp / âp.', [['ap', 'vần ap'], ['ăp', 'vần ăp'], ['âp', 'vần âp']],
  [['tháp', 'ap'], ['cặp', 'ăp'], ['đạp', 'ap'], ['bắp', 'ăp'], ['tập', 'âp'], ['mập', 'âp']], undefined, true);
classify('classify_rhyme', 'Xếp các tiếng vào giỏ có vần đúng: ot / ôt / ut.', [['ot', 'vần ot'], ['ôt', 'vần ôt'], ['ut', 'vần ut']],
  [['hót', 'ot'], ['bọt', 'ot'], ['tốt', 'ôt'], ['một', 'ôt'], ['bút', 'ut'], ['phút', 'ut']], undefined, true);
classify('classify_scene', 'Nhìn bức tranh. Xếp mỗi từ vào giỏ: có trong tranh hoặc không có trong tranh.', [['in', 'Có trong tranh'], ['out', 'Không có trong tranh']],
  [['con cá', 'in', 'con_ca'], ['con ếch', 'in', 'con_ech'], ['hoa sen', 'in', 'hoa_sen'], ['con voi', 'out', 'con_voi'], ['xe đạp', 'out', 'xe_dap'], ['bút chì', 'out', 'but_chi']],
  ['con_ca', 'con_ech', 'hoa_sen', 'cay_tre']);
classify('classify_topic', 'Xếp các từ vào đúng giỏ: con vật hoặc rau, củ, quả.', [['dong_vat', 'con vật'], ['rau_cu_qua', 'rau, củ, quả']],
  [['con mèo', 'dong_vat', 'con_meo'], ['con voi', 'dong_vat', 'con_voi'], ['con chó', 'dong_vat', 'con_cho'], ['quả táo', 'rau_cu_qua', 'tao'], ['quả cam', 'rau_cu_qua', 'cam'], ['quả chuối', 'rau_cu_qua', 'chuoi']]);
out.push(P(C5, 'sort_letters', 'Sắp xếp các chữ cái theo thứ tự trong bảng chữ cái tiếng Việt.',
  { kind: 'sort_order', items: ['k', 'đ', 'â', 'b', 'ă'].map((l) => ({ id: `c_${l}`, label: l })), directionLabel: 'Từ a đến y (thứ tự bảng chữ cái)' },
  { kind: 'sort_order', orderedIds: ['ă', 'â', 'b', 'đ', 'k'].map((l) => `c_${l}`) }, ['ă', 'â', 'b', 'đ', 'k'], 'Thứ tự đúng: ă, â, b, đ, k.', { tts: true, difficulty: 3 }));
out.push(P(C5, 'sort_words', 'Sắp xếp các từ theo thứ tự chữ cái đầu trong bảng chữ cái tiếng Việt.',
  { kind: 'sort_order', items: ['gà', 'voi', 'bò', 'mèo', 'cá'].map((w) => ({ id: `w_${w}`, label: w })), directionLabel: 'Theo chữ cái đầu: a, ă, â, b, c...' },
  { kind: 'sort_order', orderedIds: ['bò', 'cá', 'gà', 'mèo', 'voi'].map((w) => `w_${w}`) }, ['bò', 'cá', 'gà', 'mèo', 'voi'], 'Thứ tự đúng: bò, cá, gà, mèo, voi.', { difficulty: 2 }));

// ===== Nhóm 6: Sắp xếp từ thành câu (4) =====
function order(sentence: string, tokens: string[], icon?: string) {
  out.push(P('sap_xep_tu_thanh_cau', 'order_cur', 'Sắp xếp các thẻ thành câu hoàn chỉnh (chữ đầu câu viết hoa, cuối câu có dấu chấm).',
    { kind: 'sentence_order', tokens, iconKey: icon }, { kind: 'sentence_order', sentence, orderedTokens: sentence.split(' ') }, [sentence], `Câu đúng: "${sentence}"`, { difficulty: 2 }));
}
order('Mẹ nấu cơm cho cả nhà.', ['cho', 'Mẹ', 'cả', 'nấu', 'nhà.', 'cơm'], 'bat_com');
order('Bé đọc sách dưới gốc cây.', ['gốc', 'Bé', 'cây.', 'sách', 'dưới', 'đọc'], 'quyen_sach');
order('Chim hót líu lo trên cành cây.', ['lo', 'cành', 'Chim', 'trên', 'cây.', 'líu', 'hót'], 'con_chim');
order('Hôm nay em đi học rất vui.', ['rất', 'em', 'vui.', 'Hôm', 'học', 'nay', 'đi']);

// ===== Nhóm 7: Đếm & ô chữ (4) =====
const C7 = 'dem_va_o_chu' as const;
out.push(M(C7, 'wordbox_count', 'Đếm xem trong khung có bao nhiêu từ chỉ con vật?', '4', ['3', '5', '2'], 'Các từ chỉ con vật: con mèo, con chó, con gà, con voi.',
  { difficulty: 2, targets: ['dong_vat'], topic: 'dong_vat', extra: { wordBox: ['con mèo', 'quả táo', 'con chó', 'cái bát', 'con gà', 'bút chì', 'hoa hồng', 'con voi'] } }));
out.push(M(C7, 'grid_count', 'Đếm xem trong bảng có bao nhiêu chữ "a"?', '5', ['4', '6', '3'], 'Có 5 chữ "a" (không tính ă, â).',
  { tts: true, difficulty: 2, targets: ['a'], extra: { grid4x4: { cells: [['a', 'ă', 'a', 'â'], ['o', 'a', 'ô', 'ơ'], ['ă', 'a', 'e', 'â'], ['u', 'ư', 'a', 'o']], targetChar: 'a' } } }));
out.push(M(C7, 'colored_count_rhyme', 'Đếm xem có bao nhiêu tiếng có vần "an" trong khung?', '3', ['2', '4', '5'], 'Các tiếng có vần "an": bàn, đàn, lan.',
  { tts: true, difficulty: 2, targets: ['an'], extra: { coloredTokens: [
    { text: 'cam', toneColor: 'mint' }, { text: 'bàn', toneColor: 'sky' }, { text: 'đàn', toneColor: 'amber' }, { text: 'tám', toneColor: 'coral' },
    { text: 'lan', toneColor: 'mint' }, { text: 'mèo', toneColor: 'sky' }, { text: 'cá', toneColor: 'amber' }, { text: 'voi', toneColor: 'coral' }] } }));
out.push(M(C7, 'wordsearch_count', 'Tìm trong ô chữ (đọc từ trái sang phải hoặc từ trên xuống dưới). Có bao nhiêu từ chỉ con vật?', '2', ['1', '3', '4'], 'Trong ô chữ có "vịt" và "gà".',
  { difficulty: 3, targets: ['dong_vat', 'vịt', 'gà'], topic: 'dong_vat', extra: { wordSearch5x5: { themeLabel: 'con vật', foundWords: ['vịt', 'gà'], cells: [
    ['v', 'ị', 't', 'q', 'ư'], ['ư', 'ă', 'â', 'x', 'k'], ['g', 'à', 'y', 'p', 'đ'], ['ơ', 'k', 'q', 'ê', 'ơ'], ['ê', 'p', 'đ', 'ă', 'y']] } } }));

export const CURATED_BANK: readonly TntvQuestion[] = out;

