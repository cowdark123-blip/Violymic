# Báo Cáo Kiểm Toán Chương Trình Toán 1 & Toán 4 (CTGDPT 2018 & Violympic)

- **Phạm vi kiểm toán:** Toàn bộ bộ sinh đề Lớp 1 (`src/generators/*`), Lớp 4 (`src/generators/grade4/*`), lớp định tuyến (`src/generators/index.ts`), 4 mini-game & `MockExamEngine` (`src/games/*`), giao diện câu hỏi / giải thích / bản in A4 (`src/components/*`, `src/visuals/*`) và các trang điều hướng (`src/pages/*`, `src/App.tsx`).
- **Quy mô kiểm chứng thực nghiệm:**
  - **Lớp 1:** 24.000 câu (`allowCarryOver10=false`) + 6.000 câu (`allowCarryOver10=true` ở `quoc_gia`) + 1.440 bộ `MatchingPairs` + 1.440 bộ `SortingGrid` + 200 câu T5 HK1 `number_input` + 120 bộ đề Thi thử HK1 + kiểm tra 101/101 số `numberToVietnamese(0..100)`.
  - **Lớp 4:** 24.000 câu (`allowDivisibilityRules=true`, `requireSimplifiedFraction=true`) + 6.000 câu T7–T8 (`allowDivisibilityRules=false`) + 180 bộ `MatchingPairs` + 180 bộ `SortingGrid` + 6.000 câu các chế độ chơi (`allowDivisibilityRules=false`) + 3.000 câu kiểm rò rỉ HK1 + kiểm tra `createMistakeQuestionFromPair4` và 26 mốc biên `numberToVietnameseLarge`.
  - **Kiểm tra tĩnh toàn luồng:** 13 tệp định tuyến, game, trang và bản in A4 (không chỉnh sửa mã nguồn/test hiện có).
- **Tổng hợp phát hiện (đã khử trùng lặp):** **9 BLOCKER**, **14 HIGH**, **11 MINOR**.

---

## 1. Bảng ma trận tuân thủ tổng quan (Lớp 1 & Lớp 4)

### 1.1. Toán Lớp 1 — CTGDPT 2018 & Violympic

| Chuyên đề / Chế độ | Phạm vi HK1 (0–10) | Phạm vi HK2 (đến 100) | Mở rộng Violympic | Trạng thái tuân thủ | Nguyên nhân chính (số liệu thực nghiệm) |
|---|---|---|---|---|---|
| **CĐ 1:** Số học & Cấu tạo số (`topic1Numbers.ts`) | Số 0–10, đếm, tách-gộp | Số đến 100, chục–đơn vị | Ghép thẻ số có chữ số 0 | **LỆCH HỌC KỲ** | 20,0% câu HK1 có phương án nhiễu >10; 12,2% T1 HK1 in chữ số 11–20 & lời giải "hàng chục/đơn vị"; `genTensOnes` tràn 21–29 vào `truong` |
| **CĐ 2:** Tính toán & Điền số (`topic2Arithmetic.ts`) | `+`/`-` phạm vi 10 | `+`/`-` không nhớ đến 100 | `allowCarryOver10` (`quoc_gia`) | **CÓ NHỚ / SAI PHẠM VI** + **LỆCH HỌC KỲ** + **VƯỢT CẤP** | `10 - b` viết `0 - b = -b` trong 3,6% `t2_sub`; `allowCarryOver10=true` rò 40,0% vào HK1 `quoc_gia`; quy tắc Lớp 2 (`số trừ/hiệu`) chiếm 21,7%; 10,1% nhiễu HK1 >10 |
| **CĐ 3:** So sánh & Sắp xếp (`topic3Comparison.ts`) | So sánh biểu thức ≤10 | So sánh biểu thức ≤100 | Bất đẳng thức 2 vế | **ĐẠT** | 0% rò HK1, 0% có nhớ, 0% vượt cấp (chỉ có 29,0% dùng từ "vế trái/vế phải" ở mức MINOR) |
| **CĐ 4:** Hình học & Khối 3D (`topic4Geometry.ts`) | Hình phẳng, khối lập phương/hộp | Đếm hình ghép, khối 3D | Lưới ô vuông, khối 3D che khuất | **CÓ NHỚ / SAI PHẠM VI** + **VƯỢT CẤP** | 35,8% `t4_cube` (`hk2+all tinh/quoc_gia`) cộng tổng tầng có nhớ qua 10; 26,0% dùng ký hiệu `×` & tổ hợp; 3,3% nhiễu HK1 >10 |
| **CĐ 5:** Đo lường & Thời gian (`topic5MeasurementTime.ts`) | Chỉ cân/so sánh trực quan | Thước `cm`, giờ đúng, thứ ngày | Thước lệch vạch 0, giờ hơn/kém | **LỆCH HỌC KỲ** + **CÓ NHỚ / SAI PHẠM VI** | 81,2% MC & 100% `number_input` HK1 rò `cm`/thước/đồng hồ/thứ ngày; 13,3% `t5_clk2` cộng/trừ qua 10; 4 mẫu MC gây lỗi lặp đôi đơn vị (`7 cm cm`) |
| **CĐ 6:** Toán lời văn (`topic6WordProblems.ts`) | Thêm/bớt phạm vi 10 | Nhiều hơn/ít hơn đến 100 | Xếp hàng, hiệu số tuổi | **LỆCH HỌC KỲ** | Toán cốt lõi sạch 100%, nhưng 27,8% câu MC HK1 chứa phương án nhiễu >10 |
| **CĐ 7:** Quy luật & IQ (`topic7PatternsIQ.ts`) | Dãy số/hình đơn giản | Dãy số, tháp cộng | Khác loại, suy luận 3 bạn | **VƯỢT CẤP** + **LỆCH HỌC KỲ** | 10,4% T7 HK1 dùng "số chẵn/số lẻ" & "chia đều" (Lớp 2+); 6,6% nhiễu HK1 >10; `step=5` fallback ~35% `t7_seq` HK2 |
| **CĐ 8:** Chống bẫy đề thi (`topic8AntiTrap.ts`) | Bẫy phủ định, xếp hàng, tuổi ≤10 | Đầy đủ bẫy Lớp 1 | Tổng hợp bẫy Violympic | **LỆCH HỌC KỲ** | 15,1% câu HK1 rò thước `cm` (lan 8,3%–17,5% sang đề thi thử HK1); 14,6% nhiễu HK1 >10 |
| **MatchingPairs** (`gameGenerators.ts`) | Phép tính/đếm/chữ 1–10 | Thêm đồng hồ giờ đúng | Biểu thức ↔ biểu thức | **ĐẠT** *(lỗi UI/mistake)* | 1.440/1.440 bộ đề toán học sạch 100%, nhưng `MatchingPairsGame.tsx` có race condition 340 ms (BLOCKER) & rò placeholder thẻ hình vào sổ lỗi |
| **SortingGrid** (`gameGenerators.ts`) | Sắp xếp số/biểu thức 0–10 | Đến 99 & độ dài `cm` | Lưới 12–16 ô, đảo chiều | **LỆCH HỌC KỲ** | 479/480 (99,8%) bộ HK1 rò số 11–19 và từ ghép hàng chục (HK2/`all`: 960/960 sạch) |

### 1.2. Toán Lớp 4 — CTGDPT 2018 & Violympic

