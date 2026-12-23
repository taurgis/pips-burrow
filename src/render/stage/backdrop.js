/**
 * @file What lies behind the small hill on every screen size: the sky of the
 * place from top to bottom of the canvas, and a sheet of its grass deep under
 * the lawn, so that no edge of the place's own scenery ever shows sky below the
 * ground on a screen of another shape than the board's.
 */

import {
  BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial,
} from 'three';

/** How far under the lawn the sheet lies: below anything a place makes of its ground. */
const UNDER = 0.5;

export function createBackdrop() {
  const object = new Group();

  // One triangle that covers the canvas, whatever the camera does.
  const whole = new BufferGeometry();
  whole.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const air = new ShaderMaterial({
    uniforms: { uTop: { value: new Color() }, uLow: { value: new Color() } },
    vertexShader: /* glsl */`
      varying float vUp;
      void main() {
        vUp = position.y * 0.5 + 0.5;
        gl_Position = vec4( position.xy, 0.0, 1.0 );
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop;
      uniform vec3 uLow;
      varying float vUp;
      void main() {
        gl_FragColor = vec4( mix( uLow, uTop, smoothstep( 0.45, 0.95, vUp ) ), 1.0 );
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sky = new Mesh(whole, air);
  sky.renderOrder = -10;
  sky.frustumCulled = false;

  const sheet = new PlaneGeometry(80, 45).rotateX(-Math.PI / 2).translate(0, 0, 19.5);
  const grass = new MeshBasicMaterial({ color: 0x7cbf4f });
  const ground = new Mesh(sheet, grass);
  object.add(sky, ground);

  return {
    object,
    /**
     * @param {import('../../contracts.js').Place} place
     * @param {number} lawn the height of the grass of the hill
     */
    look(place, lawn) {
      air.uniforms.uTop.value.set(place.sky.top);
      air.uniforms.uLow.value.set(place.sky.low);
      grass.color.set(place.earth.grass);
      ground.position.y = lawn - UNDER;
    },
    dispose() {
      whole.dispose();
      air.dispose();
      sheet.dispose();
      grass.dispose();
    },
  };
}
