import { UserModel } from "../models/user.model.js";
import { getCloudinary } from "../config/cloudinary.js";

export const PROFILE_IMAGE_MAX_BYTES = Math.floor(3.5 * 1024 * 1024);
const PROFILE_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type UploadedProfilePicture = {
  buffer: Buffer;
  mimetype: string;
  size: number;
};

type CloudinaryUpload = {
  secure_url: string;
  public_id: string;
  bytes: number;
  format: string;
};

function uploadToCloudinary(
  file: UploadedProfilePicture,
  userId: string,
): Promise<CloudinaryUpload> {
  const cloudinary = getCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "mentorconnect",
        public_id: `${userId}-${Date.now()}`,
        overwrite: false,
        invalidate: true,
        resource_type: "image",
        transformation: [
          {
            width: 512,
            height: 512,
            crop: "fill",
            gravity: "auto",
            quality: "auto:eco",
            format: "webp",
          },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary upload failed."));
          return;
        }
        resolve(result as CloudinaryUpload);
      },
    );

    stream.end(file.buffer);
  });
}

export async function saveProfilePicture(
  userId: string,
  file: UploadedProfilePicture,
) {
  if (!PROFILE_IMAGE_MIME_TYPES.has(file.mimetype)) {
    throw new Error("Profile image must be a JPEG, PNG, or WebP file.");
  }
  if (file.size > PROFILE_IMAGE_MAX_BYTES) {
    throw new Error("Profile image must be 3.5 MB or smaller.");
  }

  const user = await UserModel.findById(userId).select("profilePic");
  if (!user) throw new Error("User account was not found.");

  const oldStorageKey = user.profilePic?.storageKey;
  const uploaded = await uploadToCloudinary(file, userId);

  try {
    user.profilePic = {
      url: uploaded.secure_url,
      storageKey: uploaded.public_id,
      mimeType: "image/webp",
      size: uploaded.bytes,
    };
    await user.save();
  } catch (error) {
    try {
      await getCloudinary().uploader.destroy(uploaded.public_id, {
        resource_type: "image",
        invalidate: true,
      });
    } catch (cleanupError) {
      console.error("Could not clean up an unreferenced Cloudinary image", cleanupError);
    }
    throw error;
  }

  if (oldStorageKey && oldStorageKey !== uploaded.public_id) {
    try {
      await getCloudinary().uploader.destroy(oldStorageKey, {
        resource_type: "image",
        invalidate: true,
      });
    } catch (cleanupError) {
      console.error("Could not remove the previous Cloudinary profile image", cleanupError);
    }
  }

  return user.profilePic;
}

export async function removeProfilePicture(userId: string) {
  const user = await UserModel.findById(userId).select("profilePic");
  if (!user) throw new Error("User account was not found.");

  const storageKey = user.profilePic?.storageKey;
  user.set("profilePic", undefined);
  await user.save();

  if (storageKey) {
    try {
      await getCloudinary().uploader.destroy(storageKey, {
        resource_type: "image",
        invalidate: true,
      });
    } catch (cleanupError) {
      console.error("Could not remove the Cloudinary profile image", cleanupError);
    }
  }
}
