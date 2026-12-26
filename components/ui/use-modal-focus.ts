"use client";
import { useEffect, useRef, type RefObject } from "react";
import { lockSmoothScroll } from "@/components/motion";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
  "summary",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
].join(",");

/** Returns visible, enabled focusable descendants inside `container` in DOM order. */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => {
    if (el.hasAttribute("hidden") || el.closest("[hidden], [inert]")) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    return true;
  });
}

/**
 * Marks all sibling elements along the ancestor chain from `container` up to `document.body`
 * as `inert`, returning a cleanup function that restores only the elements modified here.
 */
export function markBackgroundInert(container: HTMLElement): () => void {
  const modified: HTMLElement[] = [];
  let current: HTMLElement | null = container;

  while (current && current !== document.body) {
    const parent: HTMLElement | null = current.parentElement;
    if (!parent) break;
    for (const child of Array.from(parent.children)) {
      if (
        child !== current &&
        child instanceof HTMLElement &&
        !child.inert &&
        child.tagName !== "SCRIPT" &&
        child.tagName !== "STYLE" &&
        child.tagName !== "LINK"
      ) {
        child.inert = true;
        modified.push(child);
      }
    }
    current = parent;
  }

  return () => {
    for (const el of modified) {
      el.inert = false;
    }
  };
}

export interface UseModalFocusOptions {
  /** Whether the modal dialog is currently open. */
  open: boolean;
  /** Ref to the dialog container element. */
  containerRef: RefObject<HTMLElement | null>;
  /** Optional ref to the element that should receive initial focus on open. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Optional close handler triggered on Escape. */
  onClose?: () => void;
}

/**
 * Shared modal focus management hook (WCAG 2.2 SC 2.4.3):
 * - Captures the triggering element before opening
 * - Marks sibling page containers `inert` while open
 * - Locks Lenis smooth scroll while open
 * - Moves initial focus into the dialog
 * - Traps Tab and Shift+Tab inside focusable dialog controls
 * - Restores `inert` state and returns focus to the trigger on close
 */
export function useModalFocus({ open, containerRef, initialFocusRef, onClose }: UseModalFocusOptions) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const container = containerRef.current;
    if (!container) return;

    // Capture the trigger element before moving focus into the dialog
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousFocusRef.current = previouslyFocused;

    const unlockScroll = lockSmoothScroll();
    const restoreInert = markBackgroundInert(container);

    // Move initial focus to the requested control, first focusable descendant, or dialog container
    const focusables = getFocusableElements(container);
    const initialTarget =
      (initialFocusRef?.current && container.contains(initialFocusRef.current) ? initialFocusRef.current : null) ??
      focusables[0] ??
      container;
    initialTarget.focus({ preventScroll: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onCloseRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key !== "Tab") return;

      const items = getFocusableElements(container);
      if (items.length === 0) {
        e.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !container.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !container.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      unlockScroll();
      // Restore inertness before returning focus so the trigger element is focusable again
      restoreInert();
      const trigger = previousFocusRef.current;
      previousFocusRef.current = null;
      if (trigger && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef, initialFocusRef]);
}
