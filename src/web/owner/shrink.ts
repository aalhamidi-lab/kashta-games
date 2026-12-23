const LONGEST_SIDE = 1400;
const QUALITY = 0.84;

const toFile = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      blob => (blob === null ? reject(new Error("the picture could not be drawn")) : resolve(blob)),
      "image/jpeg",
      QUALITY
    );
  });

// why: a phone's photo is several megabytes and carries the place it was taken, and every player downloads it.
export const shrink = async (file: Blob) => {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const brush = canvas.getContext("2d");
  if (brush === null) throw new Error("this browser cannot draw");

  brush.fillStyle = "#fff";
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return toFile(canvas);
};
