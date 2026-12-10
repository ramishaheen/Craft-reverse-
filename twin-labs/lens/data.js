// Lens Lab reference data: sensors, camera bodies, lens catalogue per mount, subjects,
// lighting scenes, exposure lists and quick presets. Distances are millimetres.

/** Sensor formats. coc = circle of confusion (mm), h = sensor height (mm), crop = crop factor vs 35 mm. */
export const SENSORS = {
  webcam:       { coc: 0.002,  h: 3.6,  crop: 9.6 },
  phone:        { coc: 0.002,  h: 7.3,  crop: 6.1 },
  ff:           { coc: 0.029,  h: 24,   crop: 1 },
  apsc:         { coc: 0.019,  h: 15.6, crop: 1.52 },
  'apsc-canon': { coc: 0.018,  h: 14.9, crop: 1.6 },
  '1in':        { coc: 0.011,  h: 8.8,  crop: 2.7 },
  '1/1.1in':    { coc: 0.0097, h: 10.2, crop: 3 },
  '1/1.3in':    { coc: 0.008,  h: 7.2,  crop: 3.6 },
  '1/1.5in':    { coc: 0.0073, h: 6.4,  crop: 4 },
  '1/2in':      { coc: 0.0054, h: 4.8,  crop: 5.4 },
  mft:          { coc: 0.015,  h: 13,   crop: 2 },
  '6x6':        { coc: 0.02,   h: 60,   crop: 0.55 },
  '6x7':        { coc: 0.025,  h: 70,   crop: 0.47 },
};
export const SENSOR_ORDER = [...Object.keys(SENSORS), 'custom'];

/** Custom sensor: CoC from the diagonal (d/1500) and crop against the 43.27 mm full-frame diagonal. */
export function customSensor(w, hgt) {
  const d = Math.hypot(Math.max(0.1, w), Math.max(0.1, hgt));
  return { coc: d / 1500, h: Math.max(0.1, hgt), crop: 43.27 / d };
}

export const BRANDS = ['Panasonic', 'Sony', 'Canon', 'Nikon', 'DJI', 'Insta360'];

