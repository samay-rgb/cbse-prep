import * as path from "node:path";

// Base workspace for the PYQ pipeline. Override with PYQ_ROOT if needed.
export const ROOT = process.env.PYQ_ROOT ?? "D:\\Workspace\\pyq";
export const RAW_DIR = path.join(ROOT, "downloads");
export const CURATED_DIR = path.join(ROOT, "curated");
export const EXTRACT_DIR = path.join(ROOT, "extracted");