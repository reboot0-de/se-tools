import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import DOM from '../modules/DOM.mjs';
import { createMockWindow, MockElement } from './helpers/mockDom.mjs';

describe('DOM', () =>
{
  let prevWindow;
  let prevDocument;
  let root;

  beforeEach(() =>
  {
    prevWindow = globalThis.window;
    prevDocument = globalThis.document;
    const mock = createMockWindow();
    globalThis.window = mock.window;
    globalThis.document = mock.document;
    root = mock.root;
  });

  afterEach(() =>
  {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  });

  it('onEach works with CSS selectors, NodeLists, and single Elements', () =>
  {
    const el1 = new MockElement('div', { class: 'item', id: 'one' });
    const el2 = new MockElement('div', { class: 'item', id: 'two' });
    root.appendChild(el1);
    root.appendChild(el2);

    DOM.addClass('.item', 'active');
    assert.equal(el1.classList.contains('active'), true);
    assert.equal(el2.classList.contains('active'), true);

    DOM.addClass(el1, 'solo');
    assert.equal(el1.classList.contains('solo'), true);
    assert.equal(el2.classList.contains('solo'), false);

    DOM.setText(el2, 'Updated');
    assert.equal(el2.innerText, 'Updated');
  });

  it('getCSS, getCSSInt, getCSSFloat work with camelCase, kebab-case, custom props, and missing elements', () =>
  {
    const el = new MockElement('div', { id: 'box' });
    root.appendChild(el);

    DOM.setCSSProp(el, 'background-color', 'rgb(255, 0, 0)');
    DOM.setCSSProp(el, 'fontSize', '16.5px');
    DOM.setCSSProp(el, '--brand-color', '#9146ff');

    assert.equal(DOM.getCSS('#box', 'background-color'), 'rgb(255, 0, 0)');
    assert.equal(DOM.getCSS('#box', 'backgroundColor'), 'rgb(255, 0, 0)');
    assert.equal(DOM.getCSS('#box', '--brand-color'), '#9146ff');
    assert.equal(DOM.getCSSInt('#box', 'font-size'), 16);
    assert.equal(DOM.getCSSFloat('#box', 'fontSize'), 16.5);
    assert.equal(DOM.getCSS('#does-not-exist', 'color'), null);
  });

  it('setCSS overwrites existing inline styles with an object', () =>
  {
    const el = new MockElement('div', { id: 'styled' });
    root.appendChild(el);

    DOM.setCSSProp(el, 'color', 'red');
    DOM.setCSS(el, { maxWidth: '50%', 'margin-top': '10px', '--gap': '8px' });

    assert.equal(DOM.getCSS(el, 'color'), '');
    assert.equal(DOM.getCSS(el, 'max-width'), '50%');
    assert.equal(DOM.getCSS(el, 'margin-top'), '10px');
    assert.equal(DOM.getCSS(el, '--gap'), '8px');

    // Passing null or undefined clears inline styles instead of stringifying "null"/"undefined"
    DOM.setCSSProp(el, 'max-width', null);
    DOM.mergeCSS(el, { 'margin-top': undefined });
    assert.equal(DOM.getCSS(el, 'max-width'), '');
    assert.equal(DOM.getCSS(el, 'margin-top'), '');
  });

  it('hasAttr returns true for empty attributes, and data attributes accept camelCase, kebab-case, and data-* names', () =>
  {
    const a = new MockElement('button', { id: 'btn', class: 'tag', disabled: '' });
    const b = new MockElement('button', { class: 'tag' });
    root.appendChild(a);
    root.appendChild(b);

    assert.equal(DOM.hasAttr('#btn', 'disabled'), true);
    assert.equal(DOM.hasAttr('#btn', 'missing'), false);

    DOM.setDataAttr([a, b], 'msg-id', 'abc-123');
    assert.equal(a.dataset.msgId, 'abc-123');
    assert.equal(b.dataset.msgId, 'abc-123');
    assert.equal(DOM.hasDataAttr(a, 'msgId'), true);
    assert.equal(DOM.hasDataAttr(a, 'msg-id'), true);
    assert.equal(DOM.hasDataAttr(a, 'data-msg-id'), true);
    assert.equal(DOM.getDataAttr(a, 'data-msg-id'), 'abc-123');

    DOM.remDataAttr('.tag', 'data-msg-id');
    assert.equal(DOM.hasDataAttr(a, 'msgId'), false);
    assert.equal(DOM.hasDataAttr(b, 'msg-id'), false);
    assert.doesNotThrow(() => DOM.setDataAttr('#missing', 'k', 'v'));
  });

  it('updateAudioSrc / updateVideoSrc enforce MIME types and call load()', () =>
  {
    const audio = new MockElement('audio', { id: 'a1' });
    const src = new MockElement('source', { type: 'audio/mpeg', src: 'old.mp3' });
    audio.appendChild(src);
    root.appendChild(audio);

    // Mismatched MIME type should be ignored
    DOM.updateSrc('#a1', 'wrong.mp4', 'video/mp4');
    assert.equal(src.src, 'old.mp3');
    assert.equal(audio.loadCount, 0);

    // Matching MIME type should update and reload
    DOM.updateSrc('#a1', 'new.mp3', 'audio/mpeg');
    assert.equal(src.src, 'new.mp3');
    assert.equal(audio.loadCount, 1);

    // Direct src audio without <source>
    const directAudio = new MockElement('audio', { id: 'a2', src: 'old.wav' });
    root.appendChild(directAudio);
    DOM.updateSrc('#a2', 'new.wav');
    assert.equal(directAudio.src, 'new.wav');
    assert.equal(directAudio.loadCount, 1);
  });

  it('setVolume clamps out-of-range values and updates all matching elements', () =>
  {
    const a = new MockElement('audio', { class: 'media' });
    const v = new MockElement('video', { class: 'media' });
    root.appendChild(a);
    root.appendChild(v);

    DOM.setVolume('.media', 150);
    assert.equal(a.volume, 1);
    assert.equal(v.volume, 1);

    DOM.setVolume('.media', -20);
    assert.equal(a.volume, 0);
    assert.equal(v.volume, 0);

    DOM.setVolume('.media', 50);
    assert.equal(a.volume, 0.5);
    assert.equal(v.volume, 0.5);
  });
});
