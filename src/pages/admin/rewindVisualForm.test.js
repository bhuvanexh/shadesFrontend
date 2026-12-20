import { describe, expect, it } from 'vitest';
import { TEMPLATE_FIELDS, TEMPLATE_LABEL, paramsFor, visualBody } from './rewindVisualForm';

describe('admin Rewind visual form', () => {
  it('has a form for every template', () => {
    expect(Object.keys(TEMPLATE_FIELDS).sort()).toEqual(Object.keys(TEMPLATE_LABEL).sort());
  });
  it('keeps what applies when switching templates; stations become text', () => {
    expect(paramsFor('metro', { line: 'red', stations: ['A', 'B'], caption: 'x' })).toEqual({
      line: 'red',
      stations: 'A, B',
    });
    expect(paramsFor('ticker', { to: 500 })).toEqual({ to: '500' });
  });
  it('types the body: numbers, station lists, the image by its page link', () => {
    expect(
      visualBody({
        template: 'ticker',
        params: { from: '0', to: '1,00,000', unit: '₹', label: '' },
        image: { source: 'commons', pageUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg' },
        youtube: ' ',
      }),
    ).toEqual({
      template: 'ticker',
      params: { from: 0, to: 100000, unit: '₹' },
      commonsUrl: 'https://commons.wikimedia.org/wiki/File:X.jpg',
      giphyUrl: null,
      youtubeUrl: null,
    });
    expect(
      visualBody({ template: 'metro', params: { line: 'red', stations: 'A, B ,, C' } }).params,
    ).toEqual({
      line: 'red',
      stations: ['A', 'B', 'C'],
    });
  });
  it('quiet cards send remember with nothing else', () => {
    expect(visualBody({ template: 'sticker', params: { caption: 'x' }, quiet: true })).toEqual({
      template: 'remember',
      params: {},
      commonsUrl: null,
      giphyUrl: null,
      youtubeUrl: null,
    });
  });
});
