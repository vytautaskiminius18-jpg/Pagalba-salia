import type { Api } from "../types";
import { createDemoApi, type DemoApi } from "./demo";
import { createSupabaseApi } from "./supabase";

let instance: Api | null = null;

/** Live Supabase backend when keys are configured, otherwise the in-browser demo. */
export function getApi(): Api {
  if (instance) return instance;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  instance = url && key ? createSupabaseApi(url, key) : createDemoApi();
  return instance;
}

/** For tests. */
export function setApi(api: Api | null) {
  instance = api;
}

export function asDemo(api: Api): DemoApi | null {
  return api.mode === "demo" ? (api as DemoApi) : null;
}
