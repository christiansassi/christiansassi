/**
 * Background of the landing page: a WebGL fragment shader of slow, wobbling
 * blobs mapped to the prism heat palette with a film grain on top. The render
 * loop, palette and grain are ported from tech-feed (site/assets/landing.js);
 * the field function is a variant of its "culture" field (site/assets/field.js). The page darkens the canvas
 * with a separate CSS layer, so the strength is set in main.css, not here.
 * Rendering pauses while the tab is hidden, and a single still frame is drawn
 * when the visitor prefers reduced motion.
 */

const RENDER_SCALE = 0.75;

const MAX_PIXEL_RATIO = 1;

const GRAIN_FPS = 24;

const VERTEX_GLSL = `
attribute vec2 aPosition;

void main() {
	gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const COMMON_GLSL = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uBands;

float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.xx + p3.yz) * p3.zy);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash12(i);
	float b = hash12(i + vec2(1.0, 0.0));
	float c = hash12(i + vec2(0.0, 1.0));
	float d = hash12(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
	float value = 0.0;
	float amp = 0.5;
	mat2 rot = mat2(1.6, 1.2, -1.2, 1.6);

	for (int i = 0; i < 5; i++) {
		value += amp * noise(p);
		p = rot * p;
		amp *= 0.5;
	}

	return value;
}

vec3 prism(float t) {
	t = clamp(t, 0.0, 1.0);
	vec3 c = vec3(0.020, 0.020, 0.027);
	c = mix(c, vec3(0.090, 0.043, 0.360), smoothstep(0.00, 0.20, t));
	c = mix(c, vec3(0.200, 0.250, 1.000), smoothstep(0.20, 0.38, t));
	c = mix(c, vec3(1.000, 0.180, 0.760), smoothstep(0.38, 0.55, t));
	c = mix(c, vec3(1.000, 0.420, 0.070), smoothstep(0.55, 0.70, t));
	c = mix(c, vec3(1.000, 0.830, 0.120), smoothstep(0.70, 0.85, t));
	c = mix(c, vec3(0.990, 0.970, 0.920), smoothstep(0.85, 1.00, t));
	return c;
}
`;

/* Lava lamp with soap-bubble outlines, derived from the Tech Feed "culture" field: the same slow drift, but fewer and larger blobs made of two big lobes. Now and then the lobes drift apart until the blob divides into two large pieces, then they come back together. Each outline ripples with a few angular waves at the blob's own rates, like a bubble wobbling after it leaves the wand. */
const FIELD_GLSL = `
float field(vec2 uv, vec2 p, float t) {
	float aspect = uRes.x / uRes.y;
	float slow = t * 0.02;
	float f = 0.0;

	vec2 wobble = vec2(noise(p * 2.4 + vec2(slow, -slow)), noise(p * 2.4 + vec2(7.3 - slow, 2.1 + slow))) - 0.5;
	vec2 q = p + wobble * 0.12;

	for (int i = 0; i < 6; i++) {
		float fi = float(i);
		vec2 h = hash22(vec2(fi * 1.31, fi * 2.17) + 4.7);
		float speed = mix(0.016, 0.032, h.y);
		float phase = 6.2832 * hash12(vec2(fi, 7.0));

		float reach = mix(0.12, 0.32, hash12(vec2(fi, 5.0)));
		float y = (hash12(vec2(fi, 13.0)) - 0.5) * (0.84 - 2.0 * reach) + sin(t * speed + phase) * reach;
		float velocity = cos(t * speed + phase);
		float x = (h.x - 0.5) * aspect * 0.95 + 0.05 * sin(t * speed * 0.7 + fi * 1.9);
		float r = mix(0.09, 0.15, hash12(vec2(fi, 11.0)));

		float split = 0.5 + 0.5 * sin(t * mix(0.04, 0.07, hash12(vec2(fi, 17.0))) + 6.2832 * hash12(vec2(fi, 19.0)));
		float spread = r * (0.25 + 2.6 * split * split * split);
		float spin = t * 0.04 * (hash12(vec2(fi, 23.0)) - 0.5) + 6.2832 * hash12(vec2(fi, 29.0));

		float w2 = mix(0.35, 0.6, hash12(vec2(fi, 41.0)));
		float w3 = mix(0.45, 0.8, hash12(vec2(fi, 43.0)));
		float w4 = mix(0.6, 1.0, hash12(vec2(fi, 47.0)));
		float ripple = 6.2832 * hash12(vec2(fi, 53.0));

		for (int k = 0; k < 2; k++) {
			float fk = float(k);
			float lobe = r * mix(0.68, 0.85, hash12(vec2(fi, 31.0 + fk)));
			float angle = spin + fk * 3.1416 + 0.5 * sin(t * 0.05 + fi + fk * 1.7);
			float gap = spread * mix(0.8, 1.0, hash12(vec2(fi, 37.0 + fk)));

			vec2 d = q - vec2(x, y) - vec2(cos(angle), sin(angle)) * gap;
			d.y /= 1.0 + 0.45 * abs(velocity);

			float a = atan(d.y, d.x);
			float m = 1.0 + 0.16 * sin(2.0 * a + t * w2 + ripple) + 0.10 * sin(3.0 * a - t * w3 + ripple * 1.7) + 0.06 * sin(4.0 * a + t * w4 + ripple * 2.3);
			f += lobe * lobe * m * m / (dot(d, d) + 0.0005);
		}
	}

	return smoothstep(0.6, 2.6, f);
}
`;

