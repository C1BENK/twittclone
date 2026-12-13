import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

import { useApiClient, postApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";

const getMimeType = (fileName: string) => {
  const extension = fileName.split(".").pop()?.toLowerCase();

  if (extension === "png") return "image/png";
  if (extension === "gif") return "image/gif";
  if (extension === "webp") return "image/webp";
  return "image/jpeg";
};

export const useCreatePost = () => {
  const [content, setContent] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const api = useApiClient();
  const queryClient = useQueryClient();

  const createPostMutation = useMutation({
    mutationFn: async (postData: { content: string; imageUri?: string }) => {
      const formData = new FormData();

      if (postData.content) formData.append("content", postData.content);

      if (postData.imageUri) {
        const fileName = postData.imageUri.split("/").pop() || "image.jpg";
        const extension = fileName.split(".").pop() || "jpg";

        formData.append("image", {
          uri: postData.imageUri,
          name: `image.${extension}`,
          type: getMimeType(fileName),
        } as unknown as Blob);
      }

      return postApi.createPost(api, formData);
    },
    onSuccess: () => {
      setContent("");
      setSelectedImage(null);
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
    onError: (error) => {
      Alert.alert("Could not post", getApiErrorMessage(error, "Failed to create post."));
    },
  });

  const handleImagePicker = async (useCamera = false) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permission.status !== "granted") {
      const source = useCamera ? "camera" : "photo library";
      Alert.alert("Permission needed", `Please allow access to your ${source}.`);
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

    if (!result.canceled && result.assets[0]) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const createPost = () => {
    if (!content.trim() && !selectedImage) {
      Alert.alert("Empty post", "Write something or add an image before posting.");
      return;
    }

    createPostMutation.mutate({
      content: content.trim(),
      ...(selectedImage ? { imageUri: selectedImage } : {}),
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
    removeImage: () => setSelectedImage(null),
    createPost,
  };
};
