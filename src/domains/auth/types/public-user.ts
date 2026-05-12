export type PublicUser = {
  id: string;
  email: string | undefined;
  user_metadata: Record<string, unknown>;
  created_at: string;
};
