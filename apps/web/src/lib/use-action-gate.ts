"use client";

import { useRef, useState } from "react";

export function useActionGate() {
  const active = useRef(new Set<string>());
  const [pendingKeys, setPendingKeys] = useState<string[]>([]);

  async function run(key: string, action: () => Promise<void>) {
    if (active.current.has(key)) return;
    active.current.add(key);
    setPendingKeys([...active.current]);
    try {
      await action();
    } finally {
      active.current.delete(key);
      setPendingKeys([...active.current]);
    }
  }

  return { run, isPending: (key: string) => pendingKeys.includes(key) };
}