| Chuyên đề / Chế độ | Phạm vi HK1 (Lớp triệu, `×/:` 1 chữ số) | Phạm vi HK2 (Phân số, `×/:` 2 chữ số) | Mở rộng Violympic | Trạng thái tuân thủ | Nguyên nhân chính (số liệu thực nghiệm) |
|---|---|---|---|---|---|
| **CĐ 1:** Số tự nhiên & Lớp triệu (`topic1BigNumbers.ts`) | Đến lớp triệu (`< 10^9`), làm tròn | Ôn tập tổng hợp | Ghép số có chữ số 0 | **ĐẠT** | Sạch 100% tới 999 999 999, `numberToVietnameseLarge` chuẩn `"linh"`, 0 câu mơ hồ |
| **CĐ 2:** Bốn phép tính & Biểu thức (`topic2Arithmetic4.ts`) | `+`/`-`, `×/:` 1 chữ số, `×/: 10, 100, 1000` | `×/:` số có 2 chữ số, chia có dư | Tính nhanh phân phối, tìm `x` | **LỆCH HỌC KỲ** | Không kiểm `options.semester`: rò 15,1% chia 2 chữ số (kể cả 9,2% ở `truong`) và 18,1% nhân 2 chữ số vào HK1 |
| **CĐ 3:** Phân số (`topic3Fractions4.ts`) | *(Không có trong HK1)* | Nhận biết, rút gọn, quy đồng, so sánh, 4 phép tính | Phần bù tới 1, phần còn lại | **LỆCH HỌC KỲ** + **VƯỢT CẤP** | 100% câu T3 vẫn chạy ở HK1; 17,35% HK2+All dùng "ước chung lớn nhất" (Lớp 6); 100% câu `+`/`-` khác mẫu bỏ bước quy đồng |
| **CĐ 4:** Hình học & Góc (`topic4Geometry4.ts`) | Góc nhọn/vuông/tù/bẹt, thước đo góc, `//`, `⊥` | Nhận biết hình bình hành/thoi, CV–DT HCN/HV | Diện tích hình bình hành, thoi, chữ L, đếm lưới | **LỆCH HỌC KỲ** + **VƯỢT CẤP** | 8,2% HK1 có nhân 2 chữ số × 2 chữ số; 13,4% câu `truong` HK2+All ra công thức DT bình hành/thoi/chữ L; 6,1% gọi "Hình thang vuông" (Lớp 5) |
| **CĐ 5:** Đo lường, Thế kỉ & Biểu đồ (`topic5MeasureStats4.ts`) | Yến–tạ–tấn, giây–thế kỉ, biểu đồ cột | `dm²`, `m²`, `mm²`, xác suất | Bẫy năm tròn trăm, đổi diện tích ×100 | **SAI PHẠM VI** *(HIGH/MINOR)* | 10,5% câu MC dư đơn vị sau `"bằng:"` (`bằng: kg`); 9,1% dùng từ `"phần trăm"` cho thế kỉ; 9,0% HK1 có `1/4 giờ` (mức ôn Lớp 3 chấp nhận được) |
| **CĐ 6:** Toán lời văn (`topic6WordProblems4.ts`) | Tổng–Hiệu, Trung bình cộng, Rút về đơn vị | Phân số của số, ẩn tổng/ẩn hiệu | Nửa chu vi, chuyển `k` vật (`2k`), vượt TBC | **LỆCH HỌC KỲ** + **BUG** | 10,9% HK1 nhân 2 chữ số × 2 chữ số; 3,82% T6 (`huyen+`) in nguyên chuỗi `${k}` chưa nội suy trong `hintText` |
| **CĐ 7:** Quy luật & Số học IQ (`topic7PatternsIQ4.ts`) | Dãy số, logic cơ bản | Bài toán mở rộng | Dãy Gauss, trang sách, trồng cây, dấu hiệu chia hết | **LỆCH HỌC KỲ** + **VƯỢT CẤP** | 5,1% HK1 dùng nhân 2 chữ số trong tổng Gauss; các bài bồi dưỡng (chia hết, trang sách, trồng cây, chữ số tận cùng, Gauss) không khóa ở `truong`; `allowDivisibilityRules=false` chặn sạch 100% |
| **CĐ 8:** Chống bẫy Lớp 4 (`topic8AntiTrap4.ts`) | Bẫy thế kỉ, thứ tự phép tính, nửa chu vi | Toàn bộ 10 bẫy Lớp 4 | Tổng hợp bẫy Violympic | **LỆCH HỌC KỲ** + **VƯỢT CẤP** | Rò 7,6% so sánh phân số (`genCompareSameNumTrap4`), 6,0% chia 2 chữ số và 6,8% nhân 2 chữ số vào HK1; kế thừa lỗi từ T3/T5/T7 |
| **MatchingPairs** (`gameGenerators4.ts`) | Lớp triệu, góc, thế kỉ, đổi khối lượng/thời gian | Thêm phân số, `m²/dm²` | Phép tính nhanh | **LỆCH HỌC KỲ** + **BUG** | 60,0% bộ HK1 rò hình phân số; 33,3% bộ HK1 có `a × 99 + a`; `createMistakeQuestionFromPair4` sinh nhiễu tương đương `2/4` cho `1/2` (100%) |
| **SortingGrid** (`gameGenerators4.ts`) | Số lớn, khối lượng, thời gian | Thêm phân số, diện tích | 9–16 ô, phân số chưa rút gọn | **ĐẠT** *(lỗi gán chủ đề)* | 180/180 bộ sạch lỗi toán, 0% phân số tổng quát ở HK1 (38,3% HK1 có `1/2 giờ` kiểu Lớp 3), nhưng sổ lỗi & thống kê gán nhầm sang CĐ 3 ("Phân số") |

---

## 2. Danh sách lỗi & bất cập phân loại 3 mức (`BLOCKER`, `HIGH`, `MINOR`)

### 2.1. Mức `BLOCKER` (9 lỗi — cần sửa trước khi phát hành)

#### B1. [Lớp 1] `SortingGrid` rò rỉ số 11–19 và từ ghép hàng chục vào HK1
- **Vị trí:** `src/generators/gameGenerators.ts:275-289` (`generateSortingGrid`)
- **Tỉ lệ gặp trên mẫu:** **479/480 bộ (99,8%)** bộ HK1 (`truong`: 99,2%, max=12; `huyen`/`tinh`: 100%, max=15; `quoc_gia`: 100%, max=19).
- **Ví dụ thật:**
  1. `hk1_truong` (9 ô): chứa `1 + 11` (=12), `10 + 1` (=11).
  2. `hk1_huyen` (12 ô): chứa `15 - 3` (=12), `"Mười ba"` (=13), `"Mười bốn"` (=14), `15`.
  3. `hk1_quoc_gia` (16 ô): chứa `"Mười ba"` (=13), `11`, `"Mười bảy"` (=17), `18`.
- **Lý do lệch CTGDPT 2018:** HK1 Lớp 1 chỉ học phạm vi 0–10. Công thức `effectiveMax = Math.max(baseMax, itemCount + 3)` ép nới trần lên 12–19 để đủ 9–16 giá trị phân biệt.
- **Cách sửa tối thiểu:** Khi `semester === 'hk1'`, cố định `itemCount = 9` (`gridCols = 3`), `minVal = 0`, `effectiveMax = 10` (có đúng 11 số nguyên 0..10 để chọn 9 ô phân biệt).

#### B2. [Lớp 1] Chuyên đề 5 bỏ qua `semester === 'hk1'`, rò rỉ `cm`, thước kẻ, đồng hồ (1–12 giờ) và thứ ngày
- **Vị trí:** `src/generators/topic5MeasurementTime.ts:442-464` (`generateTopic5Question`)
- **Tỉ lệ gặp trên mẫu:** **812/1.000 (81,2%)** câu T5 HK1 trắc nghiệm (`cm`/thước 39,1%, đồng hồ 23,0%, thứ ngày 19,1%) và **200/200 (100%)** câu T5 HK1 `number_input`.
- **Ví dụ thật:**
  1. `T5_hk1_truong` (`t5_cm_99f_8eb5q`): `"Kết quả đúng của phép tính 2 cm + 7 cm là:"` → `"9 cm"`.
  2. `T5_hk1_huyen` (`t5_clk2_9gg_5avzd`): `"Đồng hồ bên dưới chỉ mấy giờ hiện tại? Hỏi 1 giờ nữa đồng hồ chỉ mấy giờ?"` → `"11 giờ"` (vừa rò đồng hồ vừa vượt 10).
  3. `T5_hk1_tinh` (`t5_ruler_mc_9nb_5g3kk`): `"Quan sát thước kẻ bên dưới. Hỏi chiếc bút chì dài bao nhiêu xăng-ti-mét?"` (`startCm=2, endCm=6`) → `"4 cm"`.
- **Lý do lệch CTGDPT 2018:** Đơn vị `cm`, đo thước kẻ, xem giờ đúng và các ngày trong tuần thuộc **HK2** Lớp 1; HK1 chỉ so sánh nặng/nhẹ, dài/ngắn trực quan.
- **Cách sửa tối thiểu:** Chặn `genRulerQuestion`, `genCmArithmetic`, `genClockQuestion`, `genWeekdayQuestion` khi `semester === 'hk1'` (chỉ giữ cân thăng bằng / so sánh trực quan ở HK1).

#### B3. [Lớp 1] Chuyên đề 8 rò rỉ câu đo thước `cm` vào HK1 và lan sang mọi bộ đề Thi thử HK1
- **Vị trí:** `src/generators/topic8AntiTrap.ts:227,234` (`generateTopic8Question`)
- **Tỉ lệ gặp trên mẫu:** **151/1.000 (15,1%)** câu T8 HK1; lan sang **21/120 (17,5%)** bộ `Adventure` HK1, **16/120 (13,3%)** bộ `Treasure` HK1 và **10/120 (8,3%)** bộ `MixedFinal` HK1.
- **Ví dụ thật:**
  1. `T8_hk1_truong` (`t5_ruler_mc_g7f_n7fy`): `"Quan sát thước kẻ bên dưới. Hỏi dải ruy băng dài bao nhiêu xăng-ti-mét?"` (`startCm=3, endCm=10`) → `"7 cm"`.
  2. `HK1 Treasure truong` (`t5_ruler_is4_6q80r`): `"Quan sát thước kẻ bên dưới. Hỏi chiếc bút chì dài bao nhiêu cm?"` → `"6"`.
- **Lý do lệch CTGDPT 2018:** Đo độ dài bằng `cm` là nội dung HK2, nhưng Topic 8 được gọi trong tất cả bộ đề HK1.
- **Cách sửa tối thiểu:** Đưa `() => retag(genRulerQuestion(r, options, asInput, true))` vào trong nhánh `if (semester !== 'hk1')`.

#### B4. [Lớp 1] Phép trừ `10 - b` sinh số nguyên âm (`0 - b = -b`) trong lời giải + lỗ hổng validator
- **Vị trí:** `src/generators/topic2Arithmetic.ts:88-99` (`genBasicArithmetic`) & `src/generators/validators.ts:340-349` (`validateQuestion`)
- **Tỉ lệ gặp trên mẫu:** **9/3.000 (0,30%)** toàn T2 (0,8% T2 HK1; **13/357 = 3,6%** riêng `t2_sub`).
- **Ví dụ thật:**
  1. `T2_hk1_truong` (`t2_sub_2c6_52e4g`): `"Tính: 10 - 5 = ?"` → `"5"`, Lời giải: `["Trừ hàng đơn vị: 0 - 5 = -5.", "Trừ hàng chục: 1 - 0 = 1.", "Vậy 10 - 5 = 5."]`.
  2. `T2_hk1_huyen` (`t2_sub_2ls_9jouo`): `"Tính: 10 - 1 = ?"` → `"9"`, Lời giải: `["Trừ hàng đơn vị: 0 - 1 = -1.", "Trừ hàng chục: 1 - 0 = 1.", "Vậy 10 - 1 = 9."]`.
