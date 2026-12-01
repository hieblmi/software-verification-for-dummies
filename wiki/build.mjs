import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const output = 'dist';
const series = 'Software Verification for Dummies';
const repository = 'https://github.com/hieblmi/software-verification-for-dummies';
const books = [
  { source: '../TUTORIAL.md', pdf: '../software-verification-for-dummies.pdf' },
  { source: '../part2/TUTORIAL.md', pdf: '../part2/part-2.pdf' },
];

function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

const parts = books.map(({source, pdf}, index) => {
  const number = index + 1;
  const [opening, ...chapters] = fs.readFileSync(source, 'utf8').trim().split(/^## /m);
  const [, title, introduction] = opening.match(/^# [^\n]+\n\n\*Part \d+ · ([^\n]+)\*\n\n([\s\S]*)$/);
  const sections = [{ id: 'introduction', title: 'Introduction', content: introduction }];
  for (const chapter of chapters) {
    const [heading, ...lines] = chapter.trim().split('\n');
    // Keep the anchors from the first wiki edition, including its punctuation rules.
    const id = heading.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
    sections.push({ id, title: heading, content: lines.join('\n') });
  }
  return { number, title, sections, file: `part-${number}.html`, pdf };
});

function sectionList(part, isReading = false) {
  return `<ul class="section-list">${part.sections.map(({ id, title }, i) => {
    const href = (isReading ? '' : part.file) + '#' + id;
    const state = isReading ? ` data-section="${id}"${i === 0 ? ' aria-current="location"' : ''}` : '';
    return `<li><a href="${href}"${state}>${escape(title)}</a></li>`;
  }).join('')}</ul>`;
}

function contents() {
  return `<h1>${series}</h1><h2 class="contents-title">Table of contents</h2>${parts.map(part =>
    `<section class="contents-part"><p class="part-number">Part ${part.number}</p>
     <h3><a href="${part.file}">${escape(part.title)}</a></h3>${sectionList(part)}</section>`
  ).join('')}`;
}

function reader(part) {
  return `<div class="opening" id="introduction"><p class="part-number">Part ${part.number}</p>
    <h1>${escape(part.title)}</h1>${marked.parse(part.sections[0].content)}</div>
    ${part.sections.slice(1).map(s =>
      `<section class="chapter" id="${s.id}"><h2>${escape(s.title)}</h2>${marked.parse(s.content)}</section>`
    ).join('')}`;
}

function sidebar(current) {
  const currentLabel = current ? `Part ${current.number} · Introduction` : 'Table of contents';
  return `<aside>
    <button class="menu-button" aria-expanded="false" aria-controls="series-nav" type="button" hidden>
      <span class="menu-action">Contents</span><span class="mobile-location">${currentLabel}</span></button>
    <nav id="series-nav" aria-label="Series navigation">
      <a class="toc-link" href="contents.html"${current ? '' : ' aria-current="page"'}>Table of contents</a>
      ${parts.map(part => `<div class="nav-part">
        <a class="part-link" href="${part.file}"${part === current ? ' aria-current="page"' : ''}>
        <span class="part-number">Part ${part.number}</span>${escape(part.title)}</a>
        ${part === current ? sectionList(part, true) : ''}</div>`).join('')}
    </nav></aside>`;
}

function page(current) {
  const title = current ? `Part ${current.number} · ${current.title}` : 'Table of contents';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | ${series}</title><link rel="stylesheet" href="style.css">
<script src="navigation.js" defer></script></head><body data-part="${current?.number || ''}">
<a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="index.html">${series}</a><nav aria-label="Resources">
${current ? `<a href="part-${current.number}.pdf">Read PDF</a>` : ''}<a href="${repository}">GitHub source</a></nav></header>
<div class="layout">${sidebar(current)}<main id="main">${current ? reader(current) : contents()}</main></div>
</body></html>`;
}

fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(output + '/contents.html', page(null));
for (const part of parts) {
  fs.writeFileSync(output + '/' + part.file, page(part));
  fs.copyFileSync(part.pdf, `${output}/part-${part.number}.pdf`);
}
fs.copyFileSync(output + '/' + parts[0].file, output + '/index.html');
for (const asset of ['style.css', 'navigation.js']) fs.copyFileSync(asset, output + '/' + asset);
