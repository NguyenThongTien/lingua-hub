import { readdir, readFile, writeFile } from 'node:fs/promises'
import console from 'node:console'
import { resolve } from 'node:path'

const englishTranslations = {
  baby: ['em bé; trẻ sơ sinh'],
  district: ['quận; huyện; khu vực hành chính'],
  white: ['màu trắng'],
  eat: ['ăn'],
  invitation: ['lời mời; thiệp mời'],
  single: ['chỉ; duy nhất'],
  herself: ['chính cô ấy; tự cô ấy'],
  table: ['cái bàn; bề mặt phẳng có chân đỡ'],
  opera: ['nhạc kịch'],
  neighbor: ['hàng xóm; người ở gần'],
  bore: ['làm cho ai chán'],
  yourself: ['chính bạn; tự bạn'],
  harbor: ['cảng; vịnh cảng được che chắn'],
  gray: ['màu xám'],
  which: ['nào; cái nào (dùng để hỏi lựa chọn)'],
  new: ['mới; vừa được sinh ra, xây dựng hoặc làm ra'],
  himself: ['chính anh ấy; tự anh ấy'],
  catalog: ['danh mục hàng hóa'],
  found: ['thành lập; sáng lập'],
  rose: ['hoa hồng'],
  ourselves: ['chính chúng tôi; chính chúng ta'],
  off: ['rời khỏi; không ở trên'],
  strongly: ['một cách mạnh mẽ; rất nghiêm trọng'],
  who: ['ai; người nào'],
  machine: ['máy; thiết bị dùng để làm việc'],
  problem: ['vấn đề; việc khó giải quyết'],
  founded: ['đã thành lập; được sáng lập'],
  October: ['tháng Mười'],
  bound: ['bị ràng buộc; hướng đến'],
  fur: ['lông thú'],
  texture: ['kết cấu; cấu trúc bề mặt'],
  teenage: ['thuộc lứa tuổi thiếu niên'],
  June: ['tháng Sáu'],
  non: ['không; phi- (tiền tố phủ định)'],
  workplace: ['nơi làm việc'],
  headquarter: ['trụ sở'],
  handwrite: ['viết tay'],
  exclusively: ['chỉ; riêng; độc quyền'],
  July: ['tháng Bảy'],
  lifestyle: ['lối sống'],
  December: ['tháng Mười Hai'],
  traditionally: ['theo truyền thống'],
  September: ['tháng Chín'],
  coordination: ['sự phối hợp; sự điều phối'],
  utility: ['công dụng; tiện ích'],
  allegedly: ['theo lời cáo buộc; được cho là'],
  appall: ['làm kinh hãi; khiến sửng sốt'],
  teen: ['thiếu niên'],
  worldwide: ['trên toàn thế giới'],
  ma: ['mẹ; má (cách gọi thân mật)'],
  emotionally: ['về mặt cảm xúc; một cách xúc động'],
  grandparent: ['ông hoặc bà'],
  regulatory: ['thuộc về quy định; có chức năng quản lý'],
  temporarily: ['tạm thời'],
  behavioral: ['thuộc về hành vi'],
}

