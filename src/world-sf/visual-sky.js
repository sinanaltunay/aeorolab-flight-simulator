// AeroLab: one periodic noise field shared by the sky, clouds and prefiltered reflections.
// Red stores broad weather, green the smaller billows. Generate once, never per frame.
import * as THREE from 'three';

export function weatherTexture() {
  const size = 512, data = new Uint8Array(size * size * 4);
  let seed = 8847;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const layers = [4, 8, 16, 32, 64, 128, 256].map(n => {
    const field = Float32Array.from({ length: n * n }, random);
    const at = (x, y) => field[(y % n) * n + x % n];
    const ease = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const u = x * n / size, v = y * n / size;
      const i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j);
      return (at(i,j) * (1-a) + at(i+1,j) * a) * (1-b) + (at(i,j+1) * (1-a) + at(i+1,j+1) * a) * b;
    };
  });
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let broad = 0, fine = 0;
    for (let j = 0; j < layers.length; j++) {
      const v = layers[j](x, y);
      if (j < 3) broad = broad * 0.69 + v;
      else fine = fine * 1.38 + v;
    }
    data[i++] = 255 * broad / (1 + 0.69 + 0.69 ** 2);
    data[i++] = 255 * fine / (1 + 1.38 + 1.38 ** 2 + 1.38 ** 3);
    data[i++] = 255 * random();
    data[i++] = 255;
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export const VISUAL_SKY = /* glsl */`
uniform sampler2D uWeather;
float layer(vec2 uv) {
  vec2 warp = texture2D(uWeather, uv * 0.38).rg;
  vec2 shape = texture2D(uWeather, uv + 0.13 * warp).rg;
  vec2 detail = texture2D(uWeather, uv * 3.83 - warp * 0.19).rg;
  return dot(shape, vec2(0.54,0.23)) + dot(detail, vec2(0.15,0.08));
}
vec3 visualSky(vec3 dir, vec3 physical) {
  float cosine = clamp(dot(dir,uSunDir),-1.,1.);
  float angle = sqrt(max(0., 2. - 2. * cosine));
  float h = max(dir.y, 0.);
  float facing = pow(max(cosine, 0.), 4.);
  vec3 col;
  #ifdef AL_NIGHT
    // The moon supplies the directional light. A warm horizon is scattered city light.
    col = vec3(.0035,.008,.026) + vec3(.016,.038,.096) * exp(-6. * h)
      + vec3(.076,.036,.021) * exp(-29. * h);
    col += vec3(.22,.36,.59) * (0.017 / (.035 + angle)) * exp(-angle * 4.);
    vec2 p = vec2(atan(dir.z,dir.x), asin(clamp(dir.y,-1.,1.))) * 71.;
    vec2 cell = floor(p);
    float v = sfHash2(cell);
    vec2 offset = vec2(sfHash2(cell + 7.),sfHash2(cell + 13.));
    float star = length(fract(p) - (.21 + .58 * offset));
    col += smoothstep(.938,1.,v) * exp(-star*star*162.) * smoothstep(.04,.31,h) * .55;
    float maria = texture2D(uWeather, dir.xz * 8.).r;
    col += (1. - smoothstep(.012,.014,angle)) * vec3(1.05,1.25,1.55) * (.4 + maria);
  #elif defined(AL_TWILIGHT)
    vec3 deep = vec3(.009,.021,.085);
    col = mix(deep, vec3(.042,.103,.252), exp(-6.*h));
    col = mix(col, vec3(.196,.109,.206) + vec3(.27,.07,.011)*facing, exp(-13.*h));
    col += (vec3(.11,.04,.009) + vec3(.95,.33,.078)*facing) * exp(-44.*h);
  #else
    // Preserve scattering variation from the altitude LUT while compressing low-sun glare.
    vec3 horizon = mix(vec3(.63,.22,.14), vec3(1.85,.42,.065), facing);
    vec3 rose = mix(vec3(.26,.154,.24), vec3(.92,.234,.109), facing);
    vec3 zenith = vec3(.022,.062,.175);
    #ifdef AL_GOLDEN
      horizon = mix(vec3(.75,.46,.26), vec3(1.5,.72,.24), facing);
      rose = mix(vec3(.25,.238,.29), vec3(.68,.36,.19), facing);
      zenith = vec3(.043,.109,.241);
    #endif
    col = mix(zenith, rose, exp(-6.6*h));
    col = mix(col, horizon, exp(-17.*h));
    col += .32 * physical/(1.+physical);
    col += vec3(2.5,1.17,.20)*exp(-angle*10.) + vec3(4.,2.2,.56)*exp(-angle*47.);
    col += vec3(15.,12.,5.)*(1.-smoothstep(.009,.011,angle));
  #endif
  // Curved-shell approximation keeps the horizon stable at grazing angles.
  float gap = 4500. - uCamH;
  if (uClouds > .5 && gap * dir.y > 0. && abs(dir.y) > .006) {
    float depth = abs(gap) / sqrt(dir.y*dir.y + .0016);
    vec2 world = uCamPos.xz + dir.xz * depth;
    vec2 p = (world + vec2(8.,-3.) * uTime) / vec2(46000.,29000.);
    float n = layer(p);
    float nd = layer(p + uSunDir.xz * .021);
    float rim = clamp(.38 + (n-nd)*4. - (n-.52)*2., 0., 1.);
    float wisp = texture2D(uWeather, p*vec2(.83,3.7) + .1).g;
    // A second projected altitude gives the cloud banks parallax and a
    // broken, sun-facing edge without tracing a screen-sized volume.
    vec2 capUV = p * 1.042 - .042 * uCamPos.xz / vec2(46000.,29000.);
    float cap = texture2D(uWeather, capUV*2.85 + .25).g;
    n += .09 * (cap-.5);
    float alpha = smoothstep(.463,.631,n + .09*(wisp-.5));
    float fade = smoothstep(.006,.09,abs(dir.y)) * smoothstep(0.,430.,abs(gap));
    #ifdef AL_NIGHT
      vec3 clouds = mix(vec3(.009,.015,.036),vec3(.042,.069,.14),rim);
      clouds += vec3(.12,.16,.21)*facing*rim;
      fade *= .68;
    #elif defined(AL_TWILIGHT)
      vec3 clouds = mix(vec3(.014,.019,.056),vec3(.115,.078,.156),rim);
      clouds += vec3(.52,.091,.035) * facing * rim * exp(-h * 6.);
    #else
      vec3 clouds = mix(vec3(.079,.056,.105),vec3(.61,.182,.105),rim);
      clouds += vec3(1.5,.52,.123) * facing * (rim*rim + .12);
      clouds += vec3(.08,.04,.065) * (wisp-.45);
      clouds += vec3(1.,.43,.125) * facing * rim * (1.-alpha) * cap;
    #endif
    float occlude = alpha*.93 + (1.-alpha)*.33*smoothstep(.52,.83,wisp);
    col = mix(col, clouds, fade*occlude);
  }
  #ifdef AL_NIGHT
    vec3 ground = vec3(.016,.016,.028);
  #elif defined(AL_TWILIGHT)
    vec3 ground = vec3(.028,.024,.041);
  #else
    vec3 ground = vec3(.084,.052,.049);
  #endif
  return mix(ground, col, smoothstep(-.11,-.002,dir.y));
}
`;
