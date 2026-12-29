import type { TntvTopic } from './types';
import { TNTV_ICON_CATALOG } from './iconCatalog';
import { extractSyllables, isAmbiguousSpelling, normalizeText, parseSyllable, stripTone } from './vietnamesePhonology';

export interface DictEntry {
  word: string;
  topic: Exclude<TntvTopic, 'tong_hop'>;
  iconKey?: string;
  syllables: number;
  /** false nếu thuộc nhóm tranh cãi dấu thanh/i-y: KHÔNG dùng cho câu chính tả */
  spellOk: boolean;
}

export const TOPIC_LABELS: Record<TntvTopic, string> = {
  gia_dinh: 'gia đình & bản thân',
  dong_vat: 'con vật',
  rau_cu_qua: 'rau, củ, quả',
  hoa: 'các loài hoa',
  do_dung_hoc_tap: 'đồ dùng học tập',
  do_dung_bep: 'đồ dùng nhà bếp',
  nghe_nghiep: 'nghề nghiệp',
  tro_choi: 'đồ chơi, trò chơi',
  mon_an: 'món ăn',
  thien_nhien: 'thiên nhiên',
  truong_hoc: 'trường học',
  con_trung: 'côn trùng',
  tong_hop: 'tổng hợp',
};

const RAW: Array<[Exclude<TntvTopic, 'tong_hop'>, string]> = [
  ['gia_dinh',
    'bố, mẹ, ba, má, cha, ông, bà, ông nội, bà nội, ông ngoại, bà ngoại, anh, chị, em, em bé:em_be, cô, chú, bác, dì, cậu, ông bà, cha mẹ, anh chị, chị gái, em trai, em gái, anh trai, ngôi nhà:ngoi_nha, gia đình, ' +
    'cái mũ:cai_mu, cái áo:cai_ao, đôi giày:doi_giay, cái ô:cai_o, nón lá:non_la, áo dài:ao_dai, cái kính:cai_kinh, chiếc lược:chiec_luoc, chìa khóa:chia_khoa, bàn tay:ban_tay, đôi mắt:doi_mat, trái tim:trai_tim'],
  ['dong_vat',
    'con mèo:con_meo, con chó:con_cho, con gà:con_ga, con vịt:con_vit, con cá:con_ca, con thỏ:con_tho, con lợn:con_lon, con bò:con_bo, con ngựa:con_ngua, con voi:con_voi, con hổ:con_ho, sư tử:su_tu, con khỉ:con_khi, con gấu:con_gau, con ếch:con_ech, con rùa:con_rua, con chim:con_chim, con cú:con_cu, con cua:con_cua, con tôm:con_tom, con mực:con_muc, con chuột:con_chuot, con dê:con_de, con cừu:con_cuu, con trâu:con_trau, con nai, con sóc, con rắn, con hươu, con ngan'],
  ['con_trung',
    'con ong:con_ong, con bướm:con_buom, con kiến:con_kien, con sâu:con_sau, bọ rùa:bo_rua, ốc sên:oc_sen, con nhện:con_nhen, con ruồi, con muỗi, con dế, chuồn chuồn, châu chấu, cào cào, đom đóm, con ve'],
  ['rau_cu_qua',
    'quả táo:tao, quả cam:cam, quả chuối:chuoi, dưa hấu:dua_hau, quả nho:nho, dâu tây:dau_tay, quả đào:dao, quả lê:le, quả dứa:dua, quả xoài:xoai, quả chanh:chanh, quả dừa:dua_tuoi, cà chua:ca_chua, cà rốt:ca_rot, bắp ngô:ngo, khoai tây:khoai_tay, cà tím:ca_tim, dưa chuột:dua_chuot, quả ớt:ot, cây nấm:nam, củ tỏi:toi, củ hành:hanh, bí ngô:bi_ngo, quả na, quả ổi, quả mít, quả bưởi, quả khế, rau cải, rau muống, bắp cải, su hào, củ sắn, củ khoai, quả mận, quả nhãn, quả vải'],
  ['hoa',
    'hoa hồng:hoa_hong, hướng dương:huong_duong, hoa uất kim hương:hoa_tulip, hoa cúc:hoa_cuc, hoa đào:hoa_dao, hoa dâm bụt:hoa_dam_but, hoa sen:hoa_sen, hoa mai, hoa lan, hoa huệ, hoa nhài, hoa phượng, hoa mười giờ, hoa súng'],
  ['thien_nhien',
    'mặt trời:mat_troi, mặt trăng:mat_trang, ngôi sao:ngoi_sao, đám mây:dam_may, cơn mưa:con_mua, cầu vồng:cau_vong, cây xanh:cay_xanh, cây thông:cay_thong, chiếc lá:chiec_la, ngọn núi:ngon_nui, sóng biển:song_bien, ngọn lửa:ngon_lua, giọt nước:giot_nuoc, cây tre:cay_tre, biển, sông, suối, gió, nắng, mưa, mây, núi, đồi, rừng, đồng lúa, bầu trời, cát, đá, ao, hồ'],
  ['do_dung_hoc_tap',
    'bút chì:but_chi, bút mực:but_muc, quyển sách:quyen_sach, quyển vở:quyen_vo, cặp sách:cap_sach, thước kẻ:thuoc_ke, cái kéo:cai_keo, quả địa cầu:qua_dia_cau, cục tẩy, bảng con, hộp bút, viên phấn, tờ giấy, bút màu, cái bảng, bàn học'],
  ['truong_hoc',
    'trường học:truong_hoc, đồng hồ:dong_ho, cái chuông:cai_chuong, trống trường:trong_truong, lớp học, cô giáo, thầy giáo, bạn bè, học sinh, sân trường, cổng trường, bàn ghế, giờ ra chơi, cờ đỏ, khăn quàng, phòng học, thư viện, bảng đen'],
  ['do_dung_bep',
    'cái bát:cai_bat, cái thìa:cai_thia, đôi đũa:doi_dua, cái nồi:cai_noi, cái chảo:cai_chao, cái cốc:cai_coc, ấm trà:am_tra, cái dao, cái thớt, cái đĩa, cái rổ, cái chậu, bếp ga, nồi cơm, cái chén, ấm nước'],
  ['nghe_nghiep',
    'bác sĩ:bac_si, đầu bếp:dau_bep, nông dân:nong_dan, giáo viên:giao_vien, lính cứu hỏa:linh_cuu_hoa, họa sĩ:hoa_si, công an, bộ đội, ca sĩ, thợ xây, thợ may, thợ mộc, lái xe, y tá, phi công, nhà báo, diễn viên, ngư dân'],
  ['tro_choi',
    'quả bóng:qua_bong, bóng bay:bong_bay, xe đạp:xe_dap, ô tô:o_to, tàu hỏa:tau_hoa, máy bay:may_bay, con thuyền:con_thuyen, cánh diều:canh_dieu, đàn ghi ta:dan_ghi_ta, hộp quà:hop_qua, đèn ông sao:den_ong_sao, nhảy dây, kéo co, đá cầu, trốn tìm, cờ vua, xếp hình, bập bênh, cầu trượt, đu quay'],
  ['mon_an',
    'bánh mì:banh_mi, bát cơm:bat_com, bánh kem:banh_kem, que kem:que_kem, viên kẹo:vien_keo, quả trứng:qua_trung, bát phở:bat_pho, bánh chưng:banh_chung, xôi, cháo, bún, canh chua, thịt kho, cá rán, rau luộc, trứng rán, sữa chua, bánh ngọt, nước cam, nước chanh, bánh bao, bánh cuốn, kẹo dẻo, chè đậu'],
];

