// @ts-nocheck

// Property metadata is only used in Figma Design, so this is a no-op.
function defineProperties(
  _component: unknown,
  _properties: unknown,
): void {}

export default function Effect() { }
export function setup(device, frame) {
    var wgsl = `
diagnostic(off,derivative_uniformity);
struct Uniforms {
  frameData: vec4f,
  inputDimsData: vec4f,
  speed: vec4f,
  shiftRange: vec4f,
  opacityVar: vec4f,
  blurOn: vec4f,
  blurAmount: vec4f,
};
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var inputTex: texture_2d<f32>;

struct VsIn {
  @location(0) pos: vec2f,
  @location(1) uv: vec2f,
};
struct VsOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

fn sampleInput(p: vec2f) -> vec4f {
  return textureSampleLevel(inputTex, samp, clamp(p, vec2f(0.0), vec2f(1.0)), 0.0);
}

// Like sampleInput but returns transparent (premultiplied zero) outside the
// input rect instead of repeating the edge texel.
fn sampleInputOrZero(p: vec2f) -> vec4f {
  let inside = step(vec2f(0.0), p) * step(p, vec2f(1.0));
  return sampleInput(p) * (inside.x * inside.y);
}



@vertex fn vs_main(in: VsIn) -> VsOut {
  var out: VsOut;
  out.position = vec4f(in.pos, 0.0, 1.0);
  out.uv = in.uv;
  return out;
}

@fragment fn fs_main(@location(0) outputUv_in: vec2f) -> @location(0) vec4f {
  let time = u.frameData.x;
  let outputUv = outputUv_in;
  let dims = max(u.frameData.yz, vec2f(1.0));
  let inputDims = max(u.inputDimsData.xy, vec2f(1.0));
  let inputTexel = vec2f(1.0) / inputDims;
  let uv = outputUv;
  // texel and aspect are input-relative to match uv. Zoom fills rescale texel
  // alongside their uv redefinition below (see zoomLocal).
  let texel = inputTexel;
  let aspect = inputDims.x / max(inputDims.y, 1.0);
  let speed = u.speed.x;
  let shiftRange = u.shiftRange.x;
  let opacityVar = u.opacityVar.x;
  let blurOn = u.blurOn.x;
  let blurAmount = u.blurAmount.x;
  // Convert time from ms to seconds, continuous sine phase
  let timeSec = time * 0.001;
  let phase = sin(timeSec * speed * 6.2831853);

  // Coordinate remapping along diagonal axis — edges pinned via sin(PI*t)
  let gradDir = normalize(vec2f(1.0, 1.0));
  let t = dot(uv, gradDir) / dot(vec2f(1.0, 1.0), gradDir); // 0..1 along diagonal
  let displacement = shiftRange * phase * sin(3.14159265 * t);
  let clampedUv = clamp(uv + gradDir * displacement, vec2f(0.0), vec2f(1.0));

  // Opacity breathing (smooth, clamped)
  let opacityMul = clamp(1.0 + phase * opacityVar * 0.01, 0.0, 1.0);

  // Blur envelope: smoothly peaks at mid-pulse (phase ~ 0)
  let blurEnv = (1.0 - phase * phase); // smooth quadratic, 0 at extremes, 1 at zero-crossing
  let blurStrength = blurOn * blurEnv * blurAmount;
  let radius = blurStrength * texel.x;

  // Sample original pixel to preserve its alpha (shape silhouette)
  let origColor = sampleInput(uv);

  // Always compute weighted blur (no branch). When radius~0, all samples collapse to center.
  var col = vec4f(0.0);
  var totalW = 0.0;
  let steps = 9;
  let stepsF = f32(steps);
  let halfSteps = (stepsF - 1.0) * 0.5;
  for (var i = 0; i < steps; i = i + 1) {
    for (var j = 0; j < steps; j = j + 1) {
      let off = (vec2f(f32(i), f32(j)) - vec2f(halfSteps)) / vec2f(halfSteps);
      let w = exp(-dot(off, off) * 2.0);
      let sUv = clamp(clampedUv + off * radius, vec2f(0.0), vec2f(1.0));
      col = col + sampleInput(sUv) * w;
      totalW = totalW + w;
    }
  }
  col = col / totalW;

  // Unpremultiply displaced/blurred color to get raw RGB
  let dispAlpha = max(col.a, 0.001);
  let dispRGB = col.rgb / dispAlpha;

  // Where displaced sample is transparent (outside shape), fall back to original RGB
  let origAlpha2 = max(origColor.a, 0.001);
  let origRGB = origColor.rgb / origAlpha2;
  let fallbackFactor = smoothstep(0.0, 0.05, col.a);
  let finalRGB = mix(origRGB, dispRGB, fallbackFactor);

  // Re-premultiply with ORIGINAL alpha — locks the silhouette
  var finalColor = vec4f(finalRGB * origColor.a, origColor.a);

  // Apply opacity variance (premultiplied alpha)
  finalColor = finalColor * opacityMul;
  return finalColor;
}
`;
    frame.state.module = device.createShaderModule({ code: wgsl });
    frame.state.pipeline = null;
    frame.state.pipelineFormat = null;
    frame.state.quad = device.createBuffer({
        size: 6 * 4 * 4,
        usage: GPUBufferUsage.VERTEX,
        mappedAtCreation: true,
    });
    new Float32Array(frame.state.quad.getMappedRange()).set([
        -1, -1, 0, 1,
        1, -1, 1, 1,
        -1, 1, 0, 0,
        -1, 1, 0, 0,
        1, -1, 1, 1,
        1, 1, 1, 0,
    ]);
    frame.state.quad.unmap();
    frame.state.uniformBuf = device.createBuffer({
        size: 112,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    frame.state.sampler = device.createSampler({
        magFilter: 'linear',
        minFilter: 'linear',
        addressModeU: 'clamp-to-edge',
        addressModeV: 'clamp-to-edge',
    });
    frame.state.placeholder = device.createTexture({
        size: [1, 1, 1],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture({ texture: frame.state.placeholder }, new Uint8Array([0, 0, 0, 0]), { bytesPerRow: 4 }, { width: 1, height: 1, depthOrArrayLayers: 1 });
}
export function render(device, frame) {
    var params = frame.params || {};
    function finiteNumber(value, fallback) {
        var num = Number(value);
        return Number.isFinite(num) ? num : fallback;
    }
    function numberParam(name, fallback) {
        return finiteNumber(params[name], fallback);
    }
    function boolParam(name, fallback) {
        if (typeof params[name] === 'boolean')
            return params[name] ? 1 : 0;
        return fallback ? 1 : 0;
    }
    function selectParam(name, count, fallbackIndex) {
        // A select is a numeric dropdown: params[name] is the chosen option's index.
        var index = Math.round(Number(params[name]));
        return Number.isFinite(index) && index >= 0 && index < count ? index : fallbackIndex;
    }
    function colorParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.r, fallback[0]),
            finiteNumber(value.g, fallback[1]),
            finiteNumber(value.b, fallback[2]),
            finiteNumber(value.a, fallback[3]),
        ];
    }
    function pointParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
        ];
    }
    function pointRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
        ];
    }
    function pointPointLineParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.x2, fallback[2]),
            finiteNumber(value.y2, fallback[3]),
        ];
    }
    function pointAngleRadiusParam(name, fallback) {
        var value = params[name] || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            finiteNumber(value.radius, fallback[2]),
            finiteNumber(value.angle, fallback[3]),
        ];
    }
    function colorPointParam(name, fallback) {
        var value = params[name] || {};
        var color = value.color || {};
        return [
            finiteNumber(value.x, fallback[0]),
            finiteNumber(value.y, fallback[1]),
            0,
            0,
            finiteNumber(color.r, fallback[2]),
            finiteNumber(color.g, fallback[3]),
            finiteNumber(color.b, fallback[4]),
            finiteNumber(color.a, fallback[5]),
        ];
    }
    function gradientParam(name, fallback) {
        var value = params[name] || {};
        var stops = Array.isArray(value.stops) && value.stops.length > 0 ? value.stops : fallback;
        // Layout: 8 stop colors (rgba), then 8 positions packed 4-per-vec4, then the live count.
        var out = new Array(44).fill(0);
        var count = Math.min(stops.length, 8);
        for (var i = 0; i < count; i++) {
            var stop = stops[i] || {};
            var color = stop.color || {};
            out[i * 4] = finiteNumber(color.r, 0);
            out[i * 4 + 1] = finiteNumber(color.g, 0);
            out[i * 4 + 2] = finiteNumber(color.b, 0);
            out[i * 4 + 3] = finiteNumber(color.a, 1);
            out[32 + i] = finiteNumber(stop.position, 0);
        }
        out[40] = count;
        return out;
    }
    var output = frame.output || {};
    var width = Math.max(1, finiteNumber(output.width, 1));
    var height = Math.max(1, finiteNumber(output.height, 1));
    var time = finiteNumber(frame.time, 0);
    var inputWidth = width;
    var inputHeight = height;
    device.queue.writeBuffer(frame.state.uniformBuf, 0, new Float32Array([
        time, width, height, 0,
        inputWidth, inputHeight, 0, 0,
        numberParam("speed", 0.1), 0, 0, 0,
        numberParam("shiftRange", 0.1), 0, 0, 0,
        numberParam("opacityVar", 5), 0, 0, 0,
        boolParam("blurOn", false), 0, 0, 0,
        numberParam("blurAmount", 5), 0, 0, 0,
    ]));
    var inputView = frame.input != null
        ? frame.input.createView()
        : frame.state.placeholder.createView();
    var outputFormat = frame.output.format;
    if (frame.state.pipeline == null || frame.state.pipelineFormat !== outputFormat) {
        frame.state.pipeline = device.createRenderPipeline({
            layout: 'auto',
            vertex: {
                module: frame.state.module,
                entryPoint: 'vs_main',
                buffers: [{
                        arrayStride: 16,
                        attributes: [
                            { shaderLocation: 0, format: 'float32x2', offset: 0 },
                            { shaderLocation: 1, format: 'float32x2', offset: 8 },
                        ],
                    }],
            },
            fragment: {
                module: frame.state.module,
                entryPoint: 'fs_main',
                targets: [{ format: outputFormat }],
            },
            primitive: { topology: 'triangle-list' },
        });
        frame.state.pipelineFormat = outputFormat;
    }
    var bindGroup = device.createBindGroup({
        layout: frame.state.pipeline.getBindGroupLayout(0),
        entries: [
            { binding: 0, resource: { buffer: frame.state.uniformBuf } },
            { binding: 1, resource: frame.state.sampler },
            { binding: 2, resource: inputView },
        ],
    });
    var encoder = device.createCommandEncoder();
    var pass = encoder.beginRenderPass({
        colorAttachments: [{
                view: frame.output.createView(),
                loadOp: 'clear',
                clearValue: { r: 0, g: 0, b: 0, a: 0 },
                storeOp: 'store',
            }],
    });
    pass.setPipeline(frame.state.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.setVertexBuffer(0, frame.state.quad);
    pass.draw(6);
    pass.end();
    device.queue.submit([encoder.finish()]);
}
defineProperties(Effect, {
    "speed": {
        type: "number",
        label: "Speed",
        defaultValue: 0.05,
        control: "slider",
        min: 0.005,
        max: 0.2,
        step: 0.005,
    },
    "shiftRange": {
        type: "number",
        label: "Range",
        defaultValue: 0.1,
        control: "slider",
        min: 0,
        max: 0.5,
        step: 0.01,
    },
    "opacityVar": {
        type: "number",
        label: "Opacity variance",
        defaultValue: 5,
        control: "slider",
        min: 0,
        max: 20,
        step: 1,
    },
    "blurOn": {
        type: "boolean",
        label: "Blur toggle",
        defaultValue: false,
    },
    "blurAmount": {
        type: "number",
        label: "Blur amount",
        defaultValue: 5,
        control: "slider",
        min: 0,
        max: 20,
        step: 0.5,
    },
});

export const manifest = {
  "version": 2,
  "name": "Gradient pulse",
  "isAnimated": true,
  "usesMouse": false
}
