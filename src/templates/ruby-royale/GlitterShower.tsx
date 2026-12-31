import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../royal/hooks/usePrefersReducedMotion";

export function GlitterShower() {
  const layerRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const layer = layerRef.current;
    const invitation = layer?.parentElement;
    if (!layer || !invitation || reduced) return;

    // One-shot animations keep the page idle between scrolls and taps.
    const sparkle = (x: number, y: number, dx: number, dy: number, burst = false) => {
      if (layer.childElementCount >= 72) layer.firstElementChild?.remove();
      const dot = document.createElement("i");
      const star = Math.random() < (burst ? 0.55 : 0.25);
      if (star) dot.className = "ruby-star";
      dot.style.width = (star ? 6 + Math.random() * 7 : 1 + Math.random() * 2.5) + "px";
      dot.style.left = x + "%";
      dot.style.top = y + "%";
      layer.appendChild(dot);
      const animation = dot.animate(
        [
          { transform: "translate(0,0) scale(.2)", opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { opacity: star ? 0.35 : 0.7, offset: 0.42 },
          { opacity: 0.95, offset: 0.58 },
          { transform: `translate(${dx}px,${dy}px) rotate(150deg) scale(1.3)`, opacity: 0 },
        ],
        {
          duration: burst ? 700 + Math.random() * 480 : 1600 + Math.random() * 1300,
          easing: burst ? "ease-out" : "linear",
        },
      );
      animation.onfinish = () => dot.remove();
    };

    let last = -Infinity;
    function shower() {
      const now = performance.now();
      if (now - last < 100) return;
      const count = now - last > 350 ? 12 : 3;
      last = now;
      for (let i = 0; i < count; i++) {
        sparkle(
          Math.random() * 100,
          Math.random() * 78 - 3,
          Math.random() * 90 - 45,
          window.innerHeight * (0.22 + Math.random() * 0.3),
        );
      }
    }

    const scatter = (event: MouseEvent) => {
      if (
        !event.detail ||
        !(event.target instanceof Element) ||
        event.target.closest("a, button, [role=dialog]")
      )
        return;
      const rect = layer.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      for (let i = 0; i < 18; i++) {
        const angle = (i * 2 * Math.PI) / 18;
        const radius = 45 + Math.random() * 75;
        sparkle(x, y, Math.cos(angle) * radius, Math.sin(angle) * radius + 12, true);
      }
    };

    window.addEventListener("scroll", shower, { passive: true });
    invitation.addEventListener("click", scatter);
    return () => {
      window.removeEventListener("scroll", shower);
      invitation.removeEventListener("click", scatter);
      layer.replaceChildren();
    };
  }, [reduced]);

  return reduced ? null : <div ref={layerRef} className="ruby-shower" aria-hidden="true" />;
}
