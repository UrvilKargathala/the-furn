"use client";
import { createContext, useContext, useEffect, useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ease, lockSmoothScroll } from "@/components/motion";

const DrawerContext = createContext<{ open: boolean; modal: boolean; contentId: string }>({ open: false, modal: true, contentId: "" });

export type DrawerProps = ComponentPropsWithoutRef<typeof Dialog.Root> & {
  /** Optional stable ID linking DrawerTrigger aria-controls to DrawerContent id. */
  id?: string;
};

export function Drawer({ id, open: controlledOpen, defaultOpen = false, onOpenChange, modal = true, children, ...rest }: DrawerProps) {
  const generatedId = useId();
  const contentId = id ?? generatedId;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen ?? uncontrolledOpen;

  const handleOpenChange = (next: boolean) => {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  return (
    <DrawerContext.Provider value={{ open, modal, contentId }}>
      <Dialog.Root open={open} onOpenChange={handleOpenChange} modal={modal} {...rest}>
        {children}
      </Dialog.Root>
    </DrawerContext.Provider>
  );
}

export function DrawerTrigger(props: ComponentPropsWithoutRef<typeof Dialog.Trigger>) {
  const { contentId } = useContext(DrawerContext);
  return <Dialog.Trigger aria-controls={contentId || undefined} {...props} />;
}

export const DrawerClose = Dialog.Close;
export const DrawerTitle = Dialog.Title;
export const DrawerDescription = Dialog.Description;

type DrawerContentProps = Omit<ComponentPropsWithoutRef<typeof Dialog.Content>, "asChild" | "forceMount" | "title"> & {
  /** Accessible dialog title announced to screen readers (rendered visually hidden). */
  title?: string;
  /** Optional accessible dialog description announced to screen readers (rendered visually hidden). */
  description?: string;
  overlayClassName?: string;
  children: ReactNode;
};

export function DrawerContent({
  id,
  title,
  description,
  className = "",
  overlayClassName = "",
  children,
  ...rest
}: DrawerContentProps) {
  const { open, modal, contentId } = useContext(DrawerContext);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    return lockSmoothScroll();
  }, [open]);

  const duration = reducedMotion ? 0 : 0.35;

  return (
    <AnimatePresence>
      {open && (
        <Dialog.Portal forceMount>
          <Dialog.Overlay asChild forceMount>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.25, ease }}
              className={`fixed inset-0 z-[60] bg-ink/60 backdrop-blur-sm ${overlayClassName}`}
            />
          </Dialog.Overlay>
          <Dialog.Content
            asChild
            forceMount
            id={id ?? (contentId || undefined)}
            aria-modal={modal ? true : undefined}
            {...(description ? {} : { "aria-describedby": undefined })}
            {...rest}
          >
            <motion.div
              data-lenis-prevent
              inert={!open}
              initial={{ opacity: 0, y: reducedMotion ? 0 : -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -12 }}
              transition={{ duration, ease }}
              className={`fixed inset-x-0 top-0 z-[61] max-h-[100dvh] overflow-y-auto outline-none ${className}`}
            >
              {title && <Dialog.Title className="sr-only">{title}</Dialog.Title>}
              {description && <Dialog.Description className="sr-only">{description}</Dialog.Description>}
              {children}
            </motion.div>
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </AnimatePresence>
  );
}
