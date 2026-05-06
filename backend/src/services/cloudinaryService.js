import { v2 as cloudinary } from "cloudinary";
import sharp from "sharp";
import streamifier from "streamifier";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_IMAGE_BYTES =
  Number(process.env.CLOUDINARY_MAX_IMAGE_BYTES) || 10 * 1024 * 1024;
const TARGET_IMAGE_BYTES = MAX_IMAGE_BYTES - 200 * 1024;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const compressLargeImageBuffer = async (buffer) => {
  if (!buffer || buffer.length <= MAX_IMAGE_BYTES) {
    return { buffer, compressed: false };
  }

  let metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch (_error) {
    const err = new Error(
      `Image size ${buffer.length} bytes exceeds Cloudinary limit ${MAX_IMAGE_BYTES} bytes and cannot be processed`
    );
    err.code = "FILE_TOO_LARGE";
    throw err;
  }

  const baseWidth = metadata.width || 2048;
  const baseHeight = metadata.height || 2048;
  const qualityCandidates = [82, 74, 66, 58, 52, 46];
  const scaleCandidates = [1, 0.9, 0.8, 0.7, 0.6];
  let bestBuffer = null;

  for (const quality of qualityCandidates) {
    for (const scale of scaleCandidates) {
      const width = clamp(Math.floor(baseWidth * scale), 640, baseWidth);
      const height = clamp(Math.floor(baseHeight * scale), 640, baseHeight);

      const optimized = await sharp(buffer)
        .rotate()
        .resize({
          width,
          height,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({
          quality,
          mozjpeg: true,
        })
        .toBuffer();

      if (!bestBuffer || optimized.length < bestBuffer.length) {
        bestBuffer = optimized;
      }

      if (optimized.length <= TARGET_IMAGE_BYTES) {
        return { buffer: optimized, compressed: true };
      }
    }
  }

  if (bestBuffer && bestBuffer.length <= MAX_IMAGE_BYTES) {
    return { buffer: bestBuffer, compressed: true };
  }

  const err = new Error(
    `Image remains too large after compression (${bestBuffer?.length || buffer.length} bytes). Maximum is ${MAX_IMAGE_BYTES} bytes`
  );
  err.code = "FILE_TOO_LARGE";
  throw err;
};

export const uploadBufferToCloudinary = (buffer, options = {}) =>
  new Promise(async (resolve, reject) => {
    let finalBuffer = buffer;
    try {
      const optimized = await compressLargeImageBuffer(buffer);
      finalBuffer = optimized.buffer;
      if (optimized.compressed) {
        console.warn(
          `Compressed image before Cloudinary upload: ${buffer.length} -> ${finalBuffer.length} bytes`
        );
      }
    } catch (error) {
      reject(error);
      return;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: "image",
        overwrite: true,
        ...options,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      }
    );

    streamifier.createReadStream(finalBuffer).pipe(uploadStream);
  });

export const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { invalidate: true });
  } catch (error) {
    console.warn("Failed to delete Cloudinary asset:", publicId, error.message);
  }
};
