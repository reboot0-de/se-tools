import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Utils from '../modules/Utils.mjs';

describe('Utils', () =>
{
  it('isset and allset handle undefined, null, and empty strings', () =>
  {
    assert.equal(Utils.isset(undefined), false);
    assert.equal(Utils.isset(null), false);
    assert.equal(Utils.isset(''), false);
    assert.equal(Utils.isset('', false), true);
    assert.equal(Utils.isset(0), true);
    assert.equal(Utils.isset(false), true);

    assert.equal(Utils.allset('a', 0, false), true);
    assert.equal(Utils.allset('a', '', 'b'), false);
    assert.equal(Utils.allset('a', null), false);
    assert.equal(Utils.allset(), false);
  });

  it('trimSpaces collapses whitespace including tabs/newlines', () =>
  {
    assert.equal(Utils.trimSpaces('  hello   world \t\n !  '), 'hello world !');
    assert.equal(Utils.trimSpaces('   '), '');
    assert.equal(Utils.trimSpaces(null), '');
  });

  it('createList splits, trims, and removes all consecutive empty entries without skipping', () =>
  {
    assert.deepEqual(Utils.createList('a, , , b, , c', ',', true), ['a', 'b', 'c']);
    assert.deepEqual(Utils.createList('a, , b', ',', false), ['a', '', 'b']);
    assert.deepEqual(Utils.createList(null), []);
  });

  it('getRandomHexColor always generates valid 6-digit hex colors', () =>
  {
    for (let i = 0; i < 200; i++)
    {
      assert.match(Utils.getRandomHexColor(), /^#[0-9a-f]{6}$/);
    }
  });

  it('nextIterator never exceeds max even with step > 1', () =>
  {
    assert.equal(Utils.nextIterator(0, 3), 1);
    assert.equal(Utils.nextIterator(2, 3), 3);
    assert.equal(Utils.nextIterator(3, 3), 0);
    assert.equal(Utils.nextIterator(9, 10, 5), 0);
  });

  it('camelCaseToKebabCase and kebabCaseToCamelCase handle digits and symbols cleanly', () =>
  {
    assert.equal(Utils.camelCaseToKebabCase('HelloWorld'), 'hello-world');
    assert.equal(Utils.camelCaseToKebabCase('backgroundColor'), 'background-color');
    assert.equal(Utils.camelCaseToKebabCase('h1Tag'), 'h1-tag');
    assert.equal(Utils.camelCaseToKebabCase('already-kebab'), 'already-kebab');
    assert.equal(Utils.camelCaseToKebabCase('helloworld'), 'helloworld');

    assert.equal(Utils.kebabCaseToCamelCase('background-color'), 'backgroundColor');
    assert.equal(Utils.kebabCaseToCamelCase('hello-world'), 'helloWorld');
  });

  it('containsText respects caseSensitive = true', () =>
  {
    assert.equal(Utils.containsText('Hello World', 'hello', false), true);
    assert.equal(Utils.containsText('Hello World', 'hello', true), false);
    assert.equal(Utils.containsText('Hello World', 'Hello', true), true);
    assert.equal(Utils.containsText(123, '1'), null);
  });

  it('matchesRegex and matchRegexGroups validate inputs safely and reset stateful /g regexes', () =>
  {
    assert.equal(Utils.matchesRegex('abc123', /\d+/), true);
    assert.equal(Utils.matchesRegex('', /^$/), true);
    assert.equal(Utils.matchesRegex('abc', 'not-a-regex'), false);

    const globalRe = /hello/gi;
    assert.equal(Utils.matchesRegex('Hello world', globalRe), true);
    assert.equal(Utils.matchesRegex('Hello world', globalRe), true);

    const globalGroupRe = /(?<word>hello)/gi;
    assert.deepEqual({ ...Utils.matchRegexGroups('Hello', globalGroupRe) }, { word: 'Hello' });
    assert.deepEqual({ ...Utils.matchRegexGroups('Hello', globalGroupRe) }, { word: 'Hello' });

    assert.deepEqual({ ...Utils.matchRegexGroups('Chrome/127.0.0.1', /Chrome\/(?<v>[0-9.]+)/) }, { v: '127.0.0.1' });
    assert.equal(Utils.matchRegexGroups(null, /a/), null);
  });

  it('getRandomNumber and getRandomDecimal handle inverted min/max ranges safely', () =>
  {
    for (let i = 0; i < 50; i++)
    {
      const n = Utils.getRandomNumber(10, 5);
      assert.ok(n >= 5 && n <= 10);
      const d = Utils.getRandomDecimal(5, 2, 2);
      assert.ok(d >= 2 && d <= 5);
    }
  });
});
