"use client";

import { API_BASE_URL } from "@/lib/env";
import { SystemHealthView } from "./system-health-view";

export function SystemPageView() {
  return <SystemHealthView apiBaseUrl={API_BASE_URL} />;
}

export default SystemPageView;
