import * as React from "react";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
const ToastProvider = React.forwardRef(({ ...props }, ref) => <div ref={ref} className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] flex w-full max-w-sm flex-col gap-2 px-4" {...props} />);
ToastProvider.displayName = "ToastProvider";
const ToastViewport = React.forwardRef(({ ...props }, ref) => <div ref={ref} className="pointer-events-none fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]" {...props} />);
ToastViewport.displayName = "ToastViewport";
const toastVariants = cva("group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-800 text-zinc-50 px-4 py-3 pr-9 shadow-xl",
  { variants: { variant: { default: "border bg-background text-foreground", destructive: "border-destructive bg-destructive text-destructive-foreground" } }, defaultVariants: { variant: "default" } });
// open/onOpenChange vêm do hook de toast e não são atributos de HTML: não repassar ao <div>.
const Toast = React.forwardRef(({ className, variant, open, onOpenChange, ...props }, ref) => <div ref={ref} className={cn(toastVariants({ variant }), className)} {...props} />);
Toast.displayName = "Toast";
const ToastClose = React.forwardRef(({ className, ...props }, ref) => <button ref={ref} className={cn("absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 group-hover:opacity-100", className)} {...props}><X className="h-4 w-4" /></button>);
ToastClose.displayName = "ToastClose";
const ToastTitle = React.forwardRef(({ className, ...props }, ref) => <div ref={ref} className={cn("text-sm font-semibold", className)} {...props} />);
ToastTitle.displayName = "ToastTitle";
const ToastDescription = React.forwardRef(({ className, ...props }, ref) => <div ref={ref} className={cn("text-sm opacity-90", className)} {...props} />);
ToastDescription.displayName = "ToastDescription";
export { ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose };
