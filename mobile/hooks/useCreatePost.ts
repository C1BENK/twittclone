import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Platform } from "react-native";
import { showAlert } from "../utils/alert";
import * as ImagePicker from "expo-image-picker";

import { useApiClient, postApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

type SelectedImage = {
  uri: string;
  name: string;
  mimeType: string;
};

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

  if (extension && /^[a-z0-9]{2,5}$/.test(extension)) {
    return candidate;
  }

  const mimeType = asset.mimeType || getMimeType(candidate);
  const fallbackExtension = mimeType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";

  return `${candidate}.${fallbackExtension}`;
};

const toFormData = async (content: string, image: SelectedImage | null) => {
  const formData = new FormData();

  if (content) formData.append("content", content);

  if (image) {
    if (Platform.OS === "web") {
      // On web the picker returns a data/blob URL, so convert it to a real
      // Blob before appending. Appending `{ uri }` would send "[object Object]".
      const response = await fetch(image.uri);
      const blob = await response.blob();
      formData.append("image", blob, image.name);
    } else {
      formData.append("image", {
        uri: image.uri,
        name: image.name,
        type: image.mimeType,
      } as unknown as Blob);
    }
  }

  return formData;
};

export const useCreatePost = () => {
  const [content, setContent] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<SelectedImage | null>(null);
  const api = useApiClient();
  const queryClient = useQueryClient();

  const createPostMutation = useMutation({
    mutationFn: async (postData: { content: string; image: SelectedImage | null }) => {
      const formData = await toFormData(postData.content, postData.image);

      return postApi.createPost(api, formData);
    },
    onSuccess: () => {
      setContent("");
      setSelectedImage(null);
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
    onError: (error) => {
      showAlert("Postingan gagal dikirim", getApiErrorMessage(error, "Gagal membuat postingan."));
    },
  });

  const clearImage = () => {
    setSelectedImage(null);
    setSelectedFile(null);
  };

  const handleImagePicker = async (useCamera = false) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permission.status !== "granted") {
      const source = useCamera ? "kamera" : "galeri foto";
      showAlert("Izin diperlukan", `Izinkan akses ke ${source} dulu ya.`);
      return;
    }

    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
      mediaTypes: ["images"],
    };

    const result = useCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    const asset = result.canceled ? null : result.assets[0];

    if (!asset) return;

    if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
      showAlert("Gambar terlalu besar", "Pilih gambar yang ukurannya di bawah 4MB.");
      return;
    }

    setSelectedImage(asset.uri);
    setSelectedFile({
      uri: asset.uri,
      name: buildFileName(asset),
      mimeType: asset.mimeType || getMimeType(buildFileName(asset)),
    });
  };

  const createPost = () => {
    if (!content.trim() && !selectedFile) {
      showAlert("Postingan kosong", "Tulis sesuatu atau tambah gambar sebelum posting.");
      return;
    }

    createPostMutation.mutate({
      content: content.trim(),
      image: selectedFile,
    });
  };

  return {
    content,
    setContent,
    selectedImage,
    isCreating: createPostMutation.isPending,
    isSuccess: createPostMutation.isSuccess,
    pickImageFromGallery: () => handleImagePicker(false),
    takePhoto: () => handleImagePicker(true),
    removeImage: clearImage,
    createPost,
  };
};