- **Lý do lệch CTGDPT 2018 / lỗi toán học:** Nhánh tách chục–đơn vị dùng điều kiện `a >= 10` nên kích hoạt cho `a === 10`, sinh số âm `-1..-9` (Lớp 6) và phép tách sai về bản chất toán học; đồng thời `validateQuestion` ghi chú có kiểm tra lời giải nhưng thực tế chưa gọi `validateArithmeticText` cho `q.kidExplanationSteps`.
- **Cách sửa tối thiểu:** Đổi `a >= 10` thành `a > 10` tại dòng 89 và 99 của `topic2Arithmetic.ts`; bổ sung vòng lặp kiểm tra `validateArithmeticText` trên `q.kidExplanationSteps` trong `validators.ts`.

#### B5. [Lớp 1] Cờ `allowCarryOver10=true` ở cấp `quoc_gia` rò phép tính qua 10 (11–18) vào HK1
- **Vị trí:** `src/generators/helpers.ts:62-64` (`canUseCarryOver10`) & `src/generators/topic2Arithmetic.ts:497`
- **Tỉ lệ gặp trên mẫu:** **100/250 (40,0%)** câu `T2_hk1_quoc_gia` khi bật `allowCarryOver10=true`.
- **Ví dụ thật:**
  1. `T2_hk1_quoc_gia` (`t2_borrow_j3j_2x0gs`): `"Tính nhẩm (nâng cao): 17 - 9 = ?"` → `"8"`.
  2. `T2_hk1_quoc_gia` (`t2_borrow_j3l_5foy3`): `"Tính nhẩm (nâng cao): 14 - 8 = ?"` → `"6"`.
- **Lý do lệch CTGDPT 2018:** `canUseCarryOver10` không kiểm tra `options.semester !== 'hk1'`, làm vỡ trần 0–10 của HK1.
- **Cách sửa tối thiểu:** Sửa `canUseCarryOver10` thành `options.semester !== 'hk1' && options.level === 'quoc_gia' && options.allowCarryOver10 === true`.

#### B6. [Lớp 4] Phân số (chương trình HK2) rò rỉ vào HK1 tại Chuyên đề 3, Chuyên đề 8, `MatchingPairs` và các chế độ chơi
- **Vị trí:**
  - `src/generators/grade4/topic3Fractions4.ts:624-704` (`generateTopic3Grade4`)
  - `src/generators/grade4/topic8AntiTrap4.ts:88` (`generateTopic8Grade4`)
  - `src/generators/grade4/gameGenerators4.ts:126-148` (`buildMatchingCandidatePool4`)
- **Tỉ lệ gặp trên mẫu:** T3 HK1: **1.000/1.000 (100%)**; T8 HK1: **76/1.000 (7,6%)**; `MatchingPairs` HK1: **36/60 bộ (60,0%)**; qua T8 lan sang HK1 `MixedFinal` (**7/600 = 1,17%**), `Adventure` (**4/600 = 0,67%**), `Worksheet` (**3/600 = 0,50%**), `Practice` (**2/600 = 0,33%**).
- **Ví dụ thật:**
  1. `[T3|hk1|truong]`: `"Tính và rút gọn kết quả về dạng tối giản: 7/8 + 6/8 = ?"` → `"13/8"`.
  2. `[T8|hk1|truong]`: `"Điền dấu thích hợp vào chỗ chấm: 3/8 ... 3/6"` → `"<"`.
  3. `[Matching|hk1|truong]`: Cặp thẻ `"Hình phân số (1)"` (SVG `fraction_model`) ↔ `"4/5"`.
- **Lý do lệch CTGDPT 2018:** Phân số là trọng tâm **HK2** Lớp 4 (`TOPIC_META_GRADE_4[3].semesterSupport = ['hk2', 'all']`). *(Ghi chú: các mốc thời gian đơn vị `1/2 giờ`, `1/4 ngày` ở T5/Sorting HK1 thuộc kiến thức "một phần mấy" đã học từ Lớp 3 nên tách riêng.)*
- **Cách sửa tối thiểu:** Đưa `genCompareSameNumTrap4` vào trong `if (!isHk1)` ở `topic8AntiTrap4.ts`; bọc mục 2 (`Fraction visual <-> Fraction`) bằng `if (semester !== 'hk1')` ở `gameGenerators4.ts:126`; chặn/cảnh báo Topic 3 khi `semester === 'hk1'` ở cả generator và UI.

#### B7. [Lớp 4] Phép nhân/chia cho số có 2 chữ số (chương trình HK2) rò rỉ vào HK1
- **Vị trí:** `src/generators/grade4/topic2Arithmetic4.ts` (không kiểm `options.semester` ở `:177, :187, :289-310, :352, :405, :452, :460`), `topic4Geometry4.ts:351,424,477`, `topic6WordProblems4.ts:25,378`, `topic7PatternsIQ4.ts:26-57`, `topic8AntiTrap4.ts:57-91`, `gameGenerators4.ts:253-259`.
- **Tỉ lệ gặp trên mẫu HK1 (mỗi chuyên đề 1.000 câu):**
  - T2 HK1: **15,1%** chia 2 chữ số (riêng `truong` 9,2% ở bài toán xe khách) + **18,1%** nhân 2 chữ số.
  - T8 HK1: **6,0%** chia 2 chữ số + **6,8%** nhân 2 chữ số.
  - T4 HK1: **8,2%**; T6 HK1: **10,9%**; T7 HK1: **5,1%** (tổng Gauss); `MatchingPairs` HK1: **20/60 bộ (33,3%)** chứa `a × 99 + a`.
- **Ví dụ thật:**
  1. `[T2|hk1|truong]`: `"Trường tổ chức cho 257 học sinh đi tham quan. Mỗi xe ô tô chở được tối đa 28 học sinh. Hỏi cần ÍT NHẤT bao nhiêu xe..."` (`257 : 28 = 9 dư 5`) → `"10"`.
  2. `[T2|hk1|huyen]`: `"Số dư của phép chia 828 : 16 là:"` (`828 = 16 × 51 + 12`) → `"12"`.
  3. `[T4|hk1|truong]`: `"Tính diện tích hình vuông có cạnh dài 25 cm."` (`25 × 25 = 625`) → `"625 cm²"`.
- **Lý do lệch CTGDPT 2018:** HK1 Lớp 4 chỉ thực hiện nhân/chia với số có **1 chữ số** và nhân/chia nhẩm với 10, 100, 1 000; nhân/chia cho số có 2 chữ số học ở **HK2**.
- **Cách sửa tối thiểu:** Khi `semester === 'hk1'`, giới hạn số chia và ít nhất một thừa số ≤ 9 (hoặc 10/100/1 000): `capRange: [4, 9]`, `genFindX`/`genDivisionRemainderTrap4` `a, b <= 9`, hình vuông `a <= 9`, `genUnitaryMethod` `c <= 9`, và chỉ bật `mul99`/`mul101`/`askArea` 2×2 chữ số khi `semester !== 'hk1'`.

#### B8. [Chung — Game Engine] Race condition 340 ms trong `MatchingPairsGame` làm hỏng bảng thẻ & cộng điểm trùng
- **Vị trí:** `src/games/MatchingPairsGame.tsx:113-160` (`handleCardClick`)
- **Truy vết thực thi:** `handleCardClick` kiểm tra `matchedPairIds.has(card.pairId)` và `wrongCardIds !== null`, nhưng **không chặn khi `justMatchedPairId !== null`**. Do `setMatchedPairIds(nextMatched)` bị trì hoãn 340 ms trong `scheduleTimeout`, nếu học sinh bấm nhanh trong 340 ms sau khi ghép đúng Cặp A:
  1. Bấm lại chính 2 thẻ Cặp A → được **cộng điểm 2 lần** cho cùng 1 cặp.
  2. Ghép ngay Cặp B ở `t = 150 ms` → `nextMatched` chụp closure `matchedPairIds` cũ (chưa có Cặp A) → tới `t = 490 ms`, Cặp B ghi đè `matchedPairIds` khiến **Cặp A hiện lại trên bàn chơi** trong khi điểm vẫn giữ nguyên.
- **Lý do lỗi kỹ thuật:** Làm sai lệch điểm số bài thi 100 điểm và gây lỗi trạng thái ngay trong Phòng Thi Thử Vòng 1.
- **Cách sửa tối thiểu:** Chặn `if (justMatchedPairId !== null) return;` ở đầu `handleCardClick` (hoặc cập nhật bằng functional state updater `setMatchedPairIds(prev => new Set(prev).add(card.pairId))` kèm chặn `card.pairId === justMatchedPairId`).

