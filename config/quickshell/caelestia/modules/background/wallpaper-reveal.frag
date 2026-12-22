#version 440

layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform Params {
    mat4 qt_Matrix;
    float qt_Opacity;
    float progress;
    float style;
    float seed;
    vec2 viewportSize;
} params;

layout(binding = 1) uniform sampler2D source;

float hash(vec2 v) {
    return fract(sin(dot(v, vec2(127.1, 311.7)) + params.seed * 59.7) * 43758.5453);
}

vec2 rotate2(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c) * p;
}

void main() {
    vec2 uv = qt_TexCoord0;
    float p = clamp(params.progress, 0.0, 1.0);
    float aspect = params.viewportSize.x / max(params.viewportSize.y, 1.0);
    float edge = 0.0;
    float reveal = 0.0;
    float chroma = 0.0;
    float invert = 0.0;
    vec2 sampleUV = uv;
    vec2 chromaDir = vec2(1.0, 0.0);
    int mode = int(params.style);

    if (mode == 0) { // Iris: a rippling aperture from the center.
        float radius = length((uv - 0.5) * vec2(aspect, 1.0));
        float ripple = sin(atan(uv.y - 0.5, (uv.x - 0.5) * aspect) * 12.0 + radius * 22.0) * 0.025;
        float boundary = p * length(vec2(aspect, 1.0)) * 0.55;
        float distanceToEdge = boundary - radius + ripple;
        reveal = smoothstep(-0.012, 0.012, distanceToEdge);
        edge = 1.0 - smoothstep(0.0, 0.045, abs(distanceToEdge));
    } else if (mode == 1) { // Scatter: tiles pop on in a seeded, nonuniform order.
        vec2 grid = floor(uv * vec2(32.0 * aspect, 32.0));
        float order = hash(grid);
        float local = max(abs(fract(uv.x * 32.0 * aspect) - 0.5), abs(fract(uv.y * 32.0) - 0.5));
        float boundary = (p - order * 0.78) * 2.3;
        reveal = smoothstep(local - 0.04, local + 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(boundary - local))) * reveal;
    } else if (mode == 2) { // Ink tide: the edge curves and undulates across the screen.
        float tide = uv.x * 0.85 + uv.y * 0.35 + sin(uv.y * 19.0 + p * 9.0) * 0.045;
        float distanceToEdge = p * 1.27 - tide;
        reveal = smoothstep(-0.018, 0.018, distanceToEdge);
        edge = 1.0 - smoothstep(0.0, 0.045, abs(distanceToEdge));
    } else if (mode == 3) { // Venetian blinds with alternating directions.
        float row = floor(uv.y * 18.0);
        float pos = mod(row, 2.0) < 1.0 ? uv.x : 1.0 - uv.x;
        float boundary = p * 1.65 - hash(vec2(row, 0.0)) * 0.58;
        reveal = smoothstep(pos - 0.025, pos + 0.025, boundary);
        edge = (1.0 - smoothstep(0.0, 0.035, abs(boundary - pos))) * reveal;
    } else if (mode == 4) { // Digital rain: columns of blocks cascade downward.
        vec2 cell = floor(uv * vec2(52.0 * aspect, 28.0));
        float order = uv.y * 0.55 + hash(vec2(cell.x, 0.0)) * 0.45;
        float boundary = p * 1.12 - order;
        reveal = smoothstep(-0.035, 0.035, boundary + hash(cell) * 0.10);
        edge = 1.0 - smoothstep(0.0, 0.07, abs(boundary));
    } else if (mode == 5) { // Spiral: winding bands unfurl from the center.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v) / (length(vec2(aspect, 1.0)) * 0.5);
        float angle = fract(atan(v.y, v.x) / 6.2831853 + 0.5 + radius * 0.65);
        float order = radius * 0.7 + angle * 0.3;
        float boundary = p * 1.08 - order;
        reveal = smoothstep(-0.02, 0.02, boundary);
        edge = 1.0 - smoothstep(0.0, 0.045, abs(boundary));
    } else if (mode == 6) { // Starburst: eight angular petals expand outwards.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float theta = atan(v.y, v.x);
        float radius = length(v) / (length(vec2(aspect, 1.0)) * 0.5);
        float boundary = p * 1.35 - radius + sin(theta * 8.0 + p * 4.0) * 0.10 * (1.0 - p);
        reveal = smoothstep(-0.02, 0.02, boundary);
        edge = 1.0 - smoothstep(0.0, 0.05, abs(boundary));
    } else if (mode == 7) { // Glitch: horizontal blocks jump into place at staggered times.
        vec2 cell = floor(uv * vec2(15.0 * aspect, 24.0));
        float order = hash(vec2(cell.y, floor(cell.x / 3.0)));
        float boundary = p * 1.45 - order;
        reveal = smoothstep(-0.045, 0.045, boundary);
        edge = (1.0 - smoothstep(0.0, 0.09, abs(boundary))) * reveal;
    } else if (mode == 8) { // Honeycomb: hexagonal cells grow in a random wave.
        vec2 grid = uv * vec2(21.0 * aspect, 24.0);
        vec2 row = vec2(floor(grid.x - mod(floor(grid.y), 2.0) * 0.5), floor(grid.y));
        vec2 local = vec2(fract(grid.x - mod(row.y, 2.0) * 0.5) - 0.5, fract(grid.y) - 0.5);
        float hex = max(abs(local.x) * 0.866 + abs(local.y) * 0.5, abs(local.y));
        float order = hash(row) * 0.72 + length(uv - 0.5) * 0.18;
        float boundary = (p - order) * 2.6;
        reveal = smoothstep(hex - 0.04, hex + 0.04, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.07, abs(boundary - hex)));
    } else if (mode == 9) { // Domino: tiles topple outward from a random origin.
        vec2 origin = vec2(0.2 + hash(vec2(5.0, 1.0)) * 0.6, 0.2 + hash(vec2(7.0, 2.0)) * 0.6);
        vec2 cell = floor(uv * vec2(24.0 * aspect, 24.0));
        vec2 center = (cell + 0.5) / vec2(24.0 * aspect, 24.0);
        float order = length((center - origin) * vec2(aspect, 1.0)) / (length(vec2(aspect, 1.0)) * 0.8);
        order = order * 0.86 + hash(cell) * 0.12;
        float tile = max(abs(fract(uv.x * 24.0 * aspect) - 0.5), abs(fract(uv.y * 24.0) - 0.5));
        float boundary = (p - order) * 4.0;
        reveal = smoothstep(tile - 0.035, tile + 0.035, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - tile)));
    } else if (mode == 10) { // Echo chamber: rings of the image break through in pulses.
        float radius = length((uv - 0.5) * vec2(aspect, 1.0)) / (length(vec2(aspect, 1.0)) * 0.5);
        float order = radius * 0.68 + fract(radius * 9.0) * 0.28;
        float boundary = p * 1.08 - order;
        reveal = smoothstep(-0.018, 0.018, boundary);
        edge = 1.0 - smoothstep(0.0, 0.05, abs(boundary));
        sampleUV += (uv - 0.5) * sin(radius * 55.0 - p * 18.0) * (1.0 - p) * 0.055;
    } else if (mode == 11) { // Filmstrip: panels slide in alternating directions.
        float column = floor(uv.x * 9.0 * aspect);
        float pos = mod(column, 2.0) < 1.0 ? uv.y : 1.0 - uv.y;
        float order = hash(vec2(column, 31.0)) * 0.28;
        float boundary = p * 1.3 - order - pos;
        reveal = smoothstep(-0.025, 0.025, boundary);
        edge = 1.0 - smoothstep(0.0, 0.045, abs(boundary));
    } else if (mode == 12) { // Chessboard: black and white squares alternate their entrance.
        vec2 grid = uv * vec2(12.0 * aspect, 12.0);
        vec2 cell = floor(grid);
        float alternate = mod(cell.x + cell.y, 2.0);
        float order = alternate * 0.36 + hash(cell) * 0.12;
        float square = max(abs(fract(grid.x) - 0.5), abs(fract(grid.y) - 0.5));
        float boundary = (p - order) * 1.15;
        reveal = smoothstep(square - 0.035, square + 0.035, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.06, abs(boundary - square)));
    } else if (mode == 13) { // Lightning: a jagged crack tears the old image open.
        float row = floor(uv.y * 48.0);
        float crack = sin(uv.y * 18.0 + params.seed) * 0.09 + (hash(vec2(row, 13.0)) - 0.5) * 0.09;
        float boundary = p * 1.23 - uv.x + crack;
        reveal = smoothstep(-0.012, 0.012, boundary);
        edge = 1.0 - smoothstep(0.0, 0.05, abs(boundary));
        sampleUV.x += (hash(vec2(row, 9.0)) - 0.5) * 0.055 * edge * (1.0 - p);
    } else if (mode == 14) { // Vortex: angular slices unwind into the final image.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v) / (length(vec2(aspect, 1.0)) * 0.5);
        float angle = fract(atan(v.y, v.x) / 6.2831853 + 0.5 + radius * 1.2);
        float order = radius * 0.48 + angle * 0.52;
        float boundary = p * 1.12 - order;
        reveal = smoothstep(-0.016, 0.016, boundary);
        edge = 1.0 - smoothstep(0.0, 0.04, abs(boundary));
        float twist = (1.0 - p) * (1.0 - min(radius, 1.0)) * 1.5;
        sampleUV = 0.5 + vec2(v.x * cos(twist) - v.y * sin(twist), v.x * sin(twist) + v.y * cos(twist)) / vec2(aspect, 1.0);
    } else if (mode == 15) { // Constellations: countless circles bloom from scattered points.
        vec2 grid = uv * vec2(18.0 * aspect, 18.0);
        vec2 cell = floor(grid);
        vec2 center = vec2(hash(cell + 1.0), hash(cell + 17.0));
        float radius = length(fract(grid) - center);
        float order = hash(cell) * 0.73;
        float boundary = (p - order) * 2.25;
        reveal = smoothstep(radius - 0.045, radius + 0.045, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - radius)));
    } else if (mode == 16) { // Black hole: spacetime twists and drags pixels into the aperture.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float swirl = (1.0 - p) * (3.0 / (radius + 0.18) + 2.0);
        float pull = radius * (1.0 - 0.30 * (1.0 - p) * exp(-radius * 1.8));
        float a = angle + swirl;
        sampleUV = 0.5 + vec2(cos(a), sin(a)) * pull / vec2(aspect, 1.0);
        float boundary = p * 1.35 - radius + sin(angle * 5.0 + radius * 9.0 - p * 14.0) * 0.055 * (1.0 - p);
        reveal = smoothstep(-0.028, 0.028, boundary);
        edge = (1.0 - smoothstep(0.0, 0.065, abs(boundary))) * reveal;
        float hole = (1.0 - smoothstep(0.03, 0.17, radius)) * (1.0 - smoothstep(0.9, 1.0, p));
        edge = max(edge, hole);
    } else if (mode == 17) { // Kaleidoscope: mirrored petals spin open into the full image.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float sides = 6.0;
        float seg = 6.2831853 / sides;
        float ka = abs(mod(angle + p * 2.6, seg) - seg * 0.5);
        float settled = smoothstep(0.55, 1.0, p);
        float a = mix(ka, angle, settled);
        float r2 = radius * (1.0 + (1.0 - p) * 0.35 * sin(radius * 16.0 - p * 9.0));
        sampleUV = 0.5 + vec2(cos(a), sin(a)) * r2 / vec2(aspect, 1.0);
        float boundary = p * 1.45 - radius - 0.10 * sin(angle * sides + p * 4.0) * (1.0 - settled);
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 18) { // Wormhole: rings rush outward while the image spirals down a tunnel.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float tunnel = sin(radius * 26.0 - p * 30.0) * 0.045 * (1.0 - p);
        float twist = (1.0 - p) * 2.4 / (radius + 0.22);
        float rr = max(radius + tunnel, 0.0);
        float aa = angle + twist;
        sampleUV = 0.5 + vec2(cos(aa), sin(aa)) * rr / vec2(aspect, 1.0);
        float packet = fract(radius * 2.6 - angle / 6.2831853 * 1.5);
        float order = radius * 0.55 + packet * 0.32;
        float boundary = p * 1.35 - order;
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.055, abs(boundary))) * reveal;
    } else if (mode == 19) { // Shatter: the screen explodes into spinning shards.
        vec2 grid = uv * vec2(11.0 * aspect, 11.0);
        vec2 cell = floor(grid);
        vec2 local = fract(grid) - 0.5;
        vec2 id = cell + 1.0;
        float order = hash(id);
        float spin = (order - 0.5) * (1.0 - p) * 5.0;
        float c = cos(spin);
        float s = sin(spin);
        vec2 spun = mat2(c, -s, s, c) * local;
        vec2 drift = (vec2(hash(id + 5.0), hash(id + 13.0)) - 0.5) * (1.0 - p) * 0.7;
        sampleUV = (cell + 0.5 + spun + drift) / vec2(11.0 * aspect, 11.0);
        float d = length(local - drift);
        float boundary = (p - order * 0.55) * 1.7;
        reveal = smoothstep(d - 0.045, d + 0.045, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - d)));
    } else if (mode == 20) { // Acid drip: the image melts downward in rippling columns.
        float col = floor(uv.x * 26.0 * aspect);
        float wobble = sin(uv.y * 21.0 + col * 1.73 + p * 7.0) * 0.018 * (1.0 - p);
        sampleUV.x += wobble;
        sampleUV.y += (1.0 - p) * 0.10 * sin(uv.x * 23.0 * aspect + col * 0.9 - p * 4.0);
        float drip = hash(vec2(col, 7.0));
        float boundary = p * 1.55 - (1.0 - uv.y) * 0.85 - drip * 0.42;
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 21) { // Thunderstruck: branching lightning tears the image open.
        float row = floor(uv.y * 64.0);
        float bolt = sin(uv.y * 31.0 + params.seed) * 0.06 + (hash(vec2(row, 21.0)) - 0.5) * 0.11;
        float second = sin(uv.y * 13.0 - params.seed * 0.7 + p * 8.0) * 0.05;
        float boundary = p * 1.32 - uv.x + (bolt + second) * (1.0 - p);
        reveal = smoothstep(-0.014, 0.014, boundary);
        float edgeH = (1.0 - smoothstep(0.0, 0.05, abs(boundary))) * reveal;
        sampleUV.x += (hash(vec2(row, 5.0)) - 0.5) * 0.09 * edgeH * (1.0 - p);
        edge = edgeH;
        float row2 = floor(uv.x * 48.0);
        float crack = sin(uv.x * 27.0 + params.seed * 1.3) * 0.07 + (hash(vec2(row2, 33.0)) - 0.5) * 0.12;
        float boundary2 = p * 1.32 - uv.y + crack * (1.0 - p);
        float reveal2 = smoothstep(-0.012, 0.012, boundary2);
        float edgeV = (1.0 - smoothstep(0.0, 0.05, abs(boundary2))) * reveal2;
        sampleUV.y += (hash(vec2(row2, 17.0)) - 0.5) * 0.06 * edgeV * (1.0 - p);
        reveal = max(reveal, reveal2);
        edge = max(edge, edgeV);
    } else if (mode == 22) { // Prism shockwave: a chromatic shockwave blasts outward.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float wave = sin(radius * 24.0 - p * 26.0) * 0.10 * (1.0 - p);
        float rr = max(radius + wave * smoothstep(0.0, 0.2, p), 0.0);
        vec2 dir = v / max(radius, 0.0001);
        sampleUV = 0.5 + dir * rr / vec2(aspect, 1.0);
        chroma = 0.035 * (1.0 - p) * smoothstep(0.0, 0.1, p);
        chromaDir = dir;
        float boundary = p * 1.4 - radius;
        reveal = smoothstep(-0.025, 0.025, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 23) { // Pixel storm: blocks tear apart with RGB splitting and slice jumps.
        vec2 blocks = vec2(36.0 * aspect, 40.0);
        vec2 cell = floor(uv * blocks);
        float order = hash(cell);
        float slice = hash(vec2(floor(uv.y * 24.0), floor(p * 9.0)));
        sampleUV.x += (slice - 0.5) * 0.18 * (1.0 - p) * smoothstep(0.0, 0.15, p);
        sampleUV.y += (hash(vec2(cell.x, 9.0)) - 0.5) * 0.04 * (1.0 - p);
        vec2 mosaic = (cell + 0.5) / blocks;
        float m = (1.0 - smoothstep(0.65, 1.0, p)) * 0.85;
        sampleUV = mix(sampleUV, mosaic, m);
        chroma = (0.018 + 0.05 * hash(cell)) * (1.0 - p) * smoothstep(0.0, 0.15, p);
        float boundary = (p - order * 0.45) * 2.2;
        reveal = smoothstep(-0.05, 0.05, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.09, abs(boundary)));
    } else if (mode == 24) { // Spiral galaxy: three arms of the picture wind out from the core.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float arms = 0.5 + 0.5 * sin(angle * 3.0 + radius * 13.0 - p * 9.0);
        float spin = (1.0 - p) * (1.6 + 1.2 / (radius + 0.35));
        float aa = angle + spin;
        sampleUV = 0.5 + vec2(cos(aa), sin(aa)) * radius / vec2(aspect, 1.0);
        float order = radius * 0.55 + (1.0 - arms) * 0.35;
        float boundary = p * 1.35 - order;
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 25) { // Origami: vertical panels fold along creases into place.
        vec2 grid = uv * vec2(6.0 * aspect, 1.0);
        float panel = floor(grid.x);
        float localX = fract(grid.x);
        float flap = hash(vec2(panel, 4.0));
        float boundary = (p - flap * 0.5) * 1.7;
        float fold = clamp(boundary, 0.0, 1.0);
        float px = mix(1.0 - localX, localX, smoothstep(0.4, 1.0, fold));
        sampleUV.x = (panel + px) / (6.0 * aspect);
        sampleUV.y = 0.5 + (uv.y - 0.5) * (0.75 + 0.25 * fold);
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 26) { // Voronoi bloom: ragged cells burst open from scattered seeds.
        vec2 puv = uv * vec2(9.0 * aspect, 9.0);
        vec2 cell = floor(puv);
        float best = 8.0;
        vec2 bestCell = cell;
        for (int y = -1; y <= 1; ++y) {
            for (int x = -1; x <= 1; ++x) {
                vec2 nb = cell + vec2(float(x), float(y));
                vec2 pt = nb + vec2(hash(nb + 3.0), hash(nb + 11.0));
                float d = length(puv - pt);
                if (d < best) {
                    best = d;
                    bestCell = nb;
                }
            }
        }
        float order = hash(bestCell + 23.0);
        vec2 seedPos = bestCell + vec2(hash(bestCell + 3.0), hash(bestCell + 11.0));
        vec2 toPixel = puv - seedPos;
        float d = length(toPixel);
        sampleUV = (seedPos + toPixel * (0.35 + 0.65 * p)) / vec2(9.0 * aspect, 9.0);
        float boundary = (p - order * 0.5) * 3.0 - d;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 27) { // Tornado: horizontal bands spin up into a funnel.
        float band = floor(uv.y * 14.0);
        float spin = (1.0 - p) * ((hash(vec2(band, 2.0)) - 0.5) * 2.5 + 2.0 * (uv.y - 0.5));
        float c = cos(spin);
        float s = sin(spin);
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        vec2 rv = mat2(c, -s, s, c) * v;
        rv.x *= 1.0 + (1.0 - p) * 0.45 * sin(uv.y * 17.0 + p * 8.0);
        sampleUV = 0.5 + rv / vec2(aspect, 1.0);
        float order = hash(vec2(band, 2.0)) * 0.35 + abs(uv.y - 0.5) * 0.6;
        float boundary = p * 1.4 - order;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 28) { // Signal lost: scanlines roll and tear like a dying CRT.
        float line = floor(uv.y * 54.0);
        float tear = (hash(vec2(floor(p * 13.0), line)) - 0.5) * 0.22 * (1.0 - p) * smoothstep(0.0, 0.1, p);
        float roll = sin(uv.y * 80.0 - p * 30.0) * 0.012 * (1.0 - p);
        sampleUV.x += tear + roll;
        sampleUV.y = 0.5 + (uv.y - 0.5) * (1.0 - 0.18 * (1.0 - p) * (0.5 + 0.5 * sin(p * 6.2831853)));
        chroma = 0.025 * (1.0 - p) * smoothstep(0.0, 0.15, p);
        float order = hash(vec2(line, 12.0)) * 0.45;
        float boundary = (p - order) * 1.9 - (1.0 - uv.y) * 0.3;
        reveal = smoothstep(-0.05, 0.05, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary)));
    } else if (mode == 29) { // Clockwork aperture: a spinning toothed iris twists open.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float star = 0.72 + 0.28 * cos(angle * 10.0 + p * 5.0);
        float boundary = p * 2.8 - radius / max(star, 0.2);
        reveal = smoothstep(-0.022, 0.022, boundary);
        edge = (1.0 - smoothstep(0.0, 0.055, abs(boundary))) * reveal;
        float spin = (1.0 - p) * (1.8 + sin(p * 3.14159) * 1.3);
        float aa = angle + spin;
        sampleUV = 0.5 + vec2(cos(aa), sin(aa)) * radius / vec2(aspect, 1.0);
    } else if (mode == 30) { // Rainstorm: overlapping shock rings ripple out from four drops.
        vec2 aspectV = vec2(aspect, 1.0);
        vec2 c1 = vec2(0.18 + hash(vec2(params.seed, 1.0)) * 0.64, 0.18 + hash(vec2(params.seed, 2.0)) * 0.64);
        vec2 c2 = vec2(0.18 + hash(vec2(params.seed, 3.0)) * 0.64, 0.18 + hash(vec2(params.seed, 4.0)) * 0.64);
        vec2 c3 = vec2(0.18 + hash(vec2(params.seed, 5.0)) * 0.64, 0.18 + hash(vec2(params.seed, 6.0)) * 0.64);
        vec2 c4 = vec2(0.18 + hash(vec2(params.seed, 7.0)) * 0.64, 0.18 + hash(vec2(params.seed, 8.0)) * 0.64);
        vec2 d1 = (uv - c1) * aspectV;
        vec2 d2 = (uv - c2) * aspectV;
        vec2 d3 = (uv - c3) * aspectV;
        vec2 d4 = (uv - c4) * aspectV;
        float r1 = length(d1);
        float r2 = length(d2);
        float r3 = length(d3);
        float r4 = length(d4);
        float ripple = sin(p * 3.14159) * 0.035 * (1.0 - p);
        sampleUV = uv + ((d1 / max(r1, 0.001)) * sin(r1 * 34.0 - p * 22.0)
            + (d2 / max(r2, 0.001)) * sin(r2 * 34.0 - p * 22.0 + 1.7)
            + (d3 / max(r3, 0.001)) * sin(r3 * 34.0 - p * 22.0 + 3.1)
            + (d4 / max(r4, 0.001)) * sin(r4 * 34.0 - p * 22.0 + 4.4)) * ripple / aspectV;
        float s1 = smoothstep(-0.03, 0.03, p * 1.8 - r1);
        float s2 = smoothstep(-0.03, 0.03, p * 1.8 - r2);
        float s3 = smoothstep(-0.03, 0.03, p * 1.8 - r3);
        float s4 = smoothstep(-0.03, 0.03, p * 1.8 - r4);
        float e1 = (1.0 - smoothstep(0.0, 0.06, abs(p * 1.8 - r1))) * s1;
        float e2 = (1.0 - smoothstep(0.0, 0.06, abs(p * 1.8 - r2))) * s2;
        float e3 = (1.0 - smoothstep(0.0, 0.06, abs(p * 1.8 - r3))) * s3;
        float e4 = (1.0 - smoothstep(0.0, 0.06, abs(p * 1.8 - r4))) * s4;
        reveal = max(max(s1, s2), max(s3, s4));
        edge = max(max(e1, e2), max(e3, e4));
    } else if (mode == 31) { // Mirror maze: mirrored tiles spin and reassemble the picture.
        vec2 grid = uv * vec2(12.0 * aspect, 12.0);
        vec2 cell = floor(grid);
        vec2 local = fract(grid) - 0.5;
        float order = hash(cell + 41.0);
        float spin = (1.0 - p) * (hash(cell + 7.0) - 0.5) * 7.0;
        float mirrorX = mod(cell.x + cell.y, 2.0) < 1.0 ? -1.0 : 1.0;
        float flip = mix(mirrorX, 1.0, smoothstep(0.5, 1.0, p));
        vec2 flipped = vec2(local.x * flip, local.y);
        float c = cos(spin);
        float s = sin(spin);
        vec2 spun = mat2(c, -s, s, c) * flipped;
        spun += (vec2(hash(cell + 2.0), hash(cell + 19.0)) - 0.5) * (1.0 - p) * 0.35;
        sampleUV = (cell + 0.5 + spun) / vec2(12.0 * aspect, 12.0);
        float d = length(local);
        float boundary = (p - order * 0.5) * 2.1;
        reveal = smoothstep(d - 0.05, d + 0.05, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - d)));
    } else if (mode == 32) { // Nebula birth: turbulence swirls cosmic dust into the image.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float swirl = (1.0 - p) * (2.2 * exp(-radius * 1.4) + sin(radius * 7.0 - p * 5.0) * 0.6);
        vec2 warp = rotate2(v, swirl);
        float turb = sin(warp.x * 14.0 + p * 4.0) * sin(warp.y * 11.0 - p * 3.0);
        warp += warp * turb * 0.45 * (1.0 - p);
        sampleUV = 0.5 + warp / vec2(aspect, 1.0);
        float cloud = sin(angle * 3.0 + radius * 13.0 - p * 7.0) * 0.16 * (1.0 - smoothstep(0.5, 1.0, p));
        float boundary = p * 1.5 - radius + cloud;
        reveal = smoothstep(-0.05, 0.05, boundary);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(boundary))) * reveal;
    } else if (mode == 33) { // Cracked mirror: radial shards flip and slide back into place.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float wedges = 14.0;
        float seg = 6.2831853 / wedges;
        float wi = floor((angle + 3.14159265) / seg);
        float wHash = hash(vec2(wi, 17.0));
        float settle = smoothstep(0.6, 1.0, p);
        float rShift = radius * (1.0 + (1.0 - p) * (0.25 + wHash * 0.35));
        float aShift = mix(angle + (1.0 - p) * (wHash - 0.5) * (1.2 / (radius + 0.3)), angle, settle);
        float mirror = mod(wi, 2.0) < 1.0 ? -1.0 : 1.0;
        float mirrorMix = mix(mirror, 1.0, settle);
        sampleUV = 0.5 + vec2(cos(aShift), sin(aShift)) * rShift * mirrorMix / vec2(aspect, 1.0);
        float boundary = p * 1.55 - radius - wHash * 0.15;
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 34) { // Endless portals: nested frames zoom in to reveal the picture.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float box = max(abs(v.x), abs(v.y));
        float frame = floor(box * 8.0 - p * 12.0);
        float ring = fract(box * 8.0 + p * 4.0);
        float zoom = mix(0.45, 1.0, smoothstep(0.0, 1.0, p)) * (1.0 + (1.0 - p) * 0.25 * sin(frame * 2.1 + p * 8.0));
        sampleUV = 0.5 + (v / zoom) / vec2(aspect, 1.0);
        float boundary = p * 1.55 - box;
        reveal = smoothstep(-0.02, 0.02, boundary);
        float ringEdge = (1.0 - smoothstep(0.0, 0.08, abs(ring - 0.5))) * (1.0 - smoothstep(0.75, 1.0, p));
        edge = max((1.0 - smoothstep(0.0, 0.05, abs(boundary))), ringEdge * 0.6) * reveal;
    } else if (mode == 35) { // Hyperspace: stars stretch into radial streaks as we jump to lightspeed.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float streak = fract(angle * 22.0 / 6.2831853 + hash(vec2(floor(angle * 22.0), 7.0)));
        float stretch = (1.0 - p) * (0.4 * sin(radius * 18.0 - p * 24.0) + 0.25);
        float ac = angle + (1.0 - p) * 0.4 * sin(p * 3.14159);
        vec2 dir = vec2(cos(ac), sin(ac));
        sampleUV = 0.5 + dir * radius * (1.0 + stretch) / vec2(aspect, 1.0);
        chroma = 0.04 * (1.0 - p) * smoothstep(0.0, 0.15, p);
        chromaDir = dir;
        float boundary = (p - (1.0 - streak) * 0.45) * 1.7 - radius * 0.4;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 36) { // Gravity lens: twin singularities bend spacetime around their Einstein rings.
        vec2 aspectV = vec2(aspect, 1.0);
        vec2 c1 = vec2(0.35 + 0.12 * sin(p * 5.0 + 1.0), 0.5 + 0.08 * cos(p * 4.0));
        vec2 c2 = vec2(0.65 - 0.12 * sin(p * 5.0 + 1.0), 0.5 - 0.08 * cos(p * 4.0));
        vec2 d1 = (uv - c1) * aspectV;
        vec2 d2 = (uv - c2) * aspectV;
        float r1 = length(d1);
        float r2 = length(d2);
        float bend1 = (1.0 - p) * 0.12 / (r1 * r1 + 0.04);
        float bend2 = (1.0 - p) * 0.12 / (r2 * r2 + 0.04);
        vec2 warped = (uv - 0.5) * aspectV + (d1 / max(r1, 0.02)) * bend1 + (d2 / max(r2, 0.02)) * bend2;
        sampleUV = 0.5 + warped / aspectV;
        float boundary = p * 1.6 - min(r1, r2) - max(r1, r2) * 0.25;
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
        float lens = (1.0 - smoothstep(0.0, 0.05, abs(r1 - 0.12)) + 1.0 - smoothstep(0.0, 0.05, abs(r2 - 0.12))) * (1.0 - smoothstep(0.8, 1.0, p));
        edge = max(edge, clamp(lens, 0.0, 1.0));
    } else if (mode == 37) { // Liquid mercury: reflective blobs ripple and merge across the screen.
        vec2 aspectV = vec2(aspect, 1.0);
        vec2 v = (uv - 0.5) * aspectV;
        vec2 b1 = vec2(0.22 + 0.08 * sin(p * 6.0), 0.35 + 0.1 * cos(p * 5.0));
        vec2 b2 = vec2(0.78 - 0.1 * sin(p * 5.0 + 1.0), 0.62 + 0.08 * sin(p * 6.0 + 2.0));
        vec2 b3 = vec2(0.5 + 0.14 * cos(p * 4.0), 0.5 + 0.15 * sin(p * 5.0 + 4.0));
        vec2 g1 = (uv - b1) * aspectV;
        vec2 g2 = (uv - b2) * aspectV;
        vec2 g3 = (uv - b3) * aspectV;
        float f1 = 0.18 / (dot(g1, g1) + 0.015);
        float f2 = 0.18 / (dot(g2, g2) + 0.015);
        float f3 = 0.18 / (dot(g3, g3) + 0.015);
        float field = f1 + f2 + f3;
        vec2 push = g1 / (dot(g1, g1) + 0.08) * f1 + g2 / (dot(g2, g2) + 0.08) * f2 + g3 / (dot(g3, g3) + 0.08) * f3;
        v += push * 0.035 * sin(p * 3.14159) * (1.0 - p);
        sampleUV = 0.5 + v / aspectV;
        float blob = field / (1.0 + field);
        float boundary = (p - blob * 0.8) * 2.5 - 0.06;
        reveal = smoothstep(-0.05, 0.05, boundary);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(boundary))) * reveal;
    } else if (mode == 38) { // Paper shredder: thin strips are shredded, twisted, and fed back into place.
        float strip = floor(uv.x * 34.0 * aspect);
        float sy = (1.0 - p) * (hash(vec2(strip, 3.0)) - 0.5) * 0.9;
        float sway = (1.0 - p) * 0.06 * sin(uv.y * 18.0 + strip * 2.3 + p * 8.0);
        sampleUV.x = (strip + 0.5 + (fract(uv.x * 34.0 * aspect) - 0.5) * (1.0 + (1.0 - p) * 0.3 * sin(strip))) / (34.0 * aspect) + sway;
        sampleUV.y = uv.y + sy;
        float order = hash(vec2(strip, 11.0));
        float boundary = p * 1.5 - (1.0 - uv.y) * 0.6 - order * 0.4;
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 39) { // Pinwheel: twisted blades whirl around the center as the image spins in.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float blades = 8.0;
        float seg = 6.2831853 / blades;
        float a = angle + (1.0 - p) * (2.5 + radius * 3.0);
        float blade = floor((a + 3.14159265) / seg);
        float local = fract((a + 3.14159265) / seg) - 0.5;
        float bHash = hash(vec2(mod(blade, blades), 5.0));
        float r2 = radius * (1.0 + (1.0 - p) * 0.35 * local * (bHash - 0.5));
        float aa = angle + (1.0 - p) * (1.8 + 0.8 * sin(radius * 10.0));
        sampleUV = 0.5 + vec2(cos(aa), sin(aa)) * r2 / vec2(aspect, 1.0);
        float boundary = p * 1.5 - radius - 0.12 * cos(angle * blades + p * 6.0) * (1.0 - smoothstep(0.8, 1.0, p));
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.065, abs(boundary))) * reveal;
    } else if (mode == 40) { // Quicksand: the floor swallows the image in a swirling downward pull.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float sink = (1.0 - p) * (0.22 / (radius + 0.25) + 0.35 * sin(uv.y * 9.0 - p * 6.0));
        float swirl = (1.0 - p) * 1.8 / (radius + 0.35);
        vec2 warped = vec2(uv.x - 0.5, (uv.y - 0.5) * (1.0 - (1.0 - p) * 0.28) + sink * 0.5);
        warped = rotate2(warped * vec2(aspect, 1.0), swirl) / vec2(aspect, 1.0);
        sampleUV = 0.5 + warped;
        float order = (1.0 - uv.y) * 0.55 + radius * 0.25;
        float boundary = p * 1.75 - order;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.075, abs(boundary))) * reveal;
    } else if (mode == 41) { // Slit-scan: every scanline samples a different moment in time.
        float line = uv.y;
        float wave = (1.0 - p) * sin(line * 12.0 + p * 10.0) * 0.18;
        sampleUV.x = uv.x + wave + (1.0 - p) * sin(p * 6.2831853 + line * 25.0) * 0.05;
        sampleUV.y = 0.5 + (uv.y - 0.5) * (1.0 + (1.0 - p) * 0.35 * sin(line * 9.0 - p * 5.0));
        float boundary = p * 1.55 - abs(uv.y - 0.5) * 0.7 - 0.2 * sin(uv.x * 9.0 - p * 5.0) * (1.0 - p);
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 42) { // Hoarfrost: crystalline needles race across the glass in jagged facets.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float facets = 18.0;
        float seg = 6.2831853 / facets;
        float fi = floor((angle + 3.14159265) / seg);
        float fh = hash(vec2(fi, 29.0));
        float local = fract((angle + 3.14159265) / seg) - 0.5;
        float needle = 0.55 + 0.45 * sin(radius * (22.0 + fh * 12.0) - p * 9.0 + fi);
        float a = angle + (1.0 - p) * (fh - 0.5) * 1.2 * local;
        float r2 = radius * (0.85 + 0.15 * p + 0.25 * (1.0 - p) * needle);
        sampleUV = 0.5 + vec2(cos(a), sin(a)) * r2 / vec2(aspect, 1.0);
        float spike = 0.72 + 0.28 * sin(angle * facets + fh * 3.0);
        float boundary = p * 2.9 - radius / max(spike, 0.2) + 0.04 * needle * (1.0 - p);
        reveal = smoothstep(-0.025, 0.025, boundary);
        edge = (1.0 - smoothstep(0.0, 0.055, abs(boundary))) * reveal;
    } else if (mode == 43) { // Halftone: a comic-book dot matrix pops each cell in a tide.
        vec2 grid = uv * vec2(28.0 * aspect, 28.0);
        vec2 cell = floor(grid);
        vec2 local = fract(grid) - 0.5;
        float order = hash(cell + 7.0) * 0.6 + (1.0 - uv.y) * 0.2 + uv.x * 0.2;
        float dotR = (p * 1.35 - order) * 1.3;
        float d = length(local);
        reveal = 1.0 - smoothstep(dotR - 0.04, dotR + 0.04, d);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(d - dotR))) * reveal;
        float zoom = 1.0 - (1.0 - p) * 0.5 * (1.0 - smoothstep(0.0, 0.5, dotR));
        sampleUV = (cell + 0.5 + local * zoom) / vec2(28.0 * aspect, 28.0);
    } else if (mode == 44) { // Block collapse: pixel bricks tumble in from every edge and lock together.
        vec2 blocks = vec2(22.0 * aspect, 22.0);
        vec2 cell = floor(uv * blocks);
        vec2 local = fract(uv * blocks) - 0.5;
        vec2 id = cell + 9.0;
        float order = hash(id);
        vec2 edgeDir = normalize(vec2(cell.x + 0.5 - 11.0 * aspect, cell.y + 0.5 - 11.0) + vec2(0.0001));
        vec2 offset = edgeDir * (1.0 - p) * (0.7 + hash(id + 5.0) * 0.8);
        float spin = (hash(id + 3.0) - 0.5) * (1.0 - p) * 6.0;
        vec2 spun = rotate2(local, spin);
        sampleUV = (cell + 0.5 + spun + offset) / blocks;
        float d = max(abs(spun.x), abs(spun.y));
        float boundary = (p - order * 0.45) * 2.0;
        reveal = smoothstep(d - 0.04, d + 0.04, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - d)));
    } else if (mode == 45) { // Caustics: sunlit water folds the image behind drifting wave crests.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float w1 = sin(v.x * 12.0 + p * 5.0 + sin(v.y * 8.0 - p * 4.0));
        float w2 = sin(v.y * 15.0 - p * 7.0 + sin(v.x * 9.0 + p * 3.0));
        vec2 warp = vec2(w1 * 0.8, w2) * 0.07 * (1.0 - p);
        sampleUV = uv + warp;
        float boundary = p * 1.55 - (uv.y + uv.x * 0.25) + sin(uv.x * 14.0 + uv.y * 9.0 - p * 11.0) * 0.16 * (1.0 - p);
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(boundary))) * reveal;
    } else if (mode == 46) { // Pendulum wave: vertical slices swing out of phase like pendulums.
        float slices = 28.0;
        float ix = floor(uv.x * slices);
        float phase = ix / slices * 6.2831853 * 2.0;
        float swing = (1.0 - p) * sin(p * 6.2831853 + phase) * 0.35;
        float yShift = swing * (uv.y - 0.5) * 0.8;
        sampleUV.x = uv.x + yShift;
        sampleUV.y = 0.5 + (uv.y - 0.5) * (1.0 + (1.0 - p) * 0.25 * sin(phase + p * 4.0));
        float order = hash(vec2(ix, 9.0)) * 0.25 + (1.0 - uv.y) * 0.55;
        float boundary = p * 1.5 - order;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 47) { // Ink blossom: dark ink blooms from three drops, staining the screen open.
        vec2 aspectV = vec2(aspect, 1.0);
        vec2 d1 = uv - vec2(0.25 + hash(vec2(params.seed, 1.0)) * 0.12, 0.28 + hash(vec2(params.seed, 2.0)) * 0.12);
        vec2 d2 = uv - vec2(0.68 + hash(vec2(params.seed, 3.0)) * 0.12, 0.32 + hash(vec2(params.seed, 4.0)) * 0.12);
        vec2 d3 = uv - vec2(0.48 + hash(vec2(params.seed, 5.0)) * 0.12, 0.68 + hash(vec2(params.seed, 6.0)) * 0.12);
        vec2 a1 = d1 * aspectV;
        vec2 a2 = d2 * aspectV;
        vec2 a3 = d3 * aspectV;
        float r1 = length(a1);
        float r2 = length(a2);
        float r3 = length(a3);
        float w1 = sin(atan(d1.y, d1.x) * 7.0 + p * 6.0) * 0.06;
        float w2 = sin(atan(d2.y, d2.x) * 7.0 + p * 6.0 + 2.0) * 0.06;
        float w3 = sin(atan(d3.y, d3.x) * 7.0 + p * 6.0 + 4.0) * 0.06;
        float spread = sin(p * 3.14159) * (1.0 - p) * 0.05;
        vec2 disp = (a1 / max(r1, 0.001)) * sin(r1 * 26.0 - p * 16.0)
            + (a2 / max(r2, 0.001)) * sin(r2 * 26.0 - p * 16.0 + 1.7)
            + (a3 / max(r3, 0.001)) * sin(r3 * 26.0 - p * 16.0 + 3.1);
        sampleUV = uv + disp * spread / aspectV;
        float b1 = p * 2.4 - r1 + (w1 - 0.06) * (1.0 - p);
        float b2 = p * 2.4 - r2 + (w2 - 0.06) * (1.0 - p);
        float b3 = p * 2.4 - r3 + (w3 - 0.06) * (1.0 - p);
        float s1 = smoothstep(-0.04, 0.04, b1);
        float s2 = smoothstep(-0.04, 0.04, b2);
        float s3 = smoothstep(-0.04, 0.04, b3);
        float e1 = (1.0 - smoothstep(0.0, 0.07, abs(b1))) * s1;
        float e2 = (1.0 - smoothstep(0.0, 0.07, abs(b2))) * s2;
        float e3 = (1.0 - smoothstep(0.0, 0.07, abs(b3))) * s3;
        reveal = max(max(s1, s2), s3);
        edge = max(max(e1, e2), e3);
    } else if (mode == 48) { // Magnetic storm: field lines drag the image into spiking polar streams.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float spikes = 12.0;
        float field = sin(angle * spikes + p * 4.0 + radius * 7.0);
        float a = angle + (1.0 - p) * field * 0.6 / (radius + 0.3);
        float r2 = radius * (1.0 + (1.0 - p) * 0.35 * field);
        sampleUV = 0.5 + vec2(cos(a), sin(a)) * r2 / vec2(aspect, 1.0);
        float boundary = p * 2.0 - radius * (1.0 - 0.35 * field * (1.0 - p));
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 49) { // Wet window: condensing droplets refract the image as a wiper clears it.
        vec2 grid = uv * vec2(12.0 * aspect, 12.0);
        vec2 cell = floor(grid);
        vec2 local = fract(grid) - 0.5;
        vec2 id = cell + 31.0;
        vec2 center = (vec2(hash(id), hash(id + 7.0)) - 0.5) * 0.5;
        float dropR = 0.12 + hash(id + 14.0) * 0.18;
        vec2 delta = local - center;
        float d = length(delta);
        float lens = (1.0 - smoothstep(dropR * 0.7, dropR, d)) * (1.0 - p);
        vec2 refract = delta / max(d, 0.001) * lens * 0.22;
        sampleUV = uv + refract / vec2(12.0 * aspect, 12.0);
        float wiper = sin(uv.x * 8.0 * aspect + uv.y * 6.0 - p * 10.0) * 0.08 * (1.0 - p);
        float boundary = p * 1.65 - (1.0 - uv.y) * 0.8 - uv.x * 0.2 + wiper;
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.065, abs(boundary))) * reveal;
    } else if (mode == 50) { // Hex vortex: concentric hexagonal rings counter-rotate and spiral open.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float ring = floor(radius * 9.0);
        float spin = (1.0 - p) * (hash(vec2(ring, 3.0)) - 0.5) * 1.6 + (1.0 - p) * (mod(ring, 2.0) < 1.0 ? 0.8 : -0.8);
        vec2 rv = rotate2(v, spin);
        sampleUV = 0.5 + rv / vec2(aspect, 1.0);
        float hex = abs(cos(angle * 6.0));
        float boundary = p * 1.75 - radius * (1.0 + 0.25 * hex * (1.0 - p));
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 51) { // Möbius twist: the image flips over itself along a traveling seam.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float seam = 0.5 + 0.3 * sin(p * 6.2831853);
        float side = uv.x - seam;
        float dist = abs(side);
        float twist = sign(side) * (1.0 - p) * 1.8 * smoothstep(0.0, 0.45, uv.y);
        vec2 tw = rotate2(v, twist + (1.0 - p) * side * 2.4);
        tw.y *= 1.0 + sign(side) * (1.0 - p) * 0.45;
        sampleUV = 0.5 + tw / vec2(aspect, 1.0);
        float boundary = p * 1.65 - dist / 0.55 - abs(uv.y - 0.5) * 0.3;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 52) { // Tsunami: a towering wave curls the picture over and sweeps it in.
        float wave = sin(uv.x * 9.0 * aspect - p * 12.0) * 0.12 * (1.0 - p);
        sampleUV.x = uv.x + wave * (1.0 - uv.y);
        sampleUV.y = uv.y + (1.0 - p) * 0.25 * sin(uv.x * 7.0 * aspect + p * 8.0) * (1.0 - uv.y);
        float crest = p * 1.65 - (uv.y * 0.65 + uv.x * 0.45) + sin(uv.x * 11.0 * aspect - p * 9.0) * 0.12 * (1.0 - p);
        reveal = smoothstep(-0.04, 0.04, crest);
        edge = (1.0 - smoothstep(0.0, 0.08, abs(crest))) * reveal;
    } else if (mode == 53) { // Laser grid: a lattice of cutting beams scans the image into view.
        vec2 grid = uv * vec2(14.0 * aspect, 14.0);
        vec2 cell = floor(grid);
        vec2 local = fract(grid) - 0.5;
        vec2 id = cell + 5.0;
        float order = hash(id);
        float beam = min(1.0 - smoothstep(0.0, 0.06, 0.5 - abs(local.x)), 1.0 - smoothstep(0.0, 0.06, 0.5 - abs(local.y)));
        sampleUV = uv + (vec2(hash(id + 2.0), hash(id + 9.0)) - 0.5) * (1.0 - p) * 0.12;
        chroma = 0.018 * beam * (1.0 - p);
        chromaDir = vec2(1.0, 0.0);
        float d = max(abs(local.x), abs(local.y));
        float boundary = (p - order * 0.5) * 2.2 - d;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = max((1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal, beam * reveal * 0.8);
    } else if (mode == 54) { // Ripple flag: fabric-like waves roll through the image.
        sampleUV = uv;
        sampleUV.x += sin(uv.y * 10.0 + p * 7.0) * 0.07 * (1.0 - p);
        sampleUV.y += sin(uv.x * 8.0 * aspect + p * 5.0) * 0.05 * (1.0 - p);
        float boundary = p * 1.55 - uv.x * 0.55 - uv.y * 0.35 + sin(uv.y * 14.0 - p * 7.0) * 0.1 * (1.0 - p);
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 55) { // Sonic boom: shock cones rip across the frame with a Mach diamond shimmer.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float cone = abs(v.y) * 1.35 + v.x * 0.65;
        float ring = sin((v.y * 18.0 + v.x * 12.0) - p * 20.0) * 0.07 * (1.0 - p);
        vec2 dir = normalize(v + vec2(0.0001));
        sampleUV = uv + dir * ring;
        chroma = 0.03 * (1.0 - p) * smoothstep(0.0, 0.12, p);
        chromaDir = dir;
        float boundary = p * 2.0 - cone - 0.4;
        reveal = smoothstep(-0.025, 0.025, boundary);
        edge = (1.0 - smoothstep(0.0, 0.05, abs(boundary))) * reveal;
    } else if (mode == 56) { // Sliding puzzle: grid tiles scramble, slide, and click into the final picture.
        vec2 tiles = vec2(5.0 * aspect, 5.0);
        vec2 grid = uv * tiles;
        vec2 cell = floor(grid);
        vec2 local = fract(grid);
        vec2 id = cell + 3.0;
        vec2 sourceCell = cell + (vec2(hash(id), hash(id + 11.0)) - 0.5) * 3.0 * (1.0 - p);
        sampleUV = (sourceCell + local) / tiles;
        float order = hash(cell + 23.0);
        float d = max(abs(local.x - 0.5), abs(local.y - 0.5));
        float boundary = (p - order * 0.6) * 1.8;
        reveal = smoothstep(d - 0.04, d + 0.04, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - d)));
    } else if (mode == 57) { // Droste effect: the picture repeats inward in an endless recursive tunnel.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float zoom = exp2((1.0 - p) * 2.5);
        vec2 uvz = (uv - 0.5) * zoom + 0.5;
        vec2 tiled = fract(uvz);
        float t = smoothstep(0.65, 1.0, p);
        sampleUV = mix(tiled, uv, t);
        float rings = fract(radius * 5.0 - p * 6.0);
        float boundary = p * 1.65 - radius;
        reveal = smoothstep(-0.03, 0.03, boundary);
        float portal = (1.0 - smoothstep(0.0, 0.08, abs(rings - 0.5))) * (1.0 - smoothstep(0.7, 1.0, p));
        edge = max((1.0 - smoothstep(0.0, 0.06, abs(boundary))), portal * 0.7) * reveal;
    } else if (mode == 58) { // Elastic bounce: the picture slams in and wobbles like gelatin.
        float decay = exp(-4.5 * p) * (1.0 - smoothstep(0.8, 1.0, p));
        float wobble = sin(p * 28.0) * decay;
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        v.x *= 1.0 + 0.35 * wobble;
        v.y *= 1.0 - 0.25 * wobble;
        v = rotate2(v, 0.25 * wobble);
        sampleUV = 0.5 + v / vec2(aspect, 1.0);
        float boundary = p * 1.65 - max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 0.9 + 0.08 * wobble;
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.06, abs(boundary))) * reveal;
    } else if (mode == 59) { // X-ray negative: an inversion wave flips the colours as it scans the image.
        float wave = sin(uv.y * 16.0 + uv.x * 7.0 * aspect - p * 18.0);
        vec2 v = uv + vec2(wave * 0.05, sin(uv.x * 13.0 * aspect + p * 9.0) * 0.04) * (1.0 - p);
        sampleUV = v;
        chroma = 0.025 * (1.0 - p) * smoothstep(0.0, 0.1, p);
        chromaDir = vec2(1.0, 0.5);
        invert = (1.0 - smoothstep(0.75, 1.0, p)) * smoothstep(0.0, 0.15, p);
        float boundary = p * 1.55 - uv.y + wave * 0.12 * (1.0 - p);
        reveal = smoothstep(-0.035, 0.035, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else if (mode == 60) { // Spirograph: concentric rings counter-twist into a spinning flower.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float ring = floor(radius * 12.0);
        float dir = mod(ring, 2.0) < 1.0 ? 1.0 : -1.0;
        float spin = (1.0 - p) * dir * (0.7 + hash(vec2(ring, 9.0)) * 1.4);
        float aa = angle + spin + (1.0 - p) * radius * 3.0;
        float rr = radius + (1.0 - p) * 0.025 * sin(angle * 9.0 + p * 12.0);
        sampleUV = 0.5 + vec2(cos(aa), sin(aa)) * max(rr, 0.0) / vec2(aspect, 1.0);
        float flower = 0.75 + 0.25 * cos(angle * 12.0 + radius * 8.0 - p * 10.0);
        float boundary = p * 2.5 - radius / max(flower, 0.2);
        reveal = smoothstep(-0.025, 0.025, boundary);
        edge = (1.0 - smoothstep(0.0, 0.055, abs(boundary))) * reveal;
    } else if (mode == 61) { // Ghost echo: offset doppelgängers smear the image across the screen.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float echoPhase = sin(p * 3.14159) * (1.0 - p);
        vec2 ghost = vec2(sin(uv.y * 14.0 + p * 8.0), cos(uv.x * 12.0 * aspect - p * 6.0)) * 0.08 * echoPhase;
        sampleUV = uv + ghost;
        chroma = 0.06 * echoPhase;
        chromaDir = vec2(cos(angle), sin(angle));
        float boundary = p * 1.6 - radius + 0.08 * sin(angle * 5.0 + p * 6.0) * (1.0 - p);
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.065, abs(boundary))) * reveal;
    } else if (mode == 62) { // Fractal storm: a Julia-set storm crackles the image into view.
        vec2 z = (uv - 0.5) * vec2(aspect, 1.0) * 2.6;
        vec2 c = vec2(-0.745 + 0.12 * sin(p * 4.0), 0.186 + 0.1 * cos(p * 3.0));
        float iter = 0.0;
        for (int i = 0; i < 8; ++i) {
            z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
            iter += step(length(z), 2.0);
        }
        iter /= 8.0;
        sampleUV = uv + z * 0.035 * (1.0 - p) * sin(p * 3.14159);
        float boundary = (p - (1.0 - iter) * 0.65) * 2.2 - 0.06;
        reveal = smoothstep(-0.04, 0.04, boundary);
        edge = (1.0 - smoothstep(0.0, 0.07, abs(boundary))) * reveal;
    } else { // Big Bang: the image explodes outward from a single blinding point.
        vec2 v = (uv - 0.5) * vec2(aspect, 1.0);
        float radius = length(v);
        float angle = atan(v.y, v.x);
        float scale = mix(0.12, 1.0, smoothstep(0.0, 1.0, p));
        float burst = (1.0 - p) * sin(angle * 18.0 + radius * 20.0 - p * 16.0) * 0.35;
        float rr = radius / scale * (1.0 + burst);
        float spin = (1.0 - p) * 1.5 * exp(-radius * 2.0);
        vec2 dir = vec2(cos(angle + spin), sin(angle + spin));
        sampleUV = 0.5 + dir * rr / vec2(aspect, 1.0);
        chroma = 0.05 * (1.0 - p) * smoothstep(0.0, 0.1, p);
        chromaDir = dir;
        float boundary = p * 1.55 - radius + 0.08 * sin(angle * 12.0 + p * 8.0) * (1.0 - p);
        reveal = smoothstep(-0.03, 0.03, boundary);
        edge = (1.0 - smoothstep(0.0, 0.065, abs(boundary))) * reveal;
    }

    // Ensure the new image is fully revealed when the transition finishes.
    reveal = mix(reveal, 1.0, smoothstep(0.94, 1.0, p));
    edge *= 1.0 - smoothstep(0.85, 1.0, p);
    vec4 image = texture(source, clamp(sampleUV, vec2(0.0), vec2(1.0)));
    if (chroma > 0.0) {
        vec2 shift = chromaDir * chroma;
        image.r = texture(source, clamp(sampleUV + shift, vec2(0.0), vec2(1.0))).r;
        image.b = texture(source, clamp(sampleUV - shift, vec2(0.0), vec2(1.0))).b;
    }
    if (invert > 0.0)
        image.rgb = mix(image.rgb, 1.0 - image.rgb, invert);
    // Cast a dark shadow along the advancing edge instead of a bright flash.
    image.rgb *= 1.0 - edge * 0.85;
    fragColor = vec4(image.rgb, image.a * reveal * params.qt_Opacity);
}
