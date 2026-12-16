const menu = document.querySelector('#menu');
const topics = document.querySelector('#topics');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  topics.classList.toggle('closed', !open);
}
toggleMenu(false);
menu.hidden = false;
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));

const headings = [...document.querySelectorAll('article h2')];
const contents = document.querySelector('#contents');
const anchors = headings.map(heading => {
  const link = document.createElement('a');
  link.href = '#' + heading.id;
  link.textContent = heading.textContent;
  contents.append(link);
  return link;
});
contents.hidden = !headings.length;
function highlightSection() {
  let index = 0;
  headings.forEach((heading, i) => {
    if (heading.getBoundingClientRect().top <= 114) index = i;
  });
  anchors.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
highlightSection();
window.addEventListener('scroll', highlightSection, {passive: true});

if (navigator.clipboard) {
  for (const pre of document.querySelectorAll('article pre')) {
    const sample = document.createElement('div');
    sample.className = 'sample';
    const copy = document.createElement('button');
    copy.textContent = 'Copy';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select text to copy';
      }
      setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
    });
    pre.replaceWith(sample);
    sample.append(pre, copy);
  }
}

// Index only chapter text, on the first search. The guide works without scripts.
const search = document.querySelector('#search');
const finder = document.querySelector('#finder');
const input = finder.querySelector('input');
const statusLine = finder.querySelector('[role=status]');
const results = document.querySelector('#results');
const chapters = [...topics.querySelectorAll('a')];
const index = new Map();
let loading = false;
async function readChapter(link) {
  let doc = document;
  if (!link.hasAttribute('aria-current')) {
    const response = await fetch(link.href);
    if (!response.ok) throw new Error(response.statusText);
    doc = new DOMParser().parseFromString(await response.text(), 'text/html');
  }
  const sections = [];
  const preview = doc.querySelector('.edition').textContent.includes('Unreleased');
  for (const child of doc.querySelector('article').children) {
    if (child.matches('h1,h2')) {
      const title = child.textContent;
      sections.push({
        title,
        chapter: (preview ? 'Unreleased · ' : '') + link.textContent,
        href: link.href + (child.id ? '#' + child.id : ''),
        text: (link.textContent + ' ' + title).toLowerCase()
      });
    } else {
      sections[sections.length - 1].text += ' ' + child.textContent.toLowerCase();
    }
  }
  index.set(link, sections);
}
function showResults() {
  const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let matches = chapters.map(link => ({href: link.href, title: link.textContent}));
  if (words.length) {
    const score = item => words.filter(word => item.title.toLowerCase().includes(word)).length;
    matches = chapters.flatMap(link => index.get(link) || [])
      .filter(item => words.every(word => item.text.includes(word)))
      .sort((a, b) => score(b) - score(a));
  }
  statusLine.textContent = !words.length ? 'Browse chapters' : loading ? 'Searching…'
    : (matches.length ? matches.length + (matches.length === 1 ? ' result' : ' results') : 'No results. Try a command name or shortcut.')
      + (index.size < chapters.length ? ' Some chapters could not be loaded.' : '');
  results.replaceChildren();
  for (const item of matches) {
    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.title;
    if (item.chapter) {
      const label = document.createElement('small');
      label.textContent = item.chapter;
      link.append(label);
    }
    link.addEventListener('click', () => finder.close());
    results.append(link);
  }
  results.scrollTop = 0;
}
async function openSearch() {
  finder.showModal();
  input.select();
  showResults();
  if (loading || index.size === chapters.length) return;
  loading = true;
  await Promise.allSettled(chapters.filter(link => !index.has(link)).map(readChapter));
  loading = false;
  showResults();
}
if (finder.showModal) search.hidden = false;
search.addEventListener('click', openSearch);
input.addEventListener('input', showResults);
document.addEventListener('keydown', event => {
  if (!finder.open && !search.hidden && event.key === '/' && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    openSearch();
  }
});
finder.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target === input) {
    event.preventDefault();
    results.firstElementChild?.click();
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const link = event.target.closest('a');
    if (event.key === 'ArrowUp') (link?.previousElementSibling || input).focus();
    else (link ? link.nextElementSibling : results.firstElementChild)?.focus();
  }
});
