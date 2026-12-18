import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../utils/alert";

import { useApiClient, commentApi } from "../utils/api";
import { getApiErrorMessage } from "../utils/errors";
import type { Comment } from "../utils/types";

export const useComments = (postId: string) => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const commentsQuery = useQuery({
    queryKey: ["comments", postId],
    queryFn: () => commentApi.getComments(api, postId),
    enabled: Boolean(postId),
    select: (data) => data.comments,
  });

  const createCommentMutation = useMutation({
    mutationFn: (content: string) => commentApi.createComment(api, postId, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", postId] });
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["userPosts"] });
    },
    onError: (error) => {
      showAlert("Balasan gagal dikirim", getApiErrorMessage(error));
    },
  });

  const likeCommentMutation = useMutation({
    mutationFn: (commentId: string) => commentApi.likeComment(api, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", postId] });
    },
    onError: (error) => {
      showAlert("Gagal memperbarui suka", getApiErrorMessage(error));
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => commentApi.deleteComment(api, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", postId] });
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (error) => {
      showAlert("Balasan gagal dihapus", getApiErrorMessage(error));
    },
  });

  const replyToPost = (content: string, onSuccess?: () => void) => {
    if (!content.trim()) {
      showAlert("Balasan kosong", "Tulis sesuatu dulu sebelum membalas.");
      return;
    }

    createCommentMutation.mutate(content.trim(), {
      onSuccess: () => onSuccess?.(),
    });
  };

  return {
    comments: commentsQuery.data ?? [],
    isLoading: commentsQuery.isLoading,
    isRefetching: commentsQuery.isRefetching,
    error: commentsQuery.error,
    refetch: commentsQuery.refetch,
    replyToPost,
    isReplying: createCommentMutation.isPending,
    toggleCommentLike: likeCommentMutation.mutate,
    deleteComment: deleteCommentMutation.mutate,
  };
};
