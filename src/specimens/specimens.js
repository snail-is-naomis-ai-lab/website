import { makeDumboOctopus, makeLanternSquid } from "./cephalopods.js";
import { makeCommonOctopus } from "./common-octopus.js";
import { makeChamberedNautilus, makeConeSnail } from "./shelled-specimens.js";
import { makeBlueDragon, makeElegans, makeLeafSheep, makeSeaBunny } from "./soft-bodied-specimens.js";

export const animalModels = {
  "common-octopus": makeCommonOctopus,
  "lantern-squid": makeLanternSquid,
  "dumbo-octopus": makeDumboOctopus,
  "blue-dragon": makeBlueDragon,
  "chambered-nautilus": makeChamberedNautilus,
  "sea-bunny": makeSeaBunny,
  "leaf-sheep": makeLeafSheep,
  "cone-snail": makeConeSnail,
  "elegans": makeElegans,
};