// [id, brand, model, sensor, mounts (space separated; empty = built-in lens)]
const CAMERA_ROWS = [
["pana-s1ii","Panasonic","Lumix S1 II","ff","L"],
["pana-s1rii","Panasonic","Lumix S1R II","ff","L"],
["pana-s1h","Panasonic","Lumix S1H","ff","L"],
["pana-s5ii","Panasonic","Lumix S5 II","ff","L"],
["pana-s5iix","Panasonic","Lumix S5 IIX","ff","L"],
["pana-s5","Panasonic","Lumix S5","ff","L"],
["pana-s9","Panasonic","Lumix S9","ff","L"],
["pana-gh7","Panasonic","Lumix GH7","mft","MFT"],
["pana-gh6","Panasonic","Lumix GH6","mft","MFT"],
["pana-g9ii","Panasonic","Lumix G9 II","mft","MFT"],
["sony-a1ii","Sony","Alpha 1 II","ff","E"],
["sony-a9iii","Sony","Alpha 9 III","ff","E"],
["sony-a7rv","Sony","Alpha 7R V","ff","E"],
["sony-a7iv","Sony","Alpha 7 IV","ff","E"],
["sony-a7siii","Sony","Alpha 7S III","ff","E"],
["sony-a7cii","Sony","Alpha 7C II","ff","E"],
["sony-fx3","Sony","FX3","ff","E"],
["sony-zve1","Sony","ZV-E1","ff","E"],
["sony-a6700","Sony","Alpha 6700","apsc","E-APSC E"],
["sony-fx30","Sony","FX30","apsc","E-APSC E"],
["sony-zve10ii","Sony","ZV-E10 II","apsc","E-APSC E"],
["canon-r1","Canon","EOS R1","ff","RF"],
["canon-r3","Canon","EOS R3","ff","RF"],
["canon-r5ii","Canon","EOS R5 Mark II","ff","RF"],
["canon-r6ii","Canon","EOS R6 Mark II","ff","RF"],
["canon-r8","Canon","EOS R8","ff","RF"],
["canon-r7","Canon","EOS R7","apsc-canon","RF-S RF"],
["canon-r10","Canon","EOS R10","apsc-canon","RF-S RF"],
["canon-r50","Canon","EOS R50","apsc-canon","RF-S RF"],
["nikon-z9","Nikon","Z9","ff","Z"],
["nikon-z8","Nikon","Z8","ff","Z"],
["nikon-z6iii","Nikon","Z6III","ff","Z"],
["nikon-zf","Nikon","Zf","ff","Z"],
["nikon-z5ii","Nikon","Z5II","ff","Z"],
["nikon-z50ii","Nikon","Z50II","apsc","Z-DX Z"],
["nikon-zfc","Nikon","Zfc","apsc","Z-DX Z"],
["dji-pocket3","DJI","Osmo Pocket 3","1in",""],
["dji-action5","DJI","Osmo Action 5 Pro","1/1.3in",""],
["dji-action4","DJI","Osmo Action 4","1/1.3in",""],
["dji-nano","DJI","Osmo Nano","1/1.3in",""],
["dji-osmo360","DJI","Osmo 360","1in",""],
["dji-avata360","DJI","Avata 360","1/1.1in",""],
["dji-avata2","DJI","Avata 2","1/1.3in",""],
["dji-neo","DJI","Neo","1/2in",""],
["dji-mini4pro","DJI","Mini 4 Pro","1/1.3in",""],
["dji-mini5pro","DJI","Mini 5 Pro","1in",""],
["dji-air3s","DJI","Air 3S","1in",""],
["dji-mavic4pro","DJI","Mavic 4 Pro","mft",""],
["dji-mavic3pro","DJI","Mavic 3 Pro","mft",""],
["insta-x6","Insta360","X6","1/1.1in",""],
["insta-x5","Insta360","X5","1/1.3in",""],
["insta-x4","Insta360","X4","1/2in",""],
["insta-x3","Insta360","X3","1/2in",""]
];
export const CAMERAS = CAMERA_ROWS.map(([id, brand, model, sensor, mounts]) => ({ id, brand, model, sensor, mounts: mounts ? mounts.split(' ') : [] }));