function build(): DictEntry[] {
  const out: DictEntry[] = [];
  const seen = new Set<string>();
  for (const [topic, list] of RAW) {
    for (const item of list.split(',')) {
      const [w, icon] = item.split(':').map((s) => s.trim());
      if (!w) continue;
      const word = w.normalize('NFC');
      if (seen.has(word)) continue;
      seen.add(word);
      const iconKey = icon && TNTV_ICON_CATALOG[icon] ? icon : undefined;
      out.push({
        word,
        topic,
        iconKey,
        syllables: extractSyllables(word).length,
        spellOk: !isAmbiguousSpelling(word),
      });
    }
  }
  return out;
}

export const DICTIONARY: readonly DictEntry[] = build();
export const DICT_WITH_ICON: readonly DictEntry[] = DICTIONARY.filter((e) => e.iconKey);
export const DICT_SPELL_OK: readonly DictEntry[] = DICTIONARY.filter((e) => e.spellOk);
export const DICT_BY_TOPIC: Record<string, DictEntry[]> = (() => {
  const m: Record<string, DictEntry[]> = {};
  for (const e of DICTIONARY) (m[e.topic] ??= []).push(e);
  return m;
})();

/** Từ 2 tiếng có CẢ HAI tiếng cùng vần (đã kiểm chứng bằng parseSyllable). */
export const SAME_RHYME_PAIRS: readonly string[] = [
  'cái đài', 'cái chai', 'bánh chanh', 'máy bay', 'cây mây', 'kẹo dẻo', 'mèo béo', 'hai tai', 'lanh canh', 'bông hồng',
  'khéo léo', 'lon ton', 'lờ đờ', 'lanh chanh', 'bơ thờ', 'lơ mơ', 'ba má', 'ô tô', 'đu đủ', 'bà già',
];

