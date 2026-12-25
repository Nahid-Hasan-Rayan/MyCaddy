// NHR - Nahid Hasan Rayan
// camera.ts: one photo of a paper scorecard from the camera or the phone's own picker; copies are deleted once it has been read
import { Platform } from "react-native";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import { bytes } from "../brain/model";
import type { Camera, Photo } from "../ports";

// NHR: the longest side of the photo on the screen, and of the part that is read
const SHOWN = 1600;
const READ = 1000;

// NHR: only the app's own copies are deleted, never a picture in the golfer's gallery
const drop = (uri: string) => {
  if (Platform.OS === "web" || !/\/cache\/|\/Caches\//.test(uri)) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {}
};

async function photo(from: { uri: string; width: number; height: number }): Promise<Photo> {
  // NHR: drawing it again turns it the right way up and leaves out the place and time the camera wrote into the file
  const wide = from.width >= from.height;
  const long = Math.min(SHOWN, Math.max(from.width, from.height, 1));
  const shown = await (await ImageManipulator.manipulate(from.uri).resize(wide ? { width: long } : { height: long }).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.92 });
  drop(from.uri);
  return {
    uri: shown.uri,
    width: shown.width,
    height: shown.height,
    async jpeg(part) {
      const k = Math.min(1, READ / Math.max(part.width, part.height));
      const cut = await (await ImageManipulator.manipulate(shown.uri).crop(part).resize({ width: Math.round(part.width * k) }).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.95, base64: true });
      drop(cut.uri);
      if (!cut.base64) throw new Error("no picture");
      return bytes(cut.base64.slice(cut.base64.indexOf(",") + 1).replace(/\s/g, ""));
    },
    done: () => drop(shown.uri),
  };
}

const open = async (r: Picker.ImagePickerResult) => (r.canceled || !r.assets[0] ? null : photo(r.assets[0]));

// NHR: camera
export const camera: Camera = {
  async take() {
    if (!(await Picker.requestCameraPermissionsAsync()).granted) return "denied";
    return open(await Picker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.95, exif: false }));
  },
  // NHR: the phone's own picker hands over the one chosen picture, so the app needs no access to the gallery
  async pick() {
    return open(await Picker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.95, exif: false }));
  },
};