// Interchangeable lenses per mount: [maker, name, minFocal, maxFocal, widest aperture, aperture at tele end]
const MOUNT_LENSES = {
"L": [
  ["Panasonic","Lumix S PRO 24-70mm F2.8",24,70,2.8],
  ["Panasonic","Lumix S PRO 70-200mm F2.8 O.I.S.",70,200,2.8],
  ["Panasonic","Lumix S PRO 16-35mm F4",16,35,4],
  ["Panasonic","Lumix S 24-105mm F4 Macro O.I.S.",24,105,4],
  ["Panasonic","Lumix S 20-60mm F3.5-5.6",20,60,3.5,5.6],
  ["Panasonic","Lumix S 14-28mm F4-5.6 Macro",14,28,4,5.6],
  ["Panasonic","Lumix S 18-40mm F4.5-6.3",18,40,4.5,6.3],
  ["Panasonic","Lumix S 28-200mm F4-7.1 Macro O.I.S.",28,200,4,7.1],
  ["Panasonic","Lumix S 70-300mm F4.5-5.6 Macro O.I.S.",70,300,4.5,5.6],
  ["Panasonic","Lumix S PRO 50mm F1.4",50,50,1.4],
  ["Panasonic","Lumix S 18mm F1.8",18,18,1.8],
  ["Panasonic","Lumix S 24mm F1.8",24,24,1.8],
  ["Panasonic","Lumix S 35mm F1.8",35,35,1.8],
  ["Panasonic","Lumix S 50mm F1.8",50,50,1.8],
  ["Panasonic","Lumix S 85mm F1.8",85,85,1.8],
  ["Panasonic","Lumix S 100mm F2.8 Macro",100,100,2.8],
  ["Sigma","24-70mm F2.8 DG DN II Art",24,70,2.8],
  ["Sigma","28-45mm F1.8 DG DN Art",28,45,1.8],
  ["Sigma","28-70mm F2.8 DG DN Contemporary",28,70,2.8],
  ["Sigma","14-24mm F2.8 DG DN Art",14,24,2.8],
  ["Sigma","70-200mm F2.8 DG DN OS Sports",70,200,2.8],
  ["Sigma","100-400mm F5-6.3 DG DN OS Contemporary",100,400,5,6.3],
  ["Sigma","35mm F1.4 DG DN Art",35,35,1.4],
  ["Sigma","50mm F1.2 DG DN Art",50,50,1.2],
  ["Sigma","85mm F1.4 DG DN Art",85,85,1.4]],
"MFT": [
  ["Panasonic","Leica DG Vario-Elmarit 12-60mm F2.8-4",12,60,2.8,4],
  ["Panasonic","Lumix G X Vario 12-35mm F2.8 II",12,35,2.8],
  ["Panasonic","Lumix G X Vario 35-100mm F2.8 II",35,100,2.8],
  ["Panasonic","Lumix G Vario 12-60mm F3.5-5.6",12,60,3.5,5.6],
  ["Panasonic","Leica DG Vario-Summilux 10-25mm F1.7",10,25,1.7],
  ["Panasonic","Leica DG Vario-Elmar 100-400mm F4-6.3 II",100,400,4,6.3],
  ["Panasonic","Leica DG Summilux 25mm F1.4 II",25,25,1.4],
  ["Panasonic","Lumix G 42.5mm F1.7",42.5,42.5,1.7]],
"E": [
  ["Sony","FE 24-70mm F2.8 GM II",24,70,2.8],
  ["Sony","FE 16-35mm F2.8 GM II",16,35,2.8],
  ["Sony","FE 70-200mm F2.8 GM OSS II",70,200,2.8],
  ["Sony","FE 24-50mm F2.8 G",24,50,2.8],
  ["Sony","FE 16-25mm F2.8 G",16,25,2.8],
  ["Sony","FE 20-70mm F4 G",20,70,4],
  ["Sony","FE 24-105mm F4 G OSS",24,105,4],
  ["Sony","FE 70-200mm F4 Macro G OSS II",70,200,4],
  ["Sony","FE 28-70mm F3.5-5.6 OSS",28,70,3.5,5.6],
  ["Sony","FE 100-400mm F4.5-5.6 GM OSS",100,400,4.5,5.6],
  ["Sony","FE 24mm F1.4 GM",24,24,1.4],
  ["Sony","FE 35mm F1.4 GM",35,35,1.4],
  ["Sony","FE 50mm F1.2 GM",50,50,1.2],
  ["Sony","FE 50mm F1.4 GM",50,50,1.4],
  ["Sony","FE 50mm F1.8",50,50,1.8],
  ["Sony","FE 85mm F1.4 GM II",85,85,1.4],
  ["Sony","FE 90mm F2.8 Macro G OSS",90,90,2.8],
  ["Sony","FE 135mm F1.8 GM",135,135,1.8],
  ["Sigma","24-70mm F2.8 DG DN II Art",24,70,2.8],
  ["Sigma","28-45mm F1.8 DG DN Art",28,45,1.8],
  ["Sigma","28-70mm F2.8 DG DN Contemporary",28,70,2.8],
  ["Sigma","70-200mm F2.8 DG DN OS Sports",70,200,2.8],
  ["Sigma","35mm F1.4 DG DN Art",35,35,1.4],
  ["Sigma","50mm F1.2 DG DN Art",50,50,1.2],
  ["Sigma","85mm F1.4 DG DN Art",85,85,1.4],
  ["Tamron","28-75mm F/2.8 Di III VXD G2",28,75,2.8],
  ["Tamron","17-28mm F/2.8 Di III RXD",17,28,2.8],
  ["Tamron","70-180mm F/2.8 Di III VXD G2",70,180,2.8],
  ["Tamron","35-150mm F/2-2.8 Di III VXD",35,150,2,2.8],
  ["Tamron","28-200mm F/2.8-5.6 Di III RXD",28,200,2.8,5.6],
  ["Tamron","50-400mm F/4.5-6.3 Di III VC VXD",50,400,4.5,6.3]],
"E-APSC": [
  ["Sony","E 16-55mm F2.8 G",16,55,2.8],
  ["Sony","E PZ 16-50mm F3.5-5.6 OSS II",16,50,3.5,5.6],
  ["Sony","E 18-135mm F3.5-5.6 OSS",18,135,3.5,5.6],
  ["Sony","E 70-350mm F4.5-6.3 G OSS",70,350,4.5,6.3],
  ["Sigma","18-50mm F2.8 DC DN Contemporary",18,50,2.8],
  ["Sigma","16mm F1.4 DC DN Contemporary",16,16,1.4],
  ["Sigma","30mm F1.4 DC DN Contemporary",30,30,1.4],
  ["Sigma","56mm F1.4 DC DN Contemporary",56,56,1.4],
  ["Tamron","17-70mm F/2.8 Di III-A VC RXD",17,70,2.8]],
"RF": [
  ["Canon","RF 24-70mm F2.8 L IS USM",24,70,2.8],
  ["Canon","RF 28-70mm F2 L USM",28,70,2],
  ["Canon","RF 24-105mm F2.8 L IS USM Z",24,105,2.8],
  ["Canon","RF 15-35mm F2.8 L IS USM",15,35,2.8],
  ["Canon","RF 70-200mm F2.8 L IS USM Z",70,200,2.8],
  ["Canon","RF 24-105mm F4 L IS USM",24,105,4],
  ["Canon","RF 10-20mm F4 L IS STM",10,20,4],
  ["Canon","RF 28-70mm F2.8 IS STM",28,70,2.8],
  ["Canon","RF 24-105mm F4-7.1 IS STM",24,105,4,7.1],
  ["Canon","RF 24-240mm F4-6.3 IS USM",24,240,4,6.3],
  ["Canon","RF 100-500mm F4.5-7.1 L IS USM",100,500,4.5,7.1],
  ["Canon","RF 24mm F1.4 L VCM",24,24,1.4],
  ["Canon","RF 35mm F1.4 L VCM",35,35,1.4],
  ["Canon","RF 35mm F1.8 Macro IS STM",35,35,1.8],
  ["Canon","RF 50mm F1.2 L USM",50,50,1.2],
  ["Canon","RF 50mm F1.4 L VCM",50,50,1.4],
  ["Canon","RF 50mm F1.8 STM",50,50,1.8],
  ["Canon","RF 85mm F1.2 L USM",85,85,1.2],
  ["Canon","RF 85mm F2 Macro IS STM",85,85,2],
  ["Canon","RF 100mm F2.8 L Macro IS USM",100,100,2.8],
  ["Canon","RF 135mm F1.8 L IS USM",135,135,1.8]],
"RF-S": [
  ["Canon","RF-S 18-45mm F4.5-6.3 IS STM",18,45,4.5,6.3],
  ["Canon","RF-S 18-150mm F3.5-6.3 IS STM",18,150,3.5,6.3],
  ["Canon","RF-S 10-18mm F4.5-6.3 IS STM",10,18,4.5,6.3],
  ["Canon","RF-S 55-210mm F5-7.1 IS STM",55,210,5,7.1],
  ["Sigma","18-50mm F2.8 DC DN Contemporary",18,50,2.8]],
"Z": [
  ["Nikon","Nikkor Z 24-70mm f/2.8 S",24,70,2.8],
  ["Nikon","Nikkor Z 14-24mm f/2.8 S",14,24,2.8],
  ["Nikon","Nikkor Z 70-200mm f/2.8 VR S",70,200,2.8],
  ["Nikon","Nikkor Z 28-75mm f/2.8",28,75,2.8],
  ["Nikon","Nikkor Z 24-70mm f/4 S",24,70,4],
  ["Nikon","Nikkor Z 24-120mm f/4 S",24,120,4],
  ["Nikon","Nikkor Z 24-200mm f/4-6.3 VR",24,200,4,6.3],
  ["Nikon","Nikkor Z 28-400mm f/4-8 VR",28,400,4,8],
  ["Nikon","Nikkor Z 100-400mm f/4.5-5.6 VR S",100,400,4.5,5.6],
  ["Nikon","Nikkor Z 35mm f/1.4",35,35,1.4],
  ["Nikon","Nikkor Z 35mm f/1.8 S",35,35,1.8],
  ["Nikon","Nikkor Z 40mm f/2",40,40,2],
  ["Nikon","Nikkor Z 50mm f/1.2 S",50,50,1.2],
  ["Nikon","Nikkor Z 50mm f/1.8 S",50,50,1.8],
  ["Nikon","Nikkor Z 85mm f/1.2 S",85,85,1.2],
  ["Nikon","Nikkor Z 85mm f/1.8 S",85,85,1.8],
  ["Nikon","Nikkor Z MC 105mm f/2.8 VR S",105,105,2.8],
  ["Nikon","Nikkor Z 135mm f/1.8 S Plena",135,135,1.8],
  ["Tamron","28-75mm F/2.8 Di III VXD G2",28,75,2.8],
  ["Tamron","35-150mm F/2-2.8 Di III VXD",35,150,2,2.8],
  ["Tamron","70-180mm F/2.8 Di III VXD G2",70,180,2.8]],
"Z-DX": [
  ["Nikon","Nikkor Z DX 16-50mm f/3.5-6.3 VR",16,50,3.5,6.3],
  ["Nikon","Nikkor Z DX 18-140mm f/3.5-6.3 VR",18,140,3.5,6.3],
  ["Nikon","Nikkor Z DX 50-250mm f/4.5-6.3 VR",50,250,4.5,6.3],
  ["Nikon","Nikkor Z DX 12-28mm f/3.5-5.6 PZ VR",12,28,3.5,5.6],
  ["Nikon","Nikkor Z DX 24mm f/1.7",24,24,1.7],
  ["Sigma","18-50mm F2.8 DC DN Contemporary",18,50,2.8]],

};