#### B9. [Lớp 4 — Sổ lỗi sai] `createMistakeQuestionFromPair4` sinh phương án nhiễu `"2/4"` tương đương đáp án `"1/2"`
- **Vị trí:** `src/generators/grade4/gameGenerators4.ts:825-838` (`createMistakeQuestionFromPair4`)
- **Tỉ lệ gặp trên mẫu:** **15/15 (100%)** cặp `"1/2"` khi `wrongCardDisplay` bị loại/trống.
- **Ví dụ thật:**
  1. Cặp `"5/10 ↔ 1/2"` → `"Chọn đáp án có giá trị BẰNG với \"5/10\":"` | `correctAnswer`: `"1/2"` | `options`: `["1/3", "2/2", "1/2", "2/4"]` (cả `"1/2"` và `"2/4"` đều đúng, nhưng chọn `"2/4"` bị chấm sai).
  2. Cặp `"3/6 ↔ 1/2"` → `options`: `["1/3", "2/4", "1/2", "2/2"]`.
- **Lý do lỗi toán học:** Công thức `${n + 1}/${d + 2}` với `1/2` ra `2/4`; `buildStringOptions4` chỉ khử trùng theo chuỗi chứ không so sánh bằng `compareFrac`.
- **Cách sửa tối thiểu:** Dùng `buildFractionOptions4(rng, simplify({ num: n, den: d }), ...)` cho nhánh phân số trong `createMistakeQuestionFromPair4`.

---

### 2.2. Mức `HIGH` (14 lỗi — ảnh hưởng mạnh tới chuẩn CTGDPT 2018, phân tích hoặc trải nghiệm)

#### H1. [Lớp 1] Phép cộng có nhớ qua 10 ẩn trong lời giải đếm khối lập phương 3D (`genCubes3D`)
- **Vị trí:** `src/generators/topic4Geometry.ts:404-490` (`generateValidCubes3DHeights`, `genCubes3D`)
- **Tỉ lệ gặp:** **47/1.000 (4,7%)** T4 `hk2+all tinh/quoc_gia`; **54/151 (35,8%)** riêng `t4_cube` ở cụm này (dù `allowCarryOver10=false`).
- **Ví dụ thật:**
  1. `T4_hk2_tinh` (`[[3,2,2],[3,1,1],[1,1,0]]`): `"Cộng tất cả các tầng lại: 8 + 4 + 2 = 14 khối."` (`8 + 4 = 12` có nhớ).
  2. `T4_all_quoc_gia` (`t4_cube_kpb_rd5n`): `"Cộng tất cả các tầng lại: 9 + 6 + 3 = 18 khối."` (`9 + 6 = 15` có nhớ).
- **Lý do lệch CTGDPT 2018:** Vi phạm nguyên tắc không nhớ của Toán 1 khi `allowCarryOver10=false`.
- **Cách sửa tối thiểu:** Lọc ma trận `heights` sao cho mọi tổng cộng dồn từng tầng thỏa `isNoCarryAdd` khi `!allowCarryOver10`.

#### H2. [Lớp 1] Phép cộng/trừ qua 10 ẩn trong câu đồng hồ lệch giờ (`genClockQuestion`)
- **Vị trí:** `src/generators/topic5MeasurementTime.ts:335-366` (`genClockQuestion`)
- **Tỉ lệ gặp:** **29/3.000 (0,97%)** toàn T5; **35/263 (13,3%)** riêng `t5_clk2`.
- **Ví dụ thật:**
  1. `T5_hk1_huyen`: `"2 giờ nữa ta cộng thêm: 9 + 2 = 11 giờ."` (cộng có nhớ).
  2. `T5_all_quoc_gia`: `"2 giờ trước ta trừ đi: 11 - 2 = 9 giờ."` (trừ có nhớ).
- **Lý do lệch CTGDPT 2018:** Các phép `8+3`, `9+2`, `11-2`, `12-3` vượt chuẩn cộng/trừ không nhớ Lớp 1.
- **Cách sửa tối thiểu:** Ràng buộc `isNoCarryAdd(hour, delta)` / `isNoBorrowSub(hour, delta)` khi `!canUseCarryOver10(options)`.

#### H3. [Lớp 1] Khái niệm vượt cấp ("số chẵn / số lẻ", "chia đều") ở Chuyên đề 7 HK1
- **Vị trí:** `src/generators/topic7PatternsIQ.ts:357-368` (`genOddOneOut`)
- **Tỉ lệ gặp:** **104/1.000 (10,4%)** T7 HK1 (9,2%–11,2% đều 4 cấp độ).
- **Ví dụ thật:**
  1. `T7_hk1_truong` (`t7_odd_dwj_8xfjo`): `"Số nào KHÁC LOẠI với các số còn lại? (2, 4, 6, 7)"` → `"7"`, Lời giải: `"Các số 2, 4, 6 đều là số chẵn (chia đều được thành 2 phần bằng nhau). Riêng số 7 là số lẻ..."`.
- **Lý do lệch CTGDPT 2018:** Phép chia ("chia đều") học từ Lớp 2; khái niệm số chẵn/số lẻ thuộc Lớp 2+/4.
- **Cách sửa tối thiểu:** Thay bằng câu tìm hình khác loại theo đặc điểm trực quan (ví dụ 3 hình có cạnh thẳng vs 1 hình tròn).

#### H4. [Lớp 1] Phương án nhiễu trắc nghiệm HK1 > 10 ở 7/8 chuyên đề + lời giải hàng chục/đơn vị ở T1 HK1
- **Vị trí:** `topic1Numbers.ts:55,180,206-209,233,298`; `topic2Arithmetic.ts:57,86,315,342,372`; `topic4Geometry.ts:154,199,344,483`; `topic6WordProblems.ts:46-281`; `topic7PatternsIQ.ts:116`; `topic8AntiTrap.ts:138`.
- **Tỉ lệ gặp:** **1.020/8.000 (12,75%)** câu HK1 có đáp án nhiễu > 10 (T6 27,8%, T1 20,0%, T5 19,6%, T8 14,6%, T2 10,1%, T7 6,6%, T4 3,3%); **122/1.000 (12,2%)** T1 HK1 in chữ số 11–20 & hướng dẫn "đọc chậm từng hàng chục rồi đến hàng đơn vị" trên số 1 chữ số.
- **Ví dụ thật:**
  1. `T1_hk1_truong` (`t1_read_5_5gy99`): `"Số 5 được đọc là gì?"` | Options: `["Năm", "Mười lăm", "Sáu", "Bốn"]` | Step: `"Bé đọc chậm từng hàng chục rồi đến hàng đơn vị nhé."`.
  2. `T6_hk1_truong` (`t6_more_bkr_8a6fq`): `6 + 4 = 10` | Options: `["2", "10", "9", "11"]`.
- **Lý do lệch CTGDPT 2018:** Học sinh HK1 chưa học các số 11–20 và cấu tạo hàng chục – đơn vị.
- **Cách sửa tối thiểu:** Chặn `maxVal = 10` cho `buildNumericOptions` và danh sách nhiễu khi `semester === 'hk1'`; chỉ hiện bước "hàng chục/đơn vị" khi `n >= 10`.

#### H5. [Lớp 1] Quy tắc đại số Lớp 2 ở CĐ 2 & ký hiệu nhân `×` / đếm tổ hợp ở CĐ 4
- **Vị trí:** `src/generators/topic2Arithmetic.ts:317,344,375` (`genMissingNumber`); `src/generators/topic4Geometry.ts:262,272,292-293,328,348` (`genGridSquares`, `genGridRectangles`)
- **Tỉ lệ gặp:** **652/3.000 (21,7%)** T2 dùng quy tắc thành phần phép tính (33,6%–39,6% ngay ở `truong`); **780/3.000 (26,0%)** T4 dùng `1×1`, `2×2`, `2×3`.
- **Ví dụ thật:**
  1. `T2_hk1_truong` (`t2_miss2_2bl_96tqv`): `"8 - ? = 2"` → Step: `"Muốn tìm số trừ, ta lấy số bị trừ trừ đi hiệu."`.
  2. `T4_hk1_truong` (`t4_gsq_6y9_w0sh`): `"Đếm các hình vuông nhỏ (1×1): có 4 hình vuông... (2×2): có 1 hình vuông."`; `t4_grect` giải thích 18 hình chữ nhật bằng `"3 cách chọn chiều cao và 6 cách chọn chiều rộng"`.
- **Lý do lệch CTGDPT 2018:** Tên thành phần phép tính (`số bị trừ`, `số trừ`, `hiệu`) và phép nhân `×` học từ Lớp 2.
- **Cách sửa tối thiểu:** Đổi lời giải `genMissingNumber` sang tách-gộp / đếm thêm–bớt; đổi `1×1`/`2×2` sang `"1 ô đơn"` / `"ghép 4 ô"` và liệt kê cộng từng nhóm hình chữ nhật cụ thể.

#### H6. [Lớp 4] Chuyên đề mở rộng / đã bỏ khỏi SGK lõi xuất hiện không kiểm soát ở Cấp Trường (`truong`)
- **Vị trí:** `src/generators/grade4/topic4Geometry4.ts:416` (`genShapesArea`); `src/generators/grade4/topic7PatternsIQ4.ts:646-673` (`generateTopic7Grade4`); `src/generators/grade4/topic8AntiTrap4.ts:57-105`.
- **Tỉ lệ gặp tại `truong`:**
  - T4 `truong` (HK2+All, n=500): DT hình thoi **5,2%**, DT hình bình hành **4,0%**, chữ L **4,2%** → tổng **13,4%**.
  - T7 `truong` (n=750): Chữ số tận cùng **22,9%**, Dấu hiệu chia hết **20,5%**, Đánh số trang **19,7%**, Trồng cây **19,2%**, Dãy số nth/count **13,1%**, Tổng Gauss **4,5%**. Ngoài ra nhánh `forceAnswerType === 'number_with_unit'` (dòng 646) bỏ qua khóa `tinh`/`quoc_gia` của bài toán gà–thỏ.
  - T8 `truong` (n=750): Trồng cây **7,9%**, Dấu hiệu chia hết **7,1%**.
