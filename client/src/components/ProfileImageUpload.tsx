import { useId, useRef, useState } from "react";
import { apiUrl } from "../config/api";
import "./ProfileImageUpload.css";

type ProfileImageUploadProps = {
  initialUrl?: string | null;
  name: string;
  onUploaded?: (url: string) => void;
  onRemoved?: () => void;
};

const MAX_FILE_BYTES = Math.floor(3.5 * 1024 * 1024);
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDimension = 1024;
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        resolve(file);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          resolve(new File([blob], "profile-image.jpg", { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.6,
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this image."));
    };
    image.src = objectUrl;
  });
}

export const ProfileImageUpload = ({
  initialUrl,
  name,
  onUploaded,
  onRemoved,
}: ProfileImageUploadProps) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [overrideUrl, setOverrideUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState("");
  const imageUrl = overrideUrl === null ? initialUrl : overrideUrl;
  const isBusy = isUploading || isRemoving;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("The image must be 3.5 MB or smaller.");
      return;
    }

    setIsUploading(true);
    try {
      const compressed = await compressImage(file);
      const body = new FormData();
      body.append("image", compressed);
      const response = await fetch(apiUrl("/api/users/me/profile-picture"), {
        method: "PUT",
        credentials: "include",
        body,
      });
      const result = (await response.json()) as {
        profilePic?: { url: string };
        message?: string;
      };
      if (!response.ok || !result.profilePic?.url) {
        throw new Error(result.message ?? "Could not upload the profile image.");
      }
      setOverrideUrl(result.profilePic.url);
      onUploaded?.(result.profilePic.url);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload the profile image.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = async () => {
    setError("");
    setIsRemoving(true);
    try {
      const response = await fetch(apiUrl("/api/users/me/profile-picture"), {
        method: "DELETE",
        credentials: "include",
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "Could not remove the profile image.");
      }
      setOverrideUrl("");
      onRemoved?.();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Could not remove the profile image.",
      );
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="profile-image-upload">
      <div className="profile-image-preview" aria-label={imageUrl ? `${name} profile image` : "Profile image placeholder"}>
        {imageUrl ? (
          <img src={imageUrl} alt={`${name} profile`} />
        ) : (
          <span aria-hidden="true">{name.charAt(0).toUpperCase() || "M"}</span>
        )}
      </div>
      <div className="profile-image-actions">
        <div>
          <strong>Profile image</strong>
          <p>Optional · JPEG, PNG, or WebP · 3.5 MB maximum</p>
        </div>
        <div className="profile-image-buttons">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => void handleFileChange(event)}
            disabled={isBusy}
            hidden
          />
          <button
            className="button outline small"
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
          >
            {isUploading ? "Uploading..." : imageUrl ? "Replace image" : "Add image"}
          </button>
          {imageUrl && (
            <button
              className="profile-image-remove"
              type="button"
              onClick={() => void handleRemove()}
              disabled={isBusy}
            >
              {isRemoving ? "Removing..." : "Remove"}
            </button>
          )}
        </div>
      </div>
      {error && <p className="profile-image-error" role="alert">{error}</p>}
    </div>
  );
};