// Built-in lenses: [label, 35mm-equivalent focal, aperture, sensor, aperture is fixed]
const BUILT_IN = {
  'dji-pocket3':   [['DJI', '20 mm equiv. · f/2.0', 20, 2, '1in', 1]],
  'dji-action5':   [['DJI', '155° wide · ~12 mm equiv. · f/2.8', 12, 2.8, '1/1.3in', 1]],
  'dji-action4':   [['DJI', '155° wide · ~12 mm equiv. · f/2.8', 12, 2.8, '1/1.3in', 1]],
  'dji-nano':      [['DJI', '143° wide · ~14 mm equiv. · f/2.8', 14, 2.8, '1/1.3in', 1]],
  'dji-osmo360':   [['DJI', '360° · ~8 mm equiv. · f/1.9', 7.8, 1.9, '1in', 1]],
  'dji-avata360':  [['DJI', '360° · ~8 mm equiv. · f/1.9', 7.8, 1.9, '1/1.1in', 1]],
  'dji-avata2':    [['DJI', '155° wide · ~12 mm equiv. · f/2.8', 12, 2.8, '1/1.3in', 1]],
  'dji-neo':       [['DJI', '117° wide · ~15 mm equiv. · f/2.8', 15, 2.8, '1/2in', 1]],
  'dji-mini4pro':  [['DJI', '24 mm equiv. · f/1.7', 24, 1.7, '1/1.3in', 1]],
  'dji-mini5pro':  [['DJI', '24 mm equiv. · f/1.8', 24, 1.8, '1in', 1]],
  'dji-air3s':     [['DJI', 'Wide camera · 24 mm equiv. · f/1.8 · 1"', 24, 1.8, '1in', 1],
                    ['DJI', 'Medium tele · 70 mm equiv. · f/2.8 · 1/1.3"', 70, 2.8, '1/1.3in', 1]],
  'dji-mavic4pro': [['Hasselblad', 'Main camera · 28 mm equiv. · f/2.0–11 · 4/3', 28, 2, 'mft', 0],
                    ['DJI', 'Medium tele · 70 mm equiv. · f/2.8 · 1/1.3"', 70, 2.8, '1/1.3in', 1],
                    ['DJI', 'Tele · 168 mm equiv. · f/2.8 · 1/1.5"', 168, 2.8, '1/1.5in', 1]],
  'dji-mavic3pro': [['Hasselblad', 'Main camera · 24 mm equiv. · f/2.8–11 · 4/3', 24, 2.8, 'mft', 0],
                    ['DJI', 'Medium tele · 70 mm equiv. · f/2.8 · 1/1.3"', 70, 2.8, '1/1.3in', 1],
                    ['DJI', 'Tele · 166 mm equiv. · f/3.4 · 1/2"', 166, 3.4, '1/2in', 1]],
  'insta-x6':      [['Insta360', '360° · ~7.8 mm equiv. · f/2.0', 7.78, 2, '1/1.1in', 1]],
  'insta-x5':      [['Insta360', '360° · ~6.7 mm equiv. · f/2.0', 6.7, 2, '1/1.3in', 1]],
  'insta-x4':      [['Insta360', '360° · ~6.7 mm equiv. · f/1.9', 6.7, 1.9, '1/2in', 1]],
  'insta-x3':      [['Insta360', '360° · ~6.7 mm equiv. · f/1.9', 6.7, 1.9, '1/2in', 1]],
};

const lensObj = (mount, [maker, name, min, max, wide, tele]) => ({
  id: `${mount}|${maker}|${name}`, maker, name, min, max, wide, tele: tele ?? wide,
});

/** Lenses that fit a camera (built-in lenses for fixed-lens cameras). */
export function lensesFor(cam) {
  if (!cam) return [];
  if (BUILT_IN[cam.id]) {
    return BUILT_IN[cam.id].map(([maker, name, eq, ap, sensor, fixed]) => {
      // Real focal length from the 35 mm equivalent, one decimal.
      const f = Math.round((eq / SENSORS[sensor].crop) * 10) / 10;
      return { id: `${cam.id}|${name}`, maker, name, min: f, max: f, wide: ap, tele: ap, sensor, fixedAperture: !!fixed, builtIn: true };
    });
  }
  return cam.mounts.flatMap(m => (MOUNT_LENSES[m] || []).map(row => lensObj(m, row)));
}
export const isFixedLensCamera = cam => !!(cam && BUILT_IN[cam.id]);

/** Widest aperture a zoom reaches at focal length f (linear between the ends, one decimal). */
export function widestAt(lens, f) {
  if (lens.max === lens.min) return lens.wide;
  const t = Math.min(1, Math.max(0, (f - lens.min) / (lens.max - lens.min)));
  return Math.round((lens.wide + (lens.tele - lens.wide) * t) * 10) / 10;
}

