const textEl = document.querySelector('#text');
const authorEl = document.querySelector('#author');
const newQuoteBtn = document.querySelector('#new-quote');
const quoteBoxEl = document.querySelector('#quote-box');
const copyBtn = document.querySelector('#copy-quote');
const favoriteBtn = document.querySelector('#favorite-quote');
const favoritesToggle = document.querySelector('#favorites-toggle');
const favoritesContent = document.querySelector('#favorites-content');
const favoritesList = document.querySelector('#favorites-list');
const favoritesCount = document.querySelector('#favorites-count');
const favoritesEmpty = document.querySelector('#favorites-empty');
const toast = document.querySelector('#toast');

const STORAGE_KEY = 'quote-machine-favorites';
let currentQuote = null;
let favorites = loadFavorites();
let toastTimer = null;

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error('Could not load favorite quotes:', error);
    return [];
  }
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
}

function quoteIsFavorite() {
  return currentQuote
    && favorites.some((quote) => quote.quote === currentQuote.quote && quote.author === currentQuote.author);
}

function updateFavoriteButton() {
  const isFavorite = quoteIsFavorite();
  favoriteBtn.classList.toggle('is-favorite', isFavorite);
  favoriteBtn.setAttribute('aria-pressed', String(isFavorite));
  favoriteBtn.setAttribute('aria-label', isFavorite ? 'Remove quote from favorites' : 'Add quote to favorites');
  favoriteBtn.title = isFavorite ? 'Remove from favorites' : 'Favorite quote';
}

function renderFavorites() {
  favoritesList.textContent = '';
  favoritesCount.textContent = String(favorites.length);
  favoritesEmpty.hidden = favorites.length !== 0;

  favorites.forEach((quote) => {
    const item = document.createElement('li');
    item.className = 'favorite-item';

    const quoteText = document.createElement('blockquote');
    quoteText.textContent = `“${quote.quote}”`;

    const author = document.createElement('cite');
    author.textContent = quote.author;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-favorite';
    removeBtn.setAttribute('aria-label', `Remove quote by ${quote.author}`);
    removeBtn.title = 'Remove favorite';
    removeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6M14 10v6"/></svg>';
    removeBtn.addEventListener('click', () => {
      favorites = favorites.filter((itemQuote) =>
        itemQuote.quote !== quote.quote || itemQuote.author !== quote.author
      );
      saveFavorites();
      renderFavorites();
      updateFavoriteButton();
    });

    item.append(quoteText, author, removeBtn);
    favoritesList.append(item);
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1800);
}

async function copyQuote() {
  if (!currentQuote) return;

  const text = `“${currentQuote.quote}” — ${currentQuote.author}`;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.append(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      if (!copied) throw new Error('The fallback copy command failed');
    }
    showToast('Copied!');
  } catch (error) {
    console.error('Could not copy quote:', error);
    showToast('Copy failed');
  }
}

function toggleFavorite() {
  if (!currentQuote) return;

  if (quoteIsFavorite()) {
    favorites = favorites.filter((quote) =>
      quote.quote !== currentQuote.quote || quote.author !== currentQuote.author
    );
  } else {
    favorites.push({ quote: currentQuote.quote, author: currentQuote.author });
  }

  saveFavorites();
  renderFavorites();
  updateFavoriteButton();
}

async function getQuote() {
  newQuoteBtn.disabled = true;
  quoteBoxEl.setAttribute('aria-busy', 'true');
  textEl.textContent = 'Loading quote…';
  authorEl.textContent = '';
  currentQuote = null;
  updateFavoriteButton();

  try {
    const res = await fetch('https://dummyjson.com/quotes/random');
    if (!res.ok) throw new Error(`Request failed with status ${res.status}`);

    const data = await res.json();
    if (typeof data.quote !== 'string' || !data.quote.trim()
      || typeof data.author !== 'string' || !data.author.trim()) {
      throw new Error('The API returned an invalid quote');
    }

    textEl.textContent = data.quote;
    authorEl.textContent = data.author;
    currentQuote = { quote: data.quote, author: data.author };
    updateFavoriteButton();
  } catch (error) {
    textEl.textContent = 'Could not load a quote. Check your connection and try again.';
    authorEl.textContent = '';
    console.error('Quote request failed:', error);
  } finally {
    newQuoteBtn.disabled = false;
    quoteBoxEl.setAttribute('aria-busy', 'false');
  }
}

newQuoteBtn.addEventListener('click', getQuote);
copyBtn.addEventListener('click', copyQuote);
favoriteBtn.addEventListener('click', toggleFavorite);
favoritesToggle.addEventListener('click', () => {
  const isOpen = favoritesToggle.getAttribute('aria-expanded') === 'true';
  favoritesToggle.setAttribute('aria-expanded', String(!isOpen));
  favoritesContent.hidden = isOpen;
});

renderFavorites();
getQuote();
