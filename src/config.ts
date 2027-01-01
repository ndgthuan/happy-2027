// d:\Studybase\projects\new-year-pixel\src\config.ts

export interface LuckyCharm {
  icon: string;
  title: string;
  tag: string;
  wish: string;
}

export interface AppConfig {
  friendName: string;
  friendDisplayInHero: string;
  senderName: string;
  targetYear: number;
  letterParagraphs: string[];
  luckyCharms: LuckyCharm[];
}

// =========================================================================
// TÙY CHỈNH NHANH TẠI ĐÂY (Sửa tên bạn nữ & tên bạn rồi lưu lại là cập nhật ngay!)
// =========================================================================
export const CONFIG: AppConfig = {
  friendName: "cậu", // Ví dụ: "Linh", "Minh Anh", "cô bạn nhỏ của tớ"
  friendDisplayInHero: "cô bạn đáng yêu nhất",
  senderName: "Người bạn luôn ở bên ủng hộ cậu ✦",
  targetYear: 2027,
  letterParagraphs: [
    "Vậy là chỉ còn một chút nữa thôi, những ngày cuối cùng của năm cũ sẽ khép lại để nhường chỗ cho năm mới 2027 thật rực rỡ. Trước khi pháo hoa rợp sáng cả bầu trời, tớ muốn gửi tới cậu những lời chúc nồng nhiệt và chân thành nhất.",
    "Cảm ơn cậu vì suốt một năm qua đã luôn mang lại nguồn năng lượng ấm áp, dịu dàng và thật nhiều tiếng cười. Dù có những ngày mệt mỏi, áp lực hay đôi lúc chênh vênh, cậu vẫn luôn kiên cường bước tiếp — điều đó thật sự rất đáng tự hào!",
    "Bước sang năm 2027, tớ chúc cô gái tuyệt vời này luôn khỏe mạnh, ăn ngon, ngủ sâu, sáng thức dậy với tâm trạng phơi phới và tối đi ngủ chẳng phải vướng bận điều gì. Chúc mọi dự định cậu ấp ủ đều nở hoa đúng lúc, học hành hay công việc đều hanh thông, ví lúc nào cũng rủng rỉnh để tự thưởng cho bản thân những món ngon và chuyến đi cậu thích.",
    "Mong rằng 365 ngày tới sẽ đối xử với cậu thật dịu dàng: gặp toàn những người tử tế, nghe toàn những tin vui, và mỗi khi ngoảnh lại đều thấy cuộc đời mình đáng yêu biết bao. Nếu có ngày nào trời hơi mưa một chút, nhớ là luôn có một người bạn sẵn sàng lắng nghe và cổ vũ cho cậu nhé!",
    "Chúc mừng năm mới 2027! Chúc cậu mãi rạng rỡ, tự tin, hạnh phúc và tỏa sáng theo cách riêng đẹp nhất của chính mình! ✨🌸🎆"
  ],
  luckyCharms: [
    {
      icon: "🌸",
      title: "Rạng Rỡ",
      tag: "BÙA SẮC XUÂN 2027",
      wish: "Chúc cậu năm mới lúc nào cũng xinh tươi, ánh mắt luôn lấp lánh niềm vui và nụ cười luôn rạng rỡ như hoa đầu xuân."
    },
    {
      icon: "☁️",
      title: "Bình An",
      tag: "BÙA AN YÊN",
      wish: "Mong mọi muộn phiền của năm cũ đều tan biến theo làn gió đêm nay, để 2027 của cậu nhẹ nhàng, bình yên và ngủ thật ngon mỗi tối."
    },
    {
      icon: "✨",
      title: "Rực Rỡ",
      tag: "BÙA THÀNH CÔNG",
      wish: "Chúc mọi kế hoạch, kỳ thi hay mục tiêu cậu đặt ra trong năm 2027 đều thuận buồm xuôi gió và đạt kết quả vượt mong đợi!"
    },
    {
      icon: "🍓",
      title: "Ngọt Ngào",
      tag: "BÙA DỄ THƯƠNG",
      wish: "Chúc cậu cả năm được ăn thật nhiều món ngon không lo tăng cân, gặp nhiều chuyện dễ thương bất ngờ và được mọi người yêu quý."
    },
    {
      icon: "🧧",
      title: "Rủng Rỉnh",
      tag: "BÙA MAY MẮN",
      wish: "Chúc ví tiền lúc nào cũng dày cộm, đầu năm nhận thật nhiều lì xì, cả năm may mắn gõ cửa liên tục không ngớt!"
    },
    {
      icon: "🐱",
      title: "Luôn Có Tớ",
      tag: "BÙA ĐỒNG HÀNH",
      wish: "Dù 2027 có đi qua bao nhiêu mùa nắng mưa, chúc tình bạn tụi mình vẫn luôn vui vẻ, thân thiết và sẵn sàng chia sẻ mọi câu chuyện nhỏ to!"
    }
  ]
};