/** Log picture profiles a body offers: [name, minimum ISO]. */
export function logProfiles(cam) {
  if (!cam) return [['Log', 400]];
  const id = cam.id;
  switch (cam.brand) {
    case 'Panasonic': return [['V-Log', cam.sensor === 'mft' ? 500 : 640]];
    case 'Sony': {
      const iso = ['sony-fx3', 'sony-a7siii', 'sony-fx30', 'sony-zve1'].includes(id) ? 640 : 800;
      return [['S-Log3', iso], ['S-Log2', iso]];
    }
    case 'Canon': return ['canon-r5ii', 'canon-r1'].includes(id) ? [['C-Log3', 800], ['C-Log2', 800]] : [['C-Log3', 800]];
    case 'Nikon': return id === 'nikon-zfc' ? [] : [['N-Log', 800]];
    case 'DJI':
      if (id === 'dji-neo') return [];
      return id === 'dji-mavic4pro' || id === 'dji-mavic3pro' ? [['D-Log', 100], ['D-Log M', 100]] : [['D-Log M', 100]];
    case 'Insta360': return [[id === 'insta-x3' ? 'Log' : 'I-Log', 100]];
  }
  return [];
}

/** Subjects with their real height (mm). pose = how the photographer holds the camera for them. */
export const SUBJECTS = {
  human:     { h: 1828.8, pose: 'stand' },
  desk:      { h: 1371.6, pose: 'stand' },
  smallDog:  { h: 508,    pose: 'prone' },
  mediumDog: { h: 762,    pose: 'kneel' },
  largeDog:  { h: 1016,   pose: 'kneel' },
};