export interface ShortWord {
  word: string;
  topic: Exclude<TntvTopic, 'tong_hop'>;
}

function shortList(topic: ShortWord['topic'], s: string): ShortWord[] {
  return s.split(',').map((w) => ({ word: w.trim().normalize('NFC'), topic })).filter((x) => x.word);
}

/** Từ đơn <= 5 chữ cái (NFC) cho ô chữ 5x5. */
export const SHORT_SINGLE_WORDS_5: readonly ShortWord[] = (() => {
  const all = [
    ...shortList('dong_vat', 'mèo, chó, gà, vịt, cá, thỏ, bò, voi, hổ, gấu, khỉ, ếch, rùa, chim, cú, cua, tôm, mực, dê, cừu, nai, sóc, rắn, ngan, trâu'),
    ...shortList('con_trung', 'ong, kiến, sâu, ve, dế, ruồi, muỗi, nhện'),
    ...shortList('rau_cu_qua', 'táo, cam, lê, dưa, nho, na, ổi, mít, khế, ớt, nấm, tỏi, hành, bí, ngô, cà, mận, nhãn, vải, sắn, củ'),
    ...shortList('hoa', 'hoa, cúc, sen, lan, mai, huệ, hồng, đào, súng, nhài'),
    ...shortList('thien_nhien', 'mưa, nắng, gió, mây, trăng, sao, núi, biển, sông, suối, đồi, rừng, cát, đá, ao, hồ, cỏ, lá, cây'),
    ...shortList('do_dung_hoc_tap', 'bút, vở, sách, kéo, tẩy, cặp, giấy, bảng, phấn, thước'),
    ...shortList('do_dung_bep', 'bát, đũa, thìa, nồi, chảo, cốc, ấm, dao, thớt, đĩa, rổ, chén, chậu'),
    ...shortList('gia_dinh', 'bố, mẹ, ba, má, cha, ông, bà, anh, chị, em, cô, chú, bác, dì, cậu'),
    ...shortList('truong_hoc', 'lớp, thầy, bạn, sân, cổng, cờ, ghế, bàn, trống'),
    ...shortList('tro_choi', 'bóng, diều, đàn, xe, tàu, kẹo, dây, cầu, cờ vua'.replace(', cờ vua', '')),
    ...shortList('mon_an', 'xôi, phở, chè, bún, cơm, trứng, sữa, bánh, cháo, canh, mì'),
    ...shortList('nghe_nghiep', 'thợ, y tá'.replace(', y tá', '')),
  ];
  const seen = new Set<string>();
  return all.filter((w) => {
    if (seen.has(w.word) || [...w.word].length > 5) return false;
    seen.add(w.word);
    return true;
  });
})();

