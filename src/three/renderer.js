import * as THREE from 'three';
import fullscreenVert from './shaders/fullscreen.vert?raw';
import postFrag from './shaders/post.frag?raw';

/**
 * WebGL renderer + a small post pipeline that keeps alpha intact
 * (stock bloom passes assume an opaque background; this canvas is transparent).
 *
 * Per frame:
 *   field  -> rtField (low res, it is soft anyway)
 *   scene  -> rtScene (full res, optional MSAA)
 *   bloom  -> rtA/rtB (quarter res, bright-pass + 2x separable blur)
 *   composite -> canvas, premultiplied, with a calmer reading column
 */
export function createRenderer(canvas, onError) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 0);
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    console.error('[bg3d] shader error', gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
    setTimeout(() => onError('shader compile error'));   // never tear down mid-render
  };

  const ext = renderer.extensions;
  const floatTargets = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
  const rtOptions = {
    type: floatTargets ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  };
  const rtField = new THREE.WebGLRenderTarget(1, 1, rtOptions);
  const rtScene = new THREE.WebGLRenderTarget(1, 1, rtOptions);
  const rtA = new THREE.WebGLRenderTarget(1, 1, rtOptions);
  const rtB = new THREE.WebGLRenderTarget(1, 1, rtOptions);

  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeometry = new THREE.PlaneGeometry(2, 2);
  const post = (mode, uniforms) => new THREE.ShaderMaterial({
    vertexShader: fullscreenVert,
    fragmentShader: postFrag,
    defines: { MODE: mode },
    uniforms: {
      tMap: { value: null }, tField: { value: null }, tBloom: { value: null },
      uTexel: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) },
      uBloom: { value: 0 }, uMaxAlpha: { value: 0.92 }, uCalm: { value: new THREE.Vector2(0.42, 0.75) },
      ...uniforms
    },
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending
  });
  const brightMat = post(0);
  const blurMat = post(1);
  const compositeMat = post(2);
  const quad = new THREE.Mesh(quadGeometry, compositeMat);
  quad.frustumCulled = false;

  let bloomStrength = 0.9;

  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quad, quadCamera);
  }

  function blur(src, dst, dx, dy) {
    blurMat.uniforms.tMap.value = src.texture;
    blurMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
    blurMat.uniforms.uDir.value.set(dx, dy);
    pass(blurMat, dst);
  }

  return {
    renderer,

    setSize(w, h, dpr, fieldScale, narrow) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      const sw = Math.max(1, Math.floor(w * dpr));
      const sh = Math.max(1, Math.floor(h * dpr));
      rtScene.setSize(sw, sh);
      rtA.setSize(Math.ceil(sw / 4), Math.ceil(sh / 4));
      rtB.setSize(Math.ceil(sw / 4), Math.ceil(sh / 4));
      rtField.setSize(Math.max(1, Math.floor(w * fieldScale)), Math.max(1, Math.floor(h * fieldScale)));
      // Narrow screens: text spans the full width, so calm a wider column.
      compositeMat.uniforms.uCalm.value.set(narrow ? 0.6 : 0.42, narrow ? 0.9 : 0.75);
    },

    setSamples(samples) {
      if (rtScene.samples === samples) return;
      rtScene.samples = samples;
      rtScene.dispose();                       // re-allocated on next use
    },

    setBloomStrength(v) { bloomStrength = v; },

    render(fieldMesh, scene, camera, bloomOn) {
      renderer.setRenderTarget(rtField);
      renderer.render(fieldMesh, quadCamera);

      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);

      if (bloomOn) {
        brightMat.uniforms.tMap.value = rtScene.texture;
        brightMat.uniforms.uTexel.value.set(1.5 / rtScene.width, 1.5 / rtScene.height);
        pass(brightMat, rtA);
        blur(rtA, rtB, 1, 0);
        blur(rtB, rtA, 0, 1);
        blur(rtA, rtB, 2, 0);
        blur(rtB, rtA, 0, 2);
      }

      const u = compositeMat.uniforms;
      u.tMap.value = rtScene.texture;
      u.tField.value = rtField.texture;
      u.tBloom.value = rtA.texture;
      u.uBloom.value = bloomOn ? bloomStrength : 0;
      pass(compositeMat, null);
    },

    dispose() {
      [rtField, rtScene, rtA, rtB].forEach((rt) => rt.dispose());
      [brightMat, blurMat, compositeMat].forEach((m) => m.dispose());
      quadGeometry.dispose();
      renderer.dispose();
    }
  };
}