- **Ví dụ thật:**
  1. `[T4|hk2|truong]`: `"Tính diện tích hình thoi có độ dài hai đường chéo là 16 cm và 11 cm."` → `"88 cm²"`.
  2. `[T7|hk1|truong]`: `"Tìm chữ số thích hợp thay cho dấu * để số 491* chia hết cho 9."` → `"4"`.
  3. `[T7|hk1|truong]`: `"Tính tổng của dãy số cách đều sau: 6 + 9 + 12 + ... + 39."` → `"270"`.
- **Lý do lệch CTGDPT 2018:** Công thức diện tích hình bình hành/thoi và dấu hiệu chia hết 2/3/5/9 (chuyển lên Lớp 6) đã bỏ khỏi chuẩn lõi SGK Toán 4 CTGDPT 2018; các dạng nâng cao này chỉ phù hợp từ cấp Huyện–Quốc gia (có gắn nhãn mở rộng).
- **Cách sửa tối thiểu:** Khóa diện tích bình hành/thoi/chữ L, chia hết, tổng Gauss, đánh số trang, trồng cây, chữ số tận cùng sang `level !== 'truong'`; áp dụng lại điều kiện `tinh`/`quoc_gia` cho `genLogicPuzzle` ở nhánh `number_with_unit`.

#### H7. [Lớp 4] Chuỗi chưa nội suy `${k}` trong `hintText` bài toán Trung bình cộng
- **Vị trí:** `src/generators/grade4/topic6WordProblems4.ts:365-368` (`genAverageProblem`, nhánh MC `exceed_avg`)
- **Tỉ lệ gặp:** **86/24.000 (0,36%)** toàn bộ L4; **86/2.250 (3,82%)** T6 ở `huyen`/`tinh`/`quoc_gia`.
- **Ví dụ thật:**
  1. `[T6|hk1|huyen]`: `hintText`: `"Tính trung bình cộng của 3 số trước: (36 + 52 + 10) : 2, rồi cộng thêm ${k}."`.
  2. `[T6|hk1|huyen]`: `hintText`: `"Tính trung bình cộng của 3 số trước: (37 + 52 + 7) : 2, rồi cộng thêm ${k}."`.
- **Lý do lỗi kỹ thuật:** `String.prototype.replace('${k}', ...)` chỉ thay thế lần xuất hiện đầu tiên.
- **Cách sửa tối thiểu:** Đổi sang template literal `` `Tính trung bình cộng của 3 số trước: (${a} + ${b} + ${k}) : 2, rồi cộng thêm ${k}.` ``.

#### H8. [Lớp 4] Lỗi dư đơn vị sau chữ `"bằng:"` trong đề trắc nghiệm Chuyên đề 5 & 8
- **Vị trí:** `src/generators/grade4/topic5MeasureStats4.ts:99` (`genAreaUnitTrap4`) & `:231` (`genMixedUnitArithmetic4`)
- **Tỉ lệ gặp:** **408/24.000 (1,70%)** toàn bộ L4 — **315/3.000 (10,50%)** T5 và **93/3.000 (3,10%)** T8.
- **Ví dụ thật:**
  1. `[T5|hk1|truong]`: `"Tính và đổi ra kg: 5 tấn 8 tạ + 500 kg bằng: kg"` → `"6 300 kg"`.
  2. `[T5|hk1|truong]`: `"Tính theo đơn vị phút: 2 giờ 45 phút - 23 phút bằng: phút"` → `"142 phút"`.
  3. `[T5|hk1|truong]`: `"Tính: 1/4 ngày + 14 giờ bằng: giờ"` → `"20 giờ"`.
- **Lý do lỗi kỹ thuật:** `c.prompt.replace('= ...', 'bằng:')` bỏ sót đơn vị đo phía sau `...`.
- **Cách sửa tối thiểu:** Dùng regex `c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:')`.

#### H9. [Lớp 4] Rò thuật ngữ vượt cấp: `"ước chung lớn nhất"` (Lớp 6) và `"Hình thang vuông"` (Lớp 5)
- **Vị trí:** `src/generators/grade4/topic3Fractions4.ts:141,158` (`genSimplifyTrap4`) & `src/generators/grade4/topic4Geometry4.ts:277,295` (`genParallelPerp`)
- **Tỉ lệ gặp:** `"ước chung lớn nhất"`: **489/24.000 (2,04%)** (**17,35%** T3 HK2+All, **7,10%** T8 HK2+All); `"Hình thang vuông"`: **183/24.000 (0,76%)** (**6,10%** T4).
- **Ví dụ thật:**
  1. `[T3|hk2|truong]`: `hintText`: `"Chia cả tử số 4 và mẫu số 6 cho cùng một ước chung lớn nhất."` | Step 1: `"Tìm ước chung lớn nhất của 4 và 6: cả hai cùng chia hết cho 2."`.
  2. `[T4|hk1|truong]`: Step 2: `"Trong hình thang vuông ABCD, cạnh AB và cạnh DC đều vuông góc với AD nên AB song song với DC."`.
- **Lý do lệch CTGDPT 2018:** Lớp 4 rút gọn bằng cách chia tử và mẫu cho cùng một số tự nhiên > 1 (không dạy khái niệm ƯCLN của Lớp 6); hình thang học ở Lớp 5.
- **Cách sửa tối thiểu:** Đổi thành `"số tự nhiên lớn nhất mà cả tử số và mẫu số cùng chia hết"` và `"Hình tứ giác ABCD"`.

#### H10. [UI & Routing] `ParentPage` (Phiếu A4) và `PracticePage` bỏ qua `semesterSupport` khi chọn HK1
- **Vị trí:** `src/pages/ParentPage.tsx:111,205-225,768-788`, `src/pages/PracticePage.tsx:164-215,741-799`, `src/generators/gameGenerators.ts:425-430`, `src/generators/grade4/gameGenerators4.ts:770-776`.
- **Truy vết:** `wsTopics` mặc định là `[1, 2, 3, 4, 5, 6]` (gồm sẵn CĐ 3 Phân số L4 và CĐ 5 Đo lường L1). Khi chọn `wsSemester = 'hk1'`, cả UI lẫn `generateWorksheet`/`generateWorksheet4` đều không lọc `config.topics` theo `TOPIC_META_BY_GRADE[grade][topic].semesterSupport`. Tương tự, lưới 8 chuyên đề và `buildTargetedQuestions` ở `PracticePage` không lọc/gắn nhãn chuyên đề chỉ có ở HK2 (và `buildTargetedQuestions` không truyền `requireSimplifiedFraction`).
- **Lý do lệch CTGDPT 2018:** Phụ huynh bấm tạo phiếu "Học kì 1" với cấu hình mặc định vẫn in ra bài Phân số (L4) hoặc Thước/Giờ (L1).
- **Cách sửa tối thiểu:** Lọc `config.topics` theo `semesterSupport` trong `generateWorksheet`/`generateWorksheet4`; gắn nhãn/vô hiệu hóa hoặc tự bỏ chọn CĐ HK2 khi chọn HK1 tại `ParentPage` và `PracticePage`.

#### H11. [App State] Mini-game chơi lẻ ghi nhận lỗi sai 2 lần (`wrongCount` nhân đôi)
- **Vị trí:** `src/App.tsx:257-305,710-750` (`handleStandaloneMistake` + `handleStandaloneComplete`)
- **Truy vết:** Cả 4 mini-game đều vừa lưu lỗi vào `mistakesRef.current` (trả về qua `outcome.mistakes` lúc `onComplete`), vừa gọi `onMistake?.(q, wrong)` ngay khi sai. `App.tsx` nối cả `onMistake` (`upsertMistake` → `wrongCount = 1`) lẫn vòng lặp `for (const m of outcome.mistakes)` trong `handleStandaloneComplete` (`upsertMistake` lần 2 → `wrongCount = 2`).
- **Tác động:** Mọi lỗi từ mini-game chơi lẻ bị báo `"Nhầm 2 lần"` trong `MistakesPage` và nhân đôi trọng số trong `getTopWeakAreas` ở `ParentPage`.
- **Cách sửa tối thiểu:** Xóa vòng lặp `upsertMistake` trong `handleStandaloneComplete` (giữ `handleStandaloneMistake` để học sinh thoát giữa chừng vẫn không mất lỗi).