export const REDUPLICATIVES: readonly string[] = [
  'lon ton', 'lẹt đẹt', 'líu lo', 'lung linh', 'long lanh', 'rì rào', 'lấp lánh', 'ríu rít', 'thơm tho',
  'xinh xắn', 'nhỏ nhắn', 'mênh mông', 'bồng bềnh', 'lấm tấm', 'xôn xao', 'róc rách', 'rì rầm', 'lách tách',
];

export interface IdiomItem {
  text: string;
  blank: string;
  wrongs: string[];
  meaning: string;
}

export const IDIOMS_PROVERBS: readonly IdiomItem[] = [
  { text: 'Đẹp người đẹp nết', blank: 'nết', wrongs: ['áo', 'nhà', 'cây'], meaning: 'Vừa xinh đẹp vừa có tính nết tốt.' },
  { text: 'Kính thầy yêu bạn', blank: 'bạn', wrongs: ['cây', 'sách', 'trời'], meaning: 'Biết kính trọng thầy cô và yêu quý bạn bè.' },
  { text: 'Ăn quả nhớ kẻ trồng cây', blank: 'trồng', wrongs: ['chặt', 'bán', 'hái'], meaning: 'Được hưởng thành quả phải nhớ ơn người làm ra nó.' },
  { text: 'Uống nước nhớ nguồn', blank: 'nguồn', wrongs: ['xe', 'bàn', 'mũ'], meaning: 'Nhớ ơn những người đã tạo ra thành quả cho mình.' },
  { text: 'Anh em như thể tay chân', blank: 'tay', wrongs: ['mũ', 'bàn', 'sách'], meaning: 'Anh em trong nhà phải thương yêu, gắn bó như tay với chân.' },
  { text: 'Chị ngã em nâng', blank: 'nâng', wrongs: ['chạy', 'cười', 'ngủ'], meaning: 'Anh chị em biết giúp đỡ nhau.' },
  { text: 'Có công mài sắt có ngày nên kim', blank: 'kim', wrongs: ['bút', 'dao', 'nồi'], meaning: 'Chăm chỉ, kiên trì thì sẽ thành công.' },
  { text: 'Gần mực thì đen gần đèn thì sáng', blank: 'đèn', wrongs: ['mưa', 'cây', 'nhà'], meaning: 'Ở gần người tốt sẽ học được điều tốt.' },
  { text: 'Lá lành đùm lá rách', blank: 'rách', wrongs: ['xanh', 'to', 'đẹp'], meaning: 'Người có giúp đỡ người gặp khó khăn.' },
  { text: 'Học một biết mười', blank: 'mười', wrongs: ['nhà', 'hoa', 'cá'], meaning: 'Học một điều mà hiểu ra nhiều điều.' },
  { text: 'Chậm như rùa', blank: 'rùa', wrongs: ['voi', 'hổ', 'chim'], meaning: 'Làm việc rất chậm.' },
  { text: 'Nhát như thỏ', blank: 'thỏ', wrongs: ['voi', 'hổ', 'gấu'], meaning: 'Rất nhút nhát.' },
  { text: 'Nhanh như cắt', blank: 'cắt', wrongs: ['rùa', 'ốc', 'bò'], meaning: 'Rất nhanh nhẹn.' },
  { text: 'Trắng như tuyết', blank: 'tuyết', wrongs: ['than', 'mực', 'đất'], meaning: 'Rất trắng.' },
];