const MAIN_GLSL = `
void main() {
	vec2 uv = gl_FragCoord.xy / uRes;
	vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
	float frame = floor(uTime * ${GRAIN_FPS.toFixed(1)});

	float h = field(uv, p, uTime);

	float calm = smoothstep(0.10, 0.70, length(p * vec2(0.85, 1.45)));
	h *= mix(0.28, 1.0, calm);

	float dither = hash12(gl_FragCoord.xy + frame * vec2(17.31, 41.77)) - 0.5;
	float level = h + dither * 0.14;

	if (uBands > 0.5) {
		level = h + dither * (0.8 / uBands);
		level = (floor(level * uBands) + 0.5) / uBands;
	}

	vec3 color = prism(level);
	float grain = hash12(gl_FragCoord.xy * 1.37 + frame * vec2(91.7, 23.3)) - 0.5;
	color += grain * 0.075;

	gl_FragColor = vec4(color, 1.0);
}
`;

/**
 * Compile one shader stage and return it, throwing with the GLSL log on failure.
 *
 * @param {WebGLRenderingContext} gl WebGL context.
 * @param {number} type gl.VERTEX_SHADER or gl.FRAGMENT_SHADER.
 * @param {string} source GLSL source code.
 * @returns {WebGLShader} Compiled shader.
 */
function compileShader(gl, type, source) {
	expectInstance(gl, WebGLRenderingContext, "gl");
	expectText(source, "source");

	const shader = gl.createShader(type);
	gl.shaderSource(shader, source);
	gl.compileShader(shader);

	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		throw new Error(gl.getShaderInfoLog(shader) || "shader compile failed");
	}

	return shader;
}

/**
 * Link the vertex shader with the fragment shader built around the field function.
 *
 * @param {WebGLRenderingContext} gl WebGL context.
 * @returns {WebGLProgram} Linked program.
 */
function createProgram(gl) {
	expectInstance(gl, WebGLRenderingContext, "gl");

	const program = gl.createProgram();
	gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, VERTEX_GLSL));
	gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, COMMON_GLSL + FIELD_GLSL + MAIN_GLSL));
	gl.linkProgram(program);

	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(program) || "program link failed");
	}

	return program;
}

/**
 * Start rendering the animated field into a canvas and return a function that stops it.
 *
 * @param {HTMLCanvasElement} canvas Full-screen canvas behind the page content.
 * @returns {Function} Call it to stop the animation.
 */
function startField(canvas) {
	expectInstance(canvas, HTMLCanvasElement, "canvas");

	const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });

	if (!gl) {
		throw new Error("WebGL is not available");
	}

	const program = createProgram(gl);
	gl.useProgram(program);

	const buffer = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

	const position = gl.getAttribLocation(program, "aPosition");
	gl.enableVertexAttribArray(position);
	gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

	const uRes = gl.getUniformLocation(program, "uRes");
	const uTime = gl.getUniformLocation(program, "uTime");
	gl.uniform1f(gl.getUniformLocation(program, "uBands"), 0);

	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const seed = Math.random() * 1000;
	const start = performance.now();
	let frameId = 0;
	let lastDraw = -Infinity;
	let sizeStale = true;

	/**
	 * Match the drawing buffer to the canvas size, scaled down for speed.
	 *
	 * @returns {void}
	 */
	function resize() {
		const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO) * RENDER_SCALE;
		const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
		const height = Math.max(1, Math.round(canvas.clientHeight * ratio));

		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
			gl.viewport(0, 0, width, height);
		}

		gl.uniform2f(uRes, width, height);
	}

	/**
	 * Draw one frame of the field at a given time.
	 *
	 * @param {number} now Timestamp in milliseconds, on the performance.now() clock.
	 * @returns {void}
	 */
	function render(now) {
		lastDraw = now;

		// Reading the canvas size forces a layout, so it happens only after the window changed size.
		if (sizeStale) {
			sizeStale = false;
			resize();
		}

		gl.uniform1f(uTime, seed + (now - start) / 1000);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	/**
	 * Run the animation loop: draw when a new grain frame is due, then schedule the next check unless motion is reduced.
	 *
	 * @param {number} now Timestamp from requestAnimationFrame, in milliseconds.
	 * @returns {void}
	 */
	function draw(now) {
		if (now - lastDraw >= 1000 / GRAIN_FPS - 1) {
			render(now);
		}

		if (!reduceMotion && !document.hidden) {
			frameId = requestAnimationFrame(draw);
		}
	}

	/**
	 * Resume the loop when the tab becomes visible again.
	 *
	 * @returns {void}
	 */
	function onVisibility() {
		cancelAnimationFrame(frameId);

		if (!document.hidden) {
			frameId = requestAnimationFrame(draw);
		}
	}

	/**
	 * Redraw at the new size: the running loop does it on its next frame, a still field is drawn once now.
	 *
	 * @returns {void}
	 */
	function onResize() {
		sizeStale = true;

		if (reduceMotion || document.hidden) {
			render(performance.now());
		} else {
			lastDraw = -Infinity;
		}
	}

	document.addEventListener("visibilitychange", onVisibility);
	window.addEventListener("resize", onResize);
	frameId = requestAnimationFrame(draw);

	return () => {
		cancelAnimationFrame(frameId);
		document.removeEventListener("visibilitychange", onVisibility);
		window.removeEventListener("resize", onResize);
	};
}

/**
 * Start the background, or fall back to a static gradient when WebGL fails.
 *
 * @returns {void}
 */
function bootField() {
	const canvas = document.querySelector("canvas.field");

	try {
		startField(canvas);
	} catch (error) {
		canvas.hidden = true;
		document.body.classList.add("no-webgl");
		console.warn("Background disabled:", error);
	}
}

document.addEventListener("DOMContentLoaded", bootField);