/** Farthest distance the side diagram shows (also the cap for near/far values). */
export const SCENE_MAX = 9144;
export const DIST_MIN = 254;
export const DIST_MAX = 10160;

/** Quick presets: focal (mm), aperture, distance (mm), sensor. */
export const PRESETS = [
  { name: 'Webcam',       f: 3.6, n: 2.8, d: 36 * 25.4,  sensor: 'webcam' },
  { name: 'Smartphone',   f: 4.3, n: 2,   d: 36 * 25.4,  sensor: 'phone' },
  { name: 'APS-C - 35mm', f: 35,  n: 1.8, d: 72 * 25.4, sensor: 'apsc' },
  { name: 'FF - 28mm',    f: 28,  n: 1.4, d: 48 * 25.4, sensor: 'ff' },
  { name: 'FF - 35mm',    f: 35,  n: 1.4, d: 60 * 25.4, sensor: 'ff' },
  { name: 'FF - 50mm',    f: 50,  n: 1.8, d: 72 * 25.4, sensor: 'ff' },
  { name: 'FF - 70mm',    f: 70,  n: 2.8, d: 96 * 25.4, sensor: 'ff' },
  { name: '6x6 - 80mm',   f: 80,  n: 2.8, d: 90 * 25.4, sensor: '6x6' },
  { name: '6x7 - 80mm',   f: 80,  n: 2.8, d: 80 * 25.4, sensor: '6x7' },
];

export const FOCAL_TICKS = [14, 28, 35, 50, 70, 85, 100, 135, 155, 200];
export const APERTURE_TICKS = [0.8, 1.4, 1.8, 2.8, 4, 5.6, 8, 11, 16, 22];

/**
 * Lighting scenes. ev = scene brightness at ISO 100, k = colour temperature.
 * Each has its own palette for the monitor preview (sky, ground, distant hills, the
 * background row — trees outdoors, a curtain indoors — and the string lights).
 */