export interface SentenceItem {
  text: string;
  topic: Exclude<TntvTopic, 'tong_hop'>;
  /** từ/cụm dùng để khoét chỗ trống (xuất hiện nguyên văn, viết thường, trong câu) */
  blank: string;
  iconKey?: string;
  /** false nếu có từ tranh cãi chính tả */
  spellOk: boolean;
}

function S(topic: SentenceItem['topic'], text: string, blank: string, iconKey?: string): SentenceItem {
  return { text: text.normalize('NFC'), topic, blank: blank.normalize('NFC'), iconKey, spellOk: !isAmbiguousSpelling(text) };
}

export const SENTENCE_BANK: readonly SentenceItem[] = [
  S('mon_an', 'Mẹ nấu cơm cho cả nhà.', 'cơm', 'bat_com'),
  S('do_dung_hoc_tap', 'Bé đọc sách dưới gốc cây.', 'sách', 'quyen_sach'),
  S('dong_vat', 'Con mèo nằm ngủ trên ghế.', 'con mèo', 'con_meo'),
  S('thien_nhien', 'Mặt trời mọc ở đằng đông.', 'mặt trời', 'mat_troi'),
  S('hoa', 'Bà em trồng nhiều hoa cúc.', 'hoa cúc', 'hoa_cuc'),
  S('tro_choi', 'Em đi học bằng xe đạp.', 'xe đạp', 'xe_dap'),
  S('dong_vat', 'Con chim hót líu lo trên cành.', 'con chim', 'con_chim'),
  S('con_trung', 'Con ong chăm chỉ bay đi hút mật.', 'con ong', 'con_ong'),
  S('do_dung_hoc_tap', 'Bé tô màu bằng bút chì.', 'bút chì', 'but_chi'),
  S('tro_choi', 'Trăng tròn như quả bóng.', 'quả bóng', 'qua_bong'),
  S('gia_dinh', 'Bố đưa em đi chơi công viên.', 'bố'),
  S('truong_hoc', 'Cô giáo giảng bài rất hay.', 'cô giáo'),
  S('dong_vat', 'Con cá bơi lội dưới ao.', 'con cá', 'con_ca'),
  S('thien_nhien', 'Mưa rơi lộp độp trên mái nhà.', 'mưa', 'con_mua'),
  S('gia_dinh', 'Em rửa tay trước khi ăn.', 'tay', 'ban_tay'),
  S('gia_dinh', 'Bà kể chuyện cổ tích cho em nghe.', 'bà'),
  S('rau_cu_qua', 'Quả táo chín đỏ trên cây.', 'quả táo', 'tao'),
  S('tro_choi', 'Cánh diều bay cao trên trời xanh.', 'cánh diều', 'canh_dieu'),
  S('dong_vat', 'Con voi có chiếc vòi rất dài.', 'con voi', 'con_voi'),
  S('nghe_nghiep', 'Bác nông dân gặt lúa trên đồng.', 'nông dân', 'nong_dan'),
  S('nghe_nghiep', 'Bác sĩ khám bệnh cho em bé.', 'bác sĩ', 'bac_si'),
  S('nghe_nghiep', 'Đầu bếp nấu món ăn thơm ngon.', 'đầu bếp', 'dau_bep'),
  S('gia_dinh', 'Em bé cười tươi như hoa.', 'em bé', 'em_be'),
  S('do_dung_hoc_tap', 'Chiếc cặp sách của em rất đẹp.', 'cặp sách', 'cap_sach'),
  S('thien_nhien', 'Bầu trời đêm có nhiều ngôi sao.', 'ngôi sao', 'ngoi_sao'),
  S('thien_nhien', 'Sóng biển vỗ rì rào bên bờ cát.', 'sóng biển', 'song_bien'),
  S('gia_dinh', 'Mẹ mua cho em đôi giày mới.', 'đôi giày', 'doi_giay'),
  S('do_dung_bep', 'Trên bàn có cái bát và đôi đũa.', 'cái bát', 'cai_bat'),
  S('thien_nhien', 'Ông trồng cây xanh trước sân.', 'cây xanh', 'cay_xanh'),
  S('tro_choi', 'Bé thổi bóng bay thật to.', 'bóng bay', 'bong_bay'),
  S('dong_vat', 'Con rùa bò chậm chạp trên cỏ.', 'con rùa', 'con_rua'),
  S('tro_choi', 'Chị em chơi nhảy dây ở sân.', 'nhảy dây'),
  S('rau_cu_qua', 'Con khỉ thích ăn quả chuối.', 'quả chuối', 'chuoi'),
  S('thien_nhien', 'Cầu vồng có bảy sắc màu.', 'cầu vồng', 'cau_vong'),
  S('tro_choi', 'Tàu hỏa chạy trên đường ray.', 'tàu hỏa', 'tau_hoa'),
  S('tro_choi', 'Chiếc máy bay lượn trên bầu trời.', 'máy bay', 'may_bay'),
  S('thien_nhien', 'Ngọn lửa hồng sưởi ấm đêm đông.', 'ngọn lửa', 'ngon_lua'),
  S('gia_dinh', 'Bé đội nón lá đi dưới nắng.', 'nón lá', 'non_la'),
  S('gia_dinh', 'Em mặc áo dài đến trường.', 'áo dài', 'ao_dai'),
  S('hoa', 'Hoa sen nở thơm ngát cả ao.', 'hoa sen', 'hoa_sen'),
  S('dong_vat', 'Con trâu đi cày cùng bác nông dân.', 'con trâu', 'con_trau'),
  S('truong_hoc', 'Trống trường vang lên báo giờ vào lớp.', 'trống trường', 'trong_truong'),
  S('gia_dinh', 'Bé vẽ ngôi nhà có mái ngói đỏ.', 'ngôi nhà', 'ngoi_nha'),
  S('hoa', 'Mùa xuân hoa đào nở rộ.', 'hoa đào', 'hoa_dao'),
  S('mon_an', 'Bữa sáng em ăn bánh mì với trứng.', 'bánh mì', 'banh_mi'),
  S('truong_hoc', 'Chuông reo báo giờ ra chơi.', 'chuông', 'cai_chuong'),
];

