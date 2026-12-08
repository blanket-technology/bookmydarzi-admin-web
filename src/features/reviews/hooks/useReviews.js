import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getReviews, hideReview, unhideReview, deleteReview } from "../services/reviewService.js";
import { extractErrorMessage } from "../../../utils/formatters.js";

const DEFAULT_PAGE_SIZE = 25;

export default function useReviews() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  // "" = all, "true" = hidden only, "false" = visible only - matches the
  // backend's Optional[bool] `hidden` query param exactly.
  const [hiddenFilter, setHiddenFilterState] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  const setHiddenFilter = (value) => {
    setHiddenFilterState(value);
    setPage(1);
  };

  const params = { page, limit, hidden: hiddenFilter === "" ? undefined : hiddenFilter };
  const queryKey = ["admin-reviews", page, limit, hiddenFilter];

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey,
    queryFn: () => getReviews(params),
    placeholderData: (prev) => prev,
  });

  const items = data?.reviews ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
  };

  // All three re-throw after recording actionError - previously they
  // swallowed the error entirely, so ReviewsPage's `await hide(...);
  // setHideTarget(null)` always ran the close-modal line regardless of
  // whether the call actually succeeded, making a failed hide/unhide/
  // delete look identical to a successful one (the modal just closed,
  // and actionError was set on a component that had already unmounted
  // its own message area). Callers now see the rejection and can choose
  // to keep the modal open instead.
  const hide = async (reviewId, reason) => {
    setActionLoading(true);
    setActionError("");
    try {
      await hideReview(reviewId, reason);
      invalidate();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to hide review."));
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const unhide = async (reviewId) => {
    setActionLoading(true);
    setActionError("");
    try {
      await unhideReview(reviewId);
      invalidate();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to unhide review."));
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const remove = async (reviewId) => {
    setActionLoading(true);
    setActionError("");
    try {
      await deleteReview(reviewId);
      invalidate();
    } catch (err) {
      setActionError(extractErrorMessage(err, "Failed to delete review."));
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  return {
    items,
    total,
    page,
    limit,
    hiddenFilter,
    loading: isLoading,
    error: isError ? extractErrorMessage(error, "Failed to load reviews.") : "",
    totalPages,
    actionLoading,
    actionError,
    setPage,
    setLimit,
    setHiddenFilter,
    hide,
    unhide,
    remove,
    fetchReviews: refetch,
  };
}
