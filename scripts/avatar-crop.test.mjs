import { describe, expect, it } from 'vitest';
import { cropBox } from './avatar-crop.mjs';

describe('cropBox', () => {
  it('takes the centred largest square by default', () => {
    expect(cropBox(736, 981)).toEqual({ left: 0, top: 123, width: 736, height: 736 });
    expect(cropBox(1200, 675)).toEqual({ left: 263, top: 0, width: 675, height: 675 });
    expect(cropBox(400, 400)).toEqual({ left: 0, top: 0, width: 400, height: 400 });
  });

  it('zooms around the focus point', () => {
    expect(cropBox(676, 1200, { zoom: 1.6, y: 0.645 })).toEqual({
      left: 127,
      top: 563,
      width: 423,
      height: 423,
    });
  });

  it('clamps the square inside the image', () => {
    expect(cropBox(735, 891, { y: 0 })).toMatchObject({ top: 0 });
    expect(cropBox(735, 891, { y: 1 })).toMatchObject({ top: 156 });
    expect(cropBox(500, 300, { x: 1, zoom: 2 })).toEqual({
      left: 350,
      top: 75,
      width: 150,
      height: 150,
    });
  });

  it('never zooms out past the image', () => {
    expect(cropBox(300, 200, { zoom: 0.5 })).toEqual(cropBox(300, 200));
  });
});
