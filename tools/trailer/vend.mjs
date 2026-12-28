import { createRequire } from 'module'; const { build } = createRequire(import.meta.url)('esbuild');
const three = `export {
  Scene, PerspectiveCamera, WebGLRenderer, Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, Object3D, Group, Mesh,
  InstancedMesh, InstancedBufferAttribute, DynamicDrawUsage, BufferGeometry, BufferAttribute, Float32BufferAttribute,
  SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, CircleGeometry, RingGeometry, TorusGeometry,
  TextureLoader, ShapeGeometry, MeshPhysicalMaterial, LatheGeometry, CapsuleGeometry, IcosahedronGeometry, ExtrudeGeometry, Shape, CatmullRomCurve3, TubeGeometry,
  MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, Points, CanvasTexture, Texture, DataTexture, DataUtils, WebGLRenderTarget, DepthTexture, UnsignedIntType, NearestFilter, GLSL3, OrthographicCamera, HalfFloatType, RGFormat,
  HemisphereLight, DirectionalLight, PointLight, PMREMGenerator, Fog,
  PCFSoftShadowMap, PCFShadowMap, SRGBColorSpace, NeutralToneMapping, ACESFilmicToneMapping, NoToneMapping,
  BackSide, DoubleSide, FrontSide, AdditiveBlending, NormalBlending, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping, MathUtils
} from 'three';
export { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';`;

await build({ stdin: { contents: three, resolveDir: import.meta.dirname }, bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: import.meta.dirname + '/three.min.js', legalComments: 'none' });
