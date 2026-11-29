import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { FIELD_CLASSES } from "./input";

/**
 * Date Picker (Task 1.10). Built on the native <input type="date">
 * rather than a custom calendar widget - native date inputs are fully
 * keyboard-accessible and mobile-optimized out of the box (each platform
 * renders its own well-tested picker UI). color-scheme in globals.css
 * makes the platform picker follow the light/dark theme.
 */
export const DatePicker = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input ref={ref} type="date" className={cn(FIELD_CLASSES, "tabular", className)} {...props} />
  ),
);
DatePicker.displayName = "DatePicker";
