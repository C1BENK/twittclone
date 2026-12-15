import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
};

const emptyForm: ProfileForm = {
  firstName: "",
  lastName: "",
  bio: "",
  location: "",
  isPrivate: false,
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
    });
  }, [currentUser]);

  const updateProfileMutation = useMutation({
    mutationFn: (profileData: ProfileForm) => userApi.updateProfile(api, profileData),
    onSuccess: (user) => {
      queryClient.setQueryData<User>(["currentUser"], user);
      queryClient.invalidateQueries({ queryKey: ["userProfile", user.username] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts", user.username] });
    },
    onError: (error: unknown) => {
      showAlert("Could not update profile", getApiErrorMessage(error));
    },
  });

  const updateFormField = (field: keyof ProfileForm, value: string | boolean) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  return {
    currentUser,
    formData,
    updateFormField,
    saveProfile: () => updateProfileMutation.mutate(formData),
    isUpdating: updateProfileMutation.isPending,
    isSuccess: updateProfileMutation.isSuccess,
    resetUpdate: updateProfileMutation.reset,
    updateProfile: updateProfileMutation.mutate,
  };
};
