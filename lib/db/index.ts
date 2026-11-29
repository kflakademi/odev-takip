import "server-only";
import { supabaseDb } from "./supabase";
import type { Db } from "./types";

export type * from "./types";

export function getDb(): Db {
  return supabaseDb;
}
