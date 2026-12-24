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
