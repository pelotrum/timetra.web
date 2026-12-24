// Применяем тему до загрузки стилей, чтобы при открытии не мигал светлый фон.
const systemDark = matchMedia('(prefers-color-scheme: dark)');
let themePreference;
try {
  themePreference = localStorage.getItem('timetra-theme');
} catch {
  // Если хранилище отключено, выбор действует до перезагрузки.
}
if (!['light', 'dark'].includes(themePreference)) themePreference = null;
document.documentElement.dataset.theme = themePreference ?? (systemDark.matches ? 'dark' : 'light');
