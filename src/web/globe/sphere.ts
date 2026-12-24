const RAD = Math.PI / 180;
const HALF_TURN = 180;

const SHARE = 0.47;
const LEAST_ZOOM = 1;
const MOST_ZOOM = 16;
// why: north stays up, and near the poles that would make the globe whirl around under the finger.
const MOST_LAT = 78;
const LEAST_WIDTH = 0.3;

export type Vector = readonly [number, number, number];

export interface Place {
  lon: number;
  lat: number;
}

// what: the place in the middle of the picture, and how close it is.
export interface Camera extends Place {
  zoom: number;
}

export interface Frame {
  width: number;
  height: number;
}

export interface Spot {
  x: number;
  y: number;
}

const between = (least: number, value: number, most: number) => Math.min(most, Math.max(least, value));

const wrapped = (lon: number) => ((((lon + HALF_TURN) % 360) + 360) % 360) - HALF_TURN;

export const within = ({ lon, lat, zoom }: Camera): Camera => ({
  lon: wrapped(lon),
  lat: between(-MOST_LAT, lat, MOST_LAT),
  zoom: between(LEAST_ZOOM, zoom, MOST_ZOOM),
});

export const radiusIn = ({ width, height }: Frame, zoom: number) => Math.min(width, height) * SHARE * zoom;

export const vectorAt = ({ lon, lat }: Place): Vector => {
  const [a, b] = [lon * RAD, lat * RAD];
  return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
};

export const placeAt = ([x, y, z]: Vector): Place => ({
  lon: Math.atan2(y, x) / RAD,
  lat: Math.atan2(z, Math.hypot(x, y)) / RAD,
});

const dot = (one: Vector, other: Vector) => one[0] * other[0] + one[1] * other[1] + one[2] * other[2];

export const angleBetween = (one: Place, other: Place) =>
  Math.acos(between(-1, dot(vectorAt(one), vectorAt(other)), 1));

// what: which way is right, up and towards the eye, once the globe is turned to the camera.
export const axesOf = ({ lon, lat }: Place) => {
  const [a, b] = [lon * RAD, lat * RAD];
  const right: Vector = [-Math.sin(a), Math.cos(a), 0];
  const up: Vector = [-Math.sin(b) * Math.cos(a), -Math.sin(b) * Math.sin(a), Math.cos(b)];
  return { right, up, front: vectorAt({ lon, lat }) };
};

export const spotOf = (place: Vector, camera: Camera, frame: Frame) => {
  const { right, up, front } = axesOf(camera);
  const radius = radiusIn(frame, camera.zoom);
  return {
    x: frame.width / 2 + radius * dot(place, right),
    y: frame.height / 2 - radius * dot(place, up),
    isFront: dot(place, front) > 0,
  };
};

export const placeUnder = ({ x, y }: Spot, camera: Camera, frame: Frame): Place | null => {
  const radius = radiusIn(frame, camera.zoom);
  const [u, w] = [(x - frame.width / 2) / radius, (frame.height / 2 - y) / radius];
  const rest = 1 - u * u - w * w;
  if (rest < 0) return null;

  const { right, up, front } = axesOf(camera);
  const f = Math.sqrt(rest);
  const along = (axis: 0 | 1 | 2) => u * right[axis] + w * up[axis] + f * front[axis];
  return placeAt([along(0), along(1), along(2)]);
};

export const pulledBy = (camera: Camera, { x, y }: Spot, frame: Frame): Camera => {
  const degrees = 1 / RAD / radiusIn(frame, camera.zoom);
  const across = degrees / Math.max(LEAST_WIDTH, Math.cos(camera.lat * RAD));
  return within({ ...camera, lon: camera.lon - x * across, lat: camera.lat + y * degrees });
};

export const closer = (camera: Camera, times: number): Camera => within({ ...camera, zoom: camera.zoom * times });