#### H12. [Lớp 4 — Sổ lỗi sai & Thống kê] Sắp xếp (`SortingGrid`) Lớp 4 bị gán cứng vào CĐ 3 ("Phân số")
- **Vị trí:** `src/generators/grade4/gameGenerators4.ts:973` (`createMistakeQuestionFromSorting4`) & `src/App.tsx:377-387` (`handleExamComplete`)
- **Truy vết:** `createMistakeQuestionFromSorting4` sao chép `topic: 3` từ Lớp 1 (Lớp 1 CĐ 3 là "So sánh & Sắp xếp", còn Lớp 4 CĐ 3 là **"Phân số"**). `App.tsx:381` cũng cộng điểm đúng vòng `sorting` vào `topicStats[3]`. Kết quả là lỗi sắp xếp số lớn / khối lượng / thời gian ở HK1 Lớp 4 bị gắn thẻ `"Phân số"` và làm sai lệch thống kê 8 chuyên đề.
- **Cách sửa tối thiểu:** Ánh xạ `dimension` → `topic` (`'fraction'->3`, `'mass'|'time'|'area'->5`, `'number'->1`) trong `createMistakeQuestionFromSorting4`; dùng ánh xạ theo `grade` & `semester` trong `App.tsx:377-387`.

#### H13. [Chung — Matching Mistakes] Rò chuỗi placeholder hình vẽ (`"Hình phân số (1)"`, `"Đếm hình (1)"`) vào phương án MCQ & sai kiểu nhiễu đọc số lớn
- **Vị trí:** `src/games/MatchingPairsGame.tsx:162-177`, `src/generators/gameGenerators.ts:471-503`, `src/generators/grade4/gameGenerators4.ts:812-875`
- **Truy vết:**
  1. Khi học sinh ghép nhầm 1 thẻ chữ với 1 thẻ hình (`subVisual`), `card.display` là chuỗi nội bộ (`"Hình phân số (1)"`, `"Hình góc (1)"`, `"Đếm hình (1)"`, `"Đồng hồ"`) bị đẩy thẳng vào mảng `options` MCQ và lời giải (ví dụ `A. 400`, `B. Hình phân số (1)`).
  2. Khi `promptCard` là thẻ hình, lời giải/gợi ý in nguyên văn `"Hình góc (1)"` / `"Đếm hình (1)"`.
  3. Với cặp Lớp 4 `Số lớn ↔ Đọc bằng chữ` (`right = "Ba trăm linh năm nghìn..."`), nhánh `else` (L837-848) sinh 3 phương án nhiễu bằng chữ số (`"306 215"`, `"304 215"`, `"307 215"`), làm lộ ngay đáp án đúng.
- **Cách sửa tối thiểu:** Không đẩy `wrongCardDisplay` vào `options` nếu thẻ sai có `subVisual`; thay `"${promptCard.display}"` bằng `"hình trên"` khi có `subVisual`; bổ sung nhánh sinh nhiễu dạng chữ đọc số trong `createMistakeQuestionFromPair4`.

#### H14. [UI / PrintView / TTS] Lỗi lặp đôi đơn vị (`"7 cm cm"`, `"5 giờ giờ"`) và thiếu đơn vị trên thanh phản hồi `PracticePage`
- **Vị trí:**
  - Nguồn: `src/generators/topic5MeasurementTime.ts:227-242,294-318,337-359,363-384` (4 mẫu MC Lớp 1 gán cả `correctAnswer: "${x} cm"` / `"${h} giờ"` lẫn `unit: 'cm'` / `'giờ'`).
  - Nơi hiển thị: `src/components/PrintView.tsx:212-215`, `src/components/ExplanationModal.tsx:48,71,177-190`, `src/games/MockExamEngine.tsx:480,496,513-516` nối thẳng `${q.correctAnswer} ${q.unit}` → hiện và đọc TTS **`"7 cm cm"`**, **`"5 giờ giờ"`**.
  - Lỗi ngược lại: `src/pages/PracticePage.tsx:591` in ``Đáp án đúng là ${currentQuestion.correctAnswer}`` (bỏ mất `unit` của mọi câu `number_with_unit`, ví dụ `"120"` thay vì `"120 cm²"`); `MockExamEngine.tsx:509` không kèm đơn vị cho `Bé chọn` ở câu `number_with_unit`.
- **Cách sửa tối thiểu:** Viết hàm dùng chung `formatAnswerWithUnit(val, unit)` chỉ nối `unit` khi `!val.trim().endsWith(unit)` (và tách `unit: undefined` cho câu MC đã nhúng sẵn đơn vị trong `topic5MeasurementTime.ts`).

---

### 2.3. Mức `MINOR` (11 lỗi nhỏ / tối ưu trải nghiệm)

1. **M1 [Lớp 1 — `topic7PatternsIQ.ts:40-96`]:** `genArithmeticSequence` với `step = 5` không tạo được dãy 5 số không nhớ → fallback im lặng về `[1,2,3,4,5]` / `[9,7,5,3,1]` (**154/3.000 = 5,1%** T7; 33–38% `t7_seq` HK2/All). *Sửa:* Bỏ `5` khỏi `stepPool` khi `!allowCarryOver10`.
2. **M2 [Lớp 1 — `topic5MeasurementTime.ts:348`]:** Câu hỏi đôi gây nhiễu `"Đồng hồ bên dưới chỉ mấy giờ hiện tại? Hỏi 2 giờ nữa đồng hồ chỉ mấy giờ?"` (**276/3.000 = 9,2%** T5; giờ hiện tại lại là nhiễu). *Sửa:* Đổi thành `"Quan sát đồng hồ bên dưới. Hỏi ${phrase} đồng hồ chỉ mấy giờ?"`.
3. **M3 [Lớp 1 — `topic2Arithmetic.ts`, `topic3Comparison.ts`, `topic1Numbers.ts`, `topic8AntiTrap.ts`]:** Diễn đạt mang văn phong lớp trên (`vế trái / vế phải`, `suy ra ? =`: **4,06%**; `số tự nhiên`, `giá trị biểu thức`: **5,78%**). *Sửa:* Dùng `bên trái / bên phải`, `tìm được`, `số`.
4. **M4 [Lớp 1 — `topic1Numbers.ts:92-95`, `topic8AntiTrap.ts:161`]:** Vượt nhẹ trần cấp độ nội bộ `maxRangeFor` ở HK2 (`genTensOnes` ra 21–29 ở `truong`, 51–59 ở `huyen`; `genZeroTensTrap` chạy ở `truong` tới 80 — vẫn ≤ 100 hợp chuẩn CTGDPT 2018). *Sửa:* Chặn `n <= maxN` và khóa `genZeroTensTrap` sang `level !== 'truong'`.
5. **M5 [Lớp 4 — `topic3Fractions4.ts:486-490`]:** **59/59 (100%)** lời giải `+`/`-` phân số khác mẫu bỏ qua bước quy đồng số liệu cụ thể (không ghi MSC và 2 phân số sau quy đồng). *Sửa:* Tính `msc = lcm(a.den, b.den)` và in tường minh phép quy đồng.
6. **M6 [Lớp 4 — `topic5MeasureStats4.ts:289,367`, `topic3Fractions4.ts:142,499`]:** `genCenturyTrap4` viết `"lấy phần trăm là 19"` (**1,62%**, dễ nhầm `%` → đổi thành `"số trăm"`); `topic3Fractions4` dùng `/` nội dòng `(4 : 2) / (6 : 2)` và in `"Rút gọn tối giản ta được:..."` cả khi đã tối giản (**2,41%**); `genBarChartQuestion` viết `"mỗi nhóm"` kể cả khi trục ngang là lớp (`4A..4D`) hay tuần (`Tuần 1..4`).
7. **M7 [MockExam — `src/games/MockExamEngine.tsx:135,216-231`]:** Khi tắt `enableTimer` (*"không áp lực thời gian"*), đồng hồ đếm ngược bị ẩn nhưng hệ thống vẫn tự nộp bài im lặng khi hết `durationSeconds`, đồng thời gọi `finalizeExam` (chứa side-effect & `setAppState` của `App`) ngay bên trong state updater `setElapsedSeconds`. *Sửa:* Chuyển kiểm tra hết giờ sang `useEffect` và không tự kết thúc bài khi `!enableTimer`.
8. **M8 [NumberPad — `src/components/NumberPad.tsx:148-157`]:** Khi bấm `Mẫu số` rồi để trống và nhấn `Trả lời` (`value = "2/"`), `onChange(num)` chưa kịp re-render trước `onSubmit()` nên `QuestionCard` gửi `"2/"` làm `wrongAnswer` hiển thị `"Bé chọn: 2/"`. *Sửa:* Chuẩn hóa `.replace(/\/$/, '')` tại `QuestionCard.tsx:131`.
9. **M9 [PrintView — `src/visuals/ProtractorAngleVisual.tsx:60`]:** `printMode ? true` ép in thước đo góc cả lên bài toán góc phụ/bù (`splitTotalDegrees: 90 | 180`, `showProtractorDefault: false`). *Sửa:* Dùng `printMode ? Boolean(showProtractorDefault) : ...`.
10. **M10 [Định dạng số lớn — `BarChartVisual.tsx:68`, `RectCompositeVisual.tsx:15`, `PrintView.tsx:212`, `ExplanationModal.tsx:188`, `QuestionCard.tsx:332-343`, `MockExamEngine.tsx:514`]:** 2 visual dùng `toLocaleString('vi-VN')` (dấu chấm `1.000`) thay vì `formatViNumber` (dấu cách `1 000` chuẩn SGK Toán 4), còn bảng đáp án/phản hồi in chuỗi số thô `"12500"` chưa cách nghìn. *Sửa:* Dùng thống nhất `formatViNumber` từ `src/generators/vietnameseNumbers.ts`.
11. **M11 [Tinh chỉnh phụ — `MockExamEngine.tsx:66`, `AdventureClimbGame.tsx:107,181`, `TreasureFillGame.tsx:86,161`, `ParentPage.tsx:65-74`]:** `MockExamEngine` không tôn trọng `settings.highlightKeywords === false` ở `truong`/`huyen`; `AdventureClimbGame` và `TreasureFillGame` chưa `clearTimeout` cho nhịp trễ 240 ms khi unmount; 8 phép tính cổng phụ huynh `GATE_CHALLENGES` (`7 × 8 = 56`, `27 + 38 = 65`) tuy chính xác toán học và có chủ đích nhưng học sinh Lớp 4 dễ giải qua (nên tăng lên nhân 2 chữ số × 2 chữ số khi `activeGrade === 4`).

