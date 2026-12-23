import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Collects many simple shapes into a few big ones. Each thing in the room would otherwise be its own
// draw call; merged, the whole room is about a dozen. Every point carries its colour, its place on the
// texture sheet, and the piece of furniture it belongs to (centre + delay), so the graphics chip can
// make each piece pop in without any work here.

const DEG = Math.PI / 180;
const tint = new Color();

export default class Kit {
  /** sheet: { w, h, cells: { id: [x, y, w, h] | { x, y, w, h } } } — needs a white `plain` cell. */
  constructor(sheet) {
    this.sheet = sheet;
    this.bins = {};
    this.base = new Matrix4();
    this.pop = [0, 0, 0, -9];
    this.count = 0;
  }

  /** A piece of furniture at x, y, z, turned by `turn` degrees. `still` pieces don't pop in. */
  piece(x, y, z, turn, build, { still = false, delay = null } = {}) {
    const [base, pop] = [this.base, this.pop];
    this.base = new Matrix4()
      .makeRotationY(turn * DEG)
      .setPosition(x, y, z)
      .premultiply(base);
    if (!still) {
      const p = new Vector3().setFromMatrixPosition(this.base);
      this.pop = [p.x, p.y, p.z, delay ?? 0.12 + this.count * 0.06];
      this.count += 1;
    }
    build(this);
    this.base = base;
    this.pop = pop;
    return this;
  }

  add(
    geo,
    colour,
    x = 0,
    y = 0,
    z = 0,
    { r = [0, 0, 0], s = [1, 1, 1], cell, bin = 'matte' } = {},
  ) {
    const m = new Matrix4()
      .compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(...r)),
        new Vector3(...s),
      )
      .premultiply(this.base);
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
    const n = g.attributes.position.count;
    const uv = g.attributes.uv.array;
    const { w: W, h: H, cells } = this.sheet;
    const c = cell === 'full' ? [0, 0, W, H] : cells[cell || 'plain'];
    const [cx, cy, cw, ch] = Array.isArray(c) ? c : [c.x, c.y, c.w, c.h];
    const flat = !cell;
    for (let i = 0; i < n; i += 1) {
      const u = flat ? 0.5 : Math.min(0.998, Math.max(0.002, uv[i * 2]));
      const v = flat ? 0.5 : Math.min(0.998, Math.max(0.002, uv[i * 2 + 1]));
      uv[i * 2] = (cx + u * cw) / W;
      uv[i * 2 + 1] = 1 - (cy + (1 - v) * ch) / H;
    }
    const into = (this.bins[bin] ||= {
      position: [],
      normal: [],
      uv: [],
      color: [],
      pop: [],
      n: 0,
    });
    into.position.push(g.attributes.position.array);
    into.normal.push(g.attributes.normal.array);
    into.uv.push(uv);
    into.n += n;
    const col = new Float32Array(n * 3);
    const pop = new Float32Array(n * 4);
    tint.set(colour);
    for (let i = 0; i < n; i += 1) {
      tint.toArray(col, i * 3);
      pop.set(this.pop, i * 4);
    }
    into.color.push(col);
    into.pop.push(pop);
    return this;
  }

  box(w, h, d, colour, x, y, z, round = 0.02, o = {}) {
    const k = Math.min(round, w / 2.02, h / 2.02, d / 2.02);
    return this.add(new RoundedBoxGeometry(w, h, d, k > 0.03 ? 3 : 1, k), colour, x, y, z, o);
  }

  tube(top, bottom, h, colour, x, y, z, o = {}) {
    return this.add(new CylinderGeometry(top, bottom, h, o.seg || 18), colour, x, y, z, o);
  }

  ball(radius, colour, x, y, z, s = [1, 1, 1], o = {}) {
    return this.add(
      new SphereGeometry(radius, o.seg || 18, Math.ceil((o.seg || 18) * 0.65)),
      colour,
      x,
      y,
      z,
      { ...o, s },
    );
  }

  ring(radius, thick, colour, x, y, z, o = {}) {
    return this.add(
      new TorusGeometry(radius, thick, 8, o.seg || 22, o.arc || Math.PI * 2),
      colour,
      x,
      y,
      z,
      o,
    );
  }

  sheetOf(w, h, colour, x, y, z, o = {}) {
    return this.add(new PlaneGeometry(w, h), colour, x, y, z, o);
  }

  /** The merged shape of a bin. */
  geometry(bin) {
    const b = this.bins[bin];
    if (!b) return null;
    const g = new BufferGeometry();
    for (const [name, size] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
      ['pop', 4],
    ]) {
      const all = new Float32Array(b.n * size);
      let at = 0;
      for (const part of b[name]) {
        all.set(part, at);
        at += part.length;
      }
      g.setAttribute(name === 'pop' ? 'aPop' : name, new BufferAttribute(all, size));
    }
    return g;
  }
}
