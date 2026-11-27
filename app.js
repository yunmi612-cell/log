// 장소와 연령에 따라 보여주는 예시 습관입니다.
const habits = {
  bathroom: { older: "잠들기 전 2분 양치", image: "tooth.png" },
  bedroom: { younger: "잠들기 전 잠옷 입기", older: "바로 누울 수 있게 침대 정리", image: "bed.png" },
  kitchen: { younger: "밥 먹기 전 손 씻기", older: "식사 후 내 그릇 정리", image: "meal.png" },
  living: { younger: "놀이 후 장난감 제자리에", older: "저녁에 5분 스트레칭", image: "action.png" },
  study: { younger: "공부 후 연필 제자리에", older: "내일 공부할 책 준비", image: "guide.png" },
  entrance: { younger: "신발 나란히 정리", older: "외출 전 준비물 확인", image: "shoe.png" },
  outside: { younger: "하루 한 번 밖에서 걷기", older: "방과 후 10분 걷기", image: "tree.png" },
  anywhere: { younger: "생각날 때 물 한 컵", older: "하루에 한 번 고마움 표현", image: "heart.png" },
};

const ages = ["younger", "older"];
const storageKey = "kiwoomlog-promise-v1";
const nameElement = document.querySelector("[data-habit-name]");
const imageElement = document.querySelector("[data-habit-image]");
const defaultImage = imageElement.getAttribute("src");
const defaultName = nameElement.textContent;

function isDefaultHabit(age, place) {
  return age === "younger" && place === "bathroom";
}

function showHabit(age, place) {
  const habit = habits[place];
  if (isDefaultHabit(age, place)) {
    nameElement.textContent = defaultName;
    imageElement.setAttribute("src", defaultImage);
    return;
  }

  nameElement.textContent = habit[age];
  imageElement.setAttribute("src", "assets/" + habit.image);
}

function readSavedPromise() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && ages.includes(saved.age) && Object.hasOwn(habits, saved.place) && Array.isArray(saved.days)) {
      return saved;
    }
  } catch {
    // 일부 브라우저는 로컬 파일의 저장 공간을 제한합니다.
  }
  return null;
}

function savePromise(age, place, days) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ age, place, days: [...days] }));
  } catch {
    // 저장이 제한돼도 열린 화면에서 실천 여부를 변경할 수 있습니다.
  }
}

function setupHome() {
  const ageButtons = [...document.querySelectorAll("[data-age]")];
  const placeButtons = [...document.querySelectorAll("[data-place]")];
  const preview = document.querySelector("[data-habit-preview]");
  const addPromise = document.querySelector("[data-add-promise]");
  let age = "younger";
  let place = "bathroom";

  function updateHome() {
    for (const button of ageButtons) button.setAttribute("aria-pressed", button.dataset.age === age);
    for (const button of placeButtons) button.setAttribute("aria-pressed", button.dataset.place === place);
    showHabit(age, place);

    const params = new URLSearchParams({ age, place });
    preview.href = "habit.html?" + params.toString();
    params.set("start", "1");
    addPromise.href = "habit.html?" + params.toString();
  }

  for (const button of ageButtons) {
    button.addEventListener("click", () => {
      age = button.dataset.age;
      updateHome();
    });
  }

  for (const button of placeButtons) {
    button.addEventListener("click", () => {
      place = button.dataset.place;
      updateHome();
    });
  }

  updateHome();
}

function setupDetail() {
  const params = new URLSearchParams(location.search);
  const saved = readSavedPromise();
  const ageParam = params.get("age");
  const placeParam = params.get("place");
  const age = ages.includes(ageParam) ? ageParam : (saved?.age ?? "younger");
  const place = Object.hasOwn(habits, placeParam) ? placeParam : (saved?.place ?? "bathroom");
  const starting = params.get("start") === "1";
  const days = new Set();

  if (saved?.age === age && saved.place === place) {
    for (const day of saved.days) {
      if ([1, 2, 3].includes(day)) days.add(day);
    }
  } else if (!starting && isDefaultHabit(age, place)) {
    days.add(1);
  }

  if (starting) savePromise(age, place, days);
  showHabit(age, place);

  const dayButtons = [...document.querySelectorAll("[data-day]")];
  function updateProgress() {
    for (const button of dayButtons) {
      button.setAttribute("aria-pressed", days.has(Number(button.dataset.day)));
    }
    for (const summary of document.querySelectorAll("[data-summary]")) {
      summary.textContent = days.size + " / 3일 실천 완료";
    }
    const completed = [1, 2, 3].filter(day => days.has(day)).map(day => day + "일차");
    document.querySelector("[data-record-message]").textContent = completed.length
      ? completed.join(", ") + "에 실천했어요."
      : "아직 실천 기록이 없어요.";
  }

  for (const button of dayButtons) {
    button.addEventListener("click", () => {
      const day = Number(button.dataset.day);
      if (days.has(day)) days.delete(day);
      else days.add(day);
      savePromise(age, place, days);
      updateProgress();
    });
  }

  const tabs = [...document.querySelectorAll("[data-tab]")];
  const homeNav = document.querySelector('.app-nav a[href="index.html"]');
  const recordNav = document.querySelector('.app-nav a[href="habit.html?tab=record"]');

  function showTab(activeTab) {
    for (const tab of tabs) {
      const selected = tab === activeTab;
      tab.setAttribute("aria-selected", selected);
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
    }

    const recordActive = activeTab.dataset.tab === "record";
    (recordActive ? homeNav : recordNav).removeAttribute("aria-current");
    (recordActive ? recordNav : homeNav).setAttribute("aria-current", "page");
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener("click", () => showTab(tab));
    tab.addEventListener("keydown", event => {
      const targets = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      const target = tabs[targets[event.key]];
      showTab(target);
      target.focus();
    });
  }

  const promiseTab = tabs.find(tab => tab.dataset.tab === "promise");
  document.querySelector("[data-jump-to-promise]").addEventListener("click", () => {
    showTab(promiseTab);
    promiseTab.focus();
  });

  const initialTab = tabs.find(tab => tab.dataset.tab === params.get("tab")) ?? promiseTab;
  showTab(initialTab);
  updateProgress();
}

const menuButton = document.querySelector("[data-home-menu]");
const menu = document.getElementById(menuButton.getAttribute("aria-controls"));
function showMenu(open) {
  menu.hidden = !open;
  menuButton.setAttribute("aria-expanded", open);
  menuButton.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
}

menuButton.addEventListener("click", () => showMenu(menu.hidden));
document.addEventListener("click", event => {
  if (!menu.hidden && !menu.contains(event.target) && !menuButton.contains(event.target)) showMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !menu.hidden) {
    showMenu(false);
    menuButton.focus();
  }
});

const toast = document.querySelector(".toast");
let toastTimer;
for (const button of document.querySelectorAll("[data-notice]")) {
  button.addEventListener("click", () => {
    toast.textContent = button.dataset.notice;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
  });
}

if (document.body.dataset.page === "index") setupHome();
else setupDetail();