const chineseTranslations = {
  'zh-hsk2021-hsk30-b5-0491': ['mua bán; giao dịch', 'cửa hàng; cửa tiệm'],
  'zh-hsk30-2025-02749-ac089b037c44': [
    'mua bán; giao dịch',
    'cửa hàng; cửa tiệm',
  ],
  'zh-hsk30-2025-03321-42dab8759331': ['à (thán từ ngạc nhiên)', 'cót két'],
  'zh-hsk30-2025-04525-cc7ae40c232e': ['danh tiếng; tiếng tăm'],
  'zh-hsk30-2025-05004-955adc0aa4e5': [
    'vợ (cách gọi địa phương)',
    'phụ nữ trẻ đã kết hôn',
  ],
  'zh-hsk30-2025-05068-a8f366d91b6d': [
    'truyền thông mới; truyền thông kỹ thuật số',
  ],
  'zh-hsk30-2025-05069-d2a6997958dd': [
    'năng lượng mới; năng lượng thay thế',
  ],
  'zh-hsk30-2025-05492-a8ff3b4b0ce3': ['người giúp việc; trợ lý'],
  'zh-hsk30-2025-05637-856c5cf32569': [
    'dấu hiệu nhận diện; ký hiệu; nhãn',
    'đánh dấu; dán nhãn để nhận diện',
  ],
  'zh-hsk30-2025-05745-718e022e5472': ['không (làm việc gì) (trang trọng)'],
  'zh-hsk30-2025-06128-c01bcee8e100': [
    'cùng lắm; trong trường hợp xấu nhất',
    'nghiêm trọng; đáng lo (thường dùng trong câu phủ định)',
  ],
  'zh-hsk30-2025-06571-d7ef20be3762': ['khẩu phần; lượng thức ăn'],
  'zh-hsk30-2025-06604-65ec1e06b1dd': [
    'diều (nguyên nghĩa: đàn tranh gió; tên gọi gắn với diều có sáo tre)',
  ],
  'zh-hsk30-2025-07644-fedb024b5552': ['ở; giữ một vị trí'],
  'zh-hsk30-2025-07875-92699e6bcfe8': [
    'không dễ có được; đạt được sau nhiều khó khăn (thành ngữ)',
  ],
  'zh-hsk30-2025-07881-10743f9bb4cb': ['lười; không muốn làm'],
  'zh-hsk30-2025-07907-2b62a5da56d1': [
    'thừa; rườm rà; nặng nề',
    'gánh nặng; điều gây vướng víu',
    'làm thành gánh nặng; gây phiền',
    'dài dòng (lời nói hoặc văn viết)',
    'cách phát âm tại Đài Loan: lèizhuì',
  ],
  'zh-hsk30-2025-07993-fdec56f30378': [
    'hai cánh (chim, máy bay hoặc tòa nhà); hai cánh quân',
  ],
  'zh-hsk30-2025-08926-e31c4d787272': ['hiệp một; nửa đầu trận đấu'],
  'zh-hsk30-2025-09384-75f2177105e9': [
    'dây leo; thân cây bò hoặc leo',
    'cách phát âm tại Đài Loan: téngmàn',
  ],
  'zh-hsk30-2025-09522-e40a994991c0': [
    'cà khịa; phàn nàn theo cách hài hước, trêu chọc',
    'cũng có cách đọc: tùcáo',
  ],
  'zh-hsk30-2025-09808-cd26d2c2f302': ['hiệp hai; nửa sau trận đấu'],
  'zh-hsk30-2025-09928-5d2a34200bd0': [
    'rò rỉ (thông tin); tiết lộ',
    'cũng có cách đọc: xièlù',
  ],
  'zh-hsk30-2025-10112-3ab624ede5af': [
    'tiết mục cuối cùng và quan trọng nhất; màn kết thúc đặc sắc',
    'tiết mục áp chót trong chương trình kinh kịch truyền thống',
    'cuối cùng; cao trào (đứng trước danh từ)',
  ],
  'zh-hsk30-2025-10136-165440299f7e': [
    'Diêm Vương (Phật giáo); vua cõi âm',
    'người tàn nhẫn, chuyên quyền (nghĩa bóng)',
  ],
  'zh-hsk30-2025-10742-78ce16b3539d': ['dốc sức vào; nỗ lực hướng tới'],
}

const expectedMethod =
  'AI-assisted Vietnamese translation from the source definition; pending editorial review.'
const counts = { en: 0, zh: 0 }

async function translateLanguage(language, translations) {
  const directory = resolve(`src/content/${language}/vocabulary`)
  const files = (await readdir(directory))
    .filter((name) => name.endsWith('.json'))
    .sort()
  const remaining = new Set(Object.keys(translations))
  for (const file of files) {
    const path = resolve(directory, file)
    const records = JSON.parse(await readFile(path, 'utf8'))
    if (!Array.isArray(records)) continue
    let changed = false
    for (const record of records) {
      const key = language === 'en' ? record.word : record.id
      const translated = translations[key]
      if (!translated) continue
      if (record.meanings?.vi?.length) {
        if (
          record.meanings.vi.join('\0') === translated.join('\0') &&
          record.metadata?.generatedFields?.vi?.reviewStatus === 'pending'
        ) {
          remaining.delete(key)
          continue
        }
        throw new Error(`Refusing to replace existing Vietnamese meaning: ${key}`)
      }
      if (remaining.has(key) === false) {
        throw new Error(`Unexpected duplicate or already edited translation: ${key}`)
      }
      record.meanings ??= {}
      record.meanings.vi = translated
      record.metadata ??= {}
      record.metadata.generatedFields = {
        ...record.metadata.generatedFields,
        vi: {
          origin: 'generated',
          reviewStatus: 'pending',
          method: expectedMethod,
        },
      }
      remaining.delete(key)
      counts[language] += 1
      changed = true
    }
    if (changed) await writeFile(path, `${JSON.stringify(records, null, 2)}\n`)
  }
  if (remaining.size)
    throw new Error(`${language}: translations did not match records: ${[...remaining].join(', ')}`)
}

await translateLanguage('en', englishTranslations)
await translateLanguage('zh', chineseTranslations)
console.log(JSON.stringify(counts, null, 2))
