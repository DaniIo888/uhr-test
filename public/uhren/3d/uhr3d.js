// Zeigt eine 3D-Uhr mit echter Uhrzeit. Wird erst geladen, wenn jemand eine 3D-Uhr auswählt.
import { ACESFilmicToneMapping, Box3, GLTFLoader, PerspectiveCamera, PMREMGenerator, RoomEnvironment, Scene, Vector3, WebGLRenderer } from "./three.js";

let renderer, umgebung;   // ein Renderer für alle 3D-Uhren, Browser erlauben nur wenige
export async function lade3d(name){
  if (!renderer) {
    renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.toneMapping = ACESFilmicToneMapping;
    const beleuchte = () => { umgebung = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; };
    beleuchte(); renderer.domElement.addEventListener("webglcontextrestored", beleuchte);      // ein Handy kann der Seite die Grafik kurz wegnehmen
  }
  const uhr = (await new GLTFLoader().loadAsync(new URL(`./${name}.glb`, import.meta.url).href)).scene;
  const szene = new Scene(); szene.add(uhr);
  const kasten = new Box3().setFromObject(uhr), mitte = kasten.getCenter(new Vector3()), mass = kasten.getSize(new Vector3());
  const kamera = new PerspectiveCamera(25, 1, .01, 100);
  const [stunde, minute, sekunde] = ["hour", "minute", "second"].map(z => uhr.getObjectByName("hand_" + z));
  const ruhig = matchMedia("(prefers-reduced-motion:reduce)");

  return {
    canvas: renderer.domElement,
    stellen(zeit){
      const leinwand = renderer.domElement, b = leinwand.clientWidth, h = leinwand.clientHeight;
      if (!b || !h) return;
      const dichte = Math.min(devicePixelRatio, 2);
      if (renderer.getPixelRatio() !== dichte) renderer.setPixelRatio(dichte);
      if (leinwand.width !== Math.floor(b*dichte) || leinwand.height !== Math.floor(h*dichte)) renderer.setSize(b, h, false);
      // Abstand so, dass die ganze Uhr ins Bild passt; die Kamera schwenkt leicht hin und her
      const tan = Math.tan(kamera.fov * Math.PI / 360);
      const abstand = Math.max(mass.y, mass.x * h / b) / 2 / tan * 1.1 + mass.z / 2;
      const w = ruhig.matches ? .25 : Math.sin(zeit / 4000) * .4;
      kamera.aspect = b / h; kamera.updateProjectionMatrix();
      kamera.position.set(mitte.x + Math.sin(w)*abstand, mitte.y + abstand*.06, mitte.z + Math.cos(w)*abstand);
      kamera.lookAt(mitte);
      const s = zeit.getSeconds(), m = zeit.getMinutes() + s/60, std = zeit.getHours()%12 + m/60;
      stunde.rotation.z = -Math.PI*2 * std/12;
      minute.rotation.z = -Math.PI*2 * m/60;
      if (sekunde) sekunde.rotation.z = -Math.PI*2 * s/60;
      szene.environment = umgebung; renderer.render(szene, kamera);
    },
    weg(){
      uhr.traverse(o => {
        o.geometry?.dispose();
        for (const mat of [o.material].flat()) if (mat) {
          for (const wert of Object.values(mat)) if (wert?.isTexture) wert.dispose();
          mat.dispose();
        }
      });
    }
  };
}