const outdoor = p => ({
  indoor: false, sky: ['#6f9fd8', '#d9e6f0'], ground: ['#76955a', '#4b6636'], hills: '#8ea4ab',
  rows: ['#3e6a3c', '#4a7a44', '#588a4e'], trunk: '#5a4430', leaves: ['#2e5928', '#3b6f33'],
  lights: ['#ffe0a6'], glow: 0.3, ...p,
});
export const SCENES = [
  { id: 'summer',   ev: 15, k: 5500, pal: outdoor({ sky: ['#5a91d8', '#cde1f3'] }) },
  { id: 'spring',   ev: 14, k: 5600, pal: outdoor({ sky: ['#84b0e2', '#dceaf4'], ground: ['#8ab463', '#5a8240'], rows: ['#eaa8c4', '#6c9b54', '#f3c4d6'], leaves: ['#5c9845', '#e6a3bf'] }) },
  { id: 'autumn',   ev: 13, k: 5000, pal: outdoor({ sky: ['#88a8c9', '#e8dcc8'], ground: ['#9e874c', '#6b572d'], hills: '#9a8d78', rows: ['#c8602b', '#d8992a', '#a6412a'], leaves: ['#c2532a', '#d8952b'] }) },
  { id: 'winter',   ev: 15, k: 6800, pal: outdoor({ sky: ['#a6c0dc', '#eef3f8'], ground: ['#f3f5f8', '#d5dce5'], hills: '#e1e8ee', rows: ['#5e7366', '#e7edf1', '#6c8072'], trunk: '#493c32', leaves: ['#54685a', '#dde5ea'] }) },
  { id: 'overcast', ev: 12, k: 6500, pal: outdoor({ sky: ['#a5abb2', '#d4d7da'], ground: ['#6e8457', '#495c38'], hills: '#8e999b' }) },
  { id: 'golden',   ev: 11, k: 3500, pal: outdoor({ sky: ['#8ea5ca', '#f5d0a2'], ground: ['#7e9354', '#4c5e32'], glow: 0.55 }) },
  { id: 'blue',     ev: 7,  k: 9000, pal: outdoor({ sky: ['#1e3b78', '#6985b8'], ground: ['#2b3a2f', '#17211a'], hills: '#33456a', rows: ['#1c2c23', '#23372b', '#192920'], trunk: '#1b1611', leaves: ['#19291d', '#213426'], glow: 1 }) },
  { id: 'night',    ev: 4,  k: 3000, pal: outdoor({ sky: ['#070b1c', '#1b2137'], ground: ['#191e19', '#0b0e0b'], hills: '#141929', rows: ['#101913', '#152019', '#0e1611'], trunk: '#110d09', leaves: ['#0e1911', '#132116'], glow: 1 }) },
  { id: 'hall',     ev: 7,  k: 3200, pal: { indoor: true, sky: ['#6a5343', '#a7866a'], ground: ['#89694b', '#59412f'], hills: '#000', rows: ['#7a1e2b', '#8e2935', '#6a1723'], trunk: '#000', leaves: ['#d8c8a7', '#eee2c7'], lights: ['#ffe0a6'], glow: 1 } },
  { id: 'disco',    ev: 5,  k: 4000, pal: { indoor: true, sky: ['#191425', '#322549'], ground: ['#29212f', '#140f17'], hills: '#000', rows: ['#231938', '#2d2046', '#1d152f'], trunk: '#000', leaves: ['#b7a5d8', '#d7cbee'], lights: ['#ff4ed8', '#40e1ff', '#7cff69', '#ffd24c', '#a36aff'], glow: 1 } },
];

/** Photo shutter speeds (seconds) and ISO steps. */
export const SHUTTERS = [1 / 8000, 1 / 4000, 1 / 2000, 1 / 1000, 1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 30, 1 / 15, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4, 8, 15, 30];
export const ISOS = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200];
export const WB_MODES = ['auto', 'daylight', 'cloudy', 'tungsten', 'kelvin'];

/** Video standards: mains frequency, frame rates and the shutter speeds offered. */
export const VIDEO = {
  PAL:  { hz: 50, fps: [25, 50, 100], shutters: [1 / 25, 1 / 50, 1 / 100, 1 / 200, 1 / 400, 1 / 800, 1 / 1600, 1 / 3200, 1 / 6400] },
  NTSC: { hz: 60, fps: [24, 30, 60, 120], shutters: [1 / 24, 1 / 30, 1 / 48, 1 / 60, 1 / 120, 1 / 250, 1 / 500, 1 / 1000, 1 / 2000, 1 / 4000, 1 / 8000] },
};

/** Neutral-density filters with their light loss in stops; 'vnd' is variable (1–9 stops). */
export const ND = [
  ['none', 0], ['ND2', 1], ['ND4', 2], ['ND8', 3], ['ND16', 4], ['ND32', 5], ['ND64', 6], ['ND128', 7],
  ['ND256', 8], ['ND400', 8.6], ['ND500', 9], ['ND1000', 10], ['ND2000', 11], ['ND4000', 12],
  ['ND32000', 15], ['ND64000', 16], ['vnd', 0],
].map(([id, stops]) => ({ id, stops }));
export const CPL_LOSS = 1.5;
