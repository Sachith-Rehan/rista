import * as THREE from 'three';
// Photo-studio lighting: tall softboxes give the long highlights you see on real bottles.
export function studioEnvironment(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30), new THREE.MeshBasicMaterial({ color: '#6b7078', side: THREE.BackSide })));
  const box = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(4, 18, -13, 2, 7, 9); box(2, 16, 14, 1, 5, 7); box(12, 12, 0, 17, 2, 4); box(3, 16, -9, 0, -13, 6); box(3, 16, 10, 0, -13, 6); box(16, 5, 0, -15, 6, .15);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .012).texture; p.dispose(); return t;
}
