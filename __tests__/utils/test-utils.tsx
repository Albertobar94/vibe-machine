import { render, RenderOptions } from "@testing-library/react";
import React, { ReactElement } from "react";

import { AppProvider } from "@/lib/store";

interface AllProvidersProps {
  children: React.ReactNode;
}

function AllProviders({ children }: AllProvidersProps) {
  return <AppProvider>{children}</AppProvider>;
}

function customRender(ui: ReactElement, options?: Omit<RenderOptions, "wrapper">) {
  return render(ui, { wrapper: AllProviders, ...options });
}

export * from "@testing-library/react";
export { customRender as render };
