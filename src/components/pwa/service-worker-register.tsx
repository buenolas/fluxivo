"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowClockwise, WifiSlash } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

const SERVICE_WORKER_URL = "/sw.js";

function subscribeToConnectionState(onStoreChange: () => void) {
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);

  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
}

function getConnectionSnapshot() {
  return navigator.onLine;
}

function getServerConnectionSnapshot() {
  return true;
}

export function ServiceWorkerRegister() {
  const isOnline = useSyncExternalStore(
    subscribeToConnectionState,
    getConnectionSnapshot,
    getServerConnectionSnapshot,
  );
  const [updateReady, setUpdateReady] = useState(false);
  const waitingWorker = useRef<ServiceWorker | null>(null);
  const reloadAfterUpdate = useRef(false);

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let disposed = false;
    const cleanupCallbacks: Array<() => void> = [];

    const handleControllerChange = () => {
      if (reloadAfterUpdate.current) {
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange,
    );

    void navigator.serviceWorker
      .register(SERVICE_WORKER_URL, {
        scope: "/",
        updateViaCache: "none",
      })
      .then((registration) => {
        if (disposed) {
          return;
        }

        const exposeWaitingWorker = (worker: ServiceWorker) => {
          waitingWorker.current = worker;
          setUpdateReady(true);
        };

        if (registration.waiting && navigator.serviceWorker.controller) {
          exposeWaitingWorker(registration.waiting);
        }

        const handleUpdateFound = () => {
          const installingWorker = registration.installing;

          if (!installingWorker) {
            return;
          }

          const handleStateChange = () => {
            if (
              installingWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              exposeWaitingWorker(registration.waiting ?? installingWorker);
            }
          };

          installingWorker.addEventListener("statechange", handleStateChange);
          cleanupCallbacks.push(() =>
            installingWorker.removeEventListener(
              "statechange",
              handleStateChange,
            ),
          );
        };

        registration.addEventListener("updatefound", handleUpdateFound);
        cleanupCallbacks.push(() =>
          registration.removeEventListener("updatefound", handleUpdateFound),
        );

        void registration.update().catch(() => {
          // O navegador repetirá a verificação no próximo carregamento.
        });
      })
      .catch(() => {
        // A aplicação continua network-only se o navegador recusar o registro.
      });

    return () => {
      disposed = true;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
      cleanupCallbacks.forEach((cleanup) => cleanup());
    };
  }, []);

  const applyUpdate = () => {
    const worker = waitingWorker.current;

    if (!worker) {
      return;
    }

    reloadAfterUpdate.current = true;
    worker.postMessage({ type: "SKIP_WAITING" });
  };

  if (isOnline && !updateReady) {
    return null;
  }

  return (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 mx-auto grid max-w-xl gap-3">
      {!isOnline ? (
        <section
          aria-atomic="true"
          className="flex gap-3 rounded-2xl border border-warning bg-warning/15 p-4 text-sm text-brand-deep shadow-lg"
          role="status"
        >
          <WifiSlash aria-hidden="true" className="mt-0.5 shrink-0" size={22} weight="duotone" />
          <div>
            <p className="font-bold">Você está offline.</p>
            <p className="mt-1 leading-6">
              Consultas podem estar indisponíveis e nenhuma alteração ou formulário
              financeiro será salvo neste dispositivo.
            </p>
          </div>
        </section>
      ) : null}

      {updateReady ? (
        <section
          aria-atomic="true"
          className="flex flex-col gap-3 rounded-2xl bg-brand-deep p-4 text-sm text-white shadow-lg sm:flex-row sm:items-center sm:justify-between"
          role="status"
        >
          <p className="leading-6">
            Uma nova versão do Fluxivo está disponível.
          </p>
          <Button className="min-h-11 shrink-0" onClick={applyUpdate} variant="secondary">
            <ArrowClockwise aria-hidden="true" />
            Atualizar agora
          </Button>
        </section>
      ) : null}
    </div>
  );
}
