"use client";

import { AlertTriangle } from "lucide-react";
import { Button, Modal } from "@/components/ui";

export interface ConfirmationModalProps {
  open: boolean;
  title: string;
  description: string;
  details?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationModal({
  open,
  title,
  description,
  details,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      closeLabel={cancelLabel}
      footer={
        <>
          <Button variant="utility" size="md" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={variant} size="md" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-gutter-sm rounded-lg bg-surface-container-low border border-outline-variant p-gutter-md">
        <AlertTriangle
          size={18}
          className={
            variant === "danger"
              ? "text-danger shrink-0 mt-0.5"
              : "text-gold shrink-0 mt-0.5"
          }
          aria-hidden="true"
        />
        <p className="font-body text-body-sm text-on-surface-variant">
          {details ??
            "Confirming this action will overwrite your saved local escape progress."}
        </p>
      </div>
    </Modal>
  );
}
