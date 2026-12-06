import "dotenv/config";
import { PrismaClient, ExamMode, ExamQuestionKind } from "@prisma/client";

const prisma = new PrismaClient();

const READING_HTML = `<p>Cho gươm mời đến Thúc Lang,<br>Mặt như chàm đổ, mình dường dẽ run.</p>
<p>Nàng rằng: “Nghĩa trọng nghìn non,<br>Lâm Tri người cũ, chàng còn nhớ không?<br>Sâm, Thương chẳng vẹn chữ tòng,<br>Tại ai, há dám phụ lòng cố nhân?<br>Gấm trăm cuốn, bạc nghìn cân,<br>Tạ lòng dễ xứng, báo ân gọi là.<br>Vợ chàng quỷ quái, tinh ma,<br>Phen này kẻ cắp, bà già gặp nhau!<br>Kiến bò miệng chén chưa lâu,<br>Mưu sâu cũng trả nghĩa sâu cho vừa.”</p>
<p>[…]</p>
<p>Thoạt trông, nàng đã chào thưa:<br>“Tiểu thư cũng có bây giờ đến đây!<br>Đàn bà dễ có mấy tay,<br>Đời xưa mấy mặt, đời này mấy gan!<br>Dễ dàng là thói hồng nhan,<br>Càng cay nghiệt lắm, càng oan trái nhiều!”<br>Hoạn Thư hồn lạc, phách xiêu,<br>Khấu đầu dưới trướng liệu điều kêu ca.<br>Rằng: “Tôi chút dạ đàn bà,<br>Ghen tuông thì cũng người ta thường tình.<br>Nghĩ cho khi các viết kinh,<br>Với khi khỏi cửa, dứt tình chẳng theo.<br>Lòng riêng, riêng cũng kính yêu,<br>Chồng chung chưa dễ ai chiều cho ai!<br>Trót lòng gây việc chông gai,<br>Còn nhờ lượng bể thương bài nào chăng!”<br>Khen cho: “Thật đã nên rằng,<br>Khôn ngoan đến mực, nói năng phải lời.<br>Tha ra thì cũng may đời,<br>Làm ra thì cũng ra người nhỏ nhen.<br>Đã lòng tri quá thời nên”.<br>Truyền quân lệnh xuống trướng tiền tha ngay…</p>`;

const MC_QUESTIONS = [
  {
    prompt: "<p>Đoạn trích trên thuộc thể loại nào?</p>",
    options: ["Truyện ngắn hiện đại", "Truyện thơ Nôm", "Truyện thơ dân gian", "Thơ trữ tình"],
    correctIndex: 1,
    explanation: "Truyện Kiều là kiệt tác truyện thơ Nôm của đại thi hào Nguyễn Du."
  },
  {
    prompt: "<p>Đoạn trích được viết theo thể thơ nào?</p>",
    options: ["Thơ bảy chữ", "Song thất lục bát", "Lục bát", "Thơ tự do"],
    correctIndex: 2,
    explanation: "Toàn bộ Truyện Kiều được viết bằng thể thơ lục bát truyền thống của dân tộc."
  },
  {
    prompt: "<p>Người kể chuyện trong đoạn trích sử dụng ngôi kể nào?</p>",
    options: ["Ngôi thứ nhất", "Ngôi thứ hai", "Ngôi thứ ba", "Kết hợp ngôi thứ nhất và thứ hai"],
    correctIndex: 2,
    explanation: "Người kể chuyện giấu mình, gọi tên nhân vật (Nàng, Thúc Lang, Hoạn Thư) theo ngôi thứ ba."
  },
  {
    prompt: "<p>Trong câu thơ “Cho gươm mời đến Thúc Lang”, Thúc Lang là ai?</p>",
    options: ["Từ Hải", "Thúc Sinh", "Kim Trọng", "Vương Quan"],
    correctIndex: 1,
    explanation: "Thúc Lang là cách gọi tôn trọng dành cho Thúc Sinh – người từng chuộc Kiều khỏi lầu xanh."
  },
  {
    prompt: "<p>Câu thơ “Truyền quân lệnh xuống trướng tiền tha ngay” kể về mệnh lệnh của nhân vật nào?</p>",
    options: ["Hoạn Thư", "Thúc Sinh", "Thúy Kiều", "Từ Hải"],
    correctIndex: 2,
    explanation: "Thúy Kiều là người chủ trì phiên xử và ra lệnh tha bổng cho Hoạn Thư."
  },
  {
    prompt: "<p>Điển tích Sâm, Thương gợi điều gì?</p>",
    options: [
      "Sự chia lìa giữa những người có tình nghĩa",
      "Cuộc sống giàu sang",
      "Lòng căm giận",
      "Sự đoàn tụ"
    ],
    correctIndex: 0,
    explanation: "Sao Sâm và sao Thương không bao giờ cùng xuất hiện trên bầu trời, tượng trưng cho sự chia lìa."
  },
  {
    prompt: "<p>Thúy Kiều bộc lộ phẩm chất nổi bật nào qua việc báo ân Thúc Sinh?</p>",
    options: ["Kiêu ngạo", "Đa nghi", "Sợ hãi", "Trọng tình nghĩa, biết ơn"],
    correctIndex: 3,
    explanation: "Dù Thúc Sinh nhu nhược, Kiều vẫn ghi nhớ công ơn xưa và ban thưởng hậu hĩnh."
  },
  {
    prompt: "<p>Những lời biện hộ của Hoạn Thư cho thấy điều gì?</p>",
    options: ["Sự vô cảm", "Sự khôn khéo, sắc sảo", "Sự nóng nảy", "Sự bất lực"],
    correctIndex: 1,
    explanation: "Hoạn Thư nắm bắt đúng tâm lí Thúy Kiều, vừa nhận lỗi vừa gợi lại chút ân tình xưa để thoát tội."
  }
];