---

## 3. Thống kê định lượng độ khó (4 cấp độ `truong` → `quoc_gia`)

### 3.1. Lớp 1 (`allowCarryOver10=false`, n = 24.000 câu — 6.000 câu/cấp độ)

| Cấp độ | Số câu (`n`) | Toán hạng Min–Max | Bài nhiều bước (%) | HK2 ≥ 20 (%) | Câu có `trapTag` (%) |
|---|---:|---|---:|---:|---:|
| `truong` | 6.000 | 0 – 70 *(do T8 zero)* | 28,2% (1.689) | 5,6% (112/2.000) | 33,8% (2.030) |
| `huyen` | 6.000 | 0 – 98 | 39,3% (2.360) | 52,4% (1.048/2.000) | 42,3% (2.535) |
| `tinh` | 6.000 | 0 – 100 | 48,7% (2.924) | 48,5% (970/2.000) | 48,0% (2.880) |
| `quoc_gia` | 6.000 | 0 – 100 | 49,4% (2.961) | 47,9% (957/2.000) | 47,7% (2.863) |

- **Nhận xét phân tầng Lớp 1:** Tăng tiến rõ từ `truong` → `huyen` → `tinh`, nhưng khi `allowCarryOver10=false`, đường cong `tinh` và `quoc_gia` gần như trùng nhau (nhiều bước 48,7% vs 49,4%; bẫy 48,0% vs 47,7%; cùng `maxRangeFor=99`). Với `allowCarryOver10=true` ở `quoc_gia` (n = 6.000), tỉ lệ câu qua 10 đạt 42,4% (HK2) / 39,2% (`all`) đều trong phạm vi 20, không số âm — nhưng đang rò 40,0% sang HK1 (xem B5).
- **Các tiêu chí Lớp 1 đã xác minh sạch 0% lỗi:**
  - `validateQuestion`: **24.000/24.000 (100%)** hợp lệ, 0 fallback sai chuyên đề.
  - Số > 100 ở HK2/`all`: **0/16.000** câu, **0/960** Matching, **0/960** Sorting.
  - Phép tính có nhớ trên đề/đáp án/điền số/thước/tia số/tháp số (`allowCarryOver10=false`): **0/24.000 (0,00%)**.
  - Đơn vị ngoài lớp (`mm/dm/m/km/kg/lít`), giờ rưỡi/phút, phân số/thập phân: **0/24.000 (0,00%)**.
  - `numberToVietnamese(0..100)`: **101/101 (100%)** chuẩn chính tả SGK (`mười bốn`, `mười lăm`, `hai mươi mốt`, `hai mươi tư`, `hai mươi lăm`, `một trăm`).

### 3.2. Lớp 4 (`allowDivisibilityRules=true`, n = 24.000 câu — 6.000 câu/cấp độ)

| Chỉ số định lượng | `truong` | `huyen` | `tinh` | `quoc_gia` |
|---|---:|---:|---:|---:|
| **Câu có `trapTag` (%)** | 42,42% | 44,30% | 44,18% | 43,80% |
| **Số chữ số toán hạng `+` (min / p50 / p95 / max)** | 1 / 2 / 6 / 6 | 1 / 2 / 7 / 7 | 1 / 3 / 8 / 8 | 1 / 3 / 8 / 8 |
| **Số chữ số toán hạng `-` (min / p50 / p95 / max)** | 1 / 2 / 3 / 3 | 1 / 3 / 3 / 3 | 1 / 2 / 3 / 3 | 1 / 3 / 3 / 3 |
| **Phép `×` khác 10ⁿ — thừa số lớn (p50 / p95 / max chữ số)** | 2 / 2 / 3 | 2 / 3 / 3 | 2 / 3 / 3 | 2 / 3 / 3 |
| **Phép `×` khác 10ⁿ — thừa số nhỏ (p50 / p95 / max chữ số)** | 1 / 2 / 2 | 1 / 2 / 2 | 1 / 2 / 2 | 1 / 2 / 2 |
| **Phép `×` nặng nhất (khác 10ⁿ)** | `25 × 39` (2c×2c) | `125 × 28` (3c×2c) | `125 × 28` (3c×2c) | `125 × 29` (3c×2c) |
| **Phép `:` — số bị chia / số chia (p50 / p95 / max chữ số)** | `2/3/3` : `1/2/2` | `2/3/4` : `1/2/2` | `2/3/4` : `1/2/2` | `2/3/4` : `1/2/2` |
| **Phép `:` nặng nhất thực tế** | `296 : 44` (3c:2c) | `1 499 : 24` (4c:2c) | `1 499 : 24` (4c:2c) | `1 499 : 24` (4c:2c) |
| **Nhân 4×3 chữ số / Chia 6:3 chữ số / Số chia ≥3 chữ số** | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| **Mẫu số phân số (min / p50 / p95 / max)** | 2 / 6 / 15 / **40** | 2 / 6 / 27 / **72** | 2 / 6 / 27 / **72** | 2 / 6 / 28 / **72** |
| **MSC quy đồng `+`/`-` (min / p50 / p95 / max)** | *(chỉ cùng mẫu)* | 4 / 9 / 20 / **20** | 6 / 10 / 20 / **20** | 4 / 9 / 20 / **20** |
| **BCNN mọi cặp 2 phân số (min / p50 / p95 / max)** | 2 / 9 / 72 / **156** | 2 / 10 / 156 / **494** | 2 / 10 / 136 / **513** | 2 / 10 / 88 / **589** |

- **Nhận xét tải số học Lớp 4:** **Không có tình trạng `QUÁ TẢI SỐ HỌC`** — 0 phép nhân 4×3 chữ số, 0 phép chia số chia ≥3 chữ số, 0 mẫu số >100, MSC quy đồng cộng/trừ tối đa là **20**. Các cặp phân số có BCNN >100 (tối đa 589 như `30/31 ... 18/19`) chỉ xuất hiện ở bài so sánh qua `1` / phần bù tới `1` (không phải quy đồng).
- **Các tiêu chí Lớp 4 đã xác minh sạch 0% lỗi:**
  - `validateQuestion4` / `validateMatchingSet4` / `validateSortingSet4`: **0 lỗi**.
  - `numberToVietnameseLarge`: **26/26 mốc biên đúng 100%** (chuẩn `"linh"`, không dùng `"lẻ"`).
  - Cờ `allowDivisibilityRules: false`: **hiệu lực 100%** — **0 câu rò rỉ** qua 6.000 câu T7/T8 + 360 bộ Matching/Sorting + 6.000 câu chế độ chơi.
  - Kiến thức ngoài Lớp 4 (số tỉ `≥ 10^9`, mẫu số `0`, kết quả/trung gian âm, phép chia không hết trong biểu thức hỗn hợp, hỗn số, số thập phân, tỉ số %, `ha`, `km²`, `dm³`, `m³`, chuyển động đều, góc phản `> 180°`): **0/24.000 (0,00%)**.

---

## 4. Kiểm tra riêng độ nhất quán của `MatchingPairs`, `SortingGrid`, `MockExam` & `PrintView`

