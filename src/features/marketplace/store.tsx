import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { type DemoState } from "./data";
import { demoInitialState, migrateState, reconcile } from "./operations";
const Context = createContext<{
  state: DemoState;
  setState: React.Dispatch<React.SetStateAction<DemoState>>;
  ready: boolean;
  onboardingOpen: boolean;
  openOnboarding: () => void;
  closeOnboarding: () => void;
} | null>(null);
export function serializeDemoState(state: DemoState) {
  return JSON.stringify(state, (_key, value: unknown) =>
    typeof value === "string" && /^(data:image\/|blob:)/.test(value) ? "" : value,
  );
}
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, updateState] = useState(demoInitialState);
  const setState: React.Dispatch<React.SetStateAction<DemoState>> = (action) =>
    updateState((previous) =>
      reconcile(previous, typeof action === "function" ? action(previous) : action),
    );
  const [ready, setReady] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("depaneh-demo-v1");
      if (saved) {
        try {
          if (!localStorage.getItem("depaneh-demo-v1-pre-phase2"))
            localStorage.setItem("depaneh-demo-v1-pre-phase2", saved);
        } catch {
          /* A backup must not prevent reading existing records. */
        }
        const raw = JSON.parse(saved);
        if (
          raw &&
          typeof raw === "object" &&
          Array.isArray(raw.products) &&
          Array.isArray(raw.orders) &&
          Array.isArray(raw.requests)
        ) {
          const migrated = migrateState(raw);
          const legacyStore = localStorage.getItem("depaneh-store");
          const legacyPlatform = localStorage.getItem("depaneh-settings");
          if (!raw.dealers && legacyStore) {
            try {
              const store = JSON.parse(legacyStore);
              migrated.dealers = migrated.dealers.map((d) =>
                d.id === "dealer-1" ? { ...d, ...store } : d,
              );
            } catch {
              /* Preserve the current defaults for invalid legacy data. */
            }
          }
          if (!raw.platform && legacyPlatform) {
            try {
              migrated.platform = { ...migrated.platform, ...JSON.parse(legacyPlatform) };
            } catch {
              /* Preserve the current defaults for invalid legacy data. */
            }
          }
          updateState(migrated);
        }
      }
    } catch {
      /* Preserve the current defaults for invalid legacy data. */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem("depaneh-demo-v1", serializeDemoState(state));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }
  }, [state, ready]);
  return (
    <Context.Provider
      value={{
        state,
        setState,
        ready,
        onboardingOpen,
        openOnboarding: () => setOnboardingOpen(true),
        closeOnboarding: () => {
          setOnboardingOpen(false);
          updateState((s) => ({ ...s, onboardingComplete: true }));
        },
      }}
    >
      {storageError && (
        <div role="alert" className="storage-warning">
          Browser storage is full. Recent changes are not saved after refresh. Remove some
          photographs or unused drafts.
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("Demo provider missing");
  return value;
}