const ESSAY_QUESTIONS = [
  {
    prompt: "<p>Nhận xét phẩm chất của Thúy Kiều qua lời nói và hành động đối với Thúc Sinh.</p>",
    steps: [
      { label: "Bước 1 – Nhận xét chung", hint: "Kiều là người trọng tình nghĩa, biết ơn ân nhân." },
      { label: "Bước 2 – Dẫn chứng và phân tích", hint: "Chỉ ra câu thơ về Thúc Sinh và việc báo ân." },
      { label: "Bước 3 – Đánh giá", hint: "Nhận xét thái độ trân trọng của Nguyễn Du." }
    ]
  },
  {
    prompt: "<p>Em hiểu thế nào về câu thơ “Càng cay nghiệt lắm, càng oan trái nhiều!”?</p>",
    steps: [
      { label: "Bước 1 – Giải thích", hint: "Cay nghiệt và oan trái có nghĩa gì?" },
      { label: "Bước 2 – Ý nghĩa", hint: "Cách ứng xử và hậu quả." },
      { label: "Bước 3 – Bài học", hint: "Cần sống nhân ái, tránh gây đau khổ." }
    ]
  },
  {
    prompt: "<p>Nhận xét lí lẽ Hoạn Thư đưa ra trong màn đối đáp với Thúy Kiều.</p>",
    steps: [
      { label: "Bước 1 – Hoàn cảnh", hint: "Hoạn Thư đang bị xét xử." },
      { label: "Bước 2 – Phân tích lí lẽ", hint: "Ghen tuông, gác Quan Âm, chồng chung, nhận lỗi." },
      { label: "Bước 3 – Nhận xét", hint: "Khôn khéo, nắm bắt tâm lí người đối thoại." }
    ]
  },
  {
    prompt: "<p>Em có đồng tình với việc Thúy Kiều tha Hoạn Thư không? Vì sao?</p>",
    steps: [
      { label: "Bước 1 – Nêu quan điểm", hint: "Em đồng tình hay không đồng tình?" },
      { label: "Bước 2 – Hai lí do", hint: "Bởi lẽ... Bên cạnh đó..." },
      { label: "Bước 3 – Khẳng định", hint: "Vì vậy..." },
      { label: "Bước 4 – Liên hệ", hint: "Là học sinh, em sẽ..." }
    ]
  }
];

async function main() {
  const title = "Đề 8 – Truyện Kiều: Báo ân báo oán";
  const existing = await prisma.exam.findFirst({ where: { title } });
  if (existing) {
    console.log(`Exam "${title}" already exists (id=${existing.id}). Skipping.`);
    return;
  }

  const exam = await prisma.exam.create({
    data: {
      title,
      categoryLabel: "Truyện thơ Nôm · Đọc hiểu",
      sourceAttribution: "Truyện Kiều – Nguyễn Du",
      readingNotes: "Chú thích: Sâm, Thương là hai ngôi sao gợi sự chia lìa; tri quá là biết lỗi.",
      readingContent: READING_HTML,
      minutes: 20,
      published: true,
      examMode: ExamMode.PRACTICE,
      allowGuest: true,
      showAnswersAfterSubmit: true,
      mcMaxScore: 4,
      essayMaxScore: 6,
      violationLimit: 3,
      blockPaste: true,
      blockCopy: true,
      requireFullscreen: true,
      autoSubmit: true,
      questions: {
        create: [
          ...MC_QUESTIONS.map((q, index) => ({
            kind: ExamQuestionKind.MC,
            prompt: q.prompt,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            sortOrder: index
          })),
          ...ESSAY_QUESTIONS.map((q, index) => ({
            kind: ExamQuestionKind.ESSAY,
            prompt: q.prompt,
            steps: q.steps,
            sortOrder: MC_QUESTIONS.length + index
          }))
        ]
      }
    }
  });

  console.log(`Seeded exam "${exam.title}" (id=${exam.id}).`);
}

main()
  .catch((err) => {
    console.error("Failed to seed exam:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
