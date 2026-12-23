export const stops = [
  {
    name: "감상 기록",
    place: "도서관",
    path: "/reviews",
    focus: 0,
    boxes: [
      [2, 9, 34, 41],
      [16, 53, 20, 14],
    ],
  },
  {
    name: "포트폴리오",
    place: "천문대",
    path: "/portfolio",
    focus: 60,
    boxes: [
      [40, 16, 28, 27],
      [48, 43, 15, 8],
    ],
  },
  {
    name: "내 영상 기록",
    place: "시네마",
    path: "/projects",
    focus: 100,
    boxes: [
      [69, 16, 30, 39],
      [68, 57, 21, 13],
    ],
  },
];
export const extras = {
  "/calendar": "기록 캘린더",
  "/profile": "마이페이지",
  "/login": "로그인",
  "/signup": "초대 전용 가입",
  "/admin": "관리자",
};
export const pages = {
  ...extras,
  ...Object.fromEntries(stops.map((s) => [s.path, s.name])),
  "/reviews/new": "감상 기록 작성",
  "/reviews/:id": "감상 기록 상세",
  "/reviews/:id/edit": "감상 기록 수정",
  "/projects/new": "영상 프로젝트 만들기",
  "/projects/:id": "영상 프로젝트 상세",
  "/projects/:id/edit": "영상 프로젝트 수정",
  "/portfolio/preview/:id": "내 포트폴리오 작품",
  "/portfolio/:username": "포트폴리오",
  "/portfolio/:username/:id": "공개 작품",
  "/invite/:token": "초대장",
  "/share/:token": "작품 열람",
  "/signup/:token": "회원가입 신청",
};
export function period(date) {
  const m = date.getHours() * 60 + date.getMinutes();
  return m < 240 || m >= 1200
    ? "밤"
    : m < 480
      ? "새벽"
      : m < 990
        ? "낮"
        : "노을";
}
