import { env } from "@/lib/env";
import axios from "axios";

if (!env.BUN_PUBLIC_BACKEND_URL) {
  throw new Error(
    "BUN_PUBLIC_BACKEND_URL is missing. Add it to your .env file.",
  );
}

const api = axios.create({
  baseURL: env.BUN_PUBLIC_BACKEND_URL,
  withCredentials: true,
});

export default api;
