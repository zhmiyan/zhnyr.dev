import assert from "node:assert/strict";
import test from "node:test";
import {makeKeeper} from "../client/models.js";
import {classes} from "../game/loadout.js";
test("a reused crew model changes uniform and only keeps its current accessory",()=>{
 const k=makeKeeper();
 assert.equal(typeof k.dress,"function");
 for(const role of ["pip","nox","keeper","courier","bellguard","pip"]){
   const uniform=classes[role]; k.dress(uniform);
   assert.equal(k.coat.material.color.getHex(),uniform.color);
   assert.deepEqual(Object.keys(k.hats).filter(id=>k.hats[id].visible),uniform.costume?[uniform.costume]:[]);
 }
});
