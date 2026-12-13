export const getPagination = (query, { defaultLimit = 20, maxLimit = 50 } = {}) => {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit, 10) || defaultLimit, 1),
    maxLimit
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const paginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  hasMore: page * limit < total,
});
