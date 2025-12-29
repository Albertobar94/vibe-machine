import type { ReactNode } from "react";
import React from "react";
import { vi } from "vitest";

// Passthrough AnimatePresence - renders children without animations
function MockAnimatePresence({
  children,
}: {
  children: ReactNode;
  mode?: string;
  initial?: boolean;
  onExitComplete?: () => void;
}) {
  return <>{children}</>;
}
MockAnimatePresence.displayName = "MockAnimatePresence";

// Create motion proxy that renders regular elements
function createMotionProxy() {
  return new Proxy(
    {},
    {
      get: (_, tagName: string) => {
        // Return a component that renders the HTML element directly
        const MotionComponent = React.forwardRef(
          (
            {
              children,
              // Destructure all framer-motion props to exclude from DOM
              initial: _initial,
              animate: _animate,
              exit: _exit,
              transition: _transition,
              variants: _variants,
              whileHover: _whileHover,
              whileTap: _whileTap,
              whileFocus: _whileFocus,
              whileInView: _whileInView,
              layout: _layout,
              layoutId: _layoutId,
              drag: _drag,
              dragConstraints: _dragConstraints,
              onAnimationStart: _onAnimationStart,
              onAnimationComplete: _onAnimationComplete,
              onDragStart: _onDragStart,
              onDragEnd: _onDragEnd,
              onDrag: _onDrag,
              ...props
            }: Record<string, unknown> & { children?: ReactNode },
            ref: React.Ref<HTMLElement>
          ) => {
            return React.createElement(tagName, { ...props, ref }, children);
          }
        );
        MotionComponent.displayName = `motion.${tagName}`;
        return MotionComponent;
      },
    }
  );
}

const motion = createMotionProxy();

// Mock useAnimation hook
function useAnimation() {
  return {
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
    set: vi.fn(),
  };
}

// Mock useMotionValue hook
function useMotionValue(initial: number) {
  return {
    get: () => initial,
    set: vi.fn(),
    on: vi.fn(() => () => {}),
  };
}

// Mock useTransform hook
function useTransform(_value: unknown, _inputRange: number[], outputRange: number[]) {
  return {
    get: () => outputRange[0],
    set: vi.fn(),
    on: vi.fn(() => () => {}),
  };
}

// Mock useSpring hook
function useSpring(value: number) {
  return {
    get: () => value,
    set: vi.fn(),
    on: vi.fn(() => () => {}),
  };
}

// Mock useInView hook
function useInView() {
  return true;
}

// Mock useScroll hook
function useScroll() {
  return {
    scrollX: { get: () => 0 },
    scrollY: { get: () => 0 },
    scrollXProgress: { get: () => 0 },
    scrollYProgress: { get: () => 0 },
  };
}

// Mock useDragControls hook
function useDragControls() {
  return {
    start: vi.fn(),
  };
}

// Layout group mock component
function MockLayoutGroup({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
MockLayoutGroup.displayName = "MockLayoutGroup";

// Lazy motion mock component
function MockLazyMotion({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
MockLazyMotion.displayName = "MockLazyMotion";

// Export the mocked module
vi.mock("framer-motion", () => ({
  AnimatePresence: MockAnimatePresence,
  motion,
  useAnimation,
  useMotionValue,
  useTransform,
  useSpring,
  useInView,
  useScroll,
  useDragControls,
  LayoutGroup: MockLayoutGroup,
  LazyMotion: MockLazyMotion,
  domAnimation: {},
  domMax: {},
}));
