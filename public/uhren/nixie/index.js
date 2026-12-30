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
//#region glyphs/0.svg?raw
var o = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 0</title><path id=\"zero\" d=\"M 28 3.5 C 14 3.5 0 17.5 0 45.5 C 0 73.5 14 87.5 28 87.5 C 42 87.5 56 73.5 56 45.5 C 56 17.5 42 3.5 28 3.5 Z\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", s = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 1</title><path id=\"uno\" d=\"M 28 7 L 28 84\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", c = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 2</title><path id=\"dos\" d=\"M 7 28 C 7 14 17.49 7 28 7 C 38.443 7 49 14 49 28 C 49 42 32.068 48.432 21 59.5 C 14 66.5 7 77 7 84 L 49 84\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", l = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 3</title><path id=\"windows\" d=\"M 14 7 C 28 7 42 7 49 7 C 42 14 28 28 28 28 C 42 28 56 42 56 56 C 56 70 42 84 28 84 C 14 84 0 70 0 56\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", u = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 4</title><path id=\"linux\" d=\"M 42 6 L 3.5 63 L 56 63 M 42 6 L 42 84\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", d = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 5</title><path id=\"macos\" d=\"M 56 7 L 21 7 C 21 7 21 7 14 35 C 14 35 22.932 26.927 35 28 C 47.697 29.129 60 45.335 56 63 C 53.576 72.152 45.5 84 31.5 84 C 24.5 84 11.368 79.144 7 63\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", f = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 6</title><path id=\"sex\" d=\"M 28 7 C 22.045 12.955 0 45.5 0 63 C 0 77 14 91 28 91 C 42 91 56 77 56 63 C 56 49 42 35 28 35 C 19 35 10.5 38.5 5.5 42.9\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", p = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 7</title><path id=\"nana\" d=\"M 7 7 L 49 7 L 21 84\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", m = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 8</title><path id=\"eight ball\" d=\"M 28 45.5 C 21 45.5 7 38.5 7 24.5 C 7 10.5 21 3.5 28 3.5 C 35 3.5 49 10.5 49 24.5 C 49 38.5 35 45.5 28 45.5 C 12.217 45.5 3.5 59.5 3.5 70 C 3.5 80.5 14 94.5 28 94.5 C 42 94.5 52.5 80.5 52.5 70 C 52.5 59.5 43.48 45.5 28 45.5 Z\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", h = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph 9</title><path id=\"kyu\" d=\"M 21 91 C 35 77 56 49 56 35 C 56 17.5 42 7 28 7 C 14 7 0 21 0 35 C 0 49 14 63 28 63 C 36 63 41.5 61.5 45.8 59.8\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", g = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\">\n  <title>glowbox nixie glyph :</title>\n  <path id=\"matti\" d=\"M 33 39 C 33 42.314 30.314 45 27 45 C 23.686 45 21 42.314 21 39 C 21 35.686 23.686 33 27 33 C 30.314 33 33 35.686 33 39 Z\" fill=\"none\" stroke=\"#000000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n  <path id=\"teppo\" d=\"M 33 63 C 33 66.314 30.314 69 27 69 C 23.686 69 21 66.314 21 63 C 21 59.686 23.686 57 27 57 C 30.314 57 33 59.686 33 63 Z\" fill=\"none\" stroke=\"#000000\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n</svg>", _ = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph -</title><path id=\"viiva\" d=\"M 14 49 L 42 49\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n", v = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 60 100\" width=\"120\" height=\"200\"><title>glowbox nixie glyph .</title><path id=\"piste\" d=\"M 33 75 C 33 78.314 30.314 81 27 81 C 23.686 81 21 78.314 21 75 C 21 71.686 23.686 69 27 69 C 30.314 69 33 71.686 33 75 Z\" fill=\"none\" stroke=\"#1e1e1e\" stroke-width=\"4.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>\n";
//#endregion
//#region ../../shared/fit.ts
function y(e, t) {
	let n = typeof window < "u" && window.devicePixelRatio || 1, r = e.getBoundingClientRect();
	return {
		w: Math.max(1, r.width || e.clientWidth || 1),
		h: Math.max(1, r.height || e.clientHeight || 1),
		dpr: Math.min(n, t > 0 ? t : 1)
	};
}
function b(e, { w: t, h: n, dpr: r }) {
	r !== 1 && !e.style.width && !e.style.height && Math.abs(t - e.width) < 1 && Math.abs(n - e.height) < 1 && (e.style.width = `${t}px`, e.style.height = `${n}px`), e.width = Math.max(1, Math.round(t * r)), e.height = Math.max(1, Math.round(n * r));
}
//#endregion
//#region ../../shared/theme.ts
var x = "(prefers-color-scheme: light)";
function S(e) {
	return e === "light" || e === "dark" ? e : e !== "auto" || typeof matchMedia > "u" ? "dark" : matchMedia(x).matches ? "light" : "dark";
}
function C(e, t) {
	if (e !== "auto" || typeof matchMedia > "u") return () => {};
	let n = matchMedia(x), r = () => t(n.matches ? "light" : "dark");
	return n.addEventListener("change", r), () => n.removeEventListener("change", r);
}
//#endregion
//#region src/nixie.ts
var w = Math.PI * 2, T = 60, E = 100, D = /* #__PURE__ */ Object.assign({
	"../glyphs/0.svg": o,
	"../glyphs/1.svg": s,
	"../glyphs/2.svg": c,
	"../glyphs/3.svg": l,
	"../glyphs/4.svg": u,
	"../glyphs/5.svg": d,
	"../glyphs/6.svg": f,
	"../glyphs/7.svg": p,
	"../glyphs/8.svg": m,
	"../glyphs/9.svg": h,
	"../glyphs/colon.svg": g,
	"../glyphs/dash.svg": _,
	"../glyphs/dot.svg": v
}), O = (e) => [...e.matchAll(/\bd\s*=\s*(["'])([\s\S]*?)\1/g)].map((e) => e[2]).join(" "), k = {}, A = "";
for (let [e, t] of Object.entries(D)) {
	let n = e.slice(e.lastIndexOf("/") + 1, -4), r = n === "dash" ? "-" : n === "colon" ? ":" : n === "dot" ? "." : n, i = O(t);
	i && (r === ":" ? A = i : k[r] = i);
}
var ee = "1234567890", j = {};
for (let e = 0; e < 10; e++) j[ee[e]] = e;
var te = (e) => {
	let t = j[e];
	if (t === void 0) return {
		ox: 0,
		oy: 0,
		ds: 1
	};
	let n = (t - 4.5) / 4.5;
	return {
		ox: n * 1.2,
		oy: -n * 1.1 - .4 * Math.sin(t * 1.7),
		ds: 1 - t * .02
	};
}, ne = {
	classic: {
		sx: 1,
		sy: 1,
		lw: 4.2
	},
	slim: {
		sx: .84,
		sy: 1.06,
		lw: 3.2
	},
	tall: {
		sx: .9,
		sy: 1.16,
		lw: 3.7
	}
}, M = [
	.52,
	.52,
	.56
], N = [
	1,
	.45,
	.08
], P = [
	.03,
	.03,
	.045
], F = /* @__PURE__ */ new Map(), re = (e) => {
	let t = e === ":" ? A : k[e];
	if (!t) return null;
	let n = F.get(e);
	return n || (n = new Path2D(t), F.set(e, n)), n;
}, I = !1, L = (e) => {
	let t = e == null ? "" : String(e);
	return t.length > 1 && !I && (I = !0, console.warn(`glowbox: a nixie tube shows one symbol — "${t}" truncated to "${t[0]}". Compose a row of tubes for multi-digit values.`)), t.slice(0, 1);
}, R = (e) => Math.max(0, Math.min(255, Math.round(e * 255)));
function z(e) {
	let t = L(e);
	return t === ":" ? A || null : k[t] || null;
}
var B = {
	width: T,
	height: E
};
function V() {
	return [...ee].map((e) => {
		let { ox: t, oy: n } = te(e);
		return {
			symbol: e,
			path: k[e] ?? "",
			depth: j[e],
			offset: [t, n]
		};
	});
}
function H(e) {
	let t = ne[e];
	return {
		squash: [t.sx, t.sy],
		strokeWidth: t.lw
	};
}
function ie(e, t) {
	let n = Math.max(e, t) * .06, r = n * Math.sqrt(3), i = [];
	for (let a = -n; a < t + n; a += n * 1.5) {
		let t = Math.round(a / (n * 1.5)) % 2 * (r / 2);
		for (let n = -r; n < e + r; n += r) i.push({
			x: n + t,
			y: a
		});
	}
	return {
		radius: n,
		cells: i
	};
}
var U = [
	M[0],
	M[1],
	M[2]
];
function W(e, t = {}) {
	let n = e.getContext("2d");
	if (!n) return null;
	let r = L(t.value), i = t.style ?? "classic", o = a(t.color ?? N), s = t.glow ?? .7, c = a(t.background ?? P), l = t.mesh ?? !0, u = t.ghost ?? !0, d = a(t.wire ?? M), f = t.pixelRatio ?? 2, p = t.bare ?? !1, m = {
		dark: {
			shadow: .42,
			rim: .08
		},
		light: {
			shadow: .6,
			rim: .16
		}
	}, h = t.theme ?? "dark", g = S(h), _ = m[g], v = t.label ?? "", x = 0, D = 0, O = 1, k = !1, A = (e) => `rgb(${R(e[0])},${R(e[1])},${R(e[2])})`, F = (e, t) => `rgba(${R(e[0])},${R(e[1])},${R(e[2])},${t})`;
	function I(e, t, r) {
		n.beginPath();
		for (let i = 0; i < 6; i++) {
			let a = Math.PI / 6 + i * Math.PI / 3, o = e + r * Math.cos(a), s = t + r * Math.sin(a);
			i ? n.lineTo(o, s) : n.moveTo(o, s);
		}
		n.closePath();
	}
	function z(e, t) {
		n.strokeStyle = "rgba(120,120,135,0.09)", n.lineWidth = .8;
		let { radius: r, cells: i } = ie(e, t);
		for (let e of i) I(e.x, e.y, r), n.stroke();
	}
	function B(e, t, r, i, a) {
		let o = Math.max(0, Math.min(a, r / 2, i / 2)), s = n;
		s.beginPath(), s.moveTo(e + o, t), s.arcTo(e + r, t, e + r, t + i, o), s.arcTo(e + r, t + i, e, t + i, o), s.arcTo(e, t + i, e, t, o), s.arcTo(e, t, e + r, t, o), s.closePath();
	}
	function V() {
		if (!x || !D) return;
		let t = n;
		t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, e.width, e.height), t.scale(O, O);
		let a = p ? 0 : x * .08, f = p ? 0 : D * .05, m = Math.max(1, x - 2 * a), h = Math.max(1, D - 2 * f), g = Math.min(m, h) * .1, v = Math.min(a, f);
		if (p || (t.save(), t.shadowColor = `rgba(0,0,0,${_.shadow})`, t.shadowBlur = v * 1.6, t.shadowOffsetY = f * .3, B(a, f, m, h, g), t.fillStyle = "#000", t.fill(), t.restore()), t.save(), p || (B(a, f, m, h, g), t.clip()), t.translate(a, f), !p) {
			let e = t.createRadialGradient(m / 2, h / 2, 0, m / 2, h / 2, Math.max(m, h) * .72);
			e.addColorStop(0, F(c, 1)), e.addColorStop(1, F([
				c[0] * .16,
				c[1] * .16,
				c[2] * .18
			], 1)), t.fillStyle = e, t.fillRect(0, 0, m, h);
		}
		let y = m / 2, b = h / 2, S = ne[i], C = r === ":" || r === ".", k = C ? h * .62 : Math.min(m * .6 / T, h * .7 / E) * E, M = k < 32, N = k < 64;
		l && h >= 34 && z(m, h);
		let P = C ? Math.min(h * .62 / E, m * .9 / 24) : N ? Math.min(m * .82 / T, h * .82 / E) : Math.min(m * .72 / T, h * .68 / E), I = E * P, L = M ? 2.4 : N ? 1.5 : 1, R = (e) => Math.min(I * e * s, 160);
		t.lineJoin = "round", t.lineCap = "round";
		let V = (e, n) => {
			let { ox: r, oy: i, ds: a } = te(n);
			t.save(), t.translate(y + r * P, b + i * P), t.scale(P * S.sx * a, P * S.sy * a), t.translate(-30, -50), t.stroke(e), t.restore();
		};
		if (u && !N && j[r] !== void 0) {
			t.shadowBlur = 0;
			for (let e of ee) {
				if (e === r) continue;
				let n = re(e);
				if (!n) continue;
				let i = j[e] / 9;
				t.strokeStyle = F(d, .3 - i * .19), t.lineWidth = S.lw * .72, V(n, e);
			}
		}
		let H = re(r);
		if (H) {
			let e = M ? [[
				.3,
				.6,
				1.3
			]] : N ? [[
				.42,
				.4,
				1.5
			], [
				.13,
				.85,
				1
			]] : [
				[
					.6,
					.3,
					1.7
				],
				[
					.28,
					.6,
					1.15
				],
				[
					.09,
					.92,
					.85
				]
			];
			t.shadowColor = A(o);
			for (let [n, i, a] of e) t.shadowBlur = R(n), t.strokeStyle = F(o, i), t.lineWidth = S.lw * a * L, V(H, r);
			t.shadowBlur = R(.05), t.strokeStyle = F([
				Math.min(1, o[0] + .55),
				Math.min(1, o[1] + .45),
				Math.min(1, o[2] + .35)
			], .95), t.lineWidth = S.lw * (M ? .62 : .42) * L, V(H, r), t.shadowBlur = 0;
		}
		!M && !p && (t.fillStyle = "rgba(255,255,255,0.045)", t.beginPath(), t.ellipse(m * .36, h * .28, m * .2, h * .12, -.5, 0, w), t.fill()), t.restore(), p || (B(a, f, m, h, g), t.lineWidth = 1, t.strokeStyle = `rgba(255,255,255,${_.rim})`, t.stroke());
	}
	function H() {
		let t = y(e, f);
		({w: x, h: D, dpr: O} = t), b(e, t), V();
	}
	function U() {
		e.setAttribute("role", "img");
		let t = v || r;
		t ? (e.setAttribute("aria-label", t), e.removeAttribute("aria-hidden")) : (e.setAttribute("aria-hidden", "true"), e.removeAttribute("aria-label"));
	}
	U();
	let W = typeof ResizeObserver < "u" ? new ResizeObserver(() => H()) : null, G = (e) => {
		g = e, _ = m[g], V();
	}, K = C(h, G);
	return W?.observe(e), H(), {
		setValue(e) {
			k || (r = L(e), U(), V());
		},
		setOptions(e) {
			if (!k) {
				if (e.theme !== void 0 && e.theme !== h && (h = e.theme, g = S(h), _ = m[g], K(), K = C(h, G)), e.style != null && (i = e.style), e.color !== void 0 && (o = a(e.color ?? N)), e.glow != null && (s = e.glow), e.background !== void 0 && (c = a(e.background ?? P)), e.mesh != null && (l = e.mesh), e.ghost != null && (u = e.ghost), e.wire !== void 0 && (d = a(e.wire ?? M)), e.bare != null && (p = e.bare), e.value !== void 0 && (r = L(e.value)), e.label !== void 0 && (v = e.label), U(), e.pixelRatio != null) {
					f = e.pixelRatio, H();
					return;
				}
				V();
			}
		},
		resize() {
			k || H();
		},
		snapshot() {
			return k || V(), e.toDataURL("image/png");
		},
		dispose() {
			k || (k = !0, K(), W?.disconnect(), e.removeAttribute("role"), e.removeAttribute("aria-label"), e.removeAttribute("aria-hidden"));
		}
	};
}
//#endregion
//#region ../../shared/path-parse.ts
var G = (e) => /[a-zA-Z]/.test(e);
function K(e, t, n, r, i, a, o, s, c) {
	n = Math.abs(n), r = Math.abs(r);
	let l = i * Math.PI / 180, u = Math.cos(l), d = Math.sin(l), f = (e - s) / 2, p = (t - c) / 2, m = u * f + d * p, h = -d * f + u * p, g = m * m / (n * n) + h * h / (r * r);
	if (g > 1) {
		let e = Math.sqrt(g);
		n *= e, r *= e;
	}
	let _ = n * n * r * r - n * n * h * h - r * r * m * m, v = n * n * h * h + r * r * m * m, y = (a === o ? -1 : 1) * Math.sqrt(Math.max(0, _ / v)), b = y * n * h / r, x = -y * r * m / n, S = u * b - d * x + (e + s) / 2, C = d * b + u * x + (t + c) / 2, w = (e, t, n, r) => {
		let i = e * r - t * n < 0 ? -1 : 1, a = Math.hypot(e, t) * Math.hypot(n, r);
		return i * Math.acos(Math.max(-1, Math.min(1, (e * n + t * r) / a)));
	}, T = w(1, 0, (m - b) / n, (h - x) / r), E = w((m - b) / n, (h - x) / r, (-m - b) / n, (-h - x) / r);
	!o && E > 0 && (E -= 2 * Math.PI), o && E < 0 && (E += 2 * Math.PI);
	let D = Math.max(1, Math.ceil(Math.abs(E) / (Math.PI / 2))), O = [], k = (e) => [S + n * Math.cos(e) * u - r * Math.sin(e) * d, C + n * Math.cos(e) * d + r * Math.sin(e) * u], A = (e) => [-n * Math.sin(e) * u - r * Math.cos(e) * d, -n * Math.sin(e) * d + r * Math.cos(e) * u];
	for (let e = 0; e < D; e++) {
		let t = T + E * e / D, n = T + E * (e + 1) / D, r = 4 / 3 * Math.tan((n - t) / 4), i = k(t), a = k(n), o = A(t), s = A(n);
		O.push([
			[i[0] + r * o[0], i[1] + r * o[1]],
			[a[0] - r * s[0], a[1] - r * s[1]],
			a
		]);
	}
	return O;
}
function ae(e) {
	let t = 0, n = (n) => {
		throw Error(`glowbox: bad SVG path data at ${t}: ${n} (…"${e.slice(t, t + 12)}")`);
	}, r = () => {
		for (; t < e.length && /[\s,]/.test(e[t]);) t++;
	}, i = () => (r(), t < e.length && !G(e[t])), a = () => {
		r();
		let i = /^[-+]?(\d*\.\d+|\d+\.?)([eE][-+]?\d+)?/.exec(e.slice(t));
		return i || n("number expected"), t += i[0].length, parseFloat(i[0]);
	}, o = () => {
		r();
		let i = e[t];
		return i !== "0" && i !== "1" && n("flag expected"), t++, +(i === "1");
	}, s = [], c = null, l = 0, u = 0, d = 0, f = 0, p = null, m = 0, h = null, g = 0, _ = () => (c || (c = {
		start: [l, u],
		items: [],
		closed: !1
	}, s.push(c)), c), v = (e, t) => {
		_().items.push({ line: [e, t] }), l = e, u = t;
	}, y = (e) => {
		_().items.push({ cubic: e }), l = e[2][0], u = e[2][1];
	};
	for (r(); t < e.length && (r(), !(t >= e.length));) {
		let r = e[t];
		G(r) || n("command expected"), t++;
		let s = r === r.toLowerCase(), _ = r.toUpperCase(), b = !1;
		switch (_) {
			case "M": {
				let e = !0;
				do {
					let t = a() + (s ? l : 0), n = a() + (s ? u : 0);
					e ? (c = null, l = t, u = n, d = t, f = n, e = !1) : v(t, n);
				} while (i());
				break;
			}
			case "L":
				do
					v(a() + (s ? l : 0), a() + (s ? u : 0));
				while (i());
				break;
			case "H":
				do
					v(a() + (s ? l : 0), u);
				while (i());
				break;
			case "V":
				do
					v(l, a() + (s ? u : 0));
				while (i());
				break;
			case "C":
				do {
					let e = [a() + (s ? l : 0), a() + (s ? u : 0)], t = [a() + (s ? l : 0), a() + (s ? u : 0)];
					y([
						e,
						t,
						[a() + (s ? l : 0), a() + (s ? u : 0)]
					]), p = t[0], m = t[1];
				} while (i());
				b = !0;
				break;
			case "S":
				do {
					let e = p == null ? [l, u] : [2 * l - p, 2 * u - m], t = [a() + (s ? l : 0), a() + (s ? u : 0)];
					y([
						e,
						t,
						[a() + (s ? l : 0), a() + (s ? u : 0)]
					]), p = t[0], m = t[1];
				} while (i());
				b = !0;
				break;
			case "Q":
				do {
					let e = [a() + (s ? l : 0), a() + (s ? u : 0)], t = [a() + (s ? l : 0), a() + (s ? u : 0)];
					y([
						[l + 2 / 3 * (e[0] - l), u + 2 / 3 * (e[1] - u)],
						[t[0] + 2 / 3 * (e[0] - t[0]), t[1] + 2 / 3 * (e[1] - t[1])],
						t
					]), h = e[0], g = e[1];
				} while (i());
				b = !0;
				break;
			case "T":
				do {
					let e = h == null ? [l, u] : [2 * l - h, 2 * u - g], t = [a() + (s ? l : 0), a() + (s ? u : 0)];
					y([
						[l + 2 / 3 * (e[0] - l), u + 2 / 3 * (e[1] - u)],
						[t[0] + 2 / 3 * (e[0] - t[0]), t[1] + 2 / 3 * (e[1] - t[1])],
						t
					]), h = e[0], g = e[1];
				} while (i());
				b = !0;
				break;
			case "A":
				do {
					let e = a(), t = a(), n = a(), r = o(), i = o(), c = a() + (s ? l : 0), d = a() + (s ? u : 0);
					if (e === 0 || t === 0) v(c, d);
					else for (let a of K(l, u, e, t, n, r, i, c, d)) y(a);
				} while (i());
				break;
			case "Z":
				c &&= (c.closed = !0, null), l = d, u = f;
				break;
			default: n(`unknown command '${r}'`);
		}
		b || (p = null, h = null);
	}
	return s;
}
function q(e, t, n, r, i) {
	let [a, o, s] = t, c = s[0] - e[0], l = s[1] - e[1], u = Math.abs((a[0] - s[0]) * l - (a[1] - s[1]) * c) + Math.abs((o[0] - s[0]) * l - (o[1] - s[1]) * c);
	if (i >= 18 || u * u <= n * n * (c * c + l * l)) {
		r.push(s);
		return;
	}
	let d = (e, t) => [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2], f = d(e, a), p = d(a, o), m = d(o, s), h = d(f, p), g = d(p, m), _ = d(h, g);
	q(e, [
		f,
		h,
		_
	], n, r, i + 1), q(_, [
		g,
		m,
		s
	], n, r, i + 1);
}
function oe(e, t = {}) {
	let n = (typeof e == "string" ? [e] : e).flatMap(ae), r = Infinity, i = -Infinity, a = Infinity, o = -Infinity, s = ([e, t]) => {
		r = Math.min(r, e), i = Math.max(i, e), a = Math.min(a, t), o = Math.max(o, t);
	};
	for (let e of n) {
		s(e.start);
		for (let t of e.items) "line" in t ? s(t.line) : t.cubic.forEach(s);
	}
	let c = n.length ? Math.hypot(i - r, o - a) : 0, l = Math.max(1e-9, c * Math.max(1e-5, t.tolerance ?? .002)), u = [];
	for (let e of n) {
		let t = [e.start];
		for (let n of e.items) "line" in n ? t.push(n.line) : q(t[t.length - 1], n.cubic, l, t, 0);
		u.push({
			pts: t,
			closed: e.closed
		});
	}
	return u;
}
//#endregion
//#region ../../shared/pixel.ts
function se(e, t) {
	if (!Number.isFinite(e)) throw RangeError(`glowbox: ${t} must be a finite number (got ${e}).`);
	return e;
}
function J(e, t, n = 1) {
	let r = Math.round(se(e, t));
	if (r < n) throw RangeError(`glowbox: ${t} must be at least ${n} px (got ${e}).`);
	return r;
}
//#endregion
//#region ../../shared/pixel-stroke.ts
function Y(e, t, n) {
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
function ce(e, { width: t = 1, closed: n = !1 } = {}) {
	if (!e.length || !Number.isFinite(t)) return [];
	for (let [t, n] of e) if (!Number.isFinite(t) || !Number.isFinite(n)) return [];
	let r = /* @__PURE__ */ new Set(), i = (e) => [Math.floor(e[0]), Math.floor(e[1])], [a, o] = i(e[0]), [s, c] = [a, o];
	for (let t of e) {
		let [e, n] = i(t);
		a = Math.min(a, e), o = Math.min(o, n), s = Math.max(s, e), c = Math.max(c, n);
	}
	let l = Math.floor((t - 1) / 2), u = a - l, d = o - l, f = s - a + t, p = c - o + t, m = (e, n) => {
		for (let i = 0; i < t; i++) for (let a = 0; a < t; a++) r.add((n - d - l + i) * f + (e - u - l + a));
	}, h = (e, t) => {
		let [n, r] = i(e), [a, o] = i(t), s = Math.abs(a - n), c = -Math.abs(o - r), l = n < a ? 1 : -1, u = r < o ? 1 : -1, d = s + c;
		for (;;) {
			if (m(n, r), n === a && r === o) return;
			let e = 2 * d;
			e >= c && (d += c, n += l), e <= s && (d += s, r += u);
		}
	};
	e.length === 1 && m(...i(e[0]));
	for (let t = 1; t < e.length; t++) h(e[t - 1], e[t]);
	n && e.length > 2 && h(e[e.length - 1], e[0]);
	let g = new Uint8Array(f * p);
	for (let e of r) g[e] = 1;
	return Y(g, f, p).map((e) => ({
		...e,
		x: e.x + u,
		y: e.y + d
	}));
}
//#endregion
//#region ../../shared/wear.ts
var le = .7, ue = .95, de = 1.4, X = (e, t, n) => {
	let r = Math.imul(e | 0, 668265261) ^ Math.imul(t | 0, 374761393) ^ Math.imul(n | 0, 2654435761);
	return r = Math.imul(r ^ r >>> 15, 2246822507), r = Math.imul(r ^ r >>> 13, 3266489909), ((r ^ r >>> 16) >>> 0) / 4294967296;
};
function fe(e, t) {
	let n = new Float32Array(e);
	for (let r = 0; r < e; r++) n[r] = .5 + .5 * Math.sin(t + r * 12.9898);
	return n;
}
function pe(e, { age: t, seed: n, t: r }, i = new Float32Array(e)) {
	let a = fe(e, n), o = 0;
	for (let t = 1; t < e; t++) a[t] > a[o] && (o = t);
	let s = +(o === 0);
	for (let t = 0; t < e; t++) t !== o && a[t] > a[s] && (s = t);
	for (let n = 0; n < e; n++) i[n] = 1 - a[n] * t * .5;
	if (t > .7 && e > 1) {
		let e = Math.floor(r / de), a = Math.round(n * 1e3), c = e * de + X(a, e, 1) * .9999999999999999;
		if (X(a, e, 2) < .85 && r >= c) {
			let n = .05 + .3 * X(a, e, 3), l = t >= .95 || t >= .9 && X(a, e, 4) < .35 ? s : o;
			i[l] *= Math.min(1, n + (r - c) * 6);
		}
	}
	return t >= .95 && (i[o] = 0), i;
}
//#endregion
//#region src/pixel-nixie.ts
var Z = "1234567890", me = (e) => e !== "" && ":.-".includes(e), he = {
	0: "\n..###..\n.#...#.\n#.....#\n#.....#\n#.....#\n#.....#\n#.....#\n#.....#\n.#...#.\n..###..\n.......",
	1: "\n...#...\n...#...\n...#...\n...#...\n...#...\n...#...\n...#...\n...#...\n...#...\n...#...\n.......",
	2: "\n..###..\n.#...#.\n.#...#.\n.....#.\n....#..\n...#...\n..#....\n.#.....\n.#.....\n.#####.\n.......",
	3: "\n..####.\n....#..\n...#...\n...##..\n.....#.\n......#\n#.....#\n#.....#\n.#...#.\n..###..\n.......",
	4: "\n....#..\n...##..\n..#.#..\n..#.#..\n.#..#..\n.#..#..\n#...#..\n#######\n....#..\n....#..\n.......",
	5: "\n..#####\n..#....\n.#.....\n.####..\n.....#.\n......#\n......#\n.#....#\n.#...#.\n..###..\n.......",
	6: "\n...#...\n..#....\n.#.....\n.#.....\n#.###..\n##...#.\n#.....#\n#.....#\n#.....#\n.#...#.\n..###..",
	7: "\n.#####.\n.....#.\n....#..\n....#..\n....#..\n...#...\n...#...\n...#...\n..#....\n..#....\n.......",
	8: "\n..###..\n.#...#.\n.#...#.\n.#...#.\n..###..\n.#...#.\n#.....#\n#.....#\n#.....#\n.#...#.\n..###..",
	9: "\n..###..\n.#...#.\n#.....#\n#.....#\n#.....#\n.#...##\n..###.#\n.....#.\n....#..\n...#...\n..#...."
}, Q = (e) => {
	let t = {
		x0: Infinity,
		y0: Infinity,
		x1: -Infinity,
		y1: -Infinity
	};
	for (let { pts: n } of e) for (let [e, r] of n) t.x0 = Math.min(t.x0, e), t.y0 = Math.min(t.y0, r), t.x1 = Math.max(t.x1, e), t.y1 = Math.max(t.y1, r);
	return t;
}, ge = /* @__PURE__ */ new Map(), $ = (e) => {
	let t = ge.get(e);
	if (!t) {
		let n = z(e);
		t = n ? oe(n, { tolerance: 5e-4 }).map(({ pts: e, closed: t }) => ({
			pts: t ? [...e, e[0]] : e,
			closed: t
		})) : [], ge.set(e, t);
	}
	return t;
}, _e = (e, t) => {
	let n = Q([...Z].flatMap($)), r = (e - t) / (n.y1 - n.y0);
	return {
		box: n,
		scale: r,
		width: Math.round((n.x1 - n.x0) * r) + t
	};
}, ve = (e, t, n) => {
	for (let r = n.y; r < n.y + n.h; r++) for (let i = n.x; i < n.x + n.w; i++) i >= 0 && i < t && r >= 0 && r * t + i < e.length && (e[r * t + i] = 1);
}, ye = (e, t, n) => {
	let r = (r, i) => r >= 0 && i >= 0 && r < t && i < n ? e[i * t + r] : 0;
	for (let i = 0; i < n; i++) for (let n = 0; n < t; n++) {
		if (!e[i * t + n]) continue;
		let a = [
			r(n, i - 1),
			r(n + 1, i - 1),
			r(n + 1, i),
			r(n + 1, i + 1),
			r(n, i + 1),
			r(n - 1, i + 1),
			r(n - 1, i),
			r(n - 1, i - 1)
		], o = 0, s = 0;
		for (let e = 0; e < 8; e++) o += a[e], !a[e] && a[(e + 1) % 8] && s++;
		let c = [
			0,
			2,
			4,
			6
		].some((e) => a[e] && a[e + 1] && a[(e + 2) % 8]);
		o >= 3 && o <= 6 && s === 1 && c && (e[i * t + n] = 0);
	}
	for (let i = 0; i < n; i++) for (let n = 0; n < t; n++) if (e[i * t + n]) {
		for (let [a, o] of [
			[1, 1],
			[1, -1],
			[-1, 1],
			[-1, -1]
		]) if (r(n + a, i) && r(n, i + o) && !r(n + a, i + o) && !r(n - a, i) && !r(n, i - o) && !r(n - a, i - o)) {
			e[i * t + n] = 0;
			break;
		}
	}
}, be = /* @__PURE__ */ new Map(), xe = (e, t) => {
	let n = `${e},${t}`, r = be.get(n);
	if (r) return r;
	let { box: i, scale: a, width: o } = _e(e, t), s = Math.floor((t - 1) / 2);
	return r = [...Z].map((n) => {
		let r = new Uint8Array(o * e);
		if (e === 11 && t === 1 && o === 7) return [...he[n].replace(/\s/g, "")].forEach((e, t) => r[t] = +(e === "#")), r;
		let c = $(n), l = Q(c), u = (e, t, n, r) => {
			let i = Math.round((t - r) * a), o = Math.round((n - r) * a);
			return (n > t ? i + (e - t) / (n - t) * (o - i) : i) + s + .5;
		};
		for (let { pts: e } of c) {
			let n = e.map(([e, t]) => [u(e, l.x0, l.x1, i.x0), u(t, l.y0, l.y1, i.y0)]);
			for (let e of ce(n, { width: t })) ve(r, o, e);
		}
		return t === 1 && ye(r, o, e), r;
	}), be.set(n, r), r;
}, Se = (e, t) => {
	if (e < 3) return [{
		x: 0,
		y: 0,
		w: e,
		h: e
	}];
	let n = e / 2, r = (e - t) / 2, i = Array.from({ length: 32 }, (e, t) => {
		let i = t / 32 * Math.PI * 2;
		return [n + r * Math.cos(i), n + r * Math.sin(i)];
	}), a = new Uint8Array(e * e);
	for (let n of ce(i, {
		width: t,
		closed: !0
	})) ve(a, e, n);
	return t === 1 && ye(a, e, e), Y(a, e, e);
}, Ce = (e, t, n) => {
	let { box: r, scale: i } = _e(t, n), a = [], o = 0;
	for (let t of $(e)) {
		let e = Q([t]), s = ((e.y0 + e.y1) / 2 - r.y0) * i + n / 2;
		if (t.closed) {
			let t = Math.max(n, Math.round((e.x1 - e.x0) * i)), r = Math.round(s - t / 2);
			for (let e of Se(t, n)) a.push({
				...e,
				y: e.y + r
			});
			o = Math.max(o, t);
		} else {
			let t = Math.round((e.x1 - e.x0) * i) + n;
			a.push({
				x: 0,
				y: Math.round(s - n / 2),
				w: t,
				h: n
			}), o = Math.max(o, t);
		}
	}
	return {
		width: o,
		rects: a
	};
};
function we(e, t, n = {}) {
	let r = [...String(e ?? "")][0] ?? "";
	t = J(t, "nixiePixels height");
	let i = n.wire == null ? Math.max(1, Math.floor(t * .042)) : J(n.wire, "nixiePixels wire");
	if (me(r)) {
		let { width: e, rects: n } = Ce(r, t, i);
		return {
			width: e,
			height: t,
			parts: [{
				index: 0,
				symbol: r,
				depth: 0,
				on: !0,
				rects: n
			}]
		};
	}
	let { width: a } = _e(t, i), o = xe(t, i), s = r ? Z.indexOf(r) : -1, c = new Int8Array(a * t).fill(-1);
	for (let e = o.length - 1; e >= 0; e--) o[e].forEach((t, n) => {
		t && (c[n] = e);
	});
	s >= 0 && o[s].forEach((e, t) => {
		e && (c[t] = s);
	});
	let l = [...Z].map((e, n) => ({
		index: 0,
		symbol: e,
		depth: n,
		on: n === s,
		rects: Y(c.map((e) => +(e === n)), a, t)
	}));
	return {
		width: a,
		height: t,
		parts: l
	};
}
function Te(e, t) {
	let n = J(t.height, "nixiePixelText height"), r = J(t.gap ?? 2, "nixiePixelText gap", 0), { colon: i = !0 } = t, a = [], o = 0;
	return [...e].forEach((e, s) => {
		s && (o += r);
		let c = we(e, n, t);
		for (let e of c.parts) a.push({
			...e,
			index: s,
			on: e.on && (i || e.symbol !== ":"),
			rects: e.rects.map((e) => ({
				...e,
				x: e.x + o
			}))
		});
		o += c.width;
	}), {
		width: o,
		height: n,
		parts: a
	};
}
function Ee(e, t) {
	let n = pe(e.parts.length, t);
	return e.parts.forEach((e, t) => {
		e.on || (n[t] = 0);
	}), n;
}
//#endregion
//#region src/row.ts
var De = /* @__PURE__ */ new Set([
	":",
	".",
	"-"
]);
function Oe(e, t = {}) {
	if (typeof document > "u" || !document.createElement("canvas").getContext("2d")) return null;
	let n = ke(t.value), r = t.label, i = t.gap ?? 6, a = t.digitAspect ?? .56, o = t.separatorScale ?? .47, s = Ae(t), c = document.createElement("div");
	c.setAttribute("aria-hidden", "true"), c.style.display = "flex", c.style.alignItems = "center", c.style.justifyContent = "center", c.style.width = "100%", c.style.height = "100%", e.appendChild(c);
	let l = [], u = [], d = !1;
	function f() {
		e.setAttribute("role", "img");
		let t = r ?? n;
		t ? (e.setAttribute("aria-label", t), e.removeAttribute("aria-hidden")) : (e.setAttribute("aria-hidden", "true"), e.removeAttribute("aria-label"));
	}
	function p() {
		let t = e.getBoundingClientRect(), r = Math.max(1, t.width || e.clientWidth || 1), s = Math.max(1, t.height || e.clientHeight || 1);
		if (!n.length) return;
		let l = [...n].map((e) => De.has(e) ? o : 1), d = l.reduce((e, t) => e + t, 0), f = i * (n.length - 1), p = s * a;
		p * d + f > r && (p = Math.max(1, (r - f) / d));
		let m = Math.min(s, p / a);
		c.style.gap = `${i}px`;
		for (let e = 0; e < u.length; e++) u[e].style.width = `${l[e] * p}px`, u[e].style.height = `${m}px`, u[e].style.flex = "0 0 auto";
	}
	function m() {
		let e = [...n];
		for (; u.length > e.length;) l.pop()?.dispose(), u.pop()?.remove();
		for (; u.length < e.length;) {
			let t = document.createElement("canvas");
			c.appendChild(t);
			let n = W(t, {
				...s,
				value: e[u.length]
			});
			if (!n) {
				t.remove();
				break;
			}
			u.push(t), l.push(n);
		}
		for (let t = 0; t < l.length; t++) l[t].setValue(e[t]);
		f(), p();
	}
	let h = typeof ResizeObserver < "u" ? new ResizeObserver(() => p()) : null;
	return h?.observe(e), m(), {
		setValue(e) {
			d || (n = ke(e), m());
		},
		setOptions(e) {
			if (d) return;
			e.gap != null && (i = e.gap), e.digitAspect != null && (a = e.digitAspect), e.separatorScale != null && (o = e.separatorScale), e.label !== void 0 && (r = e.label), e.value !== void 0 && (n = ke(e.value));
			let t = Ae(e);
			if (Object.keys(t).length) {
				s = {
					...s,
					...t
				};
				for (let e of l) e.setOptions(t);
			}
			m();
		},
		resize() {
			if (!d) {
				p();
				for (let e of l) e.resize();
			}
		},
		get tubes() {
			return l;
		},
		dispose() {
			if (!d) {
				d = !0, h?.disconnect();
				for (let e of l) e.dispose();
				l.length = 0, u.length = 0, c.remove(), e.removeAttribute("role"), e.removeAttribute("aria-label"), e.removeAttribute("aria-hidden");
			}
		}
	};
}
var ke = (e) => e == null ? "" : String(e);
function Ae(e) {
	let t = {};
	return e.style != null && (t.style = e.style), e.color !== void 0 && (t.color = e.color), e.glow != null && (t.glow = e.glow), e.background !== void 0 && (t.background = e.background), e.mesh != null && (t.mesh = e.mesh), e.ghost != null && (t.ghost = e.ghost), e.wire !== void 0 && (t.wire = e.wire), e.bare != null && (t.bare = e.bare), e.pixelRatio != null && (t.pixelRatio = e.pixelRatio), t;
}
//#endregion
export { ue as DEAD_AT, le as FLICKER_FROM, B as GLYPH_VIEWBOX, U as NIXIE_WIRE_COLOR, Oe as createNixieRow, W as createNixieTube, z as glyphPath, V as nixieCathodes, Ee as nixieLevels, ie as nixieMesh, Te as nixiePixelText, we as nixiePixels, H as nixieStyle, a as parseColor, pe as wearLevels, fe as wearOf };

