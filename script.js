const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const week = document.querySelector('.caption button');
const subjects = document.querySelectorAll('.grid span');
let even = false;
week.onclick = () => {
  even = !even;
  week.textContent = (even ? 'Чётная' : 'Нечётная') + ' неделя ⇄';
  // Индексы считаются по строкам без времени и заголовков. Повторный обмен возвращает исходную неделю.
  for (const [a,b] of [[0,6],[4,10],[2,8]]) {
    const x = subjects[a], y = subjects[b];
    [x.textContent,y.textContent] = [y.textContent,x.textContent];
    [x.className,y.className] = [y.className,x.className];
    if (!reduced.matches) for (const cell of [x,y]) cell.animate([{transform:'scale(.82)',opacity:.4},{}],350);
  }
};

// Показываем анимацию один раз, чтобы карточки не мигали при обратной прокрутке.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.style.animation = 'rise .6s both';
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('article,.questions').forEach(section => observer.observe(section));
}

// Данные берём из репозитория приложения, а не из репозитория сайта.
async function release() {
  const result = await fetch('https://api.github.com/repos/keshtoim/Timetra/releases/latest', {credentials:'omit'});
  if (!result.ok) return;
  const data = await result.json();
  const asset = data.assets.find(file => file.name === 'Timetra.exe' && file.state === 'uploaded');
  // Дата публикации по UTC одинакова для всех часовых поясов.
  const date = new Date(data.published_at).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const label = document.querySelector('.version');
  label.textContent = `Версия ${data.tag_name.replace(/^v/,'')} от ${date} · x64`;
  // Если в выпуске нет готового EXE, обе кнопки ведут на страницу релиза, а не на архив исходников.
  for (const link of document.querySelectorAll('.download')) {
    if (asset) link.href = asset.browser_download_url;
    else {
      link.href = label.href;
      link.textContent = 'К релизу на GitHub';
      label.textContent = 'В последнем выпуске нет Timetra.exe';
    }
  }
}
// При недоступности API остаётся прямая ссылка на последний выпуск.
release().catch(() => {});

// Показываем подтверждение только после записи в буфер обмена.
const email = document.querySelector('#email');
const copyStatus = document.querySelector('#copy-status');
let hideStatus;
email.addEventListener('click', async () => {
  const address = email.querySelector('span');
  clearTimeout(hideStatus);
  copyStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(address.textContent);
    copyStatus.textContent = 'Адрес скопирован';
  } catch {
    // При запрете доступа оставляем адрес выделенным для ручного копирования.
    window.getSelection()?.selectAllChildren(address);
    copyStatus.textContent = 'Скопируйте выделенный адрес вручную';
  }
  hideStatus = setTimeout(() => { copyStatus.textContent = ''; }, 2600);
});

// Один индекс управляет снимком на странице и в полноэкранном просмотре.
const gallery = document.querySelector('.gallery');
const screens = [...gallery.querySelectorAll('.screens a')];
const shot = gallery.querySelector('.shot');
const viewer = gallery.querySelector('dialog');
const [prev, next, zoom, closeViewer] = viewer.querySelectorAll('button');
const viewport = viewer.querySelector('.viewport');

// В увеличенном виде прокрутка перемещает снимок, а не переключает разделы.
function setZoom(enabled, x = 0.5, y = 0.5) {
  viewport.classList.toggle('zoomed', enabled);
  zoom.setAttribute('aria-pressed', String(enabled));
  zoom.setAttribute('aria-label', enabled ? 'Вписать снимок в экран' : 'Увеличить снимок');
  zoom.textContent = enabled ? '−' : '+';
  viewport.scrollLeft = enabled ? x * viewport.scrollWidth - viewport.clientWidth / 2 : 0;
  viewport.scrollTop = enabled ? y * viewport.scrollHeight - viewport.clientHeight / 2 : 0;
}
zoom.onclick = () => setZoom(!viewport.classList.contains('zoomed'));
viewport.querySelector('img').onclick = event => {
  if (viewport.classList.contains('zoomed')) return setZoom(false);
  const image = event.currentTarget;
  const scale = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight);
  if (!Number.isFinite(scale)) return;
  setZoom(true, 0.5 + (event.offsetX - image.clientWidth / 2) / (image.naturalWidth * scale),
    0.5 + (event.offsetY - image.clientHeight / 2) / (image.naturalHeight * scale));
};
let current = 0;

function showScreen(index) {
  setZoom(false);
  screens[current].removeAttribute('aria-current');
  current = (index + screens.length) % screens.length;
  const screen = screens[current];
  screen.setAttribute('aria-current', 'true');
  shot.href = screen.href;
  gallery.querySelector('p').textContent = screen.dataset.caption;
  viewer.querySelector('strong').textContent = screen.textContent;
  for (const image of gallery.querySelectorAll('img')) {
    image.src = screen.href;
    image.alt = `Timetra: ${screen.textContent}`;
    if (!reduced.matches) image.animate([{opacity: .45}, {opacity: 1}], 250);
  }
}

screens.forEach((screen, index) => screen.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  showScreen(index);
}));
shot.addEventListener('click', event => {
  if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  viewer.showModal();
  showScreen(current);
});
prev.onclick = () => showScreen(current - 1);
next.onclick = () => showScreen(current + 1);
closeViewer.onclick = () => viewer.close();
gallery.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft') showScreen(current - 1);
  if (event.key === 'ArrowRight') showScreen(current + 1);
});

// Вертикальная прокрутка и масштабирование двумя пальцами остаются у браузера.
for (const surface of [shot, viewer.querySelector('img')]) {
  let start;
  surface.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  surface.addEventListener('touchend', event => {
    if (!start || viewport.classList.contains('zoomed') || window.visualViewport?.scale > 1) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
      event.preventDefault();
      showScreen(current + (dx < 0 ? 1 : -1));
    }
    start = null;
  }, {passive:false});
}

// Не сбрасываем выбранный раздел при смене темы.
const themeButton = document.querySelector('#theme');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  themeButton.title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  themeButton.setAttribute('aria-label', themeButton.title);
  for (const screen of screens) {
    const file = screen.pathname.split('/').pop();
    screen.href = `./screenshots/${dark ? '' : 'light/'}${file}`;
  }
  const url = screens[current].href;
  shot.href = url;
  shot.querySelector('img').src = url;
  if (viewer.open) viewer.querySelector('img').src = url;
}

applyTheme(document.documentElement.dataset.theme);
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  themePreference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(themePreference);
  try {
    localStorage.setItem('timetra-theme', themePreference);
  } catch {
    // Браузер может запрещать запись настроек.
  }
});
systemDark.addEventListener('change', event => {
  if (!themePreference) applyTheme(event.matches ? 'dark' : 'light');
});