export interface RebusCompound {
  a: string;
  b: string;
  word: string;
}

/** Hình A + Hình B = từ ghép (tên hai hình ghép lại, bỏ tiếng chỉ loại). */
export const REBUS_COMPOUNDS: readonly RebusCompound[] = [
  { a: 'con_ca', b: 'con_voi', word: 'cá voi' },
  { a: 'con_ca', b: 'con_ngua', word: 'cá ngựa' },
  { a: 'con_tom', b: 'con_cua', word: 'tôm cua' },
  { a: 'mat_trang', b: 'ngoi_sao', word: 'trăng sao' },
  { a: 'chiec_la', b: 'cay_xanh', word: 'lá cây' },
  { a: 'hoa_hong', b: 'chiec_la', word: 'hoa lá' },
  { a: 'hoa_hong', b: 'tao', word: 'hoa quả' },
  { a: 'cai_bat', b: 'doi_dua', word: 'bát đũa' },
  { a: 'cai_noi', b: 'bat_com', word: 'nồi cơm' },
  { a: 'quyen_sach', b: 'quyen_vo', word: 'sách vở' },
  { a: 'doi_mat', b: 'cai_kinh', word: 'mắt kính' },
  { a: 'con_ong', b: 'con_buom', word: 'ong bướm' },
  { a: 'vien_keo', b: 'banh_mi', word: 'kẹo bánh' },
  { a: 'cai_ao', b: 'cai_mu', word: 'áo mũ' },
];

