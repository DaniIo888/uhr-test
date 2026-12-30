//#region ../../shared/color.ts
var e = /* @__PURE__ */ new Map(), t;
function n(e) {
	let t = /^#([0-9a-f]{3,8})$/i.exec(e);
	if (!t) return null;
	let n = t[1];
	return n.length === 3 || n.length === 4 ? [
		parseInt(n[0] + n[0], 16) / 255,
		parseInt(n[1] + n[1], 16) / 255,
		parseInt(n[2] + n[2], 16) / 255
	] : n.length === 6 || n.length === 8 ? [
		parseInt(n.slice(0, 2), 16) / 255,
		parseInt(n.slice(2, 4), 16) / 255,
		parseInt(n.slice(4, 6), 16) / 255
	] : null;
}
function r(e) {
	if (t === void 0) {
		let e = typeof document < "u" ? document.createElement("canvas") : null;
		e && (e.width = e.height = 1), t = e?.getContext("2d", { willReadFrequently: !0 }) ?? null, t && (t.globalCompositeOperation = "copy");
	}
	if (!t) return null;
	t.fillStyle = "#000", t.fillStyle = e;
	let r = t.fillStyle;
	if (t.fillStyle = "#fff", t.fillStyle = e, r !== t.fillStyle) return null;
	let i = n(r);
	if (i) return i;
	let a = /^rgba?\(([^)]+)\)$/i.exec(r);
	if (a) {
		let e = a[1].split(",").map((e) => parseFloat(e));
		return [
			(e[0] || 0) / 255,
			(e[1] || 0) / 255,
			(e[2] || 0) / 255
		];
	}
	try {
		t.fillRect(0, 0, 1, 1);
		let [e, n, r] = t.getImageData(0, 0, 1, 1).data;
		return [
			e / 255,
			n / 255,
			r / 255
		];
	} catch {
		return null;
	}
}
function i(t) {
	let i = t.trim(), a = e.get(i);
	if (a) return a;
	let o = n(i) ?? r(i) ?? [
		0,
		0,
		0
	];
	return e.size >= 2048 && e.delete(e.keys().next().value), e.set(i, o), o;
}
function a(e) {
	return typeof e == "string" ? i(e) : e;
}
//#endregion
//#region src/drum.ts
var o = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-", s = " ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ0123456789:./-?!()@,'&+", c = " 0123456789:.-", l = s, u = (e) => typeof Intl < "u" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter().segment(e), (e) => e.segment) : [...e];
function d(e, t) {
	t = t.normalize("NFC");
	let n = e.indexOf(t);
	return n < 0 && (n = e.indexOf(t.toUpperCase())), n < 0 && (n = e.indexOf(" ")), n < 0 ? 0 : n;
}
var f = (e, t, n) => ((t - e) % n + n) % n;
function p(e, t) {
	let n = u(e).slice(0, t);
	for (; n.length < t;) n.push(" ");
	return n;
}
//#endregion
//#region src/palette.ts
var m = (e, t, n) => {
	let r = t * Math.min(n, 1 - n), i = (t) => {
		let i = (t + e / 30) % 12;
		return n - r * Math.max(-1, Math.min(i - 3, 9 - i, 1));
	};
	return [
		i(0),
		i(8),
		i(4)
	];
};
function h(e = {}) {
	let t = Math.max(0, Math.round(e.hues ?? 12)), n = Math.max(1, Math.round(e.shades ?? 3)), r = Math.max(2, Math.round(e.grays ?? 6)), i = { " ": [
		.09,
		.09,
		.11
	] }, a = " ", o = 0, s = (e) => {
		let t = o < 62 ? "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[o] : String.fromCharCode(192 + (o - 62));
		o++, a += t, i[t] = e;
	};
	for (let e = 0; e < r; e++) {
		let t = .18 + .77 * (e / (r - 1));
		s([
			t,
			t,
			t
		]);
	}
	for (let e = 0; e < t; e++) for (let r = 0; r < n; r++) {
		let i = e % 2 ? n - 1 - r : r, a = n === 1 ? .5 : .68 - .38 * i / (n - 1);
		s(m(e * 360 / t, .62, a));
	}
	return {
		charset: a,
		palette: i
	};
}
function g(e, t, n, r, i = {}) {
	let o = [], s = [];
	for (let [e, t] of Object.entries(r)) o.push(e), s.push(a(t));
	if (o.length === 0) return Array.from({ length: n }, () => " ".repeat(t));
	let c = t * n, l = new Float32Array(c * 3);
	for (let t = 0; t < c * 3; t++) {
		let n = Number(e[t]);
		l[t] = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
	}
	let u = (e, t, n) => {
		let r = 0, i = Infinity;
		for (let a = 0; a < s.length; a++) {
			let o = e - s[a][0], c = t - s[a][1], l = n - s[a][2], u = .299 * o * o + .587 * c * c + .114 * l * l;
			u < i && (i = u, r = a);
		}
		return r;
	}, d = new Int32Array(c), f = i.dither === "floyd";
	for (let e = 0; e < n; e++) {
		let r = !f || e % 2 == 0;
		for (let i = 0; i < t; i++) {
			let a = r ? i : t - 1 - i, o = (e * t + a) * 3, c = u(l[o], l[o + 1], l[o + 2]);
			if (d[e * t + a] = c, !f) continue;
			let p = (i, u, d) => {
				let f = a + (r ? i : -i), p = e + u;
				if (f < 0 || f >= t || p >= n) return;
				let m = (p * t + f) * 3;
				for (let e = 0; e < 3; e++) l[m + e] = Math.max(0, Math.min(1, l[m + e] + (l[o + e] - s[c][e]) * d));
			};
			p(1, 0, 7 / 16), p(-1, 1, 3 / 16), p(0, 1, 5 / 16), p(1, 1, 1 / 16);
		}
	}
	return Array.from({ length: n }, (e, n) => {
		let r = "";
		for (let e = 0; e < t; e++) r += o[d[n * t + e]];
		return r;
	});
}
//#endregion
//#region ../../shared/font5x7.ts
var _ = {
	width: 5,
	height: 7
}, v = {
	" ": "\n.....\n.....\n.....\n.....\n.....\n.....\n.....",
	"!": "\n..#..\n..#..\n..#..\n..#..\n..#..\n.....\n..#..",
	"\"": "\n.#.#.\n.#.#.\n.....\n.....\n.....\n.....\n.....",
	"#": "\n.#.#.\n.#.#.\n#####\n.#.#.\n#####\n.#.#.\n.#.#.",
	$: "\n..#..\n.####\n#.#..\n.###.\n..#.#\n####.\n..#..",
	"%": "\n##...\n##..#\n...#.\n..#..\n.#...\n#..##\n...##",
	"&": "\n.##..\n#..#.\n#.#..\n.#...\n#.#.#\n#..#.\n.##.#",
	"'": "\n..#..\n..#..\n.....\n.....\n.....\n.....\n.....",
	"(": "\n...#.\n..#..\n.#...\n.#...\n.#...\n..#..\n...#.",
	")": "\n.#...\n..#..\n...#.\n...#.\n...#.\n..#..\n.#...",
	"*": "\n.....\n..#..\n#.#.#\n.###.\n#.#.#\n..#..\n.....",
	"+": "\n.....\n..#..\n..#..\n#####\n..#..\n..#..\n.....",
	",": "\n.....\n.....\n.....\n.....\n.....\n..#..\n.#...",
	"-": "\n.....\n.....\n.....\n#####\n.....\n.....\n.....",
	".": "\n.....\n.....\n.....\n.....\n.....\n.##..\n.##..",
	"/": "\n.....\n....#\n...#.\n..#..\n.#...\n#....\n.....",
	0: "\n.###.\n#...#\n#..##\n#.#.#\n##..#\n#...#\n.###.",
	1: "\n..#..\n.##..\n..#..\n..#..\n..#..\n..#..\n.###.",
	2: "\n.###.\n#...#\n....#\n...#.\n..#..\n.#...\n#####",
	3: "\n#####\n...#.\n..#..\n...#.\n....#\n#...#\n.###.",
	4: "\n...#.\n..##.\n.#.#.\n#..#.\n#####\n...#.\n...#.",
	5: "\n#####\n#....\n####.\n....#\n....#\n#...#\n.###.",
	6: "\n..##.\n.#...\n#....\n####.\n#...#\n#...#\n.###.",
	7: "\n#####\n....#\n...#.\n..#..\n.#...\n.#...\n.#...",
	8: "\n.###.\n#...#\n#...#\n.###.\n#...#\n#...#\n.###.",
	9: "\n.###.\n#...#\n#...#\n.####\n....#\n...#.\n.##..",
	":": "\n.....\n.##..\n.##..\n.....\n.##..\n.##..\n.....",
	";": "\n.....\n.##..\n.##..\n.....\n.##..\n..#..\n.#...",
	"<": "\n...#.\n..#..\n.#...\n#....\n.#...\n..#..\n...#.",
	"=": "\n.....\n.....\n#####\n.....\n#####\n.....\n.....",
	">": "\n.#...\n..#..\n...#.\n....#\n...#.\n..#..\n.#...",
	"?": "\n.###.\n#...#\n....#\n...#.\n..#..\n.....\n..#..",
	"@": "\n.###.\n#...#\n#.###\n#.#.#\n#.###\n#....\n.###.",
	A: "\n.###.\n#...#\n#...#\n#####\n#...#\n#...#\n#...#",
	B: "\n####.\n#...#\n#...#\n####.\n#...#\n#...#\n####.",
	C: "\n.###.\n#...#\n#....\n#....\n#....\n#...#\n.###.",
	D: "\n####.\n#...#\n#...#\n#...#\n#...#\n#...#\n####.",
	E: "\n#####\n#....\n#....\n####.\n#....\n#....\n#####",
	F: "\n#####\n#....\n#....\n####.\n#....\n#....\n#....",
	G: "\n.###.\n#...#\n#....\n#.###\n#...#\n#...#\n.###.",
	H: "\n#...#\n#...#\n#...#\n#####\n#...#\n#...#\n#...#",
	I: "\n.###.\n..#..\n..#..\n..#..\n..#..\n..#..\n.###.",
	J: "\n..###\n...#.\n...#.\n...#.\n...#.\n#..#.\n.##..",
	K: "\n#...#\n#..#.\n#.#..\n##...\n#.#..\n#..#.\n#...#",
	L: "\n#....\n#....\n#....\n#....\n#....\n#....\n#####",
	M: "\n#...#\n##.##\n#.#.#\n#.#.#\n#...#\n#...#\n#...#",
	N: "\n#...#\n##..#\n#.#.#\n#..##\n#...#\n#...#\n#...#",
	O: "\n.###.\n#...#\n#...#\n#...#\n#...#\n#...#\n.###.",
	P: "\n####.\n#...#\n#...#\n####.\n#....\n#....\n#....",
	Q: "\n.###.\n#...#\n#...#\n#...#\n#.#.#\n#..#.\n.##.#",
	R: "\n####.\n#...#\n#...#\n####.\n#.#..\n#..#.\n#...#",
	S: "\n.####\n#....\n#....\n.###.\n....#\n....#\n####.",
	T: "\n#####\n..#..\n..#..\n..#..\n..#..\n..#..\n..#..",
	U: "\n#...#\n#...#\n#...#\n#...#\n#...#\n#...#\n.###.",
	V: "\n#...#\n#...#\n#...#\n#...#\n#...#\n.#.#.\n..#..",
	W: "\n#...#\n#...#\n#...#\n#.#.#\n#.#.#\n##.##\n#...#",
	X: "\n#...#\n#...#\n.#.#.\n..#..\n.#.#.\n#...#\n#...#",
	Y: "\n#...#\n#...#\n.#.#.\n..#..\n..#..\n..#..\n..#..",
	Z: "\n#####\n....#\n...#.\n..#..\n.#...\n#....\n#####",
	"[": "\n.###.\n.#...\n.#...\n.#...\n.#...\n.#...\n.###.",
	"\\": "\n.....\n#....\n.#...\n..#..\n...#.\n....#\n.....",
	"]": "\n.###.\n...#.\n...#.\n...#.\n...#.\n...#.\n.###.",
	"^": "\n..#..\n.#.#.\n#...#\n.....\n.....\n.....\n.....",
	_: "\n.....\n.....\n.....\n.....\n.....\n.....\n#####",
	"`": "\n.#...\n..#..\n.....\n.....\n.....\n.....\n.....",
	a: "\n.....\n.....\n.###.\n....#\n.####\n#...#\n.####",
	b: "\n#....\n#....\n####.\n#...#\n#...#\n#...#\n####.",
	c: "\n.....\n.....\n.###.\n#....\n#....\n#...#\n.###.",
	d: "\n....#\n....#\n.####\n#...#\n#...#\n#...#\n.####",
	e: "\n.....\n.....\n.###.\n#...#\n#####\n#....\n.###.",
	f: "\n..##.\n.#..#\n.#...\n###..\n.#...\n.#...\n.#...",
	g: "\n.....\n.####\n#...#\n#...#\n.####\n....#\n.###.",
	h: "\n#....\n#....\n####.\n#...#\n#...#\n#...#\n#...#",
	i: "\n..#..\n.....\n.##..\n..#..\n..#..\n..#..\n.###.",
	j: "\n...#.\n.....\n..##.\n...#.\n...#.\n#..#.\n.##..",
	k: "\n#....\n#....\n#..#.\n#.#..\n##...\n#.#..\n#..#.",
	l: "\n.##..\n..#..\n..#..\n..#..\n..#..\n..#..\n.###.",
	m: "\n.....\n.....\n##.#.\n#.#.#\n#.#.#\n#.#.#\n#.#.#",
	n: "\n.....\n.....\n####.\n#...#\n#...#\n#...#\n#...#",
	o: "\n.....\n.....\n.###.\n#...#\n#...#\n#...#\n.###.",
	p: "\n.....\n####.\n#...#\n#...#\n####.\n#....\n#....",
	q: "\n.....\n.####\n#...#\n#...#\n.####\n....#\n....#",
	r: "\n.....\n.....\n#.##.\n##..#\n#....\n#....\n#....",
	s: "\n.....\n.....\n.####\n#....\n.###.\n....#\n####.",
	t: "\n.#...\n.#...\n###..\n.#...\n.#...\n.#..#\n..##.",
	u: "\n.....\n.....\n#...#\n#...#\n#...#\n#..##\n.##.#",
	v: "\n.....\n.....\n#...#\n#...#\n#...#\n.#.#.\n..#..",
	w: "\n.....\n.....\n#...#\n#...#\n#.#.#\n#.#.#\n.#.#.",
	x: "\n.....\n.....\n#...#\n.#.#.\n..#..\n.#.#.\n#...#",
	y: "\n.....\n#...#\n#...#\n#...#\n.####\n....#\n.###.",
	z: "\n.....\n.....\n#####\n...#.\n..#..\n.#...\n#####",
	"{": "\n...#.\n..#..\n..#..\n.#...\n..#..\n..#..\n...#.",
	"|": "\n..#..\n..#..\n..#..\n..#..\n..#..\n..#..\n..#..",
	"}": "\n.#...\n..#..\n..#..\n...#.\n..#..\n..#..\n.#...",
	"~": "\n.....\n.....\n.##.#\n#..#.\n.....\n.....\n.....",
	"·": "\n.....\n.....\n.....\n..#..\n.....\n.....\n....."
}, y = "\n#####\n#...#\n#...#\n#...#\n#...#\n#...#\n#####";
function b(e) {
	return e.trim().split("\n").map((e) => {
		let t = 0;
		for (let n = 0; n < _.width; n++) e[n] === "#" && (t |= 1 << _.width - 1 - n);
		return t;
	});
}
var ee = new Map(Object.entries(v).map(([e, t]) => [e, b(t)])), x = b(y);
function te(e) {
	return ee.get(e) ?? x;
}
var S = b, ne = {
	Å: "\n..#..\n.#.#.\n..#..\n.###.\n#...#\n#####\n#...#",
	Ä: "\n.#.#.\n.....\n..#..\n.#.#.\n#...#\n#####\n#...#",
	Ö: "\n.#.#.\n.....\n.###.\n#...#\n#...#\n#...#\n.###.",
	Ü: "\n.#.#.\n.....\n#...#\n#...#\n#...#\n#...#\n.###.",
	É: "\n...#.\n..#..\n#####\n#....\n####.\n#....\n#####",
	Ø: "\n....#\n.###.\n#..##\n#.#.#\n##..#\n.###.\n#....",
	Æ: "\n.####\n#.#..\n#.#..\n####.\n#.#..\n#.#..\n#.###",
	Ñ: "\n.##.#\n.....\n#...#\n##..#\n#.#.#\n#..##\n#...#",
	Ç: "\n.###.\n#...#\n#....\n#....\n#...#\n.###.\n..#..",
	å: "\n..#..\n.#.#.\n.###.\n....#\n.####\n#...#\n.####",
	ä: "\n.#.#.\n.....\n.###.\n....#\n.####\n#...#\n.####",
	ö: "\n.#.#.\n.....\n.....\n.###.\n#...#\n#...#\n.###.",
	ü: "\n.#.#.\n.....\n.....\n#...#\n#...#\n#...#\n.####",
	é: "\n...#.\n..#..\n.###.\n#...#\n#####\n#....\n.###.",
	ø: "\n....#\n.###.\n#..##\n#.#.#\n##..#\n.###.\n#....",
	æ: "\n.....\n.....\n.####\n#.#.#\n.####\n#.#..\n.####",
	ñ: "\n.##.#\n.....\n.....\n#.##.\n##..#\n#...#\n#...#",
	ç: "\n.....\n.....\n.###.\n#....\n#....\n.###.\n..#..",
	ß: "\n.###.\n#...#\n#.##.\n#...#\n#...#\n#.##.\n#....",
	"°": "\n..#..\n.#.#.\n..#..\n.....\n.....\n.....\n....."
};
//#endregion
//#region ../../shared/pixel.ts
function C(e, t) {
	if (!Number.isFinite(e)) throw RangeError(`glowbox: ${t} must be a finite number (got ${e}).`);
	return e;
}
//#endregion
//#region ../../shared/pixel-stroke.ts
function re(e, t, n) {
	let r = [], i = /* @__PURE__ */ new Map();
	for (let a = 0; a < n; a++) {
		let n = /* @__PURE__ */ new Map();
		for (let o = 0; o < t; o++) {
			if (!e[a * t + o]) continue;
			let s = o;
			for (; o + 1 < t && e[a * t + o + 1];) o++;
			let c = `${s},${o}`, l = i.get(c);
			if (l) l.h++, n.set(c, l);
			else {
				let e = {
					x: s,
					y: a,
					w: o - s + 1,
					h: 1
				};
				r.push(e), n.set(c, e);
			}
		}
		i = n;
	}
	return r;
}
//#endregion
//#region src/pixel-flap.ts
var w = (e) => {
	let t = Math.max(1, Math.floor((Math.max(3, e) - 1) / 2));
	return {
		half: t,
		hinge: Math.max(3, e) - 2 * t
	};
}, T = (e, t) => Math.max(1, Math.floor(C(e, t))), E = (e, t) => ({
	w: Math.max(1, Math.floor(C(e[0], `${t} card width`))),
	h: Math.max(3, Math.floor(C(e[1], `${t} card height`)))
});
function D({ cols: e, rows: t = 1, card: n, gap: r = 1 }) {
	e = T(e, "flapPixels cols"), t = T(t, "flapPixels rows");
	let { w: i, h: a } = E(n, "flapPixels"), [o, s] = (typeof r == "number" ? [r, r] : r).map((e) => Math.round(C(e, "flapPixels gap"))), { half: c, hinge: l } = w(a), u = [], d = [];
	for (let n = 0; n < t; n++) for (let t = 0; t < e; t++) {
		let e = t * (i + o), r = n * (a + s);
		d.push({
			x: e,
			y: r,
			w: i,
			h: a
		}), u.push({
			col: t,
			row: n,
			half: "top",
			rects: [{
				x: e,
				y: r,
				w: i,
				h: c
			}]
		}, {
			col: t,
			row: n,
			half: "hinge",
			rects: [{
				x: e,
				y: r + c,
				w: i,
				h: l
			}]
		}, {
			col: t,
			row: n,
			half: "bottom",
			rects: [{
				x: e,
				y: r + c + l,
				w: i,
				h: c
			}]
		});
	}
	return {
		width: e * i + (e - 1) * o,
		height: t * a + (t - 1) * s,
		parts: u,
		cols: e,
		rows: t,
		cards: d,
		half: c
	};
}
var ie = 4;
function O(e, t, n = {}) {
	let { w: r, h: i } = E(t, "flapGlyph"), { half: a, hinge: o } = w(i), { width: s, height: c } = _, l = Math.min(Math.floor(r / s), Math.floor(a / ie)), u = Math.max(1, Math.min(l, Math.floor(n.scale ?? Math.min((r - 2) / s, (a - 1) / ie)))), d = n.glyphs ?? {}, f = Object.hasOwn(d, e) ? d[e] : Object.hasOwn(ne, e) ? ne[e] : void 0, p = f === void 0 ? te(e) : S(f), m = Math.floor((r - s * u) / 2), h = a - ie * u, g = new Uint8Array(r * i);
	for (let e = 0; e < c * u; e++) {
		let t = h + e + (e < ie * u ? 0 : o);
		if (t < 0 || t >= i) continue;
		let n = p[Math.floor(e / u)];
		for (let e = 0; e < s * u; e++) {
			let i = m + e;
			i >= 0 && i < r && n >> s - 1 - Math.floor(e / u) & 1 && (g[t * r + i] = 1);
		}
	}
	let v = a + o;
	return {
		top: re(g.subarray(0, a * r), r, a),
		bottom: re(g.subarray(v * r), r, a).map((e) => ({
			...e,
			y: e.y + v
		})),
		rows: Array.from({ length: i }, (e, t) => re(g.subarray(t * r, (t + 1) * r), r, 1).map((e) => ({
			...e,
			y: t
		})))
	};
}
var k = (e) => Math.PI * e ** 1.7, A = 255, j = 256, M = 512;
function N(e, t, n) {
	let { h: r } = E(t, "flapRows");
	n ??= new Int16Array(r);
	let { half: i, hinge: a } = w(r);
	for (let e = 0; e < r; e++) n[e] = e;
	if (!(e >= 0)) return n;
	let o = Math.cos(k(Math.min(1, e))), s = Math.round(i * Math.abs(o)), c = (e) => Math.min(i - 1, Math.floor((e + .5) * i / s)), l = i + a;
	for (let e = 0; e < i; e++) n[e] = e | 256;
	if (o >= 0) for (let e = 0; e < s; e++) n[i - s + e] = c(e) | 512;
	else for (let e = 0; e < s; e++) n[l + e] = l + c(e) | 768;
	return n;
}
var P = (e, t) => {
	let n = Math.imul(e ^ 1540483477, 668265261) ^ Math.imul(t + 1, 374761393);
	return n = Math.imul(n ^ n >>> 15, 2246822507), n = Math.imul(n ^ n >>> 13, 3266489909), ((n ^ n >>> 16) >>> 0) / 4294967296;
};
function ae(e, t, { cols: n, rows: r, charset: i = l, drums: a = [], seed: o = 0, flipMs: s = 90 }) {
	let c = typeof e == "string" ? e.split("\n") : e, m = typeof t == "string" ? t.split("\n") : t, h = T(n ?? Math.max(0, ...[...c, ...m].map((e) => u(e).length)), "flap state cols"), g = T(r ?? Math.max(c.length, m.length), "flap state rows"), _ = /* @__PURE__ */ new Map(), v = (e) => {
		let t = _.get(e);
		return t || (t = u(e), t.length || (t = [" "]), _.set(e, t)), t;
	}, y = Math.round(o * 1e3), b = {
		cols: h,
		flaps: [],
		from: [],
		steps: [],
		wait: [],
		dur: []
	};
	for (let e = 0; e < g; e++) {
		let t = p(c[e] ?? "", h), n = p(m[e] ?? "", h);
		for (let r = 0; r < h; r++) {
			let o = i;
			for (let t of a) {
				let n = Math.floor(t.x), i = Math.floor(t.y), a = Math.max(1, Math.floor(t.cols ?? 1)), s = Math.max(1, Math.floor(t.rows ?? 1));
				r >= n && r < n + a && e >= i && e < i + s && (o = t.charset);
			}
			let c = v(o), l = d(c, t[r]), u = P(y, e * h + r);
			b.flaps.push(c), b.from.push(l), b.steps.push(f(l, d(c, n[r]), c.length)), b.wait.push(s > 0 ? 5 + 45 * u : 0), b.dur.push(s * (.85 + .3 * u));
		}
	}
	return b;
}
var F = (e, t, n) => e.dur[t] > 0 ? Math.min(e.steps[t], Math.max(0, Math.floor((n - e.wait[t]) / e.dur[t]))) : n >= 0 ? e.steps[t] : 0;
function oe(e, t, n, r = {}) {
	let i = ae(e, t, r);
	return i.flaps.map((e, t) => {
		let r = F(i, t, n), a = (i.from[t] + r) % e.length, o = n - i.wait[t] - r * i.dur[t], s = r < i.steps[t] && i.dur[t] > 0 && n >= i.wait[t] ? Math.max(0, o / i.dur[t]) : -1;
		return {
			idx: a,
			char: e[a],
			next: e[(a + 1) % e.length],
			fall: s
		};
	});
}
function se(e, t, n, r, i = {}) {
	let a = ae(e, t, i), o = [];
	return a.flaps.forEach((e, t) => {
		if (a.dur[t] > 0) for (let e = F(a, t, n) + 1; e <= F(a, t, r); e++) o.push({
			col: t % a.cols,
			row: Math.floor(t / a.cols),
			at: a.wait[t] + e * a.dur[t]
		});
	}), o.sort((e, t) => e.at - t.at);
}
//#endregion
//#region ../../shared/sound.ts
var I = 250, L = null, R = null, z = 0, ce = 0, B = !1, V = () => typeof navigator > "u" || (navigator.userActivation?.hasBeenActive ?? !0), H = /* @__PURE__ */ new Set(), U = () => {
	L ? L.resume().catch(() => void 0) : ce > 0 && q();
	for (let e of [...H]) H.delete(e), e();
	W();
}, W = () => {
	B &&= (removeEventListener("pointerdown", U), removeEventListener("keydown", U), !1);
}, G = () => {
	B || (B = !0, addEventListener("pointerdown", U), addEventListener("keydown", U));
}, K = () => {
	!document.hidden && L && L.state !== "running" && L.resume().catch(() => void 0);
}, q = () => {
	if (L) return L;
	let e = typeof AudioContext < "u" ? AudioContext : null;
	if (!e) return null;
	L = new e(), document.addEventListener("visibilitychange", K), addEventListener("pageshow", K), R = L.createBuffer(1, Math.ceil(L.sampleRate * .1), L.sampleRate);
	let t = R.getChannelData(0);
	for (let e = 0; e < t.length; e++) t[e] = Math.random() * 2 - 1;
	return L.state === "suspended" && G(), L;
};
function le(e = {}) {
	let t = Math.max(0, Math.min(1, e.volume ?? .5)), n = null, r = !1, i = 0, a = 0;
	ce++;
	let o = () => {
		if (r) return !1;
		if (n) return !0;
		if (!L && !V()) return G(), !1;
		let e = q();
		return e ? (n = e.createGain(), n.gain.value = t * t, n.connect(e.destination), z++, !0) : !1;
	};
	return {
		tick(e = {}) {
			if (t <= 0 || !o() || !L || !n || !R) return;
			let r = L;
			if (r.state !== "running") {
				r.resume().catch(() => void 0), G();
				return;
			}
			let s = r.currentTime;
			if (s - i >= 1 && (i = s, a = 0), ++a > I) return;
			let c = s + Math.max(0, e.delay ?? 0), l = Math.max(0, Math.min(1, e.gain ?? 1)), u = n, d = e.pan ?? 0;
			if (typeof StereoPannerNode < "u" && Math.abs(d) > .05) {
				let e = r.createStereoPanner();
				e.pan.value = Math.max(-1, Math.min(1, d)), e.connect(n), u = e;
			}
			let f = e.decay ?? .014, p = r.createOscillator();
			p.type = "sine", p.frequency.value = e.freq ?? 2400 * (.85 + Math.random() * .3);
			let m = r.createGain();
			m.gain.setValueAtTime(.5 * l, c), m.gain.exponentialRampToValueAtTime(.001, c + f), p.connect(m), m.connect(u), p.start(c), p.stop(c + f + .01);
			let h = e.noise ?? .8;
			if (h > 0) {
				let t = e.noiseDecay ?? .006, n = r.createBufferSource();
				n.buffer = R;
				let i = r.createBiquadFilter();
				i.type = "highpass", i.frequency.value = e.noiseHz ?? 2800;
				let a = r.createGain();
				a.gain.setValueAtTime(h * l, c), a.gain.exponentialRampToValueAtTime(.001, c + t), n.connect(i);
				let o = i;
				if (e.noiseLpHz != null) {
					let t = r.createBiquadFilter();
					t.type = "lowpass", t.frequency.value = e.noiseLpHz, i.connect(t), o = t;
				}
				o.connect(a), a.connect(u), n.start(c, Math.random() * .07, t + .02);
			}
		},
		setVolume(e) {
			t = Math.max(0, Math.min(1, e)), n && (n.gain.value = t * t);
		},
		dispose() {
			r || (r = !0, ce--, ce <= 0 && !L && W(), n && (n.disconnect(), n = null, z--, z <= 0 && (W(), document.removeEventListener("visibilitychange", K), removeEventListener("pageshow", K), L?.close().catch(() => void 0), L = null, R = null)));
		}
	};
}
//#endregion
//#region ../../shared/fit.ts
function ue(e, t) {
	let n = typeof window < "u" && window.devicePixelRatio || 1, r = e.getBoundingClientRect();
	return {
		w: Math.max(1, r.width || e.clientWidth || 1),
		h: Math.max(1, r.height || e.clientHeight || 1),
		dpr: Math.min(n, t > 0 ? t : 1)
	};
}
function de(e, { w: t, h: n, dpr: r }) {
	r !== 1 && !e.style.width && !e.style.height && Math.abs(t - e.width) < 1 && Math.abs(n - e.height) < 1 && (e.style.width = `${t}px`, e.style.height = `${n}px`), e.width = Math.max(1, Math.round(t * r)), e.height = Math.max(1, Math.round(n * r));
}
//#endregion
//#region ../../shared/theme.ts
var J = "(prefers-color-scheme: light)";
function fe(e) {
	return e === "light" || e === "dark" ? e : e !== "auto" || typeof matchMedia > "u" ? "dark" : matchMedia(J).matches ? "light" : "dark";
}
function pe(e, t) {
	if (e !== "auto" || typeof matchMedia > "u") return () => {};
	let n = matchMedia(J), r = () => t(n.matches ? "light" : "dark");
	return n.addEventListener("change", r), () => n.removeEventListener("change", r);
}
function me(e) {
	let t = /* @__PURE__ */ new Set();
	return {
		mark(n) {
			for (let r of e) n[r] !== void 0 && t.add(r);
		},
		owns(e) {
			return !t.has(e);
		}
	};
}
//#endregion
//#region src/split-flap.ts
var Y = (e) => Math.max(0, Math.min(255, Math.round(e * 255))), X = (e, t) => `rgba(${Y(e[0])},${Y(e[1])},${Y(e[2])},${t})`, Z = (e, t, n) => [
	e[0] + (t[0] - e[0]) * n,
	e[1] + (t[1] - e[1]) * n,
	e[2] + (t[2] - e[2]) * n
], he = [
	1,
	1,
	1
], ge = [
	0,
	0,
	0
], _e = {
	dark: {
		ink: ge,
		soften: 1,
		rib: .22,
		clip: "#565b62",
		clipLit: .22,
		edge: [
			1,
			.988,
			.94
		]
	},
	light: {
		ink: [
			.28,
			.25,
			.2
		],
		soften: .47,
		rib: .55,
		clip: "#9ba0a6",
		clipLit: .35,
		edge: [
			.34,
			.31,
			.26
		]
	}
};
function ve(e, t, n) {
	let r = e.getImageData(0, 0, t, n).data, i = new Uint8Array(n);
	for (let e = 0; e < n; e++) for (let n = 0, a = e * t * 4 + 3; n < t; n++, a += 4) if (r[a] > 8) {
		i[e] = 1;
		break;
	}
	let a = Math.max(2, Math.round(n * .05)), o = 3 * a, s = (e) => {
		for (let t = 0; t <= o; t++) if (i[e - t] || i[e + t]) return t;
		return o;
	}, c = n / 2, l = Math.max(1, Math.round(n * .02)), u = 0, d = s(c);
	for (let e = 1; e <= a; e++) {
		let t = s(c + e);
		t > d && (d = t, u = -e);
		let n = s(c - e);
		n > d && (d = n, u = e);
	}
	return d > l ? u : 0;
}
function Q(e, t = {}) {
	let n = e.getContext("2d");
	if (!n) return null;
	let r = Math.max(1, Math.floor(t.cols ?? 12)), i = Math.max(1, Math.floor(t.rows ?? 1)), o = t.charset ?? " ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ0123456789:./-?!()@,'&+", s = t.drums, c = t.palette, l = {
		dark: {
			card: "#1b1c1f",
			ink: "#f4f4ef",
			board: "#0c0c0f"
		},
		light: {
			card: "#f1efe8",
			ink: "#1b1c1f",
			board: "#d6d2c8"
		}
	}, f = me([
		"card",
		"ink",
		"board"
	]);
	f.mark(t);
	let m = t.theme ?? "dark", h = fe(m), g = a(l[h].card), _ = a(l[h].ink), v = a(l[h].board);
	t.card !== void 0 && (g = a(t.card)), t.ink !== void 0 && (_ = a(t.ink)), t.board !== void 0 && (v = t.board === null ? null : a(t.board));
	let y = _e[h], b = (e) => X(y.ink, e * y.soften);
	function ee() {
		y = _e[h];
		let e = l[h];
		f.owns("card") && (g = a(e.card)), f.owns("ink") && (_ = a(e.ink)), f.owns("board") && (v = a(e.board));
	}
	let x = Math.max(0, Math.min(.4, t.gap ?? .08)), te = t.font ?? "'Helvetica Neue', Helvetica, Arial, sans-serif", S = t.shaded ?? !1, ne = t.flipMs ?? 90, C = t.sound === !0 ? .5 : Math.max(0, Math.min(1, Number(t.sound) || 0)), re = t.pixelRatio ?? 2, w = t.label ?? "split-flap display", T = 0, E = 0, D = 1, ie = typeof matchMedia < "u" && matchMedia("(prefers-reduced-motion: reduce)").matches, O = r * i, k = new Int32Array(O), A = new Int32Array(O), j = new Float32Array(O).fill(-1), M = new Float32Array(O).fill(-1), N = new Float32Array(O), P = new Float32Array(O), ae = () => {
		for (let e = 0; e < O; e++) P[e] = Math.random();
	};
	ae();
	let F = [];
	function oe() {
		let e = /* @__PURE__ */ new Map(), t = (t) => {
			let n = e.get(t);
			return n || (n = u(t), n.length || (n = [" "]), e.set(t, n)), n;
		};
		F = Array(O).fill(t(o));
		for (let e of s ?? []) {
			let n = t(e.charset), a = Math.min(r, Math.floor(e.x) + Math.max(1, Math.floor(e.cols ?? 1))), o = Math.min(i, Math.floor(e.y) + Math.max(1, Math.floor(e.rows ?? 1)));
			for (let t = Math.max(0, Math.floor(e.y)); t < o; t++) for (let i = Math.max(0, Math.floor(e.x)); i < a; i++) F[t * r + i] = n;
		}
	}
	oe();
	let se = (e) => (e ?? []).map((e) => `${e.x},${e.y},${e.cols ?? 1},${e.rows ?? 1}:${e.charset}`).join("\n"), I = 0, L = 0, R = !1, z = null, ce = () => (C > 0 && !z && (z = le({ volume: C })), C > 0 ? z : null), B = 60, V = 0, H = 0, U = 0, W = 0, G = 0, K = 0, q = 0, J = 0, Y = !1, Q = null, ye = null, be = /* @__PURE__ */ new Map(), xe = {
		card: null,
		ink: null
	}, Se = (e, t, n) => {
		let r = xe[e] ??= document.createElement("canvas");
		(r.width !== t || r.height !== n) && (r.width = t, r.height = n);
		let i = r.getContext("2d");
		return i.setTransform(1, 0, 0, 1, 0, 0), i.globalCompositeOperation = "source-over", i.globalAlpha = 1, i.clearRect(0, 0, t, n), {
			canvas: r,
			g: i
		};
	};
	function Ce() {
		if (V = T / r, H = E / i, G = Math.max(.75, H * .018), U = V * (1 - x), J = S ? H * .1 : 0, W = H * (1 - x) - G - J, K = W / 2, q = (H - W - G - J) / 2 + K + G / 2, Y = H * D < 10, be.clear(), Y) {
			Q = ye = null;
			return;
		}
		if (S && v) {
			let e = document.createElement("canvas");
			e.width = Math.max(1, Math.round(T * D)), e.height = Math.max(1, Math.round(E * D));
			let t = e.getContext("2d");
			t.scale(D, D), t.fillStyle = X(v, 1), t.fillRect(0, 0, T, E), t.fillStyle = b(.5), t.shadowColor = b(.6), t.shadowBlur = H * .06;
			let n = Math.min(V, H) * .03;
			for (let e = 0; e < i; e++) for (let i = 0; i < r; i++) $(t, i * V + (V - U) / 2 - n, e * H + (H - W - G - J) / 2 - n, U + 2 * n, W + G + J + 2 * n, Math.min(U, W) * .06, !0);
			t.shadowBlur = 0;
			let a = Math.max(.75, J * .14), o = Math.max(1, J - 2) / 3, s = Math.min(U, W) * .07, c = (e, t) => {
				let n = Math.sin(e * 127.1 + t * 311.7) * 43758.5453;
				return n - Math.floor(n) - .5;
			}, l = X(Z(g, ge, .12 * y.soften), 1), u = X(Z(g, he, y.rib), .9);
			for (let e = 0; e < i; e++) for (let n = 0; n < r; n++) {
				let r = e * H + q + G / 2 + K;
				for (let i = 2; i >= 0; i--) {
					let d = c(n * 3 + i, e * 7) * U * .02, f = c(e * 3 + i, n * 5 + 13) * o * .3, p = n * V + (V - U) / 2 + d, m = r + (i + 1) * o + f, h = Math.max(r, m - o * 1.35);
					t.save(), $(t, p, m - W, U, W, s), t.clip(), t.fillStyle = l, t.fillRect(p, h, U, m - h);
					let g = t.createLinearGradient(0, h, 0, m - a);
					g.addColorStop(0, b(.5)), g.addColorStop(1, b(.05)), t.fillStyle = g, t.fillRect(p, h, U, m - a - h), t.fillStyle = u, t.fillRect(p, m - a, U, a), t.restore();
				}
			}
			Q = e;
			let d = document.createElement("canvas");
			d.width = e.width, d.height = e.height;
			let f = d.getContext("2d");
			f.scale(D, D);
			let p = Math.max(1.5, U * .05), m = Math.max(3, W * .13);
			for (let e = 0; e < i; e++) for (let t = 0; t < r; t++) {
				let n = t * V + V / 2, r = e * H + q;
				for (let e of [-1, 1]) {
					let t = n + e * U / 2 - p / 2 + e * p * .15;
					f.fillStyle = b(.45), $(f, t + .5, r - m / 2 + 1, p, m, p * .35, !0), f.fillStyle = y.clip, $(f, t, r - m / 2, p, m, p * .35, !0), f.fillStyle = `rgba(255,255,255,${y.clipLit})`, $(f, t, r - m / 2, p, m * .3, p * .35, !0);
				}
			}
			ye = d;
		} else Q = ye = null;
	}
	function $(e, t, n, r, i, a, o = !1) {
		a = Math.min(a, r / 2, i / 2), e.beginPath(), e.moveTo(t + a, n), e.arcTo(t + r, n, t + r, n + i, a), e.arcTo(t + r, n + i, t, n + i, a), e.arcTo(t, n + i, t, n, a), e.arcTo(t, n, t + r, n, a), e.closePath(), o && e.fill();
	}
	function we(e) {
		let t = be.get(e);
		if (t) return t;
		let n = Math.max(2, Math.ceil(U * D)), r = Math.max(2, 2 * Math.round(W * D / 2)), { canvas: i, g: o } = Se("card", n, r), s = c?.[e], l = typeof s == "string" || Array.isArray(s), u = l ? s : s?.paint, d = (u == null ? null : a(u)) ?? g, f = l ? " " : s?.glyph ?? e, p = !l && s?.ink != null ? a(s.ink) : _;
		if (!S) o.fillStyle = X(d, 1);
		else {
			let e = o.createLinearGradient(0, 0, 0, r);
			e.addColorStop(0, X(Z(d, he, .12 * y.soften), 1)), e.addColorStop(.5, X(d, 1)), e.addColorStop(.5, X(Z(d, ge, .07 * y.soften), 1)), e.addColorStop(1, X(Z(d, ge, .22 * y.soften), 1)), o.fillStyle = e;
		}
		if ($(o, 0, 0, n, r, Math.min(n, r) * .07, !0), f !== " ") {
			let { canvas: e, g: t } = Se("ink", n, r);
			t.fillStyle = X(p, 1);
			let i = Math.round(r * .74);
			t.font = `600 ${i}px ${te}`, t.textAlign = "center", t.textBaseline = "middle";
			let a = t.measureText(f).width;
			a > n * .82 && [...f].length > 1 && (i = Math.max(4, Math.floor(i * n * .82 / a)), t.font = `600 ${i}px ${te}`, a = t.measureText(f).width);
			let s = Math.min(1, n * .8 / Math.max(1, a)) * .94, c = t.measureText("8"), l = r / 2 + (c.actualBoundingBoxAscent - c.actualBoundingBoxDescent) / 2;
			t.setTransform(s, 0, 0, 1, n / 2, l), t.fillText(f, 0, 0), t.setTransform(1, 0, 0, 1, 0, 0), o.drawImage(e, 0, ve(t, n, r));
		}
		o.globalCompositeOperation = "destination-out";
		let m = n * .05, h = r * .045;
		o.fillRect(-1, r / 2 - h, m + 1, 2 * h), o.fillRect(n - m, r / 2 - h, m + 1, 2 * h), o.globalCompositeOperation = "source-over";
		let v = Math.round(r / 2), ee = (e, t, r) => {
			let a = document.createElement("canvas");
			a.width = n, a.height = t;
			let o = a.getContext("2d");
			if (o.drawImage(i, 0, e, n, t, 0, 0, n, t), S && r) {
				let e = o.createLinearGradient(0, 0, 0, t * .22);
				e.addColorStop(0, b(.4)), e.addColorStop(1, b(0)), o.fillStyle = e, o.fillRect(0, 0, n, t * .22);
			}
			return a;
		}, x = {
			top: ee(0, v, !1),
			bottom: ee(v, r - v, !0)
		};
		return be.set(e, x), x;
	}
	let Te = (e) => Math.PI * e ** 1.7;
	function Ee(e, t, n, r, i, a, o) {
		let s = Math.max(2, Math.min(12, Math.round(K / 5))), c = t.height, l = (e) => 5 / (5 - e * a), u = (e) => e * K * i * l(e), d = S && o && a > .02 ? .16 * a : 0, f = S && !o && a > .02 ? b(.38 * a) : "";
		for (let i = 0; i < s; i++) {
			let a = i / s, p = (i + 1) / s, m = u(a), h = u(p), g = h - m;
			if (g < .05) continue;
			let _ = U * l((a + p) / 2), v = o ? c * (1 - p) : c * a, y = o ? r - G / 2 - h : r + G / 2 + m;
			e.drawImage(t, 0, v, t.width, c / s, n - _ / 2, y, _, g), d ? (e.globalCompositeOperation = "lighter", e.globalAlpha = d, e.drawImage(t, 0, v, t.width, c / s, n - _ / 2, y, _, g), e.globalAlpha = 1, e.globalCompositeOperation = "source-over") : f && (e.fillStyle = f, e.fillRect(n - _ / 2, y, _, g));
		}
		if (i < .18) {
			let t = 1 - i / .18;
			e.fillStyle = S ? X(y.edge, .35 * t) : X(Z(g, he, .25), t);
			let a = U * l(1), s = o ? r - G / 2 - u(1) : r + G / 2 + u(1);
			e.fillRect(n - a / 2, s - .75, a, 1.5);
		}
	}
	function De() {
		if (!T || !E) return;
		let t = n;
		if (t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, e.width, e.height), Q ? (t.drawImage(Q, 0, 0), t.scale(D, D)) : (t.scale(D, D), v && (t.fillStyle = X(v, 1), t.fillRect(0, 0, T, E))), Y) {
			t.font = `600 ${Math.max(2, H * .7)}px ${te}`, t.textAlign = "center", t.textBaseline = "middle";
			for (let e = 0; e < O; e++) {
				let n = F[e], i = n[j[e] > .5 ? (k[e] + 1) % n.length : k[e]], o = c?.[i], s = typeof o == "string" || Array.isArray(o);
				if (t.fillStyle = X(s ? a(o) : g, 1), t.fillRect(e % r * V + (V - U) / 2, (e / r | 0) * H + (H - W) / 2, Math.max(1, U), Math.max(1, W)), s) continue;
				let l = o?.glyph ?? i;
				l !== " " && (t.fillStyle = X(o?.ink == null ? _ : a(o.ink), 1), t.fillText(l, (e % r + .5) * V, ((e / r | 0) + .5) * H));
			}
			return;
		}
		for (let e = 0; e < O; e++) {
			let n = F[e], i = n.length, a = e % r * V + V / 2, o = (e / r | 0) * H + q, s = n[j[e] >= 0 ? (k[e] + 1) % i : k[e]], c = n[M[e] >= 0 ? (k[e] - 1 + i) % i : k[e]];
			t.drawImage(we(s).top, a - U / 2, o - G / 2 - K, U, K), t.drawImage(we(c).bottom, a - U / 2, o + G / 2, U, K);
		}
		for (let e = 0; e < O; e++) {
			let n = F[e], i = e % r * V + V / 2, a = (e / r | 0) * H + q;
			if (j[e] >= 0) {
				let r = Te(j[e]), o = Math.cos(r), s = Math.sin(r);
				S && s > .05 && (t.fillStyle = b(.3 * s), t.fillRect(i - U / 2, a + G / 2, U, K + J)), o >= 0 ? Ee(t, we(n[k[e]]).top, i, a, o, s, !0) : Ee(t, we(n[(k[e] + 1) % n.length]).bottom, i, a, -o, s, !1);
			} else if (M[e] >= 0) {
				let r = (.12 + .1 * P[e]) * Math.sin(Math.PI * M[e]);
				Ee(t, we(n[k[e]]).bottom, i, a, Math.cos(r), Math.sin(r), !1);
			}
		}
		ye && (t.setTransform(1, 0, 0, 1, 0, 0), t.drawImage(ye, 0, 0), t.scale(D, D));
	}
	function Oe() {
		if (ie || ne <= 0) {
			for (let e = 0; e < O; e++) k[e] = A[e], j[e] = -1, M[e] = -1, N[e] = 0;
			De();
			return;
		}
		if (I) return;
		L = performance.now();
		let e = () => {
			I = 0;
			let t = performance.now(), n = Math.min(.1, (t - L) / 1e3);
			L = t, B = Math.min(60, B + n * 60);
			let i = !1, a = 0, o = 0;
			for (let e = 0; e < O; e++) {
				if (N[e] > 0) {
					if (N[e] -= n, i = !0, N[e] > 0) continue;
					N[e] = 0, k[e] !== A[e] && (j[e] = 0);
					continue;
				}
				j[e] >= 0 ? (j[e] += n / (ne / 1e3 * (.85 + .3 * P[e])), j[e] >= 1 && (k[e] = (k[e] + 1) % F[e].length, a++, o += e % r, k[e] === A[e] ? (j[e] = -1, M[e] = 0) : j[e] = 0), i = !0) : M[e] >= 0 && (M[e] += n / (.1 * (.8 + .4 * P[e])), M[e] >= 1 && (M[e] = -1), i = !0);
			}
			a > 0 && ke(a, o / a), De(), i && (I = requestAnimationFrame(e));
		};
		I = requestAnimationFrame(e);
	}
	function ke(e, t) {
		let n = ce();
		if (!n) return;
		let i = Math.min(e, 3, Math.floor(B));
		if (i <= 0) return;
		B -= i;
		let a = Math.min(1, 1.6 / e) * .7 + .3, o = r > 1 ? t / (r - 1) * 1.4 - .7 : 0;
		for (let e = 0; e < i; e++) {
			let e = Math.random();
			n.tick({
				delay: e * .02,
				freq: 6300 + e * 4200,
				decay: .008 + e * .024,
				noise: .9,
				noiseHz: 5200,
				noiseDecay: .012,
				gain: a * (.25 + .75 * e * e),
				pan: o
			});
		}
	}
	function Ae(e, t) {
		let n = d(F[e], t);
		n !== A[e] && (A[e] = n, j[e] < 0 && N[e] <= 0 && k[e] !== n && (M[e] = -1, N[e] = .005 + P[e] * .045));
	}
	function je() {
		if (e.setAttribute("role", "img"), w) {
			let t = Me().filter((e) => e.length > 0).join(" / ");
			e.setAttribute("aria-label", t ? `${w}: ${t}` : w), e.removeAttribute("aria-hidden");
		} else e.setAttribute("aria-hidden", "true"), e.removeAttribute("aria-label");
	}
	let Me = () => {
		let e = [];
		for (let t = 0; t < i; t++) {
			let n = "";
			for (let e = 0; e < r; e++) n += F[t * r + e][A[t * r + e]];
			e.push(n.replace(/\s+$/, ""));
		}
		return e;
	};
	function Ne() {
		let t = ue(e, re);
		(t.w !== T || t.h !== E || t.dpr !== D) && ({w: T, h: E, dpr: D} = t, de(e, t), Ce(), De());
	}
	je();
	let Pe = typeof ResizeObserver < "u" ? new ResizeObserver(() => Ne()) : null, Fe = (e) => {
		h = e, ee(), Ce(), De();
	}, Ie = pe(m, Fe);
	Pe?.observe(e), Ne();
	let Le = {
		get cols() {
			return r;
		},
		get rows() {
			return i;
		},
		setText(e) {
			if (R) return;
			let t = Array.isArray(e) ? e : e.split("\n");
			for (let e = 0; e < i; e++) {
				let n = p(t[e] ?? "", r);
				for (let t = 0; t < r; t++) Ae(e * r + t, n[t]);
			}
			je(), Oe();
		},
		setLine(e, t) {
			if (R || (e = Math.floor(e), !(e >= 0 && e < i))) return;
			let n = p(t, r);
			for (let t = 0; t < r; t++) Ae(e * r + t, n[t]);
			je(), Oe();
		},
		setChar(e, t, n) {
			R || (e = Math.floor(e), t = Math.floor(t), e >= 0 && e < r && t >= 0 && t < i && (Ae(t * r + e, u(n)[0] ?? " "), je(), Oe()));
		},
		getChar(e, t) {
			return e = Math.floor(e), t = Math.floor(t), !(e >= 0 && e < r) || !(t >= 0 && t < i) ? " " : F[t * r + e][A[t * r + e]];
		},
		getText: Me,
		clear() {
			Le.setText([]);
		},
		cellAt(t, n) {
			let a = e.getBoundingClientRect();
			if (!a.width || !a.height) return null;
			let o = Math.floor((t - a.left) / a.width * r), s = Math.floor((n - a.top) / a.height * i);
			return o >= 0 && o < r && s >= 0 && s < i ? {
				x: o,
				y: s
			} : null;
		},
		cellRect(t, n) {
			if (t = Math.floor(t), n = Math.floor(n), !(t >= 0 && t < r) || !(n >= 0 && n < i)) return null;
			let a = e.getBoundingClientRect();
			if (!a.width || !a.height || !T || !E) return null;
			let o = a.width / T, s = a.height / E;
			return {
				left: a.left + (t * V + (V - U) / 2) * o,
				top: a.top + (n * H + (H - W - G - J) / 2) * s,
				width: U * o,
				height: (W + G) * s
			};
		},
		setOptions(e) {
			if (R) return;
			let t = !1, n = !1;
			f.mark(e), e.theme !== void 0 && e.theme !== m && (m = e.theme, h = fe(m), Ie(), Ie = pe(m, Fe), ee(), t = !0), e.cols != null && Math.floor(e.cols) !== r && (r = Math.max(1, Math.floor(e.cols)), n = !0), e.rows != null && Math.floor(e.rows) !== i && (i = Math.max(1, Math.floor(e.rows)), n = !0), n && (O = r * i, k = new Int32Array(O), A = new Int32Array(O), j = new Float32Array(O).fill(-1), M = new Float32Array(O).fill(-1), N = new Float32Array(O), P = new Float32Array(O), ae(), oe(), t = !0, je());
			let l = !1;
			if (e.charset != null && e.charset !== o && (o = e.charset, l = !0), e.drums !== void 0 && se(e.drums) !== se(s) && (s = e.drums, l = !0), l) {
				let e = n ? [] : Me();
				oe();
				for (let t = 0; t < i; t++) {
					let n = p(e[t] ?? "", r);
					for (let e = 0; e < r; e++) {
						let i = t * r + e;
						A[i] = k[i] = d(F[i], n[e]), j[i] = M[i] = -1, N[i] = 0;
					}
				}
				t = !0;
			}
			e.palette !== void 0 && (c = e.palette, t = !0), e.card != null && (g = a(e.card), t = !0), e.ink != null && (_ = a(e.ink), t = !0), e.board !== void 0 && (v = e.board === null ? null : a(e.board), t = !0), e.gap != null && (x = Math.max(0, Math.min(.4, e.gap)), t = !0), e.font != null && (te = e.font, t = !0), e.shaded != null && (S = e.shaded, t = !0), e.flipMs != null && (ne = e.flipMs), e.sound !== void 0 && (C = e.sound === !0 ? .5 : Math.max(0, Math.min(1, Number(e.sound) || 0)), z?.setVolume(C)), e.label !== void 0 && (w = e.label, je()), e.pixelRatio != null && (re = e.pixelRatio, Ne(), t = !1), t && (Ce(), De()), Oe();
		},
		resize() {
			R || Ne();
		},
		snapshot() {
			return R || De(), e.toDataURL("image/png");
		},
		dispose() {
			R || (R = !0, Pe?.disconnect(), Ie(), I && cancelAnimationFrame(I), z?.dispose(), e.removeAttribute("role"), e.removeAttribute("aria-label"), e.removeAttribute("aria-hidden"));
		}
	};
	return Le;
}
//#endregion
export { l as DEFAULT_CHARSET, o as DRUM_ALNUM, c as DRUM_DIGITS, s as DRUM_NORDIC, M as FLAP_FLIGHT, j as FLAP_NEXT, A as FLAP_ROW, h as chromaDrum, le as createMechSound, Q as createSplitFlap, k as flapAngle, O as flapGlyph, d as flapIndex, se as flapLandings, D as flapPixels, N as flapRows, oe as flapState, u as flapsOf, p as padCells, g as paletteFrame, a as parseColor, f as stepsBetween };

