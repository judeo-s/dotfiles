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

void main() {
    vec2 uv = qt_TexCoord0;
    float p = clamp(params.progress, 0.0, 1.0);
    float aspect = params.viewportSize.x / max(params.viewportSize.y, 1.0);
    float edge = 0.0;
    float reveal = 0.0;
    vec2 sampleUV = uv;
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
    } else { // Constellations: countless circles bloom from scattered points.
        vec2 grid = uv * vec2(18.0 * aspect, 18.0);
        vec2 cell = floor(grid);
        vec2 center = vec2(hash(cell + 1.0), hash(cell + 17.0));
        float radius = length(fract(grid) - center);
        float order = hash(cell) * 0.73;
        float boundary = (p - order) * 2.25;
        reveal = smoothstep(radius - 0.045, radius + 0.045, boundary);
        edge = reveal * (1.0 - smoothstep(0.0, 0.08, abs(boundary - radius)));
    }

    // Ensure the new image is fully revealed when the transition finishes.
    reveal = mix(reveal, 1.0, smoothstep(0.94, 1.0, p));
    edge *= 1.0 - smoothstep(0.85, 1.0, p);
    vec4 image = texture(source, clamp(sampleUV, vec2(0.0), vec2(1.0)));
    // Cast a dark shadow along the advancing edge instead of a bright flash.
    image.rgb *= 1.0 - edge * 0.85;
    fragColor = vec4(image.rgb, image.a * reveal * params.qt_Opacity);
}
