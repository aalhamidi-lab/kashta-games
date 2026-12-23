import { ApiError } from "@/api/lib/client";

export const formatError = (error: unknown) =>
  error instanceof ApiError ? error.message : "ما قدرنا نوصل للسيرفر، تأكد من النت.";
