import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";
import { showAlert } from "../utils/alert";

import { useApiClient, userApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";
import { useCurrentUser } from "./useCurrentUser";
import type { User } from "../utils/types";

export type ProfileForm = {
  firstName: string;
  lastName: string;
  bio: string;
  location: string;
  isPrivate: boolean;
  headline: string;
  skillsText: string;
  githubUrl: string;
  websiteUrl: string;
  openToCollaborate: boolean;
};

const emptyForm: ProfileForm = {
  firstName: "",
  lastName: "",
  bio: "",
  location: "",
  isPrivate: false,
  headline: "",
  skillsText: "",
  githubUrl: "",
  websiteUrl: "",
  openToCollaborate: false,
};

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

type UploadField = "profilePicture" | "bannerImage";

const getMimeType = (fileName: string) => {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension === "png") return "image/png";
  if (extension === "gif") return "image/gif";
  if (extension === "webp") return "image/webp";
  return "image/jpeg";
};

const buildFileName = (asset: ImagePicker.ImagePickerAsset) => {
  const candidate = asset.fileName || asset.uri.split("/").pop() || "image";
  const extension = candidate.split(".").pop()?.toLowerCase() ?? "";

  if (extension && /^[a-z0-9]{2,5}$/.test(extension)) return candidate;

  const mimeType = asset.mimeType || getMimeType(candidate);
  const fallbackExtension = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  return `${candidate}.${fallbackExtension}`;
};

const buildImageFormData = async (asset: ImagePicker.ImagePickerAsset) => {
  const formData = new FormData();
  const fileName = buildFileName(asset);
  const mimeType = asset.mimeType || getMimeType(fileName);

  if (Platform.OS === "web") {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    formData.append("image", blob, fileName);
  } else {
    formData.append("image", {
      uri: asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
  }

  return formData;
};

export const useProfile = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();
  const { currentUser } = useCurrentUser();
  const [formData, setFormData] = useState<ProfileForm>(emptyForm);

  useEffect(() => {
    if (!currentUser) return;

    setFormData({
      firstName: currentUser.firstName || "",
      lastName: currentUser.lastName || "",
      bio: currentUser.bio || "",
      location: currentUser.location || "",
      isPrivate: Boolean(currentUser.isPrivate),
      headline: currentUser.headline || "",
      skillsText: (currentUser.skills || []).join(", "),
      githubUrl: currentUser.githubUrl || "",
      websiteUrl: currentUser.websiteUrl || "",
      openToCollaborate: Boolean(currentUser.openToCollaborate),
    });
  }, [currentUser]);

  const updateProfileMutation = useMutation({
    mutationFn: (profileData: ProfileForm) =>
      userApi.updateProfile(api, {
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        bio: profileData.bio,
        location: profileData.location,
        isPrivate: profileData.isPrivate,
        headline: profileData.headline,
        githubUrl: profileData.githubUrl,
        websiteUrl: profileData.websiteUrl,
        openToCollaborate: profileData.openToCollaborate,
        skills: profileData.skillsText
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean)
          .slice(0, 12),
      }),
    onSuccess: (user) => {
      queryClient.setQueryData<User>(["currentUser"], user);
      queryClient.invalidateQueries({ queryKey: ["userProfile", user.username] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts", user.username] });
    },
    onError: (error: unknown) => {
      showAlert("Profil gagal diperbarui", getApiErrorMessage(error));
    },
  });

  const [uploadingField, setUploadingField] = useState<UploadField | null>(null);

  const pickAndUploadImage = async (field: UploadField, aspect: [number, number]) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permission.status !== "granted") {
      showAlert("Izin diperlukan", "Izinkan akses ke galeri foto dulu ya.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect,
      quality: 0.8,
      mediaTypes: ["images"],
    });
    const asset = result.canceled ? null : result.assets[0];

    if (!asset) return;

    if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
      showAlert("Gambar terlalu besar", "Pilih gambar yang ukurannya di bawah 4MB.");
      return;
    }

    setUploadingField(field);

    try {
      const formData = await buildImageFormData(asset);
      const user =
        field === "profilePicture"
          ? await userApi.uploadAvatar(api, formData)
          : await userApi.uploadBanner(api, formData);

      queryClient.setQueryData<User>(["currentUser"], user);
      queryClient.invalidateQueries({ queryKey: ["userProfile", user.username] });
    } catch (error) {
      showAlert("Gambar gagal diunggah", getApiErrorMessage(error, "Unggah gambar gagal. Coba lagi."));
    } finally {
      setUploadingField(null);
    }
  };

  const updateFormField = (field: keyof ProfileForm, value: string | boolean) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  return {
    currentUser,
    formData,
    updateFormField,
    uploadAvatarPhoto: () => pickAndUploadImage("profilePicture", [1, 1]),
    uploadBannerPhoto: () => pickAndUploadImage("bannerImage", [16, 9]),
    uploadingField,
    saveProfile: () => updateProfileMutation.mutate(formData),
    isUpdating: updateProfileMutation.isPending,
    isSuccess: updateProfileMutation.isSuccess,
    resetUpdate: updateProfileMutation.reset,
    updateProfile: updateProfileMutation.mutate,
  };
};
