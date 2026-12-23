// three.js 와 QR 라이브러리를 public/js/vendor 로 줄여 넣는다. (버전을 올릴 때만 실행)
import { build } from 'esbuild';
const three = `export {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, Object3D, Group, Mesh,
  InstancedMesh, InstancedBufferAttribute, DynamicDrawUsage, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, CircleGeometry, RingGeometry, TorusGeometry,
  LatheGeometry, CapsuleGeometry, IcosahedronGeometry, ExtrudeGeometry, Shape, CatmullRomCurve3, TubeGeometry,
  MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, Points, CanvasTexture, Texture, DataTexture, DataUtils, WebGLRenderTarget, OrthographicCamera, HalfFloatType, RGFormat,
  HemisphereLight, DirectionalLight, PointLight, PMREMGenerator, Fog,
  PCFSoftShadowMap, PCFShadowMap, SRGBColorSpace, NeutralToneMapping, ACESFilmicToneMapping, NoToneMapping,
  BackSide, DoubleSide, FrontSide, AdditiveBlending, NormalBlending, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, MathUtils
} from 'three';
export { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';`;
await build({ stdin: { contents: three, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: 'public/js/vendor/three.min.js', legalComments: 'none', banner: { js: '/* three.js (MIT) https://threejs.org */' } });
await build({ stdin: { contents: "import q from 'qrcode-generator'; export default q;", resolveDir: process.cwd() }, bundle: true, minify: true, format: 'esm', outfile: 'public/js/vendor/qr.min.js', legalComments: 'none', banner: { js: '/* qrcode-generator (MIT) */' } });