| Khu vực kiểm tra | Kết quả thực tế & Chi tiết kỹ thuật |
|---|---|
| **Mã toán học hardcode ngoài `src/generators/`** | **Sạch.** Duy nhất `GATE_CHALLENGES` trong `ParentPage.tsx:65-74` (8 phép tính cổng phụ huynh, tất cả đúng toán học và dùng đúng dấu `×`; chỉ nên tăng độ khó cho Lớp 4 — M11). |
| **Truyền cờ (`grade`, `semester`, `level`, `allowCarryOver10`, `allowDivisibilityRules`, `requireSimplifiedFraction`, `highlightKeywords`)** | - `MockExamEngine.buildRoundPayloads`: truyền đủ `grade`, `semester`, `level`, `allowCarryOver10`, `allowDivisibilityRules` cho mọi vòng (`matching`, `sorting`, `adventure`, `treasure`, `mixedFinal`); truyền `requireSimplifiedFraction` tới `AdventureClimbGame` & `TreasureFillGame`. **Thiếu:** bỏ qua `settings.highlightKeywords === false` ở `truong`/`huyen` (M11) và vẫn tự nộp bài khi `enableTimer === false` (M7).<br>- `PracticePage`: `startTopicSession` truyền đủ toàn bộ cờ; `buildTargetedQuestions` bỏ sót `requireSimplifiedFraction` và không lọc `semesterSupport` (H10).<br>- `ParentPage`: `handleGenerateWorksheet` truyền đúng cả `allowCarryOver10` và `allowDivisibilityRules` tới `generateWorksheet`, nhưng không lọc `wsTopics` theo `semesterSupport` khi `wsSemester === 'hk1'` (H10). |
| **`MatchingPairsGame` & Sổ lỗi sai** | - Tính điểm 6 cặp (`[16,16,16,16,16,20]`) và 10 cặp (`10×10`) chuẩn 100 điểm.<br>- **Lỗi nghiêm trọng:** (1) Race condition 340 ms (B8); (2) `createMistakeQuestionFromPair4` sinh nhiễu `2/4` trùng giá trị `1/2` (B9); (3) Rò placeholder thẻ hình (`"Hình phân số (1)"`, `"Đếm hình (1)"`) vào phương án MCQ/lời giải và nhiễu chữ số cho cặp đọc số lớn (H13); (4) Lớp 4 HK1 rò cặp hình phân số (B6) & `a × 99 + a` (B7). |
| **`SortingGridGame` & Sổ lỗi sai** | - So sánh bằng `compareExactKey` (BigInt cross-multiplication) chính xác tuyệt đối, không sai số dấu phẩy động.<br>- **Lỗi:** (1) Lớp 1 HK1 rò số 11–19 (B1); (2) Lớp 4 `createMistakeQuestionFromSorting4` & `App.handleExamComplete` gán nhầm `topic: 3` ("Phân số") cho mọi vòng sắp xếp kể cả HK1 (H12); (3) Chơi lẻ ở `App.tsx` ghi đúp `wrongCount` 2 lần cho cả 4 mini-game (H11). |
| **`QuestionCard`, `NumberPad` & `answerCheck.ts`** | - `evaluateAnswer` nhất quán giữa `PracticePage`, `MistakesPage`, `AdventureClimbGame`, `TreasureFillGame`: xử lý đúng khoảng trắng nghìn (`"12 500" === "12500"`), số 0 đầu (`"05" === "5"`), chặn mẫu số `0` (`zero_denominator`), nhắc rút gọn nhẹ ở `Practice`/`Mistakes` (`mode="practice"`) và chấm sai kèm gắn `phan_so_chua_toi_gian` ở `MockExam` (`mode="exam"`).<br>- **Cần sửa nhẹ:** Stale closure dấu `/` cuối `"2/"` khi để trống mẫu số (M8); định dạng khoảng trắng hàng nghìn và đơn vị trên thanh phản hồi `PracticePage.tsx:591` (H14, M10). |
| **`PrintView.tsx` & 8 thành phần SVG** | - `fraction` in khung tử/mẫu xếp dọc chuẩn; `number_with_unit` in ô điền + đơn vị chuẩn.<br>- **Không có lỗi ký hiệu `*`/`/`** cho nhân/chia; **không rò nút điều khiển tương tác** (`ProtractorAngleVisual`, `StackedCubes3DVisual`, `GeometryCountingVisual` đều ẩn điều khiển nhờ `printMode` / `no-print`).<br>- **Lỗi cần sửa:** (1) Bảng đáp án in lặp đôi đơn vị `"7 cm cm"`, `"5 giờ giờ"` cho 4 mẫu MC T5 Lớp 1 (H14); (2) `ProtractorAngleVisual` ép hiện thước đo góc lên bài góc phụ/bù ở `printMode` (M9); (3) `BarChartVisual` & `RectCompositeVisual` dùng dấu chấm phân tách nghìn thay vì khoảng trắng (M10). |

---

## 5. Đề xuất gói sửa tối thiểu (Zero Regression — Chờ duyệt)

> **Nguyên tắc:** Giữ nguyên kiến trúc hiện có, không đổi schema `localStorage` v2, mọi gói sửa đều đi kèm bộ kiểm thử chống hồi quy Vitest.

### Gói A — Chặn triệt để rò rỉ Học kì 1 cho Lớp 1 & Lớp 4 (Ưu tiên số 1)
- **Mục tiêu:** Giải quyết trọn vẹn **B1, B2, B3, B5, B6, B7, H4, H10**.
- **Tệp dự kiến sửa:**
  - Lớp 1: `src/generators/gameGenerators.ts`, `src/generators/topic5MeasurementTime.ts`, `src/generators/topic8AntiTrap.ts`, `src/generators/helpers.ts`, `src/generators/topic1Numbers.ts`, `src/generators/topic2Arithmetic.ts`, `src/generators/topic4Geometry.ts`, `src/generators/topic6WordProblems.ts`, `src/generators/topic7PatternsIQ.ts`.
  - Lớp 4: `src/generators/grade4/gameGenerators4.ts`, `src/generators/grade4/topic2Arithmetic4.ts`, `src/generators/grade4/topic3Fractions4.ts`, `src/generators/grade4/topic4Geometry4.ts`, `src/generators/grade4/topic6WordProblems4.ts`, `src/generators/grade4/topic7PatternsIQ4.ts`, `src/generators/grade4/topic8AntiTrap4.ts`.
  - UI/Routing: `src/pages/ParentPage.tsx`, `src/pages/PracticePage.tsx` (tôn trọng `meta.semesterSupport` khi `semester === 'hk1'`).

### Gói B — Sửa lỗi Toán học / Lời giải `BLOCKER`, Race condition & Sổ lỗi sai
- **Mục tiêu:** Giải quyết **B4, B8, B9, H1, H2, H7, H8, H11, H12, H13**.
- **Tệp dự kiến sửa:**
  - `src/generators/topic2Arithmetic.ts` (`a > 10` cho `10 - b`), `src/generators/validators.ts` (kiểm tra `kidExplanationSteps`).
  - `src/generators/topic4Geometry.ts` (`isNoCarryAdd` cho tổng tầng `t4_cube`), `src/generators/topic5MeasurementTime.ts` (không nhớ cho `t5_clk2`).
  - `src/generators/grade4/topic6WordProblems4.ts` (sửa `${k}`), `src/generators/grade4/topic5MeasureStats4.ts` (xóa đơn vị thừa sau `"bằng:"`).
  - `src/games/MatchingPairsGame.tsx` (chặn `justMatchedPairId !== null`), `src/App.tsx` (xóa ghi đúp lỗi standalone & sửa ánh xạ `defaultTopic` vòng `sorting` Lớp 4).
  - `src/generators/gameGenerators.ts` & `src/generators/grade4/gameGenerators4.ts` (`buildFractionOptions4` cho `1/2`, loại placeholder thẻ hình khỏi options, sửa `topic` theo `dimension` trong `createMistakeQuestionFromSorting4`).

### Gói C — Phân tầng SGK cốt lõi vs Mở rộng Violympic & Chuẩn hóa ngôn ngữ / đơn vị
- **Mục tiêu:** Giải quyết **H3, H5, H6, H9, H14, M1–M6**.
- **Tệp dự kiến sửa:**
  - Lớp 1: `src/generators/topic7PatternsIQ.ts` (thay chẵn/lẻ ở HK1, bỏ `step=5` khi không nhớ), `src/generators/topic2Arithmetic.ts` (tách-gộp thay quy tắc Lớp 2), `src/generators/topic4Geometry.ts` (bỏ `×` và đếm tổ hợp), `src/generators/topic5MeasurementTime.ts` (sửa câu hỏi đôi & bỏ `unit` trùng trên MC), `src/generators/topic1Numbers.ts`, `src/generators/topic3Comparison.ts`, `src/generators/topic8AntiTrap.ts`.
  - Lớp 4: `src/generators/grade4/topic3Fractions4.ts` (bỏ "ước chung lớn nhất", thêm bước quy đồng), `src/generators/grade4/topic4Geometry4.ts` (đổi "Hình thang vuông" → "Hình tứ giác", khóa diện tích bình hành/thoi/chữ L sang `level !== 'truong'`), `src/generators/grade4/topic5MeasureStats4.ts` (`"số trăm"`), `src/generators/grade4/topic7PatternsIQ4.ts` & `topic8AntiTrap4.ts` (khóa mở rộng Violympic ở `truong`).

### Gói D — Đồng bộ `MockExam` / `PrintView` / `NumberPad` / Visuals & Regression Tests
- **Mục tiêu:** Giải quyết **M7, M8, M9, M10, M11** và khóa cứng toàn bộ quy tắc bằng test tự động.
- **Tệp dự kiến sửa:**
  - `src/games/MockExamEngine.tsx`, `src/games/AdventureClimbGame.tsx`, `src/games/TreasureFillGame.tsx` (`enableTimer`, `useEffect` hết giờ, `highlightKeywords`, `clearTimeout` unmount).
  - `src/components/PrintView.tsx`, `src/components/ExplanationModal.tsx`, `src/components/QuestionCard.tsx`, `src/components/NumberPad.tsx`, `src/pages/PracticePage.tsx`, `src/pages/ParentPage.tsx` (dùng chung `formatAnswerWithUnit` + `formatViNumber`, xử lý `"2/"`, nâng cấp cổng phụ huynh L4).
  - `src/visuals/ProtractorAngleVisual.tsx`, `src/visuals/BarChartVisual.tsx`, `src/visuals/RectCompositeVisual.tsx`.
  - Bổ sung bộ test mới `tests/curriculumCompliance.test.ts` (kiểm mẫu lớn HK1/HK2 cho cả Lớp 1 & Lớp 4: 0 số âm, 0 rò HK1, 0 lặp đơn vị, 0 trùng giá trị phân số trong `createMistakeQuestionFromPair4`).

### Lệnh kiểm chứng sau khi thực hiện các gói sửa
```bash
npx tsc --noEmit
npx vitest run
npm run build
```
