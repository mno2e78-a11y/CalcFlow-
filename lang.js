/* CalcFlow translation loader: one language + one page JSON file per view. */
(function () {
  'use strict';

  const SUPPORTED_LANGUAGES = ['en', 'ar', 'fr', 'es'];
  const RTL_LANGUAGES = new Set(['ar']);
  const STORAGE_KEY = 'calcflow-lang';
  const pageName = (document.body && document.body.dataset.page) || 'home';
  let activeLanguage = 'en';
  let activeTranslations = {};
  let requestVersion = 0;

  function readSavedLanguage() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en';
    } catch (error) {
      return 'en';
    }
  }

  function setDocumentLanguage(language) {
    document.documentElement.lang = language;
    document.documentElement.dir = RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
    document.body.dataset.lang = language;
  }

  function persistLanguage(language) {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch (error) {
      // Storage can be unavailable in restricted or private browsing contexts.
    }
  }

  function getTranslation(language, key) {
    if (language === activeLanguage && Object.prototype.hasOwnProperty.call(activeTranslations, key)) {
      return activeTranslations[key];
    }
    return key;
  }

  function translateAttributes(language) {
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (element) {
      const key = element.dataset.i18nPlaceholder;
      element.setAttribute('placeholder', getTranslation(language, key));
    });

    document.querySelectorAll('[data-i18n-title]').forEach(function (element) {
      const key = element.dataset.i18nTitle;
      element.setAttribute('title', getTranslation(language, key));
    });

    document.querySelectorAll('[data-i18n-aria-label]').forEach(function (element) {
      const key = element.dataset.i18nAriaLabel;
      element.setAttribute('aria-label', getTranslation(language, key));
    });
  }

  function translateDOM(language) {
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      const key = element.dataset.i18n;
      const value = getTranslation(language, key);
      if (element.dataset.i18nHtml === 'true') {
        element.innerHTML = value;
      } else {
        element.textContent = value;
      }
    });

    translateAttributes(language);

    document.querySelectorAll('.language-select').forEach(function (select) {
      select.value = language;
    });

    const yearElement = document.getElementById('currentYear');
    if (yearElement) {
      yearElement.textContent = String(new Date().getFullYear());
    }
  }

  async function fetchPageTranslations(language) {
    const response = await fetch('./locales/' + language + '/' + pageName + '.json');
    if (!response.ok) {
      throw new Error('Translation file not found: ' + language + '/' + pageName);
    }
    return response.json();
  }

  async function loadLanguage(language, persist) {
    const nextLanguage = SUPPORTED_LANGUAGES.includes(language) ? language : 'en';
    const currentRequest = ++requestVersion;

    // Direction and native document language change immediately, before the JSON arrives.
    setDocumentLanguage(nextLanguage);
    if (persist !== false) {
      persistLanguage(nextLanguage);
    }

    let translations;
    try {
      translations = await fetchPageTranslations(nextLanguage);
    } catch (error) {
      if (nextLanguage === 'en') {
        translations = {};
      } else {
        try {
          translations = await fetchPageTranslations('en');
        } catch (fallbackError) {
          translations = {};
        }
      }
    }

    // Ignore a slower response if the visitor has already selected another language.
    if (currentRequest !== requestVersion) {
      return;
    }

    activeLanguage = nextLanguage;
    activeTranslations = translations;
    translateDOM(nextLanguage);
    document.dispatchEvent(new CustomEvent('calcflow:languagechange', {
      detail: { language: nextLanguage, page: pageName }
    }));
  }

  function setupLanguageControls() {
    document.querySelectorAll('.language-select').forEach(function (select) {
      select.addEventListener('change', function (event) {
        loadLanguage(event.target.value, true);
      });
    });

    const menuButton = document.getElementById('menuButton');
    const mobileMenu = document.getElementById('mobileMenu');
    if (menuButton && mobileMenu) {
      menuButton.addEventListener('click', function () {
        const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
        menuButton.setAttribute('aria-expanded', String(!isOpen));
        mobileMenu.classList.toggle('hidden', isOpen);
      });

      mobileMenu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          menuButton.setAttribute('aria-expanded', 'false');
          mobileMenu.classList.add('hidden');
        });
      });
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
      return;
    }

    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function (error) {
        console.warn('CalcFlow service worker registration failed:', error);
      });
    });
  }

  function init() {
    const savedLanguage = readSavedLanguage();
    setDocumentLanguage(savedLanguage);
    setupLanguageControls();
    registerServiceWorker();
    window.CalcFlow = {
      loadLanguage: loadLanguage,
      getTranslation: getTranslation,
      getPage: function () { return pageName; },
      getLanguage: function () { return activeLanguage; }
    };
    loadLanguage(savedLanguage, false);
  }

  // Set direction as early as possible to prevent an RTL layout jump while JSON loads.
  setDocumentLanguage(readSavedLanguage());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
