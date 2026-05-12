export const authKeys = {
  root: ["auth"] as const,
  currentUser: () => [...authKeys.root, "me"] as const,
};
