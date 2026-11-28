import * as React from "react";
import { cn } from "./lib/utils";

export function Skeleton({ className, style, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("ui-skeleton", className)} style={style} {...props} />;
}
