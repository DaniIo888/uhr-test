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
//#region ../../shared/pixel.ts
function o(e, t) {
	if (!Number.isFinite(e)) throw RangeError(`glowbox: ${t} must be a finite number (got ${e}).`);
	return e;
}
function s(e, t, n = 1) {
	let r = Math.round(o(e, t));
	if (r < n) throw RangeError(`glowbox: ${t} must be at least ${n} px (got ${e}).`);
	return r;
}
//#endregion
//#region ../../shared/pixel-segments.ts
function c(e, t, { stroke: n = 1, width: r } = {}) {
	let i = s(n, `${e} stroke`), a = s(t, `${e} height`, 3 * i + 2);
	return {
		height: a,
		stroke: i,
		width: s(r ?? a / 2, `${e} width`, 2 * i + 1)
	};
}
function l(e, t = {}) {
	let n = c("pixelSegments", e, t), { stroke: r, width: i } = n;
	e = n.height;
	let a = Math.floor((e - r) / 2), o = {
		x: r,
		w: i - 2 * r,
		h: r
	}, s = {
		y: r,
		w: r,
		h: a - r
	}, l = {
		y: a + r,
		w: r,
		h: e - r - (a + r)
	};
	return {
		a: {
			...o,
			y: 0
		},
		b: {
			...s,
			x: i - r
		},
		c: {
			...l,
			x: i - r
		},
		d: {
			...o,
			y: e - r
		},
		e: {
			...l,
			x: 0
		},
		f: {
			...s,
			x: 0
		},
		g: {
			...o,
			y: a
		},
		dp: {
			x: i,
			y: e - r,
			w: r,
			h: r
		}
	};
}
//#endregion
//#region ../../shared/fit.ts
function u(e, t) {
	let n = typeof window < "u" && window.devicePixelRatio || 1, r = e.getBoundingClientRect();
	return {
		w: Math.max(1, r.width || e.clientWidth || 1),
		h: Math.max(1, r.height || e.clientHeight || 1),
		dpr: Math.min(n, t > 0 ? t : 1)
	};
}
function d(e, { w: t, h: n, dpr: r }) {
	r !== 1 && !e.style.width && !e.style.height && Math.abs(t - e.width) < 1 && Math.abs(n - e.height) < 1 && (e.style.width = `${t}px`, e.style.height = `${n}px`), e.width = Math.max(1, Math.round(t * r)), e.height = Math.max(1, Math.round(n * r));
}
//#endregion
//#region ../../shared/theme.ts
var f = "(prefers-color-scheme: light)";
function p(e) {
	return e === "light" || e === "dark" ? e : e !== "auto" || typeof matchMedia > "u" ? "dark" : matchMedia(f).matches ? "light" : "dark";
}
function m(e, t) {
	if (e !== "auto" || typeof matchMedia > "u") return () => {};
	let n = matchMedia(f), r = () => t(n.matches ? "light" : "dark");
	return n.addEventListener("change", r), () => n.removeEventListener("change", r);
}
//#endregion
//#region src/seven.ts
var h = 60, g = 100, _ = .09, v = 7.4, y = 1.6, b = 8, x = 47, S = 9, C = 50, w = 91;
function T(e) {
	let t = v / 2;
	return [
		9.6,
		e,
		13.3,
		e - t,
		41.699999999999996,
		e - t,
		45.4,
		e,
		41.699999999999996,
		e + t,
		13.3,
		e + t
	];
}
function E(e, t, n) {
	let r = t + y, i = n - y, a = v / 2;
	return [
		e,
		r,
		e + a,
		r + a,
		e + a,
		i - a,
		e,
		i,
		e - a,
		i - a,
		e - a,
		r + a
	];
}
var D = [
	T(S),
	E(x, S, C),
	E(x, C, w),
	T(w),
	E(b, C, w),
	E(b, S, C),
	T(C)
], O = [
	55,
	w,
	v * .42
], ee = [[
	30,
	36,
	v * .52
], [
	30,
	64,
	v * .52
]], te = D.map((e) => {
	let t = 0, n = 0;
	for (let r = 0; r < e.length; r += 2) t += e[r], n += e[r + 1];
	let r = e.length / 2;
	return [t / r, n / r];
});
te.push([O[0], O[1]]);
var k = {
	0: 63,
	1: 6,
	2: 91,
	3: 79,
	4: 102,
	5: 109,
	6: 125,
	7: 7,
	8: 127,
	9: 111,
	"-": 64,
	A: 119,
	b: 124,
	C: 57,
	d: 94,
	E: 121,
	F: 113
}, A = [
	"a",
	"b",
	"c",
	"d",
	"e",
	"f",
	"g"
], j = {
	width: h,
	height: g
}, M = _;
function N() {
	return {
		segments: D.map((e, t) => ({
			name: A[t],
			polygon: Array.from({ length: e.length / 2 }, (t, n) => [e[n * 2], e[n * 2 + 1]])
		})),
		dp: {
			cx: O[0],
			cy: O[1],
			r: O[2]
		}
	};
}
function P(e) {
	let t = ne((e == null ? "" : String(e)).slice(0, 1));
	return A.filter((e, n) => t & 1 << n);
}
var ne = (e) => k[e] ?? k[e.toUpperCase()] ?? k[e.toLowerCase()] ?? 0, F = (e) => Math.max(0, Math.min(255, Math.round(e * 255))), I = !1, L = (e) => {
	let t = e == null ? "" : String(e);
	return t.length > 1 && !I && (I = !0, console.warn(`glowbox: a seven-segment digit shows one symbol — "${t}" truncated to "${t[0]}". Compose a row for multi-digit values.`)), t.slice(0, 1);
};
function R(e, t = {}) {
	let n = e.getContext("2d");
	if (!n) return null;
	let r = L(t.value), i = t.dp ?? !1, o = t.style ?? "led", s = t.color == null ? null : a(t.color), c = t.background == null ? null : a(t.background), l = t.glow ?? .7, f = t.ghost ?? !0, _ = t.age ?? 0, v = t.transition ?? 90, y = t.pixelRatio ?? 2, b = t.label ?? "", x = t.bare ?? !1, S = {
		dark: {
			shadow: .5,
			rim: .07
		},
		light: {
			shadow: .66,
			rim: .14
		}
	}, C = t.theme ?? "dark", w = p(C), T = S[w], E = 0, k = 0, A = 1, j = typeof matchMedia < "u" && matchMedia("(prefers-reduced-motion: reduce)").matches, M = Math.random() * 1e3, N = [];
	for (let e = 0; e < 8; e++) N.push(.5 + .5 * Math.sin(M + e * 12.9898));
	let P = N.indexOf(Math.max(...N)), I = N.indexOf(Math.max(...N.filter((e, t) => t !== P))), R = .95, B = /* @__PURE__ */ new Float32Array(8), V = [];
	for (let e = 0; e < 8; e++) V.push((Math.sin(M * 2 + e * 78.233) + 1) / 2 * .35);
	let H = 1, U = P, W = 0, G = 0, K = null, q = !1, re = () => o === "vfd" ? {
		color: s ?? [
			.45,
			1,
			.85
		],
		bg: c ?? [
			.012,
			.02,
			.028
		],
		core: [
			.85,
			1,
			.95
		],
		halo: 1.6,
		mesh: !0
	} : {
		color: s ?? [
			1,
			.22,
			.08
		],
		bg: c ?? [
			.03,
			.02,
			.02
		],
		core: [
			1,
			.55,
			.3
		],
		halo: 1,
		mesh: !1
	}, J = () => r === ":" ? 3 : ne(r) | (i ? 128 : 0), Y = null, ie = () => {
		if (Y) return Y;
		Y = D.map((e) => {
			let t = new Path2D();
			t.moveTo(e[0], e[1]);
			for (let n = 2; n < e.length; n += 2) t.lineTo(e[n], e[n + 1]);
			return t.closePath(), t;
		});
		let e = new Path2D();
		return e.arc(O[0], O[1], O[2], 0, Math.PI * 2), Y.push(e), Y;
	}, X = null, ae = () => X || (X = ee.map(([e, t, n]) => {
		let r = new Path2D();
		return r.arc(e, t, n, 0, Math.PI * 2), r;
	}), X), Z = (e, t) => `rgba(${F(e[0])},${F(e[1])},${F(e[2])},${t})`;
	function Q() {
		if (!E || !k) return;
		let t = n, i = re();
		t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, e.width, e.height), t.scale(A, A);
		let a = x ? 0 : Math.max(2, E * .04), o = x ? 0 : Math.max(2, k * .04), s = Math.max(1, E - a * 2), c = Math.max(1, k - o * 2), u = Math.min(s, c) * .08, d = Math.min(s * .7 / h, c * .75 / g) * g < 34;
		if (t.save(), x || (d || (t.shadowColor = `rgba(0,0,0,${T.shadow})`, t.shadowBlur = Math.min(a, o) * 1.6, t.shadowOffsetY = Math.min(o * .5, 3)), z(t, a, o, s, c, u), t.fillStyle = Z(i.bg, 1), t.fill()), t.restore(), t.save(), x || (z(t, a, o, s, c, u), t.clip()), !d && !x) {
			let e = t.createRadialGradient(a + s / 2, o + c / 2, 0, a + s / 2, o + c / 2, Math.max(s, c) * .7);
			e.addColorStop(0, Z(i.bg, 0)), e.addColorStop(1, "rgba(0,0,0,0.35)"), t.fillStyle = e, t.fillRect(a, o, s, c);
		}
		let p = r === ":", m = p ? Math.min(c * .78 / g, s * .85 / 14) : Math.min(s * .7 / h, c * .78 / g), v = a + s / 2, y = o + c / 2;
		t.translate(v, y), t.transform(1, 0, -.09, 1, 0, 0), t.scale(m, m), t.translate(-30, -50);
		let b = p ? ae() : ie(), S = p ? ee : te, C = J(), w = g * m;
		for (let e = 0; e < (p ? 2 : 8); e++) {
			if (!p && e === 7 && !(C & 128) && B[7] < .01) {
				f && !d && (t.fillStyle = Z(i.color, .1), t.fill(b[7]));
				continue;
			}
			let n = 1 - N[e] * _ * .5, r = e === P && _ >= R ? 0 : B[e] * n * (e === U && _ > .7 ? H : 1);
			if (r < .02) {
				f && !d && (t.fillStyle = "rgba(140,140,150,0.07)", t.fill(b[e]), t.fillStyle = Z(i.color, .09), t.fill(b[e]));
				continue;
			}
			let a = w * .18 * l * i.halo * r;
			if (t.save(), t.fillStyle = Z(i.color, r), t.shadowColor = Z(i.color, .5 * r * l), t.shadowBlur = a * 2.4 * (d ? .5 : 1), t.fill(b[e]), t.shadowColor = Z(i.color, .9 * r), t.shadowBlur = a * (d ? .5 : 1), t.fill(b[e]), t.fill(b[e]), t.shadowBlur = 0, !d) {
				let [n, a] = S[e];
				t.fillStyle = Z(i.core, .55 * r * r), t.save(), t.translate(n, a), t.scale(.55, .55), t.translate(-n, -a), t.fill(b[e]), t.restore();
			}
			t.restore();
		}
		if (i.mesh && !d) {
			t.save(), t.setTransform(1, 0, 0, 1, 0, 0), t.scale(A, A), z(t, a, o, s, c, u), t.clip(), t.strokeStyle = "rgba(0,0,0,0.28)", t.lineWidth = Math.max(.5, w * .006);
			let e = Math.max(2.5, w * .032);
			t.beginPath();
			for (let n = o; n < o + c; n += e) t.moveTo(a, n), t.lineTo(a + s, n);
			for (let n = a; n < a + s; n += e * 1.6) t.moveTo(n, o), t.lineTo(n, o + c);
			t.stroke(), t.restore();
		}
		t.restore(), !d && !x && (z(t, a, o, s, c, u), t.lineWidth = 1, t.strokeStyle = `rgba(255,255,255,${T.rim})`, t.stroke());
	}
	function oe() {
		if ((j || v <= 0) && H >= 1) {
			let e = J();
			for (let t = 0; t < 8; t++) B[t] = e & 1 << t ? 1 : 0;
			Q();
			return;
		}
		if (W) return;
		G = performance.now();
		let e = () => {
			W = 0;
			let t = performance.now(), n = Math.min(.1, (t - G) / 1e3);
			G = t;
			let r = J(), i = j ? 0 : v / 1e3, a = !1;
			for (let e = 0; e < 8; e++) {
				let t = r & 1 << e ? 1 : 0;
				if (i <= 0) {
					B[e] = t;
					continue;
				}
				let o = n / (i * (1 + V[e])), s = B[e] + Math.sign(t - B[e]) * o;
				B[e] = t > B[e] ? Math.min(t, s) : Math.max(t, s), B[e] !== t && (a = !0);
			}
			H < 1 && (H = Math.min(1, H + n * 6), a = !0), Q(), a && (W = requestAnimationFrame(e));
		};
		W = requestAnimationFrame(e);
	}
	function se() {
		if (K) return;
		let e = () => {
			K = null, !(_ <= .7 || j) && (U = _ >= R || _ >= .9 && Math.random() < .35 ? I : P, B[U] > .5 && (H = .05 + Math.random() * .3, oe()), K = setTimeout(e, 400 + Math.random() * 2e3));
		};
		K = setTimeout(e, 400 + Math.random() * 2e3);
	}
	function ce() {
		_ > .7 && !j ? se() : K && (clearTimeout(K), K = null, H = 1);
	}
	function $() {
		let t = u(e, y);
		({w: E, h: k, dpr: A} = t), d(e, t), Q();
	}
	function le() {
		e.setAttribute("role", "img");
		let t = b || (r ? r + (i ? "." : "") : "");
		t ? (e.setAttribute("aria-label", t), e.removeAttribute("aria-hidden")) : (e.setAttribute("aria-hidden", "true"), e.removeAttribute("aria-label"));
	}
	le();
	let ue = typeof ResizeObserver < "u" ? new ResizeObserver(() => $()) : null, de = (e) => {
		w = e, T = S[w], Q();
	}, fe = m(C, de);
	ue?.observe(e);
	{
		let e = J();
		for (let t = 0; t < 8; t++) B[t] = e & 1 << t ? 1 : 0;
	}
	return $(), ce(), {
		setValue(e) {
			q || (r = L(e), le(), oe());
		},
		setOptions(e) {
			q || (e.theme !== void 0 && e.theme !== C && (C = e.theme, w = p(C), T = S[w], fe(), fe = m(C, de)), e.style != null && (o = e.style), e.color !== void 0 && (s = e.color == null ? null : a(e.color)), e.background !== void 0 && (c = e.background == null ? null : a(e.background)), e.glow != null && (l = e.glow), e.ghost != null && (f = e.ghost), e.bare != null && (x = e.bare), e.age != null && (_ = Math.max(0, Math.min(1, e.age))), e.transition != null && (v = e.transition), e.dp != null && (i = e.dp), e.value !== void 0 && (r = L(e.value)), e.label !== void 0 && (b = e.label), le(), ce(), e.pixelRatio != null && (y = e.pixelRatio, $()), oe());
		},
		resize() {
			q || $();
		},
		snapshot() {
			return q || Q(), e.toDataURL("image/png");
		},
		dispose() {
			q || (q = !0, fe(), ue?.disconnect(), W && cancelAnimationFrame(W), K && clearTimeout(K), e.removeAttribute("role"), e.removeAttribute("aria-label"), e.removeAttribute("aria-hidden"));
		}
	};
}
function z(e, t, n, r, i, a) {
	let o = Math.max(0, Math.min(a, r / 2, i / 2));
	e.beginPath(), e.moveTo(t + o, n), e.arcTo(t + r, n, t + r, n + i, o), e.arcTo(t + r, n + i, t, n + i, o), e.arcTo(t, n + i, t, n, o), e.arcTo(t, n, t + r, n, o), e.closePath();
}
//#endregion
//#region ../../shared/wear.ts
var B = .7, V = .95, H = 1.4, U = (e, t, n) => {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2654435761);
	return r = Math.imul(r ^ r >>> 15, 2246822507), r = Math.imul(r ^ r >>> 13, 3266489909), ((r ^ r >>> 16) >>> 0) / 4294967296;
};
function W(e, t) {
	let n = new Float32Array(e);
	for (let r = 0; r < e; r++) n[r] = .5 + .5 * Math.sin(t + r * 12.9898);
	return n;
}
function G(e, { age: t, seed: n, t: r }, i = new Float32Array(e)) {
	let a = W(e, n), o = 0;
	for (let t = 1; t < e; t++) a[t] > a[o] && (o = t);
	let s = +(o === 0);
	for (let t = 0; t < e; t++) t !== o && a[t] > a[s] && (s = t);
	for (let n = 0; n < e; n++) i[n] = 1 - a[n] * t * .5;
	if (t > .7 && e > 1) {
		let e = Math.floor(r / H), a = Math.round(n * 1e3), c = e * H + U(a, e, 1) * .9999999999999999;
		if (U(a, e, 2) < .85 && r >= c) {
			let n = .05 + .3 * U(a, e, 3), l = t >= .95 || t >= .9 && U(a, e, 4) < .35 ? s : o;
			i[l] *= Math.min(1, n + (r - c) * 6);
		}
	}
	return t >= .95 && (i[o] = 0), i;
}
//#endregion
//#region src/pixel-digits.ts
var K = [
	"a",
	"b",
	"c",
	"d",
	"e",
	"f",
	"g"
];
function q(e, t) {
	let { height: n, stroke: r, width: i } = c("pixelText", t.height, t), a = s(t.gap ?? 2 * r, "pixelText gap", 0), { colon: o = !0 } = t, u = l(n, {
		stroke: r,
		width: i
	}), d = Math.floor((n - r) / 2), f = [], p = 0, m = 0, h = -1;
	return [...e].forEach((e, t) => {
		if (e === ".") {
			if (h < 0) return;
			let e = {
				...u.dp,
				x: p + Math.floor((a - u.dp.w) / 2)
			};
			f.push({
				index: h,
				name: "dp",
				rects: [e],
				on: !0
			}), m = e.x + e.w, h = -1;
			return;
		}
		if (p > 0 && (p += a), e === ":") {
			let e = (e) => ({
				x: p,
				y: e,
				w: r,
				h: r
			});
			f.push({
				index: t,
				name: "colon",
				rects: [e(d - 2 * r), e(d + 2 * r)],
				on: o
			}), p += r, h = -1;
			return;
		}
		let n = new Set(P(e));
		for (let e of K) {
			let r = u[e];
			f.push({
				index: t,
				name: e,
				rects: [{
					...r,
					x: p + r.x
				}],
				on: n.has(e)
			});
		}
		p += i, h = t;
	}), {
		width: Math.max(p, m),
		height: n,
		parts: f
	};
}
function re(e, t) {
	let n = G(e.parts.length, t);
	return e.parts.forEach((e, t) => {
		e.on || (n[t] = 0);
	}), n;
}
//#endregion
export { V as DEAD_AT, B as FLICKER_FROM, M as SEGMENT_SLANT, j as SEGMENT_VIEWBOX, R as createSevenSegment, P as litSegments, a as parseColor, re as pixelLevels, l as pixelSegments, q as pixelText, N as segmentGeometry, G as wearLevels, W as wearOf };

