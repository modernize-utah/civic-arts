"use client";

import { toast } from "@mc/ui";
import { useEffect } from "react";
import { MESSAGES } from "../admin/messages";

export function useProblemToast(msg?: string, text?: string) {
  useEffect(() => {
    if (!msg) return;
    const message = MESSAGES[msg];
    if (message?.tone === "problem") toast.error(text ?? message.text);
  }, [msg, text]);
}
