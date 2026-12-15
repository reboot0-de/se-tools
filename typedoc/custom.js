/**
 * Custom TypeDoc enhancements for se-tools (Reboot0's Widget Tools v2):
 * 1. Default theme to dark and move the theme switcher into the top header toolbar.
 * 2. Keep the Settings panel collapsed by default.
 * 3. Open top-level left sidebar category expanders by default unless explicitly closed by the user.
 * 4. Normalize relative base links across nested pages.
 * 5. Wrap Markdown tables in a scrollable container so they never overflow .col-content.
 */
(() =>
{
  const THEME_KEY = 'tsd-theme';
  const SETTINGS_ACCORDION_KEY = 'tsd-accordion-settings';

  const rawBase = document.documentElement.dataset.base || './';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  // 1. Default theme to dark if the user has not chosen a preference yet
  const themeSelect = document.getElementById('tsd-theme');
  let storedTheme = null;
  try
  {
    storedTheme = localStorage.getItem(THEME_KEY);
    if (!storedTheme)
    {
      storedTheme = 'dark';
      localStorage.setItem(THEME_KEY, 'dark');
    }
  }
  catch
  {
    storedTheme = 'dark';
  }

  document.documentElement.dataset.theme = storedTheme;
  if (themeSelect instanceof HTMLSelectElement)
  {
    themeSelect.value = storedTheme;
  }

  // 2. Move the theme switcher into the top header toolbar
  const themeToggle = document.querySelector('.tsd-navigation.settings .tsd-theme-toggle');
  const toolbarContents = document.querySelector('.tsd-toolbar-contents');
  const searchTrigger = document.getElementById('tsd-search-trigger');

  if (themeToggle && toolbarContents)
  {
    themeToggle.classList.add('tsd-toolbar-theme');
    if (searchTrigger)
    {
      toolbarContents.insertBefore(themeToggle, searchTrigger);
    }
    else
    {
      toolbarContents.appendChild(themeToggle);
    }
  }

  // 3. Ensure the Settings accordion is closed by default
  const settingsDetails = document.querySelector('.tsd-navigation.settings details.tsd-accordion');
  if (settingsDetails instanceof HTMLDetailsElement)
  {
    let storedSettingsOpen = null;
    try
    {
      storedSettingsOpen = localStorage.getItem(SETTINGS_ACCORDION_KEY);
    }
    catch
    {
      storedSettingsOpen = null;
    }

    if (storedSettingsOpen === null)
    {
      settingsDetails.open = false;
    }
  }

  // 4. Open top-level left sidebar category expanders by default (respecting explicit user toggles)
  const navContainer = document.getElementById('tsd-nav-container');
  const openTopLevelNavGroups = () =>
  {
    if (!navContainer) { return false; }
    const topDetails = navContainer.querySelectorAll(':scope > li > details.tsd-accordion');
    if (topDetails.length === 0) { return false; }

    for (const details of topDetails)
    {
      if (!(details instanceof HTMLDetailsElement)) { continue; }
      const summary = details.querySelector(':scope > summary');
      const rawKey = summary?.dataset?.key
        ?? summary?.textContent?.trim().replace(/\s+/g, '-').toLowerCase();
      const storageKey = rawKey ? `tsd-accordion-${rawKey}` : null;

      let storedState = null;
      if (storageKey)
      {
        try
        {
          storedState = localStorage.getItem(storageKey);
        }
        catch
        {
          storedState = null;
        }
      }

      if (storedState === null)
      {
        details.open = true;
      }
    }

    return true;
  };

  if (navContainer && !openTopLevelNavGroups())
  {
    const observer = new MutationObserver(() =>
    {
      if (openTopLevelNavGroups())
      {
        observer.disconnect();
      }
    });
    observer.observe(navContainer, { childList: true });
  }

  // 5. Fix relative "Getting Started" links across nested pages
  for (const link of document.querySelectorAll('a[href="index.html"]'))
  {
    link.setAttribute('href', `${base}index.html`);
  }

  // 6. Wrap typography tables in a responsive scroll container to prevent horizontal overflow
  for (const table of document.querySelectorAll('.tsd-typography table'))
  {
    if (table.parentElement?.classList.contains('tsd-table-wrap')) { continue; }
    const wrapper = document.createElement('div');
    wrapper.className = 'tsd-table-wrap';
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  }
})();
