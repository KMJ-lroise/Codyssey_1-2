import assert from "node:assert/strict";
import { T, disposeScene } from "../src/lib/stage.js";
const scene = new T.Scene();
const face = new T.MeshPhongMaterial(),
  bevel = new T.MeshPhongMaterial();
const texture = new T.Texture();
face.map = bevel.map = texture;
const geometry = new T.BoxGeometry();
scene.add(new T.Mesh(geometry, [face, bevel]), new T.Mesh(geometry, bevel));
const assets = [face, bevel, geometry, texture];
const events = [];
for (const asset of assets)
  asset.addEventListener("dispose", () => events.push(asset));
disposeScene(scene);
for (const asset of assets)
  assert.equal(events.filter((value) => value === asset).length, 1);