/** Tiếng đơn theo vần (kiểm chứng bằng parseSyllable) dùng cho giỏ phân loại vần. */
export const RHYME_SYLLABLES: Readonly<Record<string, string[]>> = {
  ap: ['tháp', 'đạp', 'rạp', 'sạp', 'cáp'],
  'ăp': ['cặp', 'bắp', 'gặp', 'đắp', 'sắp', 'chắp', 'thắp', 'nắp'],
  'âp': ['tập', 'mập', 'gấp', 'cấp', 'nấp', 'lấp', 'xấp', 'thấp', 'ngập', 'vấp'],
  ot: ['hót', 'nhót', 'bọt', 'lọt', 'mọt', 'sọt', 'rót', 'ngọt'],
  'ôt': ['tốt', 'một', 'cột', 'hột', 'nhốt', 'bột', 'ngột', 'rốt', 'lột', 'chột'],
  ut: ['bút', 'sút', 'nút', 'phút', 'hút', 'rút', 'mút', 'cút'],
  om: ['hòm', 'chòm', 'đom', 'gom', 'bom', 'còm', 'khom', 'xóm', 'tóm', 'nhóm'],
  on: ['con', 'non', 'tròn', 'hòn', 'nón', 'lon', 'ngon', 'thon', 'đòn', 'bon'],
  oi: ['cói', 'nói', 'đói', 'gói', 'mỏi', 'tỏi', 'hỏi', 'soi', 'voi', 'coi', 'chói', 'ngói'],
  am: ['cam', 'tám', 'làm', 'hàm', 'xám', 'ram', 'sam', 'nam', 'cám', 'bám', 'đám', 'chàm'],
  an: ['lan', 'bàn', 'đàn', 'gan', 'san', 'ban', 'nhàn', 'than', 'cán', 'màn', 'tán'],
  at: ['cát', 'bát', 'hát', 'mát', 'rát', 'tát', 'nhạt', 'gạt', 'bạt', 'sạt', 'vạt'],
};

/** Tập từ đã biết (dùng để chắn đáp án gây nhiễu tạo ra từ có nghĩa). */
export const KNOWN_WORDS: ReadonlySet<string> = (() => {
  const s = new Set<string>();
  for (const e of DICTIONARY) {
    s.add(normalizeText(e.word));
    for (const t of extractSyllables(e.word)) s.add(t);
  }
  for (const w of SHORT_SINGLE_WORDS_5) s.add(w.word);
  for (const w of [...SAME_RHYME_PAIRS, ...REDUPLICATIVES]) {
    s.add(normalizeText(w));
    for (const t of extractSyllables(w)) s.add(t);
  }
  for (const it of SENTENCE_BANK) for (const t of extractSyllables(it.text)) s.add(t);
  for (const list of Object.values(RHYME_SYLLABLES)) for (const t of list) s.add(t);
  return s;
})();

/** Toàn bộ tiếng đơn (đã chuẩn hóa) kèm phân tích, dùng cho âm/vần. */
export interface SyllableInfo {
  syl: string;
  onset: string;
  rhymeNoTone: string;
}

export const SYLLABLE_POOL: readonly SyllableInfo[] = (() => {
  const set = new Set<string>();
  for (const e of DICTIONARY) for (const t of extractSyllables(e.word)) set.add(t);
  for (const it of SENTENCE_BANK) for (const t of extractSyllables(it.text)) set.add(t);
  for (const list of Object.values(RHYME_SYLLABLES)) for (const t of list) set.add(t);
  return [...set].map((syl) => {
    const p = parseSyllable(syl);
    return { syl, onset: p.onset, rhymeNoTone: p.rhymeNoTone };
  });
})();

export function rhymeOf(syllable: string): string {
  return parseSyllable(syllable).rhymeNoTone;
}

export function onsetOf(syllable: string): string {
  return parseSyllable(syllable).onset;
}

export function baseOf(s: string): string {
  return stripTone(normalizeText(s));
}

